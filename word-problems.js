/*
 * Word problems' pure logic (Issue #103, plans/103-word-problems.md), called
 * WP in the plan: the round, the sentence check, recording, the summary, the
 * voice picker, and the language gate's checker. Like games-core.js it has no
 * DOM, no storage, no clock, and no Math.random, so Node tests can load it and
 * every result follows from its inputs.
 *
 * In the browser it attaches to window.WordProblems and reads window.GamesCore;
 * in Node it is module.exports and requires games-core.js. Its words (stories,
 * names, fixed lines) live in word-problems-bank.js, read through
 * WordProblemsBank, so every word a child reads is in one file.
 */
(function (root, factory) {
  const inNode = typeof module === "object" && module.exports;
  const G = inNode ? require("./games-core.js") : root.GamesCore;
  // The bank is read when first needed, not now: in index.html this file loads before word-problems-bank.js
  // (plan, "Where it lives"), so window.WordProblemsBank does not exist yet at this point.
  const bank = () => (inNode ? require("./word-problems-bank.js") : root.WordProblemsBank);
  const api = factory(G, bank);
  if (inNode) module.exports = api;
  else root.WordProblems = api;
  // The root is `window` whenever one is in scope, not `this`: the repo's tests load browser files with
  // new Function("window", src), where `this` is whatever the call passes (Node's global, unless they use
  // .call(win, win)), so a wrapper reading only `this` would attach to the wrong object. In a page the two agree.
})(typeof window !== "undefined" ? window : this, function (G, bankSource) {
  "use strict";

  // ---------- Word problems ----------

  const WORDS_COUNT = 8;   // problems a round (decision 6): each takes reading, building, and solving
  // Other problems before a missed fact comes back, plus 0 to 2: Two players' rule (duoRun), which reads
  // games-core's BALLOON_COMEBACK_AFTER. That constant is not exported, and word problems change games-core.js only to
  // add their session kind, so it is repeated here; test 14 pins the result (a miss on problem 1 comes back on 5, 6, or 7).
  const COMEBACK_AFTER = 3;
  const KINDS = Object.freeze({ mul: Object.freeze(["groups", "array"]), div: Object.freeze(["share", "group"]) });
  const NUMBER_KEYS = Object.freeze(["groups", "size", "total"]);
  const NAME_KEYS = Object.freeze(["dog", "friend", "name"]);
  // {groups}, {groups|bag|bags}, {dog}: a key, then optionally the noun's singular and plural.
  const PLACEHOLDER = /\{([a-z]+)(?:\|([^|{}]+)\|([^|{}]+))?\}/g;

  /** The bank's words: the stories, the names, and the fixed lines (word-problems-bank.js). */
  function source() {
    const b = bankSource();
    if (!b) throw new Error("WordProblemsBank is not loaded: load word-problems-bank.js first");
    return b;
  }

  /** The pool without facts that have a 0 (decision 7): "0 bags of 7" makes no sense to a child. Does not mutate. */
  function wordsPool(pool) {
    return (pool || []).filter((f) => f.a !== 0 && f.b !== 0 && f.answer !== 0);
  }

  /**
   * A fact's numbers as the story sees them: how many groups, how many in
   * each, and the total. A times fact a × b is a groups of b (decision 4:
   * the app's order). A division fact a ÷ b splits the total a: into b
   * equal shares in a sharing story, or into groups of b in a grouping story.
   */
  function storyValues(story, fact) {
    if (story.op === "mul") return { groups: fact.a, size: fact.b, total: fact.answer };
    if (story.kind === "share") return { groups: fact.b, size: fact.answer, total: fact.a };
    return { groups: fact.answer, size: fact.b, total: fact.a };
  }

  /** Whether `story` fits `fact`: the same operation, no 0, and every range the story declares holds. */
  function fits(story, fact) {
    if (!story || !fact || story.op !== G.factOp(fact)) return false;
    const v = storyValues(story, fact);
    return NUMBER_KEYS.every((k) => v[k] >= 1 && (!story.fits[k] || (v[k] >= story.fits[k][0] && v[k] <= story.fits[k][1])));
  }

  /** The stories in `bank` (the bank's STORIES by default) whose fits allow this fact's numbers, in bank order. */
  function storiesFor(fact, bank) {
    return (bank || source().STORIES).filter((s) => fits(s, fact));
  }

  /**
   * Every fact a story fits with groups and size from 1 to `max` (99, the
   * largest range end), ordered by groups then size. The tests fill a story
   * with its smallest, middle, and largest facts from this list, and the
   * review list (tools/words-list.js, step 2) does the same.
   */
  function storyFacts(story, max = 99) {
    const out = [];
    for (let g = 1; g <= max; g++) {
      for (let s = 1; s <= max; s++) {
        const f = story.op === "mul" ? { a: g, b: s, answer: g * s, key: g + "×" + s }
          : story.kind === "share" ? { a: g * s, b: g, answer: s, key: g * s + "÷" + g, op: "div" }
          : { a: g * s, b: s, answer: g, key: g * s + "÷" + s, op: "div" };
        if (fits(story, f)) out.push(f);
      }
    }
    return out;
  }

  /** The right sentence's two numbers in order: groups × size for times, total ÷ the fact's divisor for division. */
  function sentenceNumbers(story, fact) {
    const v = storyValues(story, fact);
    return story.op === "mul" ? [v.groups, v.size] : [fact.a, fact.b];
  }

  /** One template filled: number placeholders with their noun ("1 bag", "6 bags"), names from `names`. Unknown keys stay, so a test can find them. */
  function fillText(text, values, names, used) {
    return String(text).replace(PLACEHOLDER, (whole, key, one, many) => {
      if (NUMBER_KEYS.includes(key)) {
        const n = values[key];
        return one === undefined ? String(n) : n + " " + (n === 1 ? one : many);
      }
      if (NAME_KEYS.includes(key) && names && typeof names[key] === "string") {
        used.push(names[key]);
        return names[key];
      }
      return whole;
    });
  }

  /** A {key} template filled from a plain object, for the fixed lines ("{n}, {place}."). */
  function template(text, values) {
    return String(text).replace(/\{([a-zA-Z]+)\}/g, (whole, key) => (values && values[key] !== undefined ? String(values[key]) : whole));
  }

  /** The first letter in capitals: "the sign is empty." becomes "The sign is empty." */
  function capital(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  }

  /**
   * A story filled for one fact and one set of names ({ dog, friend, name }):
   *   lines    the sentences as the child reads them; a sharing story's
   *            equal line goes just before the question
   *   how      the structure, for both steps' feedback ("6 bags, 4 in each bag")
   *   answer   step two's answer line ("The dogs have 24 tennis balls.")
   *   equal    the sharing story's equal line, or null
   *   note     times only: the swapped note ("That works too. We write the
   *            number of bags first: 6 × 4."), and noteSaid, the same in words for
   *            readers; null in division, where a swapped sentence is a miss
   *   numbers  the right sentence's two numbers, in order
   *   names    the names the placeholders put in, for the language gate
   * Does not mutate.
   */
  function fill(story, fact, names) {
    const v = storyValues(story, fact);
    const used = [];
    const lines = story.lines.map((l) => fillText(l, v, names, used));
    const equal = story.equal ? fillText(story.equal, v, names, used) : null;
    if (equal) lines.splice(lines.length - 1, 0, equal);
    const numbers = sentenceNumbers(story, fact);
    let note = null, noteSaid = null;
    if (story.op === "mul") {
      const L = source().LINES;
      const shown = numbers[0] + " × " + numbers[1];
      const said = numbers[0] + " " + L.signs.mul + " " + numbers[1];
      note = template(L.swapped, { groupWord: story.groupWord, sentence: shown });
      noteSaid = template(L.swapped, { groupWord: story.groupWord, sentence: said });
    }
    return {
      lines,
      how: fillText(story.how, v, names, used),
      answer: fillText(story.answer, v, names, used),
      equal,
      note,
      noteSaid,
      numbers,
      names: [...new Set(used)]
    };
  }

  /** A sign tile's value as an operation: "mul" for "mul", "×", or "times"; "div" for "div", "÷", or "divided by"; else null. */
  function signOp(sign) {
    if (sign === "mul" || sign === "×" || sign === "times") return "mul";
    if (sign === "div" || sign === "÷" || sign === "divided by") return "div";
    return null;
  }

  /**
   * Step one's check. `built` is { first, sign, second }, the sign as "mul"
   * or "div" (or the tile's glyph). "right" is the story's order and sign;
   * "swapped" a times sentence in the other order, which also counts
   * (decision 2), except a square, which is right either way; anything
   * else, a division sentence the other way round included, is "miss".
   */
  function checkSentence(problem, built) {
    const b = built || {};
    const [n1, n2] = sentenceNumbers(problem.story, problem.fact);
    if (signOp(b.sign) !== problem.story.op) return "miss";
    if (b.first === n1 && b.second === n2) return "right";
    if (b.first === n2 && b.second === n1 && problem.story.op === "mul") return "swapped";
    return "miss";
  }

  /** Whether a place in the sentence is empty. */
  function isEmpty(v) {
    return v === null || v === undefined || v === "";
  }

  /**
   * What Check says when pressed early: the empty places in order, in one
   * sentence ("The sign is empty.", "The first number and the sign are
   * empty."). Null when the sentence is full.
   */
  function missing(built) {
    const b = built || {};
    const E = source().LINES.early;
    const gaps = ["first", "sign", "second"].filter((k) => isEmpty(b[k])).map((k) => E.places[k]);
    if (!gaps.length) return null;
    const list = gaps.length === 1 ? gaps[0]
      : gaps.length === 2 ? gaps[0] + " " + E.and + " " + gaps[1]
      : gaps.slice(0, -1).join(", ") + ", " + E.and + " " + gaps[gaps.length - 1];
    return capital(template(gaps.length === 1 ? E.one : E.many, { places: list }));
  }

  /**
   * A status line as the sentence changes, from LINES.status (plan, Step
   * one: "6, first number." "Times, the sign." "First number is empty.").
   * `kind` is a key of LINES.status: "number", "sign", "emptied",
   * "emptyNumber", or "emptySign". `values` gives `n` (a number tile's
   * value), `place` ("first", "sign", or "second", named as LINES.places
   * names it, in lower case so it can sit mid-sentence), and `sign` ("mul"
   * or "div", or the tile's glyph or words, said as LINES.signs says it). The
   * line's first letter is a capital, so "first number is empty." reads
   * "First number is empty." An unknown kind throws, so a typo in the
   * screen is caught by its first test rather than read aloud as "{place}".
   */
  function statusLine(kind, values) {
    const L = source().LINES;
    if (!Object.prototype.hasOwnProperty.call(L.status, kind)) throw new Error("no status line: " + kind);
    const v = values || {};
    const filled = {};
    if (v.n !== undefined) filled.n = v.n;
    if (v.place !== undefined) filled.place = String(L.places[v.place] || v.place).toLowerCase();
    if (v.sign !== undefined) filled.sign = L.signs[signOp(v.sign)] || v.sign;
    return capital(template(L.status[kind], filled));
  }

  /**
   * The story a problem gets (plan, "Which story"). First choice: a fitting
   * story not used this round, from the kind used least so far, and on a tie
   * the kind the last problem did not have, so division alternates sharing
   * and grouping and times mixes groups and arrays where the bank allows.
   * When every fitting story is used: the one used longest ago, never the
   * story just told when another fits. `avoid` is the story a comeback was
   * missed in, so it comes back in a different one when another fits.
   * `draw` holds this slot's random numbers, so the choice is the seed's.
   */
  function chooseStory(bank, problems, fact, draw, avoid) {
    const fitting = storiesFor(fact, bank);
    const used = problems.map((p) => p.story.id);
    const prev = used.length ? used[used.length - 1] : null;
    const fresh = fitting.filter((s) => !used.includes(s.id) && s.id !== avoid);
    if (fresh.length) {
      const uses = (k) => problems.filter((p) => p.story.kind === k).length;
      const kinds = [...new Set(fresh.map((s) => s.kind))];
      const least = Math.min(...kinds.map(uses));
      let pick = kinds.filter((k) => uses(k) === least);
      const prevKind = problems.length ? problems[problems.length - 1].story.kind : null;
      if (pick.length > 1 && pick.some((k) => k !== prevKind)) pick = pick.filter((k) => k !== prevKind);
      const kind = pick[Math.floor(draw.kind * pick.length)];
      const list = fresh.filter((s) => s.kind === kind);
      return list[Math.floor(draw.story * list.length)];
    }
    let list = fitting.filter((s) => s.id !== prev && s.id !== avoid);
    if (!list.length) list = fitting.filter((s) => s.id !== prev);
    if (!list.length) list = fitting;
    return list.reduce((best, s) => (used.lastIndexOf(s.id) < used.lastIndexOf(best.id) ? s : best));
  }

  /** The park regulars a story may name as {friend}: never one who shares the dog's name (app.js regularsWith). */
  function friendsFor(dog) {
    return G.PARK_REGULARS.map((r) => r.name).filter((n) => n !== dog);
  }

  /**
   * Problem number `slot` + 1 for `fact`: its story, its names, and the tray's
   * order, which is the round's (from the slot's draw), not the story's, so
   * tapping left to right does not build the right sentence every time.
   */
  function makeProblem(state, fact, slot, comeback, avoid) {
    const d = state.draws[slot];
    const friends = friendsFor(state.dog);
    const names = { dog: state.dog, friend: friends[Math.floor(d.friend * friends.length)], name: state.names[slot % state.names.length] };
    const story = chooseStory(state.bank, state.problems, fact, d, avoid);
    const numbers = sentenceNumbers(story, fact);
    return { n: slot + 1, fact, story, names, tray: d.flip ? [numbers[1], numbers[0]] : numbers.slice(), comeback };
  }

  /**
   * A new round of word problems, as a plain state object. When there is no
   * round to play it returns { empty } instead, with a reason the screen can
   * tell apart: "zero" when the pool has no fact once the 0s are removed (the
   * screen shows LINES.emptyPool for its operation, which tells the child to
   * pick a range past 0), and "nostory" when facts remain but no story in
   * the bank fits any of them. "nostory" is a gap in the bank, never the
   * child's doing, so the screen must not show the 0 line for it; coverage
   * (test 5) fails on any such gap before a release. `pool` comes from
   * G.questionPool; `stats` are the per-fact records; `rng` a seeded
   * generator (G.mulberry32). Options: `count` (WORDS_COUNT), `dogName` (the
   * child's dog, Leo unless they chose another), `bank` (the stories; the
   * bank's STORIES by default), `names` (the bank's NAMES by default).
   *
   * Everything random is drawn here, so every later step is pure:
   * - the facts, each by G.pickNext's weights from the facts not yet asked
   *   (no fact twice while the pool has `count` or more; a smaller pool goes
   *   round again, never the same fact twice running unless it has one);
   * - for each slot: the tray's order, the comeback delay (0 to 2), the
   *   story and kind picks, and the friend; and the names, shuffled once so a
   *   round never repeats one.
   * The state: { count, op, dog, bank, queue (the dealt facts),
   * next (the next one to use), draws, names, problems (those shown so far,
   * the current one last), i (the current problem's index), pocket (owed
   * comebacks, { fact, due, story }), missedKeys, answers, done }.
   * The facts are drawn once, here, with the opening stats' weights, not one
   * by one as problems are answered: a miss is answered by the comeback
   * instead (the plan records this under A round, Which facts, item 1). A
   * fact no story fits is left out, so a bank with a partial gap still plays
   * a round. Does not mutate.
   */
  function wordsRun(pool, stats, rng, opts) {
    const o = opts || {};
    const bank = o.bank || source().STORIES;
    const count = o.count || WORDS_COUNT;
    const nonZero = wordsPool(pool);
    if (!nonZero.length) return { empty: "zero" };
    const usable = nonZero.filter((f) => storiesFor(f, bank).length > 0);
    if (!usable.length) return { empty: "nostory" };
    const s = stats || {};
    const queue = [];
    let left = usable.slice(), lastKey = null;
    for (let i = 0; i < count; i++) {
      // Every fact once before any comes twice.
      if (!left.length) left = usable.slice();
      const fact = G.pickNext(left, s, rng, lastKey);
      left = left.filter((f) => f.key !== fact.key);
      queue.push(fact);
      lastKey = fact.key;
    }
    const names = G.shuffle(o.names || source().NAMES, rng);
    const draws = [];
    for (let i = 0; i < count; i++) draws.push({ flip: rng() < 0.5, delay: Math.floor(rng() * 3), kind: rng(), story: rng(), friend: rng() });
    const dog = G.DOG_NAMES.includes(o.dogName) ? o.dogName : G.DOG_NAMES[0];
    const state = {
      count, op: G.factOp(usable[0]), dog, bank, queue, next: 1, draws, names,
      problems: [], i: 0, pocket: [], missedKeys: [], answers: [], done: false
    };
    state.problems = [makeProblem(state, queue[0], 0, false, null)];
    return state;
  }

  /**
   * The round after step two of the current problem: a new state, never a
   * change to `state`. `answer` is { correct, built, given }: whether step
   * two was right, step one's checkSentence result ("right", "swapped", or
   * "miss"), and the number given; a bare true or false is step two alone.
   * `at` is when (a timestamp the screen passes; this file reads no clock).
   *
   * The comeback, by Two players' rule (duoRun), as the plan writes it out:
   * only a step-two miss books one; a fact comes back at most once a round,
   * so a miss on its comeback books nothing; it is due after COMEBACK_AFTER
   * plus 0 to 2 other problems; when the problems left, this one included,
   * are no more than the facts owed, an owed one comes now (the squeeze);
   * what the round cannot fit is let go, and the round stays at `count`. It
   * comes back in a different story when another one fits.
   */
  function wordsAnswer(state, answer, at) {
    if (!state || state.done) return state;
    const a = answer !== null && typeof answer === "object" ? answer : { correct: answer === true };
    const cur = state.problems[state.i];
    const key = cur.fact.key;
    const correct = a.correct === true;
    const answers = state.answers.concat([{
      n: cur.n, key, fact: cur.fact, story: cur.story.id, correct,
      built: a.built === undefined ? null : a.built, given: a.given === undefined ? null : a.given,
      comeback: cur.comeback, at: Number.isFinite(at) ? at : null
    }]);
    let pocket = state.pocket.map((p) => Object.assign({}, p, { due: p.due - 1 }));
    let missedKeys = state.missedKeys;
    if (!correct && !missedKeys.includes(key)) {
      pocket.push({ fact: cur.fact, due: COMEBACK_AFTER + state.draws[state.i].delay, story: cur.story.id });
      missedKeys = missedKeys.concat([key]);
    }
    const asked = state.i + 1;
    if (asked >= state.count) return Object.assign({}, state, { answers, pocket: [], missedKeys, done: true });

    const left = state.count - asked;   // problems still to come, the next one included
    const squeeze = left <= pocket.length;
    const j = pocket.findIndex((p) => p.fact.key !== key && (squeeze || p.due <= 0));
    let queue = state.queue, next = state.next, fact, comeback = false, avoid = null;
    if (j >= 0) {
      fact = pocket[j].fact;
      avoid = pocket[j].story;
      comeback = true;
      pocket = pocket.filter((p, k) => k !== j);
    } else {
      // The next dealt fact, swapped with a later one when it is the fact just asked (it can be, after a comeback).
      if (queue[next].key === key) {
        const k = queue.findIndex((f, x) => x > next && f.key !== key);
        if (k > next) {
          queue = queue.slice();
          [queue[next], queue[k]] = [queue[k], queue[next]];
        }
      }
      fact = queue[next++];
      // A fact that was owed and comes up in the deal anyway (a small pool) is answered by this path: never owed twice.
      pocket = pocket.filter((p) => p.fact.key !== fact.key);
    }
    const base = Object.assign({}, state, { answers, pocket, missedKeys, queue, next });
    const problem = makeProblem(base, fact, asked, comeback, avoid);
    return Object.assign(base, { problems: state.problems.concat([problem]), i: asked });
  }

  /**
   * The stats after step two's answer, by Two players' rule (duoRecord): a
   * miss is an untimed miss; a right answer is untimed (seen, right, and the
   * streak go up; no time; best never changes), and clears the stored time
   * where an old one would otherwise speak for it: after a miss, and when
   * the answer would newly make the fact "fast". Step one never calls this:
   * building a sentence is not recall of the fact. `at` (a timestamp) is
   * required and must be a finite number: this file reads no clock, and
   * duoRecord would otherwise fall back to Date.now(). Does not mutate.
   */
  function wordsRecord(stats, key, correct, at) {
    if (!Number.isFinite(at)) throw new Error("wordsRecord needs `at`, a finite timestamp: this file reads no clock");
    return G.duoRecord(stats, { type: "point", side: "blue", key, correct: correct === true }, "blue", at);
  }

  /**
   * A finished round in the shape the results screen and G.stars read:
   * { asked, correct, accuracy, avgMs: null, missed, slowest: [], built,
   * untimed: true }. `missed` lists step two's misses, each fact once, in the
   * order first missed, as G.resultEntry rows (what factNode draws); `built`
   * is how many sentences were right in step one, swapped ones included. The
   * session saves only asked, correct, and avgMs (G.sessionEntry), so
   * `built` is shown and never stored.
   */
  function wordsSummary(state) {
    const answers = state ? state.answers : [];
    const asked = answers.length;
    const correct = answers.filter((a) => a.correct).length;
    const seen = new Set();
    const missed = [];
    for (const a of answers) {
      if (a.correct || seen.has(a.key)) continue;
      seen.add(a.key);
      missed.push(G.resultEntry(a.fact, a.given, false, null));
    }
    const built = answers.filter((a) => a.built === "right" || a.built === "swapped").length;
    return { asked, correct, accuracy: asked ? correct / asked : 0, avgMs: null, missed, slowest: [], built, untimed: true };
  }

  /**
   * The results' lead line when this round has its own: "Every one right."
   * when every answer and every sentence was right, "Every answer right."
   * when the answers were and a sentence was not; otherwise null, and the
   * results screen shows its usual line.
   */
  function resultLead(summary) {
    if (!summary || !summary.asked || summary.correct !== summary.asked) return null;
    const R = source().LINES.results;
    return summary.built === summary.asked ? R.everyOne : R.everyAnswer;
  }

  // ---------- Read it: the voice ----------

  // Novelty voices on Apple devices, matched by name with any "(Enhanced)"-style suffix dropped: never a story's voice.
  const NOVELTY_VOICES = Object.freeze(["albert", "bad news", "bahh", "bells", "boing", "bubbles", "cellos", "good news", "jester", "organ", "superstar", "trinoids", "whisper", "wobble", "zarvox"]);

  /** A voice's language read one way: "en-US", "en_US", and "en-us" all give "en-us". */
  function voiceLang(v) {
    return String((v && v.lang) || "").replace(/_/g, "-").toLowerCase();
  }

  /** Whether a voice is one of the novelty voices, by its name. */
  function isNovelty(v) {
    return NOVELTY_VOICES.includes(String((v && v.name) || "").replace(/\s*\(.*\)\s*$/, "").trim().toLowerCase());
  }

  /**
   * The voice Read it uses, or null for none (then the buttons never show).
   * `deviceLang` is the device's language (navigator.language), optional.
   * Only voices built into the device (localService true: a network voice
   * sends the story's text to Google or Microsoft) and in English. Then, in
   * order: the device's default voice, if exactly one voice claims to be
   * it; the first voice in the device's language, if that is English; the
   * first en-US voice; the first other English voice. A novelty voice is
   * never chosen, the default included: the plan names the list for the
   * later choices, and this applies it to the first as well, so a device set
   * to Zarvox still reads stories in a plain voice (or none).
   *
   * Why "exactly one": WebKit on iOS (Safari and the app's WKWebView) marks a
   * default for each language, or every system voice
   * (PlatformSpeechSynthesizerCocoa.mm, appendVoices), so when several
   * claim it "default" says nothing, and taking the first would give en-AU
   * or en-GB by list order. Chrome on a Mac marks exactly one. Pure: does
   * not mutate, and reads nothing but its arguments.
   */
  function pickVoice(voices, deviceLang) {
    if (!Array.isArray(voices)) return null;
    const ok = voices.filter((v) => v && v.localService === true && /^en(-|$)/.test(voiceLang(v)) && !isNovelty(v));
    const defs = ok.filter((v) => v.default === true);
    if (defs.length === 1) return defs[0];
    const device = voiceLang({ lang: deviceLang });   // read as a voice's language is: "en_US" and "en-US" alike
    const mine = /^en(-|$)/.test(device) ? ok.find((v) => voiceLang(v) === device) : null;
    return mine || ok.find((v) => voiceLang(v) === "en-us") || ok[0] || null;
  }

  /**
   * A sentence as Read it sends it to the voice (never as the screen shows
   * it): every whole number of four digits or more gets its thousands
   * commas, "1980" becoming "1,980", so a voice reads a count ("one thousand
   * nine hundred eighty") and never a year ("nineteen eighty"). A number
   * already holding a comma or a decimal point is left as it is, and so is
   * one of three digits or fewer. The screen keeps its digits, as Practice
   * shows them. Pure: the same text always gives the same result.
   */
  function speechText(text) {
    // A number is a run of digits with any commas or points inside it ("1,980", "2.5"), so a comma is never added
    // inside a number that already has one; a full stop or comma after it ("1980.") is punctuation, not part of it.
    return String(text == null ? "" : text).replace(/\d[\d.,]*\d|\d/g, (n) => (/^\d{4,}$/.test(n) ? n.replace(/\B(?=(\d{3})+$)/g, ",") : n));
  }

  // ---------- The language gate ----------
  //
  // One checker for the tests and tools/words-list.js (plan, "The language
  // gate"). languageProblems returns each rule a filled story breaks, as
  // { rule, why }; an empty list passes. Rules 15 and 16 are people's, and
  // parts of others are reviewers' (passives, idioms, brands): see the plan.

  const MAX_SENTENCE_WORDS = 12;
  const MAX_LONG_WORDS = 2;
  // Rule 2: past forms, and the "-ed" words that are not past (a person adds to the fixture's edOk).
  const PAST_FORMS = Object.freeze(["was", "were", "had", "did", "went", "came", "saw", "made", "said", "got", "gave", "took", "ate", "ran", "sat", "found", "told", "knew", "thought", "brought",
    // Added to the plan's list (rule 2): past participles and past-tense helpers that the Dolch list holds.
    "done", "been", "could", "would"]);
  const ED_OK = Object.freeze(["red", "bed", "need", "seed", "feed", "sled", "shed", "speed"]);
  // Rule 6: bare verbs that must not follow "1 basket".
  const BARE_VERBS = Object.freeze(["fit", "hold", "have", "go", "sit", "live", "ride"]);
  // Rule 8: numbers in words, and other words that carry a number.
  const NUMBER_WORDS = Object.freeze(["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
    "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty", "once", "twice", "dozen", "o'clock",
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]);
  // Rule 9: words that teach a keyword or a trick, and symbols. "times as" is matched as a phrase.
  const TRICK_WORDS = Object.freeze(["sum", "product", "quotient", "remainder", "half", "halves", "double"]);
  // The two dashes are written as the escapes \u2014 (em) and \u2013 (en), so this file never holds either character.
  const SYMBOLS = /[\u00d7\u00f7\u2014\u2013"\u201c\u201d\u2018()[\]{}+=*\/<>#%&@]/;
  // Rule 10: pronouns for a named child.
  const PRONOUNS = Object.freeze(["he", "she", "his", "her", "him", "hers", "herself", "himself", "they", "them", "their", "theirs",
    "themselves"]);
  // Rule 11: money and prices, hunger and harm. "money" is added to the plan's list: it names the same thing.
  const SAFETY_WORDS = Object.freeze(["dollar", "cent", "price", "buy", "sell", "cost", "pay", "bought", "sold", "paid", "money",
    "hungry", "starving", "sick", "hurt", "lost", "die", "fight", "fought"]);
  // Rule 12: the approved equal-shares sentences.
  const EQUAL_FORMS = Object.freeze([/^Each [a-z]+ (gets|has|holds) the same number( of [a-z]+)?\.$/]);
  // Rule 6: nouns whose plural is the singular. Any other placeholder or unit with the same two forms is a typo
  // ({groups|bag|bag}) that would hide a "2 bag" from the agreement check, so it fails.
  const SAME_PLURAL = Object.freeze(["sheep", "fish", "deer", "moose"]);

  /** The words of a text as the gate reads them: split on spaces and punctuation, an apostrophe inside a word kept, lowercase. */
  function readWords(text) {
    return String(text || "").toLowerCase().replace(/’/g, "'").match(/[a-z0-9]+(?:'[a-z0-9]+)*/g) || [];
  }

  /**
   * The sentences of a text, each with its end mark. A run at the end with
   * no end mark still counts as a sentence: dropping it would let a long
   * line with no full stop pass rule 1 unread.
   */
  function sentences(text) {
    return (String(text || "").match(/[^.?!]+(?:[.?!]+|$)/g) || []).map((s) => s.trim()).filter((s) => /[a-z0-9{]/i.test(s));
  }

  /**
   * About how many syllables a word has, for marking long words (rule 3:
   * three or more) and for the review list's Flesch-Kincaid grade. Vowel
   * groups, less a silent final "e" and the "-es" and "-ed" endings that add
   * none ("makes", "jumped"), at least 1; a phrase is the sum of its words.
   * A rule of thumb, not a dictionary: a person checks every word it marks
   * long before it goes on the list.
   */
  function syllables(word) {
    const parts = String(word || "").toLowerCase().split(/[^a-z']+/).filter(Boolean);
    if (parts.length > 1) return parts.reduce((n, p) => n + syllables(p), 0);
    let w = (parts[0] || "").replace(/'/g, "");
    if (!w) return 0;
    if (w.length <= 3) return 1;
    // "-es" adds a syllable only after s, x, z, ch, sh, ce, ge ("boxes", "pages"); "-ed" only after t or d ("needed").
    if (/[^aeiouy]es$/.test(w) && !/(s|x|z|ch|sh|c|g)es$/.test(w)) w = w.slice(0, -2);
    else if (/[^aeiouy]ed$/.test(w) && !/[td]ed$/.test(w)) w = w.slice(0, -2);
    // A silent final "e" ("make", "five"), but not the "-le" of "little" or the "e" of "the", "be".
    else if (/[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w)) w = w.slice(0, -1);
    const groups = w.replace(/^y/, "").match(/[aeiouy]+/g);
    return Math.max(1, groups ? groups.length : 0);
  }

  /**
   * The form of `word` found in `set`: the word itself; else, once, without
   * a final "s"; else without a final "es". Nothing else, so an irregular
   * or "-ing" form is on the list by itself or not at all. Null if none.
   */
  function lookup(word, set) {
    if (set.has(word)) return word;
    if (word.endsWith("s") && set.has(word.slice(0, -1))) return word.slice(0, -1);
    if (word.endsWith("es") && set.has(word.slice(0, -2))) return word.slice(0, -2);
    return null;
  }

  /**
   * The word list from tests/fixtures/word-problems-words.json: { usable,
   * long, edOk }, each a Set. Usable is the Dolch words and nouns plus the
   * story words, less the words the fixture removes (rule 11's "buy",
   * "money", and "hurt", and the holidays). Long is the words of three
   * syllables or more: the fixture's dolchLong and the story words marked
   * long.
   */
  function wordList(fixture) {
    const removed = new Set(Object.keys(fixture.removed || {}).map((w) => w.toLowerCase()));
    const all = [].concat(fixture.dolch || [], fixture.dolchNouns || [], Object.keys(fixture.story || {}));
    const usable = new Set(all.map((w) => w.toLowerCase()).filter((w) => !removed.has(w)));
    const long = new Set((fixture.dolchLong || []).concat(Object.keys(fixture.story || {}).filter((w) => fixture.story[w].long)).map((w) => w.toLowerCase()));
    const edOk = new Set(ED_OK.concat(fixture.edOk || []).map((w) => w.toLowerCase()));
    return { usable, long, edOk };
  }

  /** Whether a word matches one of `list` by the gate's reading (exact, less "s", less "es"). */
  function matchesAny(word, list) {
    return lookup(word, new Set(list)) !== null;
  }

  /** Rule 1's 12 words for each sentence of `text`, a number counting as one word. */
  function lengthProblems(text, out) {
    for (const s of sentences(text)) {
      const n = readWords(s).length;
      if (n > MAX_SENTENCE_WORDS) out.push({ rule: 1, why: n + " words: " + s });
    }
  }

  /** Rule 3 for one text: every word on the list, numbers and the words `skip(w)` accepts (names) not looked up. */
  function listProblems(text, lexicon, skip, out) {
    for (const w of readWords(text)) {
      if (/^\d+$/.test(w) || skip(w)) continue;
      if (lookup(w, lexicon.usable) === null) out.push({ rule: 3, why: "not on the word list: " + w });
    }
  }

  /** A [singular, plural] pair of non-empty strings. */
  function nounPair(u) {
    return Array.isArray(u) && u.length === 2 && u.every((x) => typeof x === "string" && x.trim() !== "");
  }

  /** `phrase` as a whole-word pattern for a RegExp. */
  function escaped(phrase) {
    return String(phrase).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  /**
   * Each rule of the language gate a filled story breaks, as [{ rule, why }].
   * `story` is the bank's data, `filled` what fill gave for one fact and set
   * of names, `lexicon` the word list (wordList of the fixture); without it,
   * rule 3 is not checked. Rules 1 to 13 (rule 14, the fixed lines, is
   * lineProblems). Does not mutate.
   */
  function languageProblems(story, filled, lexicon) {
    const out = [];
    const add = (rule, why) => out.push({ rule, why });
    const lines = filled.lines || [];
    const storyText = lines.join(" ");
    const all = [storyText, filled.how || "", filled.answer || ""].join(" ");
    const nameWords = new Set((filled.names || []).flatMap((n) => readWords(n)));
    // A filled name is not looked up, and neither is its possessive: "Ava's" is Ava's, not a word for the list.
    const isName = (w) => nameWords.has(w) || (w.endsWith("'s") && nameWords.has(w.slice(0, -2)));
    const rawLines = [].concat(story.lines || [], story.equal ? [story.equal] : []);
    const raw = rawLines.concat([story.how || "", story.answer || ""]).join(" ");
    const unit = nounPair(story.unit) ? story.unit : null;
    const totalUnit = nounPair(story.totalUnit) ? story.totalUnit : null;

    // Rule 1: two to four sentences, the question last and only there, each 12 words or fewer. The story's own
    // sentences are read line by line, so a line with no end mark is never run into the next one.
    const ss = lines.flatMap((l) => sentences(l));
    if (ss.length < 2 || ss.length > 4) add(1, ss.length + " sentences");
    ss.forEach((s, i) => {
      if (s.endsWith("?") !== (i === ss.length - 1)) add(1, "the question must be last, and the only one: " + s);
    });
    for (const l of lines.concat([filled.answer || "", filled.how || ""])) lengthProblems(l, out);

    // Rule 2: present tense.
    for (const w of readWords(all)) {
      if (isName(w)) continue;
      if (PAST_FORMS.includes(w)) add(2, "past form: " + w);
      else if (w.endsWith("ed") && !(lexicon ? lexicon.edOk : new Set(ED_OK)).has(w)) add(2, "an -ed word: " + w);
    }

    // Rule 3: every word on the list, and at most two long words (names and the unit not counted).
    if (lexicon) {
      listProblems(all, lexicon, isName, out);
      const unitWords = new Set((unit || []).flatMap((u) => readWords(u)));
      const longs = new Set();
      for (const w of readWords(all)) {
        if (/^\d+$/.test(w) || isName(w)) continue;
        const found = lookup(w, lexicon.usable);
        if (found !== null && lexicon.long.has(found) && !unitWords.has(w) && !unitWords.has(found)) longs.add(found);
      }
      if (longs.size > MAX_LONG_WORDS) add(3, "more than " + MAX_LONG_WORDS + " long words: " + [...longs].join(", "));
    }

    // Rule 4: one noun for one thing, named once in data; the question and the answer both use it. A division story
    // also names its total's noun (totalUnit: the shells, when the question counts jars; the unit itself in a
    // sharing story), and its how line starts with that total and that noun ("24 stickers in all").
    const question = ss.length ? ss[ss.length - 1] : "";
    const has = (text, phrase) => new RegExp("\\b" + escaped(phrase) + "\\b", "i").test(text);
    if (!unit) add(4, "no unit: [singular, plural]");
    else {
      if (!has(question, unit[1])) add(4, "the question does not name the unit: " + question);
      if (!has(filled.answer || "", unit[0]) && !has(filled.answer || "", unit[1])) add(4, "the answer does not name the unit: " + filled.answer);
    }
    if (story.op === "div") {
      if (!totalUnit) add(4, "a division story with no totalUnit: [singular, plural]");
      else if (String(story.how || "").indexOf("{total|" + totalUnit[0] + "|" + totalUnit[1] + "}") !== 0) add(4, "how does not start with the total and its noun: " + story.how);
    }
    // The counted placeholders use those same nouns, so a story never counts cookies and asks about treats. Rule 3
    // cannot catch the switch when both nouns are on the word list. In times and in sharing, the size and the total
    // count the unit (a sharing story's groups are the people, which rule 12 checks; a times story's groups are
    // free). In grouping, the size and the total count totalUnit and the groups are the unit (the jars).
    const counted = story.op === "mul" || story.kind === "share"
      ? { size: unit, total: unit }
      : story.kind === "group" ? { size: totalUnit, total: totalUnit, groups: unit } : {};
    for (const m of raw.matchAll(/\{(groups|size|total)\|([^|{}]+)\|([^|{}]+)\}/g)) {
      const want = counted[m[1]];
      // A missing unit or totalUnit is already reported above, so only a pair that exists is compared.
      if (want && (m[2] !== want[0] || m[3] !== want[1])) add(4, "a counted noun is not the story's unit: " + m[0]);
    }

    // Rule 5: every number carries its noun (a bare one only in how); no line or sentence starts with a number; every
    // line, the equal line, and the answer end with "." or "?". The how line is the one exception to both: it starts
    // with the total in division ("24 stickers in all") and ends with no mark, since the screen adds ": 24 ÷ 6."
    // to it; it must not end with a mark of its own, or the feedback would read "in all.: 24 ÷ 6."
    const told = rawLines.concat([story.answer || ""]);
    if (/\{(groups|size|total)\}/.test(told.join(" "))) add(5, "a number without its noun outside how");
    for (const l of told) {
      const t = String(l).trim();
      if (!/[.?]$/.test(t)) add(5, "a line with no end mark: " + t);
      for (const s of [t].concat(sentences(t).slice(1))) {
        if (/^\{(groups|size|total)[|}]/.test(s) || /^\d/.test(s)) add(5, "a sentence starts with a number: " + s);
      }
    }
    if (/[.?!]\s*$/.test(String(story.how || ""))) add(5, "how ends with a mark; the screen adds the sentence after it");

    // Rule 6: agreement at 1 and at 2.
    const forms = [];
    raw.replace(PLACEHOLDER, (whole, key, one, many) => { if (one !== undefined) forms.push([one, many]); return whole; });
    if (unit) forms.push(unit);
    if (totalUnit) forms.push(totalUnit);
    if (/\bthere (is|are)\s+\d/i.test(all)) add(6, "a number after There is or There are");
    if (/\bare 1\b/i.test(all)) add(6, "are 1");
    if (/\bis ([2-9]|\d\d+)\b/i.test(all)) add(6, "is with a number above 1");
    if (new RegExp("\\b1 ([a-z]+ ){1,2}(" + BARE_VERBS.join("|") + ")\\b", "i").test(all)) add(6, "1 and a noun followed by a bare verb");
    for (const [one, many] of forms) {
      if (one === many) {
        if (!SAME_PLURAL.includes(one.toLowerCase())) add(6, "the singular and plural are the same: " + one);
        continue;
      }
      if (has(all, "1 " + many)) add(6, "1 " + many);
      if (new RegExp("\\b([02-9]|\\d\\d+) " + escaped(one) + "\\b", "i").test(all)) add(6, "more than 1 " + one);
    }

    // Rule 7: the question starts "How many", then the unit's plural at once, then another word.
    if (!/^How many /.test(question)) add(7, "the question does not start How many: " + question);
    else if (unit && !new RegExp("^How many " + escaped(unit[1]) + " [a-z]", "i").test(question)) add(7, "the unit does not come right after How many, with a word after it: " + question);

    // Rule 8: numbers as digits, exactly the story's two numbers.
    const digits = (storyText.match(/\d+/g) || []).map(Number).sort((x, y) => x - y);
    const want = (filled.numbers || []).slice().sort((x, y) => x - y);
    if (digits.length !== want.length || digits.some((d, i) => d !== want[i])) add(8, "numbers " + digits.join(", ") + ", not the story's " + want.join(", "));
    for (const w of readWords(storyText)) {
      if (NUMBER_WORDS.includes(w)) add(8, "a number in words: " + w);
      else if (/\d/.test(w) && !/^\d+$/.test(w)) add(8, "a number inside a word: " + w);
    }

    // Rule 9: no symbols, dashes, or tricks.
    if (SYMBOLS.test(all)) add(9, "a symbol, dash, quotation mark, or bracket");
    if (/(^|[^a-z])'|'($|[^a-z])/i.test(all.replace(/’/g, "'"))) add(9, "a quotation mark");
    for (const w of readWords(all)) if (matchesAny(w, TRICK_WORDS)) add(9, "a trick word: " + w);
    if (/\btimes as\b/i.test(all)) add(9, "times as");

    // Rule 10: no pronouns for a named child.
    if (/\{name\}/.test(raw)) for (const w of readWords(all)) if (PRONOUNS.includes(w)) add(10, "a pronoun in a story with a name: " + w);

    // Rule 11: safety words, and the dollar sign.
    if (/\$/.test(all)) add(11, "a dollar sign");
    for (const w of readWords(all)) if (matchesAny(w, SAFETY_WORDS)) add(11, "a safety word: " + w);

    // Rule 12: a sharing story says the shares are equal, in an approved form, just before the question, and the
    // noun after "Each" is the singular of the story's groups ("Each friend" for {groups|friend|friends}).
    if (story.kind === "share") {
      if (!story.equal) add(12, "a sharing story with no equal line");
      else {
        if (!EQUAL_FORMS.some((re) => re.test(story.equal))) add(12, "not an approved equal line: " + story.equal);
        if (lines[lines.length - 2] !== filled.equal) add(12, "the equal line is not just before the question");
        const groupsNoun = (raw.match(/\{groups\|([^|{}]+)\|[^|{}]+\}/) || [])[1];
        const eachNoun = (story.equal.match(/^Each ([a-z]+)/) || [])[1];
        if (!groupsNoun || !eachNoun || eachNoun.toLowerCase() !== groupsNoun.toLowerCase()) {
          add(12, "the equal line's Each " + (eachNoun || "?") + " is not the groups' " + (groupsNoun || "(no groups noun)"));
        }
      }
    }

    // Rule 13: the first sentence that names a dog says "dog" or "dogs" in its own words. The placeholders are taken
    // out first, so {dog} itself is never read as the word "dog".
    const dogLine = rawLines.flatMap((l) => sentences(l)).find((s) => /\{(dog|friend)\}/.test(s));
    if (dogLine && !readWords(dogLine.replace(/\{[^{}]*\}/g, " ")).some((w) => w === "dog" || w === "dogs")) add(13, "the dogs are never called dogs: " + dogLine);

    return out;
  }

  /**
   * Rule 14 for one fixed line, filled in: rule 1's 12 words a sentence and
   * rule 3's word list (without a lexicon, length only). Rule 9 does not
   * apply, since feedback shows the sentence with its sign. Returns
   * [{ rule, why }].
   */
  function lineProblems(text, lexicon) {
    const out = [];
    lengthProblems(text, out);
    if (lexicon) listProblems(text, lexicon, () => false, out);
    return out;
  }

  const words = {
    WORDS_COUNT, KINDS,
    wordsPool, storiesFor, storyValues, storyFacts, fill, template, checkSentence, missing, statusLine,
    wordsRun, wordsAnswer, wordsRecord, wordsSummary, resultLead,
    pickVoice, speechText,
    TRICK_WORDS, SAFETY_WORDS,
    readWords, sentences, syllables, lookup, wordList, languageProblems, lineProblems
  };
  // The bank's words, read through the namespace as the plan's WP.NAMES and WP.LINES, but only when asked, since the
  // bank may load after this file.
  for (const name of ["STORIES", "NAMES", "LINES"]) Object.defineProperty(words, name, { enumerable: true, get: () => source()[name] });

  return Object.freeze(words);
});
