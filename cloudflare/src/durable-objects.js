import { DurableObject } from "cloudflare:workers";
import { openSecret, sealSecret, sha256Hex, constantTimeEqual } from "./security.js";

export class OAuthTransaction extends DurableObject {
  async create(input) {
    const existing = await this.ctx.storage.get("transaction");
    if (existing) return false;
    const verifier = await sealSecret(input.verifier, this.env, "oauth-verifier:" + input.stateHash);
    await this.ctx.storage.put("transaction", {
      stateHash: input.stateHash,
      bindingHash: input.bindingHash,
      verifier,
      createdAt: input.now,
      expiresAt: input.expiresAt,
      status: "pending"
    });
    try {
      await this.ctx.storage.setAlarm(input.expiresAt);
    } catch (error) {
      await this.ctx.storage.deleteAll().catch(() => null);
      throw error;
    }
    return true;
  }

  async consume(input) {
    const record = await this.ctx.storage.get("transaction");
    if (!record || record.status !== "pending") return { ok: false, reason: "already_used" };
    if (input.now >= record.expiresAt) {
      await this.ctx.storage.deleteAll();
      return { ok: false, reason: "expired" };
    }
    if (!constantTimeEqual(record.stateHash, input.stateHash) ||
        !constantTimeEqual(record.bindingHash, input.bindingHash)) {
      return { ok: false, reason: "binding_mismatch" };
    }
    record.status = "consumed";
    record.consumedAt = input.now;
    await this.ctx.storage.put("transaction", record);
    const verifier = await openSecret(record.verifier, this.env, "oauth-verifier:" + record.stateHash);
    await this.ctx.storage.deleteAll();
    return { ok: true, verifier };
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}

export class SessionState extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.refreshPromise = null;
  }

  async create(input) {
    if (await this.ctx.storage.get("session")) return false;
    const sessionId = input.sessionId;
    const userId = String(input.user.id);
    const encryptedAccessToken = await sealSecret(
      input.tokens.accessToken, this.env, "session:" + sessionId + ":user:" + userId + ":access"
    );
    const encryptedRefreshToken = await sealSecret(
      input.tokens.refreshToken, this.env, "session:" + sessionId + ":user:" + userId + ":refresh"
    );
    const record = {
      sessionId,
      user: { id: input.user.id, login: input.user.login },
      createdAt: input.now,
      lastActivityAt: input.now,
      absoluteExpiresAt: input.absoluteExpiresAt,
      refreshTokenExpiresAt: input.refreshTokenExpiresAt,
      accessTokenExpiresAt: input.accessTokenExpiresAt,
      encryptedAccessToken,
      encryptedRefreshToken,
      csrfToken: input.csrfToken,
      csrfHash: await sha256Hex(input.csrfToken),
      status: "active",
      refreshState: null,
      idempotency: {}
    };
    await this.ctx.storage.put("session", record);
    const idleMs = Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000;
    try {
      await this.ctx.storage.setAlarm(Math.min(record.absoluteExpiresAt, record.lastActivityAt + idleMs));
    } catch (error) {
      await this.ctx.storage.deleteAll().catch(() => null);
      throw error;
    }
    return true;
  }

  async readRecord() {
    return this.ctx.storage.get("session");
  }

  async invalidate(record, status = "revoked") {
    record.status = status;
    record.refreshState = status === "reauth_required" ? "in_doubt" : null;
    record.encryptedAccessToken = null;
    record.encryptedRefreshToken = null;
    record.csrfToken = null;
    record.csrfHash = null;
    record.idempotency = {};
    await this.ctx.storage.put("session", record);
    await this.ctx.storage.deleteAll();
  }

  async activeRecord(now, touch = true) {
    let record = await this.readRecord();
    if (!record || record.status !== "active") return null;

    if (record.refreshState === "refreshing" && !this.refreshPromise) {
      await this.invalidate(record, "reauth_required");
      return null;
    }

    if (now >= record.absoluteExpiresAt ||
        now >= record.refreshTokenExpiresAt ||
        now - record.lastActivityAt >= Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000) {
      await this.invalidate(record, "expired");
      return null;
    }

    if (this.refreshPromise) {
      await this.refreshPromise.catch(() => null);
      record = await this.readRecord();
      if (!record || record.status !== "active") return null;
    }

    if (touch) {
      record.lastActivityAt = now;
      await this.ctx.storage.put("session", record);
      const idleMs = Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000;
      await this.ctx.storage.setAlarm(Math.min(record.absoluteExpiresAt, now + idleMs));
    }
    return record;
  }

  async getSession(now) {
    const record = await this.activeRecord(now, true);
    if (!record) return { authenticated: false };
    return {
      authenticated: true,
      user: record.user,
      csrfToken: record.csrfToken,
      expiresAt: Math.min(
        record.absoluteExpiresAt,
        record.lastActivityAt + Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000
      ),
      absoluteExpiresAt: record.absoluteExpiresAt
    };
  }

  async authorizeMutation(input) {
    const record = await this.activeRecord(input.now, true);
    if (!record) return { ok: false, reason: "session_expired" };
    const suppliedHash = await sha256Hex(String(input.csrfToken || ""));
    if (!constantTimeEqual(suppliedHash, record.csrfHash)) return { ok: false, reason: "csrf_invalid" };
    return { ok: true };
  }

  async getAccessToken(now) {
    let record = await this.activeRecord(now, true);
    if (!record) throw new Error("session_expired");

    if (record.refreshState === "refreshing") {
      if (this.refreshPromise) {
        await this.refreshPromise;
        record = await this.activeRecord(now, true);
        if (!record) throw new Error("session_expired");
      } else {
        await this.invalidate(record, "reauth_required");
        throw new Error("reauth_required");
      }
    }

    if (record.accessTokenExpiresAt > now + 120000) {
      return openSecret(
        record.encryptedAccessToken,
        this.env,
        "session:" + record.sessionId + ":user:" + String(record.user.id) + ":access"
      );
    }

    if (now >= record.refreshTokenExpiresAt || !record.encryptedRefreshToken) {
      await this.invalidate(record, "reauth_required");
      throw new Error("reauth_required");
    }

    if (!this.refreshPromise) {
      this.refreshPromise = this.performRefresh(record, now);
    }
    try {
      return await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }

  async performRefresh(record, now) {
    record.refreshState = "refreshing";
    record.refreshStartedAt = now;
    await this.ctx.storage.put("session", record);

    let refreshToken;
    try {
      refreshToken = await openSecret(
        record.encryptedRefreshToken,
        this.env,
        "session:" + record.sessionId + ":user:" + String(record.user.id) + ":refresh"
      );
    } catch {
      await this.invalidate(record, "reauth_required");
      throw new Error("reauth_required");
    }

    let response;
    try {
      response = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
          client_id: this.env.GITHUB_CLIENT_ID,
          client_secret: this.env.GITHUB_CLIENT_SECRET,
          grant_type: "refresh_token",
          refresh_token: refreshToken
        }),
        signal: AbortSignal.timeout(15000)
      });
    } catch {
      await this.invalidate(record, "reauth_required");
      throw new Error("reauth_required");
    }

    const tokenData = await response.json().catch(() => ({}));
    const accessToken = typeof tokenData.access_token === "string" ? tokenData.access_token : "";
    const nextRefreshToken = typeof tokenData.refresh_token === "string" ? tokenData.refresh_token : "";
    const expiresIn = Number(tokenData.expires_in);
    const refreshExpiresIn = Number(tokenData.refresh_token_expires_in);

    if (!response.ok || !accessToken || !nextRefreshToken ||
        !Number.isFinite(expiresIn) || expiresIn <= 0 ||
        !Number.isFinite(refreshExpiresIn) || refreshExpiresIn <= 0) {
      await this.invalidate(record, "reauth_required");
      throw new Error("reauth_required");
    }

    try {
      const encryptedAccessToken = await sealSecret(
        accessToken, this.env, "session:" + record.sessionId + ":user:" + String(record.user.id) + ":access"
      );
      const encryptedRefreshToken = await sealSecret(
        nextRefreshToken, this.env, "session:" + record.sessionId + ":user:" + String(record.user.id) + ":refresh"
      );
      const refreshedAt = Date.now();
      if (refreshedAt >= record.absoluteExpiresAt) {
        await this.ctx.storage.deleteAll();
        throw new Error("reauth_required");
      }
      record.encryptedAccessToken = encryptedAccessToken;
      record.encryptedRefreshToken = encryptedRefreshToken;
      record.accessTokenExpiresAt = refreshedAt + expiresIn * 1000;
      record.refreshTokenExpiresAt = refreshedAt + refreshExpiresIn * 1000;
      record.absoluteExpiresAt = Math.min(record.absoluteExpiresAt, record.refreshTokenExpiresAt);
      record.refreshState = null;
      delete record.refreshStartedAt;
      await this.ctx.storage.put("session", record);
      const idleMs = Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000;
      await this.ctx.storage.setAlarm(Math.min(record.absoluteExpiresAt, record.lastActivityAt + idleMs));
      return accessToken;
    } catch {
      // GitHub may already have invalidated the previous refresh token. Never retry it.
      await this.invalidate(record, "reauth_required").catch(() => null);
      throw new Error("reauth_required");
    }
  }

  async beginMutation(input) {
    const record = await this.activeRecord(input.now, true);
    if (!record) return { state: "expired" };
    const entries = record.idempotency || {};
    for (const [key, item] of Object.entries(entries)) {
      if (input.now - item.createdAt > 86400000 && item.state === "complete") delete entries[key];
    }
    const existing = entries[input.key];
    if (existing) {
      if (!constantTimeEqual(existing.bodyHash, input.bodyHash)) return { state: "conflict" };
      if (existing.state === "complete") return { state: "complete", result: existing.result };
      return { state: "pending" };
    }
    const keys = Object.keys(entries);
    if (keys.length >= 128) {
      const completed = keys
        .filter(key => entries[key].state === "complete")
        .sort((a, b) => entries[a].createdAt - entries[b].createdAt);
      while (Object.keys(entries).length >= 128 && completed.length) delete entries[completed.shift()];
      if (Object.keys(entries).length >= 128) return { state: "capacity" };
    }
    entries[input.key] = { bodyHash: input.bodyHash, createdAt: input.now, state: "pending" };
    record.idempotency = entries;
    await this.ctx.storage.put("session", record);
    return { state: "new" };
  }

  async completeMutation(input) {
    const record = await this.readRecord();
    if (!record || !record.idempotency || !record.idempotency[input.key]) return false;
    const item = record.idempotency[input.key];
    if (!constantTimeEqual(item.bodyHash, input.bodyHash)) return false;
    item.state = "complete";
    item.completedAt = input.now;
    item.result = input.result;
    await this.ctx.storage.put("session", record);
    return true;
  }

  async revoke() {
    await this.ctx.storage.deleteAll();
    return true;
  }

  async alarm() {
    const record = await this.readRecord();
    if (!record || record.status !== "active") {
      await this.ctx.storage.deleteAll();
      return;
    }
    const now = Date.now();
    const idleMs = Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000;
    if (now >= record.absoluteExpiresAt || now >= record.refreshTokenExpiresAt ||
        now - record.lastActivityAt >= idleMs) {
      await this.ctx.storage.deleteAll();
      return;
    }
    await this.ctx.storage.setAlarm(Math.max(now + 1000, Math.min(record.absoluteExpiresAt, record.lastActivityAt + idleMs)));
  }
}
