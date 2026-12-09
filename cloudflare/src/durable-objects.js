import { DurableObject } from "cloudflare:workers";
import { openSecret, sealSecret, sha256Hex, constantTimeEqual } from "./security.js";

export class OAuthTransaction extends DurableObject {
  async create(input) {
    const verifier = await sealSecret(input.verifier, this.env, "oauth-verifier:" + input.stateHash);
    const created = await this.ctx.storage.transaction(async txn => {
      const existing = await txn.get("transaction");
      if (existing) return false;
      await txn.put("transaction", {
        stateHash: input.stateHash,
        bindingHash: input.bindingHash,
        verifier,
        createdAt: input.now,
        expiresAt: input.expiresAt,
        status: "pending"
      });
      return true;
    });
    if (!created) return false;
    try {
      await this.ctx.storage.setAlarm(input.expiresAt);
    } catch (error) {
      await this.ctx.storage.delete("transaction").catch(() => null);
      throw error;
    }
    return true;
  }

  async consume(input) {
    // Atomic read-and-delete: concurrent callbacks cannot both obtain the verifier.
    const result = await this.ctx.storage.transaction(async txn => {
      const record = await txn.get("transaction");
      if (!record || record.status !== "pending") return { ok: false, reason: "already_used" };
      if (input.now >= record.expiresAt) {
        await txn.delete("transaction");
        return { ok: false, reason: "expired" };
      }
      if (!constantTimeEqual(record.stateHash, input.stateHash) ||
          !constantTimeEqual(record.bindingHash, input.bindingHash)) {
        return { ok: false, reason: "binding_mismatch" };
      }
      await txn.delete("transaction");
      return { ok: true, envelope: record.verifier, stateHash: record.stateHash };
    });
    if (!result.ok) return result;
    try {
      const verifier = await openSecret(
        result.envelope, this.env, "oauth-verifier:" + result.stateHash
      );
      return { ok: true, verifier };
    } catch {
      return { ok: false, reason: "verifier_decryption_failed" };
    }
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

  idleMilliseconds() {
    return Number(this.env.SESSION_IDLE_SECONDS || 2592000) * 1000;
  }

  async create(input) {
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
    const created = await this.ctx.storage.transaction(async txn => {
      const existing = await txn.get("session");
      if (existing) return false;
      await txn.put("session", record);
      return true;
    });
    if (!created) return false;
    try {
      await this.ctx.storage.setAlarm(Math.min(
        record.absoluteExpiresAt,
        record.lastActivityAt + this.idleMilliseconds()
      ));
    } catch (error) {
      await this.ctx.storage.delete("session").catch(() => null);
      throw error;
    }
    return true;
  }

  async activeRecord(now, touch = true) {
    const result = await this.ctx.storage.transaction(async txn => {
      const record = await txn.get("session");
      if (!record || record.status !== "active") return null;

      if (now >= record.absoluteExpiresAt ||
          now >= record.refreshTokenExpiresAt ||
          now - record.lastActivityAt >= this.idleMilliseconds()) {
        await txn.delete("session");
        return null;
      }

      if (record.refreshState === "refreshing" && !this.refreshPromise) {
        // A persisted refresh marker without an in-memory owner means the isolate
        // may have died after GitHub rotated the token. Never retry the old pair.
        await txn.delete("session");
        return null;
      }

      if (touch) {
        record.lastActivityAt = now;
        await txn.put("session", record);
      }
      return record;
    });

    if (!result) return null;
    if (touch) {
      const nextAlarm = result.refreshState === "refreshing"
        ? Date.now() + 20000
        : Math.min(result.absoluteExpiresAt, result.lastActivityAt + this.idleMilliseconds());
      await this.ctx.storage.setAlarm(nextAlarm);
    }

    if (result.refreshState === "refreshing") {
      if (!this.refreshPromise) {
        await this.ctx.storage.deleteAll();
        return null;
      }
      await this.refreshPromise.catch(() => null);
      return this.activeRecord(Date.now(), touch);
    }
    return result;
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
        record.lastActivityAt + this.idleMilliseconds()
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
    const record = await this.activeRecord(now, true);
    if (!record) throw new Error("session_expired");

    if (record.accessTokenExpiresAt > now + 120000) {
      try {
        return await openSecret(
          record.encryptedAccessToken,
          this.env,
          "session:" + record.sessionId + ":user:" + String(record.user.id) + ":access"
        );
      } catch {
        await this.ctx.storage.deleteAll().catch(() => null);
        throw new Error("reauth_required");
      }
    }

    if (now >= record.refreshTokenExpiresAt || !record.encryptedRefreshToken) {
      await this.ctx.storage.deleteAll();
      throw new Error("reauth_required");
    }

    if (!this.refreshPromise) this.refreshPromise = this.performRefresh(Date.now());
    const refresh = this.refreshPromise;
    try {
      return await refresh;
    } finally {
      if (this.refreshPromise === refresh) this.refreshPromise = null;
    }
  }

  async performRefresh(now) {
    try {
      // Install the watchdog before persisting the in-flight marker. If the
      // isolate dies between these operations, the alarm sees an ordinary
      // active session and safely restores its normal expiry deadline.
      await this.ctx.storage.setAlarm(Date.now() + 20000);
      const record = await this.ctx.storage.transaction(async txn => {
        const current = await txn.get("session");
        if (!current || current.status !== "active" ||
            now >= current.absoluteExpiresAt || now >= current.refreshTokenExpiresAt ||
            current.refreshState === "refreshing") return null;
        current.refreshState = "refreshing";
        current.refreshStartedAt = now;
        await txn.put("session", current);
        return current;
      });
      if (!record) throw new Error("reauth_required");

      const refreshToken = await openSecret(
        record.encryptedRefreshToken,
        this.env,
        "session:" + record.sessionId + ":user:" + String(record.user.id) + ":refresh"
      );

      const response = await fetch("https://github.com/login/oauth/access_token", {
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

      const tokenData = await response.json().catch(() => ({}));
      const accessToken = typeof tokenData.access_token === "string" ? tokenData.access_token : "";
      const nextRefreshToken = typeof tokenData.refresh_token === "string" ? tokenData.refresh_token : "";
      const expiresIn = Number(tokenData.expires_in);
      const refreshExpiresIn = Number(tokenData.refresh_token_expires_in);

      if (!response.ok || !accessToken || !nextRefreshToken ||
          !Number.isFinite(expiresIn) || expiresIn <= 0 ||
          !Number.isFinite(refreshExpiresIn) || refreshExpiresIn <= 0) {
        throw new Error("reauth_required");
      }

      const userId = String(record.user.id);
      const encryptedAccessToken = await sealSecret(
        accessToken, this.env, "session:" + record.sessionId + ":user:" + userId + ":access"
      );
      const encryptedRefreshToken = await sealSecret(
        nextRefreshToken, this.env, "session:" + record.sessionId + ":user:" + userId + ":refresh"
      );
      const refreshedAt = Date.now();

      const updated = await this.ctx.storage.transaction(async txn => {
        const current = await txn.get("session");
        if (!current || current.status !== "active" || current.refreshState !== "refreshing") return null;
        if (refreshedAt >= current.absoluteExpiresAt) {
          await txn.delete("session");
          return null;
        }
        current.encryptedAccessToken = encryptedAccessToken;
        current.encryptedRefreshToken = encryptedRefreshToken;
        current.accessTokenExpiresAt = refreshedAt + expiresIn * 1000;
        current.refreshTokenExpiresAt = refreshedAt + refreshExpiresIn * 1000;
        current.absoluteExpiresAt = Math.min(current.absoluteExpiresAt, current.refreshTokenExpiresAt);
        current.refreshState = null;
        delete current.refreshStartedAt;
        await txn.put("session", current);
        return {
          absoluteExpiresAt: current.absoluteExpiresAt,
          lastActivityAt: current.lastActivityAt
        };
      });
      if (!updated) throw new Error("reauth_required");

      await this.ctx.storage.setAlarm(Math.min(
        updated.absoluteExpiresAt,
        updated.lastActivityAt + this.idleMilliseconds()
      ));
      return accessToken;
    } catch {
      // The provider may already have invalidated the old refresh token.
      // Deleting the record is safer than ever retrying an ambiguous old token.
      await this.ctx.storage.deleteAll().catch(() => null);
      throw new Error("reauth_required");
    }
  }

  async beginMutation(input) {
    const result = await this.ctx.storage.transaction(async txn => {
      const record = await txn.get("session");
      if (!record || record.status !== "active") return { state: "expired" };
      if (input.now >= record.absoluteExpiresAt ||
          input.now >= record.refreshTokenExpiresAt ||
          input.now - record.lastActivityAt >= this.idleMilliseconds()) {
        await txn.delete("session");
        return { state: "expired" };
      }
      if (record.refreshState === "refreshing") return { state: "refreshing" };

      record.lastActivityAt = input.now;
      const entries = record.idempotency || {};
      for (const [key, item] of Object.entries(entries)) {
        if (input.now - item.createdAt > 86400000 && item.state === "complete") delete entries[key];
      }
      const existing = entries[input.key];
      if (existing) {
        if (!constantTimeEqual(existing.bodyHash, input.bodyHash)) {
          record.idempotency = entries;
          await txn.put("session", record);
          return { state: "conflict" };
        }
        record.idempotency = entries;
        await txn.put("session", record);
        if (existing.state === "complete") return { state: "complete", result: existing.result };
        return { state: "pending" };
      }

      const keys = Object.keys(entries);
      if (keys.length >= 128) {
        const completed = keys
          .filter(key => entries[key].state === "complete")
          .sort((a, b) => entries[a].createdAt - entries[b].createdAt);
        while (Object.keys(entries).length >= 128 && completed.length) delete entries[completed.shift()];
        if (Object.keys(entries).length >= 128) {
          record.idempotency = entries;
          await txn.put("session", record);
          return { state: "capacity" };
        }
      }
      entries[input.key] = { bodyHash: input.bodyHash, createdAt: input.now, state: "pending" };
      record.idempotency = entries;
      await txn.put("session", record);
      return { state: "new" };
    });

    if (result.state === "refreshing") {
      if (!this.refreshPromise) {
        await this.ctx.storage.deleteAll();
        return { state: "expired" };
      }
      await this.refreshPromise.catch(() => null);
      return this.beginMutation({ ...input, now: Date.now() });
    }

    if (result.state !== "expired") {
      const record = await this.ctx.storage.get("session");
      if (record && record.status === "active") {
        const nextAlarm = record.refreshState === "refreshing"
          ? Date.now() + 20000
          : Math.min(record.absoluteExpiresAt, record.lastActivityAt + this.idleMilliseconds());
        await this.ctx.storage.setAlarm(nextAlarm);
      }
    }
    return result;
  }

  async completeMutation(input) {
    return this.ctx.storage.transaction(async txn => {
      const record = await txn.get("session");
      if (!record || !record.idempotency || !record.idempotency[input.key]) return false;
      const item = record.idempotency[input.key];
      if (!constantTimeEqual(item.bodyHash, input.bodyHash)) return false;
      item.state = "complete";
      item.completedAt = input.now;
      item.result = input.result;
      await txn.put("session", record);
      return true;
    });
  }

  async revoke() {
    await this.ctx.storage.deleteAll();
    return true;
  }

  async alarm() {
    const result = await this.ctx.storage.transaction(async txn => {
      const record = await txn.get("session");
      if (!record || record.status !== "active") {
        if (record) await txn.delete("session");
        return null;
      }
      const now = Date.now();
      if (now >= record.absoluteExpiresAt || now >= record.refreshTokenExpiresAt ||
          now - record.lastActivityAt >= this.idleMilliseconds() ||
          (record.refreshState === "refreshing" && !this.refreshPromise)) {
        await txn.delete("session");
        return null;
      }
      if (record.refreshState === "refreshing" && this.refreshPromise) {
        return { retryAt: now + 5000 };
      }
      return {
        absoluteExpiresAt: record.absoluteExpiresAt,
        lastActivityAt: record.lastActivityAt
      };
    });
    if (result) {
      const now = Date.now();
      if (result.retryAt) {
        await this.ctx.storage.setAlarm(result.retryAt);
      } else {
        await this.ctx.storage.setAlarm(Math.max(
          now + 1000,
          Math.min(result.absoluteExpiresAt, result.lastActivityAt + this.idleMilliseconds())
        ));
      }
    }
  }
}
