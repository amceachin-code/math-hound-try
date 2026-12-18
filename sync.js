/*
 * Signed-in saving for Times Tables Games: the page's side of the sync
 * Worker (worker/). It has no DOM in it, so the timing rules that keep a
 * child's progress safe can be tested in Node (tests/sync.test.js). In the
 * browser it attaches to window.Sync; in Node it is module.exports.
 *
 * Each rule answers a way progress could be lost or leak:
 * - The session lives in storage, not here, and is read fresh each time,
 *   so a sign-out, sign-in, or deletion in another tab is seen at once.
 * - A save is tied to the account it was sent for. Its reply is dropped if
 *   the stored sign-in is no longer that account's (signed out, deleted,
 *   someone else signed in), so a late reply can never put progress back.
 *   The token itself may change under a save: every successful save answers
 *   with a fresh token, which the device adopts, so a device in use stays
 *   signed in past a token's life.
 * - Signing out tells the Worker (POST /signout), so the sign-in ends on
 *   every device, not only in this browser's storage; if the Worker cannot
 *   be reached the device still clears itself, and the token runs out on
 *   its own.
 * - One save at a time. Saves asked for while one runs become a single
 *   follow-up, and everyone waiting gets the follow-up's result.
 * - A failed save is retried, waiting 20 seconds and doubling up to five
 *   minutes, and at once when the connection comes back.
 * - Deleting stops all saving first, so nothing from this tab reaches the
 *   Worker after the deletion.
 * - A different child signing in on a device whose last sign-in ran out
 *   starts from a clear device, so one child's progress never goes into
 *   another's account. The first child's progress is set aside on the
 *   device, not erased (play after a sign-in runs out is never saved), and
 *   comes back when that child signs in there again.
 * - Sign-out keeps saving until nothing new has arrived, and clearing the
 *   device is reported, so open screens can let go of the old progress.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Sync = api;
})(this, function () {
  "use strict";

  const MAX_RETRY_MS = 300000;       // five minutes between tries at most
  const KEEPALIVE_LIMIT = 60000;     // bytes; browsers cap a keep-alive request's body at 64 KB
  const TIMEOUT_MS = 15000;          // a request that takes longer is given up as unreachable, so a stalled save cannot block the rest
  const ASIDE_DAYS = 30;             // progress set aside for another child is kept this long, then dropped

  /**
   * One device's account. `deps`:
   *   url        the Worker's address
   *   core       GamesCore (mergeProgress, normalizeProgress, sessionActive, tokenUser)
   *   store      { get(key), set(key, value), remove(key) } over localStorage, JSON in and out
   *   keys       { progress, account, aside }: the storage keys (aside holds
   *              progress set aside for other children, by account id)
   *   fetch, setTimer, clearTimer, now: the browser's, or fakes in tests
   *   quietMs    how long a save waits for quiet before it is sent
   *   timeoutMs  how long a request may take before it counts as unreachable (TIMEOUT_MS unless set)
   *   onChange(kind): "status" (saving, saved, waiting, offline, idle), "session"
   *              (signed in, out, or expired in this tab), "progress" (a save
   *              brought in something new), "cleared" (this device's progress
   *              was cleared or set aside; open screens hold stale progress),
   *              "elsewhere" (another tab changed who is signed in)
   */
  function createAccount(deps) {
    const { core, store, keys } = deps;
    let status = "idle";
    let timer = null;
    let running = null;      // the save in flight
    let queued = null;       // the follow-up waiting for it
    let deleting = false;    // while set, nothing is sent but the DELETE
    let failures = 0;        // saves failed in a row, for the back-off
    let pending = false;     // this device may have progress the account lacks

    // Progress set aside for other children (see startSession) is dropped after ASIDE_DAYS, checked when the account
    // is created (every page load) and at each sign-in, so nothing lingers on a shared device past its use.
    pruneAside();

    function session() {
      const s = store.get(keys.account);
      return s && typeof s === "object" ? s : null;
    }
    function signedIn() { return core.sessionActive(session(), deps.now()); }
    /** True while the stored sign-in is the same account's as `token` (the token itself may have been renewed since). */
    function holds(token) { const s = session(); return Boolean(s && core.tokenUser(s.token) !== null && core.tokenUser(s.token) === core.tokenUser(token)); }
    function setStatus(next) {
      if (status === next) return;
      status = next;
      deps.onChange("status");
    }
    /** The record in a fixed key order, so two records can be compared by text. */
    // Each copy banks the dog's level before a join (Issue #121): two copies that both lack the level section join
    // without one, and what one of them had learned could be lost. A core without withLevel leaves the copy as it is.
    function banked(p) { return typeof core.withLevel === "function" ? core.withLevel(p) : p; }
    function canonical(p) { return JSON.stringify(core.mergeProgress(p, null)); }

    /**
     * Call the Worker. Resolves with the reply's JSON (null for 204); rejects
     * with `status` set (0 when unreachable, which includes a request that
     * takes longer than timeoutMs: it is abandoned, so a stalled save cannot
     * hold up sign-out or the next save).
     */
    async function call(method, path, body, token, keepalive) {
      const headers = { "Content-Type": "application/json" };
      if (token) headers.Authorization = "Bearer " + token;
      const init = { method, headers };
      if (body !== undefined) init.body = JSON.stringify(body);
      if (keepalive && init.body && new TextEncoder().encode(init.body).length < KEEPALIVE_LIMIT) init.keepalive = true;
      const control = typeof AbortController === "function" ? new AbortController() : null;
      if (control) init.signal = control.signal;
      const limit = control ? deps.setTimer(() => control.abort(), deps.timeoutMs || TIMEOUT_MS) : null;
      let res;
      try {
        res = await deps.fetch(deps.url + path, init);
      } catch {
        throw Object.assign(new Error("unreachable"), { status: 0 });
      } finally {
        if (limit) deps.clearTimer(limit);
      }
      const data = res.status === 204 ? null : await res.json().catch(() => null);
      if (!res.ok) throw Object.assign(new Error((data && data.error) || "HTTP " + res.status), { status: res.status });
      return data;
    }

    /** Mark this token's session expired, if it is still the stored one, keeping the device's progress. */
    function expire(token) {
      if (!holds(token)) return;
      store.set(keys.account, Object.assign({}, session(), { expiresAt: 0 }));
      deps.onChange("session");
    }

    /** Save `ms` from now, replacing any save already waiting. Does nothing signed out or while deleting. */
    function syncLater(ms = deps.quietMs) {
      if (!signedIn() || deleting) return;
      pending = true;
      if (!running) setStatus("waiting");   // "saved" would be untrue while new progress waits
      deps.clearTimer(timer);
      timer = deps.setTimer(() => { timer = null; syncNow(); }, ms);
    }

    /** The set-aside map, with entries older than ASIDE_DAYS (and entries from before a time was kept) dropped. */
    function pruneAside() {
      const aside = store.get(keys.aside);
      if (!aside || typeof aside !== "object") return {};
      const kept = {};
      for (const user of Object.keys(aside)) {
        const entry = aside[user];
        if (entry && typeof entry === "object" && entry.progress && entry.at > deps.now() - ASIDE_DAYS * 86400000) kept[user] = entry;
      }
      if (Object.keys(kept).length !== Object.keys(aside).length) {
        if (Object.keys(kept).length) store.set(keys.aside, kept);
        else store.remove(keys.aside);
      }
      return kept;
    }

    /** Save now. Resolves true when the account has everything this device had when the save was sent. */
    function syncNow(opts) {
      deps.clearTimer(timer);
      timer = null;
      if (!signedIn() || deleting) return Promise.resolve(false);
      if (running) {
        if (!queued) queued = running.then(() => { queued = null; return run(opts); });
        return queued;
      }
      return run(opts);
    }

    function run(opts) {
      const s = session();
      if (deleting || !core.sessionActive(s, deps.now())) return Promise.resolve(false);
      const token = s.token;
      pending = false;
      setStatus("saving");
      running = (async () => {
        try {
          const reply = await call("PUT", "/progress", { progress: core.normalizeProgress(store.get(keys.progress)) }, token, opts && opts.keepalive);
          if (!holds(token)) { setStatus("idle"); return false; }   // signed out, deleted, or someone else: drop it
          const current = store.get(keys.progress);
          const merged = core.mergeProgress(banked(current), banked(reply.progress));
          const changed = canonical(merged) !== canonical(current);
          store.set(keys.progress, merged);
          // The reply's fresh token, when it carries one, replaces the stored one: the same account, more life.
          const renewed = typeof reply.token === "string" && reply.expiresAt > deps.now() ? { token: reply.token, expiresAt: reply.expiresAt } : {};
          store.set(keys.account, Object.assign({}, session(), renewed, { savedAt: deps.now() }));
          failures = 0;
          setStatus(pending ? "waiting" : "saved");   // "saved" only when nothing arrived during the save
          if (changed) deps.onChange("progress");
          return true;
        } catch (e) {
          if (!holds(token)) { setStatus("idle"); return false; }
          if (e.status === 401) {
            pending = false;
            setStatus("idle");
            expire(token);
            return false;
          }
          failures++;
          setStatus("offline");
          syncLater(Math.min(deps.quietMs * 2 ** (failures - 1), MAX_RETRY_MS));
          return false;
        }
      })().finally(() => { running = null; });
      return running;
    }

    /**
     * Back from Google with a code: trade it for a session and save.
     * When the device's last sign-in belonged to someone else, its progress
     * is set aside under that child's account id rather than erased: once a
     * sign-in runs out, play goes on but is never saved, so the device may
     * hold work their account lacks. Progress set aside for the child now
     * signing in comes back first. Resolves { setAside }; rejects with the
     * Worker's `status` if the sign-in fails.
     */
    async function startSession({ code, verifier, redirectUri }) {
      const reply = await call("POST", "/session", { code, verifier, redirectUri });
      const old = session();
      const oldUser = old && core.tokenUser(old.token);
      const newUser = core.tokenUser(reply.token);
      const setAside = Boolean(old && oldUser !== newUser);
      const aside = pruneAside();
      if (setAside) {
        const current = store.get(keys.progress);
        if (current && oldUser) aside[oldUser] = { at: deps.now(), progress: core.mergeProgress(aside[oldUser] ? banked(aside[oldUser].progress) : null, banked(current)) };
        store.remove(keys.progress);
      }
      if (newUser && aside[newUser]) {
        store.set(keys.progress, core.mergeProgress(banked(store.get(keys.progress)), banked(aside[newUser].progress)));
        delete aside[newUser];
      }
      if (Object.keys(aside).length) store.set(keys.aside, aside);
      else store.remove(keys.aside);
      store.set(keys.account, { token: reply.token, expiresAt: reply.expiresAt, savedAt: null });
      failures = 0;
      setStatus("idle");
      deps.onChange("session");
      if (setAside) deps.onChange("cleared");
      await syncNow();
      return { setAside };
    }

    /**
     * Sign out: clear this device's progress and session, since the progress
     * is safe in the account and the next child on a shared device should not
     * see it. First the account must have it all: saving repeats while new
     * answers keep arriving during a save (a few rounds at most). If the
     * account cannot be reached, resolves { ok: false } and changes nothing,
     * unless `anyway`. Refused while the account is being deleted, since the
     * delete keeps the device's progress.
     */
    async function signOut({ anyway } = {}) {
      if (deleting) return { ok: false, reason: "deleting" };
      if (!anyway) {
        for (let round = 0; ; round++) {
          if (!(await syncNow())) return { ok: false };
          if (!pending) break;
          if (round >= 4) return { ok: false };
        }
      }
      if (deleting) return { ok: false, reason: "deleting" };
      deps.clearTimer(timer);
      timer = null;
      pending = false;
      failures = 0;
      // End the sign-in on the Worker too, so it holds on every device. Best effort and not waited for: the device
      // clears itself either way, and the token runs out on its own if the Worker cannot be reached.
      const s = session();
      store.remove(keys.account);
      store.remove(keys.progress);
      setStatus("idle");
      deps.onChange("session");
      deps.onChange("cleared");
      if (s && s.token) call("POST", "/signout", undefined, s.token).catch(() => null);
      return { ok: true };
    }

    /**
     * Delete the account's record on the Worker and sign out, keeping this
     * device's progress. Saving stops first: a save in flight is let finish
     * and a waiting one is cancelled, so no save lands after the delete.
     * Resolves { ok } or { ok: false, reason: "expired" | "offline" | "signed-out" }.
     */
    async function deleteAccount() {
      const s = session();
      if (!s) return { ok: false, reason: "signed-out" };
      deleting = true;
      deps.clearTimer(timer);
      timer = null;
      try {
        while (running || queued) await (queued || running).catch(() => false);
        try {
          await call("DELETE", "/account", undefined, s.token);
        } catch (e) {
          if (e.status === 401) { expire(s.token); return { ok: false, reason: "expired" }; }
          return { ok: false, reason: "offline" };
        }
        if (holds(s.token)) store.remove(keys.account);
        pending = false;
        failures = 0;
        setStatus("idle");
        deps.onChange("session");
        return { ok: true };
      } finally {
        deleting = false;
      }
    }

    /**
     * A storage event from another tab. Only a change of account matters: a
     * save there only updates the save time and may renew the token for the
     * same account. When the account changes (signed out, signed in,
     * deleted), this tab stops its waiting save and is told, since its
     * screens may hold the last child's progress.
     */
    function storageChanged(key, oldValue, newValue) {
      if (key !== keys.account && key !== null) return;
      const userIn = (text) => { try { const s = JSON.parse(text); return s && s.token ? core.tokenUser(s.token) : null; } catch { return null; } };
      if (key !== null && userIn(oldValue) === userIn(newValue)) return;
      deps.clearTimer(timer);
      timer = null;
      pending = false;
      setStatus("idle");
      deps.onChange("elsewhere");
    }

    /** The page is being hidden or closed: send a waiting save now, with keep-alive so closing the tab does not cancel it. */
    function hidden() {
      if (pending && signedIn()) syncNow({ keepalive: true });
    }

    /** The connection is back: retry a failed or waiting save at once. */
    function online() {
      if (pending) syncLater(0);
    }

    /**
     * The account's saved record, as the Worker holds it, for "Download my
     * progress" on the account screen: a parent sitting with the child can
     * see exactly what is stored. Rejects with `status` like a save would.
     */
    async function download() {
      const s = session();
      if (!core.sessionActive(s, deps.now())) throw Object.assign(new Error("signed out"), { status: 401 });
      const reply = await call("GET", "/progress", undefined, s.token);
      return reply.progress;
    }

    return {
      session, signedIn, status: () => status, pending: () => pending,   // pending: read by tests/sync.test.js only
      syncLater, syncNow, startSession, signOut, deleteAccount, download, storageChanged, hidden, online
    };
  }

  return { createAccount };
});
