// Shared ZIP parsing / limit enforcement for the artifact proof harness.
// Browser: imported by artifact-proof.html (module) with DecompressionStream.
// Node: imported by test-zip-guard.mjs with zlib. Only built-in globals are used.
"use strict";

export const LIMITS = Object.freeze({
  maxDownloadBytes: 50 * 1024 * 1024,
  maxEntries: 1000,
  maxNameBytes: 1024,
  maxEntryCompressedBytes: 20 * 1024 * 1024,
  maxTotalCompressedBytes: 50 * 1024 * 1024,
  maxEntryUncompressedBytes: 20 * 1024 * 1024,
  maxTotalUncompressedBytes: 50 * 1024 * 1024
});

const LOCAL_SIG = 0x04034b50;
const CENTRAL_SIG = 0x02014b50;
const EOCD_SIG = 0x06054b50;
const ZIP64_SENTINEL = 0xffffffff;

function u16(dv, off) { return dv.getUint16(off, true); }
function u32(dv, off) { return dv.getUint32(off, true); }

function check(condition, message) {
  if (!condition) throw new Error(message);
}

export function validateEntryName(name, limits = LIMITS) {
  check(Boolean(name), "Invalid ZIP entry name: empty.");
  const nameByteLength = new TextEncoder().encode(name).byteLength;
  check(nameByteLength <= limits.maxNameBytes, "ZIP entry name exceeds " + limits.maxNameBytes + " bytes (UTF-8)");
  check(!name.startsWith("/"), "Unsafe ZIP entry name (absolute path): " + name);
  check(!name.includes("\\"), "Unsafe ZIP entry name (backslash): " + name);
  check(!name.includes("\0"), "Unsafe ZIP entry name (NUL): " + name);
  const parts = name.split("/");
  check(!parts.some((p) => p === ".."), "Unsafe ZIP entry path (parent segment): " + name);
  check(!parts.some((p) => p === "."), "Unsafe ZIP entry path (dot segment): " + name);
}

function decodeEntryName(nameBytes, limits) {
  check(nameBytes.byteLength > 0, "Invalid ZIP entry name: empty.");
  check(nameBytes.byteLength <= limits.maxNameBytes, "ZIP entry name exceeds " + limits.maxNameBytes + " bytes (UTF-8)");
  for (const b of nameBytes) {
    check(b !== 0x00, "Unsafe ZIP entry name (NUL).");
  }
  let name;
  try {
    name = new TextDecoder("utf-8", { fatal: true }).decode(nameBytes);
  } catch (_) {
    throw new Error("Invalid ZIP entry name: malformed UTF-8.");
  }
  validateEntryName(name, limits);
  return name;
}

function bytesEqual(a, b) {
  if (a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function concatChunks(chunks, total) {
  if (chunks.length === 1) return chunks[0];
  const out = new Uint8Array(total);
  let off = 0;
  for (const chunk of chunks) {
    out.set(chunk, off);
    off += chunk.byteLength;
  }
  return out;
}

// Reads a web ReadableStream, counting actual bytes and aborting once over the
// limit. Also rejects early when a sane Content-Length already exceeds it.
export async function readBodyBounded(body, contentLength, maxBytes) {
  if (contentLength !== null && contentLength !== undefined) {
    const declared = Number(contentLength);
    check(Number.isFinite(declared) && declared >= 0, "Invalid Content-Length header.");
    if (declared > maxBytes) {
      // Reject early, but also stop the response body so the browser does not
      // continue downloading a payload that has already failed the size check.
      try {
        if (body && typeof body.cancel === "function") {
          await body.cancel("declared download limit exceeded");
        }
      } catch (_) { /* best effort: the stream may already be locked or errored */ }
      throw new Error("Declared Content-Length " + declared + " exceeds download limit of " + maxBytes + " bytes.");
    }
  }
  check(body && typeof body.getReader === "function", "Response body is not a readable stream; cannot enforce the download byte limit.");

  const reader = body.getReader();
  try {
    const chunks = [];
    let total = 0;
    for (;;) {
      let result;
      try {
        result = await reader.read();
      } catch (err) {
        try { await reader.cancel(err); } catch (_) { /* best effort */ }
        throw new Error("Download stream error: " + (err && err.message ? err.message : String(err)));
      }
      const { done, value } = result;
      if (done) break;
      check(value && typeof value.byteLength === "number", "Downloaded stream produced a non-byte chunk.");
      total += value.byteLength;
      if (total > maxBytes) {
        try { await reader.cancel("download limit exceeded"); } catch (_) { /* best effort */ }
        throw new Error("Downloaded body exceeded limit of " + maxBytes + " bytes (actual " + total + "+).");
      }
      chunks.push(value);
    }
    return concatChunks(chunks, total);
  } finally {
    try { reader.releaseLock(); } catch (_) { /* best effort */ }
  }
}

// Reads an already-created decompression stream in chunks, counting actual
// decompressed bytes and aborting once over the limit.
export async function readStreamGuarded(stream, maxBytes, label) {
  check(stream && typeof stream.getReader === "function", "Decompression stream is not readable.");
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    check(value && typeof value.byteLength === "number", "Decompressor produced a non-byte chunk.");
    total += value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel("entry limit exceeded"); } catch (_) { /* best effort */ }
      throw new Error("Actual decompressed size for " + label + " exceeds limit of " + maxBytes + " bytes.");
    }
    chunks.push(value);
  }
  return concatChunks(chunks, total);
}

// options.inflateRawStream(compressedBytes) -> ReadableStream<Uint8Array>
// options.limits -> optional override of LIMITS
export async function unzip(input, options) {
  const opts = options || {};
  const limits = opts.limits || LIMITS;
  const inflateRawStream = opts.inflateRawStream;
  check(typeof inflateRawStream === "function", "unzip requires an inflateRawStream implementation.");

  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let eocd = -1;
  const min = Math.max(0, bytes.byteLength - (22 + 0xffff));
  for (let i = bytes.byteLength - 22; i >= min; i--) {
    if (u32(dv, i) === EOCD_SIG) { eocd = i; break; }
  }
  check(eocd >= 0, "ZIP end-of-central-directory record not found.");

  const count = u16(dv, eocd + 10);
  const cdSize = u32(dv, eocd + 12);
  const cdOffset = u32(dv, eocd + 16);
  check(count <= limits.maxEntries, "ZIP entry count " + count + " exceeds limit of " + limits.maxEntries + ".");
  check(cdOffset + cdSize <= bytes.byteLength, "ZIP central directory is out of bounds.");

  const seen = new Set();
  const entries = [];
  let totalCompressed = 0;
  let totalUncompressed = 0;
  let p = cdOffset;

  for (let n = 0; n < count; n++) {
    check(u32(dv, p) === CENTRAL_SIG, "Bad ZIP central-directory entry at " + p + ".");
    const method = u16(dv, p + 10);
    const compressedSize = u32(dv, p + 20);
    const uncompressedSize = u32(dv, p + 24);
    const nameLen = u16(dv, p + 28);
    const extraLen = u16(dv, p + 30);
    const commentLen = u16(dv, p + 32);
    const localOffset = u32(dv, p + 42);
    check(p + 46 + nameLen <= bytes.byteLength, "ZIP central-directory name is out of bounds.");
    const nameBytes = bytes.subarray(p + 46, p + 46 + nameLen);
    const name = decodeEntryName(nameBytes, limits);
    validateEntryName(name, limits);
    check(!seen.has(name), "Duplicate ZIP entry name rejected: " + name);
    seen.add(name);

    check(compressedSize !== ZIP64_SENTINEL && uncompressedSize !== ZIP64_SENTINEL && localOffset !== ZIP64_SENTINEL,
      "ZIP64 entries are not supported by this harness.");
    // Early rejects on declared values; actual bytes are re-checked below while
    // streaming so a forged small declared size cannot bypass the limits.
    check(uncompressedSize <= limits.maxEntryUncompressedBytes,
      "Declared ZIP entry size for " + name + " exceeds per-entry limit of " + limits.maxEntryUncompressedBytes + " bytes.");
    check(compressedSize <= limits.maxEntryCompressedBytes,
      "Declared ZIP compressed size for " + name + " exceeds per-entry limit of " + limits.maxEntryCompressedBytes + " bytes.");

    check(u32(dv, localOffset) === LOCAL_SIG, "Bad ZIP local header for " + name + ".");
    const lNameLen = u16(dv, localOffset + 26);
    const lExtraLen = u16(dv, localOffset + 28);
    check(localOffset + 30 + lNameLen <= bytes.byteLength, "ZIP local header name is out of bounds for " + name + ".");
    const localNameBytes = bytes.subarray(localOffset + 30, localOffset + 30 + lNameLen);
    check(bytesEqual(localNameBytes, nameBytes), "ZIP local/central filename mismatch for " + name);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const dataEnd = dataStart + compressedSize;
    check(dataEnd <= bytes.byteLength, "ZIP entry data is out of bounds: " + name);
    const compressed = bytes.subarray(dataStart, dataEnd);

    // Actual compressed bytes are the real slice length, not the declared field.
    const actualCompressed = compressed.byteLength;
    check(actualCompressed <= limits.maxEntryCompressedBytes,
      "Actual compressed size for " + name + " exceeds per-entry limit of " + limits.maxEntryCompressedBytes + " bytes.");
    totalCompressed += actualCompressed;
    check(totalCompressed <= limits.maxTotalCompressedBytes,
      "Actual total compressed size exceeds limit of " + limits.maxTotalCompressedBytes + " bytes.");

    let content;
    if (method === 0) {
      content = new Uint8Array(compressed);
      check(content.byteLength <= limits.maxEntryUncompressedBytes,
        "Actual uncompressed size for " + name + " exceeds per-entry limit of " + limits.maxEntryUncompressedBytes + " bytes.");
    } else if (method === 8) {
      const remainingTotal = limits.maxTotalUncompressedBytes - totalUncompressed;
      check(remainingTotal > 0, "Actual total uncompressed size exceeds limit of " + limits.maxTotalUncompressedBytes + " bytes.");
      const entryLimit = Math.min(limits.maxEntryUncompressedBytes, remainingTotal);
      content = await readStreamGuarded(inflateRawStream(compressed), entryLimit, name);
    } else {
      throw new Error("Unsupported ZIP compression method " + method + " for " + name + ".");
    }

    totalUncompressed += content.byteLength;
    check(totalUncompressed <= limits.maxTotalUncompressedBytes,
      "Actual total uncompressed size exceeds limit of " + limits.maxTotalUncompressedBytes + " bytes.");
    check(content.byteLength === uncompressedSize,
      "ZIP uncompressed size mismatch for " + name + ": actual " + content.byteLength + " != declared " + uncompressedSize + ".");

    entries.push({ name, method, bytes: content });
    p += 46 + nameLen + extraLen + commentLen;
  }

  return entries;
}
