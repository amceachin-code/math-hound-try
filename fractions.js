/*
 * Fractions' pure logic (Issue #358, plans/358-fractions.md, Step 2): the keys a child's record holds, the four
 * games' items, the check for each answer and the line a miss shows, the words, the levels, and the record's
 * shape. Like word-problems.js it has no DOM, no storage, no clock, and no Math.random, so Node tests can load it and
 * every result follows from its inputs. The screens (Step 3) call it; nothing here draws.
 *
 * In the browser it attaches to window.Fractions and reads window.GamesCore; in Node it is module.exports and
 * requires games-core.js. It reuses the facts games' engine as it is (recordAnswer, factLevel, pickNext and the
 * round that brings a missed item back, missDeck), since every one of them works over any `{ key }` and a stats map.
 *
 * What it does NOT do is touch the saved progress. games-core's cleanProgress drops any stats key that is not a
 * fact key, and a sync would erase a fraction key kept there, so fractions have a record of their own, on this
 * device only (RECORD_KEY, the shape below), the way the answer log has. Nothing here reads or writes storage:
 * app.js loads and saves it.
 *
 * The four games and their keys (the plan's "Where items come from"):
 *   street   Street line   place:3/4            put Leo at 3 fourths of the way to the park (3.NF.A.2a, b)
 *   share    Share it      parts:4              cut a treat into 4 equal parts and color some, or tell the fair treat (3.NF.A.1, 3.G.A.2)
 *   lineup   Line up       order:1/8,1/4,1/2    two or three fractions with one numerator or one denominator, least to most (3.NF.A.3d)
 *   same     Same spot     same:1/2,2/4         the same spot on a street cut another way, and a whole (3.NF.A.3a to c)
 * Grade 4 (plans/358-fractions.md, Step 7) adds the parts 5, 10 and 12 to Street line, Share it and Same spot (4.NF.A.1), and:
 *   half     Half way      bench:3/8,4/6        sort two cards to less than, the same as, or more than 1/2, then the sign between them (4.NF.A.2)
 *   together Put together  build:3/4            make 3/4 from 1/4 pieces (4.NF.B.3b)
 *                          split:5/8            5/8 is built: cut it into pieces a new way (4.NF.B.3a, b)
 * Line up keeps grade 3's keys: widened to 12 parts it would be 646 keys testing one idea (the plan's "finding").
 * Grade 4 is built in two steps, rules (7b) then screens (7c), so BUILT says which grades the screens play: GAMES and LEVELS
 * are the built ones, and ALL_GAMES and ALL_LEVELS every one. A record may hold any grade's keys either way.
 * A key says WHAT is asked and never HOW it is drawn: the item (makeItem) adds the picture's variation, which
 * follows how often the key was seen, so a missed key that comes back is a different picture of the same idea.
 */
(function (root, factory) {
  const inNode = typeof module === "object" && module.exports;
  const G = inNode ? require("./games-core.js") : root.GamesCore;
  const api = factory(G);
  if (inNode) module.exports = api;
  else root.Fractions = api;
  // The root is `window` whenever one is in scope, not `this`: see word-problems.js, which loads the same way.
})(typeof window !== "undefined" ? window : this, function (G) {
  "use strict";

  // ---------- The parts a child meets ----------

  /** The denominators of grade 3 (3.NF.A, "denominators 2, 3, 4, 6, and 8"). */
  const DENOMS = Object.freeze([2, 3, 4, 6, 8]);
  /** Grade 4's (4.NF, "denominators 2, 3, 4, 5, 6, 8, 10, 12, and 100"): 100 is left out, as the plan says, since a street of a hundred parts cannot be tapped. */
  const DENOMS_R2 = Object.freeze([2, 3, 4, 5, 6, 8, 10, 12]);

  /** The grades whose screens are built: grade 4's came with Step 7c. Set it to 1 to take grade 4 off the screens again. */
  const BUILT = 2;

  /**
   * The levels, each a handful of parts. A child never goes back past a level passed (nextLevel). Level 3 leaves the
   * eighths out and level 4 has all, so each level adds something to meet and none repeats another's set.
   */
  const ALL_LEVELS = Object.freeze([
    Object.freeze({ n: 1, grade: 1, name: "Halves and fourths", denoms: Object.freeze([2, 4]) }),
    Object.freeze({ n: 2, grade: 1, name: "Eighths", denoms: Object.freeze([2, 4, 8]) }),
    Object.freeze({ n: 3, grade: 1, name: "Thirds and sixths", denoms: Object.freeze([2, 3, 4, 6]) }),
    Object.freeze({ n: 4, grade: 1, name: "All the parts", denoms: Object.freeze([2, 3, 4, 6, 8]) }),
    // Grade 4 (the owner's pick 7): a level of the new parts with the halves they halve, then every part of grade 4.
    Object.freeze({ n: 5, grade: 2, name: "Fifths and tenths", denoms: Object.freeze([2, 5, 10]) }),
    Object.freeze({ n: 6, grade: 2, name: "Twelfths", denoms: DENOMS_R2 })
  ]);
  /** The levels the screens play (BUILT). */
  const LEVELS = Object.freeze(ALL_LEVELS.filter((l) => l.grade <= BUILT));

  /**
   * The games by their id in the address (#/fractions/street), in the house's order, with the kinds of key each deals.
   *   from      the first level it is played at (grade 4's games are not on grade 3's levels)
   *   upTo      the last level whose parts it takes: above it, it plays that level's keys again, and they do not count
   *             toward passing the level (Line up, kept to grade 3's 117 keys)
   *   allParts  every key of its kinds at every level it is on: Half way compares unlike parts, which a level of related
   *             parts (fifths and tenths) cannot give (bench keys over 5 and 10 alone are two)
   */
  const ALL_GAMES = Object.freeze({
    street: Object.freeze({ kinds: Object.freeze(["place"]), name: "Street line", grade: 1 }),
    share: Object.freeze({ kinds: Object.freeze(["parts"]), name: "Share it", grade: 1 }),
    lineup: Object.freeze({ kinds: Object.freeze(["order"]), name: "Line up", grade: 1, upTo: 4 }),
    same: Object.freeze({ kinds: Object.freeze(["same"]), name: "Same spot", grade: 1 }),
    half: Object.freeze({ kinds: Object.freeze(["bench"]), name: "Half way", grade: 2, from: 5, allParts: true }),
    together: Object.freeze({ kinds: Object.freeze(["build", "split"]), name: "Put together", grade: 2, from: 5 })
  });
  /** The games the screens play (BUILT). */
  const GAMES = Object.freeze(Object.fromEntries(Object.entries(ALL_GAMES).filter(([, g]) => g.grade <= BUILT)));

  const FRACTIONS_COUNT = 8;      // items a round, as Word problems and Tag Shuffle: no clock, so eight is a few minutes
  const RECORD_KEY = "ttg.frac.v1";
  const RECORD_VERSION = 1;
  const SESSIONS_KEPT = 20;
  /** The share of a level's keys that must be known (three right in a row) for the level to count as passed. A decision to
   *  tune after the playtest (plan, "Playtest list"): it is a number here so the playtest can move it in one place. */
  const LEVEL_PASS = 0.7;

  /** What a part is called, by the denominator: [one, many]. */
  const PART_NAMES = Object.freeze({
    2: ["half", "halves"], 3: ["third", "thirds"], 4: ["fourth", "fourths"], 5: ["fifth", "fifths"], 6: ["sixth", "sixths"],
    8: ["eighth", "eighths"], 10: ["tenth", "tenths"], 12: ["twelfth", "twelfths"]
  });
  const NUMBER_WORDS = Object.freeze(["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"]);

  /** "3 fourths", "1 half", "2 halves": what a screen shows in a line of words. */
  function said(a, b) {
    const names = PART_NAMES[b];
    if (!names || !Number.isInteger(a) || a < 1) throw new Error("not a fraction of the parts: " + a + "/" + b);
    return a + " " + (a === 1 ? names[0] : names[1]);
  }

  /** "three fourths": what VoiceOver reads for a fraction drawn stacked (the stacked number is hidden from readers). */
  function spoken(a, b) {
    const names = PART_NAMES[b];
    if (!names || !Number.isInteger(a) || a < 1 || a >= NUMBER_WORDS.length) throw new Error("not a fraction of the parts: " + a + "/" + b);
    return NUMBER_WORDS[a] + " " + (a === 1 ? names[0] : names[1]);
  }

  // ---------- The keys ----------

  const frac = (a, b) => a + "/" + b;

  /** Every way to take `size` of `list`, in the list's order. */
  function combos(list, size) {
    if (size === 0) return [[]];
    const out = [];
    for (let i = 0; i + size <= list.length; i++) for (const rest of combos(list.slice(i + 1), size - 1)) out.push([list[i], ...rest]);
    return out;
  }

  /** Street line: every fraction from 1/b up to the park, b/b, for each denominator. 23 keys over all five. */
  function placeKeys(denoms) {
    const keys = [];
    for (const b of denoms) for (let a = 1; a <= b; a++) keys.push("place:" + frac(a, b));
    return keys;
  }

  /** Share it: one key per denominator. The numerator to color and the treat to pick vary by the item, not the key. */
  function partsKeys(denoms) {
    return denoms.map((b) => "parts:" + b);
  }

  /**
   * Line up: two or three proper fractions (under 1, no two equal) that share a denominator or share a numerator,
   * written least to most. That is the answer, so the key holds it, and the screen shows the fractions in another order.
   * Same denominator, 1/8 3/8 5/8: the more parts, the more. Same numerator, 1/8 1/6 1/4: the more parts, the less.
   */
  function orderKeys(denoms) {
    const keys = [];
    for (const size of [2, 3]) {
      for (const b of denoms) for (const top of combos(Array.from({ length: b - 1 }, (_, i) => i + 1), size)) {
        keys.push("order:" + top.map((a) => frac(a, b)).join(","));
      }
      // The same numerator n needs n under the smallest denominator, so no fraction is the whole.
      for (const ds of combos([...denoms].sort((x, y) => y - x), size)) {
        for (let n = 1; n < Math.min(...ds); n++) keys.push("order:" + ds.map((d) => frac(n, d)).join(","));
      }
    }
    return keys;
  }

  /**
   * Same spot: two names for one point, written with the smaller denominator first. The proper ones (1/2 and 2/4) and the
   * whole (4/4 and 2/2, the park), for every pair of denominators. The screen decides which of the two Leo stands at.
   */
  function sameKeys(denoms) {
    const keys = [];
    const sorted = [...denoms].sort((x, y) => x - y);
    for (const [b, d] of combos(sorted, 2)) {
      for (let a = 1; a < b; a++) if ((a * d) % b === 0) keys.push("same:" + frac(a, b) + "," + frac((a * d) / b, d));
      keys.push("same:" + frac(b, b) + "," + frac(d, d));
    }
    return keys;
  }

  /** The fractions just under and just over 1/2 for a number of parts: 3/8 and 5/8, 2/5 and 3/5. */
  const nearHalf = (d) => { const lo = Math.floor((d - 1) / 2); return [{ a: lo, b: d }, { a: d - lo, b: d }]; };
  const gcd = (x, y) => (y ? gcd(y, x % y) : x);

  /**
   * Half way: two cards, written least first (by value, then by fewer parts). Every card is one where the half does the work:
   * the nearest fraction just under or just over 1/2 for its parts (3/8, 5/8), or a fraction that IS 1/2 (4/8). Three sets:
   *   one under and one over, with different parts (42): 3/8 and 4/6
   *   one at 1/2 and one under or over, whose parts share no factor with it (14): 2/4 and 3/5, where no part is common
   *     to count by, so the half is the way to compare
   *   two at 1/2 with different parts (10): 2/4 and 5/10, so "the same as" and = are real answers (the owner's pick 1)
   * Never two on the same side of 1/2 but at it: then the half cannot decide between them. 66 keys, 24 with a card at 1/2.
   */
  function benchKeys() {
    const ds = DENOMS_R2.filter((d) => d > 2);
    const halves = ds.filter((d) => d % 2 === 0).map((d) => ({ a: d / 2, b: d }));
    const key = (x, y) => {
      const [p, q] = x.a * y.b < y.a * x.b || (x.a * y.b === y.a * x.b && x.b < y.b) ? [x, y] : [y, x];
      return "bench:" + frac(p.a, p.b) + "," + frac(q.a, q.b);
    };
    const keys = [];
    for (const d1 of ds) for (const d2 of ds) if (d1 !== d2) keys.push(key(nearHalf(d1)[0], nearHalf(d2)[1]));
    for (const h of halves) for (const d of ds) if (gcd(h.b, d) === 1) for (const c of nearHalf(d)) keys.push(key(h, c));
    for (const [h, k] of combos(halves, 2)) keys.push(key(h, k));
    return keys;
  }

  /** Put together, build: a fraction of 2 or more parts, made from its unit pieces (4.NF.B.3b: 3/4 is 1/4 + 1/4 + 1/4). */
  function buildKeys(denoms) {
    const keys = [];
    for (const b of denoms) for (let a = 2; a < b; a++) keys.push("build:" + frac(a, b));
    return keys;
  }

  /**
   * Put together, take apart: a fraction of 3 to 6 parts. Two parts have one way only (1 + 1, already shown), so no new
   * way to find; past 6 the cut keys would stand closer than a finger on an iPhone (the owner's pick 4).
   */
  function splitKeys(denoms) {
    const keys = [];
    for (const b of denoms) for (let a = 3; a <= Math.min(6, b - 1); a++) keys.push("split:" + frac(a, b));
    return keys;
  }

  const KINDS = Object.freeze({ place: placeKeys, parts: partsKeys, order: orderKeys, same: sameKeys });

  /** Grade 3's keys, in a fixed order, exactly as they were before grade 4 (a test pins the list). */
  const ALL_KEYS = Object.freeze([].concat(...Object.values(KINDS).map((make) => make(DENOMS))));
  /**
   * Every key there is: grade 3's first, in their order, then grade 4's (Street line, Share it and Same spot over the new
   * parts, then Half way and Put together). Line up gains none. The record may never go beyond this list.
   */
  const ALL_KEYS_R2 = Object.freeze(Array.from(new Set([].concat(
    ALL_KEYS, placeKeys(DENOMS_R2), partsKeys(DENOMS_R2), sameKeys(DENOMS_R2), benchKeys(), buildKeys(DENOMS_R2), splitKeys(DENOMS_R2)))));
  const KEY_SET = new Set(ALL_KEYS_R2);

  /** True for a key the generator makes. The record keeps no other, so it cannot grow or hold a key of someone's making. */
  function isKey(key) {
    return typeof key === "string" && KEY_SET.has(key);
  }

  /** The level by its number, 1 to 6: a number outside them is the last level the screens play. */
  function levelOf(level) {
    return ALL_LEVELS.find((l) => l.n === level) || LEVELS[LEVELS.length - 1];
  }

  /** The games on a level, by id in the house's order: every game from its first level on. */
  function gamesAt(level) {
    return Object.keys(ALL_GAMES).filter((id) => (ALL_GAMES[id].from || 1) <= level);
  }

  /**
   * The level a game plays at: the child's (or the named) level, raised to the game's first. Half way opened from a link at
   * level 2 plays at level 5, where it has keys, and never throws for an empty level.
   */
  function playLevel(game, level) {
    return Math.max(level, ALL_GAMES[game].from || 1);
  }

  /** The denominators a key names, for the levels: a key is on a level when every one of them is. */
  function denomsOf(key) {
    const [kind, rest = ""] = String(key).split(":");
    if (kind === "parts") return [Number(rest)];   // "parts:4" is a bare denominator, with no slash to read it from
    return rest.split(",").flatMap((f) => f.split("/").slice(1).map(Number));
  }

  /** Every key of one game on one level: the pool a round draws from. None below the game's first level. */
  function keysFor(game, level) {
    const g = ALL_GAMES[game];
    if (!g) throw new Error("not a fractions game: " + game);
    if (level < (g.from || 1)) return [];
    const mine = ALL_KEYS_R2.filter((k) => g.kinds.includes(k.split(":")[0]));
    if (g.allParts) return mine;
    const ok = new Set(levelOf(g.upTo ? Math.min(level, g.upTo) : level).denoms);
    return mine.filter((k) => denomsOf(k).every((d) => ok.has(d)));
  }

  /** A key read into its numbers, or null for anything that is not a key. */
  function parseKey(key) {
    if (!isKey(key)) return null;
    const [kind, rest] = key.split(":");
    const fr = (s) => { const [a, b] = s.split("/").map(Number); return { a, b }; };
    if (kind === "place") return Object.assign({ kind }, fr(rest));
    if (kind === "parts") return { kind, b: Number(rest) };
    if (kind === "order") return { kind, fractions: rest.split(",").map(fr) };
    if (kind === "build" || kind === "split") return Object.assign({ kind }, fr(rest));
    return { kind, x: fr(rest.split(",")[0]), y: fr(rest.split(",")[1]) };   // same and bench: two fractions
  }

  /** Where a fraction stands against 1/2: "less", "same" or "more", by cross-multiplying (a/b against 1/2 is 2a against b). */
  function sideOf(f) {
    return 2 * f.a < f.b ? "less" : 2 * f.a === f.b ? "same" : "more";
  }

  /** The sign between two fractions, x then y: "<", "=" or ">". */
  function signOf(x, y) {
    const l = x.a * y.b, r = y.a * x.b;
    return l < r ? "<" : l === r ? "=" : ">";
  }

  /** A way to take a fraction apart, as its pieces' sizes in parts, written largest first, so 2 + 3 and 3 + 2 are one way. */
  const wayOf = (pieces) => pieces.slice().sort((x, y) => y - x).join("+");

  // ---------- Items ----------

  /**
   * Whether a street names its parts. Help fades with knowledge (Kalyuga et al., 2003): every tick is named while the
   * key is new or was missed, and only 0, 1 (and Leo's own tick) once the child knows it. "all" or "ends".
   */
  function labelsFor(stat) {
    const level = G.factLevel(stat);
    return level === "new" || level === "learning" ? "all" : "ends";
  }

  /** A whole number from 0 up to n, not including n. */
  const below = (n, rng) => Math.min(n - 1, Math.floor(rng() * n));

  /**
   * The item for a key: everything the screen needs to ask it, check it and draw it. `stat` is the key's record (or
   * undefined), `rng` a function returning [0, 1). What varies between two sights of one key follows how often it was
   * seen, so a key that comes back after a miss comes back in another picture: Share it alternates building the treat
   * (cut, then color) with picking the fair one; Same spot swaps which of the two names Leo stands at; Line up shows
   * the fractions in another order (never already in order, when there are three). Street line has the one picture.
   */
  function makeItem(key, stat, rng) {
    const read = parseKey(key);
    if (!read) throw new Error("not a fractions key: " + key);
    const seen = stat ? stat.seen : 0;
    const base = { key, kind: read.kind, seen, labels: labelsFor(stat) };
    if (read.kind === "place") return Object.assign(base, { game: "street", a: read.a, b: read.b });
    if (read.kind === "parts") {
      const b = read.b;
      if (seen % 2 === 0) return Object.assign(base, { game: "share", task: "build", b, a: 1 + below(b - 1, rng), steps: ["cut", "color"] });
      // Three treats of b parts, one cut equally. An unequal one moves 0.4 of a part from one part to another, so the
      // total stays b and no part is empty. The two unequal ones are never the same.
      const moves = [];
      for (let i = 0; i < b; i++) for (let j = 0; j < b; j++) if (i !== j) moves.push([i, j]);
      const first = moves.splice(below(moves.length, rng), 1)[0];
      const second = moves.splice(below(moves.length, rng), 1)[0];
      const unequal = ([i, j]) => { const sizes = Array(b).fill(1); sizes[i] += 0.4; sizes[j] -= 0.4; return sizes; };
      const treats = [Array(b).fill(1), unequal(first), unequal(second)];
      const fair = below(3, rng);
      treats.splice(fair, 0, treats.shift());   // the fair one first, then put where the child will find it
      return Object.assign(base, { game: "share", task: "spot", b, treats, fair });
    }
    if (read.kind === "order") {
      const answer = read.fractions;
      const same = answer.every((f) => f.b === answer[0].b) ? "denominator" : "numerator";
      let shown = answer.slice();
      for (let k = shown.length - 1; k > 0; k--) { const j = below(k + 1, rng); [shown[k], shown[j]] = [shown[j], shown[k]]; }
      const inOrder = () => shown.every((f, i) => f === answer[i]);
      // Three in order from the start would let a child tap left to right and be right. Two have half a chance anyway.
      if (answer.length === 3 && inOrder()) shown = [answer[2], answer[0], answer[1]];
      return Object.assign(base, { game: "lineup", answer, shown, same });
    }
    if (read.kind === "bench") {
      // Which card stands first changes by the random, so the sign between them is not always the same one.
      const cards = below(2, rng) === 0 ? [read.x, read.y] : [read.y, read.x];
      return Object.assign(base, { game: "half", cards, sides: cards.map(sideOf), sign: signOf(cards[0], cards[1]) });
    }
    if (read.kind === "build") return Object.assign(base, { game: "together", task: "build", a: read.a, b: read.b });
    if (read.kind === "split") {
      // It starts as it was built, one piece of each part, and that way is found. Seen again (after a miss), and with 4 or
      // more parts so a new way is still left, one more way is found already: a different picture of the same ask.
      const found = [Array(read.a).fill(1)];
      if (seen % 2 === 1 && read.a >= 4) found.push([read.a - 1, 1]);
      return Object.assign(base, { game: "together", task: "split", a: read.a, b: read.b, found });
    }
    const flip = seen % 2 === 1;
    const given = flip ? read.y : read.x, want = flip ? read.x : read.y;
    return Object.assign(base, { game: "same", given, want, whole: given.a === given.b });
  }

  // ---------- Words ----------

  /** Every word on a screen that does not change with the item. The pictures' words are the drawings' (plans/358-fractions/README.md). */
  const WORDS = Object.freeze({
    house: "Fractions", houseNote: "Equal parts",
    check: "Check", next: "Next", done: "Done", partBack: "One part back", partOn: "One part on",
    fewerCuts: "Fewer cuts", moreCuts: "More cuts", showMe: "Show me", hideStreets: "Hide streets",
    tapSpot: "Tap a spot on the street.", tapTreat: "Tap a treat.", fillAll: "Tap each one first.", colorFirst: "Color a part first.", cutFirst: "Cut the treat first.",
    least: "Least", most: "Most", level: "Level",
    // Grade 4. The three sides of Half way (each followed by a stacked 1/2), the words under its three signs, Put together's keys.
    lessThan: "Less than", sameAs: "Same as", moreThan: "More than", signLess: "less", signSame: "same", signMore: "more",
    takeOne: "Take one off", found: "Found:", tapSide: "Tap a card, then its side.", tapSign: "Tap a sign.",
    // The plus of a sum of pieces (1/4 + 1/4 = 2/4): signs come from a module, never from app.js (tests/shared-sign.test.js).
    plus: "+",
    addFirst: "Tap Add to put in a piece.", cutTwo: "Cut it into 2 or more pieces.",
    // Share it's color step where a part is narrower than a finger (tenths and twelfths on an iPhone), as the Step keys are.
    colorMore: "Color one more", colorLess: "Color one less"
  });

  /** "less than", "the same as", "more than": a side or a sign in a line of words. */
  const RELATION = Object.freeze({ less: "less than", same: "the same as", more: "more than", "<": "less than", "=": "the same as", ">": "more than" });

  /** "is less than": a sign key's name for a reader, from the same words the lines use. */
  function signSaid(sign) { return "is " + RELATION[sign]; }

  // What a reader hears for grade 4's pictures (each a role="img" or a group), kept here so the words gate reads them.
  /** "The street, with a flag at one half": Half way's street. */
  function flagLine() { return "The street, with a flag at " + spoken(1, 2); }
  /** "3 eighths, 8 parts, 3 colored": a fraction on its bar, after a miss in Half way (digits, as every reader line here). */
  function barLine(a, b) { return said(a, b) + ", " + partsLine(b) + ", " + a + " colored"; }
  /** "The treat, 4 parts, 2 in": Put together's treat as it is built. */
  function builtLine(k, b) { return "The treat, " + partsLine(b) + ", " + k + " in"; }
  /** "The whole treat, 8 parts, 5 eighths colored": the fraction being taken apart. */
  function wholeLine(a, b) { return "The whole treat, " + partsLine(b) + ", " + said(a, b) + " colored"; }

  /** "Add 1 fourth": Put together's key that puts in one more piece. */
  function addLine(b) { return "Add " + said(1, b); }
  /** "Cut after 2 eighths": what VoiceOver reads for the cut key at a join (its pressed state says whether it is cut). */
  function cutLine(n, b) { return "Cut after " + said(n, b); }
  /** "2 eighths + 3 eighths": a way found, in words, for VoiceOver and the list of ways found. */
  function wayLine(pieces, b) { return pieces.map((n) => said(n, b)).join(" + "); }

  /** "Level 2: Eighths": what the house's page says about the level a round will play. */
  function levelLine(level) { const l = levelOf(level); return WORDS.level + " " + l.n + ": " + l.name; }

  /** The level an address names (l=2), or null for anything that is not a level the screens play: a named level plays for one round and moves nothing stored. */
  function levelParam(text) { return typeof text === "string" && /^[1-9]$/.test(text) && Number(text) <= LEVELS.length ? Number(text) : null; }

  /** "You found 7 of 8." What a round says at its end: what was found, never a time. */
  function resultLine(right, of) { return "You found " + right + " of " + of + "."; }

  /**
   * What VoiceOver reads for one of Share it's three treats: its number, its parts, and how the parts compare. It describes the
   * picture a sighted child sees (the parts' widths), as the cut marks do, and never says which treat is the fair one.
   */
  function treatLine(n, sizes) {
    const base = "Treat " + n + ", " + partsLine(sizes.length) + ". ";
    const big = sizes.findIndex((w) => w > 1), small = sizes.findIndex((w) => w < 1);
    return big < 0 || small < 0 ? base + "All the parts are the same size." : base + "Part " + (big + 1) + " is bigger and part " + (small + 1) + " is smaller.";
  }

  /** An item named in words for the list of ones to look at again: "3 fourths", "1 fourth and 1 half", "a treat in 4 parts". */
  function itemName(item) {
    if (item.kind === "place") return said(item.a, item.b);
    if (item.kind === "parts") return item.task === "spot" ? "a treat in " + partsLine(item.b) : said(item.a, item.b) + " of a treat";
    if (item.kind === "order") return item.answer.map((f) => said(f.a, f.b)).join(", ");
    if (item.kind === "bench") return said(item.cards[0].a, item.cards[0].b) + " and " + said(item.cards[1].a, item.cards[1].b);
    if (item.kind === "build") return said(item.a, item.b) + " from pieces";
    if (item.kind === "split") return said(item.a, item.b) + " cut a new way";
    return said(item.given.a, item.given.b) + " and " + said(item.want.a, item.want.b);
  }

  /** "3 parts", "1 part": the count under a treat while it is being cut. */
  function partsLine(n) { return n + (n === 1 ? " part" : " parts"); }
  /** "2 parts colored": what is colored so far. */
  function coloredLine(n) { return n + (n === 1 ? " part colored" : " parts colored"); }

  /**
   * The line on the sign when an item is asked. `step` is "cut" or "color" for Share it's building, "sign" for Half way's
   * second step, else none. `dog` is the child's dog's name.
   */
  function askLine(item, step, dog = "Leo") {
    if (item.kind === "bench") {
      return step === "sign" ? "Which is more? Tap the sign that goes between them." : "Is each one less than, the same as, or more than 1 half? Tap a card, then its side.";
    }
    if (item.kind === "build") return "Make " + said(item.a, item.b) + " from " + said(1, item.b) + " pieces.";
    if (item.kind === "split") return said(item.a, item.b) + " is built. Cut it a new way.";
    if (item.kind === "place") return "Put " + dog + " at " + said(item.a, item.b) + " of the way to the park.";
    if (item.kind === "parts") {
      if (item.task === "spot") return "Which treat gives every dog the same? Tap the fair one.";
      return step === "color" ? "Color " + said(item.a, item.b) + " of the treat." : "Share the treat with " + item.b + " dogs. Cut it into equal parts.";
    }
    if (item.kind === "order") return "Line them up, least to most. Tap the least one first.";
    return dog + " is at " + said(item.given.a, item.given.b) + ". Put the ball at the same spot.";
  }

  /** The line after a right answer. */
  function rightLine(item, dog = "Leo") {
    if (item.kind === "bench") return "Yes! " + benchSays(item);
    if (item.kind === "build") return "Yes! " + piecesLine(item);
    if (item.kind === "split") return "Yes! A new way to make " + said(item.a, item.b) + ".";
    if (item.kind === "place") return "Yes! " + dog + " is at " + said(item.a, item.b) + " of the way.";
    if (item.kind === "parts") return item.task === "spot" ? "Yes! That treat has equal parts." : "Yes! " + said(item.a, item.b) + " of the treat is colored.";
    if (item.kind === "order") return "Yes! That is the order, least to most.";
    return "Yes! " + said(item.given.a, item.given.b) + " and " + said(item.want.a, item.want.b) + " are the same spot.";
  }

  /**
   * The line after a miss, which teaches on the picture that is still there (Shute, 2008): it says WHY the right
   * answer is right, in the picture's own words, and never only that the answer was wrong.
   */
  /** "3 eighths is less than 5 sixths.": what Half way's two cards are, by the sign between them. */
  function benchSays(item) {
    const [x, y] = item.cards;
    return said(x.a, x.b) + " is " + RELATION[item.sign] + " " + said(y.a, y.b) + ".";
  }

  /**
   * Why one card is on its side of 1/2, by the half's own parts where it has them (Fyfe et al., 2014: the picture tied to
   * the number): "1 half is 4 eighths, so 3 eighths is less than 1 half." Fifths and thirds have no half of their own
   * parts, so they say where they stand.
   */
  function halfNote(f) {
    const side = sideOf(f), name = said(f.a, f.b);
    if (side === "same") return name + " is the same as 1 half: it is half of the " + f.b + " parts.";
    if (f.b % 2 === 1) return name + " is " + RELATION[side] + " 1 half.";
    return "1 half is " + said(f.b / 2, f.b) + ", so " + name + " is " + RELATION[side] + " 1 half.";
  }

  /** "3 fourths is 3 pieces of 1 fourth." */
  function piecesLine(item) { return said(item.a, item.b) + " is " + item.a + " pieces of " + said(1, item.b) + "."; }

  function missLine(item, answer) {
    if (item.kind === "bench") {
      // The cards put on the wrong side are explained, each against the half. With both sides right the sign was the
      // miss, so the line names both sides and what follows from them.
      const sides = answer && Array.isArray(answer.sides) ? answer.sides : [];
      const wrong = item.cards.filter((c, i) => sides[i] !== item.sides[i]);
      if (wrong.length) return wrong.map(halfNote).join(" ");
      const [x, y] = item.cards;
      return said(x.a, x.b) + " is " + RELATION[item.sides[0]] + " 1 half and " + said(y.a, y.b) + " is " + RELATION[item.sides[1]] + " 1 half. So " + benchSays(item);
    }
    if (item.kind === "build") {
      // A miss redraws the treat as it should be, so the line says what was made ("You made"), not "That is": the picture beside it is the answer.
      const n = answer && answer.pieces;
      if (n === item.b) return "You made " + said(item.b, item.b) + ", the whole treat. " + said(item.a, item.b) + " is " + item.a + " of the pieces.";
      if (Number.isInteger(n) && n >= 1 && n < item.b) return "You made " + said(n, item.b) + ". " + piecesLine(item);
      return piecesLine(item);
    }
    if (item.kind === "split") return "Cut " + said(item.a, item.b) + " into 2 or more pieces, a new way.";
    if (item.kind === "place") return said(item.a, item.b) + " is " + item.a + " of the " + item.b + " parts. Here it is.";
    if (item.kind === "parts") {
      if (item.task === "spot") return "The parts of your treat are not the same size. The one with the ring is fair.";
      // The picture now shows the fair cut, so the child's own cut is named as what was made, never as what is there.
      const why = item.b + " dogs share it, so it needs " + item.b + " equal parts.";
      if (answer && answer.parts !== item.b) return answer.parts > 1 ? "You made " + partsLine(answer.parts) + ". " + why : why;
      return said(item.a, item.b) + " is " + item.a + " of the " + item.b + " equal parts.";
    }
    if (item.kind === "order") {
      const least = said(item.answer[0].a, item.answer[0].b);
      return item.same === "numerator"
        ? "Not quite. " + least + " is the least: the more parts, the smaller each one."
        : "Not quite. " + least + " is the least: the parts are the same size, so fewer parts is less.";
    }
    const both = said(item.given.a, item.given.b) + " and " + said(item.want.a, item.want.b) + " are the same spot.";
    return item.whole ? both + " It is the park." : both;
  }

  // ---------- Checking an answer ----------

  /**
   * One answer against an item: { right, line, show }. `answer` has the shape of the item's game:
   *   street  { at: 3 }              the tick Leo stands at (0 is home, b is the park)
   *   share   { parts: 4, shaded: [0, 1, 3] }  for building: the parts the treat is cut to, and the parts colored (their numbers)
   *           { pick: 2 }            for the fair treat: which of the three
   *   lineup  { order: ["1/8", "1/4", "1/2"] }  the fractions in the order tapped
   *   same    { at: 2 }              the tick Leo's ball stands at on the other street (0 to its parts)
   * `show` says what the miss must light on the same picture, so a screen need not work it out:
   *   street  { ring: a, count: a }   the right tick, and the parts counted up to it
   *   share   { parts: b } or { fair: i }
   *   lineup  { streets: true, order: [...] }  the streets in the right order
   *   same    { join: at }            the tick on the other street to join to Leo's
   * Grade 4's answers and what a miss lights:
   *   half      { sides: ["less", "more"], sign: "<" }   each card's side, then the sign between them; show: { sides, sign, bars: true }
   *   together  { pieces: 3 }          for building: how many unit pieces are in; show: { count: a }
   *             { pieces: [2, 3] }     for taking apart: the pieces' sizes in parts, left to right; show: { found }
   * A way already found comes back as { right: false, nothing: true }: the screen records nothing and the item stays.
   * A malformed answer is a miss, never a throw: a screen hands over what a child did.
   */
  function check(item, answer) {
    const a = answer || {};
    let right = false;
    let show = null;
    if (item.kind === "place") {
      right = a.at === item.a;
      show = { ring: item.a, count: item.a };
    } else if (item.kind === "parts" && item.task === "spot") {
      right = a.pick === item.fair;
      show = { fair: item.fair };
    } else if (item.kind === "parts") {
      const shaded = Array.isArray(a.shaded) ? a.shaded : [];
      const ok = new Set(shaded.filter((n) => Number.isInteger(n) && n >= 0 && n < item.b));
      right = a.parts === item.b && shaded.length === item.a && ok.size === item.a;
      show = { parts: item.b };
    } else if (item.kind === "order") {
      const want = item.answer.map((f) => frac(f.a, f.b));
      right = Array.isArray(a.order) && a.order.length === want.length && a.order.every((f, i) => f === want[i]);
      show = { streets: true, order: want };
    } else if (item.kind === "bench") {
      const sides = Array.isArray(a.sides) ? a.sides : [];
      right = sides.length === 2 && sides.every((x, i) => x === item.sides[i]) && a.sign === item.sign;
      show = { sides: item.sides, sign: item.sign, bars: true };
    } else if (item.kind === "build") {
      right = a.pieces === item.a;
      show = { count: item.a };
    } else if (item.kind === "split") {
      const pieces = Array.isArray(a.pieces) ? a.pieces : [];
      const whole = pieces.length >= 2 && pieces.every((n) => Number.isInteger(n) && n >= 1) && pieces.reduce((x, y) => x + y, 0) === item.a;
      // A way found already is neither right nor a miss: it is said kindly, counts as nothing, and the item stays (pick 4).
      if (whole && item.found.some((f) => wayOf(f) === wayOf(pieces))) {
        return { right: false, nothing: true, line: "That way is found already. Try a new one.", show: null };
      }
      right = whole;
      show = { found: item.found };
    } else {
      // a over b is c over d when a * d is b * c, so no fractions are compared as decimals.
      const at = a.at;
      right = Number.isInteger(at) && at * item.given.b === item.given.a * item.want.b;
      show = { join: (item.given.a * item.want.b) / item.given.b };
    }
    return { right, line: right ? rightLine(item) : missLine(item, a), show: right ? null : show };
  }

  // ---------- A round ----------

  /**
   * One round of one game on one level: eight items, a miss coming back 3 to 5 items later in another picture, a
   * known item after a miss and at the end (games-core's missDeck, which Balloon pop and Tag Shuffle deal by).
   *   next()               the next item (call once per item, then settle it)
   *   settle(item, right)  the item is done; `right` says whether it was
   * `stats` is a function returning the latest stats: the screen records every answer, and the round never writes.
   */
  function fractionRound(game, level, stats, rng, count = FRACTIONS_COUNT) {
    const pool = keysFor(game, level).map((key) => ({ key }));
    if (!pool.length) throw new Error("no " + game + " keys on level " + level);
    const deck = G.missDeck(pool, stats, rng, count);
    return {
      next() { const fact = deck.next(); return makeItem(fact.key, stats()[fact.key], rng); },
      settle(item, right) { deck.settle({ key: item.key }, right); },
      get asked() { return deck.asked; },
      get owed() { return deck.owed; },
      get done() { return deck.done; }
    };
  }

  // ---------- The record ----------

  /** A new record: no answers, level 1, no sessions. */
  function emptyRecord() {
    return { v: RECORD_VERSION, stats: {}, level: 1, sessions: [] };
  }

  const whole = (n, max) => (Number.isInteger(n) && n >= 0 && n <= max ? n : null);

  /**
   * True when the record on the device is one this version reads: nothing stored, or a version 1 or older object. A newer
   * version is left untouched (as the answer log is): this one must not write over what it cannot read.
   */
  function isReadable(raw) {
    if (raw === null || raw === undefined) return true;
    return typeof raw === "object" && !Array.isArray(raw) && (raw.v === undefined || (Number.isInteger(raw.v) && raw.v >= 1 && raw.v <= RECORD_VERSION));
  }

  /**
   * A record cleaned: only keys the generator makes, whole counts that agree with each other (right at most seen, a streak
   * at most right), a level from 1 to 6, and the last SESSIONS_KEPT sessions whose fields are real. Anything else is dropped
   * or reset, never thrown on: a damaged object gives back what is good in it. Returns null for a record this version
   * cannot read (isReadable is false), so the caller leaves it alone.
   */
  function cleanRecord(raw) {
    if (!isReadable(raw)) return null;
    const out = emptyRecord();
    if (!raw || typeof raw !== "object") return out;
    const stats = raw.stats && typeof raw.stats === "object" && !Array.isArray(raw.stats) ? raw.stats : {};
    for (const key of ALL_KEYS_R2) {
      const s = stats[key];
      if (!s || typeof s !== "object") continue;
      const seen = whole(s.seen, 1e6), right = whole(s.right, 1e6), streak = whole(s.streak, 1e6);
      if (seen === null || right === null || streak === null || right > seen || streak > right || seen === 0) continue;
      out.stats[key] = { seen, right, streak, best: null, lastMs: null, lastAt: Number.isFinite(s.lastAt) && s.lastAt >= 0 ? s.lastAt : 0 };
    }
    // Any grade's level and games are kept, built or not: a record from a build with grade 4's screens opens in one without
    // them, plays at the highest built level (nextLevel), and loses nothing.
    if (Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= ALL_LEVELS.length) out.level = raw.level;
    if (Array.isArray(raw.sessions)) {
      const good = raw.sessions.filter((s) => s && typeof s === "object" && Object.hasOwn(ALL_GAMES, s.game) && Number.isInteger(s.level) && s.level >= 1 && s.level <= ALL_LEVELS.length &&
        whole(s.of, FRACTIONS_COUNT) && whole(s.right, s.of) !== null && Number.isFinite(s.at) && s.at >= 0);
      out.sessions = good.slice(-SESSIONS_KEPT).map((s) => ({ at: s.at, game: s.game, level: s.level, right: s.right, of: s.of }));
    }
    return out;
  }

  /**
   * A new record with one answer in it, by games-core's own recordAnswer. No time is kept (the NaN): fractions are never
   * timed, so a key's level is "known" after three right in a row and never "fast". Does not mutate.
   */
  function recordAnswerIn(record, key, right, at) {
    if (!isKey(key)) return record;
    return Object.assign({}, record, { stats: G.recordAnswer(record.stats, key, right, NaN, at) });
  }

  /** A new record with a finished round in it, newest last, kept to the last SESSIONS_KEPT. Does not mutate. */
  function recordSession(record, session) {
    const entry = { at: session.at, game: session.game, level: session.level, right: session.right, of: session.of };
    return Object.assign({}, record, { sessions: record.sessions.concat([entry]).slice(-SESSIONS_KEPT) });
  }

  /**
   * How much of a level the child knows: `known` of the `total` keys of every game on it, where known is three right in a
   * row. The level's own parts only, so a level's keys that an earlier level shares still count where they are.
   */
  function levelProgress(level, stats) {
    let total = 0, known = 0;
    // A game above its last level (Line up past 4) plays its old keys again; they were counted on their own level, not here.
    const counted = gamesAt(level).filter((id) => !(ALL_GAMES[id].upTo && level > ALL_GAMES[id].upTo));
    for (const game of counted) for (const key of keysFor(game, level)) {
      total++;
      const lv = G.factLevel(stats[key]);
      if (lv === "known" || lv === "fast") known++;
    }
    return { total, known };
  }

  /**
   * The level a record is on: the one it holds, or the one after the highest passed, whichever is higher, and never past the
   * last level of the grades built (`built`, BUILT unless a test names it). Never goes down within them.
   */
  function nextLevel(record, built = BUILT) {
    const levels = ALL_LEVELS.filter((l) => l.grade <= built);
    let level = Math.min(record.level, levels.length);
    for (const l of levels) {
      const p = levelProgress(l.n, record.stats);
      if (p.known >= Math.ceil(LEVEL_PASS * p.total) && l.n < levels.length) level = Math.max(level, l.n + 1);
    }
    return level;
  }

  /**
   * The game to play next at a level, for the yellow key on the house's page: the first, in the house's order, not yet played
   * at that level; once all have been, the one played longest ago.
   */
  function nextGame(record, level) {
    const ids = gamesAt(level), last = {};
    for (const s of record.sessions) if (s.level === level) last[s.game] = s.at;
    const fresh = ids.find((id) => !(id in last));
    return fresh || ids.reduce((a, b) => (last[b] < last[a] ? b : a));
  }

  /** Every line a child can read from this module for one item, for the words gate: asks, rights and misses. */
  function allLines(item, dog = "Leo") {
    if (item.kind === "bench") {
      const flipped = item.sides.map((x) => (x === "less" ? "more" : "less"));
      return [askLine(item), askLine(item, "sign"), rightLine(item), missLine(item, {}), missLine(item, { sides: [item.sides[0], flipped[1]] }),
        missLine(item, { sides: item.sides, sign: "?" })];
    }
    if (item.kind === "build") return [askLine(item), rightLine(item), missLine(item, { pieces: item.b }), missLine(item, { pieces: item.a - 1 }), missLine(item, {})];
    if (item.kind === "split") {
      const again = check(item, { pieces: item.found[0] }).line;
      return [askLine(item), rightLine(item), missLine(item, {}), again, ...item.found.map((f) => wayLine(f, item.b))];
    }
    const lines = [askLine(item, undefined, dog), rightLine(item, dog), missLine(item, { parts: 0 }), missLine(item, { parts: item.b })];
    if (item.kind === "parts" && item.task === "build") lines.push(askLine(item, "cut", dog), askLine(item, "color", dog), missLine(item, { parts: item.b + 1 }));
    return lines;
  }

  return {
    DENOMS, DENOMS_R2, BUILT, LEVELS, ALL_LEVELS, GAMES, ALL_GAMES, FRACTIONS_COUNT, RECORD_KEY, RECORD_VERSION, SESSIONS_KEPT, LEVEL_PASS,
    PART_NAMES, WORDS, ALL_KEYS, ALL_KEYS_R2,
    said, spoken, partsLine, coloredLine, levelLine, levelParam, resultLine, itemName, treatLine, addLine, cutLine, wayLine,
    signSaid, flagLine, barLine, builtLine, wholeLine,
    isKey, parseKey, keysFor, levelOf, gamesAt, playLevel, sideOf, signOf, labelsFor, makeItem, askLine, rightLine, missLine, check, allLines,
    fractionRound, emptyRecord, isReadable, cleanRecord, recordAnswerIn, recordSession, levelProgress, nextLevel, nextGame
  };
});
