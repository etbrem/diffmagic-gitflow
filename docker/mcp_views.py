"""Compact, deterministic renderings for Diffmagic MCP semantic tools.

These helpers only project existing ApiService payloads. They do not interpret
or recompute semantic relationships.
"""
from __future__ import annotations

from copy import deepcopy
from typing import Any

DETAIL_LEVELS = ("summary", "members", "full")
_LOCATION_VERBOSE_KEYS = ("file", "raw_position", "position_parsed")


def _slim_location(location: Any, verbose: bool) -> Any:
    if not isinstance(location, dict) or verbose:
        return location
    return {key: value for key, value in location.items() if key not in _LOCATION_VERBOSE_KEYS}


def slim_component(
    detail: dict,
    *,
    detail_level: str = "members",
    include_evidence: bool = False,
    include_nodes: bool = False,
    verbose: bool = False,
) -> dict:
    """Return a compact copy of a component detail payload."""
    if detail_level not in DETAIL_LEVELS:
        raise ValueError(f"detail must be one of {', '.join(DETAIL_LEVELS)}")
    if detail_level == "full":
        include_evidence = True
        include_nodes = True
        verbose = True

    result = deepcopy(detail)
    members = result.get("members")
    if detail_level == "summary":
        result.pop("members", None)
    elif isinstance(members, list):
        for member in members:
            if not isinstance(member, dict):
                continue
            for key in ("from", "to"):
                member[key] = _slim_location(member.get(key), verbose)
            if not include_evidence:
                member.pop("evidence", None)

    nodes = result.get("nodes")
    if isinstance(nodes, dict):
        if not include_nodes:
            nodes.pop("items", None)
        elif isinstance(nodes.get("items"), list):
            for item in nodes["items"]:
                if isinstance(item, dict):
                    item["location"] = _slim_location(item.get("location"), verbose)

    causality = result.get("causality")
    if isinstance(causality, dict):
        if not verbose:
            causality.pop("score_meaning", None)
            causality.pop("likely_source_note", None)
        for side in causality.get("sides") or []:
            if isinstance(side, dict) and isinstance(side.get("top"), list):
                for item in side["top"]:
                    if isinstance(item, dict):
                        item["location"] = _slim_location(item.get("location"), verbose)
        likely = causality.get("likely_source")
        if isinstance(likely, dict):
            likely["location"] = _slim_location(likely.get("location"), verbose)

    if not verbose:
        result.pop("evidence", None)
    return result


def slim_briefing(briefing: dict, verbose: bool = False) -> dict:
    """Drop repeated explanatory prose while retaining every run fact."""
    result = deepcopy(briefing)
    if not verbose:
        result.pop("ranking", None)
        result.pop("terminology", None)
        coverage = result.get("coverage")
        if isinstance(coverage, dict):
            coverage.pop("method", None)
    return result


def _range_text(value: Any) -> str:
    if not isinstance(value, dict):
        return "?"
    start = value.get("start_line")
    end = value.get("end_line")
    if start is None:
        return "?"
    return str(start) if end in (None, start) else f"{start}-{end}"


def _location_text(value: Any, files: list[str]) -> str:
    if not isinstance(value, dict):
        return "-"
    index = value.get("path_index")
    path = files[index] if isinstance(index, int) and 0 <= index < len(files) else value.get("file") or "?"
    node_type = value.get("node_type") or ""
    content = str(value.get("content") or "").replace("\\n", " ")
    if len(content) > 80:
        content = content[:77] + "..."
    return f"{path}:{_range_text(value.get('range'))} {node_type} {content}".rstrip()


def _summary_line(item: dict) -> str:
    files = item.get("files") or []
    paths = ",".join(str(path) for path in files[:4])
    if len(files) > 4:
        paths += ",..."
    return (
        f"{item.get('ref')} [{item.get('kind')}] {item.get('label') or ''} "
        f"changes={item.get('change_count')} nodes={item.get('node_count')} files={paths or '?'}"
    )


def render_components_text(listing: dict) -> str:
    lines = [f"components {listing.get('offset', 0)}+{listing.get('returned')} of {listing.get('total')}"]
    lines.extend(_summary_line(item) for item in listing.get("items") or [] if isinstance(item, dict))
    if listing.get("next_offset") is not None:
        lines.append(f"next_offset={listing['next_offset']}")
    return "\\n".join(lines)


def render_component_text(detail: dict) -> str:
    files = detail.get("files") or []
    lines = [_summary_line(detail), "files: " + ", ".join(f"[{index}] {path}" for index, path in enumerate(files))]
    members = detail.get("members")
    if isinstance(members, list):
        lines.append(
            f"members {detail.get('member_offset', 0)}.."
            f"{detail.get('member_offset', 0) + len(members)} of {detail.get('member_count')}"
        )
        for member in members:
            if not isinstance(member, dict):
                continue
            lines.append(
                f"  #{member.get('index')} {member.get('kind')}/{member.get('side')} "
                f"{member.get('relation_family') or ''}: "
                f"{_location_text(member.get('from'), files)} -> "
                f"{_location_text(member.get('to'), files)}"
            )
            edge = (member.get("evidence") or {}).get("edge_label")
            if edge:
                lines.append(f"     edge: {edge}")
    if detail.get("next_member_offset") is not None:
        lines.append(f"next_member_offset={detail['next_member_offset']}")
    causality = detail.get("causality") or {}
    likely = causality.get("likely_source") if isinstance(causality, dict) else None
    if likely:
        lines.append(
            f"likely_source: {_location_text(likely.get('location'), files)} score={likely.get('score')}"
        )
    return "\\n".join(lines)
