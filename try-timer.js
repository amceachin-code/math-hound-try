/*
 * The ten-minute clock of the public web preview (try.hearthandwit.com, Issue #398).
 *
 * What it is: a soft limit. It counts the seconds the page is on screen, keeps the
 * total in the browser's localStorage, and when ten minutes are used it covers the
 * game with a card that points to the App Store. A reload does not reset it. Clearing
 * the browser's data does, and so does a private window; that is accepted (owner,
 * 2026-12-18): the preview exists to show what the game looks like, not to guard it.
 *
 * Why it counts visible time and not the time since the first visit: a parent who
 * opens the page, gets called away, and comes back has not used ten minutes of looking.
 *
 * Why the logic is a plain function (createClock): tests/try-timer.test.js runs it in
 * node with a fake clock and a fake storage, so the arithmetic is proved without a
 * browser. The part that touches the page is small and sits below it.
 *
 * Safari 15 safe: no regex lookbehind, no .at(), no Object.hasOwn (the demo had to be
 * fixed for those, Issue #385).
 */
(function () {
  "use strict";

  var KEY = "try-preview-used-ms";
  var LIMIT_MS = 10 * 60 * 1000;
  var STORE_URL = "https://apps.apple.com/us/app/math-hound/id6832071385";
  var SITE_URL = "https://hearthandwit.com/math-hound/";

  /**
   * Makes the clock. `storage` is anything with getItem/setItem (localStorage, or a
   * fake); `limitMs` is the allowance. The clock never throws: a browser that blocks
   * storage still gets a working clock, it just starts over on each reload.
   */
  function createClock(storage, limitMs) {
    var used = 0;
    try {
      var raw = storage.getItem(KEY);
      // Strict reading: only a plain non-negative integer counts, so a blank or a
      // stray string never reads as 0 by accident, and a huge value just ends the preview.
      if (raw !== null && /^(0|[1-9]\d{0,12})$/.test(raw)) used = Number(raw);
    } catch (e) { /* storage blocked: start from zero */ }

    function save() {
      try { storage.setItem(KEY, String(used)); } catch (e) { /* ignore */ }
    }

    return {
      /** Adds `ms` of visible time (never negative, never more than 5 s per call, so a sleeping laptop is not charged). */
      add: function (ms) {
        if (!(ms > 0)) return;
        used = Math.min(used + Math.min(ms, 5000), limitMs);
        save();
      },
      used: function () { return used; },
      left: function () { return Math.max(0, limitMs - used); },
      over: function () { return used >= limitMs; }
    };
  }

  /** "7:05" for 425000 ms, rounding up so the pill never shows 0:00 before the end. */
  function format(ms) {
    var s = Math.ceil(ms / 1000);
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { createClock: createClock, format: format, KEY: KEY, LIMIT_MS: LIMIT_MS };
  }
  if (typeof document === "undefined") return;

  // ---- The page side -------------------------------------------------------

  var storage;
  try { storage = window.localStorage; } catch (e) { storage = { getItem: function () { return null; }, setItem: function () {} }; }
  var clock = createClock(storage, LIMIT_MS);

  var pill = null;
  var card = null;
  var warned = false;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function showCard() {
    if (card) return;
    card = el("div", "try-card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "try-card-title");
    var box = el("div", "try-card-box");
    var h = el("h2", "", "That was your ten minutes");
    h.id = "try-card-title";
    box.appendChild(h);
    box.appendChild(el("p", "", "This is a preview of Math Hound. The full game has every house, every level and no time limit."));
    var a = el("a", "try-card-link", "Get Math Hound on the App Store");
    a.href = STORE_URL;
    box.appendChild(a);
    var b = el("a", "try-card-more", "Read more about Math Hound");
    b.href = SITE_URL;
    box.appendChild(b);
    card.appendChild(box);
    document.body.appendChild(card);
    // The game behind the card must not take focus or taps. `inert` is Safari 15.5+;
    // on older Safari the opaque card still covers it, which is the part that matters.
    var kids = document.body.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i] !== card) { kids[i].setAttribute("inert", ""); kids[i].setAttribute("aria-hidden", "true"); }
    }
    if (pill) pill.hidden = true;
    a.focus();
  }

  function tick(ms) {
    if (clock.over()) { showCard(); return; }
    clock.add(ms);
    if (pill) pill.textContent = "Preview: " + format(clock.left()) + " left";
    if (!warned && clock.left() <= 60000) {
      warned = true;
      var live = document.getElementById("try-live");
      if (live) live.textContent = "One minute of the preview is left.";
    }
    if (clock.over()) showCard();
  }

  function start() {
    pill = el("div", "try-pill", "Preview: " + format(clock.left()) + " left");
    pill.setAttribute("aria-hidden", "true"); // a countdown read aloud every second would be noise; the live note below covers the end
    var live = el("div", "try-live");
    live.id = "try-live";
    live.setAttribute("role", "status");
    document.body.appendChild(pill);
    document.body.appendChild(live);
    if (clock.over()) { showCard(); return; }
    var last = Date.now();
    setInterval(function () {
      var now = Date.now();
      // Hidden tabs are not charged: the elapsed time is dropped, and `last` moves on.
      if (document.visibilityState === "visible") tick(now - last);
      last = now;
    }, 1000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
