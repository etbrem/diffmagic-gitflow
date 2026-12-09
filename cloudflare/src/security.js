export function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function fromBase64Url(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("invalid_base64url");
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

export function randomToken(bytes = 32) {
  return base64Url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

function encryptionKey(env) {
  const encoded = env.TOKEN_ENCRYPTION_KEY || "";
  const binary = atob(encoded);
  const raw = Uint8Array.from(binary, c => c.charCodeAt(0));
  if (raw.length !== 32) throw new Error("invalid_encryption_key");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function sealSecret(value, env, aad) {
  const key = await encryptionKey(env);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(String(value));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad), tagLength: 128 },
    key,
    plaintext
  );
  return {
    version: env.TOKEN_ENCRYPTION_KEY_VERSION || "1",
    iv: base64Url(iv),
    ciphertext: base64Url(new Uint8Array(ciphertext))
  };
}

export async function openSecret(envelope, env, aad) {
  if (!envelope || envelope.version !== (env.TOKEN_ENCRYPTION_KEY_VERSION || "1")) {
    throw new Error("unknown_encryption_key_version");
  }
  const key = await encryptionKey(env);
  const plaintext = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: fromBase64Url(envelope.iv),
      additionalData: new TextEncoder().encode(aad),
      tagLength: 128
    },
    key,
    fromBase64Url(envelope.ciphertext)
  );
  return new TextDecoder().decode(plaintext);
}

export function constantTimeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
}

export function parseCookies(header) {
  const result = Object.create(null);
  for (const part of String(header || "").split(";")) {
    const index = part.indexOf("=");
    if (index <= 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name && !(name in result)) result[name] = value;
  }
  return result;
}

export function jsonResponse(body, status = 200, headers = {}) {
  const output = new Headers(headers);
  output.set("Content-Type", "application/json; charset=utf-8");
  output.set("Cache-Control", "no-store, max-age=0");
  output.set("Pragma", "no-cache");
  output.set("X-Content-Type-Options", "nosniff");
  return new Response(JSON.stringify(body), { status, headers: output });
}

export function sessionCookie(value, maxAge) {
  return "__Host-dm_session=" + value + "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=" + Math.max(0, Math.floor(maxAge));
}

export function clearSessionCookie() {
  return "__Host-dm_session=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0";
}

export function oauthBindingCookie(value) {
  return "__Host-dm_oauth_bind=" + value + "; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600";
}

export function clearOAuthBindingCookie() {
  return "__Host-dm_oauth_bind=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0";
}

export function noStoreRedirect(location, cookies = []) {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store, max-age=0",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff"
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers });
}


export function mapPagesPath(pathname, basePath) {
  if (typeof pathname !== "string" || !pathname.startsWith("/") ||
      typeof basePath !== "string" || !basePath.startsWith("/") ||
      basePath.endsWith("/") || basePath.includes("..") || /[?#\\\u0000-\u001f\u007f]/.test(basePath)) {
    throw new Error("invalid_pages_path");
  }
  for (const part of pathname.split("/")) {
    if (!part) continue;
    let value;
    try {
      value = decodeURIComponent(part);
    } catch {
      throw new Error("invalid_static_path");
    }
    if (value === "." || value === ".." || value.includes("/") || value.includes("\\") ||
        value.includes("\0") || /[\u0000-\u001f\u007f]/.test(value)) {
      throw new Error("invalid_static_path");
    }
  }
  return pathname === "/" ? basePath + "/" : basePath + pathname;
}
