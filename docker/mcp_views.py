"""Token-lean views over semantic_report payloads for MCP tools.

Pure post-processing: the HTTP API keeps the full payloads; MCP tools default
to compact shapes and plain text so agents spend fewer tokens.
"""
from __future__ import annotations

import fnmatch
import json
from typing import Any

DETAIL_LEVELS = ("summary", "members", "full")
_LOC_VERBOSE_KEYS = ("file", "raw_position", "position_parsed")
_CAUSALITY_VERBOSE_KEYS = ("score_meaning", "likely_source_note")
_BRIEFING_VERBOSE_KEYS = ("terminology", "ranking")


def _slim_location(loc: Any, keep_verbose: bool) -> Any:
    if not isinstance(loc, dict) or keep_verbose:
        return loc
    return {k: v for k, v in loc.items() if k not in _LOC_VERBOSE_KEYS}


def slim_component(
    detail: dict,
    *,
    detail_level: str = "members",
    include_evidence: bool = False,
    include_nodes: bool = False,
    verbose: bool = False,
    member_offset: int = 0,
    member_limit: int = 50,
) -> dict:
    if detail_level not in DETAIL_LEVELS:
        raise ValueError(f"detail must be one of {', '.join(DETAIL_LEVELS)}")
    if detail_level == "full":
        include_evidence = include_nodes = verbose = True
    keep_loc = include_evidence or verbose
    out = dict(detail)
    members = list(detail.get("members") or [])
    member_offset = max(0, int(member_offset))
    member_limit = max(1, min(int(member_limit), 500))
    if detail_level == "summary":
        out.pop("members", None)
    else:
        page = members[member_offset: member_offset + member_limit]
        slim = []
        for member in page:
            m = dict(member)
            m["from"] = _slim_location(m.get("from"), keep_loc)
            m["to"] = _slim_location(m.get("to"), keep_loc)
            if not include_evidence:
                m.pop("evidence", None)
            slim.append(m)
        out["members"] = slim
        out["member_offset"] = member_offset
        out["member_limit"] = member_limit
        nxt = member_offset + len(page)
        out["next_member_offset"] = nxt if nxt < len(members) else None
    nodes = detail.get("nodes")
    if isinstance(nodes, dict):
        n = dict(nodes)
        if include_nodes:
            n["items"] = [
                {**item, "location": _slim_location(item.get("location"), keep_loc)}
                if isinstance(item, dict) else item
                for item in n.get("items") or []
            ]
        else:
            n.pop("items", None)
        out["nodes"] = n
    caus = detail.get("causality")
    if isinstance(caus, dict):
        c = dict(caus)
        if not verbose:
            for key in _CAUSALITY_VERBOSE_KEYS:
                c.pop(key, None)
        if isinstance(c.get("sides"), list) and not keep_loc:
            sides = []
            for side in c["sides"]:
                if isinstance(side, dict) and isinstance(side.get("top"), list):
                    side = {**side, "top": [
                        {**t, "location": _slim_location(t.get("location"), False)}
                        if isinstance(t, dict) and "location" in t else t
                        for t in side["top"]
                    ]}
                sides.append(side)
            c["sides"] = sides
        out["causality"] = c
    if not verbose:
        out.pop("evidence", None)
    return out


def slim_briefing(briefing: dict, verbose: bool = False) -> dict:
    if verbose:
        return briefing
    out = {k: v for k, v in briefing.items() if k not in _BRIEFING_VERBOSE_KEYS}
    if isinstance(out.get("coverage"), dict):
        out["coverage"] = {k: v for k, v in out["coverage"].items() if k != "method"}
    return out


def _range_text(rng: Any) -> str:
    if not isinstance(rng, dict):
        return "?"
    s, e = rng.get("start_line"), rng.get("end_line")
    if s is None:
        s, e = rng.get("start"), rng.get("end")
    if isinstance(s, dict):
        s, e = s.get("line"), (e or {}).get("line")
    return f"{s}-{e}" if e not in (None, s) else f"{s}"


def _loc_text(loc: Any, files: list) -> str:
    if not isinstance(loc, dict):
        return "-"
    idx = loc.get("path_index")
    path = files[idx] if isinstance(idx, int) and 0 <= idx < len(files) else (loc.get("file") or "?")
    content = (loc.get("content") or "").replace("\n", " ")
    if len(content) > 80:
        content = content[:77] + "..."
    typ = loc.get("node_type") or ""
    return f"{path}:{_range_text(loc.get('range'))} {typ} {content}".rstrip()


def _summary_line(item: dict) -> str:
    files = item.get("files") or []
    return (
        f"{item.get('ref')} [{item.get('kind')}] {item.get('label', '')} "
        f"changes={item.get('change_count')} nodes={item.get('node_count')} "
        f"files={','.join(files[:4])}{'...' if len(files) > 4 else ''}"
    )


def render_components_text(listing: dict) -> str:
    lines = [
        f"components {listing.get('offset', 0)}+{listing.get('returned')} of {listing.get('total')}"
    ]
    lines += [_summary_line(item) for item in listing.get("items") or []]
    total, nxt = listing.get("total") or 0, (listing.get("offset") or 0) + (listing.get("returned") or 0)
    if nxt < total:
        lines.append(f"next_offset={nxt}")
    return "\n".join(lines)


def render_component_text(detail: dict) -> str:
    files = detail.get("files") or []
    lines = [_summary_line(detail), "files: " + ", ".join(f"[{i}] {p}" for i, p in enumerate(files))]
    members = detail.get("members")
    if isinstance(members, list):
        lines.append(f"members ({detail.get('member_count')} total, from {detail.get('member_offset', 0)}):")
        for m in members:
            lines.append(
                f"  #{m.get('index')} {m.get('kind')}/{m.get('side')} {m.get('relation_family') or ''}: "
                f"{_loc_text(m.get('from'), files)} -> {_loc_text(m.get('to'), files)}"
            )
            ev = (m.get("evidence") or {}).get("edge_label")
            if ev:
                lines.append(f"     edge: {ev}")
        if detail.get("next_member_offset") is not None:
            lines.append(f"next_member_offset={detail['next_member_offset']}")
    caus = detail.get("causality") or {}
    likely = caus.get("likely_source") if isinstance(caus, dict) else None
    if likely:
        lines.append(f"likely_source: {_loc_text(likely.get('location'), files)} score={likely.get('score')}")
    return "\n".join(lines)


def filter_summaries(items: list[dict], path: str = "", query: str = "") -> list[dict]:
    out = items
    if path:
        glob = any(ch in path for ch in "*?[")
        out = [
            i for i in out
            if any((fnmatch.fnmatch(f, path) if glob else f.startswith(path)) for f in i.get("files") or [])
        ]
    if query:
        q = query.lower()
        out = [i for i in out if q in json.dumps(i, default=str).lower()]
    return out


def truncate_text(text: str, max_bytes: int = 0, offset: int = 0) -> dict | str:
    """Deterministic byte-window over text; returns plain text when it fits."""
    if not max_bytes or max_bytes <= 0:
        return text[offset:] if offset else text
    data = text.encode("utf-8")
    chunk = data[offset: offset + max_bytes]
    while chunk and (chunk[-1] & 0xC0) == 0x80 and offset + len(chunk) < len(data):
        chunk = chunk[:-1]
    if chunk and chunk[-1] >= 0xC0 and offset + len(chunk) < len(data):
        chunk = chunk[:-1]
    end = offset + len(chunk)
    if offset == 0 and end >= len(data):
        return text
    return {
        "text": chunk.decode("utf-8", errors="ignore"),
        "truncated": end < len(data),
        "next_offset": end if end < len(data) else None,
        "total_bytes": len(data),
    }
