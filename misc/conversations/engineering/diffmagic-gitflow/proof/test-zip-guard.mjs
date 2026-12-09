// Local Node checks for proof/zip-guard.mjs. Node built-ins only, no installs.
// Run: node test-zip-guard.mjs
import { LIMITS, unzip, readBodyBounded } from "./zip-guard.mjs";
import zlib from "node:zlib";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";

const inflateRawStream = (bytes) =>
  Readable.toWeb(Readable.from([Buffer.from(bytes)]).pipe(zlib.createInflateRaw()));

function buildZip(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.isBuffer(e.nameBytes) ? e.nameBytes : Buffer.from(e.name, "utf8");
    const localNameBuf = Buffer.isBuffer(e.localNameBytes) ? e.localNameBytes : nameBuf;
    const raw = Buffer.isBuffer(e.data) ? e.data : Buffer.from(String(e.data));
    const method = e.method === 8 ? 8 : 0;
    const compressed = method === 8 ? zlib.deflateRawSync(raw) : raw;
    const declaredCompressed = e.declaredCompressed !== undefined ? e.declaredCompressed : compressed.length;
    const declaredUncompressed = e.declaredUncompressed !== undefined ? e.declaredUncompressed : raw.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(0, 14);
    local.writeUInt32LE(declaredCompressed, 18);
    local.writeUInt32LE(declaredUncompressed, 22);
    local.writeUInt16LE(localNameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, localNameBuf, compressed);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(0, 16);
    cd.writeUInt32LE(declaredCompressed, 20);
    cd.writeUInt32LE(declaredUncompressed, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBuf);

    offset += local.length + localNameBuf.length + compressed.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, centralBuf, eocd]);
}

const tinyLimits = Object.freeze({
  maxDownloadBytes: 1024,
  maxEntries: 10,
  maxNameBytes: 100,
  maxEntryCompressedBytes: 1024 * 1024,
  maxTotalCompressedBytes: 2 * 1024 * 1024,
  maxEntryUncompressedBytes: 1024,
  maxTotalUncompressedBytes: 4096
});

const expectedLimits = {
  maxDownloadBytes: 50 * 1024 * 1024,
  maxEntries: 1000,
  maxNameBytes: 1024,
  maxEntryCompressedBytes: 20 * 1024 * 1024,
  maxTotalCompressedBytes: 50 * 1024 * 1024,
  maxEntryUncompressedBytes: 20 * 1024 * 1024,
  maxTotalUncompressedBytes: 50 * 1024 * 1024
};

const failures = [];
function report(ok, name, detail) {
  if (!ok) failures.push(name + ": " + detail);
  console.log((ok ? "PASS" : "FAIL") + "  " + name + "  " + detail);
}

async function expectReject(promise, pattern) {
  try {
    await promise;
    return { rejected: false, message: "resolved unexpectedly" };
  } catch (err) {
    const message = err && err.message ? err.message : String(err);
    return { rejected: true, matches: pattern.test(message), message };
  }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "diffmagic-zip-"));
console.log("temp dir: " + dir);

// Documented limits must match the module constants.
report(
  JSON.stringify(LIMITS) === JSON.stringify(expectedLimits),
  "limits-match-docs",
  JSON.stringify(LIMITS)
);

// (a) Normal valid ZIP: one stored entry and one deflated entry.
const hello = Buffer.from("hello world\n", "utf8");
const notes = Buffer.from("diffmagic notes\n".repeat(20), "utf8");
const validZip = buildZip([
  { name: "hello.txt", data: hello, method: 0 },
  { name: "dir/notes.txt", data: notes, method: 8 }
]);
const validPath = path.join(dir, "valid.zip");
fs.writeFileSync(validPath, validZip);
try {
  const entries = await unzip(fs.readFileSync(validPath), { inflateRawStream, limits: LIMITS });
  const helloEntry = entries.find((e) => e.name === "hello.txt");
  const notesEntry = entries.find((e) => e.name === "dir/notes.txt");
  report(
    entries.length === 2 &&
      helloEntry && Buffer.compare(Buffer.from(helloEntry.bytes), hello) === 0 &&
      notesEntry && Buffer.compare(Buffer.from(notesEntry.bytes), notes) === 0,
    "valid-zip-accepted",
    "entries=" + entries.length + " names=" + entries.map((e) => e.name).join(",")
  );
} catch (err) {
  report(false, "valid-zip-accepted", "unexpected reject: " + err.message);
}

// (b) Duplicate ZIP entry names must be rejected.
const dupZip = buildZip([
  { name: "dup.txt", data: "first" },
  { name: "dup.txt", data: "second" }
]);
const dupPath = path.join(dir, "duplicate.zip");
fs.writeFileSync(dupPath, dupZip);
{
  const r = await expectReject(unzip(fs.readFileSync(dupPath), { inflateRawStream, limits: LIMITS }), /Duplicate ZIP entry name/);
  report(r.rejected && r.matches, "duplicate-entry-rejected", r.message);
}

// (c) Declared uncompressed size is small but actual inflation exceeds the limit.
const forgedZip = buildZip([
  { name: "bomb.txt", data: Buffer.alloc(4096, 0x41), method: 8, declaredUncompressed: 10 }
]);
const forgedPath = path.join(dir, "forged-size.zip");
fs.writeFileSync(forgedPath, forgedZip);
{
  const r = await expectReject(
    unzip(fs.readFileSync(forgedPath), { inflateRawStream, limits: tinyLimits }),
    /Actual decompressed size .* exceeds limit/
  );
  report(r.rejected && r.matches, "forged-size-actual-limit-rejected", r.message);
}

// (d) Oversized download: Content-Length precheck and actual stream counting.
const oversizePath = path.join(dir, "oversize.bin");
fs.writeFileSync(oversizePath, Buffer.alloc(5000, 0x42));
{
  const r = await expectReject(
    readBodyBounded(Readable.toWeb(fs.createReadStream(oversizePath)), String(fs.statSync(oversizePath).size), tinyLimits.maxDownloadBytes),
    /Content-Length .* exceeds download limit/
  );
  report(r.rejected && r.matches, "oversize-download-content-length-rejected", r.message);
}
{
  let cancelled = false;
  const source = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(8)); },
    cancel() { cancelled = true; }
  });
  const r = await expectReject(readBodyBounded(source, "2048", 1024), /Declared Content-Length .* exceeds download limit/);
  report(
    r.rejected && r.matches && cancelled,
    "oversize-declared-content-length-cancels-source",
    r.message + " cancelled=" + cancelled
  );
}
{
  const r = await expectReject(
    readBodyBounded(Readable.toWeb(fs.createReadStream(oversizePath)), null, tinyLimits.maxDownloadBytes),
    /Downloaded body exceeded limit/
  );
  report(r.rejected && r.matches, "oversize-download-actual-stream-rejected", r.message);
}
{
  const smallPath = path.join(dir, "small.bin");
  fs.writeFileSync(smallPath, Buffer.alloc(500, 0x43));
  try {
    const body = await readBodyBounded(Readable.toWeb(fs.createReadStream(smallPath)), null, tinyLimits.maxDownloadBytes);
    report(body.byteLength === 500, "within-limit-download-accepted", "byteLength=" + body.byteLength);
  } catch (err) {
    report(false, "within-limit-download-accepted", "unexpected reject: " + err.message);
  }
}

// (e) ZIP entry name limits are enforced on the actual UTF-8 byte length.
async function expectAcceptName(entry, label) {
  try {
    const entries = await unzip(buildZip([entry]), { inflateRawStream, limits: tinyLimits });
    report(entries.length === 1, label, "nameBytes=" + Buffer.byteLength(entries[0] ? entries[0].name : "", "utf8"));
  } catch (err) {
    report(false, label, "unexpected reject: " + err.message);
  }
}

await expectAcceptName({ name: "a".repeat(96) + ".txt", data: "ascii100" }, "name-ascii-100-bytes-accepted");
{
  const r = await expectReject(unzip(buildZip([{ name: "a".repeat(97) + ".txt", data: "ascii101" }]), { inflateRawStream, limits: tinyLimits }), /exceeds 100 bytes/);
  report(r.rejected && r.matches, "name-ascii-101-bytes-rejected", r.message);
}
await expectAcceptName({ name: "é".repeat(50), data: "e-acute-100" }, "name-utf8-50x2-bytes-accepted");
{
  const r = await expectReject(unzip(buildZip([{ name: "é".repeat(51), data: "e-acute-102" }]), { inflateRawStream, limits: tinyLimits }), /exceeds 100 bytes/);
  report(r.rejected && r.matches, "name-utf8-51x2-bytes-rejected", r.message);
}
await expectAcceptName({ name: "😀".repeat(25), data: "emoji-100" }, "name-utf8-25x4-bytes-accepted");
{
  const r = await expectReject(unzip(buildZip([{ name: "😀".repeat(26), data: "emoji-104" }]), { inflateRawStream, limits: tinyLimits }), /exceeds 100 bytes/);
  report(r.rejected && r.matches, "name-utf8-26x4-bytes-rejected", r.message);
}

for (const bad of [
  { label: "name-malformed-utf8-ff-fe", bytes: Buffer.from([0xff, 0xfe]) },
  { label: "name-malformed-utf8-truncated", bytes: Buffer.from([0xe2, 0x82]) },
  { label: "name-malformed-utf8-overlong", bytes: Buffer.from([0xc0, 0xaf]) }
]) {
  const r = await expectReject(unzip(buildZip([{ nameBytes: bad.bytes, data: "bad" }]), { inflateRawStream, limits: tinyLimits }), /malformed UTF-8/);
  report(r.rejected && r.matches, bad.label, r.message);
}

{
  const r = await expectReject(
    unzip(buildZip([{ name: "central.txt", localNameBytes: Buffer.from("local.txt", "utf8"), data: "mismatch" }]), { inflateRawStream, limits: tinyLimits }),
    /local\/central filename mismatch/
  );
  report(r.rejected && r.matches, "name-local-central-mismatch-rejected", r.message);
}
{
  const r = await expectReject(unzip(buildZip([{ name: "a/../b.txt", data: "parent" }]), { inflateRawStream, limits: tinyLimits }), /parent segment/);
  report(r.rejected && r.matches, "name-parent-segment-rejected", r.message);
}
{
  const r = await expectReject(unzip(buildZip([{ name: "/etc/passwd", data: "absolute" }]), { inflateRawStream, limits: tinyLimits }), /absolute path/);
  report(r.rejected && r.matches, "name-absolute-path-rejected", r.message);
}
{
  const r = await expectReject(unzip(buildZip([{ name: "dir\\file.txt", data: "backslash" }]), { inflateRawStream, limits: tinyLimits }), /backslash/);
  report(r.rejected && r.matches, "name-backslash-rejected", r.message);
}
{
  const r = await expectReject(unzip(buildZip([{ nameBytes: Buffer.from([0x61, 0x00, 0x62]), data: "nul" }]), { inflateRawStream, limits: tinyLimits }), /NUL/);
  report(r.rejected && r.matches, "name-embedded-nul-rejected", r.message);
}

// (f) readBodyBounded stream behaviour with web ReadableStreams.
{
  let cancelled = false;
  const source = new ReadableStream({
    pull(controller) { controller.enqueue(new Uint8Array(100)); },
    cancel() { cancelled = true; }
  });
  const r = await expectReject(readBodyBounded(source, null, 1024), /Downloaded body exceeded limit/);
  report(r.rejected && r.matches && cancelled, "download-no-content-length-cancels-source", r.message + " cancelled=" + cancelled);
}
{
  const source = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(5000)); controller.close(); }
  });
  const r = await expectReject(readBodyBounded(source, "10", 1024), /Downloaded body exceeded limit/);
  report(r.rejected && r.matches, "download-false-small-content-length-rejected", r.message);
}
{
  const source = new ReadableStream({
    start(controller) { controller.enqueue(new Uint8Array(10)); controller.error(new Error("boom")); }
  });
  const r = await expectReject(readBodyBounded(source, null, 1024), /Download stream error/);
  report(r.rejected && r.matches, "download-stream-error-rejected", r.message);
}
{
  const expected = new Uint8Array([1, 2, 3, 4, 5]);
  const source = new ReadableStream({
    start(controller) { controller.enqueue(expected); controller.close(); }
  });
  try {
    const body = await readBodyBounded(source, String(expected.length), 1024);
    report(
      body.byteLength === expected.length && Buffer.compare(Buffer.from(body), Buffer.from(expected)) === 0,
      "download-within-limit-accepted",
      "byteLength=" + body.byteLength
    );
  } catch (err) {
    report(false, "download-within-limit-accepted", "unexpected reject: " + err.message);
  }
}
{
  const r = await expectReject(readBodyBounded(null, null, 1024), /not a readable stream/);
  report(r.rejected && r.matches, "download-null-body-rejected", r.message);
}

console.log("");
if (failures.length) {
  console.log("RESULT: FAIL (" + failures.length + " failing check(s))");
  for (const f of failures) console.log(" - " + f);
  process.exitCode = 1;
} else {
  console.log("RESULT: PASS (all checks)");
}
