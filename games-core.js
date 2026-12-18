/*
 * Pure logic for the times tables games: parsing the chosen tables, building
 * facts, dealing questions, multiple-choice distractors, per-fact progress,
 * and session summaries. No DOM here, so Node tests can load it
 * (tests/games-core.test.js). In the browser it attaches to window.GamesCore;
 * in Node it is module.exports.
 *
 * Division (Issue #21, plans/21-division.md) runs the same activities
 * backward: 28 ÷ 4 = 7 from 4 × 7 = 28. Every function that can deal or
 * record division takes the operation as an argument, "mul" (the default)
 * or "div", and none reads it from the settings on its own. So a page that
 * does not know division (a copy cached from before it, or one whose
 * division screens were taken back out) can never deal it by accident.
 *
 * The operations are one table, OP_TABLE, a row each (step 2 of
 * plans/younger-plus-and-minus.md): the sign, the spoken word, the key, the
 * table a fact belongs to, and every other rule that differs by operation.
 * The fact helpers look a fact or an operation up in it, so a fact the
 * core does not know is not read as times tables. A few two-way tests are
 * left on purpose and named beside the table: the link and word helpers,
 * which take only the two screen operations, and the trail's count of each
 * sign, which is × or ÷ and refuses anything else. A missing operation is
 * still times tables. An unknown one is refused: a function that deals
 * facts deals none, a table's progress is 0, a function that makes a key or
 * a record throws, and a fact of no known operation is not drawn, said, or
 * keyed. The comment beside the table lists every function and its kind.
 * OPS is the two operations a screen can play; FACT_OPS is the table's rows.
 *
 * Plus and minus facts (step 3a of the same plan) are two more rows, "add"
 * and "sub": 3 + 4 is { a: 3, b: 4, answer: 7, key: "3+4", op: "add" } and
 * 7 − 3 is { a: 7, b: 3, answer: 4, key: "7−3", op: "sub" }, with the true
 * minus sign (U+2212), never the hyphen. They are facts, not screen
 * operations: OPS is still times tables and division, so every function
 * that takes a screen's operation refuses "add" and "sub" as it refuses any
 * value it does not know. The younger side that plays them is a side, not
 * an operation (step 4). What is here: the two kinds of fact and their keys
 * (isFactKey, factFromKey), the sets they are taught in (PM_SETS, one
 * frozen table, with its own parser, parseSets), and three rules by the
 * key: no answer time is ever stored for one (recordAnswer and the record's
 * cleaners), none enters the answer log, and none has a table (its unit is
 * the set).
 *
 * The path and the round (step 3b) are worked out from the progress record
 * each time: a set's and a level's progress, where known counts 1
 * (pmSetProgress, pmLevelProgress); the next set on a level's path
 * (pmNextSet); the ten questions of a round of Play (pmRound: a new set's list in order, an
 * idea's second set mixed with its first, the set's own facts missed last
 * time asked again, up to three comebacks, the level's mix); the pool for Balloons and Cards (pmPool, pmCardPairs); the
 * wrong answers for a plus or minus fact, through choices(), inside the
 * fact's own level (pmFactLevel); the adding fact for a take-away
 * (pmAddingFact); a younger round's summary, with no average time and
 * nothing slow (pmSummary); and the dots (pmDots, pmShowDots). balloonRun
 * deals such a pool, with no time for any turn; duoRun refuses one, as
 * Two players is never on the younger side; and the miss notes still refuse
 * a plus or minus fact.
 *
 * The place on the path (step 3c) is the one thing stored for it: for each
 * level, how many sets of its path the child has passed, in the progress
 * record's `pmPlace` ({ "5": 4, "10": 3 }), written only when not zero.
 * A set is passed while it is finished, and the place never goes back, so
 * a miss never sends Play to an earlier set (pmPlace, pmMarkPlace). The
 * record's cleaners keep it only as whole numbers in range, and a merge
 * takes the larger.
 *
 * The side itself (step 4): two settings, `side` and `pmLevel`, each stored
 * only when it is not the default (normalizeSettings); the younger
 * addresses under #/pm and their links (PM_PATHS, pmLinkTo, pmFromLink,
 * screenSide, pmLevelFor); a session that names its side and
 * holds no time (pmSessionEntry, isPmSession); and the strict filter's off
 * setting, which leaves the whole side out of a record where a server does
 * not keep it (strictProgress with `plusMinus: false`). No screen calls any
 * of this yet.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.GamesCore = api;
})(this, function () {
  "use strict";

  const MIN_TABLE = 1;
  const MAX_TABLE = 20;
  // The facts' own range when a caller gives none: 1 to 12, as the golden record of the times tables pins it
  // (tests/fixtures/times-golden.json). Every screen passes the settings' range instead, which is 1 to 10 by
  // default (DEFAULT_SETTINGS), so a new caller should pass one too (Issue #56, D13).
  const DEFAULT_FROM = 1;
  const DEFAULT_TO = 12;

  /** Small seeded generator, so a session can be replayed from its seed. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  /**
   * Tables from text: "4", "3 4 6", "2-5", "2 to 5", "2, 3", or "all".
   * Returns sorted unique whole numbers from 1 to 20, or null when the text
   * holds nothing usable or a number out of range.
   *
   * The text comes from a link's t=, so it can be any length. Spaces around a
   * hyphen are dropped in two steps, each of which reads the text once: every
   * run of spaces becomes one space, then the one space on either side of a
   * hyphen goes. One pattern for "any spaces, a hyphen, any spaces" gives the
   * same text, but takes time that grows with the square of a long run of
   * spaces (Issue #119).
   */
  function parseTables(text) {
    const s = String(text || "").trim().toLowerCase();
    if (!s) return null;
    if (s === "all") return rangeList(1, 12);
    const out = new Set();
    const parts = s.replace(/\bto\b/g, "-").replace(/\s+/g, " ").replace(/ ?- ?/g, "-").split(/[\s,;]+/).filter(Boolean);
    for (const part of parts) {
      const m = part.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return null;
      const a = Number(m[1]);
      const b = m[2] === undefined ? a : Number(m[2]);
      if (b < a) return null;
      for (let n = a; n <= b; n++) {
        if (n < MIN_TABLE || n > MAX_TABLE) return null;
        out.add(n);
      }
    }
    return [...out].sort((x, y) => x - y);
  }

  function rangeList(from, to) {
    return Array.from({ length: to - from + 1 }, (_, i) => from + i);
  }

  /**
   * What home's "All 1 to 12" button picks when pressed (Issue #101). It is a
   * toggle, so a child has one quick way to fill the grid and one to clear it:
   * with every table from 1 to 12 already picked it clears the picks (a table
   * past 12 from a link goes too, so the grid ends empty); otherwise it picks
   * exactly 1 to 12, as the button always did. Returns a new sorted list.
   */
  function allToggle(picked) {
    return allPicked(picked) ? [] : rangeList(1, 12);
  }

  /** True when every table from 1 to 12 is in `picked` (a Set or list), the state that shows "All 1 to 12" pressed. */
  function allPicked(picked) {
    const have = picked instanceof Set ? picked : new Set(picked);
    return rangeList(1, 12).every((t) => have.has(t));
  }

  /** "2, 3 and 4" style label for a list of tables. */
  function tablesLabel(tables) {
    if (tables.length === 1) return String(tables[0]);
    return tables.slice(0, -1).join(", ") + " and " + tables[tables.length - 1];
  }

  /**
   * Every fact for the chosen tables: { a, b, answer, key }, with `a` the
   * table and `b` from `from` to `to`. key is "a×b". With `flip` on, each
   * fact also appears as b × a (squares only once), the way a child meets
   * them in the wild.
   */
  function facts(tables, from = DEFAULT_FROM, to = DEFAULT_TO, flip = false) {
    const out = [];
    const seen = new Set();
    for (const a of tables) {
      for (let b = from; b <= to; b++) {
        push(a, b);
        if (flip) push(b, a);
      }
    }
    return out;
    function push(a, b) {
      const key = a + TIMES + b;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ a, b, answer: a * b, key });
    }
  }

  // ---------- Division facts ----------
  //
  // A division fact is a times fact run backward, as on the worksheet site's
  // division page: { a: 28, b: 4, answer: 7, key: "28÷4", op: "div" }. `a`
  // is the dividend and `b` the divisor, so "a sign b = answer" reads left to
  // right for both operations, and every place that draws a fact changes
  // only its sign. A times fact has no `op`; a missing `op` means times.

  const TIMES = "×";
  const DIV = "÷";
  // The two operations a screen can play. A link's op= and the chart's c= are checked against this list, so it
  // stays these two whatever facts the core learns (FACT_OPS, below, is the list of fact operations).
  const OPS = Object.freeze(["mul", "div"]);

  /**
   * Every division fact for the chosen tables: each table × an answer from
   * `from` to `to`, read backward, so the table is the divisor and the range
   * is the answers (the worksheet's "Answers from 1 to 10"). Every answer is
   * whole. There is no Mixed order: turned around, every question for the 4s
   * would answer 4 (8 ÷ 2, 28 ÷ 7, 40 ÷ 10), which gives the answer away. A
   * divisor that is not a whole number from 1 up is skipped, so nothing ever
   * divides by zero, whatever a caller passes.
   */
  function divisionFacts(tables, from = DEFAULT_FROM, to = DEFAULT_TO) {
    const out = [];
    const seen = new Set();
    for (const d of tables) {
      if (!Number.isInteger(d) || d < 1) continue;
      for (let q = from; q <= to; q++) {
        const key = d * q + DIV + d;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ a: d * q, b: d, answer: q, key, op: "div" });
      }
    }
    return out;
  }

  // ---------- The table of operations ----------
  //
  // One row for each operation a fact can have (plans/younger-plus-and-minus.md, step 2). Everything the core
  // picks by a fact's operation is a field here, and the helpers below look it up, so no helper says "division,
  // else times": a fact or an operation with no row is refused, never read as times tables. A new operation is
  // a new row, and a new field when it needs a rule no row has yet.
  //
  // Four rows (step 3a): times tables and division, which a screen can play (OPS), and plus and minus, which are
  // facts only. A plus or minus row has null where the rule is a table's (a plus fact has no table: its unit is
  // the set, PM_SETS) or is the notes' (its mix-ups); the helper that reads the field refuses such a fact by
  // name (factRule), and never borrows the times tables' rule. Its wrong answers are its own (step 3b).
  //
  //   op         the row's own name, as a fact's `op` and a screen's operation say it
  //   sign       the sign as shown ("7 × 8") and as a per-fact key holds it ("7×8")
  //   said       the word a reader hears in its place ("7 times 8"); a sign is never spoken
  //   named      whether a fact, a session, and the strict filter write the operation down. Times tables do not: a
  //              missing `op` has always meant times, and stored times records stay byte for byte as they were
  //   prefix     what leads a per-operation record key (a Learn tick, a best): "" or "÷" (opKey)
  //   rank       where the operation comes in a list of mixed facts (compareFacts)
  //   timed      whether an answer time may be stored under the operation's keys. Not for plus and minus (the
  //              plan's decision 8): recordAnswer, recordMet, and the record's cleaners keep best and lastMs null
  //   logged     whether the answer log may hold the operation's keys. Not plus and minus (isLogKey)
  //   table      the table a fact belongs to; null for plus and minus, which have none (factTable refuses)
  //   compare    table order inside the operation
  //   reads      true for the key of a fact that lost its `op` and still reads as this operation (factOp, keyOp)
  //   isKey      true for a per-fact key the record may hold (isFactKey), by the operation's own bounds
  //   answer     the answer to "a sign b" (factFromKey)
  //   tableKey   the key of one table's fact with the range's number `n`: "7×8" for the 7s and 8, "56÷7"
  //   pool       the facts of the chosen tables over a range (questionPool, tableFacts, tableProgress)
  //   choices    the multiple-choice answers for a fact. Plus and minus have their own (pmChoices, step 3b), each
  //              row passing what the other sign gives
  //   miss       how a wrong typed answer relates to its fact (classifyMiss); null for plus and minus, as are
  //              answers and missKind: the notes they feed are read from the answer log, which holds no such fact
  //   answers, missKind   the possible wrong answers, and the kind of each (missChance)
  //   anchor     whether a fact is a fair yardstick for a child's own speed (isAnchorFact)
  //   habits     the habits across facts the notes look for (growthNotes)
  //   diplomas   the operation's diplomas (diplomasFor)
  //   rangeLabel the home screen's label for the range (squaresSetupWords)
  //   worksheets the operation's page on the worksheet site (worksheetsUrl)
  //   border     the certificate border's symbols, the operation's own first (certBorder)
  //
  // Every row is in a per-fact key's own sign, so a key reads as one row at most: `reads` is tried in the rows'
  // order, a plus or minus key is digits, the sign, digits and nothing else, so it holds no × and no ÷, and no
  // times or division key holds + or −. The regular expressions and the functions a row names are declared
  // elsewhere in the file; a row only says which one is its own.
  //
  // Left by step 2, settled in step 3a:
  //   - "A fact whose key holds ÷ reads as division even when its `op` is a value the table does not hold."
  //     Kept, as the golden record pins it. It cannot take a plus or minus fact: their keys hold no ÷, and a fact
  //     whose `op` is "add" or "sub" over any other text key (a ÷ key, a × key, a hyphen) is of no known
  //     operation at all (factOp), as is a times or division fact over a plus or minus key.
  //   - The trail counted "division, else times" for its mix of signs. It now refuses a fact that is neither
  //     (trailRow): a plus or minus fact is not placed, named, finished, or recorded in a trail.
  //   - Secret Squares' sentences hold the times and division signs and words as literals. They stay: a puzzle
  //     is a piece of the times chart, built only from tables (squaresBuild refuses "add" and "sub", which are
  //     not screen operations), and squaresRecord refuses a plus or minus fact in an event.

  const PLUS = "+";
  const MINUS = "−";   // the true minus sign, U+2212. The plain hyphen means a range (parseTables, a best's key).
  const TIMES_KEY = /^\d+×\d+$/;
  const DIV_KEY = /^(\d+)÷(\d+)$/;
  const ADD_KEY = /^(\d+)\+(\d+)$/;
  const SUB_KEY = /^(\d+)−(\d+)$/;
  // What the record admits of plus and minus: sums to 20. Wider than the 242 facts the sets offer (PM_SETS), so
  // the rest of "within 20" needs no change to the server later (the plan, "Facts and the record").
  const PM_TOTAL_MAX = 20;
  /** The two numbers of a plus or minus key written plainly (no leading zeros: "03+4" is not a key), or null. */
  function plainPair(key, shape) {
    const m = key.match(shape);
    if (!m) return null;
    const x = Number(m[1]), y = Number(m[2]);
    return String(x) === m[1] && String(y) === m[2] ? [x, y] : null;
  }

  const OP_TABLE = Object.freeze({
    mul: Object.freeze({
      op: "mul", sign: TIMES, said: "times", named: false, prefix: "", rank: 0, timed: true, logged: true,
      table: (f) => f.a,   // Mixed order's 7 × 4 is the 7s'
      compare: (x, y) => x.a - y.a || x.b - y.b,   // the order the end lists have always used
      reads: (key) => TIMES_KEY.test(key),
      // As loose as times keys have always been ("03×4" passes), so nothing stored is ever dropped.
      isKey: (key) => TIMES_KEY.test(key),
      answer: (a, b) => a * b,
      tableKey: (table, n) => table + TIMES + n,
      pool: (tables, from, to, flip) => facts(tables, from, to, flip),
      choices: timesChoices,
      miss: timesMiss,
      answers: timesAnswers,
      missKind: (fact, v) => quickKind(fact, v),
      anchor: (f) => { const has = (n) => f.a === n || f.b === n; return (has(2) || has(5)) && !has(1) && !has(10); },
      habits: Object.freeze(["added", "swapped"]),
      diplomas: () => DIPLOMAS,
      rangeLabel: "Multiply by",
      worksheets: "",
      border: Object.freeze(["times", "plus", "divide", "minus", "equals"])
    }),
    div: Object.freeze({
      op: "div", sign: DIV, said: "divided by", named: true, prefix: DIV, rank: 1, timed: true, logged: true,
      table: (f) => f.b,   // the divisor: a dividend is not a table
      compare: (x, y) => x.b - y.b || x.answer - y.answer,   // by the divisor, then the answer
      // Any key that holds the sign, as it has always been read: a damaged division key is still never times.
      reads: (key) => key.includes(DIV),
      // "D÷d" written plainly, dividing with no remainder, by 1 to 99, with an answer from 0 to 99: loose enough for
      // a later Mixed order or "both" mode with no change to the Worker, strict enough to refuse ÷ 0 and remainders.
      isKey(key) {
        const m = key.match(DIV_KEY);
        if (!m) return false;
        const dividend = Number(m[1]), divisor = Number(m[2]);
        return String(dividend) === m[1] && String(divisor) === m[2] && divisor >= 1 && divisor <= RANGE_MAX &&
          dividend % divisor === 0 && dividend / divisor <= RANGE_MAX;
      },
      answer: (a, b) => a / b,
      tableKey: (table, n) => table * n + DIV + table,
      pool: (tables, from, to) => divisionFacts(tables, from, to),   // no Mixed order (divisionFacts)
      choices: divisionChoices,
      miss: divisionMiss,
      answers: divisionAnswers,
      missKind: (fact, v, from) => classifyMiss(fact, v, from).kind,
      anchor: (f) => (f.b === 2 || f.b === 5) && f.answer !== 1 && f.answer !== 10,
      habits: Object.freeze(["swapped"]),
      diplomas: () => DIVISION_DIPLOMAS,
      rangeLabel: "Answers from",
      worksheets: "division/",
      border: Object.freeze(["divide", "plus", "times", "minus", "equals"])
    }),
    // 3 + 4 = 7. Not a screen operation, so the fields only screenRow's callers read (prefix, tableKey, pool,
    // diplomas, rangeLabel, worksheets, border) are never reached; they are null or empty, not a times table's.
    add: Object.freeze({
      op: "add", sign: PLUS, said: "plus", named: true, prefix: null, rank: 2, timed: false, logged: false,
      table: null,
      compare: (x, y) => x.a - y.a || x.b - y.b,   // by the first number, then the second
      reads: (key) => ADD_KEY.test(key),
      // "a+b" written plainly, both whole, with a total of at most 20 (so each is 0 to 20): 231 keys.
      isKey(key) {
        const p = plainPair(key, ADD_KEY);
        return !!p && p[0] + p[1] <= PM_TOTAL_MAX;
      },
      answer: (a, b) => a + b,
      choices: (f, rng, n = 4) => pmChoices(f, rng, n, Math.abs(f.a - f.b)),   // the other sign: 3 for 5 + 2 and for 2 + 5
      tableKey: null, pool: null, miss: null, answers: null, missKind: null,
      anchor: () => false,   // no time is kept for one, so it is no yardstick for a child's speed
      habits: Object.freeze([]),
      diplomas: () => [],
      rangeLabel: null, worksheets: null, border: null
    }),
    // 7 − 3 = 4: an adding fact run backward, as division runs a times fact backward.
    sub: Object.freeze({
      op: "sub", sign: MINUS, said: "minus", named: true, prefix: null, rank: 3, timed: false, logged: false,
      table: null,
      compare: (x, y) => x.a - y.a || x.b - y.b,   // by the number taken from, then the number taken away
      reads: (key) => SUB_KEY.test(key),
      // "c−b" written plainly, c from 0 to 20 and b from 0 to c, so the answer is never below 0: 231 keys, each
      // an adding key (b + answer = c) run backward.
      isKey(key) {
        const p = plainPair(key, SUB_KEY);
        return !!p && p[0] <= PM_TOTAL_MAX && p[1] <= p[0];
      },
      answer: (a, b) => a - b,
      choices: (f, rng, n = 4) => pmChoices(f, rng, n, f.a + f.b),   // the other sign: 10 for 7 − 3
      tableKey: null, pool: null, miss: null, answers: null, missKind: null,
      anchor: () => false,
      habits: Object.freeze([]),
      diplomas: () => [],
      rangeLabel: null, worksheets: null, border: null
    })
  });
  /** The two rows a screen cannot play: plus and minus. */
  const isPlusMinus = (op) => op === "add" || op === "sub";
  /** The operations a fact can have: the rows of the table, in order. OPS is the two a screen can play. */
  const FACT_OPS = Object.freeze(Object.keys(OP_TABLE));

  // ---------- Refusing an operation the core does not know ----------
  //
  // Until step 2 every test of the operation was "division, else times", so anything else was played, drawn, and
  // recorded as times tables. Now a value with no row is refused, by the kind of function it reaches. A missing
  // operation (undefined, an argument left out) is still times tables everywhere, as it has always been; null, "",
  // a number, and a name with no row ("pm", "junk") are all unknown. So are "add" and "sub" to every function
  // that takes a SCREEN's operation: they have rows, but no screen plays them as an operation (OPS, screenRow).
  //
  // Functions that take a screen's operation as an argument:
  //   deal a pool, so an unknown operation gets an empty list (or the function's own "nothing")
  //                    questionPool   []
  //                    tableFacts     []
  //                    matchPairs     { questions: [], answers: [] }
  //                    weakFacts      []
  //                    fadingFacts    []
  //                    staleFacts     []
  //                    reviewFacts    []
  //                    diplomasFor    [] (no diplomas)
  //                    growthNotes    [] (no notes: not "wait", which would promise some later)
  //                    squaresBuild   null, its answer when no puzzle can be made
  //   report progress, so an unknown operation has none
  //                    tableProgress  every count 0, total 0, score 0 (never 0 divided by 0)
  //                    dogGentle      true: it averages tableProgress's scores, and no progress is a gentle street
  //   make a key or a record, so an unknown operation throws (a missing key would be stored under "null")
  //                    opKey, bestKey, balloonBestKey, markLearned, isLearned, sessionEntry, tagSessionEntry
  //   draw the operation, so an unknown one throws, as the fact helpers do
  //                    certBorder
  //   link and word helpers for the two screen operations, left as they are (anything but "div" reads as times)
  //                    flipFor, settingsToParams, linkTo, withOp, screenOp, squaresSetupWords, worksheetsUrl,
  //                    tablesTitle, and the app's own pages (Issue #284): lookEverKnown, lookIsNew, lookStarted,
  //                    lookChild, lookOpName, lookWalkLines, lookPracticeLine, lookPlayLine, lookChartLine, memoryNeedsRange
  //                    (squaresSetupWords and worksheetsUrl take their words from the table's rows)
  //   the dog's level and places (Issues #121 and #123), left as they are: anything but "div" reads as times
  //                    (written on main while this table was on its branch; the level is kept for the two
  //                    screen operations, so plus and minus facts add nothing to it)
  //                    nextStreet, placeOpen, nextWalk, placeFresh, levelFacts, everLearned, walkedIn, dogLevel,
  //                    markWalked, dogOpSaid, dogLevelLine, dogMapRows, dogMoreTablesLine, dogStreetWords,
  //                    dogStreetLine, dogBannerLines, placeCardLine, lookMapLine, placeClosedSaid, placeSaid
  //   take no operation: trailBestKey (Leo's Dash plays the same game in both), trailFacts (always both pools),
  //                    and, since #233 (2026-11-24), the strip's and the padlock's readers, which look only at
  //                    which boxes are known or count the finished facts: trailSteps, trailLocked,
  //                    trailStripSaid, trailNotYetLine
  //                    and the strip's layout, which reads only the strip's measured size and how many
  //                    facts the board has: trailStripPlan
  //                    and (#238, 2026-11-29) the garden hedge's bushes, which read nothing: trailHedgeRuns
  //   not exported:    workedOut, which growthNotes calls with an operation it has already checked
  //
  // Helpers that take a fact or a key, and throw for one of no known operation (factRow):
  //                    factShown, factSaid, factTable, factTables, compareFacts, choices, trailSign, trailBoxName,
  //                    trailBoxSaid and trailStartSaid (#233: both say a box by trailBoxName, so they throw as it does),
  //                    trailFill (and so trailBuild), trailEnter and trailShowMe (the records they make name the operation), missChance,
  //                    isAnchorFact, and classifyMiss (which still answers null for no fact at all)
  //   and those that answer "none of mine" without throwing:
  //                    factOp and keyOp (null), isFactKey (false), factFromKey (null)
  //
  // A plus or minus fact (step 3a) is of a known operation, so it is shown, said, sorted, copied, and keyed:
  //                    factShown ("3 + 4"), factSaid ("3 plus 4"), factOp, keyOp, compareFacts (times, division,
  //                    plus, minus, in that order), copyFact, isFactKey, factFromKey, isAnchorFact (never one)
  //   and, since step 3b, offered its own wrong answers and dealt in Balloon pop's round:
  //                    choices (four numbers from 0 to the fact's level, what the other sign gives among them
  //                    whenever it fits, pmChoices), and balloonRun, whose turn for one never has a time,
  //                    whatever the pace: by the fact's operation, so with or without a key
  //   and is refused, by name, where the rule would be a table's or the notes' (factRule throws):
  //                    factTable and factTables: it has no table. Its unit is the set: pmSetsOf says which
  //                    classifyMiss and missChance: the mix-up notes are read from the log, which holds none
  //   and where a game is never on the younger side:
  //                    duoRun throws for a pool that holds one (Two players is a race for the point)
  //   and where a game is times tables and division only (trailRow, squaresRecord throw):
  //                    trailSign, trailBoxName, trailBoxSaid, trailStartSaid, trailFill, trailEnter, trailShowMe,
  //                    trailRecord, squaresRecord
  //   and, since step 4, where a summary would hold a time:
  //                    summarize throws for a list that holds one. A younger round's summary is pmSummary
  //   The engines that read only a fact's key and answer (deal, pickNext, memoryFacts, memoryStart, the dog's
  //   runs) take one as they take any fact. Its record never holds a time (recordAnswer).
  //   copyFact copies a fact's fields as they are and reads no operation, so it refuses nothing. It keeps any
  //   `op` the fact has, an unknown one too (null and "" as well), so a copy is refused wherever its fact would be.

  /** How a refused value is written in an error: its type shows, so the text "undefined" is not taken for a missing one. */
  function shownValue(v) {
    if (typeof v === "string") return JSON.stringify(v);
    if (v !== null && typeof v === "object") { try { return JSON.stringify(v); } catch (e) { return String(v); } }
    return String(v);
  }

  /** The row for a screen's operation: times tables for a missing one, the row for "mul" or "div", else null. */
  function screenRow(op) {
    if (op === undefined) return OP_TABLE.mul;
    return OPS.includes(op) ? OP_TABLE[op] : null;
  }

  /** screenRow for a function that makes a key or a record: an unknown operation throws, naming the function `who` and the value. */
  function screenRowOrThrow(op, who) {
    const row = screenRow(op);
    if (!row) throw new Error(who + ": " + shownValue(op) + " is not an operation the core knows");
    return row;
  }

  /** The operation a per-fact key reads as when nothing else says: the row whose `reads` takes it, or null. */
  function keyOp(key) {
    if (typeof key !== "string") return null;
    return FACT_OPS.find((op) => OP_TABLE[op].reads(key)) || null;
  }

  /**
   * A fact's operation, or null for a fact of no operation the core knows. In order:
   *   1. its `op`, when the table has a row for it. Between times tables and division `op` wins over the key, as
   *      it always has. Across the line to plus and minus nothing wins: a fact whose `op` is "add" or "sub" must
   *      have a key of that shape or no text key at all, and a fact whose `op` is "mul" or "div" must not have a
   *      plus or minus key, else it is null. So no plus or minus key is ever drawn as times tables or division,
   *      and no times or division key as plus or minus;
   *   2. "div" when its key holds the ÷ sign, whatever its `op` says (an `op` with no row, or none). So a copy
   *      that kept the key but lost `op` still reads as division, as it always has. A plus or minus key holds
   *      no ÷, so this never takes one;
   *   3. with no `op` at all (the field is missing): "mul" when its key is a plain times key ("7×8"), or when it
   *      has no key that is text (callers pass { a, b, answer } alone, and a times fact has never needed to say
   *      what it is); and the same for no fact at all (null, undefined, or a value that is not an object);
   *      with no `op` and a plus or minus key ("3+4", "7−3"), that row's operation;
   *   4. else null: a fact that carries an `op` with no row ("pm", "", null, 1), or one with no `op` whose key
   *      is text of no shape a row reads ("7-3" with a hyphen, "junk", ""). Before step 2 these were "mul".
   * Only a missing `op` counts as none: `op: null` is a value the table does not hold. Every helper that draws,
   * says, sorts, or keys a fact goes through factRow, which throws for null.
   */
  function factOp(f) {
    if (f && FACT_OPS.includes(f.op)) {
      const read = typeof f.key === "string" ? keyOp(f.key) : undefined;   // undefined: no text key to disagree
      if (isPlusMinus(f.op)) return read === undefined || read === f.op ? f.op : null;
      return isPlusMinus(read) ? null : f.op;
    }
    if (f && typeof f.key === "string" && f.key.includes(DIV)) return "div";
    if (f === null || f === undefined || typeof f !== "object") return "mul";
    if (f.op !== undefined) return null;
    return typeof f.key === "string" ? keyOp(f.key) : "mul";
  }

  /** The table's row for a fact; throws for a fact of no known operation, naming the helper `who` that was asked. */
  function factRow(f, who) {
    const op = factOp(f);
    if (!op) throw new Error(who + ": " + shownValue(f) + " is a fact of no operation the core knows");
    return OP_TABLE[op];
  }

  /**
   * A rule of a fact's row, for a helper whose rule a plus or minus row does not have (the field is null there):
   * throws for such a fact, naming the helper `who` and saying `why`, so it is never given a times table's rule.
   */
  function factRule(f, who, field, why) {
    const row = factRow(f, who);
    if (row[field] === null) throw new Error(who + ": " + shownValue(f) + " is a " + row.said + " fact, and " + why);
    return row[field];
  }

  /** A fact as shown: "7 × 8", "28 ÷ 4", "3 + 4", or "7 − 3" (the true minus sign). */
  function factShown(f) { return f.a + " " + factRow(f, "factShown").sign + " " + f.b; }

  /** A fact in words, for speech, never a symbol: "7 times 8", "28 divided by 4", "3 plus 4", "7 minus 3". Readers say ÷ and − differently, or not at all. */
  function factSaid(f) { return f.a + " " + factRow(f, "factSaid").said + " " + f.b; }

  const NO_TABLE = "has no table: its unit is the set (pmSetsOf)";

  /**
   * The table a fact belongs to: the divisor of a division fact, else `a` (Mixed order's 7 × 4 is the 7s').
   * A plus or minus fact has no table, and this throws for one: early adding is not taught in tables, and a
   * made-up answer (its first number, or null) would be written into a session's tables or a link's t=. Its unit
   * is the set, and a fact can sit in several: pmSetsOf lists them.
   */
  function factTable(f) { return factRule(f, "factTable", "table", NO_TABLE)(f); }

  /** The tables of a list of facts, sorted, each once. Throws for a list that holds a plus or minus fact, as factTable does. */
  function factTables(list) {
    return [...new Set(list.map((f) => factRule(f, "factTables", "table", NO_TABLE)(f)))].sort((x, y) => x - y);
  }

  /** Table order: times facts by `a`, then `b` (the order the end lists have always used); division facts by the divisor, then the answer; plus and minus facts by their first number, then the second; times facts before division facts, then plus, then minus (each row's `rank` and `compare`). */
  function compareFacts(x, y) {
    const rx = factRow(x, "compareFacts"), ry = factRow(y, "compareFacts");
    return rx === ry ? rx.compare(x, y) : rx.rank - ry.rank;
  }

  /**
   * A copy of a fact's own fields, with `extra` added. `op` is copied whenever the fact has the field, whatever it
   * holds, and left out only when it is missing (so a times copy stays exactly as it always was). A fact whose
   * `op` is null, "", 0 or false is of no known operation (factOp), and its copy must be too: dropping such an
   * `op` would leave a plain times key, and the copy would be drawn and recorded as times tables.
   */
  function copyFact(f, extra) {
    return Object.assign({ key: f.key, a: f.a, b: f.b, answer: f.answer }, f.op !== undefined ? { op: f.op } : {}, extra || {});
  }

  /**
   * The key a per-operation record is kept under: `key` itself for times tables, "÷" + key for division ("÷7",
   * "÷4|1-10||type|1m|"), by the row's `prefix`. Throws for an operation the core does not know: its record would
   * otherwise be written over the times tables' own.
   */
  function opKey(key, op) {
    return screenRowOrThrow(op, "opKey").prefix + String(key);
  }

  /**
   * True for a per-fact key the record may hold: a key some row of the table takes as its own (`isKey`). Times
   * keys are as loose as they have always been ("3×4"), so nothing stored is ever dropped; a division key must
   * divide plainly (see the rows). An adding key is two plain whole numbers with a total of at most 20 ("3+4",
   * "0+20"), and a take-away key runs one of those backward ("7−3": from 0 to 20, taking away no more than is
   * there): 462 keys in all. A key of no row's shape is refused.
   */
  function isFactKey(key) {
    return typeof key === "string" && FACT_OPS.some((op) => OP_TABLE[op].isKey(key));
  }

  /** True when an answer time may be stored under `key`: not under a plus or minus key (the rows' `timed`). Any other key is as it always was. */
  function keyTimed(key) {
    const op = keyOp(key);
    return !op || OP_TABLE[op].timed;
  }

  /**
   * True for a key the answer log may hold: a fact key of an operation that is logged. Plus and minus keys are
   * fact keys (isFactKey) and are refused here, for a row and for a carried summary alike, so "no answer times
   * are kept for adding and taking away" is true of the log as it is of the record.
   */
  function isLogKey(key) {
    return typeof key === "string" && FACT_OPS.some((op) => OP_TABLE[op].logged && OP_TABLE[op].isKey(key));
  }

  /** The fact a stored key names ("3×4", "28÷4", "3+4", "7−3"), or null for a key the record may not hold. */
  function factFromKey(key) {
    if (typeof key !== "string") return null;
    const row = OP_TABLE[FACT_OPS.find((op) => OP_TABLE[op].isKey(key))];
    if (!row) return null;
    const [a, b] = key.split(row.sign).map(Number);
    return Object.assign({ a, b, answer: row.answer(a, b), key }, row.named ? { op: row.op } : {});
  }

  // ---------- Plus and minus: the sets ----------
  //
  // Early adding is not taught in tables. The unit on the younger side is a set: a short, numbered list of facts
  // around one idea (one more, doubles, make 10). Each idea is two sets, its adding facts and the same facts run
  // backward (plans/younger-plus-and-minus.md, "The sets"). A child never sees the word.
  //
  // PM_SETS is the one table of them, frozen. A row of the source below is
  //   [number, level, idea, part, name, list]
  // and a set of the table is
  //   number   1 to 30. A link names a set by it (set=8), so it is for ever
  //   level    5, 10, or 20: how big the numbers get
  //   op       "add" or "sub": every fact of a set has the one sign
  //   idea     which of the 15 ideas it belongs to (1 to 15); an idea's two sets share the number
  //   part     1 for the idea's first set, 2 for its second. The first is the adding set, except for Make 10,
  //            whose take-away set comes first (its adding set answers 10 nine times)
  //   name     a grown-up's name for the set, never shown to a child. Only a label: it may change
  //   list     the facts a child first sees, as keys, in order ("1+1" to "4+1")
  //   facts    every fact of the set, as keys: the list, then each adding fact turned round (1 + 4 for 4 + 1)
  //            or, for taking away, the other way back (5 − 4 for 5 − 1), in the list's order, each once
  //
  // A set's number and its facts are for ever once a link to it goes out: tests/plus-minus.test.js holds a copy
  // of every set's facts and fails if one changes. The lists are written out, not worked out, for the same
  // reason. The order a child walks the sets in is separate data, PM_PATH (set numbers by level), so it can
  // change without touching a link. Until a kindergarten to grade 2 teacher has read this list, no link to a
  // set is shared (the plan's rule; step 3a went ahead without that read on 2026-11-10).
  //
  // Together the 30 sets hold 242 facts: every a + b with a and b from 0 to 10, and every take-away that runs
  // one backward. 64 of them sit in more than one set on purpose (1 + 1 is in One more, Adding to 5, Add 1, and
  // Doubles); progress is kept by fact, so a fact learned in one set is known in the next. The record admits
  // more (isFactKey: 462 keys, sums to 20), so the rest of "within 20" can come later.
  //
  // The pool for a round, the next set on the path, a set's and a level's progress, and how a round is dealt
  // are in the next section (step 3b).

  const PM_LEVELS = Object.freeze([5, 10, 20]);
  const PM_SET_MAX = 30;   // the top set number, for parseSets: its own, apart from the tables' 20
  const PM_SET_SOURCE = [
    [1, 5, 1, 1, "One more", "1+1 2+1 3+1 4+1"],
    [2, 5, 1, 2, "One less", "2−1 3−1 4−1 5−1"],
    [3, 5, 2, 1, "Adding to 5", "1+1 1+2 2+1 1+3 2+2 3+1 1+4 2+3 3+2 4+1"],
    [4, 5, 2, 2, "Taking away to 5", "2−1 3−2 3−1 4−3 4−2 4−1 5−4 5−3 5−2 5−1"],
    [5, 10, 3, 1, "Add 1", "1+1 2+1 3+1 4+1 5+1 6+1 7+1 8+1 9+1"],
    [6, 10, 3, 2, "Take away 1", "2−1 3−1 4−1 5−1 6−1 7−1 8−1 9−1 10−1"],
    [7, 10, 4, 1, "Add 2", "1+2 2+2 3+2 4+2 5+2 6+2 7+2 8+2"],
    [8, 10, 4, 2, "Take away 2", "3−2 4−2 5−2 6−2 7−2 8−2 9−2 10−2"],
    [9, 10, 5, 1, "Zero", "0+0 1+0 2+0 3+0 4+0 5+0 6+0 7+0 8+0 9+0 10+0"],
    [10, 10, 5, 2, "Zero, taking away", "0−0 1−0 2−0 3−0 4−0 5−0 6−0 7−0 8−0 9−0 10−0"],
    [11, 10, 6, 1, "Doubles", "1+1 2+2 3+3 4+4 5+5"],
    [12, 10, 6, 2, "Halves", "2−1 4−2 6−3 8−4 10−5"],
    [13, 10, 7, 1, "Doubles and one more", "1+2 2+3 3+4 4+5"],
    [14, 10, 7, 2, "Doubles and one more, backward", "3−2 5−3 7−4 9−5"],
    [15, 10, 8, 1, "Make 10: how many more?", "10−1 10−2 10−3 10−4 10−5 10−6 10−7 10−8 10−9"],
    [16, 10, 8, 2, "Make 10", "1+9 2+8 3+7 4+6 5+5 6+4 7+3 8+2 9+1"],
    [17, 10, 9, 1, "Add 3", "1+3 2+3 3+3 4+3 5+3 6+3 7+3"],
    [18, 10, 9, 2, "Take away 3", "4−3 5−3 6−3 7−3 8−3 9−3 10−3"],
    [19, 20, 10, 1, "Ten and some more", "1+10 2+10 3+10 4+10 5+10 6+10 7+10 8+10 9+10 10+10"],
    [20, 20, 10, 2, "Ten and some more, backward", "11−10 12−10 13−10 14−10 15−10 16−10 17−10 18−10 19−10 20−10"],
    [21, 20, 11, 1, "Doubles to 20", "6+6 7+7 8+8 9+9 10+10"],
    [22, 20, 11, 2, "Halves", "12−6 14−7 16−8 18−9 20−10"],
    [23, 20, 12, 1, "Doubles and one more", "5+6 6+7 7+8 8+9 9+10"],
    [24, 20, 12, 2, "Doubles and one more, backward", "11−6 13−7 15−8 17−9 19−10"],
    [25, 20, 13, 1, "Add 9", "2+9 3+9 4+9 5+9 6+9 7+9 8+9 9+9"],
    [26, 20, 13, 2, "Take away 9", "11−9 12−9 13−9 14−9 15−9 16−9 17−9 18−9"],
    [27, 20, 14, 1, "Add 8", "3+8 4+8 5+8 6+8 7+8 8+8"],
    [28, 20, 14, 2, "Take away 8", "11−8 12−8 13−8 14−8 15−8 16−8"],
    [29, 20, 15, 1, "Add 7", "4+7 5+7 6+7 7+7"],
    [30, 20, 15, 2, "Take away 7", "11−7 12−7 13−7 14−7"]
  ];

  /** A plus or minus key the other way: "1+4" for "4+1", and "5−4" for "5−1" (the other way back from 5). */
  function pmTurned(key) {
    const f = factFromKey(key);
    return f.op === "add" ? f.b + PLUS + f.a : f.a + MINUS + f.answer;
  }

  const PM_SETS = Object.freeze(PM_SET_SOURCE.map(([number, level, idea, part, name, text]) => {
    const list = text.split(" ");
    const facts = list.slice();
    for (const key of list) if (!facts.includes(pmTurned(key))) facts.push(pmTurned(key));
    return Object.freeze({ number, level, op: keyOp(list[0]), idea, part, name, list: Object.freeze(list), facts: Object.freeze(facts) });
  }));

  // The order a child walks each level's sets in: set numbers, by level. Data of its own, so the order can
  // change (after the teacher's read, say) with no set's number or facts moving. Today it is the numbers' own
  // order: each idea's first set and then its second, Make 10's take-away set (15) before its adding set (16).
  const PM_PATH = Object.freeze({
    5: Object.freeze([1, 2, 3, 4]),
    10: Object.freeze([5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]),
    20: Object.freeze([19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30])
  });

  // The longest text parseSets reads. "1, 2, 3" on to 30 with a space after each comma is 109 characters.
  const PM_SETS_TEXT_MAX = 200;

  /**
   * Set numbers from text, for a link's set=8 or "8,9": "8", "8 9", "8,9", "8-10", "8 to 10". Returns sorted
   * unique whole numbers from 1 to PM_SET_MAX (30), or null when the text holds nothing usable, a number out of
   * range, or a number not written plainly ("08"). The sets' own parser: parseTables stops at 20 and knows
   * "all", and a set number is never a table (no younger link uses t=). Text longer than PM_SETS_TEXT_MAX is
   * refused unread: the text will come from a link, and the hyphen rule below is slow on a long run of spaces.
   */
  function parseSets(text) {
    const s = String(text === null || text === undefined ? "" : text).trim().toLowerCase();
    if (!s) return null;
    if (s.length > PM_SETS_TEXT_MAX) return null;
    const out = new Set();
    const parts = s.replace(/\bto\b/g, "-").replace(/\s*-\s*/g, "-").split(/[\s,;]+/).filter(Boolean);
    for (const part of parts) {
      const m = part.match(/^([1-9]\d?)(?:-([1-9]\d?))?$/);
      if (!m) return null;
      const a = Number(m[1]);
      const b = m[2] === undefined ? a : Number(m[2]);
      if (b < a || b > PM_SET_MAX) return null;
      for (let n = a; n <= b; n++) out.add(n);
    }
    return out.size ? [...out].sort((x, y) => x - y) : null;
  }

  /** The set with this number (a whole number from 1 to 30, not text), frozen, or null. */
  function pmSet(number) {
    return (Number.isInteger(number) && PM_SETS[number - 1]) || null;
  }

  /** A set's facts as facts, new objects each call, in the set's own order: every fact, or with `listOnly` the list a child first sees. None for a number that is no set. */
  function pmSetFacts(number, listOnly = false) {
    const set = pmSet(number);
    return set ? (listOnly ? set.list : set.facts).map(factFromKey) : [];
  }

  /** The sets of a level (5, 10, or 20), in the path's order. None for any other level. */
  function pmLevelSets(level) {
    return PM_LEVELS.includes(level) ? PM_PATH[level].map(pmSet) : [];
  }

  /** The numbers of the sets a plus or minus fact sits in (a fact or its key), in number order: [1, 3, 5, 11] for 1 + 1. None for any other fact, and for a plus or minus fact no set offers (13 + 4). */
  function pmSetsOf(factOrKey) {
    const key = factOrKey && typeof factOrKey === "object" ? factOrKey.key : factOrKey;
    return PM_SETS.filter((set) => set.facts.includes(key)).map((set) => set.number);
  }

  // ---------- Plus and minus: the path and the round ----------
  //
  // Steps 3b and 3c of plans/younger-plus-and-minus.md ("How a round is dealt"). Everything here is pure: it
  // takes the progress record or its per-fact stats, a seeded rng where it deals, and writes nowhere. No screen
  // calls any of it yet.
  //
  // Which argument is which. A function about facts alone takes the record's `stats`: pmSetProgress,
  // pmSetOpened, pmShowDots. A function about the path takes the whole progress record, `progress`, because it
  // reads the stored place beside the stats: pmPlace, pmMarkPlace, pmNextSet, pmLevelProgress, pmRound, pmPool.
  // Passing the stats where the record belongs reads as an empty record, a child who has done nothing.
  //
  // The place on the path (step 3c; the owner's answer to question 8, 2026-11-10) is the one thing stored:
  //   pmPlace      a section of the progress record, level to a whole number: { "5": 4, "10": 3 }. The number is
  //                how many sets of that level's path the child has passed: 0 (never written) to the number of
  //                sets in the level, where Play deals the level's mix. Play's set is the one at the place.
  //   passing      the set at the place is passed while it is finished, and so is each set after it that is
  //                finished already (pmPlace works this out; pmMarkPlace writes it for all three levels). Being
  //                finished is the only way past a set, so a set whose first round was never shown is passed
  //                only when the child knows four in five of its facts anyway (met in other sets).
  //   never back   the place only grows. A miss un-knows a fact and can un-finish a set behind the place; the
  //                set stays passed, and its missed facts come back as comebacks in later rounds. Before the
  //                place was stored a child right 8 times in 10 needed about 226 rounds for level 5 and mostly
  //                did not reach the end of level 10 in 400.
  //   when         a screen calls pmMarkPlace right after every recorded answer to a plus or minus fact, and
  //                saves the record it returns in the same save. After each answer and not at the round's end,
  //                because finished is true at a moment: a set can be over the line after the sixth question
  //                and under it again after the ninth, and the child did finish it. In every activity that calls
  //                recordAnswer: Play, a named set, Balloons. The stats do not say which activity asked a fact,
  //                so a set finished in Balloons is finished, and a rule that looked away from it would only
  //                pass the set at the next answer in Play. Cards need not call it: a matched pair is recorded
  //                with recordMet, which makes no fact known, so Cards cannot finish a set.
  //   a late mark  every function here reads the place through pmPlace, which moves the stored number on over
  //                what is finished now. So a record with stats and no place (none exists: the side has not
  //                shipped) starts at 0 and catches up, and a mark a screen missed is made up at the next
  //                read. What a missed mark can lose is only a set that was finished for a moment.
  //
  // What is worked out from the stats, and how:
  //   known        a fact right three times running (factLevel "known"; "fast" too, though no time is kept for a
  //                plus or minus fact, so none reads as fast). In a set's or a level's progress known counts 1:
  //                the bar fills with known facts, where tableProgress scores known three quarters.
  //   finished     a set with four of every five of its facts known, rounded up (PM_FINISH: 6 of One more's 7).
  //   opened       a set whose first round has been asked: every one of the first ten facts of its list has been
  //                seen at least once (pmSetOpened). Until then it is brand-new and its round is the first round,
  //                the list in order. This reading was chosen because it is stable (the same stats give the same
  //                answer), it ends (the first round asks exactly those facts, so one finished first round opens
  //                the set; "any fact of the list unseen" would never end for Zero, whose list of eleven stops
  //                at ten), and a comeback or a neighbor set that touched one fact does not skip it ("no fact of
  //                the set seen" would: 1 + 1 sits in four sets). A first round left half way is asked again.
  //                What it cannot tell: facts met elsewhere. Nothing in the stats says which activity asked a
  //                fact, so a child who has seen all ten in other sets (after a grown-up named them, or at a
  //                higher level) or in Balloons or Cards gets no first round in order for this one. Balloons and
  //                Cards are the likely way: before any idea is met they draw from the level's first idea, which
  //                is the path's first set and its mate, so a few games before the first tap on Play can show all
  //                of set 1's list of four (level 5, where a new device starts) and its first round in order is
  //                lost. The lists at levels 10 and 20 are nine and ten long, and it is rare there. The stored
  //                place does not mend it (it says which set, not which rounds were shown); step 7's screens
  //                decide whether the level's first set is shown before Balloons is offered.
  //   met          an idea whose first set on the path is behind the place, or is the set at the place and
  //                opened (pmPool): Play has opened it. Balloons and Cards draw from the met ideas of the
  //                level, both sets of each. A set a grown-up named ahead of the place meets nothing.
  //   last answer wrong
  //                a streak of 0 with more seen than right (pmLastWrong). The streak alone does not say it: a
  //                pair found in Cards is met (recordMet: seen and right go up, the streak stays), so a fact
  //                that has only ever been met has a streak of 0 and no miss. Seen is more than right only
  //                after a wrong answer, and the streak is 0 only until the next right one.
  //   a miss       for a comeback: a fact that has been seen and is not known, the ones whose last answer was
  //                wrong first, then the ones missed most, then the one asked longest ago.
  //   owed         one of the round's own facts whose last answer was wrong. A fact only met in Cards is not
  //                owed: it took a seat from a fact she had really missed. Up to
  //                three (PM_OWED), the one asked longest ago first, have a place in the round before anything
  //                is drawn (pmOwed), so a fact missed in the set a child is on is asked again in her next round
  //                on it, while she remembers the lit answer, and not left to its weight in a pool of 21 or 42.
  //
  // The round for Play (pmRound) is ten questions (PM_ROUND), each a fact with `comeback` true or false:
  //   the mix      every set of the level passed: ten from all the level's facts, the owed ones first. Once a
  //                level is in the mix it stays there, whatever is missed.
  //   a first round   a brand-new set: its list in order, cut at ten. A shorter list is followed by the set's
  //                own facts at random, the ones not yet asked first. No comebacks. Set 16 (Make 10's adding
  //                set, PM_NO_FIRST_ROUND) has none: its list answers 10 nine times.
  //   any other round   the set's own facts, and for an idea's second set the first set's as well, both signs
  //                mixed, at least PM_EACH_SIGN of each. The owed ones are in it, and count as their sign. Up to three of the ten (PM_COMEBACKS) are comebacks from
  //                the sets before it on the level's path, never the first question: a miss first, else the
  //                known fact asked longest ago. A fact never seen is no comeback, and the first set on a path
  //                has none. For Play's set those are the sets behind the place, so a fact missed in a set
  //                the child has passed is asked again here, and that is how a passed set is mended.
  // Within a round: after the owed ones, facts are picked by pickNext, the core's own weighting, from the facts asked least so far in
  // the round, so no fact is asked more often than it must be (never twice while the pool has one not yet asked),
  // and the order never has one fact twice running where the pool allows (pmSpread).

  const PM_ROUND = 10;        // questions in a round of Play and of Balloons (the plan's decision 11)
  const PM_COMEBACKS = 3;     // the most questions of a round that come back from earlier sets
  const PM_OWED = 3;          // the most own facts a round seats because their last answer was wrong
  const PM_EACH_SIGN = 3;     // a second set's later rounds hold at least this many of each sign
  const PM_FINISH = Object.freeze([4, 5]);   // a set is finished at four of every five facts known, rounded up
  const PM_DOTS_UNTIL = 2;    // dots show while a fact's streak is under this, so the third right answer comes without
  // The sets with no first round in order. Make 10's adding set: every question of its list answers 10.
  const PM_NO_FIRST_ROUND = Object.freeze([16]);
  // Each offered fact's level: the lowest level whose sets hold it (1 + 1 is in sets of levels 5 and 10: 5).
  const PM_FACT_LEVEL = new Map();
  for (const set of PM_SETS) for (const key of set.facts) if (!PM_FACT_LEVEL.has(key) || set.level < PM_FACT_LEVEL.get(key)) PM_FACT_LEVEL.set(key, set.level);

  /** A plus or minus fact the record may hold, from a fact or a key, as a new fact with its key and `op`; null for anything else (a times fact, 30 + 40, text). */
  function pmFact(factOrKey) {
    if (typeof factOrKey === "string") return isPlusMinus(keyOp(factOrKey)) ? factFromKey(factOrKey) : null;
    if (!factOrKey || typeof factOrKey !== "object") return null;
    const op = factOp(factOrKey);
    return isPlusMinus(op) ? factFromKey(factOrKey.a + OP_TABLE[op].sign + factOrKey.b) : null;
  }

  /**
   * A plus or minus fact's level (a fact or its key): the lowest level whose sets hold it, 5, 10, or 20, and 20
   * for a fact the record holds and no set offers (13 + 4). Its wrong answers and its dots are drawn inside this
   * number. Null for anything that is not a plus or minus fact.
   */
  function pmFactLevel(factOrKey) {
    const f = pmFact(factOrKey);
    return f ? PM_FACT_LEVEL.get(f.key) || PM_TOTAL_MAX : null;
  }

  /**
   * The adding fact a take-away runs backward, for the miss line's teaching slot, as a division fact has its
   * times fact: 4 + 3 = 7 for 7 − 3 = 4 (the answer first, so the child reads the two lines down: "7 − 3 = 4",
   * "4 + 3 = 7"). Null for anything that is not a take-away.
   */
  function pmAddingFact(factOrKey) {
    const f = pmFact(factOrKey);
    return f && f.op === "sub" ? factFromKey(f.answer + PLUS + f.b) : null;
  }

  // What the younger rounds say on the status line (Issue #329, step 2, task 2.2). Play, Balloons, and the walk
  // used to build these in app.js; they live here so tests/pm-said-words.test.js can hold every one of them to the
  // younger gate (8 words or fewer a sentence, every word one a 6 year old knows by ear) at every level.

  /**
   * The question, said, with "Right." before it when the answer before was right: "Right. 3 plus 4." One line on
   * the status line, as the walk says its move with its next question, so "Right." is never replaced half a second
   * later before a screen reader has said it (the accessibility review's item 11).
   */
  function pmQuestionSaid(fact, right) {
    return (right ? "Right. " : "") + factSaid(fact) + ".";
  }

  /**
   * The line for a question the drawn hand shows (task 5.4 of Issue #329): the question, then the tap, "3 plus 2.
   * Tap 5." The hand is hidden from screen readers, so this line is what it means.
   */
  function pmShownSaid(fact) {
    return pmQuestionSaid(fact) + " Tap " + fact.answer + ".";
  }

  /**
   * The line for the find the drawn hand shows (task 7.7 of Issue #329): "Which tag had 5?" then the tap, "Which tag had 5? Tap the
   * swing." The hand is hidden from screen readers, so this line is what it means. `picture` is the picture the answer's tag now shows.
   */
  function pmTagsFindShownSaid(fact, picture, dog = "Leo") {
    return tagSign("which", "easy", fact) + " Tap " + tagPictureName(picture, dog) + ".";
  }

  /**
   * The moments that have shown the drawn hand on this device, as kept in the settings (pmHand): one id a game, and
   * "play-miss", "balloons-miss", "walk-miss" and "pull-miss" for the first miss of Play, of Balloons, of a walk and of Pull together, which can come rounds after its first
   * question. Tag Shuffle
   * has four moments, each its own mark (question 11): "tags" for the first question, "tags-find" for the first find, "tags-miss" for the lit
   * tag after the first wrong answer and "tags-lost" for the lit tag after the first lost find. Unknown ids are dropped.
   */
  const PM_HAND_IDS = Object.freeze(["play", "play-miss", "balloons", "balloons-miss", "cards", "walk", "walk-miss", "tags", "tags-find", "tags-miss", "tags-lost", "pull", "pull-miss"]);
  function pmHandList(raw) {
    return PM_HAND_IDS.filter((id) => Array.isArray(raw) && raw.includes(id));
  }

  /**
   * Where a shown question's fact goes back into a round's list (task 5.4): two to four questions on from the shown one,
   * which is at `at - 1`, and not beside the same fact, since a round never asks one twice in a row (pmSpread). When
   * all three places touch it, the first place after them that does not, and the end if none.
   */
  function pmComeBackAt(list, at, fact, rng) {
    const free = (i) => (!list[i - 1] || list[i - 1].key !== fact.key) && (!list[i] || list[i].key !== fact.key);
    const near = [at + 1, at + 2, at + 3].filter((i) => i <= list.length && free(i));
    if (near.length) return near[Math.floor(rng() * near.length)];
    for (let i = at + 4; i < list.length; i++) if (free(i)) return i;
    return list.length;
  }

  /**
   * The line after a miss: "Not quite. 7 minus 3 is 4. 4 plus 3 is 7. Tap 4." The adding fact is said only where
   * the screen draws it (Play and the walk, after a take-away); Balloons passes `withAdding` false, since its sky
   * has no room for the second line. The words are the ones each screen said before task 2.2; only where they are
   * built moved.
   */
  function pmMissSaid(fact, withAdding) {
    const adding = withAdding ? pmAddingFact(fact) : null;
    return "Not quite. " + factSaid(fact) + " is " + fact.answer + ". " + (adding ? factSaid(adding) + " is " + adding.answer + ". " : "") + "Tap " + fact.answer + ".";
  }

  /**
   * choices for a plus or minus fact: the right answer and three wrong ones, shuffled. The wrong ones are one
   * off, two off, and `other`, what the other sign gives (3 for 5 + 2, and for 2 + 5; 10 for 7 − 3); when those
   * leave fewer than three, three off, and then outward. All whole, all different, none below 0, none above the
   * fact's own level (pmFactLevel: the fact is all Balloon pop's round passes), and 0 allowed, so a 0 on the
   * screen does not give itself away.
   * What the other sign gives is always one of the three when it fits inside the level and is not the answer: it
   * is the mix-up worth offering, so it is not left to the draw. The other two are drawn from one off and two
   * off. One case stays in the draw with them: a double, whose other sign gives 0 (4 − 4 for 4 + 4). Seated
   * every time, 0 would sit beside every double at levels 5 and 20, where 0 is never the answer and a child
   * could always rule it out. Of the 242 facts on offer it is seated for 134, drawn for the 10 doubles, and
   * does not fit for 98: 77 take-aways whose a + b is above the level, and the 21 adding facts with a 0 in
   * them, where the other sign gives the answer itself. Those 98 are one off and two off alone.
   * A take-away gets no bound of its own. "Nothing above its first number" was weighed and left out: it would
   * drop what the other sign gives from every take-away (7 + 3 is above 7), the one mix-up worth offering, and
   * taking away nothing (7 − 0) would always have its answer as the biggest number of the four, where now 8 and
   * 9 can sit beside it.
   */
  function pmChoices(fact, rng, n, other) {
    const answer = fact.answer;
    const top = pmFactLevel(fact) || PM_TOTAL_MAX;
    const ok = (v) => Number.isInteger(v) && v >= 0 && v <= top && v !== answer;
    const set = new Set([answer]);
    const near = [answer + 1, answer - 1, answer + 2, answer - 2];
    const order = other !== 0 && ok(other) ? [other].concat(shuffle(near, rng)) : shuffle(near.concat([other]), rng);
    for (const v of order) {
      if (set.size === n) break;
      if (ok(v)) set.add(v);
    }
    // The limit ends the loop for a fact the core never makes (an answer far outside the level, or no number).
    for (let d = 3; set.size < n && d <= top + Math.abs(answer); d++) {
      for (const v of shuffle([answer - d, answer + d], rng)) if (set.size < n && ok(v)) set.add(v);
    }
    return shuffle([...set], rng);
  }

  /** True for a fact the child knows: right three times running. The one test of "known" on the younger side. */
  function pmKnown(stat) {
    const level = factLevel(stat);
    return level === "known" || level === "fast";
  }

  /** How many of `keys` are new, learning, and known in `stats` (a fast one counts as known: this side has no fast). */
  function pmTally(keys, stats) {
    const counts = { new: 0, learning: 0, known: 0 };
    for (const key of keys) counts[pmKnown(stats[key]) ? "known" : factLevel(stats[key])]++;
    return counts;
  }

  /**
   * Progress on one set from the stats: { set, counts: { new, learning, known }, total, known, needed, score,
   * finished }. `score` is 0 to 1 and known counts 1 (known over total), so the bar is full when every fact is
   * known; `needed` is how many known facts finish the set, four of every five rounded up; `finished` is worked
   * out here each time, so one miss on a set just over the line un-finishes it. That does not move Play back:
   * the place on the path is stored and only grows (pmPlace). A number that
   * is no set has no progress: set null, every count 0, a score of 0, and not finished.
   */
  function pmSetProgress(number, stats) {
    const set = pmSet(number);
    const counts = pmTally(set ? set.facts : [], stats || {});
    const total = set ? set.facts.length : 0;
    const needed = Math.ceil(total * PM_FINISH[0] / PM_FINISH[1]);
    return { set: set ? set.number : null, counts, total, known: counts.known, needed, score: total ? counts.known / total : 0, finished: total > 0 && counts.known >= needed };
  }

  /** A level's facts as keys, each once, in the path's order (64 facts sit in more than one set). None for a level that is none. */
  function pmLevelKeys(level) {
    return [...new Set(pmLevelSets(level).flatMap((set) => set.facts))];
  }

  /** The record's per-fact stats, or none for anything that is not a record with stats. */
  function pmStats(progress) {
    return isPlainObject(progress) && isPlainObject(progress.stats) ? progress.stats : {};
  }

  /** True for a place the record may hold at `level`: a whole number from 1 to the number of sets on the level's path. 0 is never written. */
  function isPmPlace(level, n) {
    return PM_LEVELS.includes(level) && Number.isInteger(n) && n >= 1 && n <= PM_PATH[level].length;
  }

  /**
   * The `pmPlace` section made clean: { "5": n, "10": n, "20": n } with only the known levels, in their own
   * order, and only whole numbers in range (isPmPlace); or null when nothing is left, so the section is not
   * written. Anything else is dropped, not mended: text, a fraction, 0, a number past the level's last set, a
   * level that is none. At most three small numbers come out whatever goes in.
   */
  function normalizePmPlace(raw) {
    if (!isPlainObject(raw)) return null;
    const out = {};
    for (const level of PM_LEVELS) if (Object.prototype.hasOwnProperty.call(raw, level) && isPmPlace(level, raw[level])) out[level] = raw[level];
    return Object.keys(out).length ? out : null;
  }

  /** Two clean `pmPlace` sections (or null) as one: the larger number for each level, since a place never goes back. Null when neither holds one. */
  function mergePmPlace(a, b) {
    const out = {};
    for (const level of PM_LEVELS) {
      const n = Math.max((a && a[level]) || 0, (b && b[level]) || 0);
      if (n) out[level] = n;
    }
    return Object.keys(out).length ? out : null;
  }

  /**
   * The child's place on a level's path, from the progress record: how many sets of the path are passed, 0 to
   * the number of sets (where every set is passed and Play deals the mix). It is the stored place (the record's
   * `pmPlace`, 0 when none or not clean) moved on while the set at it is finished (pmSetProgress), so over that
   * set and any after it that are finished already. Never less than the stored place, whatever the stats say:
   * a miss does not move it back. Pure: it stores nothing (pmMarkPlace does). 0 for a level that is none.
   */
  function pmPlace(level, progress) {
    if (!PM_LEVELS.includes(level)) return 0;
    const path = PM_PATH[level], stats = pmStats(progress);
    const stored = isPlainObject(progress) ? normalizePmPlace(progress.pmPlace) : null;
    let place = (stored && stored[level]) || 0;
    while (place < path.length && pmSetProgress(path[place], stats).finished) place++;
    return place;
  }

  /**
   * The record with every level's place written where pmPlace puts it now. A screen calls it after each recorded
   * answer to a plus or minus fact, in any activity, and saves what comes back (see "when" at the top of this
   * section). The same record, untouched, when no place moves, so a record with no place and nothing finished
   * gains no `pmPlace`; else a new record, as markLearned returns one. A level at 0 is not written. Does not
   * mutate, and anything that is not a record comes back as it is.
   */
  function pmMarkPlace(progress) {
    if (!isPlainObject(progress)) return progress;
    const had = normalizePmPlace(progress.pmPlace);
    const now = {};
    for (const level of PM_LEVELS) {
      const place = pmPlace(level, progress);
      if (place) now[level] = place;
    }
    if (PM_LEVELS.every((level) => ((had && had[level]) || 0) === (now[level] || 0))) return progress;
    return Object.assign({}, progress, { pmPlace: now });
  }

  /**
   * Progress on one level (5, 10, or 20) from the progress record: { level, counts, total, known, score, sets,
   * setsDone }. Each different fact counts once, though it may sit in several of the level's sets, and known
   * counts 1. `sets` is how many sets the level has and `setsDone` how many the child has passed (pmPlace),
   * for the tile's "3 of 14 sets done"; it never goes down, though `known` can after a miss. A level that is
   * none has every count 0 and a score of 0.
   */
  function pmLevelProgress(level, progress) {
    const keys = pmLevelKeys(level);
    const counts = pmTally(keys, pmStats(progress));
    return {
      level, counts, total: keys.length, known: counts.known, score: keys.length ? counts.known / keys.length : 0,
      sets: pmLevelSets(level).length, setsDone: pmPlace(level, progress)
    };
  }

  /**
   * The younger home's level key in the app's own look (task 4.1 of plans/329-pm-look-and-games.md, Part F): its name is
   * its level alone, "Up to 10", one number, the numeral drawn on it, so "Tap 10" finds it; the sets done are its
   * description (pmLevelDone), heard after a pause. The website's key keeps its whole name.
   */
  function pmLevelName(level) {
    return "Up to " + level;
  }
  /** The sets done on a level, from pmLevelProgress's answer: "3 of 14 sets done". */
  function pmLevelDone(p) {
    return p.setsDone + " of " + p.sets + " sets done";
  }
  /**
   * The word on the younger home's Games key and on its page's sign, in the app's own look (question 13 B). The owner said
   * yes to it on 2026-12-08; docs/younger-words.md lists it.
   */
  const PM_GAMES_WORD = "Games";
  /**
   * What the status line says, once, when a level tap hides the younger home's Walk and Games, or brings them back (the
   * accessibility review, row 10): the keys go or come in their place, and nothing is drawn to say so.
   */
  function pmGamesSaid(shown) {
    return shown ? "Games are here." : "Play first, then games.";
  }

  /**
   * The set Play opens next at `level`: the number of the set at the child's place on the level's path
   * (pmPlace), or null when every set is passed (the round is then the level's mix) and for a level that is
   * none. Never a set behind the stored place: a miss can un-finish a passed set, and Play does not go back to
   * it. Its missed facts come back in later rounds (pmComebacks).
   */
  function pmNextSet(level, progress) {
    if (!PM_LEVELS.includes(level)) return null;
    const number = PM_PATH[level][pmPlace(level, progress)];
    return number === undefined ? null : number;
  }

  /**
   * True once a set's first round has been asked: every one of the first ten facts of its list has been seen
   * (see "opened" at the top of this section). False for a number that is no set.
   */
  function pmSetOpened(number, stats) {
    const set = pmSet(number);
    return !!set && set.list.slice(0, PM_ROUND).every((key) => factLevel((stats || {})[key]) !== "new");
  }

  /**
   * `n` facts from `pool` for one round, by the core's own weighting (pickNext: more often a fact still being
   * learned), always from the facts picked least so far, so none comes twice while another has not come once.
   * `counts` (key to times picked) carries what the round already holds and is added to. Not in asking order:
   * pmSpread orders them; `after` is the key they will follow, which the first pick avoids when it can, so that a
   * single pick is never the fact just asked.
   */
  function pmPick(pool, n, stats, rng, counts = new Map(), after = null) {
    const out = [];
    const had = (f) => counts.get(f.key) || 0;
    while (pool.length && out.length < n) {
      const least = Math.min(...pool.map(had));
      const f = pickNext(pool.filter((c) => had(c) === least), stats, rng, out.length ? null : after);
      counts.set(f.key, least + 1);
      out.push(f);
    }
    return out;
  }

  /** `list` in a random order with no fact twice running, nor right after `lastKey`, wherever the list allows. Does not mutate. */
  function pmSpread(list, rng, lastKey = null) {
    const left = list.slice(), out = [];
    let last = lastKey;
    while (left.length) {
      const copies = (f) => left.filter((c) => c.key === f.key).length;
      const can = left.some((f) => f.key !== last) ? left.filter((f) => f.key !== last) : left;
      // A fact that is more than half of what is left goes now, or two of it would meet at the end.
      const must = can.filter((f) => copies(f) * 2 > left.length);
      const from = must.length ? must : can;
      const f = from[Math.floor(rng() * from.length)];
      left.splice(left.indexOf(f), 1);
      out.push(f);
      last = f.key;
    }
    return out;
  }

  /**
   * True when the last answer given to a fact was wrong: a streak of 0, and more seen than right. A fact that has
   * only been met (a pair found in Cards: recordMet) has a streak of 0 too, but as many right as seen, and is not
   * one. Nothing but a wrong answer makes seen more than right, and the next right answer lifts the streak.
   */
  function pmLastWrong(stat) {
    return Boolean(stat) && stat.streak === 0 && (stat.seen || 0) > (stat.right || 0);
  }

  /**
   * The facts of `pool` a round owes the child: the last answer wrong (pmLastWrong). Up to `max`, the one asked
   * longest ago first, and in the pool's order among those asked at one moment. No rng.
   */
  function pmOwed(pool, stats, max = PM_OWED) {
    const at = (f) => stats[f.key].lastAt || 0;
    return pool.filter((f) => pmLastWrong(stats[f.key]))
      .sort((x, y) => at(x) - at(y)).slice(0, Math.max(0, max));
  }

  /**
   * Up to PM_COMEBACKS facts that come back in a round on `set`: from the sets before it on its level's path,
   * never a fact the round's own pool (`own`) holds. A miss first (seen and not known: last answer wrong, then
   * most misses, then asked longest ago), else the known fact asked longest ago. Facts never seen do not come
   * back. No rng: the same stats give the same comebacks.
   */
  function pmComebacks(set, own, stats) {
    const path = PM_PATH[set.level];
    const taken = new Set(own.map((f) => f.key));
    const missed = [], known = [];
    for (const number of path.slice(0, Math.max(0, path.indexOf(set.number)))) {
      for (const key of pmSet(number).facts) {
        if (taken.has(key)) continue;
        taken.add(key);
        const stat = stats[key];
        if (factLevel(stat) === "new") continue;
        (pmKnown(stat) ? known : missed).push({ key, stat, order: taken.size });
      }
    }
    const when = (x, y) => (x.stat.lastAt || 0) - (y.stat.lastAt || 0) || x.order - y.order;
    const misses = (x) => (x.stat.seen || 0) - (x.stat.right || 0);
    missed.sort((x, y) => pmLastWrong(y.stat) - pmLastWrong(x.stat) || misses(y) - misses(x) || when(x, y));
    known.sort(when);
    return missed.concat(known).slice(0, PM_COMEBACKS).map((c) => factFromKey(c.key));
  }

  /**
   * One round of Play: { level, set, first, mix, named, sets, questions }.
   *   level      the level played: `level`, or the named set's own
   *   set        the set the round is on (its number), or null for the level's mix
   *   first      true for a brand-new set's first round, its list in order
   *   mix        true when every set of the level is passed (the place is at the end of the path) and the
   *              round mixes the whole level
   *   named      true when the set was named (`named`: a link's set=, or a grown-up's choice), not the path's
   *   sets       the numbers of the sets whose facts are the round's own: one, an idea's two, or the level's all
   *   questions  ten facts in asking order (PM_ROUND), new objects, each with `comeback`: true for a fact that
   *              came back from an earlier set, false for the round's own
   * `progress` is the progress record: its stats, and its place on the path. With no `named` set (undefined or
   * null) the round is on pmNextSet(level, progress), or the mix when that is none. With one, it is on that set
   * by the same rules, whatever the path says or the level is, and never the mix; the next call without it is
   * back on the path, and a named round moves the place only by what its answers finish. The rules are at the
   * top of this section. A level that is none (with no set named) and a named number that is no set are
   * refused: null. Stores nothing and does not mutate.
   */
  function pmRound(level, progress, rng, named) {
    const stats = pmStats(progress);
    const isNamed = named !== undefined && named !== null;
    let set = null;
    if (isNamed) {
      set = pmSet(named);
      if (!set) return null;
    } else {
      if (!PM_LEVELS.includes(level)) return null;
      set = pmSet(pmNextSet(level, progress));
    }
    const round = (first, sets, questions) => ({ level: set ? set.level : level, set: set ? set.number : null, first, mix: !set, named: isNamed, sets, questions });
    const own = (list) => list.map((f) => copyFact(f, { comeback: false }));
    if (!set) {
      const pool = pmLevelKeys(level).map(factFromKey);
      const owed = pmOwed(pool, stats);
      const rest = pmPick(pool, PM_ROUND - owed.length, stats, rng, new Map(owed.map((f) => [f.key, 1])));
      return round(false, PM_PATH[level].slice(), own(pmSpread(owed.concat(rest), rng)));
    }
    const mine = pmSetFacts(set.number);
    if (!PM_NO_FIRST_ROUND.includes(set.number) && !pmSetOpened(set.number, stats)) {
      const list = pmSetFacts(set.number, true).slice(0, PM_ROUND);
      const counts = new Map(list.map((f) => [f.key, 1]));
      const last = list[list.length - 1].key;
      const rest = pmSpread(pmPick(mine, PM_ROUND - list.length, stats, rng, counts, last), rng, last);
      return round(true, [set.number], own(list.concat(rest)));
    }
    // An idea's second set is played with its first, both signs mixed.
    const mate = set.part === 2 ? PM_SETS.find((s) => s.idea === set.idea && s.part === 1) : null;
    const theirs = mate ? pmSetFacts(mate.number) : [];
    const pool = theirs.concat(mine);
    const back = pmComebacks(set, pool, stats);
    const n = PM_ROUND - back.length;
    // The own facts missed last time are seated first; the rest are drawn by weight.
    // They are counted, so none is drawn a second time before every other fact has had its turn.
    let picks = pmOwed(pool, stats, Math.min(PM_OWED, n));
    const counts = new Map(picks.map((f) => [f.key, 1]));
    if (mate) {
      const each = Math.min(PM_EACH_SIGN, Math.floor(n / 2));
      const short = (op) => Math.max(0, each - picks.filter((f) => f.op === op).length);
      const more = [pmPick(theirs, short(mate.op), stats, rng, counts), pmPick(mine, short(set.op), stats, rng, counts)];
      picks = picks.concat(more[0], more[1]);
    }
    picks = picks.concat(pmPick(pool, n - picks.length, stats, rng, counts));
    const questions = own(pmSpread(picks, rng));
    // The comebacks take places of their own among the ten, never the first: a round opens on its own set.
    const places = shuffle(rangeList(1, PM_ROUND - 1), rng).slice(0, back.length).sort((x, y) => x - y);
    places.forEach((at, i) => questions.splice(at, 0, copyFact(back[i], { comeback: true })));
    return round(false, mate ? [mate.number, set.number] : [set.number], questions);
  }

  /**
   * The facts Balloons and Cards draw from at `level`: both sets of every idea the child has met there, each
   * fact once, in the path's order, as new facts. An idea is met once its first set on the path is behind the
   * child's place (pmPlace), or is the set at her place and opened (pmSetOpened: Play has asked that set's
   * first round). Until one is met, the level's first idea alone. `progress` is the progress record. None
   * for a level that is none. Every such pool holds at least four different answers (each idea's two sets hold
   * five or more), so balloonRun deals a round of PM_ROUND from it and memoryFacts a board of pmCardPairs.
   */
  function pmPool(level, progress) {
    const sets = pmLevelSets(level);
    if (!sets.length) return [];
    const place = pmPlace(level, progress), stats = pmStats(progress);
    const first = (idea) => sets.find((s) => s.idea === idea);
    const met = new Set(sets.filter((s, i) => first(s.idea) === s && (i < place || (i === place && pmSetOpened(s.number, stats)))).map((s) => s.idea));
    if (!met.size) met.add(sets[0].idea);
    return [...new Set(sets.filter((s) => met.has(s.idea)).flatMap((s) => s.facts))].map(factFromKey);
  }

  /**
   * The facts Tag Shuffle draws from at `level` (task 7.1 of Issue #329): every fact of the sets behind Play's
   * place (pmPlace), plus the set at her place once Play has asked it (pmSetOpened), each fact once, in the
   * path's order, as new facts. Narrower than pmPool on purpose: pmPool takes both sets of every idea met, so a
   * child at her first idea would be dealt take-aways Play has not shown her, and Tag Shuffle's caps, swaps and find
   * follow a wrong answer as they follow a right one, so a guess there would earn the whole game. A take-away set
   * therefore joins only after Play has asked it with its adding mate. Until Play has opened a set, the level's
   * first set alone (an adding set at every level, with five or more different answers), so wherever the game is
   * offered (pmOffered) the pool is never empty and holds at least four different answers. None for a level that
   * is none. `progress` is the progress record.
   */
  function pmReachedPool(level, progress) {
    const sets = pmLevelSets(level);
    if (!sets.length) return [];
    const place = pmPlace(level, progress), stats = pmStats(progress);
    let reached = sets.filter((s, i) => i < place || (i === place && pmSetOpened(s.number, stats)));
    if (!reached.length) reached = [sets[0]];
    return [...new Set(reached.flatMap((s) => s.facts))].map(factFromKey);
  }

  /** Pairs on a board of Cards: 4 at level 5, 6 above (memoryFacts deals fewer when the pool has fewer different answers). */
  function pmCardPairs(level) {
    return level === PM_LEVELS[0] ? 4 : MEMORY_PAIRS;
  }

  /**
   * A younger round's summary, from its result rows (resultEntry): { asked, correct, avgMs, missed, slowest }.
   * `avgMs` is null and `slowest` is empty whatever times the rows hold, and `missed`, the facts to look at
   * again, is each missed fact once as the fact alone, with no time and no answer given. No accuracy either:
   * this side shows none, and no stars. The core's half of "no average time in a younger session" (the plan's
   * decision 8); summarize, for times tables and division, is as it was.
   */
  function pmSummary(results) {
    const missed = [];
    for (const r of results) if (!r.correct && !missed.some((m) => m.key === r.key)) missed.push(copyFact(r));
    return { asked: results.length, correct: results.filter((r) => r.correct).length, avgMs: null, missed, slowest: [] };
  }

  /**
   * True when a fact with record `stat` is asked with dots to count: while its streak is under PM_DOTS_UNTIL
   * (two), so for a fact never seen, after any miss (a streak of 0), and after one right answer. The answer
   * that takes a streak from 2 to 3 and makes the fact known therefore always comes without dots.
   */
  function pmShowDots(stat) {
    return !(stat && stat.streak >= PM_DOTS_UNTIL);
  }

  /**
   * The dots for a fact, as data for a screen to draw: { level, frames, filled, ringed, crossed, said }, or null
   * for anything that is not a plus or minus fact.
   *   frames   one five frame when the level is 5, one ten frame at 10, and two ten frames when the dots pass
   *            10 (as they do for every fact of level 20). Each is { size: 5 or 10, dots }, and `dots` is the
   *            frame's places in reading order: "filled", "ringed", "crossed", or "empty". The dots run on
   *            from the first frame into the second.
   *   4 + 3    four filled dots, then three ringed dots: filled 4, ringed 3, crossed 0
   *   7 − 3    seven dots, the last three crossed out: filled 4 (the ones left), crossed 3, ringed 0
   *   said     what a screen reader hears: "4 dots and 3 more dots." and "7 dots. 3 are crossed out."
   * The level is the fact's own (pmFactLevel), or `level` when it is a higher one, so a screen can pass the
   * round's level and keep one size of frame through a round that holds a smaller fact (1 + 1 in Add 1).
   */
  function pmDots(factOrKey, level) {
    const f = pmFact(factOrKey);
    if (!f) return null;
    const own = pmFactLevel(f);
    const at = PM_LEVELS.includes(level) && level > own ? level : own;
    const add = f.op === "add";
    const filled = add ? f.a : f.answer, second = f.b, total = filled + second;
    const size = at === 5 && total <= 5 ? 5 : 10;
    const marks = Array.from({ length: total > size ? 2 * size : size }, (_, i) => (i < filled ? "filled" : i < total ? (add ? "ringed" : "crossed") : "empty"));
    const frames = [];
    for (let i = 0; i < marks.length; i += size) frames.push({ size, dots: marks.slice(i, i + size) });
    const dots = (n) => n + (n === 1 ? " dot" : " dots");
    const said = add ? dots(f.a) + " and " + f.b + " more " + (f.b === 1 ? "dot" : "dots") + "." : dots(f.a) + ". " + f.b + (f.b === 1 ? " is" : " are") + " crossed out.";
    return { level: at, frames, filled, ringed: add ? second : 0, crossed: add ? 0 : second, said };
  }

  // ---------- Settings ----------
  //
  // Choices that shape every session, kept apart from progress so clearing
  // one never clears the other. Stored as one object; normalizeSettings
  // repairs anything missing or odd, so an old or hand-edited value cannot
  // break a screen.
  //
  //   flip: also ask b × a for each a × b in the chosen tables, the way the
  //         facts turn up in real problems. Off by default so a child who is
  //         just starting the 4s sees "4 × something" every time.
  //   from, to: multiply each table by every number from `from` to `to`.
  //         1 to 10 by default, to match most classes; 1 to 12 is the other
  //         common choice, and any range from 0 to 99 is allowed, like the
  //         worksheet site.
  //   entry: "type" the answer on the keypad, or "choose" it from four, for
  //         younger children and for a different look at the same facts.
  //   speed: how long the speed test runs: "1m", "2m", or "40q" (forty
  //         questions, however long they take).
  //   cap:   in the speed test, ten seconds a question; a slower answer
  //         counts as a miss. Off by default.
  //   balloon: Balloon pop's pace: "calm" (the default: the balloons rise
  //         and wait, no clock), "steady", or "quick" (they float away when
  //         time is up). Picked on the game's setup screen and never put in
  //         a link, so a link cannot turn on the pressure before the child
  //         has seen the choice (decided 2026-10-23).
  //   op:   "div" when the home screen's toggle is on Division. Kept only
  //         then: a missing op means times tables, as for facts and
  //         sessions, so stored times settings stay exactly as they were.
  //         The core never reads it to deal questions; the page passes the
  //         operation to each call (see the top of the file).

  const RANGE_MIN = 0;
  const RANGE_MAX = 99;
  const RANGE_PRESETS = Object.freeze([
    Object.freeze({ from: 1, to: 10 }),
    Object.freeze({ from: 1, to: 12 })
  ]);
  const ENTRY_STYLES = Object.freeze(["type", "choose"]);
  const SPEED_LENGTHS = Object.freeze([
    Object.freeze({ id: "1m", label: "1 minute", seconds: 60 }),
    Object.freeze({ id: "2m", label: "2 minutes", seconds: 120 }),
    Object.freeze({ id: "40q", label: "40 questions", questions: 40 })
  ]);
  const CAP_MS = 10000;
  const BALLOON_PACES = Object.freeze([
    Object.freeze({ id: "calm", label: "Calm" }),
    Object.freeze({ id: "steady", label: "Steady" }),
    Object.freeze({ id: "quick", label: "Quick" })
  ]);
  // calm is "Less motion" (the dog game and Balloon pop); balloon is Balloon pop's pace and balloonStopwatch its
  // stopwatch switch (Issue #77): all three kept in this browser only, never put in a link. So are the trail
  // puzzle's (Issue #106): trailSize ("short" or "long"), trailStopwatch, and trailErrand, whose turn it is. And
  // Secret Squares' squaresLevel (Issue #107): the level last played, so the home tile opens on it. A puzzle link
  // carries its own level (l=) for a teacher to share; the stored one is only this browser's choice.
  //
  // The younger side has two settings of its own (plans/younger-plus-and-minus.md, step 4), and neither is in
  // DEFAULT_SETTINGS, because each is stored only when it is not the default:
  //   side     "pm" while the younger side was the one used last. No longer written or read (2026-11-16,
  //            plans/159-leo-home.md, decision 5): every launch starts on Leo home, and app.js takes the value
  //            out of a device's settings at load (settingsWithoutOldPlace). normalizeSettings still accepts
  //            it, so old stored settings and the golden tests read as they always did.
  //   pmLevel  the level picked on the younger home: 10 or 20, and missing for 5, where a new device starts.
  // Neither is ever read from a link's query (settingsFromParams) or written into one (settingsToParams): a
  // younger link says its side by its address and its level as level= (pmLinkTo, pmFromLink).
  const DEFAULT_SETTINGS = Object.freeze({ flip: false, from: 1, to: 10, entry: "type", speed: "1m", cap: false, calm: false, balloon: "calm", balloonStopwatch: false, trailSize: "short", trailStopwatch: false, trailErrand: 0, squaresLevel: "warm" });

  // ---------- Home: the groups of games ----------
  //
  // The home screen's eleven games in five groups (Issue #128, plans/128-home-groups.md), picked by the owner from a
  // design canvas on 2026-11-11. Tug of war joined beside Lightning round at the same weight (Issue #239,
  // plans/239-tug-of-war.md, D1), and the owner then put the two in one folding group, Multiplayer (Issue #243,
  // 2026-11-29), Lightning round first as the older of the two. A group with two or more games is a header that opens and closes; a group with one
  // game is a plain tile at the same weight, so it never costs two taps. The order here is the order on the screen,
  // and the order inside a group is fixed, so a teacher's "Game time, the second one" stays true: Game time puts the
  // two games with no clock before the timed one, and Logic puzzles opens with the one that reads most like school.
  //
  // Walk with Leo is second, right under Start here (Issue #257, the owner's pick on 2026-11-30 from a design review
  // of this screen before the 2.0 release). The walk is the app's one adventure, the journey Leo home sells, and as
  // the fourth group it sat at the bottom edge of an upright iPad's first screen, lower again whenever a group above
  // it was open. Second, it and Leo's map sit whole on that first screen, at one height whatever is open. The cost,
  // which the owner accepted: Logic puzzles' header now ends just below that first screen (tools/tables-art-check.js,
  // FOLD_ALLOWED). Start here stays first, so Practice is still the first game and two taps from a house.
  //
  // Only ids live here. The games' names stay where they are made (Word problems' in the bank, Leo's Dash's and
  // Secret Squares' in app.js, two of them carrying the dog's own name), so no name has a second copy. The two
  // dog-named groups' names are written with the dog's name at run time (`dog` marks where); the others are plain.
  const HOME_GROUPS = Object.freeze([
    Object.freeze({ id: "start", name: "Start here", games: Object.freeze(["learn", "practice"]) }),
    Object.freeze({ id: "walk", name: "Walk with {dog}", dog: true, games: Object.freeze(["walk"]) }),
    Object.freeze({ id: "games", name: "Game time", games: Object.freeze(["balloon", "memory", "speed"]) }),
    Object.freeze({ id: "puzzles", name: "Logic puzzles", games: Object.freeze(["words", "trail", "squares"]) }),
    Object.freeze({ id: "multi", name: "Multiplayer", games: Object.freeze(["duo", "tug"]) })
  ]);
  // The one line on the link to the dog's map, which sits joined to the walk's tile on the table picker
  // (plans/161-tables-screen-art.md, decision 3). It is the link's description; the link's name is "<Dog>'s map".
  const HOME_MAP_LINE = "See every place your dog can walk.";
  /** A group's name with the dog's name in it where the group carries it ("Walk with Max"). */
  function homeGroupName(group, dogName) { return group.dog ? group.name.split("{dog}").join(dogName) : group.name; }   // split and join: a "$" in a name is never a replacement pattern
  /** The groups that fold: two or more games. A one-game group is its tile, and has no open or closed state. */
  function homeFolding() { return HOME_GROUPS.filter((g) => g.games.length > 1); }
  // Which groups are open on a first visit: Start here only, so the yellow Practice tile is on the screen and a
  // question is still two taps away. Frozen, and never handed out: normalizeSettings returns a fresh array.
  const HOME_OPEN_DEFAULT = Object.freeze(["start"]);
  /**
   * The open groups, from whatever was stored: only ids of folding groups, in the groups' order, each once; anything
   * that is not an array (or an older copy with no such key) is the default. A fresh array every time, so a screen
   * that edits it never edits the frozen default or the stored object.
   */
  function homeOpenList(raw) {
    const list = Array.isArray(raw) ? raw : HOME_OPEN_DEFAULT;
    return homeFolding().map((g) => g.id).filter((id) => list.includes(id));
  }
  /** Whether a normalized open list is the first-visit default, so it need not be stored. */
  function homeOpenIsDefault(list) { return list.length === HOME_OPEN_DEFAULT.length && list.every((id, i) => id === HOME_OPEN_DEFAULT[i]); }

  /** A whole number within the range limits, or null. An empty box is not a zero. */
  function rangeNumber(v) {
    if (v === null || v === undefined || (typeof v === "string" && v.trim() === "")) return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= RANGE_MIN && n <= RANGE_MAX ? n : null;
  }

  /** { from, to } when both ends are whole numbers in bounds and in order, else null. */
  function parseRange(from, to) {
    const a = rangeNumber(from);
    const b = rangeNumber(to);
    return a !== null && b !== null && a <= b ? { from: a, to: b } : null;
  }

  /**
   * Settings with defaults filled in, unknown keys dropped, bad values
   * replaced. A range with either end missing, out of bounds, or upside down
   * falls back to the default range as a whole, so the two ends always agree.
   */
  function normalizeSettings(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    const d = DEFAULT_SETTINGS;
    const range = parseRange(r.from, r.to) || { from: d.from, to: d.to };
    return Object.assign({
      flip: typeof r.flip === "boolean" ? r.flip : d.flip,
      from: range.from,
      to: range.to,
      entry: ENTRY_STYLES.includes(r.entry) ? r.entry : d.entry,
      speed: SPEED_LENGTHS.some((l) => l.id === r.speed) ? r.speed : d.speed,
      cap: typeof r.cap === "boolean" ? r.cap : d.cap,
      calm: r.calm === true,
      balloon: BALLOON_PACES.some((p) => p.id === r.balloon) ? r.balloon : d.balloon,
      // The stopwatch replaced a one- or two-minute round clock (#75, Issue #77): a child who turned that timer on
      // has the stopwatch on. The old balloonClock key is then dropped, like every key this version does not know.
      balloonStopwatch: typeof r.balloonStopwatch === "boolean" ? r.balloonStopwatch : r.balloonClock === "1m" || r.balloonClock === "2m",
      // TRAIL_SIZES and TRAIL_ERRANDS are defined further down; nothing calls this before the file has loaded, so
      // reading them here is safe, and a size or errand added to those lists is accepted with no second list to edit.
      trailSize: TRAIL_SIZES.some((z) => z.id === r.trailSize) ? r.trailSize : d.trailSize,
      trailStopwatch: r.trailStopwatch === true,
      trailErrand: Number.isInteger(r.trailErrand) && r.trailErrand >= 0 && r.trailErrand < TRAIL_ERRANDS.length ? r.trailErrand : d.trailErrand,
      // SQUARES_LEVELS is defined further down too, for the same reason; a level this version does not know (from a
      // newer copy of the app, say) falls back to Warm-up rather than to nothing.
      squaresLevel: SQUARES_LEVELS.some((l) => l.id === r.squaresLevel) ? r.squaresLevel : d.squaresLevel
    }, r.op === "div" ? { op: "div" } : {},
    // The younger side's two (step 4), each written only when it is not the default, as `op` is: so the
    // settings of someone who never opens that side are what they were, byte for byte.
    r.side === PM_SIDE ? { side: PM_SIDE } : {},
    PM_LEVELS.includes(r.pmLevel) && r.pmLevel !== PM_LEVEL_DEFAULT ? { pmLevel: r.pmLevel } : {},
    // Which moments have shown the drawn hand (task 5.4): written only once one has, and only the app's look shows it.
    pmHandList(r.pmHand).length ? { pmHand: pmHandList(r.pmHand) } : {},
    // The home screen's open groups (Issue #128), the same way: written only when a group was opened or closed, so a
    // device where none was touched stores what it stored before. Never read from or written into a link.
    homeOpenIsDefault(homeOpenList(r.homeOpen)) ? {} : { homeOpen: homeOpenList(r.homeOpen) },
    // Tag Shuffle's four (Issue #320, task 2.2), the same way: each written only when it is not the default, so the
    // settings of a child who never opens the game are what they were. Never read from or written into a link, as
    // Balloon pop's pace is not, so a link never starts a timed turn. tagNextSwap is kept only once the child sets
    // it; until then the swap pace follows Less motion (tagPlan). TAG_PICTURES and TAG_TURNS are further down.
    r.tagLevel === "hard" ? { tagLevel: "hard" } : {},
    TAG_PICTURES.includes(r.tagPicture) ? { tagPicture: r.tagPicture } : {},
    TAG_TURNS.some((t) => t.id === r.tagTurn && t.ms) ? { tagTurn: r.tagTurn } : {},
    typeof r.tagNextSwap === "boolean" ? { tagNextSwap: r.tagNextSwap } : {},
    // The diplomas' extra time (Issue #164, piece 5), the same way: written only when a grown-up chose more than the
    // standard time, so settings saved before it are what they were. Never read from or written into a link, as
    // Balloon pop's pace is not: it is set on the diplomas' screen, where a grown-up can see what it does.
    DIPLOMA_TIMES.some((t) => t.factor === r.diplomaTime && t.factor !== 1) ? { diplomaTime: r.diplomaTime } : {},
    // "Answers go in by themselves" (Issue #206), the same way: written only when a grown-up turned it on, and only
    // as a real true, so settings saved before it are what they were. Never read from or written into a link: it can
    // suggest that a child uses a switch or a screen reader, so it stays on the device where a grown-up set it.
    r.autoSend === true ? { autoSend: true } : {});
  }

  /**
   * Whether Mixed order is on for an operation: the stored switch for times
   * tables, never for division (turned around, every question for one table
   * would share the table as its answer). The one rule every reader of the
   * switch goes through: the pool, links, the speed test's bests, and the
   * diploma record.
   */
  function flipFor(settings, op) {
    return op !== "div" && normalizeSettings(settings).flip;
  }

  /**
   * Settings carried in a link's query string, so a link can say how to
   * practice: f=1 turns flipped facts on, f=0 off; from= and to= set the
   * multiplier range (a link with only one end keeps the default for the
   * other); e=choose or e=type sets the entry style; len=1m, 2m, or 40q
   * sets the speed test length and cap=1 or cap=0 the ten-second cap. Keys
   * that are not in the link are left out, so stored settings win for them.
   * Balloon pop's pace and stopwatch are never read from a link: only its
   * setup screen sets them, so a shared link cannot start balloons that
   * float away or a timed round (Issue #77).
   * op=div asks for division and op=mul for times tables. A link that names
   * tables (t=) and says nothing about the operation reads op "mul": every
   * link sent before division meant times tables, and a teacher's link is
   * the assignment, so it must not turn into division because the child's
   * toggle moved (decided 2026-10-25). normalizeSettings then drops "mul",
   * so nothing new is stored. A link with no tables and no op= names no
   * operation here; since 2026-11-16 (plans/159-leo-home.md, decision 4)
   * nothing is stored to fill it in, so app.js reads such a link as times
   * tables.
   * `params` is a URLSearchParams or a plain object.
   */
  function settingsFromParams(params) {
    // null for a missing key, whichever shape `params` has.
    const get = (k) => {
      const v = params && typeof params.get === "function" ? params.get(k) : params ? params[k] : null;
      return v === undefined ? null : v;
    };
    const out = {};
    const f = get("f");
    if (f === "1") out.flip = true;
    else if (f === "0") out.flip = false;
    const e = get("e");
    if (ENTRY_STYLES.includes(e)) out.entry = e;
    const len = get("len");
    if (SPEED_LENGTHS.some((l) => l.id === len)) out.speed = len;
    const cap = get("cap");
    if (cap === "1") out.cap = true;
    else if (cap === "0") out.cap = false;
    const from = get("from");
    const to = get("to");
    if (from !== null || to !== null) {
      const range = normalizeSettings({ from: from === null ? DEFAULT_SETTINGS.from : from, to: to === null ? DEFAULT_SETTINGS.to : to });
      out.from = range.from;
      out.to = range.to;
    }
    const op = get("op");
    if (OPS.includes(op)) out.op = op;
    else if (get("t") !== null) out.op = "mul";
    return out;
  }

  /**
   * The query string pieces for a link, the reverse of settingsFromParams.
   * Defaults are left out to keep links short; Less motion and the balloon
   * pace never go in. `op` is the link's operation: for division, op=div
   * goes in and f= stays out (flipFor); with none, the link is a times link
   * exactly as before.
   * `stored` (optional) is the settings the link will be read against: a
   * key missing from a link is filled from them (route), so a value equal
   * to the default also goes in when the stored one differs (f=0, from=1,
   * to=10, e=type, len=1m, cap=0). Without it, a screen played from a
   * teacher's len=1m&to=10 link drew Start and Again links that fell back
   * to the child's own 2 minutes and 1 to 12 (Issue #56, B3). Comparing
   * with the default as well keeps the sender's choices in a link copied
   * from the address bar. Without `stored` the output is as before.
   */
  function settingsToParams(settings, op = "mul", stored) {
    const s = normalizeSettings(settings);
    const base = stored ? normalizeSettings(stored) : null;
    const differs = (k) => s[k] !== DEFAULT_SETTINGS[k] || (base !== null && s[k] !== base[k]);
    const parts = [];
    if (flipFor(s, op)) parts.push("f=1");
    else if (base && flipFor(base, op)) parts.push("f=0");
    // A link with either end of the range fills the other from the default, not the stored range (settingsFromParams),
    // so an end equal to the default may be left out even when the stored range differs: it is read back the same.
    if (differs("from")) parts.push("from=" + s.from);
    if (differs("to")) parts.push("to=" + s.to);
    if (differs("entry")) parts.push("e=" + s.entry);
    if (differs("speed")) parts.push("len=" + s.speed);
    if (s.cap) parts.push("cap=1");
    else if (base && base.cap) parts.push("cap=0");
    if (op === "div") parts.push("op=div");
    return parts.join("&");
  }

  /** The facts a session draws from: the chosen tables times `from` to `to`, flipped when asked; or, for `op` "div", divided by the tables with answers `from` to `to` (each row's `pool`). An operation the core does not know deals nothing. */
  function questionPool(tables, settings, op = "mul") {
    const row = screenRow(op);
    if (!row) return [];
    const s = normalizeSettings(settings);
    return row.pool(tables, s.from, s.to, s.flip);
  }

  /**
   * The operation a screen plays, worked out once by the router. On a
   * diploma run or a certificate it is the diploma's own (little-div is
   * division whatever the link or the toggle says, so an old shared
   * d=little link stays times tables, header and all). Everywhere else it
   * is the link's op=, else the t= rule, else the stored toggle, all through
   * settingsFromParams, so the rules live in one place. `params` is a
   * URLSearchParams or a plain object; `storedOp` was the stored switch's
   * op. Since 2026-11-16 (plans/159-leo-home.md, decision 4) nothing is
   * stored and app.js passes "mul"; the argument stays for old links' rules
   * and the golden tests.
   */
  function screenOp(path, params, storedOp) {
    if (path === "/diploma/go" || path === "/certificate") {
      const d = params && typeof params.get === "function" ? params.get("d") : params ? params.d : null;
      const spec = diplomaSpecFor(d);
      if (spec) return spec.op || "mul";
    }
    return (settingsFromParams(params).op || storedOp) === "div" ? "div" : "mul";
  }

  /**
   * One link, so every link the page draws carries the operation by one
   * tested rule: "#" + path + "?t=4,7" + the settings, then op where it is
   * needed. `screenOp` is the screen the link is drawn on, `storedOp` the
   * toggle, `op` the link's own operation (the screen's unless said),
   * `stored` the stored settings the link will be read against (see
   * settingsToParams), and `view` the chart's c= (which only the chart
   * reads). The speed test's
   * length and cap mean nothing elsewhere, so they ride only on speed links,
   * and on the links between the app's pages for Times tables and Division
   * (Issue #284), where the Speed test may be the next thing pressed. The
   * website draws no link to its picker that carries settings.
   * Rules for the operation: a division link says op=div (settingsToParams).
   * A times link with tables says nothing, since t= with no op is times. A
   * times link with no tables says op=mul only while the toggle is on
   * Division, so a child stays in what they are playing until they change
   * it on home. (Since 2026-11-16, plans/159-leo-home.md decision 4, no
   * switch is stored: app.js passes storedOp "mul", so op=mul is never
   * written. The rule stays for the golden tests.) A diploma link (d=) never carries op: its id names the
   * operation. Tables are left out when `tables` is empty or null.
   */
  function linkTo(path, { tables, settings, stored, screenOp: here, storedOp, op, view, diploma, street, place } = {}) {
    const linkOp = op || here || "mul";
    const q = [];
    if (diploma) q.push("d=" + diploma);
    if (tables && tables.length) q.push("t=" + tables.join(","));
    if (street) q.push("s=" + street);
    if (place) q.push("p=" + place);   // a later place's map (Issue #123): #/dog/place?p=shell-beach
    // A diploma link's settings follow the diploma's own operation (no f= for a division diploma), and its id says which
    // it is, so op= is left out. Diplomas are always typed, so the entry style is left out too, as diplomaHref has always done.
    const diplomaOp = diploma ? (diplomaSpecFor(diploma) || {}).op || "mul" : null;
    // `stored` only counts with settings: a link that carries none (home, Review) leaves every setting to the stored ones.
    const extra = settingsToParams(settings || {}, diploma ? diplomaOp : linkOp, settings ? stored : undefined).split("&")
      .filter((p) => p && (/^\/(speed|tables)(\/|$)/.test(path) || !/^(len|cap)=/.test(p)) && !(diploma && /^(op|e)=/.test(p)));
    q.push(...extra);
    if (linkOp === "mul" && !diploma && !(tables && tables.length) && storedOp === "div") q.push("op=mul");
    if (view && path === "/chart") q.push("c=" + view);
    return "#" + path + (q.length ? "?" + q.join("&") : "");
  }

  /**
   * No screen calls this since 2026-11-16 (plans/159-leo-home.md, decision
   * 4): the home toggle that used it is gone. Kept for the golden tests.
   * A query string with its operation changed and nothing else, for the
   * home toggle's address rewrite: to division it sets op=div; to times it
   * drops op, since t= with no op is times and a bare home follows the
   * toggle just saved. Every other parameter stays, so a teacher's range
   * survives a reload.
   */
  function withOp(query, op) {
    // Joined by hand, not through URLSearchParams, whose toString would write "t=2%2C5%2C10" where every other link says "t=2,5,10".
    const parts = String(query || "").replace(/^\?/, "").split("&").filter((p) => p && !/^op=/.test(p));
    if (op === "div") parts.push("op=div");
    return parts.join("&");
  }

  // ---------- The younger side: its addresses ----------
  //
  // (plans/younger-plus-and-minus.md, decision 14 and step 4.) The younger side has its own addresses, under
  // #/pm, each a whole path the router names outright:
  //
  //   #/pm            the younger home
  //   #/pm/play       Play on the next set; ?set=8 names a set, for that round only
  //   #/pm/balloons   Balloons
  //   #/pm/cards      Cards
  //   #/pm/tags       Tag Shuffle for little kids, in the app's look alone (Issue #329, task 7.2)
  //   #/pm/pull       Pull together, in the app's look alone (Issue #329, task 10.2)
  //   #/pm/grownups   Grown-ups
  //   #/pm/dog        Leo's map on this side (Issue #136)
  //   #/pm/dog/go     a walk; ?s=oak-street names the street
  //   #/pm/dog/place  a place's map; ?p=shell-beach names the place
  //
  // A link may also say level=10. No younger link ever carries t=, f=, e=, len=, cap=, from=, to=, or op=, the
  // names the router reads before it picks a screen, so settingsFromParams reads nothing from one. That is what
  // keeps an old copy of the page, or a deployment with the side off, safe: it does not know the path, so it
  // opens today's home, and it finds no table and no operation in the link to play under a plus sign.
  // "#/" is Leo home since 2026-11-16 (plans/159-leo-home.md); before that it was the table picker, and a home
  // address that names tables or a setting still opens the picker (homeRoute). Nothing here changes how any of
  // today's links is made or read.

  const PM_SIDE = "pm";            // the younger side, as the `side` setting, a session's `side`, and screenSide say it
  const PM_LEVEL_DEFAULT = 5;      // where a new device starts (PM_LEVELS[0])
  const PM_HOME = "/pm";
  const PM_PLAY = "/pm/play";
  const PM_DOG = "/pm/dog";
  const PM_DOG_GO = "/pm/dog/go";
  const PM_DOG_PLACE = "/pm/dog/place";
  // "/pm/games" is the Games key's page, in the app's own look alone (Issue #329, task 4.1); on the website it shows the
  // younger home, which has the games on it.
  // "/pm/tags" is Tag Shuffle for little kids, in the app's own look alone (task 7.2): the website and a 2.0 build send it to the younger home.
  // "/pm/pull" is Pull together, the same way (task 10.2).
  const PM_PATHS = Object.freeze([PM_HOME, PM_PLAY, "/pm/balloons", "/pm/cards", "/pm/grownups", "/pm/games", "/pm/tags", "/pm/pull", PM_DOG, PM_DOG_GO, PM_DOG_PLACE]);

  /** A street a younger walk link may name: one of the 18 a place walks, each of which has a short recipe. Else null. */
  function pmLinkStreet(id) {
    return typeof id === "string" && placeOf(id) && pmWalkRecipe(id) ? id : null;
  }
  /** A place a younger place-map link may name: any place but the neighborhood, whose map is the younger map itself. Else null. */
  function pmLinkPlace(id) {
    const place = typeof id === "string" ? dogPlace(id) : null;
    return place && !place.park ? id : null;
  }

  /**
   * The side a screen is on, worked out once by the router beside the operation: "pm" for a younger address
   * while the younger side is switched on (`on` is exactly true: config.js's plusMinus), else null, which is
   * today's side. With the switch off no address is a younger one, so the router shows today's home for it.
   */
  function screenSide(path, on) {
    return on === true && PM_PATHS.includes(path) ? PM_SIDE : null;
  }

  /**
   * A younger link: "#/pm", "#/pm/play?set=8", "#/pm/balloons?level=10", "#/pm/dog/go?s=oak-street",
   * "#/pm/dog/place?p=shell-beach&level=10". `set` names a set for Play (a whole number from 1 to 30), `street` the
   * street a walk walks (s=, on #/pm/dog/go only), `place` the place whose map is shown (p=, on #/pm/dog/place
   * only), and `level` a level (5, 10, or 20); each may be left out. A set says its own level, so with a set no
   * level= is written. Throws for a path that is not a younger address, a set, a street, or a place on a path that
   * does not take it or that is not one, a level that is not one, and a level that is not the set's own: a link
   * that goes out is for ever, and a wrong one must not be made quietly.
   */
  function pmLinkTo(path = PM_HOME, { set, level, street, place } = {}) {
    if (!PM_PATHS.includes(path)) throw new Error("pmLinkTo: " + shownValue(path) + " is not a younger address");
    const none = (v) => v === undefined || v === null;
    const q = [];
    if (!none(set)) {
      if (path !== PM_PLAY) throw new Error("pmLinkTo: only " + PM_PLAY + " takes a set, not " + path);
      if (!pmSet(set)) throw new Error("pmLinkTo: " + shownValue(set) + " is not a set");
      q.push("set=" + set);
    }
    if (!none(street)) {
      if (path !== PM_DOG_GO) throw new Error("pmLinkTo: only " + PM_DOG_GO + " takes a street, not " + path);
      if (!pmLinkStreet(street)) throw new Error("pmLinkTo: " + shownValue(street) + " is not a street");
      q.push("s=" + street);
    }
    if (!none(place)) {
      if (path !== PM_DOG_PLACE) throw new Error("pmLinkTo: only " + PM_DOG_PLACE + " takes a place, not " + path);
      if (!pmLinkPlace(place)) throw new Error("pmLinkTo: " + shownValue(place) + " is not a place");
      q.push("p=" + place);
    }
    if (!none(level)) {
      if (!PM_LEVELS.includes(level)) throw new Error("pmLinkTo: " + shownValue(level) + " is not a level");
      if (none(set)) q.push("level=" + level);
      else if (pmSet(set).level !== level) throw new Error("pmLinkTo: set " + set + " is of level " + pmSet(set).level + ", not " + level);
    }
    return "#" + path + (q.length ? "?" + q.join("&") : "");
  }

  /**
   * What a younger address asks for: { path, set, level, street, place }, or null for a path that is not a
   * younger address. `street` is the street id a walk link names (s=, on #/pm/dog/go only) and `place` the place
   * id a place-map link names (p=, on #/pm/dog/place only), each exactly as pmLinkTo writes it, else null.
   * `set` is the set number a Play link names, or null: for no set=, for one on any other path, and for text
   * that is not one set's number written plainly, as pmLinkTo writes it ("8"). So "0", "31", "08", " 8", "8,",
   * "8,9", "8-8", and "junk" name no set: a damaged link plays the next set on the path and never a set it
   * did not plainly name. `level` is 5, 10, or 20, or null for none and for any other text ("15", "010",
   * "10.0"); with a set it is the set's own level, whatever level= says. A name said twice is read at its
   * first value, as every parameter of today's links is. Nothing else in the query is read. `params` is a
   * URLSearchParams or a plain object of texts or numbers, as for settingsFromParams. Never throws: a query
   * that cannot be read names nothing.
   */
  function pmFromLink(path, params) {
    if (!PM_PATHS.includes(path)) return null;
    // One name's value as text, or null: for a name that is missing, or one that holds anything but a text
    // or a number (a list in a plain object, say).
    const one = (k) => {
      try {
        let v = null;
        if (params && typeof params.get === "function") v = params.get(k);
        else if (params && Object.prototype.hasOwnProperty.call(params, k)) v = params[k];
        return typeof v === "string" ? v : typeof v === "number" ? String(v) : null;
      } catch (e) {
        return null;
      }
    };
    const setText = path === PM_PLAY ? one("set") : null;
    const set = setText !== null && /^[1-9]\d?$/.test(setText) && pmSet(Number(setText)) ? Number(setText) : null;
    const said = one("level");
    const level = set !== null ? pmSet(set).level : PM_LEVELS.find((l) => String(l) === said) || null;
    const street = path === PM_DOG_GO ? pmLinkStreet(one("s")) : null;
    const place = path === PM_DOG_PLACE ? pmLinkPlace(one("p")) : null;
    return { path, set, level, street, place };
  }

  /**
   * The level a younger screen plays at: the link's own (pmFromLink's `level`) when it has one, for that
   * screen only, else the stored pmLevel, else 5. The one rule, as settings in a link win over stored ones.
   */
  function pmLevelFor(settings, linkLevel) {
    if (PM_LEVELS.includes(linkLevel)) return linkLevel;
    const stored = settings && typeof settings === "object" ? settings.pmLevel : undefined;
    return PM_LEVELS.includes(stored) ? stored : PM_LEVEL_DEFAULT;
  }

  /**
   * `count` questions from `pool`, dealt in shuffled rounds so each fact comes
   * up about equally often and never twice in a row. With one fact in the
   * pool, repeats are unavoidable and allowed. An empty pool deals nothing
   * (without the check the loop would never end: Issue #56, B5).
   */
  function deal(pool, count, rng) {
    const out = [];
    if (!pool.length) return out;
    while (out.length < count) {
      let round = shuffle(pool, rng);
      const last = out[out.length - 1];
      if (last && pool.length > 1 && round[0].key === last.key) {
        const j = 1 + Math.floor(rng() * (round.length - 1));
        [round[0], round[j]] = [round[j], round[0]];
      }
      for (const f of round) {
        if (out.length === count) break;
        out.push(f);
      }
    }
    return out;
  }

  /**
   * Multiple-choice answers for a fact: the right one plus `n - 1` wrong ones
   * that look plausible (a neighbor of the table, the answer off by a or b,
   * a digit swap). All distinct, all positive, shuffled. Each operation has
   * its own near misses (the row's `choices`); a fact of no known operation
   * throws, and is never offered a times table's wrong answers. A plus or
   * minus fact has its own (pmChoices): one off, two off, and what the other
   * sign gives, from 0 to the fact's own level, so for these 0 can be a wrong
   * answer and "all positive" does not hold. Times tables' and division's
   * answers, and their rng draws, are as they were.
   */
  function choices(fact, rng, n = 4) {
    return factRow(fact, "choices").choices(fact, rng, n);
  }

  /** choices for a times fact. */
  function timesChoices(fact, rng, n = 4) {
    const { a, b, answer } = fact;
    const near = [
      a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b,
      answer + a, answer - a, answer + b, answer - b,
      answer + 10, answer - 10, answer + 1, answer - 1,
      Number(String(answer).split("").reverse().join("")),
      a + b, answer * 2
    ];
    const set = new Set([answer]);
    for (const v of shuffle(near, rng)) {
      if (set.size === n) break;
      if (Number.isInteger(v) && v > 0 && v !== answer) set.add(v);
    }
    let bump = 2;
    while (set.size < n) { if (!set.has(answer + bump)) set.add(answer + bump); bump++; }
    return shuffle([...set], rng);
  }

  /**
   * Four answers for D ÷ d = q. The wrong ones are near misses a child makes
   * dividing: the quotient one or two off, the whole quotient a neighboring
   * divisor gives (24 ÷ 3 = 8 next to 24 ÷ 4 = 6; neighbors from 2 up, so
   * never ÷ 0), and from two digits on, ten off and the digits swapped. When
   * fewer than three are left (every d ÷ d, every 0 ÷ d, and 2 ÷ 1, 6 ÷ 3,
   * 8 ÷ 4), the set is filled with the answer plus 2, plus 3, and so on. No
   * wrong answer is 0, so 0 shows only when it is the answer, and no set
   * holds the divisor unless it is the answer: with one table picked the
   * divisor would sit on most balloons and be wrong on most, so a child
   * would learn to skip it and four choices would become three.
   */
  function divisionChoices(fact, rng, n = 4) {
    const { a: D, b: d, answer: q } = fact;
    const near = [q + 1, q - 1, q + 2, q - 2];
    for (const k of [d - 1, d + 1]) if (k >= 2 && D % k === 0) near.push(D / k);
    if (q >= 10) near.push(q + 10, q - 10, Number(String(q).split("").reverse().join("")));
    const ok = (v) => Number.isInteger(v) && v > 0 && v !== q && v !== d;
    const set = new Set([q]);
    for (const v of shuffle(near, rng)) {
      if (set.size === n) break;
      if (ok(v)) set.add(v);
    }
    // The fill-in counts up from a whole number, so a fact the core never makes (a remainder, or 0 ÷ 0) still ends.
    const start = Number.isFinite(q) ? Math.ceil(q) : 0;
    for (let bump = 2; set.size < n; bump++) if (ok(start + bump)) set.add(start + bump);
    return shuffle([...set], rng);
  }

  /** How many digits an answer has, so entry can finish itself. */
  function digitCount(n) { return String(Math.abs(n)).length; }

  // ---------- Per-fact progress ----------
  //
  // One record per fact key: { seen, right, streak, best, lastMs, lastAt }.
  // `streak` is right answers in a row (0 after a miss), `best` the fastest
  // right answer in ms, `lastMs` the latest time, `lastAt` a timestamp.
  //
  // No time is stored for a plus or minus fact (keyTimed): under such a key
  // best and lastMs are null whatever time a caller passes, and a time that
  // was already there is cleared. So factLevel reads such a fact as new,
  // learning, or known and never fast, and isWeak never calls it slow, with
  // no test of the operation in either: both read only the stored time.

  // A known fact whose last right answer came this fast is "fast" (factLevel). Only the last answer is read: a rule of
  // three quick answers running would need a new field in each fact's record and a rule for it in mergeStat, and the
  // owner left that for later (plans/164-learning-review-response.md, decision 2).
  const FAST_MS = 3000;
  const SLOW_MS = 6000;   // slower than this counts as not yet automatic
  // Typing a two-digit answer takes longer than typing a one-digit one, whatever the child knows, so a typed answer is
  // allowed this much for each digit after the first before its time is held against FAST_MS and SLOW_MS (Issue #164,
  // piece 5). A first guess, to revisit with the pilot's first-digit times. A picked answer gets nothing: one tap
  // whatever the answer.
  const TYPE_DIGIT_MS = 500;
  // Where a typed answer waits for the Go key (Issue #206, plans/206-wait-for-go-build.md), the clock runs until Go
  // is pressed, so that typing any digits early and checking them at leisure cannot look fast. The travel from the
  // last digit to Go is not thinking, so up to this much of it is allowed, and never more than the press really
  // took. A first guess, the size of the allowance for one typed digit, to revisit once the press has been measured
  // (Issue #208).
  const GO_PRESS_MS = 500;
  // The way back for everyone (Issue #206, the plan's "The grown-up setting"). True: a typed answer waits for Go or
  // Enter on a screen with no clock. False: every screen behaves and reads as it did before the rule (the answer goes
  // in at its last digit, with the old hidden note and no picture, ring, or yellow number), the setting's row is not
  // drawn, and a stored autoSend is kept and ignored. tests/games-core.test.js pins the value in one test, "WAIT_FOR_GO
  // is on"; every other test and tool passes in both states.
  const WAIT_FOR_GO = true;
  // A tap on the yellow number sends it, but not this soon after any key: that is when a finger aimed at a top key
  // strays onto the number. A first guess (the owner's "about a third of a second", 2026-11-19), to revisit by hand
  // after a sitting with children; nothing is stored to measure it.
  const STRAY_TAP_MS = 350;
  // Digits in the box and no key for this long adds one still, silent ring on the Go key: the only thing in the design
  // that happens on a timer, and never sooner than ten seconds (WCAG 2.2.1; the owner's "no reminder on a timer that
  // hurries a child"). A first guess, to revisit by hand after a sitting; nothing is stored to measure it.
  const GO_IDLE_MS = 10000;

  /**
   * Whether a typed answer waits for the Go key or Enter on a screen (Issue #206): only where there is no clock
   * (`timed` is true for the Speed test and the diplomas, which keep the rule they always had, and for Tug of war's
   * race, which is a clock of its own (Issue #251, the owner's pick, 2026-11-30): a slip there still
   * counts), and only while the grown-up setting "Answers go in by themselves" (`settings.autoSend`) is off. This is
   * the one place the rule is decided; a screen works it out and hands its answer box the result. `on` is the switch
   * for the whole rule, WAIT_FOR_GO unless a test passes its own.
   */
  function answerWaits(settings, timed, on = WAIT_FOR_GO) {
    return on === true && timed !== true && !(settings && settings.autoSend === true);
  }

  /**
   * The time an answer took, less the typing allowances when it was typed (`via` "type"), and never below 0:
   * TYPE_DIGIT_MS for each digit after the first, and the Go press, `pressMs`, up to GO_PRESS_MS. `pressMs` is the
   * time from the last edit of the answer to the press that sent it, and 0 (the default) when the answer went in by
   * itself; one that is not a finite number, or is below 0, takes nothing off. This is the time recorded on the
   * fact, so factLevel, isWeak, the pick weights, and every rule built on them judge thinking, not typing. Any other
   * `via` ("pick", or none), or a time that is not a number, comes back as given. The answer log keeps the time as
   * measured.
   */
  function thinkingMs(ms, answer, via, pressMs = 0) {
    if (via !== "type" || !Number.isFinite(ms)) return ms;
    const press = Number.isFinite(pressMs) && pressMs > 0 ? Math.min(pressMs, GO_PRESS_MS) : 0;
    return Math.max(0, ms - TYPE_DIGIT_MS * (digitCount(answer) - 1) - press);
  }

  /**
   * How far down to scroll so a question's keypad (or its four answers) is on screen, in px, or 0 (Issue #179). At
   * large text on a phone, or at 200% on an iPad held sideways, the top bar and the heading push the keypad below the
   * screen. The scroll is the least that brings `padBottom` up to `viewHeight` less `margin`, and never more than
   * puts `questionTop` at `margin`: the question is never scrolled out of sight for the keypad. All three are as
   * getBoundingClientRect gives them, relative to the screen now.
   */
  function padScroll(questionTop, padBottom, viewHeight, margin = 8) {
    if (![questionTop, padBottom, viewHeight].every(Number.isFinite)) return 0;   // a bad measure scrolls nothing
    const need = padBottom - (viewHeight - margin);
    if (need <= 0) return 0;
    return Math.max(0, Math.min(need, questionTop - margin));
  }

  /**
   * Whether an answer to `fact` that took `ms`, given `via`, is quick enough for the dog's flip: under FAST_MS after
   * the typing allowances. `pressMs` is the Go press, as thinkingMs takes it (0 when the answer went in by itself).
   */
  function isFastAnswer(ms, fact, via, pressMs = 0) {
    return thinkingMs(ms, fact.answer, via, pressMs) < FAST_MS;
  }

  function emptyStat() {
    return { seen: 0, right: 0, streak: 0, best: null, lastMs: null, lastAt: 0 };
  }

  /** A new stats object with `key` updated for one answer. Under a plus or minus key no time is kept (keyTimed). Does not mutate. */
  function recordAnswer(stats, key, correct, ms, at = Date.now()) {
    const prev = stats[key] || emptyStat();
    const timed = keyTimed(key);
    const next = {
      seen: prev.seen + 1,
      right: prev.right + (correct ? 1 : 0),
      streak: correct ? prev.streak + 1 : 0,
      best: !timed ? null : correct && Number.isFinite(ms) ? (prev.best === null ? ms : Math.min(prev.best, ms)) : prev.best,
      lastMs: !timed ? null : Number.isFinite(ms) ? ms : prev.lastMs,
      lastAt: at
    };
    return Object.assign({}, stats, { [key]: next });
  }

  /**
   * One of "new", "learning", "known", "fast" for a fact's record.
   *   new: never seen
   *   learning: seen, but the last answer was wrong or the streak is short
   *   known: three or more right in a row
   *   fast: known, and the last right answer came within FAST_MS
   */
  function factLevel(stat) {
    if (!stat || stat.seen === 0) return "new";
    if (stat.streak < 3) return "learning";
    if (stat.lastMs !== null && stat.lastMs <= FAST_MS) return "fast";
    return "known";
  }

  /**
   * Weight for choosing a fact to ask next: higher for facts that are new,
   * recently missed, or slow. `lastKey` is never chosen when others exist.
   */
  function weight(stat) {
    const level = factLevel(stat);
    if (level === "new") return 3;
    if (level === "learning") return 4 + (stat.seen - stat.right);
    if (level === "known") return stat.lastMs !== null && stat.lastMs > SLOW_MS ? 2.5 : 1.5;
    return 1;
  }

  /** Pick the next fact for adaptive practice, weighted toward weak spots. */
  function pickNext(pool, stats, rng, lastKey) {
    const candidates = pool.length > 1 ? pool.filter((f) => f.key !== lastKey) : pool;
    const weights = candidates.map((f) => weight(stats[f.key]));
    let r = rng() * weights.reduce((s, w) => s + w, 0);
    for (let i = 0; i < candidates.length; i++) {
      r -= weights[i];
      if (r <= 0) return candidates[i];
    }
    return candidates[candidates.length - 1];
  }

  /**
   * Progress on one table from the stats: how many of its facts are at each
   * level, and a 0 to 1 mastery score (fast counts 1, known 0.75, learning
   * 0.25, new 0). An operation the core does not know has no facts and no
   * progress: every count 0, total 0, and a score of 0, not 0 divided by 0.
   */
  function tableProgress(table, stats, from = DEFAULT_FROM, to = DEFAULT_TO, op = "mul") {
    const counts = { new: 0, learning: 0, known: 0, fast: 0 };
    const row = screenRow(op);
    if (!row) return { table, counts, total: 0, score: 0 };
    const list = row.pool([table], from, to);
    for (const f of list) counts[factLevel(stats[f.key])]++;
    const score = (counts.fast + 0.75 * counts.known + 0.25 * counts.learning) / list.length;
    return { table, counts, total: list.length, score };
  }

  // ---------- Practice's round ----------
  //
  // Practice asks its questions by pickNext, weighted toward the facts the
  // child finds hard. Until Issue #168 that was all: a miss only made the
  // fact more likely to be drawn, so with many tables picked it often did
  // not return in the round, though the screen said it "comes back later".
  // Now a miss is booked to come back, the way Balloon pop, the dog's walk,
  // Two players, and Word problems already do it. Each of those keeps its
  // own run, since each has rules of its own (a known fact after a miss, a
  // win at the end, a finale); Practice's is the plainest of them.

  const PRACTICE_COMEBACK_AFTER = 3;   // other questions before a missed fact comes back, plus 0 to 2

  /**
   * One round of Practice: what to ask, and what an answer does.
   *   ask()                  the fact to ask; the same one again until it is
   *                          answered; null once `count` are asked
   *   answer(fact, correct)  one answer. Returns { asked, owed, done }, or
   *                          null after the end or for a fact that is not
   *                          the one asked.
   * `stats` is a function returning the latest per-fact stats: the screen
   * records every answer, and the run never writes progress.
   *
   * Rules for ask, in order: when the questions left are no more than the
   * facts owed, the oldest owed one, so the round's end never drops a
   * comeback it could have fitted; a comeback that is due, oldest first;
   * otherwise pickNext over the facts that are not owed. The fact just asked
   * is never next, unless the pool has only one.
   *
   * A miss books the fact to come back after PRACTICE_COMEBACK_AFTER plus 0
   * to 2 other questions: long enough that the answer just shown has left
   * the eye, soon enough that the round still has room. Every answer counts
   * down. A fact is booked once a round: a second miss on it books nothing,
   * so one hard fact cannot fill the round, and its weight still makes it
   * likely. What the round cannot fit is let go; a miss in the last few
   * questions may be one of those.
   */
  function practiceRun(pool, stats, rng, count) {
    let asked = 0, lastKey = null, turn = null;
    const pocket = [];            // { fact, due }: due is other questions still to go before it comes back
    const booked = new Set();     // keys booked this round, so each comes back at most once
    const owed = (f) => pocket.some((p) => p.fact.key === f.key);

    function pickFact() {
      const squeeze = count - asked <= pocket.length;   // only room left for what is owed
      const ready = (p) => squeeze || p.due <= 0;
      let j = pocket.findIndex((p) => p.fact.key !== lastKey && ready(p));
      // A pool of one fact has nothing else to ask in between, so its comeback follows itself.
      if (j < 0 && pool.length === 1 && pocket.length && ready(pocket[0])) j = 0;
      if (j >= 0) return pocket.splice(j, 1)[0].fact;
      // An owed fact waits for its turn: in a pool too small to avoid it, it comes up early rather than one fact
      // twice running (pickNext leaves out lastKey whenever there is another).
      const fresh = pool.filter((f) => !owed(f) && f.key !== lastKey);
      return pickNext(fresh.length ? fresh : pool, stats(), rng, lastKey);
    }
    function ask() {
      if (asked >= count || !pool.length) return null;
      if (!turn) { turn = pickFact(); lastKey = turn.key; }
      return turn;
    }
    function answer(fact, correct) {
      if (asked >= count || !turn || !fact || fact.key !== turn.key) return null;
      turn = null;
      asked++;
      const j = pocket.findIndex((p) => p.fact.key === fact.key);
      if (j >= 0) pocket.splice(j, 1);   // answered by whatever path: never owed twice
      for (const p of pocket) p.due--;
      if (!correct && !booked.has(fact.key)) {
        booked.add(fact.key);
        pocket.push({ fact, due: PRACTICE_COMEBACK_AFTER + Math.floor(rng() * 3) });
      }
      return { done: asked >= count };
    }
    // The page reads ask and answer; done is for the tests. Once the round is done, ask and answer return null
    // before they look at the pocket, so whatever it still holds is simply let go.
    return { ask, answer, get done() { return asked >= count; } };
  }

  // ---------- Review ----------
  //
  // The one-tap "facts to practice": every fact the child has missed and not
  // yet got right three times running, or knows but answers slowly, across
  // all tables, weakest first.

  const REVIEW_COUNT = 10;

  // ---------- A way to reach a missed fact ----------
  //
  // After a miss (Issue #176, piece 4 phase B of #164; plans/176-miss-strategy.md): one or two number sentences that
  // reach the fact from one children learn first, "7 × 10 = 70. 70 − 7 = 63." Numbers and signs only, so a struggling
  // reader has nothing new to decode (the grade 3 word lists have none of "double", "half", "group", "add", or
  // "more"). For a × b, one factor gives the rule and the other is n. Factors 0, 1, 5, and 10 are the anchors and
  // have no rule, and a fact with an anchor in it gets no line: it is itself one of the facts the lines start from.
  //
  // Each rule is [how many of n the first sentence makes (0 for "n + n"), +1 or -1, how many of n the second adds or
  // takes away]. So 9 is 10 × n then − n, and 7 is 5 × n then + 2 × n.
  const STRATEGY_RULES = Object.freeze({
    2: Object.freeze([0, 0, 0]),
    3: Object.freeze([2, 1, 1]),
    4: Object.freeze([2, 1, 2]),
    6: Object.freeze([5, 1, 1]),
    7: Object.freeze([5, 1, 2]),
    8: Object.freeze([10, -1, 2]),
    9: Object.freeze([10, -1, 1]),
    11: Object.freeze([10, 1, 1]),
    12: Object.freeze([10, 1, 2])
  });
  const STRATEGY_ANCHORS = Object.freeze([0, 1, 5, 10]);

  /**
   * The sentences of rule `f` worked on `n`: [{ shown, said, a, b }], where a × b is the sentence's fact when it is
   * a times fact (the anchor), else null for "n + n".
   */
  function strategySentences(f, n) {
    const [first, sign, more] = STRATEGY_RULES[f];
    if (first === 0) return [{ shown: n + " + " + n + " = " + 2 * n, said: n + " plus " + n + " is " + 2 * n, a: null, b: null }];
    const start = first * n, step = more * n, end = start + sign * step;
    const op = sign > 0 ? [" + ", " plus "] : [" " + MINUS + " ", " take away "];
    return [
      { shown: first + " \u00d7 " + n + " = " + start, said: first + " times " + n + " is " + start, a: first, b: n },
      { shown: start + op[0] + step + " = " + end, said: start + op[1] + step + " is " + end, a: null, b: null }
    ];
  }

  /** Whether the times fact a × b is known or fast on `stats`, either way round (7 × 10 or 10 × 7). */
  function knownEitherWay(stats, a, b) {
    const ok = (key) => { const level = factLevel(stats && stats[key]); return level === "known" || level === "fast"; };
    return ok(a + "\u00d7" + b) || ok(b + "\u00d7" + a);
  }

  /**
   * A way to reach times fact `fact` from an easier one, or null. Returns { shown, said, anchor }: the sentences as
   * drawn ("7 × 10 = 70. 70 − 7 = 63.") and as spoken ("7 times 10 is 70. 70 take away 7 is 63."), and the key of
   * the fact the line starts from (null for "n + n"). Null for a division fact, a factor above 12, or a fact with an
   * anchor factor (0, 1, 5, or 10) in it.
   *
   * Of the two factors' rules, the one with fewer sentences wins, then the one whose second step adds or takes away
   * one n rather than two, then the one whose first number is smaller, then the rule of `fact.a` (the table asked). With `stats`, a line that starts from a times fact the child does not
   * know (known or fast, either way round) is not given: a line that leans on a fact the child also lacks does not
   * help (the plan's decision 3). "n + n" leans on nothing and is always given.
   */
  function factStrategy(fact, stats) {
    if (!fact || factOp(fact) !== "mul") return null;
    const { a, b } = fact;
    if (![a, b].every((x) => Number.isInteger(x) && x >= 0 && x <= 12)) return null;
    if (STRATEGY_ANCHORS.includes(a) || STRATEGY_ANCHORS.includes(b)) return null;
    const options = [[a, b], [b, a]].map(([f, n]) => ({ lines: strategySentences(f, n), step: STRATEGY_RULES[f][2], start: STRATEGY_RULES[f][0] * n }));
    // Fewer sentences, then a second step of one n over two (70 − 7 is easier than 45 + 18), then the smaller first
    // number. The sort is stable, so a's rule wins a full tie.
    options.sort((x, y) => x.lines.length - y.lines.length || x.step - y.step || x.start - y.start);
    const lines = options[0].lines;
    const lead = lines[0];
    if (stats && lead.a !== null && !knownEitherWay(stats, lead.a, lead.b)) return null;
    return {
      shown: lines.map((l) => l.shown + ".").join(" "),
      said: lines.map((l) => l.said + ".").join(" "),
      anchor: lead.a === null ? null : lead.a + "\u00d7" + lead.b
    };
  }

  /**
   * A fact worth reviewing: one that is still learning and has a miss on
   * record, or one that is known but slower than SLOW_MS.
   *
   * A fact answered right once or twice and never missed is still learning,
   * but it is not weak: nothing has gone wrong with it yet, and practice's
   * weights already bring it back. Before Issue #166 any learning fact was
   * weak, so a first round with every answer right filled Review with facts
   * the child had just got right.
   *
   * `seen > right` is the record's only trace of a miss, and it never goes
   * away, so a fact missed once stays weak until three right in a row make
   * it known, exactly as before. A fact met in a game (recordMet) adds one to
   * both, so being met never looks like a miss. No field is added to the
   * record, so mergeStat and the saved data are untouched.
   */
  function isWeak(stat) {
    const level = factLevel(stat);
    if (level === "learning") return stat.seen > stat.right;
    return level === "known" && stat.lastMs !== null && stat.lastMs > SLOW_MS;
  }

  /**
   * The weak facts of one operation in a stats object, as facts, weakest
   * first (by pick weight, then least recently asked). Facts never seen are
   * not weak; they are new, and practice covers them. Only keys the record
   * may hold (isFactKey) come back, since the page does not clean the record
   * when it loads it: a damaged "5÷0" must never become a question.
   */
  function weakFacts(stats, op = "mul") {
    const out = [];
    const row = screenRow(op);
    if (!row) return out;
    for (const key of Object.keys(stats || {})) {
      const f = factFromKey(key);
      if (!f || factOp(f) !== row.op || !isWeak(stats[key])) continue;
      out.push({ fact: f, weight: weight(stats[key]), lastAt: stats[key].lastAt });
    }
    out.sort((x, y) => y.weight - x.weight || x.lastAt - y.lastAt);
    return out.map(({ fact }) => fact);
  }

  // Review's words (Issue #147, W1). A fact a child is still learning is a fact "to practice", never a "weak
  // spot": the words name what to do next, not a weakness, and every word but "review" and "fact" is on the grade 3
  // lists (tests/review-words.test.js holds them to that). The words live here, beside the counts, so the Node tests
  // can read every form; app.js only places them.

  /**
   * Home's Review link for `weak` weak facts, Review taking at most `cap` of them (REVIEW_COUNT):
   * "Review 1 fact to practice", "Review 10 facts to practice", or, with more than the cap waiting,
   * "Review 10 of 14 facts to practice". Only called with at least one weak fact.
   */
  function reviewLinkText(weak, cap) {
    const n = Math.min(weak, cap);
    return "Review " + n + (weak > n ? " of " + weak : "") + (n === 1 ? " fact" : " facts") + " to practice";
  }

  /**
   * Review's title for a run of `total` facts. `allWeak` says every fact in the run is a weak one; when known
   * facts that may have faded fill the free places, the run is not all "to practice", so the title only counts:
   * "Review: 12 facts". `division` adds ", division", as the title always has (Issue #56). A flag, not an
   * operation: these are words only, and the operation's checks stay with the functions that pick facts.
   *   reviewTitle(10, true)       -> "Review: 10 facts to practice"
   *   reviewTitle(1, true, true)  -> "Review: 1 fact to practice, division"
   *   reviewTitle(12, false)      -> "Review: 12 facts"
   */
  function reviewTitle(total, allWeak, division = false) {
    return "Review: " + total + (total === 1 ? " fact" : " facts") + (allWeak ? " to practice" : "") + (division ? ", division" : "");
  }

  // ---------- Speed test ----------

  /**
   * What a speed run looks like for these settings: a clock in seconds or a
   * question count (never both), and the per-question cap in ms or null.
   */
  function speedPlan(settings) {
    const s = normalizeSettings(settings);
    const len = SPEED_LENGTHS.find((l) => l.id === s.speed);
    return { seconds: len.seconds || null, questions: len.questions || null, capMs: s.cap ? CAP_MS : null };
  }

  /**
   * The key a best run is stored under: everything that changes what a
   * score means (tables, range, flips, entry style, length, cap), so a best
   * is only ever compared with runs of the same kind. Throws for an
   * operation the core does not know, as opKey does.
   */
  function bestKey(tables, settings, op = "mul") {
    screenRowOrThrow(op, "bestKey");
    const s = normalizeSettings(settings);
    return opKey([tables.slice().sort((a, b) => a - b).join(","), s.from + "-" + s.to, flipFor(s, op) ? "flip" : "", s.entry, s.speed, s.cap ? "cap" : ""].join("|"), op);
  }

  /** True when run `a` beats run `b`: more right, or as many right and faster on average. */
  function beats(a, b) {
    if (!b) return true;
    if (a.correct !== b.correct) return a.correct > b.correct;
    if (b.avgMs === null) return a.avgMs !== null;
    return a.avgMs !== null && a.avgMs < b.avgMs;
  }

  /**
   * Fold a finished run into the bests on a progress object. Returns the
   * (possibly new) progress, whether this run set a new best, and the best
   * that stood before it. Does not mutate.
   */
  function recordBest(progress, key, summary, at = Date.now()) {
    const bests = progress.bests || {};
    const previous = bests[key] || null;
    const improved = summary.asked > 0 && beats(summary, previous);
    if (!improved) return { progress, improved, previous };
    const entry = { correct: summary.correct, asked: summary.asked, avgMs: summary.avgMs, at };
    return { progress: Object.assign({}, progress, { bests: Object.assign({}, bests, { [key]: entry }) }), improved, previous };
  }

  /**
   * The Speed test results line, from recordBest's result `r` and the run's
   * summary. A new best says what beat the old one: more right, or, since
   * beats() breaks a tie on the average time, the same count faster (Issue
   * #56, B21: "Up from 20 right." beside 20 right read wrong). A tie won by
   * less than the tenth of a second formatMs shows is said without numbers,
   * which would read the same twice.
   */
  function speedBestNote(r, summary) {
    if (!r.improved) return r.previous ? "Your best with these is still " + r.previous.correct + " right." : "";
    if (!r.previous) return "Your first best with these: " + summary.correct + " right.";
    if (summary.correct > r.previous.correct || r.previous.avgMs === null) return "New best! Up from " + r.previous.correct + " right.";
    const now = formatMs(summary.avgMs), was = formatMs(r.previous.avgMs);
    if (now === was) return "New best! The same " + summary.correct + " right, and a little faster.";
    return "New best! The same " + summary.correct + " right, and faster: " + now + " each, down from " + was + ".";
  }

  /** The home tile's line for the Speed test, naming the length these settings play (Issue #56, B41). */
  function speedBlurb(settings) {
    const plan = speedPlan(settings);
    const how = plan.questions ? plan.questions + " questions, as fast as you can."
      : "As many as you can in " + (plan.seconds === 60 ? "a minute" : plan.seconds / 60 + " minutes") + ".";
    return how + " Beat your best.";
  }

  // ---------- Balloon pop ----------
  //
  // Answers ride four balloons up a sky, and the child taps the right one
  // (Issue #12, decided 2026-10-23). A round is BALLOON_COUNT questions,
  // dealt like practice so weak facts come up more, and the screen records
  // every answer per fact, so a round counts as practice. The pace is the
  // child's choice on the setup screen (settings.balloon): Calm, the default,
  // has no clock (the balloons rise and wait); at Steady and Quick they float
  // away when time is up, and that counts as a miss. Each question's time
  // follows that fact's level, so a fact still being learned gets more time
  // and a fast one less. A miss shows the answer and books the fact to come
  // back a few questions later; the next question is one the child knows; a
  // fact missed twice rests until the next round; the round ends on a known
  // fact. No points or lives: the results are the usual ones. A stopwatch
  // (settings.balloonStopwatch, Issue #77, from Emmett's teacher, decided
  // 2026-10-26) is the one addition: off by default, at any pace, it counts
  // up from the first question to the twentieth answer, so a child can try
  // to beat their time, and it never ends a round or books a miss. It keeps
  // a best time per tables, range, Mixed order, and pace; a round needs
  // BALLOON_BEST_MIN_RIGHT right to set one, since a miss costs only the two
  // seconds its answer shows and random tapping would otherwise be fastest.
  // Like the pace, the stopwatch is chosen on the setup screen only, never
  // read from a link. It replaced a one- or two-minute round clock (#75),
  // built from a misread of what the teacher asked for.

  const BALLOON_COUNT = 20;            // questions in a round, like practice
  const BALLOON_COMEBACK_AFTER = 3;    // other questions before a missed fact comes back, plus 0 to 2
  const BALLOON_GRACE_MS = 250;        // a tap pressed as the balloons reach the top still counts: a click lands on release
  const BALLOON_BEST_MIN_RIGHT = 16;   // right answers of BALLOON_COUNT a stopwatch round needs to set a best time (decided 2026-10-26)
  // How long the balloons take to float away, by pace and the fact's level. First guesses, for the playtest to tune.
  const BALLOON_RISE_MS = Object.freeze({
    steady: Object.freeze({ new: 12000, learning: 10000, known: 8000, fast: 7000 }),
    quick: Object.freeze({ new: 8000, learning: 7000, known: 6000, fast: 5000 })
  });

  /**
   * What a round looks like for these settings: the pace, whether the
   * stopwatch is on, and whether the round is timed at all, which is when
   * the balloons float away or the stopwatch is on. A timed round starts
   * only from the setup screen's Start, has a Pause button, and pauses while
   * the tab is hidden.
   */
  function balloonPlan(settings) {
    const s = normalizeSettings(settings);
    return { pace: s.balloon, stopwatch: s.balloonStopwatch, timed: s.balloon !== "calm" || s.balloonStopwatch };
  }

  /**
   * The key a Balloon pop best time is stored under: everything that
   * changes what a time means (tables, range, flips, the pace), with the
   * word "balloon" where a speed test key has its entry style, so the two
   * kinds of best never share a key, and "stopwatch" last. Throws for an
   * operation the core does not know, as opKey does.
   */
  function balloonBestKey(tables, settings, op = "mul") {
    screenRowOrThrow(op, "balloonBestKey");
    const s = normalizeSettings(settings);
    return opKey([tables.slice().sort((a, b) => a - b).join(","), s.from + "-" + s.to, flipFor(s, op) ? "flip" : "", "balloon", s.balloon, "stopwatch"].join("|"), op);
  }
  /** True for a key balloonBestKey makes, in either operation: its entry is a best time, not a speed run. */
  const isBalloonTimeKey = (key) => /\|balloon\|[a-z]+\|stopwatch$/.test(key);

  /** A stopwatch's time as it shows: minutes and whole seconds, rounded down, like "0:07" or "1:42". */
  function stopwatchShown(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
  }

  /** The same time as a screen reader should say it: "48 seconds", "1 minute 42 seconds", "2 minutes". */
  function stopwatchSaid(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60), sec = total % 60;
    const part = (n, word) => n + " " + word + (n === 1 ? "" : "s");
    return m && sec ? part(m, "minute") + " " + part(sec, "second") : m ? part(m, "minute") : part(sec, "second");
  }

  /**
   * True when stopwatch round `a` ({ ms, correct }) beats best `b`, by the
   * user's rule (2026-10-26): it needs BALLOON_BEST_MIN_RIGHT right to count
   * at all; then the faster time wins, compared to the second shown; two
   * equal times go to the one with more right. The same second and as many
   * right keeps the best that stands.
   */
  function beatsTime(a, b) {
    if (!a || num(a.correct) < BALLOON_BEST_MIN_RIGHT || !Number.isFinite(a.ms)) return false;
    if (!b) return true;
    const sa = Math.floor(a.ms / 1000), sb = Math.floor(num(b.ms) / 1000);
    return sa !== sb ? sa < sb : num(a.correct) > num(b.correct);
  }

  /**
   * Fold a finished stopwatch round `run` ({ ms, correct, asked }) into the
   * bests, like recordBest: returns the (possibly new) progress, whether it
   * set a new best, and the best that stood before it. Does not mutate.
   */
  function recordBalloonTime(progress, key, run, at = Date.now()) {
    const bests = progress.bests || {};
    const previous = bests[key] || null;
    const improved = beatsTime(run, previous);
    if (!improved) return { progress, improved, previous };
    const entry = { ms: run.ms, correct: run.correct, asked: run.asked, at };
    return { progress: Object.assign({}, progress, { bests: Object.assign({}, bests, { [key]: entry }) }), improved, previous };
  }

  /**
   * The results note for a stopwatch round, from recordBalloonTime's result
   * `r` and the round `run`, as a list of pieces: plain text, and { ms } for
   * a time, which the page shows as "1:42" and gives screen readers as "1
   * minute 42 seconds". `text(pieces)` joins them as shown, for the tests.
   */
  function balloonTimeNote(r, run) {
    const out = ["All " + run.asked + " in ", { ms: run.ms }, ", " + run.correct + " right. "];
    if (r.improved && !r.previous) out.push("Your first best time.");
    else if (r.improved && Math.floor(run.ms / 1000) === Math.floor(r.previous.ms / 1000)) out.push("A new best: the same time, with more right!");
    else if (r.improved) out.push("A new best, faster than ", { ms: r.previous.ms }, "!");
    else if (run.correct < BALLOON_BEST_MIN_RIGHT) out.push("A best time needs " + BALLOON_BEST_MIN_RIGHT + " right.");
    else if (r.previous) out.push("Your best is ", { ms: r.previous.ms }, ", " + r.previous.correct + " right.");
    return out;
  }

  /** A note's pieces as text, each time shown "1:42". */
  function noteText(pieces) {
    return pieces.map((p) => (typeof p === "string" ? p : stopwatchShown(p.ms))).join("").trim();
  }

  /** A fact's level for its balloons' speed: factLevel, except that a known fact slower than SLOW_MS counts as learning (the split isWeak makes). */
  function balloonLevel(stat) {
    const level = factLevel(stat);
    return level === "known" && isWeak(stat) ? "learning" : level;
  }

  /** How long the balloons for a fact with record `stat` take to float away at `pace`, in ms, or null when there is no clock (Calm, or a pace it does not know). */
  function balloonLimit(pace, stat) {
    const row = Object.prototype.hasOwnProperty.call(BALLOON_RISE_MS, pace) ? BALLOON_RISE_MS[pace] : null;
    return row ? row[balloonLevel(stat)] : null;
  }

  /**
   * One question's clock, with the times passed in (performance.now() in
   * the page), so it can pause and be tested. `limitMs` null means no clock:
   * it never runs out. `left` counts down to the limit, for the time bar;
   * `expired` allows `graceMs` more, so a tap pressed in time still counts.
   * Paused time does not count. A second pause, a resume while running, and
   * a pause once it has run out do nothing; pause returns whether it paused
   * and resume how long the pause was.
   */
  function questionClock(limitMs, graceMs = 0) {
    let startedAt = null, pausedAt = null, pausedMs = 0;
    const elapsed = (now) => (startedAt === null ? 0 : (pausedAt === null ? now : pausedAt) - startedAt - pausedMs);
    const expired = (now) => limitMs !== null && startedAt !== null && elapsed(now) >= limitMs + graceMs;
    return {
      start(now) { startedAt = now; pausedAt = null; pausedMs = 0; },
      pause(now) {
        if (startedAt === null || pausedAt !== null || expired(now)) return false;
        pausedAt = now;
        return true;
      },
      resume(now) {
        if (pausedAt === null) return 0;
        const gap = now - pausedAt;
        pausedMs += gap;
        pausedAt = null;
        return gap;
      },
      elapsed,
      left(now) { return limitMs === null ? Infinity : Math.max(0, limitMs - elapsed(now)); },
      expired,
      get paused() { return pausedAt !== null; }   // for the tests, as is resume()'s return (Issue #56, D18)
    };
  }

  /**
   * One round of Balloon pop: what to ask, and what an answer does.
   *   ask()               the turn { fact, values, limitMs }: the fact, its four
   *                       answers in lane order, and its time at `pace` (null at
   *                       Calm); the same turn again until it is answered; null
   *                       once `count` are asked
   *   answer(fact, given) one answer: `given` is the number tapped, or null
   *                       when the balloons floated away (a miss). Returns
   *                       { correct, away, asked, owed, done }, or null after
   *                       the end or for a fact that is not the one asked.
   * `stats` is a function returning the latest per-fact stats: the screen
   * records every answer, and the run never writes progress. Rules for ask,
   * in order: after a miss, a known fact (when the pool holds at least
   * three); the last question, a known fact (when there is one); when the
   * questions left before the last are no more than the facts owed, the
   * oldest owed one; a comeback that is due, oldest first; otherwise
   * pickNext over the facts that are neither owed nor resting. A miss books
   * the fact to come back after BALLOON_COMEBACK_AFTER plus 0 to 2 other
   * questions; every answer counts down, so it comes back even on a day of
   * many misses. The fact just asked is never next, unless the pool has only
   * one; an owed fact comes up by chance only in a pool too small to avoid
   * it. A fact missed twice rests: it is not booked again, and not picked
   * again this round unless the pool is too small to avoid it. What the
   * round cannot fit is let go.
   * A pool of plus and minus facts (pmPool) is dealt by the same rules, with
   * their own four answers, and a turn for one never has a time: limitMs is
   * null at every pace.
   */
  function balloonRun(pool, stats, rng, pace, count = BALLOON_COUNT) {
    const deck = missDeck(pool, stats, rng, count);
    let turn = null;
    function ask() {
      if (deck.done || !pool.length) return null;
      if (turn) return turn;
      const fact = deck.next();
      // No clock for a plus or minus fact, whatever the pace: the younger side has none. By the fact's operation,
      // not its key, so a plus fact that came without a key is not timed either.
      turn = { fact, values: choices(fact, rng, 4), limitMs: isPlusMinus(factOp(fact)) ? null : balloonLimit(pace, stats()[fact.key]) };
      return turn;
    }
    function answer(fact, given) {
      if (deck.done || !turn || !fact || fact.key !== turn.fact.key) return null;
      const correct = given === fact.answer;
      turn = null;
      deck.settle(fact, correct);
      return { correct, away: given === null, asked: deck.asked, owed: deck.owed, done: deck.done };
    }
    function current() {
      return { asked: deck.asked, total: count, owed: deck.owed, done: deck.done, turn };
    }
    // The page reads ask, answer, done, and asked; current(), owed, and what answer() returns are for the tests,
    // which check the comeback pocket through them (Issue #56, D18).
    return { ask, answer, current, get done() { return deck.done; }, get asked() { return deck.asked; }, get owed() { return deck.owed; } };
  }

  /**
   * The order of facts in a round that brings a missed fact back: Balloon pop's rules, shared with Tag Shuffle
   * (tagRun, Issue #320) so the two games deal alike. balloonRun's comment gives the rules for which fact comes
   * next; this is them, with none of a turn's answers or clock.
   *   next()               the next fact to ask (call once per question, then settle it)
   *   settle(fact, correct) the question is done: count it, count down every fact owed, and on a miss book the
   *                        fact to come back after BALLOON_COMEBACK_AFTER plus 0 to 2 other questions (a fact
   *                        missed twice rests instead)
   * The rng is drawn in the same order balloonRun always drew it, so its rounds are the ones they were.
   */
  function missDeck(pool, stats, rng, count) {
    let asked = 0, lastKey = null, afterMiss = false;
    const pocket = [];          // { fact, due }: due is other questions still to go before it comes back
    const misses = new Map();   // fact key: misses this round
    const resting = (f) => (misses.get(f.key) || 0) >= 2;
    const owedKey = (f) => pocket.some((p) => p.fact.key === f.key);
    const level = (f) => factLevel(stats()[f.key]);
    const isKnown = (f) => level(f) === "known" || level(f) === "fast";
    /** The pool without the facts that are owed or resting; the whole pool if that leaves nothing. */
    const free = () => { const f = pool.filter((x) => !owedKey(x) && !resting(x)); return f.length ? f : pool; };
    /** A known fact, when the pool holds at least `least`; never the last one asked, and not an owed or resting one if it can be helped. */
    const anyKnown = (least) => {
      const all = pool.filter(isKnown);
      if (all.length < least) return null;
      const fresh = all.filter((f) => f.key !== lastKey && !owedKey(f) && !resting(f));
      const c = fresh.length ? fresh : all.filter((f) => f.key !== lastKey);
      return c.length ? c[Math.floor(rng() * c.length)] : null;
    };

    function pickFact() {
      const left = count - asked;   // questions still to ask, this one included
      // After a miss the next question is one the child knows, when there are enough to choose from.
      if (afterMiss) { const k = anyKnown(3); if (k) return k; }
      // The round ends on a win: any known fact will do.
      if (left === 1) { const k = anyKnown(1); if (k) return k; }
      const squeeze = left - 1 <= pocket.length;
      const j = pocket.findIndex((p) => p.fact.key !== lastKey && (squeeze || p.due <= 0));
      if (j >= 0) return pocket.splice(j, 1)[0].fact;
      // Never the fact just asked: in a small pool, an owed or resting fact comes up early rather than one twice
      // running (pickNext over the whole pool leaves out lastKey whenever there is another fact).
      const fresh = free().filter((f) => f.key !== lastKey);
      return pickNext(fresh.length ? fresh : pool, stats(), rng, lastKey);
    }
    function next() {
      const fact = pickFact();
      lastKey = fact.key;
      return fact;
    }
    function settle(fact, correct) {
      asked++;
      const j = pocket.findIndex((p) => p.fact.key === fact.key);
      if (j >= 0) pocket.splice(j, 1);   // answered by whatever path: never owed twice
      for (const p of pocket) p.due--;
      afterMiss = !correct;
      if (!correct) {
        const n = (misses.get(fact.key) || 0) + 1;
        misses.set(fact.key, n);
        if (n < 2) pocket.push({ fact, due: BALLOON_COMEBACK_AFTER + Math.floor(rng() * 3) });
      }
      if (asked >= count) pocket.length = 0;   // whatever the round could not fit is let go
    }
    return { next, settle, get asked() { return asked; }, get owed() { return pocket.length; }, get done() { return asked >= count; } };
  }

  /**
   * The results note for a round at `pace`, from its result rows (`given`
   * null means the time ran out). At Steady and Quick it counts how many ran
   * out of time apart from how many were not quite, and when at least three,
   * and a third or more, ran out, it offers a calmer pace, never a faster
   * one. `still` is true when motion was reduced: nothing floated (each
   * escape said "Out of time."), so neither does the note. Calm has no
   * clock, so no note: "".
   */
  function balloonNote(pace, results, still = false) {
    if (pace !== "steady" && pace !== "quick") return "";
    const away = results.filter((r) => r.given === null).length;
    const wrong = results.filter((r) => !r.correct && r.given !== null).length;
    const went = still ? " ran out of time" : " floated away";
    let note = away === 0 ? "None" + went + "."
      : away + went + (wrong ? " and " + wrong + (wrong === 1 ? " was" : " were") + " not quite." : ".");
    if (away >= 3 && away * 3 >= results.length) note += pace === "quick" ? " Steady gives more time, if you want it." : " Calm waits for you, if you want it.";
    return note;
  }

  // ---------- Tag Shuffle ----------
  //
  // Six gold tags on the lawn, two rows of three, each with a round key cap that shows a number on one side and a
  // picture on the other (Issue #320, plans/320-collar-shuffle.md, approved by the owner 2026-12-05). One number is
  // the answer to the fact on the sign. The caps turn over, the tags trade places three times, and the child taps
  // the tag that had the answer. Two levels:
  //   easy  the child first taps the right number, and that tap counts exactly as a Balloon pop pick (the owner's
  //         answer to question 12). Then six different pictures, three swaps, and the last tap.
  //   hard  the child finds the answer in their head and taps Ready; six copies of one picture (the child's pick,
  //         or one at random for each fact under Surprise me: question 5), three swaps, the last tap. A puzzle:
  //         nothing goes in the fact record or the answer log, since a wrong tap could be a lost track as easily
  //         as a wrong answer.
  // This block is the rules only (the plan's step 1): what each fact asks, the swaps, what a tap records, the
  // session, and every line of words. The screen is step 2.
  //
  // The spots are numbered 0 to 5, top row 0 1 2, bottom row 3 4 5, and never move: the six buttons stay where they
  // are and only the drawings trade places (the accessibility review's rule). A tag is numbered by the spot it
  // starts in, so tag t shows values[t] and pictures[t].

  const TAG_COUNT = 8;        // facts in a round (question 8: "8 facts in a round works")
  const TAG_SWAPS = 3;        // swaps for each fact (question 9)
  const TAG_SPOTS = 6;        // tags on the lawn, two rows of three
  const TAG_COLUMNS = 3;
  // The six key caps: five from the clicker's picture keys and the new hot air balloon (question 4).
  const TAG_PICTURES = Object.freeze(["slide", "tennis", "swing", "leo", "balloon", "soccer"]);
  // The two round, striped caps that look most alike. They never start side by side and never trade with each
  // other (the second check of the plan: the first drawings put them next to each other).
  const TAG_BALLS = Object.freeze(["tennis", "soccer"]);
  const TAG_LEVELS = Object.freeze(["easy", "hard"]);
  const TAG_SURPRISE = "surprise";   // hard mode's default picture choice: a picture at random for each fact
  // How hard mode's tags turn over (question 6): when the child taps Ready (the default), or by themselves a few
  // seconds after the fact shows. A timed turn is picked on the page before and never comes from a link (tagPlan).
  const TAG_TURNS = Object.freeze([
    Object.freeze({ id: "ready", label: "Ready", ms: null }),
    Object.freeze({ id: "3s", label: "3 seconds", ms: 3000 }),
    Object.freeze({ id: "6s", label: "6 seconds", ms: 6000 })
  ]);
  // How a spot is named aloud in hard mode, where all six pictures are the same.
  const TAG_SPOT_NAMES = Object.freeze(["top left", "top middle", "top right", "bottom left", "bottom middle", "bottom right"]);

  /**
   * How a round of Tag Shuffle is played, from the settings (task 2.2): { level, picture, turn, turnMs, timed,
   * nextSwap }. `level` is "easy" or "hard"; `picture` is hard mode's, one of TAG_PICTURES or TAG_SURPRISE; `turn`
   * is a TAG_TURNS id and `turnMs` its time, null for Ready. Only hard mode turns by time: easy mode's tags turn on
   * the answer tap, so `timed` is true for hard mode with a timed turn alone, and a round that is timed starts only
   * from the page before's Start (app.js, route). `nextSwap` is the swap pace: true when each swap waits for a tap
   * on Next swap. Until the child sets it, it follows Less motion (question 10: on by default under Less motion).
   */
  function tagPlan(settings) {
    const s = normalizeSettings(settings);
    const level = s.tagLevel === "hard" ? "hard" : "easy";
    const turn = TAG_TURNS.find((t) => t.id === s.tagTurn) || TAG_TURNS[0];
    const turnMs = level === "hard" ? turn.ms : null;
    return { level, picture: tagPictureChoice(s.tagPicture), turn: turn.id, turnMs, timed: turnMs !== null, nextSwap: typeof s.tagNextSwap === "boolean" ? s.tagNextSwap : s.calm };
  }

  /** The line on the page before about a timed turn: "The pictures show after 3 seconds.", or "" for Ready. */
  function tagTurnLine(turnId) {
    const turn = TAG_TURNS.find((t) => t.id === turnId);
    return turn && turn.ms ? "The pictures show after " + turn.ms / 1000 + " seconds." : "";
  }

  /** True when spots `p` and `q` touch: side by side in a row, or one above the other in a column. */
  function tagSpotsTouch(p, q) {
    const [rp, cp, rq, cq] = [Math.floor(p / TAG_COLUMNS), p % TAG_COLUMNS, Math.floor(q / TAG_COLUMNS), q % TAG_COLUMNS];
    return (rp === rq && Math.abs(cp - cq) === 1) || (cp === cq && rp !== rq);
  }

  /**
   * Easy mode's start order: the six pictures, one per tag, shuffled until the two balls do not touch. Of the 15
   * pairs of spots 7 touch, so a shuffle passes about half the time and the loop ends quickly.
   */
  function tagStartPictures(rng) {
    for (;;) {
      const pics = shuffle(TAG_PICTURES, rng);
      const [p, q] = TAG_BALLS.map((b) => pics.indexOf(b));
      if (!tagSpotsTouch(p, q)) return pics;
    }
  }

  /** Which tag is at each spot after the first `k` of `swaps` (all of them when `k` is left out). Start: tag t at spot t. */
  function tagOrderAfter(swaps, k = swaps.length) {
    const order = Array.from({ length: TAG_SPOTS }, (_, i) => i);
    for (const [p, q] of swaps.slice(0, k)) [order[p], order[q]] = [order[q], order[p]];
    return order;
  }

  // Which of the three swaps move the answer's tag: at least two of them (question 9), each pattern as likely.
  const TAG_MOVE_PATTERNS = Object.freeze([[true, true, false], [true, false, true], [false, true, true], [true, true, true]]);

  /**
   * The swaps for one fact: TAG_SWAPS pairs of spots [p, q], p < q. At least two move the answer's tag, no swap
   * trades two tags in `noTrade` (easy mode passes the balls' tags; hard mode, whose pictures are all alike, passes
   * none), and no swap is the one just made, which would only undo it. Every pair is drawn from the pairs that
   * pass, so there is always one: a swap that moves the answer has at least three spots to go to, and one that
   * does not has at least eight pairs.
   */
  function tagSwaps(answerTag, rng, noTrade = []) {
    const moves = TAG_MOVE_PATTERNS[Math.floor(rng() * TAG_MOVE_PATTERNS.length)];
    const order = Array.from({ length: TAG_SPOTS }, (_, i) => i);
    const swaps = [];
    for (const move of moves) {
      const at = order.indexOf(answerTag);
      const last = swaps[swaps.length - 1];
      const ok = [];
      for (let p = 0; p < TAG_SPOTS; p++) {
        for (let q = p + 1; q < TAG_SPOTS; q++) {
          if ((p === at || q === at) !== move) continue;
          if (noTrade.includes(order[p]) && noTrade.includes(order[q])) continue;
          if (last && last[0] === p && last[1] === q) continue;
          ok.push([p, q]);
        }
      }
      const pair = ok[Math.floor(rng() * ok.length)];
      [order[pair[0]], order[pair[1]]] = [order[pair[1]], order[pair[0]]];
      swaps.push(pair);
    }
    return swaps;
  }

  /**
   * Six answers for a fact: choices(fact, rng, 6) for division, and for times tables the same near misses with a
   * soft preference (the plan's task 1.2): wrong answers whose last digit a multiple of `a` or of `b` can end in
   * come first, so 5 × 30 is never offered 151, which no 5s or 30s answer ends in. For the 3s, 7s, and 9s every
   * digit passes and nothing changes. Ten answers are drawn and the best five wrong ones kept, so every fact still
   * gets six different positive numbers (tests/tag-shuffle.test.js holds every fact of every table to it).
   */
  function tagChoices(fact, rng, younger = false) {
    if (factOp(fact) !== "mul") return younger ? tagYoungerChoices(fact, rng) : choices(fact, rng, TAG_SPOTS);
    const { a, b, answer } = fact;
    const ends = new Set();
    for (let k = 0; k < 10; k++) { ends.add((a * k) % 10); ends.add((b * k) % 10); }
    const wrong = choices(fact, rng, 10).filter((v) => v !== answer);
    const fits = wrong.filter((v) => ends.has(v % 10));
    const keep = fits.concat(wrong.filter((v) => !ends.has(v % 10))).slice(0, TAG_SPOTS - 1);
    return shuffle([answer].concat(keep), rng);
  }

  /**
   * Six answers for a plus or minus fact on the younger side (task 7.1 of Issue #329), from the same choices as
   * Play and Balloons. Two changes, both only here, so the older game's draws stay as they are:
   *   - at level 5 the six tags are 0 to 5 in counting order, since the choices are every number of the level;
   *   - above it, the choices are the answer, one and two off each way, and the other sign's number, which puts
   *     the answer in the middle of the order most times, so a child who taps a middle number is right more
   *     than half the time. Every draw takes the far number on one side (a side drawn at random) and puts the next number
   *     out on the other side in its place, so the answer can sit second to sixth in order and a middle number is right under half the time. The other sign's
   *     number is never the one moved, since it is the mix-up worth offering. A number out of the level, or one
   *     already there, is never added; when no number fits, the choices stay as drawn.
   */
  function tagYoungerChoices(fact, rng) {
    const values = choices(fact, rng, TAG_SPOTS);
    const top = pmFactLevel(fact) || PM_TOTAL_MAX;
    if (top <= PM_LEVELS[0]) return values.slice().sort((x, y) => x - y);
    const answer = fact.answer, side = rng() < 0.5 ? 1 : -1;
    const mix = factOp(fact) === "sub" ? fact.a + fact.b : Math.abs(fact.a - fact.b);
    // The number to drop: the farthest from the answer on the far side, not the other sign's.
    const drop = values.filter((v) => (v - answer) * side < 0 && v !== mix).sort((x, y) => Math.abs(y - answer) - Math.abs(x - answer))[0];
    if (drop === undefined) return values;
    for (let d = 1; d <= top; d++) {
      const add = answer + side * d;
      if (add >= 0 && add <= top && !values.includes(add)) return shuffle(values.filter((v) => v !== drop).concat([add]), rng);
    }
    return values;
  }

  /** A fact in words, with its answer once it is shown: "3 plus 4", then "3 plus 4 is 7". */
  function pmFactSaid(fact, withAnswer) {
    return factSaid(fact) + (withAnswer ? " is " + fact.answer : "");
  }

  /**
   * Tag Shuffle for little kids: what a tag is called, for a screen reader and for Voice Control (task 7.3 of Issue #329).
   * By what it shows and nothing more: "7" while the caps show numbers, then "the swing", "the tennis ball", or the dog's
   * name. One number to a name, so "Tap 7" and "Show numbers" each find one tag. `face` is the number or the picture id.
   */
  function pmTagName(face, dog = "Leo") {
    return typeof face === "number" ? String(face) : tagPictureName(face, dog);
  }

  /**
   * The line at the turn, said once and never replaced before it has been said: the result and where the answer's tag
   * went, in one line ("Right! 7 is on the swing."), or after a miss, once the lit tag has been tapped, "7 is on the
   * swing." A younger line, used only by this side's Tag Shuffle; the older game's "Right! Now watch its tag." stays.
   */
  function pmTagsTurnSaid(fact, picture, right, dog = "Leo") {
    return (right ? "Right! " : "") + fact.answer + " is on " + tagPictureName(picture, dog) + ".";
  }

  /** The line for a lost find: where the answer was, and no more. The right tag lights and waits for her tap. */
  function pmTagsLostSaid(fact, picture, dog = "Leo") {
    return fact.answer + " was on " + tagPictureName(picture, dog) + ".";
  }

  /** Hard mode's picture choice made safe: one of TAG_PICTURES, or TAG_SURPRISE for anything else. */
  function tagPictureChoice(v) { return TAG_PICTURES.includes(v) ? v : TAG_SURPRISE; }

  /**
   * One round of Tag Shuffle: what each fact asks, and what its taps do to the round.
   *   ask()  the turn { fact, level, values, answerTag, pictures, swaps }: six answers by tag, the tag whose
   *          number is the answer, a picture for each tag, and the three swaps (tagOrderAfter gives the order
   *          after any of them); the same turn again until it is answered; null once `count` are asked
   *   answer(fact, correct, found)  the fact is done: `correct` is easy mode's answer tap (ignored in hard mode,
   *          which has none) and `found` whether the last tap found the answer's tag. Returns
   *          { correct, found, asked, owed, done }, or null after the end or for a fact that is not the one asked.
   * The order of facts is Balloon pop's (missDeck): a wrong answer tap in easy mode books the fact to come back
   * two to four facts later, rested after two misses (question 7). A lost tag is never a miss, and hard mode
   * books none. `options.younger` (off by default, so the older game's draws are as they were) deals a plus or minus fact's six answers as tagYoungerChoices says. `options.level` is "easy" (the default) or "hard"; `options.picture` is hard mode's picture, one
   * of TAG_PICTURES or TAG_SURPRISE (the default). `stats` is a function returning the latest per-fact stats;
   * the run never writes progress (tagRecord says what the screen writes).
   */
  function tagRun(pool, stats, rng, options = {}, count = TAG_COUNT) {
    const level = options.level === "hard" ? "hard" : "easy";
    const picture = tagPictureChoice(options.picture);
    const deck = missDeck(pool, stats, rng, count);
    let turn = null, right = 0, found = 0;
    function ask() {
      if (deck.done || !pool.length) return null;
      if (turn) return turn;
      const fact = deck.next();
      const values = tagChoices(fact, rng, options.younger === true);
      const answerTag = values.indexOf(fact.answer);
      let pictures, noTrade = [];
      if (level === "easy") {
        pictures = tagStartPictures(rng);
        noTrade = TAG_BALLS.map((b) => pictures.indexOf(b));
      } else {
        const pic = picture === TAG_SURPRISE ? TAG_PICTURES[Math.floor(rng() * TAG_PICTURES.length)] : picture;
        pictures = Array(TAG_SPOTS).fill(pic);
      }
      turn = { fact, level, values, answerTag, pictures, swaps: tagSwaps(answerTag, rng, noTrade) };
      return turn;
    }
    function answer(fact, correct, wasFound) {
      if (deck.done || !turn || !fact || fact.key !== turn.fact.key) return null;
      const tapped = level === "easy" ? correct === true : null;
      turn = null;
      if (tapped) right++;
      if (wasFound === true) found++;
      deck.settle(fact, tapped !== false);   // only easy mode's wrong answer tap is a miss
      return { correct: tapped, found: wasFound === true, asked: deck.asked, owed: deck.owed, done: deck.done };
    }
    function current() {
      return { level, asked: deck.asked, total: count, right, found, owed: deck.owed, done: deck.done, turn };
    }
    return { ask, answer, current, get done() { return deck.done; }, get asked() { return deck.asked; }, get owed() { return deck.owed; } };
  }

  /**
   * What one tap writes (the plan's task 1.3 and its "What is saved" table). `tap` is { level, kind, fact,
   * correct, ms, given }: `kind` "answer" for easy mode's answer tap, "find" for the last tap on the art. Only
   * easy mode's answer tap writes anything, and it writes what a Balloon pop pick writes (question 12): the fact
   * record through recordAnswer with the time as measured (a pick gets no typing allowance), and a row for the
   * answer log with game "tags". Every other tap leaves `stats` as it was (the same object) and gives no row.
   * Returns { stats, row }; the screen saves the stats and appends the row (row is null for a plus or minus key,
   * which the log never holds).
   */
  function tagRecord(stats, tap, at = Date.now()) {
    if (!tap || tap.level !== "easy" || tap.kind !== "answer" || !tap.fact) return { stats, row: null };
    const { fact, correct, ms, given } = tap;
    return {
      stats: recordAnswer(stats, fact.key, correct === true, thinkingMs(ms, fact.answer, "pick"), at),
      row: logEntry({ at, key: fact.key, ok: correct === true, ms: Number.isFinite(ms) ? ms : null, given: Number.isInteger(given) ? given : null, via: "pick", game: "tags" })
    };
  }

  /**
   * A finished round's session (the plan's task 1.4): mode "tags", with `found` (tags found) and `level`, and no
   * average time. Easy: `correct` is the right answer taps. Hard: `correct` is 0, since there is no answer tap and
   * the round counts toward no table. `round` is tagRun's current(). Throws for a level or an operation that is not one.
   */
  function tagSessionEntry(tables, round, op, at = Date.now()) {
    screenRowOrThrow(op, "tagSessionEntry");   // named here, so an unknown operation's error says who was asked
    if (!round || !TAG_LEVELS.includes(round.level)) throw new Error("tagSessionEntry: " + shownValue(round && round.level) + " is not a level");
    const summary = { asked: round.asked, correct: round.level === "hard" ? 0 : round.right, avgMs: null };
    return sessionEntry("tags", tables, summary, op, { found: round.found, level: round.level }, at);
  }

  // ---------- Tag Shuffle's words ----------
  //
  // Every line a child reads or hears in the game, in one place (the plan's task 1.5), so
  // tests/tag-shuffle.test.js can hold each to the grade 3 lists. The words let past them (tag, swap, ready, the
  // picture names, and the dog's name) are named in that test for the owner. The dog's name comes from the
  // caller: the "leo" cap is the child's own dog.

  /** A picture's name in a sentence: "the tennis ball", or the dog's name for the dog's cap. */
  function tagPictureName(id, dog = "Leo") {
    return id === "leo" ? dog : "the " + ({ slide: "slide", tennis: "tennis ball", swing: "swing", balloon: "balloon", soccer: "soccer ball" })[id];
  }

  /**
   * The sign's line at a moment of a fact: "ask" (the caps show numbers), "right" or "miss" (easy mode's answer
   * tap), "watch" (the caps turn), "swap" (the tags move), "which" (the last tap), "found", and "lost". `ctx` is
   * { picture, dog, spot }: the picture the answer was under, for easy mode's "lost", and the spot it ended in (0 to
   * 5), for hard mode's "lost", where every picture is the same. The fact itself stays on the sign
   * above this line; easy mode's lines name the answer once the child has tapped it, and hard mode's never do.
   */
  function tagSign(moment, level, fact, ctx = {}) {
    const n = fact.answer;
    if (level === "hard") {
      return ({
        ask: "Find the answer. Then tap Ready and keep your eyes on it.",
        watch: "Watch the answer's tag.",
        swap: "Keep your eyes on it!",
        which: "Which tag has the answer?",
        found: "You found it!",
        // Named by its spot, as VoiceOver names the tags, so the line does not need sight ("The answer was here" did).
        lost: n + " was on the " + TAG_SPOT_NAMES[ctx.spot] + " tag. Next one!"
      })[moment];
    }
    return ({
      ask: "Tap the answer.",
      right: n + "! Now watch its tag.",
      miss: factShown(fact) + " is " + n + ". Watch its tag!",
      watch: "Watch its tag.",
      swap: "Keep your eyes on it!",
      which: "Which tag had " + n + "?",
      found: "You found it!",
      lost: n + " was on " + tagPictureName(ctx.picture, ctx.dog) + ". Next one!"
    })[moment];
  }
  const TAG_SIGN_MOMENTS = Object.freeze({
    easy: Object.freeze(["ask", "right", "miss", "watch", "swap", "which", "found", "lost"]),
    hard: Object.freeze(["ask", "watch", "swap", "which", "found", "lost"])
  });

  /**
   * Hard mode's results line, from the tags found: "You found 5 of 8." or "You found all 8!" (the drawings' second
   * check: "Keep going." read as a fail even at 8 of 8).
   */
  function tagFoundLine(found, total = TAG_COUNT) {
    return found === total ? "You found all " + total + "!" : "You found " + found + " of " + total + ".";
  }

  /**
   * Easy mode's stars, from the right answer taps of a round of TAG_COUNT (the owner's answer A, 2026-12-05): 8 is 3
   * stars, 7 is 2, 5 or 6 is 1, and fewer is none. A rule of this game's own: the usual stars (stars) would give
   * 7 of 8 one star, since 88% is under their 90%. Hard mode has no stars: it has no answer tap.
   */
  function tagStars(right) {
    return right >= 8 ? 3 : right === 7 ? 2 : right >= 5 ? 1 : 0;
  }

  /**
   * A Tag Shuffle session for home's Last time line: "7 of 8 right" (easy, the answer taps, as every game's) or
   * "5 of 8 tags found" (hard, which has no answer tap, so its 0 right would read as a fail).
   */
  function tagSessionWords(session) {
    if (session.level !== "hard") return session.correct + " of " + session.asked + " right";
    // A record that lost its count (strictSession drops a found it cannot read) still reads as a sentence.
    return Number.isInteger(session.found) ? session.found + " of " + session.asked + " tags found" : "a puzzle round";
  }

  /** The count over the street while the tags move: "Swap 1 of 3". */
  function tagSwapCount(step) { return "Swap " + step + " of " + TAG_SWAPS; }

  /**
   * One swap in words, for the sign under Less motion and Next swap and for VoiceOver's status line: "Swap 2 of 3:
   * the tennis ball and the balloon." (easy, by picture) or "Swap 2 of 3: top right and bottom middle." (hard, by
   * spot, since every picture is the same). `pair` is the swap's two spots; `pictures` the turn's pictures by tag;
   * `order` the tags by spot before this swap (tagOrderAfter).
   */
  function tagSwapSaid(step, level, pair, pictures, order, dog = "Leo") {
    const [p, q] = pair;
    const names = level === "hard" ? [TAG_SPOT_NAMES[p], TAG_SPOT_NAMES[q]] : [pictures[order[p]], pictures[order[q]]].map((id) => tagPictureName(id, dog));
    return tagSwapCount(step) + ": " + names[0] + " and " + names[1] + ".";
  }

  /**
   * A tag button's name for VoiceOver: "Tag 2, 48" while the caps show numbers; then "Tag 2, swing" (easy) or
   * "Tag 2, top middle, Leo" (hard). `spot` counts from 0; the name counts from 1, as the keys 1 to 6 do. `face`
   * is the number or the picture id the cap shows.
   */
  function tagButtonName(spot, level, face, dog = "Leo") {
    const where = "Tag " + (spot + 1) + ", ";
    if (typeof face === "number") return where + face;
    const pic = tagPictureName(face, dog).replace(/^the /, "");
    return level === "hard" ? where + TAG_SPOT_NAMES[spot] + ", " + pic : where + pic;
  }

  /** The question in words, for VoiceOver, never a symbol: "What is 6 times 8? Tap the answer." in easy mode. */
  function tagQuestionSaid(level, fact) {
    return "What is " + factSaid(fact) + "? " + tagSign("ask", level, fact);
  }

  // The fixed words: the two buttons, the results page's tiles and hard mode's line, and the page before's
  // switches with this game's words (question 10: the page cannot tell whether VoiceOver is on, so Next swap's
  // words suggest it).
  const TAG_WORDS = Object.freeze({
    ready: "Ready",
    nextSwap: "Next swap",
    rightTile: "Answers right",
    foundTile: "Tags found",
    hardNote: "A puzzle round: it does not count for your tables.",
    easyName: "Easy",
    easyHint: "Tap the answer, then watch its tag.",
    hardName: "Hard",
    hardHint: "Find the answer in your head. All six pictures are the same.",
    surprise: "Surprise me",
    levelRow: "Which game",                          // the page before's rows (task 2.2)
    pictureRow: "Picture",
    pictureHint: "Surprise me picks a new one each time.",
    turnRow: "Show pictures",                        // when hard mode's tags turn over ("turn" is off the grade 3 lists)
    turnHint: "Ready lets you pick when.",
    start: "Start",
    nextSwapHint: "Tap Next swap for each swap. Good with VoiceOver.",
    lessMotionHint: "The two tags that will swap get a ring. Then they jump in one go."
  });

  // ---------- end of Tag Shuffle ----------

  // ---------- Diplomas ----------
  //
  // Two fixed tests, the lengths children know from timestables.com: the
  // little diploma (tables 1 to 5 and 10) and the big one (1 to 12). Every
  // question right, inside the time, earns it. The multiplier range and
  // flips follow the settings and are recorded, so the certificate can say
  // what was tested. A second pass only replaces the record when it asked
  // more (a wider range, or Mixed order), or asked as much and was faster
  // (diplomaOrder), so a quicker pass on an easier test never takes the
  // place of a harder one on the certificate.

  const DIPLOMAS = Object.freeze([
    Object.freeze({ id: "little", label: "Little diploma", tables: Object.freeze([1, 2, 3, 4, 5, 10]), questions: 30, seconds: 360 }),
    Object.freeze({ id: "big", label: "Big diploma", tables: Object.freeze(rangeList(1, 12)), questions: 40, seconds: 480 })
  ]);
  // The division diplomas: the same tables, lengths, and limits, and their own ids, so a diploma link names its
  // operation by itself. Kept apart from DIPLOMAS, which the page before division lists as the diplomas, so that page
  // never shows a division diploma worded as times tables (see the top of the file).
  const DIVISION_DIPLOMAS = Object.freeze(DIPLOMAS.map((d) => Object.freeze(Object.assign({}, d, { id: d.id + "-div", label: d.label.replace("diploma", "division diploma"), op: "div" }))));

  // How long a diploma allows, as a factor of its standard time: a setting for a grown-up (decided by the owner,
  // 2026-11-17, plans/164-learning-review-response.md, decision 3) for a child who needs extended time, as a test
  // accommodation allows. The certificate prints the time taken, as it always has, and says nothing about the setting.
  const DIPLOMA_TIMES = Object.freeze([
    Object.freeze({ factor: 1, label: "Standard" }),
    Object.freeze({ factor: 1.5, label: "1.5 times" }),
    Object.freeze({ factor: 2, label: "2 times" })
  ]);

  /** The seconds diploma `spec` allows with `settings`' extra time (diplomaTime), rounded to whole seconds. */
  function diplomaSeconds(spec, settings) {
    const factor = normalizeSettings(settings).diplomaTime || 1;
    return Math.round(spec.seconds * factor);
  }

  /** "6 minutes", "7 minutes 30 seconds", "1 minute": a time allowed, in words. */
  function minutesText(seconds) {
    const m = Math.floor(seconds / 60), sec = seconds % 60;
    const mins = m + (m === 1 ? " minute" : " minutes");
    return sec ? mins + " " + sec + " seconds" : mins;
  }

  function diplomaSpec(id) {
    return DIPLOMAS.find((d) => d.id === id) || null;
  }

  const NO_DIPLOMAS = Object.freeze([]);

  /** The two diplomas of an operation: the times pair, or the division pair (the row's `diplomas`). None for an operation the core does not know. */
  function diplomasFor(op = "mul") {
    const row = screenRow(op);
    return row ? row.diplomas() : NO_DIPLOMAS;
  }

  /** The diploma with this id, of either operation, or null. */
  function diplomaSpecFor(id) {
    return diplomaSpec(id) || DIVISION_DIPLOMAS.find((d) => d.id === id) || null;
  }

  /** The diploma's questions, of its own operation, dealt in rounds so no fact repeats before the pool is used up. */
  function diplomaQuestions(spec, settings, rng) {
    return deal(questionPool(spec.tables, settings, spec.op || "mul"), spec.questions, rng);
  }

  /**
   * Earned when every question was asked, every one was right, and the clock had time left. `seconds` is the time
   * allowed (diplomaSeconds, with any extra time); without it, the diploma's standard time.
   */
  function diplomaPassed(spec, summary, ms, seconds = spec.seconds) {
    return summary.asked === spec.questions && summary.correct === spec.questions && Number.isFinite(ms) && ms <= seconds * 1000;
  }

  /**
   * What a finished diploma run says on its end screen, one outcome each, so a fail never reads as a pass (the
   * full-app critique of 2026-11-17, R3: a run that timed out after 3 right answers said "Every one right." over
   * three gold stars). Returns { earned, title, lead, note }: `earned` is whether to show the stars and the green
   * note at all; `note` is the line under the numbers for a fail ("" for none), and null for a pass, whose note
   * holds the time and is the screen's to write.
   *   passed                 "Little diploma earned", "You got the Little diploma!"
   *   the clock ran out      "Time's up", "Time ran out. You answered 3 of 30."
   *   all asked, all right,  "Time's up", "Every one right, but the clock ran out first."
   *     but past the time
   *   one or two missed      "Not this time", "So close! 29 of 30 right. Every one has to be right."
   *   more missed            "Not this time", "You got 20 of 30 right. Every one has to be right for the diploma."
   */
  function diplomaOutcome(spec, summary, passed) {
    const of = " of " + spec.questions;
    if (passed) return { earned: true, title: spec.label + " earned", lead: "You got the " + spec.label + "!", note: null };
    if (summary.asked < spec.questions) {
      return { earned: false, title: "Time's up", lead: "Time ran out. You answered " + summary.asked + of + ".", note: "Everything you answered still counts as practice." };
    }
    if (summary.correct === summary.asked) return { earned: false, title: "Time's up", lead: "Every one right, but the clock ran out first.", note: "" };
    const near = spec.questions - summary.correct <= 2;
    return {
      earned: false, title: "Not this time",
      lead: near ? "So close! " + summary.correct + of + " right. Every one has to be right."
        : "You got " + summary.correct + of + " right. Every one has to be right for the diploma.",
      note: "The missed ones will come up in practice."
    };
  }

  // Shown under the question from a diploma run's first miss to its end, and said once (the full-app critique's R21;
  // plans/184-critique-round-two.md, decision 2). It does not offer Quit: the rest of the run is good practice.
  const DIPLOMA_LOST_LINE = "This try won't earn the diploma. Keep going: it all counts as practice.";

  /**
   * What a finished Review says. Review asks each fact until it is right, so the count that matters is facts fixed,
   * not answers given (the critique's R11: two facts fixed in three answers read "Right 2 / 3" over hollow stars).
   * `results` are the round's answers in order (resultEntry). Returns { fixed, total, lead, stars }: the facts that
   * were answered right at least once, as their right answers' rows, in the order first fixed; how many facts were
   * asked; "You fixed 2 of 2 facts."; and 3 stars when every fact asked was fixed, else 2 for most, 1 for some, 0
   * for none.
   */
  function reviewOutcome(results) {
    const asked = new Set();
    const fixed = [];
    const done = new Set();
    for (const r of results || []) {
      asked.add(r.key);
      if (r.correct && !done.has(r.key)) { done.add(r.key); fixed.push(r); }
    }
    const total = asked.size;
    const n = fixed.length;
    const stars = !total || !n ? 0 : n === total ? 3 : n * 2 > total ? 2 : 1;
    return { fixed, total, lead: "You fixed " + n + " of " + total + (total === 1 ? " fact." : " facts."), stars };
  }

  /**
   * What a finished Learn check says (the same critique, R3: every fail was titled "Almost" over gold stars, and
   * nothing said the table was not earned). `tableName` is the table as the screen names it ("the 7s", "dividing
   * by 7"). Returns { passed, near, title, lead }: title and lead are null for a pass, which keeps the screen's own
   * ("The 7s are yours", "Every one right."). One or two missed is near: "Almost", and what is still needed. More
   * is "Not yet", and the way back to the start of the table.
   */
  function learnCheckOutcome(summary, tableName) {
    const passed = summary.asked > 0 && summary.correct === summary.asked;
    if (passed) return { passed: true, near: false, title: null, lead: null };
    const got = "You got " + summary.correct + " of " + summary.asked + ". ";
    const near = summary.asked - summary.correct <= 2;
    return near
      ? { passed: false, near: true, title: "Almost", lead: got + "You need all " + summary.asked + " to earn " + tableName + "." }
      : { passed: false, near: false, title: "Not yet", lead: got + "Learn " + tableName + " again from In order." };
  }

  /**
   * How much a pass of diploma `id` asked: the size of the pool its range and
   * Mixed order dealt from, so Mixed order counts only where it adds facts
   * (the big diploma at 1 to 12 asks the same 144 either way). For an id
   * this version does not know, the width of the range. A pass record has the
   * settings' from, to, and flip, so questionPool reads it as it is.
   */
  function diplomaReach(rec, id) {
    const spec = diplomaSpecFor(id);
    return spec ? questionPool(spec.tables, rec, spec.op || "mul").length
      : num(rec.to) - num(rec.from) + 1;
  }

  /**
   * Which of two passes of diploma `id` stands, as a number (above 0 keeps
   * `a`): the one that asked more, then the faster, then the earlier. Used
   * by markDiploma and by the merge, so two devices keep the same pass
   * whichever order they meet in (Issue #56, B4: a faster pass at 1 to 10
   * replaced one at 1 to 12 in mixed order, and the certificate printed the
   * easier test).
   */
  function diplomaOrder(a, b, id) {
    return diplomaReach(a, id) - diplomaReach(b, id) || num(b.ms) - num(a.ms) || num(b.at) - num(a.at);
  }

  /**
   * A new progress object with the diploma recorded: when, the range and
   * flips tested, and the time taken. A pass that does not beat the one on
   * record (diplomaOrder) changes nothing. A division diploma (by its id)
   * records flip false, since division has no Mixed order (flipFor). Does
   * not mutate.
   */
  function markDiploma(progress, id, settings, ms, at = Date.now()) {
    const prev = diploma(progress, id);
    const s = normalizeSettings(settings);
    const spec = diplomaSpecFor(id);
    const rec = { at, from: s.from, to: s.to, flip: flipFor(s, spec && spec.op), ms };
    if (prev && diplomaOrder(rec, prev, id) <= 0) return progress;
    const diplomas = Object.assign({}, progress.diplomas || {}, { [id]: rec });
    return Object.assign({}, progress, { diplomas });
  }

  /** The record for an earned diploma, or null. */
  function diploma(progress, id) {
    return (progress && progress.diplomas && progress.diplomas[id]) || null;
  }

  // ---------- Learn a table ----------
  //
  // The five-stage path for one table, on one screen: see it, fill it in
  // order, match questions to answers, fill it shuffled, then the check.
  // No flips here; this path is about one table read one way.

  const LEARN_STAGES = Object.freeze([
    Object.freeze({ id: "see", label: "See it" }),
    Object.freeze({ id: "order", label: "In order" }),
    Object.freeze({ id: "match", label: "Match" }),
    Object.freeze({ id: "mixed", label: "Mixed up" }),
    Object.freeze({ id: "check", label: "Check" })
  ]);
  const LEARN_CHECK_COUNT = 24;   // the same length as the per-table check children know

  /** One table's facts in order, table × from up to table × to; or, for `op` "div", table × from ÷ table up to table × to ÷ table. None for an operation the core does not know. */
  function tableFacts(table, settings, op = "mul") {
    const row = screenRow(op);
    if (!row) return [];
    const s = normalizeSettings(settings);
    return row.pool([table], s.from, s.to);
  }

  /** The questions in order and their answers shuffled, for tap-to-match. Both lists are empty for an operation the core does not know. */
  function matchPairs(table, settings, rng, op = "mul") {
    const questions = tableFacts(table, settings, op);
    return { questions, answers: shuffle(questions.map((f) => f.answer), rng) };
  }

  /**
   * A run through a list of facts where a miss sends the fact to the back of
   * the line, so the run ends only once every fact has been answered right.
   * current() is the fact to ask, or null when done; answer(correct) records
   * the result and moves on. `asked` and `total` feed a progress count, and
   * `total` grows with each miss.
   */
  function learnRun(list) {
    const queue = list.slice();
    let i = 0;
    return {
      get done() { return i >= queue.length; },
      get asked() { return i; },
      get total() { return queue.length; },
      current() { return i < queue.length ? queue[i] : null; },
      answer(correct) {
        if (i >= queue.length) return;
        if (!correct) queue.push(queue[i]);
        i++;
      }
    };
  }

  /** A new progress object with `table` marked learned for this range, under "7" for times tables and "÷7" for division (opKey). Throws for an operation the core does not know: its tick would be the times table's. Does not mutate. */
  function markLearned(progress, table, settings, at = Date.now(), op = "mul") {
    const key = screenRowOrThrow(op, "markLearned").prefix + String(table);
    const s = normalizeSettings(settings);
    const learned = Object.assign({}, progress.learned || {}, { [key]: { at, from: s.from, to: s.to } });
    return Object.assign({}, progress, { learned });
  }

  /** True when `table` has its Learn tick in this operation. Throws for an operation the core does not know, whatever the record holds: it would read the times table's tick. */
  function isLearned(progress, table, op = "mul") {
    const key = screenRowOrThrow(op, "isLearned").prefix + String(table);
    return Boolean(progress && progress.learned && progress.learned[key]);
  }

  // ---------- Memory match ----------
  //
  // Cards face down in two decks, questions above answers. A turn is one
  // card from each deck, in either order: a pair stays up, and two cards
  // that are not a pair stay up too, until the child turns a new card, so
  // nothing is ever timed. The facts come from pickNext, like practice, one
  // per answer, so every answer card has exactly one partner. Many pairs in
  // a memory game are found by luck, so only a pair that shows recall is
  // written as a right answer: the second card was seen in an earlier turn,
  // neither card was part of a wrong try on a seen card, earlier wrong pairs
  // had not left either card only one card to go with (elimination, with no
  // math), and three or more pairs were left. Every other pair is written
  // as "met" (recordMet), which no amount of luck can turn into "known". A
  // wrong pair is never written, since a slip of position looks the same as
  // a math error. Everything here is pure, so the screen only draws, speaks,
  // and saves what an event says.

  const MEMORY_PAIRS = 6;          // six question cards over six answer cards
  const MEMORY_MIN_PAIRS = 3;      // fewer different answers than this: no board, since two pairs leave nothing to remember
  const MEMORY_COUNTS_FROM = 3;    // a pair can be a right answer only while this many pairs were left (the last two are forced or a coin flip)
  const MEMORY_OPTIONS_FROM = 2;   // ...and only while each card still had this many cards it could go with, after wrong pairs (one left: elimination)
  const MEMORY_LETTERS = "ABCDEFGHIJKL";   // questions first, then answers, in reading order
  const MEMORY_HELP = "Each card has a letter. Tab or the arrow keys move between cards. Enter or Space turns one over.";

  /**
   * Up to `pairs` facts for a board, every answer different, so 2 × 6 and
   * 3 × 4 (both 12) never share one, and with Mixed order neither do 4 × 7
   * and 7 × 4. When the pool holds three or more known facts, one of them
   * comes first, a sure thing (the dog game's rule); the rest are pickNext,
   * the same weighting as practice. Fewer than `pairs` when the pool has
   * fewer different answers. Does not mutate.
   */
  function memoryFacts(pool, stats, rng, pairs = MEMORY_PAIRS) {
    const out = [];
    let rest = pool.slice();
    const take = (f) => { out.push(f); rest = rest.filter((c) => c.answer !== f.answer); };
    const sure = pool.filter((f) => { const l = factLevel(stats[f.key]); return l === "known" || l === "fast"; });
    if (sure.length >= 3 && pairs > 0) take(sure[Math.floor(rng() * sure.length)]);
    while (out.length < pairs && rest.length) take(pickNext(rest, stats, rng, null));
    return out;
  }

  /**
   * Whether only a wider range can give Memory match its board: with every table from 1 to 12 picked, this range still has
   * too few different answers. So it is in division, where the answers are the range, and in times tables when the range
   * is 0 alone, where every answer is 0. Asked by the app's own card, which says where to go (app.js, stuckWays).
   */
  function memoryNeedsRange(settings, op) {
    return new Set(questionPool(rangeList(1, 12), settings, op === "div" ? "div" : "mul").map((f) => f.answer)).size < MEMORY_MIN_PAIRS;
  }

  /**
   * A new board for `list` (from memoryFacts): the question cards shuffled,
   * then the answer cards shuffled on their own, lettered in that order
   * (A to F, then G to L, for six pairs), all face down. A card is
   * { letter, deck: "q" | "a", key, a, b, answer, partner (the other card's
   * index), seen (face up in an earlier turn), tried (in a wrong pair whose
   * second card had been seen), matched }. The state is plain data and is
   * never changed in place: `first` is the card up this turn, `waiting` a
   * wrong pair still face up, `ruled` every wrong pair so far (for the
   * "forced" rule), `turns` counts second cards (never shown).
   */
  function memoryStart(list, rng) {
    const n = list.length;
    const card = (f, deck, i) => copyFact(f, { letter: MEMORY_LETTERS[i], deck, partner: -1, seen: false, tried: false, matched: false });
    const cards = shuffle(list, rng).map((f, i) => card(f, "q", i)).concat(shuffle(list, rng).map((f, i) => card(f, "a", n + i)));
    for (const c of cards) c.partner = cards.findIndex((d) => d.deck !== c.deck && d.key === c.key);
    return { cards, pairs: n, first: null, waiting: null, found: 0, turns: 0, ruled: [], done: false };   // turns, and the events' turnedBack and onPurpose, are for the tests (D18)
  }

  /**
   * The cards card `i` could still pair with: unmatched cards in the other
   * deck that no wrong pair on this board has ruled out with it. Fewer than
   * MEMORY_OPTIONS_FROM means a pair was all but forced by elimination.
   */
  function memoryOptions(state, i) {
    const c = state.cards[i];
    const ruledOut = (j) => state.ruled.some(([x, y]) => (x === i && y === j) || (x === j && y === i));
    return state.cards.filter((d, j) => d.deck !== c.deck && !d.matched && !ruledOut(j)).length;
  }

  /** A new card list with `patch` applied to card `i` only. */
  function memoryPut(cards, i, patch) {
    return cards.map((c, j) => (j === i ? Object.assign({}, c, patch) : c));
  }

  /**
   * One pick on card `i`: { state, event }. Every pick that changes nothing
   * returns the same state object. Events:
   *   first   a card turned up to start a turn (`turnedBack`: the cards of a
   *           wrong pair this one pick also turned back down; just the
   *           second, when the pick was the pair's first card again)
   *   pair    the second card is the first one's partner: `how` is the
   *           credit ("remembered", "firstLook", "retry", "forced", "end"), `record`
   *           what to write ("answer" for remembered, else "met"), `seen`
   *           whether the second card was seen before, `tried` whether
   *           either card was tried
   *   wrong   the second card is not the partner: both wait face up;
   *           `onPurpose` when it had been seen, which marks both tried
   *   deck    a second card from the same deck as the first: nothing turns
   *   up, matched, none   the card up this turn or a wrong pair's second
   *           card, a matched card, or a bad index or a finished board:
   *           nothing happens
   */
  function memoryPick(state, i) {
    const same = (event) => ({ state, event });
    const card = state.cards[i];
    if (!card || state.done) return same({ type: "none", i });
    if (card.matched) return same({ type: "matched", i });
    let s = state;
    let turnedBack = null;
    if (s.waiting) {
      // A wrong pair's second card does nothing, so a double tap on it never hides the pair before the child has looked.
      if (i === s.waiting[1]) return same({ type: "up", i });
      // Its first card, tapped again, is tried with another card: it stays up and its partner turns back. Any other
      // card turns the pair back and starts a new turn, in one pick.
      turnedBack = i === s.waiting[0] ? [s.waiting[1]] : s.waiting;
      s = Object.assign({}, s, { waiting: null });
    }
    if (s.first === i) return same({ type: "up", i });
    if (s.first === null) {
      return { state: Object.assign({}, s, { first: i, cards: memoryPut(s.cards, i, { seen: true }) }), event: { type: "first", i, turnedBack } };
    }
    const f = s.cards[s.first];
    if (f.deck === card.deck) return same({ type: "deck", i, deck: card.deck });
    const seen = card.seen;   // seen in an earlier turn: read before this pick marks it
    const tried = f.tried || card.tried;
    const left = s.pairs - s.found;
    const turns = s.turns + 1;
    if (f.key === card.key) {
      // Forced: wrong pairs had already ruled out all but a couple of cards for one of the two, so the pair could be
      // found by elimination with no math (wrong pairs with a new card cost nothing, so they are no evidence either).
      const forced = memoryOptions(s, s.first) < MEMORY_OPTIONS_FROM || memoryOptions(s, i) < MEMORY_OPTIONS_FROM;
      const how = left < MEMORY_COUNTS_FROM ? "end" : !seen ? "firstLook" : tried ? "retry" : forced ? "forced" : "remembered";
      const found = s.found + 1;
      const cards = memoryPut(memoryPut(s.cards, i, { seen: true, matched: true }), s.first, { matched: true });
      const done = found === s.pairs;
      return {
        state: Object.assign({}, s, { cards, first: null, found, turns, done }),
        event: { type: "pair", ids: [s.first, i], key: card.key, how, record: how === "remembered" ? "answer" : "met", seen, tried }
      };
    }
    // Going to a seen card that turns out wrong is a try: both cards' later pair is no longer evidence of recall.
    const mark = seen ? { tried: true } : {};
    const cards = memoryPut(memoryPut(s.cards, i, Object.assign({ seen: true }, mark)), s.first, mark);
    return {
      state: Object.assign({}, s, { cards, first: null, waiting: [s.first, i], turns, ruled: s.ruled.concat([[s.first, i]]) }),
      event: { type: "wrong", ids: [s.first, i], onPurpose: seen, firstMiss: s.ruled.length === 0 }
    };
  }

  /** "down", "up" (turned this turn), "waiting" (a wrong pair still up), or "matched" for card `i`. */
  function memoryFace(state, i) {
    const c = state.cards[i];
    if (c.matched) return "matched";
    if (state.waiting && state.waiting.includes(i)) return "waiting";
    return state.first === i ? "up" : "down";
  }

  /**
   * A fact met in a game without showing recall: seen and right go up by
   * one, so seen minus right (the miss term in weight) does not move, and
   * the streak, best, and last time stay as they were. A met fact keeps its
   * level and weight; a brand-new one becomes "learning", as after a first
   * answer in practice. Under a plus or minus key the times are nothing, as
   * recordAnswer leaves them, even in a record that came with one. Does not
   * mutate.
   */
  function recordMet(stats, key, at = Date.now()) {
    const p = stats[key] || emptyStat();
    return Object.assign({}, stats, { [key]: Object.assign({}, p, { seen: p.seen + 1, right: p.right + 1, lastAt: at }, keyTimed(key) ? {} : { best: null, lastMs: null }) });
  }

  /**
   * A right answer with no time (a game that shows recall but cannot time
   * it fairly): seen, right, and the streak go up, and best and the last
   * time stay. After a miss it also clears the stored time, which came from
   * the miss (or from before it): "fast" reads that time, and a quick wrong
   * tap followed by untimed right answers must never read as fast. Does not
   * mutate.
   */
  function recordUntimed(stats, key, at = Date.now()) {
    const prev = stats[key];
    const next = recordAnswer(stats, key, true, null, at);
    return !prev || prev.streak > 0 ? next : withoutTime(next, key);
  }

  /** A new stats object with `key`'s last time cleared, so its level reads known at most, never fast. Does not mutate. */
  function withoutTime(stats, key) {
    return Object.assign({}, stats, { [key]: Object.assign({}, stats[key], { lastMs: null }) });
  }

  /**
   * The stats after one memory match event, the only place the game writes
   * them: a remembered pair is an untimed right answer (recordUntimed), any
   * other pair is met, and anything else returns `stats` itself.
   */
  function memoryRecord(stats, event, at = Date.now()) {
    if (!event || event.type !== "pair") return stats;
    if (event.record !== "answer") return recordMet(stats, event.key, at);
    return recordUntimed(stats, event.key, at);
  }

  /** A card's face in words for speech: "7 times 8", "28 divided by 4", or "56". */
  function memorySpoken(c) { return c.deck === "q" ? factSaid(c) : String(c.answer); }

  /** A card's face as shown: "7 × 8", "28 ÷ 4", or "56". */
  function memoryShown(c) { return c.deck === "q" ? factShown(c) : String(c.answer); }

  /**
   * The accessible name for card `i` as it is now. Always "Card" and its
   * letter first, then the state in words; a face-down card never names
   * its face, whether or not it was seen before.
   */
  function memoryCardName(state, i) {
    const c = state.cards[i];
    const head = "Card " + c.letter + ", ";
    const face = memoryFace(state, i);
    if (face === "down") return head + (c.deck === "q" ? "question" : "answer") + ", face down";
    if (face === "matched") {
      const p = state.cards[c.partner];
      return c.deck === "q"
        ? head + memorySpoken(c) + " is " + c.answer + ", matched with card " + p.letter
        : head + c.answer + ", matched with card " + p.letter + ", " + memorySpoken(p);
    }
    return head + memorySpoken(c) + (face === "waiting" ? ", not a pair" : "");
  }

  /**
   * Pairs to go, the cards up now (ids), and the face-down letters in each
   * deck, for "Which cards are left?".
   */
  function memoryLeft(state) {
    const up = [];
    const questions = [];
    const answers = [];
    state.cards.forEach((c, i) => {
      const face = memoryFace(state, i);
      if (face === "up" || face === "waiting") up.push(i);
      else if (face === "down") (c.deck === "q" ? questions : answers).push(c.letter);
    });
    return { pairs: state.pairs - state.found, up, questions, answers };
  }

  /**
   * Cards' first line on the younger side (Issue #329, task 2.3): "Questions A to D, answers E to H." Eight words,
   * a letter counted as one, where memoryLine's start is about 50 with the keyboard help in it. The keyboard help
   * (MEMORY_HELP) stays in the hidden paragraph on the page, so a keyboard user still finds it, and the letters
   * stay, so every card can still be named. The older Memory match keeps memoryLine's whole line.
   */
  function pmCardsStartSaid(state) {
    const n = state.pairs;
    const range = (from) => MEMORY_LETTERS[from] + " to " + MEMORY_LETTERS[from + n - 1];
    return "Questions " + range(0) + ", answers " + range(n) + ".";
  }

  /**
   * What to show and say after an event, as { shown, said, tone }, with
   * tone "good" for a pair and "plain" otherwise (never red: a wrong pair
   * costs nothing). `state` is the state after the event. Also takes
   * { type: "start" } and { type: "left" }. Null for a pick that changes
   * nothing (a face-up or matched card), so a double tap never replaces
   * the praise. A wrong pair never gives the right answer away, so a later
   * pair stays real recall. Said text uses words ("times"), never "×".
   */
  function memoryLine(state, event) {
    const cards = state.cards;
    const togo = (n) => n + (n === 1 ? " pair" : " pairs") + " to go.";
    if (event.type === "start") {
      const n = state.pairs;
      const range = (from) => MEMORY_LETTERS[from] + " to " + MEMORY_LETTERS[from + n - 1];
      return {
        shown: "Turn a card. Work out what goes with it, then find it.",
        said: n + " question cards, " + range(0) + ", and " + n + " answer cards, " + range(n) + ", all face down. " + MEMORY_HELP + " Turn a card, work out what goes with it, then find it.",
        tone: "plain"
      };
    }
    if (event.type === "left") {
      const l = memoryLeft(state);
      const parts = (form) => {
        const out = [togo(l.pairs)];
        // Each card up already holds a comma ("card A, 7 × 8"), so two are joined with a semicolon.
        if (l.up.length) out.push("Up now: " + l.up.map((i) => "card " + cards[i].letter + ", " + form(cards[i])).join("; ") + ".");
        const down = [];
        if (l.questions.length) down.push((l.questions.length === 1 ? "question " : "questions ") + tablesLabel(l.questions));
        if (l.answers.length) down.push((l.answers.length === 1 ? "answer " : "answers ") + tablesLabel(l.answers));
        if (down.length) out.push("Face down: " + down.join("; ") + ".");
        return out.join(" ");
      };
      return { shown: parts(memoryShown), said: parts(memorySpoken), tone: "plain" };
    }
    if (event.type === "first") {
      const c = cards[event.i];
      const other = c.deck === "q" ? "answer" : "question";
      return {
        shown: memoryShown(c) + ". Now find its " + other + ".",
        said: "Card " + c.letter + ": " + memorySpoken(c) + ". Find its " + other + ".",
        tone: "plain"
      };
    }
    if (event.type === "deck") {
      const c = cards[event.i];
      const kind = c.deck === "q" ? "a question" : "an answer";
      const turn = c.deck === "q" ? "an answer" : "a question";
      return {
        shown: "That is " + kind + " too. Turn " + turn + " card.",
        said: "Card " + c.letter + " is " + kind + " too. Turn " + turn + " card.",
        tone: "plain"
      };
    }
    if (event.type === "pair" || event.type === "wrong") {
      const [x, y] = event.ids.map((i) => cards[i]);
      const q = x.deck === "q" ? x : y;
      const ans = x.deck === "q" ? y : x;
      const opening = "Card " + y.letter + ": " + memorySpoken(y) + ". ";
      if (event.type === "wrong") {
        return {
          shown: memoryShown(q) + " is not " + ans.answer + ". Have a good look, then turn a new card.",
          said: opening + memorySpoken(q) + " is not " + ans.answer + "." + (event.firstMiss ? " Both stay up until you turn a new card." : ""),
          tone: "plain"
        };
      }
      // Praise says what the child did, by the plain rule (was the second card seen before?), not by the credit rule.
      const praise = state.done ? "The last pair!" : event.seen && event.tried ? "There it is!" : event.seen ? "You remembered!" : "Found it!";
      return {
        shown: praise + " " + memoryShown(q) + " = " + q.answer,
        // After the last pair the screen moves focus to its "All 6 pairs found!" heading, so the count is not said twice.
        said: opening + praise + " " + memorySpoken(q) + " is " + q.answer + "." + (state.done ? "" : " " + togo(state.pairs - state.found)),
        tone: "good"
      };
    }
    return null;
  }

  /**
   * The card to focus for a key press on card `i`, with `cols` cards to a
   * row in each deck: Left and Right go to the previous or next card in
   * play in letter order, across both decks; Up and Down to the nearest
   * card in play straight above or below, crossing between decks and
   * skipping matched cards and short rows; Home and End to the first and
   * last card in play. `i` itself at an edge (or from a matched card with
   * nowhere to go); null for any other key.
   */
  function memoryMove(state, i, key, cols) {
    const n = state.pairs;
    const inPlay = (j) => j >= 0 && j < state.cards.length && !state.cards[j].matched;
    const live = state.cards.map((_, j) => j).filter(inPlay);
    if (key === "ArrowRight") { const j = live.find((x) => x > i); return j === undefined ? i : j; }
    if (key === "ArrowLeft") { const j = live.filter((x) => x < i).pop(); return j === undefined ? i : j; }
    if (key === "Home") return live.length ? live[0] : i;
    if (key === "End") return live.length ? live[live.length - 1] : i;
    if (key !== "ArrowUp" && key !== "ArrowDown") return null;
    // The board as rows of card ids: each deck cut into rows of `cols`, the question rows first.
    const w = Number.isInteger(cols) && cols > 0 ? cols : n;
    const rows = [];
    for (const start of [0, n]) for (let r = start; r < start + n; r += w) rows.push(rangeList(r, Math.min(r + w, start + n) - 1));
    const row = rows.findIndex((r) => r.includes(i));
    const col = rows[row].indexOf(i);
    const step = key === "ArrowUp" ? -1 : 1;
    for (let r = row + step; r >= 0 && r < rows.length; r += step) {
      if (inPlay(rows[r][col])) return rows[r][col];
    }
    return i;
  }

  /**
   * The finished board in the shape endSession takes (asked, correct, and
   * no time), plus the board's facts in table order for the end's list.
   * asked and correct are the pairs: only finished boards are saved.
   */
  function memorySummary(state) {
    const facts = state.cards.filter((c) => c.deck === "q").map((c) => copyFact(c)).sort(compareFacts);
    return { asked: state.pairs, correct: state.found, avgMs: null, facts };
  }

  // ---------- Leo's trail puzzle ----------
  //
  // (Issue #106, plans/106-leo-trail.md.) Number facts laid out like a
  // crossword: each fact reads across or down as "a × b = c" or "a ÷ b = c",
  // one number or sign per square, and facts share a number where they
  // cross. Some numbers are given and the rest are empty. The facts are also
  // a route through the neighborhood: the dog waits at its start, the errand
  // (a ball, a friend, the ice cream cart) waits past its end, and each fact
  // finished along the way opens another stretch for the dog to run.
  //
  // The shapes are drawn by hand (TRAIL_SHAPES), because a route has to make
  // sense on a map; the numbers, the signs, and which numbers are empty are
  // made fresh for every puzzle from the picked tables (trailBuild). Every
  // puzzle can be solved one fact at a time, always finishing a fact that
  // has exactly one empty box (trailSolvable), so there is exactly one
  // answer and a child never has to guess. × and ÷ are mixed in every
  // puzzle (decided with the user, 2026-11-08), and × facts take the table
  // in either place, so the trail is the same game whichever of Times tables
  // or Division the home screen shows (trailFacts).
  //
  // Squares are named "r,c" (row, column). Every fact starts on an even row
  // and column and is five squares long, so numbers sit on even squares and
  // signs on odd ones, and two facts can cross only on a number.

  const TRAIL_SIZES = Object.freeze([
    Object.freeze({ id: "short", label: "Short", facts: 3, blanks: 3, minEach: 1 }),
    Object.freeze({ id: "long", label: "Long", facts: 7, blanks: 7, minEach: 2 })
  ]);
  const TRAIL_SHOW_ME_AFTER = 2;     // wrong numbers in one box before Show me is offered
  const TRAIL_NODE_LIMIT = 20000;    // search steps for one shape at one tier before trying the next
  const TRAIL_BLANK_TRIES = 60;      // random tries at a full set of empty boxes before keeping the best found

  // The errands, in the order they take turns (settings.trailErrand). Words only: the page draws them.
  const TRAIL_ERRANDS = Object.freeze([
    Object.freeze({ id: "ball", label: "the ball" }),
    Object.freeze({ id: "friend", label: "a friend" }),
    Object.freeze({ id: "icecream", label: "the ice cream cart" })
  ]);

  /*
   * The shapes. Each fact is { dir, r, c }: "across" or "down" from row r,
   * column c. `route` is the facts the dog runs along, in order; the facts
   * not in it are side streets, still to be finished before the end.
   * `start` is the number square the dog waits on, `end` the last square of
   * the route, and `goal` an empty square in line with `end` where the
   * errand waits. Checked by tests/trail.test.js: inside the grid, crossing
   * only on numbers, never touching another fact except where they cross,
   * a route that joins up, and a goal with nothing between it and `end`.
   */
  const TRAIL_SHAPES = Object.freeze([
    // Short: three facts, 5 by 5 or 5 by 7.
    { id: "around-the-block", size: "short", rows: 5, cols: 5,
      facts: [{ dir: "across", r: 0, c: 0 }, { dir: "down", r: 0, c: 0 }, { dir: "across", r: 4, c: 0 }],
      route: [0, 1, 2], start: [0, 4], end: [4, 4], goal: [2, 4] },
    { id: "down-the-steps", size: "short", rows: 5, cols: 7,
      facts: [{ dir: "across", r: 0, c: 0 }, { dir: "down", r: 0, c: 2 }, { dir: "across", r: 4, c: 2 }],
      route: [0, 1, 2], start: [0, 0], end: [4, 6], goal: [2, 6] },
    { id: "step-back", size: "short", rows: 5, cols: 7,
      facts: [{ dir: "across", r: 0, c: 2 }, { dir: "down", r: 0, c: 4 }, { dir: "across", r: 2, c: 0 }],
      route: [0, 1, 2], start: [0, 6], end: [2, 0], goal: [4, 0] },
    // Long: seven facts, 7 by 7, at most 7 squares across so a box stays 40 px wide on a 320 px screen. Found by a
    // search of every seven-fact shape on this grid (2026-11-08): only these, and their mirror images, fill for every
    // single table without a 1 or a fact twice, because two facts can only cross freely on the table's own number.
    { id: "zigzag-down", size: "long", rows: 7, cols: 7,
      facts: [{ dir: "across", r: 0, c: 0 }, { dir: "across", r: 2, c: 2 }, { dir: "across", r: 4, c: 0 }, { dir: "across", r: 6, c: 0 },
        { dir: "down", r: 2, c: 0 }, { dir: "down", r: 0, c: 4 }, { dir: "down", r: 0, c: 6 }],
      route: [6, 1, 5, 2, 4, 3], start: [0, 6], end: [6, 4], goal: [6, 5] },
    { id: "spiral", size: "long", rows: 7, cols: 7,
      facts: [{ dir: "across", r: 0, c: 0 }, { dir: "across", r: 2, c: 2 }, { dir: "across", r: 6, c: 0 }, { dir: "down", r: 2, c: 0 },
        { dir: "down", r: 0, c: 2 }, { dir: "down", r: 2, c: 4 }, { dir: "down", r: 2, c: 6 }],
      route: [3, 2, 5, 1, 4, 0], start: [2, 0], end: [0, 4], goal: [0, 5] },
    { id: "up-and-over", size: "long", rows: 7, cols: 7,
      facts: [{ dir: "across", r: 0, c: 2 }, { dir: "across", r: 4, c: 0 }, { dir: "across", r: 6, c: 0 }, { dir: "down", r: 0, c: 0 },
        { dir: "down", r: 2, c: 2 }, { dir: "down", r: 0, c: 4 }, { dir: "down", r: 0, c: 6 }],
      route: [2, 4, 1, 5, 0, 6], start: [6, 0], end: [4, 6], goal: [5, 6] }
  ].map(deepFreeze));

  /** Freezes an object and everything in it, so shared data like TRAIL_SHAPES can never be changed by a caller. */
  function deepFreeze(o) {
    if (o && typeof o === "object" && !Object.isFrozen(o)) {
      Object.freeze(o);
      for (const k of Object.keys(o)) deepFreeze(o[k]);
    }
    return o;
  }

  const sq = (r, c) => r + "," + c;
  /** The five squares of a fact, in reading order: number, sign, number, equals, number. */
  function trailSquares(f) {
    return [0, 1, 2, 3, 4].map((i) => (f.dir === "across" ? [f.r, f.c + i] : [f.r + i, f.c]));
  }
  /** The three number squares of a fact, as "r,c" names: the first number, the second, and the answer. */
  function trailNumberSquares(f) {
    return trailSquares(f).filter((_, i) => i % 2 === 0).map(([r, c]) => sq(r, c));
  }
  /** A shape's size entry. */
  function trailSize(id) { return TRAIL_SIZES.find((s) => s.id === id) || TRAIL_SIZES[0]; }
  /** A shape by id, or null. */
  function trailShape(id) { return TRAIL_SHAPES.find((s) => s.id === id) || null; }

  /**
   * The points the dog runs through, as [r, c]: the start, each square where
   * one route fact meets the next, the end, then the goal. The dog stands on
   * point L after the first L route facts are finished, and reaches the last
   * point, the goal, only when the whole puzzle is done.
   */
  function trailPath(shape) {
    const pts = [shape.start.slice()];
    for (let k = 0; k + 1 < shape.route.length; k++) {
      const a = trailNumberSquares(shape.facts[shape.route[k]]);
      const b = trailNumberSquares(shape.facts[shape.route[k + 1]]);
      const meet = a.find((s) => b.includes(s));
      pts.push(meet ? meet.split(",").map(Number) : pts[pts.length - 1].slice());
    }
    pts.push(shape.end.slice(), shape.goal.slice());
    return pts;
  }

  /**
   * The facts a trail may hold: × facts with a picked table as either
   * factor and the other in the range (7 × 6 and 6 × 7 for the 7s), and ÷
   * facts dividing by a picked table with the answer in the range. Never a
   * 0, which would make a box impossible to work out (0 × ? = 0).
   *
   * Both orders, whatever Mixed order says: two facts can cross freely only
   * on the table's own number, and with the table always first no
   * seven-fact shape fits a single table without a 1 or a fact twice (the
   * search behind TRAIL_SHAPES). The plan's rule, "a picked table as a
   * factor", allows either place. A flipped fact keeps its own key ("6×7"),
   * as Mixed order's do. So the facts are the same in Times tables and in
   * Division, and the trail plays the same game in both.
   */
  function trailFacts(tables, settings) {
    const s = normalizeSettings(settings);
    const noZero = (f) => f.a !== 0 && f.b !== 0 && f.answer !== 0;
    return {
      mul: facts(tables, s.from, s.to, true).filter(noZero),
      div: divisionFacts(tables, s.from, s.to).filter(noZero)
    };
  }

  /** A fact's three numbers in square order: the first number, the second, the answer. */
  const trailValues = (f) => [f.a, f.b, f.answer];
  /** True when a fact has a 1 anywhere (× 1, ÷ 1, or an answer of 1), which says nothing a child needs to work out. */
  const hasOne = (f) => f.a === 1 || f.b === 1 || f.answer === 1;

  /**
   * The facts of a shape in the order to fill them: the route's first fact,
   * then every fact as soon as it crosses one already placed, so each new
   * fact is held in place by a number already chosen.
   */
  function trailFillOrder(shape) {
    const cells = shape.facts.map(trailNumberSquares);
    const order = [shape.route[0]];
    while (order.length < shape.facts.length) {
      const next = shape.facts.findIndex((_, i) => !order.includes(i) && cells[i].some((s) => order.some((j) => cells[j].includes(s))));
      order.push(next === -1 ? shape.facts.findIndex((_, i) => !order.includes(i)) : next);
    }
    return order;
  }

  /**
   * Fill a shape with facts from `pool` ({ mul, div }) so every crossing
   * agrees, by backtracking in trailFillOrder. Rules by `tier`: 0 no fact
   * with a 1 and no fact twice; 1 allows 1s; 2 allows a fact twice; 3 also
   * drops the least of each sign. Returns the facts by shape index, or null
   * when the search runs out of steps or ways.
   */
  function trailFill(shape, pool, rng, tier, minEach) {
    const order = trailFillOrder(shape);
    const cells = shape.facts.map(trailNumberSquares);
    let all = pool.mul.concat(pool.div);
    if (tier === 0) all = all.filter((f) => !hasOne(f));
    // The facts by the number in each place, so a fact held by a crossing looks only at facts that fit it.
    const byPlace = [0, 1, 2].map((p) => {
      const m = new Map();
      for (const f of all) { const v = trailValues(f)[p]; if (!m.has(v)) m.set(v, []); m.get(v).push(f); }
      return m;
    });
    const need = tier >= 3 ? 0 : minEach;
    const values = {};
    const placed = new Array(shape.facts.length).fill(null);
    const used = new Set();
    let mulCount = 0, divCount = 0, steps = 0;
    function fits(f, i) {
      const v = trailValues(f);
      return cells[i].every((s, p) => values[s] === undefined || values[s] === v[p]);
    }
    function go(k) {
      if (++steps > TRAIL_NODE_LIMIT) return false;
      if (k === order.length) return mulCount >= need && divCount >= need;
      const left = order.length - k;
      if (mulCount + left < need || divCount + left < need) return false;
      const i = order[k];
      const held = cells[i].findIndex((sq0) => values[sq0] !== undefined);
      const candidates = held === -1 ? all : byPlace[held].get(values[cells[i][held]]) || [];
      for (const f of shuffle(candidates, rng)) {
        if (tier < 2 && used.has(f.key)) continue;
        if (!fits(f, i)) continue;
        const v = trailValues(f);
        const set = cells[i].filter((s) => values[s] === undefined);
        set.forEach((s) => { values[s] = v[cells[i].indexOf(s)]; });
        placed[i] = f; used.add(f.key);
        const div = trailRow(f, "trailFill").op === "div";   // a trail mixes × and ÷, and counts each (trailFacts' two lists); trailRow refuses any other fact
        if (div) divCount++; else mulCount++;
        if (go(k + 1)) return true;
        if (div) divCount--; else mulCount--;
        used.delete(f.key); placed[i] = null;
        set.forEach((s) => { delete values[s]; });
        if (steps > TRAIL_NODE_LIMIT) return false;
      }
      return false;
    }
    return go(0) ? placed : null;
  }

  /**
   * The order a puzzle can be solved in, one fact at a time: each step is a
   * fact with exactly one number not yet known, which its other two give.
   * `facts` are the placed facts with their squares (`cells`), `blanks` the
   * set of empty squares. Returns [{ fact, square }] in order, or null when
   * some box can never be worked out that way.
   */
  function trailSolvable(facts, blanks) {
    const known = new Set();
    for (const f of facts) for (const s of f.cells) if (!blanks.has(s)) known.add(s);
    const order = [];
    let progress = true;
    while (progress) {
      progress = false;
      facts.forEach((f, i) => {
        const open = f.cells.filter((s) => !known.has(s));
        if (open.length !== 1) return;
        // With no 0 anywhere (trailFacts), the other two numbers always fix the third.
        known.add(open[0]);
        order.push({ fact: i, square: open[0] });
        progress = true;
      });
    }
    const all = new Set(facts.flatMap((f) => f.cells));
    return [...all].every((s) => known.has(s)) ? order : null;
  }

  /**
   * Which number squares start empty. One box in every fact, beginning with
   * the route's first fact, keeps the puzzle solvable whatever else is empty
   * (a fact with nothing else empty can always be done first); then more
   * boxes, each kept only if the puzzle stays solvable, up to `target`. The
   * route's first fact keeps exactly one empty box, so the dog always starts
   * beside a fact that can be done straight away.
   */
  function trailBlanks(shape, facts, target, rng) {
    const first = facts[shape.route[0]].cells;
    let best = null;
    for (let t = 0; t < TRAIL_BLANK_TRIES; t++) {
      const blanks = new Set([first[Math.floor(rng() * 3)]]);
      for (const i of shuffle(facts.map((_, j) => j).filter((j) => j !== shape.route[0]), rng)) {
        if (facts[i].cells.some((s) => blanks.has(s))) continue;
        const choices = facts[i].cells.filter((s) => !first.includes(s));
        blanks.add(choices[Math.floor(rng() * choices.length)]);
      }
      const rest = shuffle([...new Set(facts.flatMap((f) => f.cells))].filter((s) => !blanks.has(s) && !first.includes(s)), rng);
      for (const s of rest) {
        if (blanks.size >= target) break;
        blanks.add(s);
        if (!trailSolvable(facts, blanks)) blanks.delete(s);
      }
      if (!best || blanks.size > best.size) best = blanks;
      if (best.size >= target) break;
    }
    return best;
  }

  /**
   * A new puzzle: a shape of size `sizeId` filled from the picked tables,
   * with its empty boxes chosen. `shapeId` picks one shape (for the tests);
   * without it a shape of that size is chosen by `rng`, and the others are
   * tried if it cannot be filled. Rules loosen a tier at a time (trailFill)
   * only when nothing fits, as with one table and a narrow range; a Long
   * puzzle that cannot be filled at all comes back Short. Returns null only
   * when the tables and range give no facts at all.
   *
   * The puzzle: { shape, size, rows, cols, tier, facts: [{ key, a, b,
   * answer, op?, dir, r, c, cells }], squares: { "r,c": { value, given,
   * facts } }, route, path, start, end, goal }.
   */
  function trailBuild(tables, settings, rng, sizeId, shapeId) {
    const pool = trailFacts(tables, settings);
    if (!pool.mul.length && !pool.div.length) return null;
    const size = trailSize(sizeId);
    const sizes = size.id === "long" ? [size, trailSize("short")] : [size];
    for (const sz of sizes) {
      const shapes = TRAIL_SHAPES.filter((s) => s.size === sz.id);
      const chosen = (shapeId && sz === size && trailShape(shapeId)) || shapes[Math.floor(rng() * shapes.length)];
      const order = [chosen].concat(shuffle(shapes.filter((s) => s !== chosen), rng));
      for (let tier = 0; tier <= 3; tier++) {
        for (const shape of order) {
          const placed = trailFill(shape, pool, rng, tier, sz.minEach);
          if (placed) return trailAssemble(shape, sz, placed, tier, rng);
        }
      }
    }
    return null;
  }

  /** The puzzle object for a filled shape: the facts with their squares, every number square, and the empty ones. */
  function trailAssemble(shape, size, placed, tier, rng) {
    const facts = placed.map((f, i) => copyFact(f, { dir: shape.facts[i].dir, r: shape.facts[i].r, c: shape.facts[i].c, cells: trailNumberSquares(shape.facts[i]) }));
    const blanks = trailBlanks(shape, facts, size.blanks, rng);
    const squares = {};
    facts.forEach((f, i) => f.cells.forEach((s, p) => {
      if (!squares[s]) squares[s] = { value: trailValues(f)[p], given: !blanks.has(s), facts: [] };
      squares[s].facts.push(i);
    }));
    return {
      shape: shape.id, size: size.id, rows: shape.rows, cols: shape.cols, tier,
      facts, squares, route: shape.route.slice(), path: trailPath(shape),
      start: shape.start.slice(), end: shape.end.slice(), goal: shape.goal.slice()
    };
  }

  /**
   * The row of a fact in a trail, which holds times and division facts and no others: its count of each sign is
   * "division, else times". Throws for a fact of no known operation, as factRow does, and for a plus or minus
   * fact, by name: one is never placed, named, finished, or recorded in a trail.
   */
  function trailRow(f, who) {
    const row = factRow(f, who);
    if (!OPS.includes(row.op)) throw new Error(who + ": " + shownValue(f) + " is a " + row.said + " fact, and a trail holds only times and division facts");
    return row;
  }

  /** The sign a fact shows: "×" or "÷". */
  function trailSign(f) { return trailRow(f, "trailSign").sign; }

  /**
   * Every square of a puzzle the page draws, fact by fact along the joined
   * facts: the first fact, then each fact joined to the last, then the side
   * streets. That is also the order a keyboard and a screen reader meet
   * them, so the boxes of one fact are met together: { square, r, c, kind:
   * "number" | "sign" | "equals", value?, given?, sign? }. Squares shared by
   * two facts appear once. (Until #233, 2026-11-24, the reason given for
   * this order was the dog's running order. The dog now walks the trail
   * strip and not the board, so the reason is the facts' own joins; the
   * order itself is unchanged, and `route` and `path` below are still the
   * names the puzzle keeps for it.)
   */
  function trailDrawn(puzzle) {
    const out = [];
    const seen = new Set();
    const order = puzzle.route.concat(puzzle.facts.map((_, i) => i).filter((i) => !puzzle.route.includes(i)));
    // Along the route each fact is walked from where the dog comes in, so its squares go in running order.
    order.forEach((i, k) => {
      const f = puzzle.facts[i];
      let squares = trailSquares(f);
      if (k < puzzle.route.length) {
        // From where the dog comes in toward where it leaves, then any squares of the fact off that stretch.
        const at = (p) => squares.findIndex(([r, c]) => r === p[0] && c === p[1]);
        const from = at(puzzle.path[k]), to = at(puzzle.path[k + 1]);
        const dir = to >= from ? 1 : -1;
        const run = [];
        for (let j = from; j !== to + dir; j += dir) run.push(squares[j]);
        squares = run.concat(squares.filter((x) => !run.includes(x)).sort((x, y) => Math.abs(squares.indexOf(x) - from) - Math.abs(squares.indexOf(y) - from)));
      }
      squares.forEach(([r, c]) => {
        const name = sq(r, c);
        if (seen.has(name)) return;
        seen.add(name);
        const idx = trailSquares(f).findIndex(([rr, cc]) => rr === r && cc === c);
        if (idx % 2 === 0) out.push({ square: name, r, c, kind: "number", value: puzzle.squares[name].value, given: puzzle.squares[name].given });
        else out.push({ square: name, r, c, kind: idx === 1 ? "sign" : "equals", sign: idx === 1 ? trailSign(f) : "=" });
      });
    });
    return out;
  }

  // ---------- Playing a trail ----------

  /** A puzzle as it starts: nothing filled, no wrong numbers, no facts done. Never mutated; each move returns a new state. */
  function trailStart(puzzle) {
    return { puzzle, filled: [], wrong: {}, missed: [], done: [], shown: 0, misses: 0 };
  }

  /** True when a number square is known: given, or filled in right. */
  function trailKnown(state, s) {
    const q = state.puzzle.squares[s];
    return !!q && (q.given || state.filled.includes(s));
  }

  /** The facts holding square `s` whose other two numbers are known: the facts a child could be working out there. */
  function trailReady(state, s) {
    const q = state.puzzle.squares[s];
    if (!q) return [];
    return q.facts.filter((i) => state.puzzle.facts[i].cells.every((c) => c === s || trailKnown(state, c)));
  }

  /** True when the box at `s` is still empty: a number square that is neither given nor filled. */
  function trailOpen(state, s) {
    const q = state.puzzle.squares[s];
    return !!q && !q.given && !state.filled.includes(s);
  }

  /** Fill square `s` with its answer and close every fact that it finishes, each recorded once. */
  function trailFill1(state, s, type) {
    const filled = state.filled.concat([s]);
    const next = Object.assign({}, state, { filled });
    const done = state.puzzle.squares[s].facts.filter((i) => !state.done.includes(i) && state.puzzle.facts[i].cells.every((c) => c === s || trailKnown(state, c)));
    next.done = state.done.concat(done);
    const records = done.map((i) => {
      const f = state.puzzle.facts[i];
      return { key: f.key, op: trailRow(f, "trailEnter").op, right: !next.missed.includes(i) };
    });
    const finished = next.done.length === state.puzzle.facts.length;
    return { state: next, event: { type, square: s, done, records, finished, legs: trailLegs(next) } };
  }

  /**
   * A number typed into the box at `s`. Returns { state, event }, the event's
   * type one of four:
   *
   * "right": the box fills, and each fact it finishes is recorded. This holds
   * in a locked box too (trailLocked): the padlock is a sign, never a gate
   * (the owner's rule 1, #233, 2026-11-24). A right number there finishes no
   * fact, so `done` and `records` are empty, and a later answer finishes two.
   *
   * "wrong": a wrong number where some fact was ready to work out (trailReady).
   * Nothing fills, the wrong count for the box goes up, the count the best
   * time's tie break reads (misses) goes up, and every fact that was ready
   * there is marked missed, so it records as a miss when it is finished.
   *
   * "notyet": a wrong number in a box no fact is ready for. Until #233 this
   * was a "wrong" that blamed no fact but still raised both counts. The owner's
   * rule 2 (2026-11-24): it gets a quiet "not yet", and nothing is counted.
   * "Nothing" is meant whole (plan decision 3): the SAME state object comes
   * back, so there is no miss, no fact marked missed, and no count toward
   * the wrong numbers Show me needs. The event still carries `ready: []` and
   * `showMe: false`, the fields a "wrong" has, so a reader of those two
   * fields needs no second shape.
   *
   * "ignored": the box is not open (given, or already filled). Nothing changes.
   */
  function trailEnter(state, s, value) {
    if (!trailOpen(state, s)) return { state, event: { type: "ignored", square: s } };
    if (Number(value) === state.puzzle.squares[s].value) return trailFill1(state, s, "right");
    const ready = trailReady(state, s);
    // After the right-number line on purpose: a right number goes in whatever the padlock says (rule 1), so only
    // a wrong one reaches here. The state is returned as it came, not a copy, so "nothing counted" can be held
    // by identity in the tests (#233, 2026-11-24).
    if (!ready.length) return { state, event: { type: "notyet", square: s, ready: [], showMe: false } };
    const wrongCount = (state.wrong[s] || 0) + 1;
    const next = Object.assign({}, state, {
      wrong: Object.assign({}, state.wrong, { [s]: wrongCount }),
      missed: state.missed.concat(ready.filter((i) => !state.missed.includes(i))),
      misses: state.misses + 1
    });
    return { state: next, event: { type: "wrong", square: s, ready, showMe: trailCanShow(next, s) } };
  }

  /**
   * True when Show me may fill the box at `s`: it is open, has had
   * TRAIL_SHOW_ME_AFTER wrong numbers, and some fact through it is ready to
   * work out there. Not on a box no fact is ready for: nothing could be
   * worked out there yet, and a fact whose answer Show me gave away would
   * otherwise be finished later and recorded as right. Since #233
   * (2026-11-24) a wrong number typed there while no fact was ready is a
   * "not yet" that counts nothing (trailEnter), so the two are counted only
   * from the moment the box can be worked out. Before, earlier guesses
   * counted toward them. The cost, accepted in the plan (decision 3): a child
   * who guessed twice in a locked box needs two more wrong numbers after it
   * unlocks before Show me appears.
   */
  function trailCanShow(state, s) {
    return trailOpen(state, s) && (state.wrong[s] || 0) >= TRAIL_SHOW_ME_AFTER && trailReady(state, s).length > 0;
  }

  /** Show me: fills the box at `s` with its answer; each fact that was ready there counts as missed. */
  function trailShowMe(state, s) {
    if (!trailCanShow(state, s)) return { state, event: { type: "ignored", square: s } };
    const ready = trailReady(state, s);
    const marked = Object.assign({}, state, { missed: state.missed.concat(ready.filter((i) => !state.missed.includes(i))), shown: state.shown + 1 });
    return trailFill1(marked, s, "shown");
  }

  /** How many route facts are finished in a row from the start: the point on trailPath the dog has reached (the goal comes only when every fact is done). */
  // The screen stopped reading this in #233 (2026-11-24): Leo stands on the strip's stones by trailSteps, not on the board's route. It stays because every move's event carries `legs`, and tests/fixtures/ops-golden.json pins that field and must not be rebuilt.
  function trailLegs(state) {
    let n = 0;
    while (n < state.puzzle.route.length && state.done.includes(state.puzzle.route[n])) n++;
    return n;
  }

  /** The point on the path the dog stands at: trailLegs, or the goal once the puzzle is done. */
  // The screen stopped reading this in #233 (2026-11-24), for trailLegs' reason: the dog left the board for the strip. It stays with trailLegs, whose tests walk the route through it.
  function trailDogAt(state) {
    return state.done.length === state.puzzle.facts.length ? state.puzzle.path.length - 1 : trailLegs(state);
  }

  /**
   * The stone Leo stands on in the strip above the board: the count of
   * finished facts, in whatever order they were finished (#233, plan decision
   * 2, 2026-11-24). 0 is before the first stone; the count of the puzzle's
   * facts means the whole puzzle is done, and the screen walks him onto the
   * lawn. Unlike trailLegs it never waits for the route: a fact finished out
   * of order moves Leo at once, and an answer that finishes two facts (after
   * a right number in a locked box) moves him two stones.
   */
  function trailSteps(state) {
    return state.done.length;
  }

  /**
   * True when the box at `s` wears the padlock: it is still empty and no fact
   * through it is ready to be worked out (trailReady gives nothing), so its
   * number cannot be worked out yet (#233, 2026-11-24). Read from the board as
   * it stands, never stored, so it is true at every moment and drops off by
   * itself when the box becomes workable. False for a given or filled square
   * and for a name that is no number square. The padlock is a sign, never a
   * gate: trailEnter still takes a right number here.
   */
  function trailLocked(state, s) {
    return trailOpen(state, s) && trailReady(state, s).length === 0;
  }

  /**
   * The stats after one finished fact (a record from trailEnter or
   * trailShowMe), the only place the game writes them: an untimed right
   * answer (recordUntimed) when the fact had no miss, else a miss. Nothing
   * here is timed, so this game never marks a fact fast. Throws for a
   * record under a plus or minus key: a trail holds none (trailRow).
   */
  function trailRecord(stats, record, at = Date.now()) {
    if (!record || !record.key) return stats;
    if (isPlusMinus(keyOp(record.key))) throw new Error("trailRecord: " + shownValue(record.key) + " is a plus or minus key, and a trail holds only times and division facts");
    return record.right ? recordUntimed(stats, record.key, at) : recordAnswer(stats, record.key, false, null, at);
  }

  /**
   * The end's summary, in the shape the results screen reads (summarize's):
   * asked is the facts, correct those finished with no miss, the missed ones
   * listed to look at again, and no time per fact (avgMs null, nothing slow),
   * since nothing in a trail is timed fact by fact.
   */
  function trailSummary(state) {
    const once = (list) => list.sort(compareFacts).filter((f, i, a) => i === 0 || f.key !== a[i - 1].key);
    const asked = state.puzzle.facts.length;
    const correct = state.puzzle.facts.filter((_, i) => !state.missed.includes(i)).length;
    return {
      asked, correct, accuracy: asked ? correct / asked : 0, avgMs: null,
      missed: once(state.puzzle.facts.filter((_, i) => state.missed.includes(i)).map((f) => copyFact(f))),
      slowest: [],
      facts: once(state.puzzle.facts.map((f) => copyFact(f)))
    };
  }

  /**
   * A box's name for a screen reader: each fact through it, in words, with
   * this box as "this box", another empty one as "a box", and known numbers
   * as numbers, and "across" or "down" first when two facts cross there:
   * "6 times 4 equals this box" or "Across: 6 times 4 equals this box. Down:
   * this box divided by 3 equals a box."
   */
  function trailBoxName(state, s) {
    const q = state.puzzle.squares[s];
    if (!q) return "";
    const said = (i) => {
      const f = state.puzzle.facts[i];
      const word = (c, p) => (c === s ? "this box" : trailKnown(state, c) ? String(trailValues(f)[p]) : "a box");
      const [x, y, z] = f.cells.map(word);
      return x + " " + trailRow(f, "trailBoxName").said + " " + y + " equals " + z;
    };
    if (q.facts.length === 1) return said(q.facts[0]);
    return q.facts.map((i) => (state.puzzle.facts[i].dir === "across" ? "Across: " : "Down: ") + said(i)).join(". ");
  }

  // ----- The words of the strip and the padlock (#233, 2026-11-24). Built here and not on the screen so every
  // sentence can be held by equality in node. None says which box to do first: finding that is the puzzle.

  /** What a locked box and a not-yet both tell a child to do. One constant, so the two never drift apart. */
  const TRAIL_FILL_ANOTHER = "Fill another box first.";

  /**
   * A box's whole name for a screen reader: trailBoxName's words, and for a
   * locked box (trailLocked) the ending ". Locked. Fill another box first."
   * The padlock's picture is hidden from a screen reader, so the name is
   * where it is said. A function of its own, so trailBoxName and its pinned
   * tests stay as they are (plan decision 9). "Locked" and not the maps'
   * "closed", because a box is not a place. "" for a name that is no number
   * square, as trailBoxName gives. Throws for a fact a trail cannot hold, as
   * trailBoxName does.
   */
  function trailBoxSaid(state, s) {
    const name = trailBoxName(state, s);
    return name && trailLocked(state, s) ? name + ". Locked. " + TRAIL_FILL_ANOTHER : name;
  }

  /**
   * The strip's label, for a screen reader: "Leo's trail. 2 of 7 facts
   * done.", with the dog's own name. The strip is one image (role="img") and
   * the drawing inside is hidden, so this sentence is all of it that is
   * heard; the screen rewrites it on every move (plan decision 8). The count
   * is trailSteps, the same number that places Leo, so what is heard and what
   * is drawn cannot disagree.
   */
  function trailStripSaid(state, dogName) {
    return dogName + "'s trail. " + trailSteps(state) + " of " + state.puzzle.facts.length + " facts done.";
  }

  /**
   * The line for a "not yet" (trailEnter's "notyet"), in its two forms: {
   * shown, said }. The said form has one sentence more, because the number
   * leaving the box and the padlock shaking are seen, not heard, and
   * VoiceOver does not read a value that a script changes (plan decision 9).
   * Takes nothing: the line never names a box or a number. A new object each
   * call, so a caller cannot change the words for the next one.
   */
  function trailNotYetLine() {
    return { shown: "Not yet. " + TRAIL_FILL_ANOTHER, said: "Not yet. Your number is taken out. " + TRAIL_FILL_ANOTHER };
  }

  /**
   * The read-aloud half of the line a puzzle starts with: "Start with the
   * first box: <its name>." and, only when some open box is locked at that
   * moment, "Some boxes are locked. You can still type in them, or fill
   * another box first." That sentence agrees with rule 1 (a right number
   * still goes in), and is said here once so the help text every box points
   * at never has to hold it.
   *
   * `first` is the first open box in reading order. Its name is
   * trailBoxName's and not trailBoxSaid's: the generator keeps exactly one
   * empty box in the route's first fact (trailBlanks, plan decision 14), so
   * that box is never locked.
   *
   * `dogName` is taken and not said. Until #233 the line read "the first box
   * on Leo's trail"; "Leo's trail" is now the strip's own name
   * (trailStripSaid) and no box is on it. The argument stays because the
   * plan's signature has it (trailStartSaid(state, dogName, first)), so a
   * later wording can name the dog without changing the caller. The word
   * functions do not share one shape: trailBoxSaid takes a square,
   * trailStripSaid the dog's name, trailNotYetLine nothing.
   */
  function trailStartSaid(state, dogName, first) {
    const start = "Start with the first box: " + trailBoxName(state, first) + ".";
    const anyLocked = Object.keys(state.puzzle.squares).some((s) => trailLocked(state, s));
    return anyLocked ? start + " Some boxes are locked. You can still type in them, or fill another box first." : start;
  }

  /**
   * The open box to move to from `s` with an arrow key (`dir` "up", "down",
   * "left", "right"): the nearest open box that way, along the same row or
   * column first. Returns its square name, or null when there is none.
   */
  function trailMove(state, s, dir) {
    const [r0, c0] = s.split(",").map(Number);
    const step = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[dir];
    if (!step) return null;
    let best = null, bestScore = Infinity;
    for (const name of Object.keys(state.puzzle.squares)) {
      if (name === s || !trailOpen(state, name)) continue;
      const [r, c] = name.split(",").map(Number);
      const ahead = (r - r0) * step[0] + (c - c0) * step[1];
      if (ahead <= 0) continue;
      const aside = Math.abs(step[0] ? c - c0 : r - r0);
      const score = ahead + aside * 3;
      if (score < bestScore) { best = name; bestScore = score; }
    }
    return best;
  }

  // ---------- The trail's stopwatch and best time ----------

  /** What a trail looks like for these settings: its size, whether the stopwatch is on, and whether it is timed (which gates Start). */
  function trailPlan(settings) {
    const s = normalizeSettings(settings);
    return { size: s.trailSize, stopwatch: s.trailStopwatch, timed: s.trailStopwatch };
  }

  /**
   * The key a trail's best time is kept under: the tables, the range, "trail",
   * the size, and "stopwatch", in the six fields every best key has
   * (BEST_KEY), the Mixed order field always empty. The trail deals the same
   * facts in Times tables and Division (trailFacts), so one key serves both.
   */
  function trailBestKey(tables, settings, sizeId) {
    const s = normalizeSettings(settings);
    return [tables.slice().sort((a, b) => a - b).join(","), s.from + "-" + s.to, "", "trail", trailSize(sizeId).id, "stopwatch"].join("|");
  }
  /** True for a key trailBestKey makes, in either operation. */
  const isTrailTimeKey = (key) => /\|trail\|(?:short|long)\|stopwatch$/.test(key);

  /**
   * True when finished trail `a` ({ ms, wrong, helped }) beats best `b`. A
   * trail where Show me was used never sets a best (pressing it would
   * otherwise be the fastest way through). Then the faster time wins,
   * compared to the second shown, and two equal times go to the one with
   * fewer wrong numbers (plan decision 8, after the user's rule for Balloon
   * pop, #77). Since #233 (2026-11-24) `wrong` counts only numbers typed
   * where a fact was ready to be worked out: a wrong number in a locked box
   * is a "not yet" and counts nothing (trailEnter). A best with no time (one kept by a Worker from before the
   * trail, which knew only a speed run's fields) is beaten by any time, so
   * it can never stand forever.
   */
  function beatsTrailTime(a, b) {
    if (!a || a.helped || !Number.isFinite(a.ms)) return false;
    if (!b || !Number.isFinite(Number(b.ms))) return true;
    const sa = Math.floor(a.ms / 1000), sb = Math.floor(Number(b.ms) / 1000);
    return sa !== sb ? sa < sb : num(a.wrong) < num(b.wrong);
  }

  /** Fold a finished stopwatch trail into the bests, like recordBalloonTime: { progress, improved, previous }. Does not mutate. */
  function recordTrailTime(progress, key, run, at = Date.now()) {
    const bests = progress.bests || {};
    const previous = bests[key] || null;
    const improved = beatsTrailTime(run, previous);
    if (!improved) return { progress, improved, previous };
    const entry = { ms: run.ms, wrong: num(run.wrong), correct: run.correct, asked: run.asked, at };
    return { progress: Object.assign({}, progress, { bests: Object.assign({}, bests, { [key]: entry }) }), improved, previous };
  }

  /**
   * The results note for a stopwatch trail, as pieces like balloonTimeNote's:
   * plain text, and { ms } for a time the page shows as "1:42" and says as
   * "1 minute 42 seconds". `r` is recordTrailTime's result.
   */
  function trailTimeNote(r, run) {
    const pieces = ["Your time: ", { ms: run.ms }, "."];
    // A best kept with no time (by a Worker from before the trail) says nothing about a time.
    const before = r.previous && Number.isFinite(Number(r.previous.ms)) ? Number(r.previous.ms) : null;
    if (run.helped) pieces.push(" A trail with Show me does not count for a best time.");
    else if (r.improved && before !== null) pieces.push(" A new best! Your old best was ", { ms: before }, ".");
    else if (r.improved) pieces.push(" Your first best time for these tables.");
    else if (before !== null) pieces.push(" Your best is ", { ms: before }, ".");
    return pieces;
  }

  /** The errand a trail goes on, by turn: TRAIL_ERRANDS[n mod 3]. */
  function trailErrand(n) {
    const i = Number.isInteger(n) ? ((n % TRAIL_ERRANDS.length) + TRAIL_ERRANDS.length) % TRAIL_ERRANDS.length : 0;
    return TRAIL_ERRANDS[i];
  }

  /** The line under the title: what the dog is off to do. `friend` names the friend for that errand. No pronouns: a dog's name says nothing about one. */
  function trailErrandLine(errand, dogName, friend) {
    if (errand.id === "ball") return "Help " + dogName + " find the lost ball.";
    if (errand.id === "friend") return "Help " + dogName + " meet up with " + (friend || "a friend") + ".";
    return "Help " + dogName + " get to the ice cream cart.";
  }

  /** The line at the end, when the dog reaches the errand. */
  function trailErrandDone(errand, dogName, friend) {
    if (errand.id === "ball") return dogName + " found the ball!";
    if (errand.id === "friend") return dogName + " met up with " + (friend || "a friend") + "!";
    return dogName + " made it to the ice cream cart!";
  }

  // ---------- Secret Squares ----------
  //
  // A small piece of the times chart with secret numbers to find (Issue
  // #107, plans/107-secret-squares.md). Rows are picked tables, columns come
  // from the Multiply by range, and each box inside is its row times its
  // column. In division the picked tables are what you divide by and the
  // range is the answers, which build the same chart, so the axes never
  // read the operation. Some products are given and the rest are empty; on
  // harder levels some row and column numbers are secret too, found by
  // dividing (3 × ? = 21, so ? is 21 ÷ 3).
  //
  // Every number in a puzzle is from 2 to 12, and the screen says so ("Every
  // secret number is from 2 to 12"). The solver's common factor step leans
  // on that line, so it must always be true, which is why it is a rule of
  // the axes and not of the screen. 1 gives a secret away (1 × 8 = 8), and
  // 0 makes every product in its row or column 0, so neither leaves anything
  // to find. A number past 12 would break the line itself, and the 2 to 12
  // chart is the one the kids know. Keeping to 12 also keeps every product
  // to three digits (12 × 12 = 144), which a box holds at 320 px.

  const SQUARES_MIN = 2;            // the smallest number a puzzle may hold
  const SQUARES_MAX = 12;           // the largest
  const SQUARES_MAX_ROWS = 3;       // three or more picked tables make a 3 by 3, the size the kids played on paper
  const SQUARES_COLS = 3;           // columns when there are two or three rows
  const SQUARES_ONE_ROW_COLS = 4;   // a one-row puzzle gets a fourth box, so one table is still a puzzle (the user's choice, 2026-11-08)
  const SQUARES_MIN_COLS = 3;       // fewer columns than this and there is no puzzle: setup says why

  // The three levels, as the kids played them on paper on 2026-11-08. `secret` says which row and column numbers
  // are hidden: "none", "one" (one row number and one column number; in a one-row puzzle the row is the one), or
  // "all". `given` is how many products are shown, for each grid size ("rows x cols"). Challenge's counts are not
  // a matter of taste: with every number secret, rows + cols - 1 products is the fewest that link every row to
  // every column, so each found number leads to the next (tests/secret-squares.test.js holds them to it). Warm-up's
  // and Tricky's counts are a reading of the printed sample, which is not in the repository; the playtest checks
  // them, and each is one number here.
  const SQUARES_LEVELS = Object.freeze([
    Object.freeze({
      id: "warm", name: "Warm-up", line: "Fill in the empty squares.", secret: "none",
      given: Object.freeze({ "3x3": 2, "2x3": 1, "1x4": 1, "1x3": 1 })
    }),
    Object.freeze({
      id: "tricky", name: "Tricky", line: "One row number and one column number are secret.", secret: "one",
      given: Object.freeze({ "3x3": 3, "2x3": 2, "1x4": 2, "1x3": 2 })
    }),
    Object.freeze({
      id: "challenge", name: "Challenge", line: "Every row and column number is secret.", secret: "all",
      given: Object.freeze({ "3x3": 5, "2x3": 4, "1x4": 4, "1x3": 3 })
    })
  ]);

  /** The level with this id, or null for one this version does not know. */
  function squaresLevel(id) { return SQUARES_LEVELS.find((l) => l.id === id) || null; }

  /** A grid's size as the level data names it: "3x3" for { rows: 3, cols: 3 }. */
  function squaresGridKey(grid) { return grid.rows + "x" + grid.cols; }

  /**
   * How many row numbers and column numbers a level hides on this grid, and
   * how many products it gives: { secretRows, secretCols, given }. Null for
   * a level or a grid size the level data does not know, so a caller never
   * builds a puzzle from a guess.
   */
  function squaresCounts(levelId, grid) {
    const level = squaresLevel(levelId);
    const given = level && grid ? level.given[squaresGridKey(grid)] : undefined;
    if (given === undefined) return null;
    const hide = { none: 0, one: 1, all: Infinity }[level.secret];
    return { secretRows: Math.min(hide, grid.rows), secretCols: Math.min(hide, grid.cols), given };
  }

  /**
   * What a puzzle can be made from: { rows, columns, leftOut, grid, reason }.
   * `rows` are the picked tables from 2 to 12, sorted, each once: the
   * puzzle's rows are chosen from them. `columns` are the range's numbers
   * from 2 to 12: its columns are chosen from them. `leftOut` are picked
   * tables that cannot be rows (the 1s, or past 12), for the setup screen to
   * name. `grid` is the size, { rows, cols }: three or more tables give 3 by
   * 3, two give 2 by 3, one gives 1 by 4 (1 by 3 when the range holds only
   * three numbers from 2 to 12). When no puzzle can be made, `grid` is null
   * and `reason` says why, rows first, since Pick tables fixes both:
   * "no-rows" (no picked table from 2 to 12) or "few-columns" (fewer than
   * three numbers from 2 to 12 in the range). Does not mutate.
   */
  function squaresAxes(tables, settings) {
    const s = normalizeSettings(settings);
    const fits = (n) => n >= SQUARES_MIN && n <= SQUARES_MAX;
    const picked = [...new Set((Array.isArray(tables) ? tables : []).filter(Number.isInteger))].sort((x, y) => x - y);
    const rows = picked.filter(fits);
    const leftOut = picked.filter((t) => !fits(t));
    // An empty list when the range lies wholly outside 2 to 12 (rangeList of an upside-down pair is empty).
    const columns = rangeList(Math.max(s.from, SQUARES_MIN), Math.min(s.to, SQUARES_MAX));
    let reason = null;
    let grid = null;
    if (!rows.length) reason = "no-rows";
    else if (columns.length < SQUARES_MIN_COLS) reason = "few-columns";
    else if (rows.length === 1) grid = { rows: 1, cols: Math.min(SQUARES_ONE_ROW_COLS, columns.length) };
    else grid = { rows: Math.min(SQUARES_MAX_ROWS, rows.length), cols: SQUARES_COLS };
    return { rows, columns, leftOut, grid, reason };
  }

  // A puzzle is { rows, cols, secretRows, secretCols, given }: every row and column number in display order, which
  // of them are secret (booleans, one per row or column), and which products are given (a boolean per box, row by
  // row). A board is what is on screen at one moment, { rows, cols, cells, given }: a number where it is shown,
  // found, or filled, null where it is still secret or empty, and the puzzle's given mask, so a step can tell a
  // given product from one the child filled. The steps below read only a board, never a puzzle's answers, so they
  // know exactly what the child can see and no more.
  //
  // A box is { kind, i, j }: kind "row" (i is the row, j is null), "col" (i is null, j is the column), or "cell"
  // (the product in row i, column j). Rows and columns count from 0 here; the screen says "row 1" for i = 0.

  /** The board a puzzle starts on: shown numbers and given products, everything else null. Does not mutate. */
  function squaresBoard(puzzle) {
    return {
      rows: puzzle.rows.map((r, i) => (puzzle.secretRows[i] ? null : r)),
      cols: puzzle.cols.map((c, j) => (puzzle.secretCols[j] ? null : c)),
      cells: puzzle.rows.map((r, i) => puzzle.cols.map((c, j) => (puzzle.given[i][j] ? r * c : null))),
      given: puzzle.given.map((line) => line.slice())
    };
  }

  /** A new board with `box` set to `value`; the given mask and every untouched line are shared. Does not mutate. */
  function squaresPut(board, box, value) {
    if (box.kind === "row") return Object.assign({}, board, { rows: board.rows.map((v, i) => (i === box.i ? value : v)) });
    if (box.kind === "col") return Object.assign({}, board, { cols: board.cols.map((v, j) => (j === box.j ? value : v)) });
    return Object.assign({}, board, {
      cells: board.cells.map((row, i) => (i === box.i ? row.map((v, j) => (j === box.j ? value : v)) : row))
    });
  }

  /** A box's value in the puzzle's answer: its row number, column number, or product. */
  function squaresAnswer(puzzle, box) {
    if (box.kind === "row") return puzzle.rows[box.i];
    if (box.kind === "col") return puzzle.cols[box.j];
    return puzzle.rows[box.i] * puzzle.cols[box.j];
  }

  /** True when a board has nothing secret or empty left. */
  function squaresFull(board) {
    const known = (v) => v !== null;
    return board.rows.every(known) && board.cols.every(known) && board.cells.every((row) => row.every(known));
  }

  /**
   * Every box one step can fill from `board` as it stands, in reading order
   * (the secret column numbers across the top, then each row: its number,
   * then its products), which is also the screen's Tab order. Each is
   * { kind, i, j, value, step, fact, uses }. The three steps are the ones a
   * child can do (plans/107-secret-squares.md, decision 1):
   *
   *   "times": a product whose row and column numbers are both known is
   *     row × column. Its fact is that times fact, row first ("7×8").
   *   "divide": a secret number with a given product in its line whose
   *     number across is known is product ÷ that number (3 × ? = 21, so ?
   *     is 21 ÷ 3). Its fact is that division fact ("21÷3"). With more than
   *     one such product, the first in reading order, so what the game
   *     records never depends on anything but the board.
   *   "common": a secret number none of whose given products has a known
   *     number across, when exactly one number from 2 to 12 goes into all of
   *     them with every answer also from 2 to 12 (35 and 42 are both in the
   *     7s only; 49 alone is only 7 × 7). It rests on no single fact, so its
   *     fact is null.
   *
   * Only given products are clues. A product the child filled could only be
   * filled once its row and column were known, so it repeats what the board
   * already shows; and one typed in early came from knowing the secret, so
   * crediting the secret to it would argue in a circle. "divide" comes
   * before "common" for the same box, since it is the simpler step and
   * names a fact. `uses` lists the products the step read, as [i, j] pairs
   * (none for "times"). Every step is forced, so a puzzle that steps alone
   * can finish has one answer and no other; and no step goes away until its
   * box is filled (knowing more only adds steps), so the order steps are
   * taken in never decides whether a puzzle finishes. A line that does not
   * add up (a given product that does not divide by its known number
   * across, two that disagree, or a quotient outside 2 to 12) offers no
   * step for its number rather than a wrong one. Does not mutate.
   */
  function squaresSteps(board) {
    const fits = (n) => Number.isInteger(n) && n >= SQUARES_MIN && n <= SQUARES_MAX;
    const known = (v) => v !== null;
    const out = [];
    const add = (s) => { if (s) out.push(s); };
    for (let j = 0; j < board.cols.length; j++) if (!known(board.cols[j])) add(numberStep({ kind: "col", i: null, j }));
    for (let i = 0; i < board.rows.length; i++) {
      if (!known(board.rows[i])) add(numberStep({ kind: "row", i, j: null }));
      for (let j = 0; j < board.cols.length; j++) if (!known(board.cells[i][j])) add(timesStep(i, j));
    }
    return out;

    // A secret row or column number: divide if it can, else the common factor, else nothing.
    function numberStep(box) {
      const line = box.kind === "row"
        ? board.cols.map((across, j) => ({ at: [box.i, j], product: board.cells[box.i][j], given: board.given[box.i][j], across }))
        : board.rows.map((across, i) => ({ at: [i, box.j], product: board.cells[i][box.j], given: board.given[i][box.j], across }));
      const clues = line.filter((c) => c.given && known(c.product));
      // On a board that adds up, every clue whose number across is known divides to the same whole number from 2
      // to 12. If any of them does not, the line is wrong somewhere, and no step is safer than a wrong one. And if
      // even one does, the common factor step is never needed: divide already says the same thing with one fact.
      const placed = clues.filter((c) => known(c.across));
      if (placed.length) {
        const value = placed[0].product / placed[0].across;
        if (!placed.every((c) => c.product / c.across === value) || !fits(value)) return null;
        return Object.assign({}, box, { value, step: "divide", fact: factFromKey(placed[0].product + OP_TABLE.div.sign + placed[0].across), uses: [placed[0].at] });
      }
      // With no clue at all, all eleven numbers fit, so an empty line never offers a step.
      const fitsAll = rangeList(SQUARES_MIN, SQUARES_MAX).filter((d) => clues.every((c) => c.product % d === 0 && fits(c.product / d)));
      if (fitsAll.length !== 1) return null;
      return Object.assign({}, box, { value: fitsAll[0], step: "common", fact: null, uses: clues.map((c) => c.at) });
    }

    // An empty product: row × column once both are known.
    function timesStep(i, j) {
      const r = board.rows[i], c = board.cols[j];
      if (!known(r) || !known(c)) return null;
      return { kind: "cell", i, j, value: r * c, step: "times", fact: factFromKey(OP_TABLE.mul.tableKey(r, c)), uses: [] };
    }
  }

  /**
   * Solve a puzzle by steps alone, as a methodical child could: from its
   * starting board, take the first step `squaresSteps` offers (in reading
   * order), then look again, until the board is full. One step at a time,
   * so each step returned is exactly what `squaresSteps` offered on the
   * board at that moment, as play would see it; since no step ever goes
   * away, taking them in another order finishes the same puzzles. Returns
   * the steps in order, or null when it gets stuck (the puzzle would need a
   * guess) or a step disagrees with the puzzle's own answer (a secret
   * number outside 2 to 12, which the line above the grid would make
   * false). It does not check shown numbers against the 2 to 12 rule:
   * that is the builder's to keep. A puzzle this returns steps for has
   * exactly one answer. Does not mutate.
   */
  function squaresSolve(puzzle) {
    let board = squaresBoard(puzzle);
    const order = [];
    // Each pass fills one box, so this ends within as many passes as the puzzle has boxes.
    for (;;) {
      const s = squaresSteps(board)[0];
      if (!s) return squaresFull(board) ? order : null;
      if (s.value !== squaresAnswer(puzzle, s)) return null;
      board = squaresPut(board, s, s.value);
      order.push(s);
    }
  }

  // How many drafts a puzzle gets before the builder shows a secret number instead. Warm-up and Tricky are built
  // to finish, so their first draft always does; only a Challenge can need more. In the step 3 review (2026-11-08)
  // a Challenge took about 1 draft on average with the default range (at most about 1.3 for any pick), and about
  // 2.3 for the slowest pick that can finish at all (6 and 9 with columns 2 to 5), so 60 drafts leave a pick that
  // can finish no real chance of failing. A draft that cannot finish has a shape: when every row has a common
  // factor k, each row is at least 2k, and every column times k is 12 or under, dividing the rows by k and
  // multiplying the columns by k fits the same products (the 12s with columns 2 to 5 fit 6 with columns 4 to 10;
  // the 9s with columns 2 to 4 fit 3 with columns 6 to 12). Some drafts with the default range have it (rows 4, 8,
  // 12 with columns 2, 3, 5), but another draft always gets out of it. With columns 2 to 5 and only even tables from
  // 4 up, every draft has it, so the builder always shows a number (tests/secret-squares.test.js).
  const SQUARES_DRAFTS = 60;

  /**
   * A new puzzle for these tables and settings at level `levelId`, or null
   * when no puzzle can be made (squaresAxes gives a reason) or the level is
   * not one this version knows. The puzzle is { rows, cols, secretRows,
   * secretCols, given } (the shape above) plus `level` (its id), `grid`
   * ({ rows, cols }), and `shown`: the secret numbers the builder had to
   * show instead, as boxes, almost always none.
   *
   * Each draft picks the rows (three of the usable tables, the ones with
   * more to learn more likely, by the core's `weight` over each table's
   * facts for `op`, the home screen's mode), the columns (at random), both
   * in shuffled order so a secret cannot be guessed from its neighbors,
   * which numbers are secret (at random, as many as the level says), and
   * which products are given. The given products are chosen to link the
   * secret numbers, so a draft is never hopeless from the start:
   *
   *   Warm-up: any products, since every number is shown.
   *   Tricky: one product in the secret row under a shown column (found by
   *     dividing), and one in the secret column (found from its row, which
   *     is shown or found first), then any others.
   *   Challenge: a random spanning tree of rows and columns, rows + cols - 1
   *     products that link every row to every column, so each found number
   *     leads to the next. Whether a first number can be found from
   *     products alone (a common factor) depends on the numbers, so the
   *     draft still has to pass the solver.
   *
   * A draft is kept only when `squaresSolve` finishes it, which proves it
   * has exactly one answer. The second half of the drafts draw their rows
   * evenly instead of by need: need can pull every draft toward the same
   * few tables (three weak even tables, say, with columns 2 to 5), which
   * may all share the shape no puzzle can be decided in (SQUARES_DRAFTS),
   * while a draft with a table the child knows would finish. Showing a
   * number is a bigger change than a less needed row. After SQUARES_DRAFTS
   * drafts that fail, the first one has secret numbers shown, rows first,
   * one at a time, until it finishes: on a spanning tree one is always
   * enough, since every other number then comes out by dividing. So it
   * always returns a puzzle.
   * `rng` is the only source of chance, so a seed replays a puzzle. Does
   * not mutate. An operation the core does not know builds no puzzle: null,
   * as when the tables and the range leave nothing to build from.
   */
  function squaresBuild(tables, settings, levelId, stats, rng, op = "mul") {
    const mode = screenRow(op);
    if (!mode) return null;
    const axes = squaresAxes(tables, settings);
    const counts = axes.grid && squaresCounts(levelId, axes.grid);
    if (!counts) return null;
    const grid = axes.grid;
    const level = squaresLevel(levelId);
    let first = null;
    for (let n = 0; n < SQUARES_DRAFTS; n++) {
      const p = draft(n >= SQUARES_DRAFTS / 2);
      if (squaresSolve(p)) return p;
      if (!first) first = p;
    }
    // Show secret numbers until the first draft finishes. Rows first: a row is a table the child picked, so showing
    // one gives away the least.
    let p = first;
    const reveal = shuffle(rangeList(0, grid.rows - 1), rng).map((i) => ({ kind: "row", i, j: null }))
      .concat(shuffle(rangeList(0, grid.cols - 1), rng).map((j) => ({ kind: "col", i: null, j })));
    for (const box of reveal) {
      const secret = box.kind === "row" ? p.secretRows : p.secretCols;
      const at = box.kind === "row" ? box.i : box.j;
      if (!secret[at]) continue;
      const next = secret.map((s, k) => (k === at ? false : s));
      p = Object.assign({}, p, box.kind === "row" ? { secretRows: next } : { secretCols: next }, { shown: p.shown.concat([box]) });
      if (squaresSolve(p)) return p;
    }
    return p;   // every number shown: times steps alone finish it

    // One candidate puzzle, drawn in a fixed order (rows, columns, secrets, given products), so a seed replays it.
    // `even` draws the rows without weighting them by need.
    function draft(even) {
      const rows = shuffle(pickRows(even), rng);
      const cols = shuffle(axes.columns, rng).slice(0, grid.cols);
      const secretRows = pickSecret(grid.rows, counts.secretRows);
      const secretCols = pickSecret(grid.cols, counts.secretCols);
      return { rows, cols, secretRows, secretCols, given: pickGiven(secretRows, secretCols), level: levelId, grid: { rows: grid.rows, cols: grid.cols }, shown: [] };
    }

    // The rows: every usable table when there are no more than the grid needs, else a weighted draw without
    // replacement, so a table the child knows well can still come up, only less often (evenly when `even`).
    function pickRows(even) {
      if (axes.rows.length <= grid.rows) return axes.rows.slice();
      const pool = axes.rows.map((t) => ({ t, w: even ? 1 : need(t) }));
      const out = [];
      while (out.length < grid.rows) {
        let r = rng() * pool.reduce((s, x) => s + x.w, 0);
        let k = pool.findIndex((x) => (r -= x.w) <= 0);
        if (k < 0) k = pool.length - 1;   // rounding can leave a sliver past the last weight
        out.push(pool[k].t);
        pool.splice(k, 1);
      }
      return out;
    }

    // How much a table has to learn: the sum of its facts' weights over the usable columns, in the mode's record
    // (times facts are "7×8", division facts "56÷7", as everywhere else: the row's `tableKey`).
    function need(t) {
      return axes.columns.reduce((s, c) => s + weight((stats || {})[mode.tableKey(t, c)]), 0);
    }

    // `count` of `n` places marked secret, at random.
    function pickSecret(n, count) {
      const marked = new Set(shuffle(rangeList(0, n - 1), rng).slice(0, count));
      return rangeList(0, n - 1).map((k) => marked.has(k));
    }

    // Which products are given: the links the level needs (above), then others at random up to the level's count.
    function pickGiven(secretRows, secretCols) {
      const given = rangeList(0, grid.rows - 1).map(() => rangeList(0, grid.cols - 1).map(() => false));
      const put = ([i, j]) => { given[i][j] = true; };
      const any = (list) => list[Math.floor(rng() * list.length)];
      if (level.secret === "one") {
        const sr = secretRows.indexOf(true), sc = secretCols.indexOf(true);
        put([sr, any(rangeList(0, grid.cols - 1).filter((j) => !secretCols[j]))]);
        put([any(rangeList(0, grid.rows - 1)), sc]);
      } else if (level.secret === "all") {
        spanningTree().forEach(put);
      }
      const rest = shuffle(rangeList(0, grid.rows * grid.cols - 1).filter((k) => !given[Math.floor(k / grid.cols)][k % grid.cols]), rng);
      let have = given.reduce((s, line) => s + line.filter(Boolean).length, 0);
      for (const k of rest) {
        if (have >= counts.given) break;
        put([Math.floor(k / grid.cols), k % grid.cols]);
        have++;
      }
      return given;
    }

    // A random spanning tree of the rows and columns (a random walk that keeps each edge into a place it has not
    // been, which draws every tree equally often): each edge is a product, row i by column j.
    function spanningTree() {
      const R = grid.rows, C = grid.cols;
      const seen = new Set();
      let at = Math.floor(rng() * (R + C));   // 0 to R - 1 are rows, R to R + C - 1 columns
      seen.add(at);
      const edges = [];
      while (seen.size < R + C) {
        const next = at < R ? R + Math.floor(rng() * C) : Math.floor(rng() * R);
        if (!seen.has(next)) {
          seen.add(next);
          edges.push(at < R ? [at, next - R] : [next, at - R]);
        }
        at = next;
      }
      return edges;
    }
  }

  // ---------- Secret Squares: playing ----------
  //
  // The puzzle as it is played. The state is plain data and never changed in place: { puzzle, board, marks,
  // found, done }. `board` is what is on screen (squaresBoard, plus every right answer); `marks` holds, by box id,
  // the wrong numbers typed in a box, whether one of them counted as a miss, and the fact that miss was against;
  // `found` lists every box filled so far, in order, with how (for the end's How you found them). Every rule about what counts lives here, so the
  // page only draws, speaks, and saves what an event says (as Memory match's does).
  //
  // What counts (plans/107-secret-squares.md, decisions 7 to 9): a box is "ready" when one step from the board as
  // it stands fills it (squaresSteps, the same rule the solver uses). A wrong number in a ready box is a miss for
  // that box, against the fact on screen at that moment; in a box that is not ready it is a guess and counts
  // against nothing, even when it is checked again once the box is ready. Each box records once, when it becomes
  // right: a product its times fact (one typed before it was ready only on a first try, with two or more digits); a
  // secret number the division fact that found it, when it was ready by dividing; nothing for a secret number found
  // by a common factor or before it was ready. Every doubt is settled toward recording less, never toward credit
  // the child did not show.

  const SQUARES_SHOW_ME_AFTER = 2;   // different wrong numbers in one box before Show me is offered

  /** A box's id, for the page and for `marks`: "row0", "col2", or "cell1-2". */
  function squaresBoxId(box) {
    return box.kind === "cell" ? "cell" + box.i + "-" + box.j : box.kind + (box.kind === "row" ? box.i : box.j);
  }

  /** The start of a puzzle's play. Nothing is found yet; numbers the builder showed are already on the board. */
  function squaresState(puzzle) {
    const board = squaresBoard(puzzle);
    return { puzzle, board, marks: {}, found: [], hint: null, done: squaresFull(board) };
  }

  /** True when `box` names a box of this puzzle: a known kind, with whole-number places inside the grid. */
  function squaresIsBox(state, box) {
    if (!box || typeof box !== "object") return false;
    const inRows = (n) => Number.isInteger(n) && n >= 0 && n < state.puzzle.rows.length;
    const inCols = (n) => Number.isInteger(n) && n >= 0 && n < state.puzzle.cols.length;
    if (box.kind === "row") return inRows(box.i);
    if (box.kind === "col") return inCols(box.j);
    return box.kind === "cell" && inRows(box.i) && inCols(box.j);
  }

  /** A box's value on the board, or null while it is still secret or empty. */
  function squaresOnBoard(board, box) {
    if (box.kind === "row") return board.rows[box.i];
    if (box.kind === "col") return board.cols[box.j];
    return board.cells[box.i][box.j];
  }

  /** A plain copy of a box: { kind, i, j }, with null for the place a row or column does not have. */
  function squaresBox(box) {
    return { kind: box.kind, i: box.kind === "col" ? null : box.i, j: box.kind === "row" ? null : box.j };
  }

  /**
   * Where a box stands on the board as it is now: the step that makes it
   * ready (or null), and the fact a right answer in it would rest on: a
   * product's times fact, ready or not; a secret number's division fact
   * when its step is "divide", else null (a common factor names no single
   * fact, and a number from 2 to 12 that was not ready could be a guess).
   */
  function squaresFactNow(state, box) {
    const step = squaresSteps(state.board).find((s) => s.kind === box.kind && s.i === box.i && s.j === box.j) || null;
    if (box.kind === "cell") {
      return { step, fact: factFromKey(OP_TABLE.mul.tableKey(state.puzzle.rows[box.i], state.puzzle.cols[box.j])) };
    }
    return { step, fact: step && step.step === "divide" ? step.fact : null };
  }

  // A product typed right before it was ready records its times fact only when it was the first number tried in it
  // and has at least this many digits: then it is real knowledge, not trial and error, and not a lucky guess at a
  // small number (4, 6, 8, and 9 are one digit).
  const SQUARES_EARLY_DIGITS = 2;

  /**
   * A number typed into `box` and checked (on Enter, or on leaving the
   * box; the page never checks a blank box or a number still being typed).
   * Returns { state, event }. The event is null when nothing changes: not
   * a box of this puzzle, a box already on the board, or not a whole
   * number. Otherwise it is { type, box, value, ready, fact, record,
   * done, ... }:
   *
   *   "right": the number goes on the board. `fact` is what it records and
   *     `record` how: "right"; "miss" after a miss in it, against the fact
   *     on screen at that first miss (a box's step can change as the board
   *     fills, and the miss belongs to what the child was working on); or
   *     null for nothing. `step` is the step that made it ready, or null.
   *   "wrong": a ready box, a wrong number. `counted` says whether it
   *     counted as the box's miss: true the first time, and never for the
   *     same number checked again (`repeat`), which may have been typed as
   *     a guess before the box was ready. `fact` is what a miss in it is
   *     against, once it has one. Nothing is written yet.
   *   "guess": a box that was not ready, a wrong number: counts against
   *     nothing. `hint` is a box worth finding first, or null.
   *
   * "wrong" and "guess" also carry `showMe` (Show me is now offered: two
   * different wrong numbers in this box) and `repeat` (the same wrong
   * number as last time, so nothing new was counted). `done` is true once
   * the board is full. Does not mutate.
   */
  function squaresEnter(state, box, value) {
    const n = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : value;
    if (!squaresIsBox(state, box) || !Number.isInteger(n) || n < 0) return { state, event: null };
    const b = squaresBox(box);
    if (squaresOnBoard(state.board, b) !== null) return { state, event: null };
    const id = squaresBoxId(b);
    const mark = state.marks[id] || { wrongs: [], missed: false, missFact: null };
    const now = squaresFactNow(state, b);
    const ready = now.step !== null;
    if (n === squaresAnswer(state.puzzle, b)) {
      let fact = now.fact;
      // A product filled in this number's line while the number was still secret (typed early, after free
      // guesses, or by Show me) gives the number away: 30 in a row of 3s says its column is 10. Dividing is then
      // no longer what found it, so the division fact is not evidence, and the line gives no reason (squaresWhy).
      const early = b.kind !== "cell" && squaresFilledInLine(state.board, b);
      if (mark.missed) fact = mark.missFact;
      else if (early) fact = null;
      else if (!ready && (b.kind !== "cell" || mark.wrongs.length > 0 || String(n).length < SQUARES_EARLY_DIGITS)) fact = null;
      const record = fact ? (mark.missed ? "miss" : "right") : null;
      const next = squaresFill(state, b, n, { step: now.step, fact, record, how: "typed", early });
      return { state: next, event: { type: "right", box: b, value: n, ready, step: now.step, fact, record, done: next.done } };
    }
    const repeat = mark.wrongs[mark.wrongs.length - 1] === n;
    const wrongs = repeat ? mark.wrongs : mark.wrongs.concat([n]);
    const counted = ready && !repeat && !mark.missed;
    const marked = { wrongs, missed: mark.missed || counted, missFact: counted ? now.fact : mark.missFact };
    const next = Object.assign({}, state, { marks: Object.assign({}, state.marks, { [id]: marked }) });
    const showMe = wrongs.length >= SQUARES_SHOW_ME_AFTER;
    const base = { box: b, value: n, ready, fact: marked.missFact, record: null, counted, showMe, repeat, done: false };
    if (ready) return { state: next, event: Object.assign({ type: "wrong" }, base) };
    return { state: next, event: Object.assign({ type: "guess" }, base, { hint: squaresHint(state, b) }) };
  }

  /**
   * True when a product the child filled (not a given one) sits in a secret
   * number's line. A times step needs both its numbers, so such a product
   * was filled before this number was known: typed early or shown by Show
   * me.
   */
  function squaresFilledInLine(board, box) {
    if (box.kind === "row") return board.cells[box.i].some((v, j) => v !== null && !board.given[box.i][j]);
    return board.cells.some((line, i) => line[box.j] !== null && !board.given[i][box.j]);
  }

  /**
   * True when Show me is offered for `box`: two different wrong numbers
   * typed in it, and it is not on the board yet. The page keeps the button
   * for the box that earned it, not the box with focus, so Tab can reach it
   * past the boxes after it (as the trail's does).
   */
  function squaresShowMeOffered(state, box) {
    if (!squaresIsBox(state, box)) return false;
    const b = squaresBox(box);
    const mark = state.marks[squaresBoxId(b)];
    return squaresOnBoard(state.board, b) === null && !!mark && mark.wrongs.length >= SQUARES_SHOW_ME_AFTER;
  }

  /**
   * Show me: fill `box` with its answer, once two different wrong numbers
   * have been typed in it (and not before). Returns { state, event }, the
   * event { type: "shown", box, value, ready, step, fact, record, done }.
   * It is a miss for the box: against the fact of its counted miss if it
   * had one, else the fact on screen now when it was ready, else nothing,
   * since a box that was not ready was not the child's to know yet. Null
   * event when Show me is not offered for this box. Does not mutate.
   */
  function squaresShowMe(state, box) {
    if (!squaresShowMeOffered(state, box)) return { state, event: null };
    const b = squaresBox(box);
    const mark = state.marks[squaresBoxId(b)];
    const now = squaresFactNow(state, b);
    const ready = now.step !== null;
    const fact = mark.missed ? mark.missFact : ready ? now.fact : null;
    const record = fact ? "miss" : null;
    const value = squaresAnswer(state.puzzle, b);
    const next = squaresFill(state, b, value, { step: now.step, fact, record, how: "shown", early: b.kind !== "cell" && squaresFilledInLine(state.board, b) });
    return { state: next, event: { type: "shown", box: b, value, ready, step: now.step, fact, record, done: next.done } };
  }

  /** A new state with `box` on the board and its entry in `found`. */
  function squaresFill(state, box, value, entry) {
    const board = squaresPut(state.board, box, value);
    const found = state.found.concat([Object.assign({ box, value }, entry)]);
    return Object.assign({}, state, { board, found, done: squaresFull(board) });
  }

  /**
   * A box worth finding before `box`, for a guess: for a product, one of
   * its secret numbers (a ready one first); for a secret number, the first
   * secret number one step can find now. Null when there is none, which a
   * puzzle squaresBuild made never leaves while a box is empty.
   */
  function squaresHint(state, box) {
    const steps = squaresSteps(state.board).filter((s) => s.kind !== "cell");
    const ready = (b) => steps.some((s) => s.kind === b.kind && s.i === b.i && s.j === b.j);
    if (box.kind === "cell") {
      const needs = [];
      if (state.board.rows[box.i] === null) needs.push({ kind: "row", i: box.i, j: null });
      if (state.board.cols[box.j] === null) needs.push({ kind: "col", i: null, j: box.j });
      return needs.find(ready) || needs[0] || null;
    }
    return steps.length ? squaresBox(steps[0]) : null;
  }

  /**
   * The box the Hint button is about. `box` is the box the child has chosen
   * (or null). Always a box one step can fill now, so a hint never points
   * at a box that needs a guess: the chosen box when it is ready; else the
   * box the last hint pointed at, while it is still empty; else a ready box
   * worth finding before the chosen one (squaresHint); else the first ready
   * secret number in reading order, else the first ready product. Returns
   * the step from squaresSteps, or null when none is ready (never, on a
   * puzzle squaresBuild made, while a box is empty).
   */
  function squaresHintTarget(state, box) {
    const steps = squaresSteps(state.board);
    const stepOf = (b) => (b ? steps.find((s) => s.kind === b.kind && s.i === b.i && s.j === b.j) || null : null);
    const chosen = squaresIsBox(state, box) ? squaresBox(box) : null;
    const pointed = state.hint && squaresIsBox(state, state.hint.box) ? state.hint.box : null;
    return stepOf(chosen) || stepOf(pointed) || (chosen ? stepOf(squaresHint(state, chosen)) : null)
      || steps.find((s) => s.kind !== "cell") || steps[0] || null;
  }

  /**
   * The Hint button, pressed with `box` chosen (or null). The first press
   * on a box points at it: { type: "hint", stage: "point" }, which costs
   * nothing. A second press on the same box, while it is still empty,
   * explains the step that finds it: { stage: "explain" }, the sum to do,
   * never the answer. Explaining counts as the box's miss, as Show me
   * does: its right answer then records a miss against the fact on screen
   * now (or the fact of a miss it already had), and a common factor, which
   * rests on no single fact, records nothing. `counted` says whether this
   * press made it a miss. Pressing again repeats the explanation, at no
   * further cost. The event also carries the box, its step, `ready: true`,
   * `record: null`, and `done: false`. Null event when the puzzle is done
   * or no box is ready. Does not mutate.
   */
  function squaresHintPress(state, box) {
    if (state.done) return { state, event: null };
    const step = squaresHintTarget(state, box);
    if (!step) return { state, event: null };
    const b = squaresBox(step);
    const id = squaresBoxId(b);
    const again = !!state.hint && squaresBoxId(state.hint.box) === id;
    const base = { type: "hint", box: b, step, ready: true, record: null, done: false };
    if (!again) {
      return { state: Object.assign({}, state, { hint: { box: b, stage: "point" } }), event: Object.assign({ stage: "point", counted: false }, base) };
    }
    const mark = state.marks[id] || { wrongs: [], missed: false, missFact: null };
    const counted = !mark.missed;
    const marked = counted ? Object.assign({}, mark, { missed: true, missFact: squaresFactNow(state, b).fact }) : mark;
    const next = Object.assign({}, state, { hint: { box: b, stage: "explain" }, marks: Object.assign({}, state.marks, { [id]: marked }) });
    return { state: next, event: Object.assign({ stage: "explain", counted, fact: marked.missFact }, base) };
  }

  /** The box the last hint pointed at, while it is still empty, else null: for the page to mark it. */
  function squaresHinted(state) {
    if (!state.hint || !squaresIsBox(state, state.hint.box)) return null;
    return squaresOnBoard(state.board, state.hint.box) === null ? squaresBox(state.hint.box) : null;
  }

  /**
   * A hint's words, as { shown, said }: where to look ("point"), or the
   * sum to do ("explain"). Said text uses words, never ×, ÷, or ?.
   */
  function squaresHintWords(state, event) {
    const b = event.box, step = event.step;
    const nb = (s) => s.replace(/ /g, " ");
    const whose = (cap) => squaresNumberName(b, cap).replace(/ number$/, "'s number");
    if (event.stage === "point") {
      const what = b.kind === "cell" ? squaresCellName(b) + " can be filled in now." : whose(true) + " can be found now.";
      const words = "Hint: " + what + " Press Hint again to see how.";
      return { shown: words, said: words };
    }
    if (step.step === "times") {
      const f = step.fact;
      return { shown: "Hint: " + squaresCellName(b) + " is " + nb(factShown(f)) + ".", said: "Hint: " + squaresCellName(b) + " is " + factSaid(f) + "." };
    }
    const line = squaresLineName(b);
    const placeName = (at) => (b.kind === "row" ? "column " + (at[1] + 1) : "row " + (at[0] + 1));
    if (step.step === "divide") {
      const at = step.uses[0];
      const product = state.board.cells[at[0]][at[1]];
      const across = b.kind === "row" ? state.board.cols[at[1]] : state.board.rows[at[0]];
      const head = "Hint: " + line + " has " + product + " in " + placeName(at) + ", and " + placeName(at) + " is " + across + ". So " + whose(false) + " is ";
      return { shown: head + nb(product + " ÷ " + across) + ".", said: head + product + " divided by " + across + "." };
    }
    const products = step.uses.map(([i, j]) => state.board.cells[i][j]);
    const into = products.length === 1 ? "goes into " + products[0] + " with an answer" : products.length === 2 ? "goes into both, with answers" : "goes into all of them, with answers";
    const words = "Hint: " + line + " has " + tablesLabel(products) + ". Which number from " + SQUARES_MIN + " to " + SQUARES_MAX + " " + into + " from " + SQUARES_MIN + " to " + SQUARES_MAX + "?";
    return { shown: words, said: words };
  }

  /**
   * The stats after one Secret Squares event, the only place the game
   * writes them: "right" with a fact and no miss is an untimed right answer
   * (recordUntimed: no time is written, and a time left from before a miss
   * is cleared); a record of "miss" is a miss (recordAnswer, no time). This
   * game never gives a fact a time, though a fact whose last practice
   * answer was fast can still reach "fast" on a third right in a row here,
   * as in Memory match, since that time is the child's own.
   * Anything else returns `stats` itself. Does not mutate. Throws for an
   * event whose fact is plus or minus: a puzzle is a piece of the times
   * chart, built only from tables, and holds none.
   */
  function squaresRecord(stats, event, at = Date.now()) {
    if (!event || !event.fact || (event.type !== "right" && event.type !== "shown")) return stats;
    if (isPlusMinus(factOp(event.fact)) || isPlusMinus(keyOp(event.fact.key))) throw new Error("squaresRecord: " + shownValue(event.fact) + " is a plus or minus fact, and Secret Squares holds only times and division facts");
    if (event.record === "right") return recordUntimed(stats, event.fact.key, at);
    if (event.record === "miss") return recordAnswer(stats, event.fact.key, false, null, at);
    return stats;
  }

  // ---------- Secret Squares: words ----------
  //
  // Everything the page shows and says, built here so it is tested. Shown text may use × and ÷; said text never
  // does (a reader skips or misreads them), and never says "?" either. Rows and columns count from 1 in words.

  /** "Row 2 number" or "Column 3 number" (capitalized when `cap`). */
  function squaresNumberName(box, cap) {
    const s = box.kind === "row" ? "row " + (box.i + 1) : "column " + (box.j + 1);
    return (cap ? s.charAt(0).toUpperCase() + s.slice(1) : s) + " number";
  }

  /** "Row 2" or "Column 3", for a line that names a number's value ("Row 2 is 3"). */
  function squaresLineName(box) {
    return box.kind === "row" ? "Row " + (box.i + 1) : "Column " + (box.j + 1);
  }

  /** "Row 2, column 3", for a product box. */
  function squaresCellName(box) {
    return "Row " + (box.i + 1) + ", column " + (box.j + 1);
  }

  /** The given products in a secret number's line, as [{ at, product }] in reading order. */
  function squaresClueList(state, box) {
    const { board } = state;
    const at = box.kind === "row" ? board.cols.map((_, j) => [box.i, j]) : board.rows.map((_, i) => [i, box.j]);
    return at.filter(([i, j]) => board.given[i][j]).map(([i, j]) => ({ at: [i, j], product: board.cells[i][j] }));
  }

  /**
   * "16 ÷ 4 = 4" as shown text, its spaces no-break ones, so a line wraps
   * between words and never inside an equation (the end's list sits in a
   * 280px column on a wide screen; found in step 8). Said text is words.
   */
  function squaresEquation(left, answer) {
    return (left + " = " + answer).replace(/ /g, "\u00a0");
  }

  /**
   * Why a secret number is what it is, as { shown, said }: by a common
   * factor ("35 and 42 are both in the 7s"; one product, "49 is only in
   * the 7s", since a lone product only ever has one factor when it is a
   * square), or by dividing ("because 18 ÷ 6 = 3"). `entry` is the number's
   * entry in `found`. A number that was ready is explained by the step that
   * made it ready. One that was not (typed early, or shown by Show me
   * before it was ready) gets no reason, null: whatever the board showed
   * then would have made it ready, so any reason would lean on a number
   * found after it, and two lines could explain each other in a circle.
   * Nor does one whose line held a product filled before it (`early`),
   * which gave it away. A lone product names only the table ("49 is only
   * in the 7s"), never the number across, which is still secret.
   */
  function squaresWhy(state, entry) {
    const { value, step } = entry;
    if (entry.early) return null;
    if (step && step.step === "common") {
      const products = step.uses.map(([i, j]) => state.board.cells[i][j]);
      if (products.length === 1) return { shown: products[0] + " is only in the " + value + "s", said: products[0] + " is only in the " + value + "s" };
      const words = tablesLabel(products) + (products.length === 2 ? " are both in the " : " are all in the ") + value + "s";
      return { shown: words, said: words };
    }
    if (step && step.step === "divide") {
      return { shown: "because " + squaresEquation(factShown(step.fact), step.fact.answer), said: "because " + factSaid(step.fact) + " is " + step.fact.answer };
    }
    return null;
  }

  /**
   * A box's accessible name (said text; the page draws the box itself):
   *   an empty product: "Row 2, column 3: 3 times 8", or, while a number it
   *     needs is secret, "Row 2, column 3: row 2 number times 8";
   *   a given product: "Row 1, column 1: 35, given";
   *   a filled product: "Row 1, column 3: 7 times 8 is 56";
   *   a secret number: "Row 2 number, secret";
   *   a number shown from the start: "Row 2 number, 6"; one the builder had
   *     to show: "Row 2 number, 6, shown to get you started";
   *   a found number: "Row 2 number, 3, found".
   * Every name holds its row and column. Null for a box not in the puzzle.
   */
  function squaresBoxName(state, box) {
    if (!squaresIsBox(state, box)) return null;
    const b = squaresBox(box);
    const { board, puzzle } = state;
    const value = squaresOnBoard(board, b);
    if (b.kind === "cell") {
      const head = squaresCellName(b) + ": ";
      if (board.given[b.i][b.j]) return head + value + ", given";
      const r = board.rows[b.i] === null ? squaresNumberName({ kind: "row", i: b.i }) : board.rows[b.i];
      const c = board.cols[b.j] === null ? squaresNumberName({ kind: "col", j: b.j }) : board.cols[b.j];
      return head + r + " times " + c + (value === null ? "" : " is " + value);
    }
    const head = squaresNumberName(b, true);
    if (value === null) return head + ", secret";
    if (state.found.some((f) => f.box.kind === b.kind && f.box.i === b.i && f.box.j === b.j)) return head + ", " + value + ", found";
    if ((puzzle.shown || []).some((s) => s.kind === b.kind && s.i === b.i && s.j === b.j)) return head + ", " + value + ", shown to get you started";
    return head + ", " + value;
  }

  /**
   * How a box looks, so the page draws what the core decides and never
   * reads the puzzle's fields to work it out: "open" (an empty product),
   * "secret" (a secret number still to find), "given" (a given product, or
   * a row or column number shown from the start), "helped" (a number the
   * builder had to show), or "found" (filled in this puzzle, by the child
   * or by Show me). The same categories squaresBoxName says in words. Null
   * for a box not in the puzzle.
   */
  function squaresBoxLook(state, box) {
    if (!squaresIsBox(state, box)) return null;
    const b = squaresBox(box);
    const same = (x) => x.kind === b.kind && x.i === b.i && x.j === b.j;
    if (squaresOnBoard(state.board, b) === null) return b.kind === "cell" ? "open" : "secret";
    if (state.found.some((f) => same(f.box))) return "found";
    if ((state.puzzle.shown || []).some(same)) return "helped";
    return "given";
  }

  /**
   * The clues a secret number's box describes (said text, for the page's
   * aria-describedby): "In row 2: 18 in column 2, 24 in column 3", or "No
   * products in row 2 yet". Only given products, the ones that are clues
   * (squaresSteps). Null for a box that is not a secret number still to find.
   */
  function squaresBoxClues(state, box) {
    if (!squaresIsBox(state, box) || box.kind === "cell") return null;
    const b = squaresBox(box);
    if (squaresOnBoard(state.board, b) !== null) return null;
    const line = b.kind === "row" ? "row " + (b.i + 1) : "column " + (b.j + 1);
    const clues = squaresClueList(state, b).map((c) => c.product + " in " + (b.kind === "row" ? "column " + (c.at[1] + 1) : "row " + (c.at[0] + 1)));
    return clues.length ? "In " + line + ": " + clues.join(", ") : "No products in " + line + " yet";
  }

  /**
   * What is still to do, for "Which squares are left?": { secret, empty },
   * the secret numbers still secret and the empty products, as boxes in
   * reading order. What a sighted child sees at a glance.
   */
  function squaresLeft(state) {
    const { board } = state;
    const secret = board.cols.flatMap((v, j) => (v === null ? [{ kind: "col", i: null, j }] : []))
      .concat(board.rows.flatMap((v, i) => (v === null ? [{ kind: "row", i, j: null }] : [])));
    const empty = board.cells.flatMap((line, i) => line.flatMap((v, j) => (v === null ? [{ kind: "cell", i, j }] : [])));
    return { secret, empty };
  }

  /**
   * What to show and say after an event, as { shown, said, tone }, with
   * tone "good" for a right answer and "plain" otherwise (never red: a miss
   * costs nothing). `state` is the state after the event. Also takes
   * { type: "start" } (the puzzle, for a screen reader, and any number the
   * builder had to show) and { type: "left" } (Which squares are left?).
   * Null for a null event. Said text uses words, never ×, ÷, or ?.
   */
  function squaresLine(state, event) {
    if (!event) return null;
    // The end, in words that fit the puzzle: a Warm-up has nothing secret to find, only squares to fill.
    const hadSecrets = state.puzzle.secretRows.some(Boolean) || state.puzzle.secretCols.some(Boolean);
    const endWords = hadSecrets ? "You found every secret square!" : "You filled in every square!";
    const end = (line) => (event.done ? { shown: line.shown + " " + endWords, said: line.said + " " + endWords, tone: line.tone } : line);
    if (event.type === "start") {
      const level = squaresLevel(state.puzzle.level);
      const g = state.puzzle.grid || { rows: state.puzzle.rows.length, cols: state.puzzle.cols.length };
      const left = squaresLeft(state);
      const howTo = !left.secret.length
        ? { shown: "Fill in each empty square: its row number times its column number.", said: "Fill in each empty square: its row number times its column number." }
        : { shown: "Divide to find a secret number: if 3\u00a0×\u00a0?\u00a0=\u00a021, then ?\u00a0is 21\u00a0÷\u00a03.", said: "Divide to find a secret number: if 3 times a secret number is 21, the secret number is 21 divided by 3." };
      // The shown equations are joined with no-break spaces, so a narrow screen wraps between words, never inside
      // "3 × ? = 21" (seen at 320px in step 7).
      const secrets = left.secret.length
        ? "Secret: " + left.secret.map((b) => squaresNumberName(b)).join(", ") + ". Every secret number is from " + SQUARES_MIN + " to " + SQUARES_MAX + "."
        : "Every row and column number is shown.";
      const helpedWords = (state.puzzle.shown || []).map((b) => squaresLineName(b) + "'s number is shown to get you started. Without it, more than one answer would fit.").join(" ");
      const helped = helpedWords ? { shown: helpedWords, said: helpedWords } : null;
      const rangeWords = "Every secret number is from " + SQUARES_MIN + " to " + SQUARES_MAX + ".";
      // The page draws the parts where the plan puts them (the range in the head, the helped line under it, the
      // how-to above the grid); `shown` and `said` are the whole start, for the status line.
      return {
        shown: (helped ? helped.shown + " " : "") + howTo.shown,
        said: (level ? level.name + ". " : "") + "A piece of the times chart, " + g.rows + " by " + g.cols + ". " + secrets + (helped ? " " + helped.said : "") + " " + howTo.said,
        tone: "plain",
        range: left.secret.length ? { shown: rangeWords, said: rangeWords } : null,
        helped,
        howTo
      };
    }
    if (event.type === "left") {
      const l = squaresLeft(state);
      const parts = [];
      if (l.secret.length) parts.push("Still secret: " + l.secret.map((b) => squaresNumberName(b)).join(", ") + ".");
      if (l.empty.length) parts.push("Empty: " + l.empty.map((b) => "row " + (b.i + 1) + ", column " + (b.j + 1)).join("; ") + ".");
      const words = parts.length ? parts.join(" ") : "Nothing is left. " + endWords;
      return { shown: words, said: words, tone: "plain" };
    }
    if (event.type === "right" || event.type === "shown") {
      const opening = event.type === "right" ? "Right." : "Here it is:";
      const b = event.box;
      const tone = event.type === "right" ? "good" : "plain";
      if (b.kind === "cell") {
        // A product filled before its row or column was found, typed or by Show me, must not give that number away.
        if (!event.ready) {
          return end({ shown: opening + " " + squaresCellName(b) + " is " + event.value + ".", said: opening + " " + squaresCellName(b) + " is " + event.value + ".", tone });
        }
        const r = state.puzzle.rows[b.i], c = state.puzzle.cols[b.j];
        return end({ shown: opening + " " + squaresEquation(r + " × " + c, event.value) + ".", said: opening + " " + r + " times " + c + " is " + event.value + ".", tone });
      }
      // A number filled before it was ready gets no reason (squaresWhy), so the line never names a number still secret.
      const why = squaresWhy(state, state.found[state.found.length - 1]);
      const head = squaresLineName(b) + " is " + event.value;
      const sep = why && why.shown.startsWith("because") ? ", " : ": ";
      return end({
        shown: opening + " " + head + (why ? sep + why.shown : "") + ".",
        said: opening + " " + head + (why ? sep + why.said : "") + ".",
        tone
      });
    }
    if (event.type === "hint") return Object.assign(squaresHintWords(state, event), { tone: "plain" });
    if (event.type === "wrong" || event.type === "guess") {
      // "row 2 number" reads as "row 2's number" in a sentence.
      const hint = event.type === "guess" && event.hint ? "Find " + squaresNumberName(event.hint).replace(/ number$/, "'s number") + " first" : "Try again";
      // Show me is named as a button to press, in the words Leo's trail puzzle (#106) uses for the same moment.
      return {
        shown: "Not quite. " + hint + (event.showMe ? ", or press Show me." : "."),
        said: "Not quite. " + hint + (event.showMe ? ", or press Show me to fill it in." : "."),
        tone: "plain"
      };
    }
    return null;
  }

  /**
   * The end of a puzzle: { asked, correct, avgMs, tables, level, lines }.
   * asked is how many boxes recorded a fact and correct how many of those
   * had no miss, for the session record only: the end screen never shows
   * them, and home's Last time line must not show them as a score (step 6
   * gives Secret Squares its own words there, as Memory match has). avgMs
   * is null, since nothing is timed. `tables` are the rows the puzzle used,
   * sorted, and `level` its level, for sessionEntry. `lines` are How you
   * found them, as { shown, said }: one for each number the builder had to
   * show, then one for each secret number in the order it was found.
   */
  function squaresSummary(state) {
    const recorded = state.found.filter((f) => f.record);
    const lines = (state.puzzle.shown || []).map((b) => {
      const words = squaresLineName(b) + " was shown to get you started.";
      return { shown: words, said: words };
    });
    for (const f of state.found) {
      if (f.box.kind === "cell") continue;
      const why = squaresWhy(state, f);
      const head = squaresLineName(f.box) + " is " + f.value;
      const sep = why && why.shown.startsWith("because") ? ", " : ": ";
      lines.push({ shown: head + (why ? sep + why.shown : "") + ".", said: head + (why ? sep + why.said : "") + "." });
    }
    return {
      asked: recorded.length,
      correct: recorded.filter((f) => f.record === "right").length,
      avgMs: null,
      tables: state.puzzle.rows.slice().sort((x, y) => x - y),
      level: state.puzzle.level,
      lines
    };
  }

  /**
   * "the 3s, 4s and 7s": tables as a child names them, joined as
   * tablesLabel joins numbers; a run of four or more in a row, "the 2s to
   * the 12s", so All 1 to 12 stays one short phrase.
   */
  function squaresTablesWords(list) {
    const run = list.length >= 4 && list.every((t, k) => k === 0 || t === list[k - 1] + 1);
    return run ? "the " + list[0] + "s to the " + list[list.length - 1] + "s" : "the " + tablesLabel(list.map((t) => t + "s"));
  }

  /**
   * The setup screen's words for what a puzzle will be made of, from
   * squaresAxes and the home screen's operation: { about, leftOut, reason },
   * each a sentence or null, the same shown and said (no symbols).
   *   about: the grid and where its numbers come from ("A 3 by 3 piece of
   *     the chart. The rows are three of the 3s, 4s, 7s and 8s; the columns
   *     are numbers from 2 to 10."). Null when no puzzle can be made.
   *   leftOut: why a picked table is not a row, one sentence for each
   *     kind left out ("The 1s are left out: they would give the secret
   *     away." and "Tables past 12 are left out: every number here is from
   *     2 to 12.").
   *   reason: why no puzzle can be made, naming what to change, in the
   *     range's own label for the mode (Multiply by, or Answers from in
   *     division), as Memory match's setup does. Null when one can.
   * The sentences never name the game: its name is one constant in app.js.
   */
  function squaresSetupWords(axes, op = "mul") {
    const rangeLabel = (screenRow(op) || OP_TABLE.mul).rangeLabel;   // a word helper: anything but division reads as times tables
    // Tables come from parseTables, 1 to 20, so the only one below 2 is the 1s.
    const ones = axes.leftOut.filter((t) => t < SQUARES_MIN);
    const past = axes.leftOut.filter((t) => t > SQUARES_MAX);
    const left = [];
    if (ones.length) left.push("The 1s are left out: they would give the secret away.");
    if (past.length) left.push("Tables past " + SQUARES_MAX + " are left out: every number here is from " + SQUARES_MIN + " to " + SQUARES_MAX + ".");
    const leftOut = left.length ? left.join(" ") : null;
    if (axes.reason === "no-rows") {
      return { about: null, leftOut, reason: "This game uses the " + SQUARES_MIN + "s to the " + SQUARES_MAX + "s. Pick one of them." };
    }
    if (axes.reason === "few-columns") {
      return { about: null, leftOut, reason: "This game needs at least three numbers from " + SQUARES_MIN + " to " + SQUARES_MAX + " in " + rangeLabel + ". Pick a wider " + rangeLabel + " range." };
    }
    const g = axes.grid;
    const rows = g.rows === 1 ? "The row is " + squaresTablesWords(axes.rows)
      : axes.rows.length > g.rows ? "The rows are three of " + squaresTablesWords(axes.rows)
      : "The rows are " + squaresTablesWords(axes.rows);
    // A grid always has three or four columns (SQUARES_MIN_COLS), so "the columns are" is always the right verb.
    const cols = axes.columns.length > g.cols
      ? "the columns are numbers from " + axes.columns[0] + " to " + axes.columns[axes.columns.length - 1]
      : "the columns are " + tablesLabel(axes.columns);
    return { about: "A " + g.rows + " by " + g.cols + " piece of the chart. " + rows + "; " + cols + ".", leftOut, reason: null };
  }

  /**
   * A Secret Squares session for home's Last time line, with no count: "a
   * Tricky puzzle", or "a puzzle" for a level this version does not know.
   * Its asked and correct are for the record only; shown as "7 of 9 right"
   * they would read as a score and a count of misses (decision 7).
   */
  function squaresSessionWords(session) {
    const level = session && squaresLevel(session.level);
    return level ? "a " + level.name + " puzzle" : "a puzzle";
  }

  // ---------- Two players ----------
  //
  // Two children on one screen (Issue #14, plans/14-two-players.md). Both
  // get the same fact and the same four answers, each half in its own order,
  // so one child's finger or key says nothing about the other's half. Each
  // side answers once or passes; the first right answer takes the point, and
  // the other side still answers before the question ends, with no clock.
  // Only the side picked to save writes progress (duoRecord), untimed, and a
  // right answer after the other side's point is only "met": it may have
  // been heard or seen, so it is no evidence of recall. Neither child's
  // record shapes the round: the questions come in shuffled passes of the
  // pool, and a fact either side missed comes back once, as in Balloon pop.

  const DUO_COUNT = 15;            // questions in a round
  const DUO_NEXT_MS = 2500;        // the shortest the reveal can be; it waits as long as its sentence takes to say (duoRevealMs, Issue #56)
  const DUO_BEAT_MS = 250;         // a press counts only if it began this long after its question appeared
  const DUO_GO_MS = 1000;          // "Here it comes", once both sides are ready
  const DUO_SIDES = Object.freeze(["blue", "yellow"]);
  const DUO_NAMES = Object.freeze({ blue: "Blue", yellow: "Yellow" });
  // The home tile's tag under Lightning round's name (Issue #147, U6): the name alone hid that the game needs two
  // children, and a screen reader with hints off never heard the description that says so. Every word is on the
  // grade 3 lists (tests/home-tiles.test.js), and the tile's spoken name carries it: "Lightning round, for two of you".
  const DUO_TILE_TAG = "For two of you";
  // The keys, by place on the keyboard (KeyboardEvent.code): W A S D and the arrows pick the slots up, left, down,
  // right, laid out on screen as the keys are (one above three); Q and / pass. / rather than right Shift, which is
  // pressed with other keys (Shift+Tab, Shift+arrow) and can open Sticky Keys on Windows.
  const DUO_KEYS = {
    KeyW: ["blue", 0], KeyA: ["blue", 1], KeyS: ["blue", 2], KeyD: ["blue", 3], KeyQ: ["blue", "pass"],
    ArrowUp: ["yellow", 0], ArrowLeft: ["yellow", 1], ArrowDown: ["yellow", 2], ArrowRight: ["yellow", 3], Slash: ["yellow", "pass"]
  };

  /** The other side: "yellow" for "blue", and the other way round. */
  function duoOther(side) {
    return side === "blue" ? "yellow" : "blue";
  }

  /**
   * What a key press means in the game, from the fields of a keydown event
   * ({ code, repeat, ctrlKey, altKey, metaKey }): { side, slot } for an
   * answer (slot 0 to 3: up, left, down, right), { side, pass: true }, or
   * { side, repeat: true } for a held key's repeat (still the game's key, so
   * the page stops its default, but it never answers twice). Null for any
   * other key, and for the game's keys pressed with Ctrl, Alt, or Cmd.
   */
  function duoKey(e) {
    const hit = e && Object.prototype.hasOwnProperty.call(DUO_KEYS, e.code) ? DUO_KEYS[e.code] : null;
    if (!hit || e.ctrlKey || e.altKey || e.metaKey) return null;
    const [side, slot] = hit;
    if (e.repeat) return { side, repeat: true };
    return slot === "pass" ? { side, pass: true } : { side, slot };
  }

  /**
   * One round for two players.
   *   ask()               the turn { n, fact, values: { blue, yellow } }: the
   *                       question's number, its fact, and each side's four
   *                       answers in slot order, each shuffled on its own; the
   *                       same turn until both sides are in; null once `count`
   *                       are asked
   *   answer(side, given) one side's answer, a number, or null to pass.
   *                       Returns { type, side, key, given, correct,
   *                       afterPoint }, type "point" (the first right answer),
   *                       "in" (any other answer), "pass", or "ignored" (a side
   *                       already in, no turn open, a side it does not know).
   *                       afterPoint: the other side had already scored. The
   *                       answer that puts both sides in also carries `ended`:
   *                       { n, fact, blue, yellow (each { given, correct, pass,
   *                       point }), scorer (a side or null), points, done }.
   * New questions come from shuffled passes of the pool (deal), so each fact
   * comes once before any comes twice, and never the same fact twice running
   * when the pool can avoid it. A turn either side missed or passed books its
   * fact to come back after BALLOON_COMEBACK_AFTER plus 0 to 2 other
   * questions, once a round; near the end, when the questions left are no
   * more than the facts owed, an owed one comes now; what the round cannot
   * fit is let go. The run also keeps each side's points and right answers,
   * the questions at least one side got right, and the facts anyone missed.
   */
  function duoRun(pool, rng, count = DUO_COUNT) {
    // Two players is a race for the point, and is never on the younger side: a plus or minus fact is refused here
    // by name, now that choices() has answers for one.
    for (const f of pool) {
      const op = factOp(f);
      if (isPlusMinus(op)) throw new Error("duoRun: " + shownValue(f) + " is a " + OP_TABLE[op].said + " fact, and Two players is not played with plus and minus facts");
    }
    const dealt = deal(pool, count, rng);   // deal() gives [] for an empty pool
    let next = 0;               // the next dealt fact
    let asked = 0, lastKey = null, turn = null, picks = null, scorer = null, together = 0;
    const pocket = [];          // { fact, due }: other questions still to go before it comes back
    const points = { blue: 0, yellow: 0 };
    const right = { blue: 0, yellow: 0 };
    const missed = new Map();   // key: fact, for the end's list

    function pickFact() {
      const left = count - asked;   // questions still to ask, this one included
      const squeeze = left <= pocket.length;
      const j = pocket.findIndex((p) => p.fact.key !== lastKey && (squeeze || p.due <= 0));
      if (j >= 0) return pocket.splice(j, 1)[0].fact;
      // The next dealt fact, swapped with a later one when it is the fact just asked.
      if (dealt[next].key === lastKey && pool.length > 1) {
        const k = dealt.findIndex((f, i) => i > next && f.key !== lastKey);
        if (k > next) [dealt[next], dealt[k]] = [dealt[k], dealt[next]];
      }
      const fact = dealt[next++];
      // A fact that was owed and comes up in the deal anyway (a small pool) is answered by this path: never owed twice.
      const owed = pocket.findIndex((p) => p.fact.key === fact.key);
      if (owed >= 0) pocket.splice(owed, 1);
      return fact;
    }
    function ask() {
      if (asked >= count || !pool.length) return null;
      if (turn) return turn;
      const fact = pickFact();
      lastKey = fact.key;
      const values = choices(fact, rng, 4);
      turn = { n: asked + 1, fact, values: { blue: values, yellow: shuffle(values, rng) } };
      picks = { blue: null, yellow: null };
      scorer = null;
      return turn;
    }
    function answer(side, given) {
      if (!turn || !DUO_SIDES.includes(side) || picks[side]) return { type: "ignored", side };
      const fact = turn.fact;
      const pass = given === null || given === undefined;
      const correct = !pass && given === fact.answer;
      const afterPoint = scorer !== null;
      const type = pass ? "pass" : correct && !afterPoint ? "point" : "in";
      if (type === "point") { scorer = side; points[side]++; }
      if (correct) right[side]++;
      picks[side] = { given: pass ? null : given, correct, pass, point: type === "point" };
      const event = { type, side, key: fact.key, given: pass ? null : given, correct, afterPoint };
      if (picks.blue && picks.yellow) event.ended = settle();
      return event;
    }
    /** Both sides are in: count the turn, book a comeback when anyone missed, and close it. */
    function settle() {
      const fact = turn.fact;
      const anyMiss = !picks.blue.correct || !picks.yellow.correct;
      if (picks.blue.correct || picks.yellow.correct) together++;
      asked++;
      for (const p of pocket) p.due--;
      if (anyMiss) {
        // A fact comes back once a round: only the first miss on it books a comeback.
        if (!missed.has(fact.key)) pocket.push({ fact, due: BALLOON_COMEBACK_AFTER + Math.floor(rng() * 3) });
        missed.set(fact.key, fact);
      }
      if (asked >= count) pocket.length = 0;   // whatever the round could not fit is let go
      // ended.done, the event's afterPoint, and the run's done, owed, and count are read by the tests only (D18).
      const ended = { n: turn.n, fact, blue: picks.blue, yellow: picks.yellow, scorer, points: Object.assign({}, points), done: asked >= count };
      turn = null;
      return ended;
    }
    return {
      ask, answer, count,
      get done() { return asked >= count || !pool.length; },
      get asked() { return asked; },
      get owed() { return pocket.length; },
      get together() { return together; },
      points: () => Object.assign({}, points),
      right: () => Object.assign({}, right),
      /** The facts anyone missed or passed this round, once each, in table order (compareFacts). */
      missed: () => [...missed.values()].sort(compareFacts)
    };
  }

  /**
   * The stats after one two-player answer event: the only place the game
   * writes them, and only for the side picked to save (`saved`, or null for
   * nobody). A point is an untimed right answer, which never moves a fact up
   * to "fast" (a quick time kept from practice must not be finished by race
   * answers, whose times measure the other child as much as recall); a right
   * answer after the other side's point is met; a wrong answer or a pass is
   * an untimed miss. Anything else returns `stats` itself.
   */
  function duoRecord(stats, event, saved, at = Date.now()) {
    // An ignored event has no key, so it stops here too.
    if (!event || !saved || event.side !== saved || !event.key) return stats;
    if (!event.correct) return recordAnswer(stats, event.key, false, null, at);   // a wrong answer or a pass
    // A right answer that is not the point always came after the other side's point.
    if (event.type === "in") return recordMet(stats, event.key, at);
    return untimedRightNotFast(stats, event.key, at);
  }

  /**
   * A right answer in a race between two children: untimed (recordUntimed), and it never moves a fact up to
   * "fast". A quick time kept from practice must not be finished off by race answers, whose times measure the
   * other child as much as recall; a fact that was already fast stays fast. Lightning round's point and every right
   * answer in Tug of war (Issue #239) are saved this way. Does not mutate.
   */
  function untimedRightNotFast(stats, key, at = Date.now()) {
    const prev = stats[key];
    const next = recordUntimed(stats, key, at);
    return factLevel(prev) !== "fast" && factLevel(next[key]) === "fast" ? withoutTime(next, key) : next;
  }

  /** A round's summary in the shape endSession takes, from the saved side's answer events: no time. */
  function duoSummary(answers) {
    const list = answers.filter((a) => a && a.type !== "ignored");
    return { asked: list.length, correct: list.filter((a) => a.correct).length, avgMs: null };
  }

  /**
   * What the screen shows and says for a two-player event, as { said, shown },
   * with `shown` keyed by side: { text, tone } (tone "good" is green, "bad"
   * red, else plain). Events: { type: "ask", n, fact }; an answer event from
   * duoRun.answer, whose line goes on its own side ("Point!", "In.",
   * "Passed."), or, once it ends the turn, the reveal on both sides and one
   * sentence naming the scorer and the fact. Speech uses words ("times",
   * "divided by"), never a sign, and never says who was wrong. The reveal
   * also carries `revealSaid`, each side's shown line in words, for the
   * screen to put beside the drawn one; `shown` itself is as it always was.
   * Null for an ignored answer.
   */
  function duoLine(event) {
    if (!event) return null;
    if (event.type === "ask") return { said: "Question " + event.n + ". " + factSaid(event.fact) + ".", shown: {} };
    if (event.type === "ignored") return null;
    const name = DUO_NAMES[event.side];
    if (event.ended) {
      const e = event.ended, f = e.fact;
      const whole = factShown(f) + " = " + f.answer;
      const wholeSaid = factSaid(f) + " is " + f.answer + ".";
      const shown = {}, revealSaid = {};
      for (const side of DUO_SIDES) {
        const p = e[side];
        shown[side] = p.point ? { text: "Point!", tone: "good" } : p.correct ? { text: "Right!", tone: "good" }
          : p.pass ? { text: "Passed. " + whole, tone: "plain" } : { text: "Not quite. " + whole, tone: "bad" };
        revealSaid[side] = p.point || p.correct ? shown[side].text : (p.pass ? "Passed. " : "Not quite. ") + wholeSaid;
      }
      const said = (e.scorer ? DUO_NAMES[e.scorer] + "'s point. " : "No point this time. ") + wholeSaid;
      return { said, shown, revealSaid };
    }
    if (event.type === "point") return { said: name + " scores.", shown: { [event.side]: { text: "Point!", tone: "good" } } };
    if (event.type === "pass") return { said: name + " passed.", shown: { [event.side]: { text: "Passed.", tone: "plain" } } };
    return { said: name + " is in.", shown: { [event.side]: { text: "In.", tone: "plain" } } };
  }

  /**
   * What the end of a two-player round says was kept, for `saved` (a side, or null for nobody): both games' words.
   * Where they were kept comes from whereKept(config), "in this browser" on the website and "on this device" in
   * the iOS app (Issue #261, the review's F8: the app said "this browser's progress", and has no browser).
   */
  function duoSavedLine(saved, config) {
    return saved ? DUO_NAMES[saved] + "'s answers were saved " + whereKept(config) + ". " + DUO_NAMES[duoOther(saved)] + "'s were not." : "Nothing from this game was saved.";
  }

  /** What the Ready screen says about saving, for `saved` (a side, or null for nobody), where whereKept(config) says. */
  function duoSaveLine(saved, config) {
    if (!saved) return "Nothing from this game is saved.";
    return DUO_NAMES[saved] + "'s answers are saved " + whereKept(config) + ". " + DUO_NAMES[duoOther(saved)] + "'s are not saved anywhere.";
  }

  /**
   * The end of a round: { title, rights (one line a side), together, facts
   * (anyone missed, in table order), saved (what was kept, in a sentence) }.
   * No stars, times, or winner's fanfare: the points, then what each child
   * knew, then what the two of them knew. `config` is the page's settings,
   * for where the saved line says the answers were kept (duoSavedLine).
   */
  function duoEnd(run, saved, config) {
    const p = run.points(), r = run.right(), n = run.asked;
    const title = p.blue === p.yellow ? "A tie, " + p.blue + " each." : "Blue " + p.blue + ", Yellow " + p.yellow + ".";
    const rights = DUO_SIDES.map((side) => ({ side, text: DUO_NAMES[side] + ": " + r[side] + " of " + n + " right." }));
    return {
      title,
      rights,
      together: "Together you got " + run.together + " of " + n + ".",
      facts: run.missed(),
      saved: duoSavedLine(saved, config)
    };
  }

  // ---------- Tug of war ----------
  //
  // Two children on one screen pull Leo's rope (Issue #239, plans/239-tug-of-war.md). Unlike Lightning round, each
  // child has their own questions at their own pace, from their own tables, and types the answer. Every right answer
  // pulls the rope toward that child by one step, and a step more for each helper dog on their team; a miss or a Pass
  // moves nothing and books the fact to come back. The puddle's edge starts TUG_STEPS steps from the middle on each
  // side, and grows a step toward the middle after every TUG_CLOSE_EVERY pulls in all, so a close round still ends;
  // walking every reachable state shows no round passes 41 pulls (tests/tug-of-war.test.js). Only the side that pulls
  // can win on its pull: a team the growing puddle reaches on its own pull stands at the edge until the other side's
  // next pull. Between rounds, a side that lost by a lot gets a helper dog (tugHelpersNext). Only the side picked to
  // save writes progress (tugRecord), untimed, as in Lightning round, and the names, the save words, and the tile's tag
  // are Lightning round's.

  const TUG_STEPS = 6;             // steps from the middle to the puddle's edge at the start of a round
  const TUG_CLOSE_EVERY = 8;       // pulls in all before the puddle grows a step each side
  const TUG_HELPERS_MAX = 3;       // helper dogs a side can have (the owner's pick, 2026-11-29, decision D10)
  const TUG_BIG_WIN = 2;           // a win by a lot: the winner pulled at least this many times as often as the loser
  const TUG_GO_MS = DUO_GO_MS;     // "Here it comes", once both sides are ready
  // After a right answer (Issue #251, the owner's "move quickly to the next question", 2026-11-30): the next question
  // comes TUG_NEXT_MS later, long enough for the box's green to be seen and short enough that a quick child never
  // waits (Practice's beat is 500 ms), and "Right!" stays on the half's line for TUG_RIGHT_SHOW_MS, under the next
  // question, so it is still read. Each half keeps its own times: nothing on one side waits for the other.
  const TUG_NEXT_MS = 120;
  const TUG_RIGHT_SHOW_MS = 1000;
  // The friends who join each team, in order (the park's neighborhood friends, and Shell Beach's Finn), so no dog is
  // ever on both ropes. Blue's team is Leo and Biscuit; Yellow's is Scout and Daisy, the park's regulars.
  const TUG_HELPERS = Object.freeze({ blue: Object.freeze(["pepper", "olive", "mabel"]), yellow: Object.freeze(["pickle", "juniper", "finn"]) });

  /** A helper's name ("Pepper"), from the dogs' own list. */
  function tugHelperName(id) {
    const d = DOG_FRIENDS.find((f) => f.id === id);
    return d ? d.name : id;
  }

  /** A side's helper count as the rules allow it: a whole number from 0 to TUG_HELPERS_MAX. */
  function tugHelpersOk(n) {
    return Number.isInteger(n) ? Math.max(0, Math.min(TUG_HELPERS_MAX, n)) : 0;
  }

  /**
   * One side's questions, for as long as the round lasts (there is no count: the round ends with the win).
   *   next()        the next fact: first any fact `owed` from the last round that is still in this side's tables
   *                 (Issue #239, D11), then a fact that has come due, then the next of a shuffled pass of the whole
   *                 pool, so each fact comes once before any comes twice. Never the same fact twice running when the
   *                 pool has more than one.
   *   missed(fact)  books the fact to come back after BALLOON_COMEBACK_AFTER (3) plus 0 to 2 of this side's other
   *                 questions, once a round. A booked fact that a pass brings first is dropped from the book, so one
   *                 miss is never asked twice for it.
   * A pool of one fact asks that fact again and again (a link with one table and from equal to to).
   */
  function tugStream(pool, rng, owed = []) {
    const inPool = new Set(pool.map((f) => f.key));
    const first = owed.filter((f) => f && inPool.has(f.key));
    const pocket = [];        // { fact, due }: other questions of this side still to go before it comes back
    const booked = new Set(); // keys booked this round: a fact comes back once a round
    let pass = [], at = 0, lastKey = null;
    /** A fresh shuffled pass, its first fact swapped away when it is the fact just asked. */
    function dealPass() {
      pass = shuffle(pool, rng);
      at = 0;
      if (pass.length > 1 && pass[0].key === lastKey) {
        const j = 1 + Math.floor(rng() * (pass.length - 1));
        [pass[0], pass[j]] = [pass[j], pass[0]];
      }
    }
    /** The pass's next fact, never the one just asked while the pool has another. */
    function fromPass() {
      if (at >= pass.length) dealPass();
      if (pass[at].key === lastKey && pool.length > 1) {
        const later = pass.findIndex((f, i) => i > at && f.key !== lastKey);
        if (later > at) [pass[at], pass[later]] = [pass[later], pass[at]];
        else dealPass();   // only the fact just asked was left in this pass
      }
      return pass[at++];
    }
    return {
      next() {
        if (!pool.length) return null;
        let fact = null;
        const k = first.findIndex((f) => f.key !== lastKey || pool.length === 1);
        if (k >= 0) fact = first.splice(k, 1)[0];
        if (!fact) {
          const j = pocket.findIndex((p) => p.due <= 0 && (p.fact.key !== lastKey || pool.length === 1));
          if (j >= 0) fact = pocket.splice(j, 1)[0].fact;
        }
        if (!fact) {
          fact = fromPass();
          const owedAt = pocket.findIndex((p) => p.fact.key === fact.key);
          if (owedAt >= 0) pocket.splice(owedAt, 1);
        }
        for (const p of pocket) p.due--;   // the question just chosen is one of the others a booked fact waits for
        lastKey = fact.key;
        return fact;
      },
      missed(fact) {
        if (!fact || booked.has(fact.key)) return;
        booked.add(fact.key);
        pocket.push({ fact, due: BALLOON_COMEBACK_AFTER + Math.floor(rng() * 3) });
      },
      /** Facts booked and not yet asked again (for the tests). */
      get booked() { return pocket.map((p) => p.fact.key); }
    };
  }

  /**
   * One pull, the rope's whole rule in one pure step: `state` is { pos, pulls, grows } (pos negative toward Blue;
   * pulls in all; how many times the puddle has grown), `side` pulled `steps` steps. The rope moves, the pull is
   * counted, the puddle grows on every TUG_CLOSE_EVERY-th pull while its edge is more than a step from the middle,
   * and then `side` wins if the rope has reached or passed the edge on the other team's side. Only the side that
   * pulls can win: a team the growing puddle reaches on its own pull stands at the edge. Returns { pos, pulls, grows,
   * lines, grew, won } (won: the side, or null). tugRun and the test that walks every reachable state both use it.
   */
  function tugStep(state, side, steps) {
    const pos = state.pos + (side === "blue" ? -steps : steps);
    const pulls = state.pulls + 1;
    const grew = pulls % TUG_CLOSE_EVERY === 0 && tugEdge(state.grows) > 1;
    const grows = state.grows + (grew ? 1 : 0);
    const lines = tugEdge(grows);
    const won = (side === "blue" ? pos <= -lines : pos >= lines) ? side : null;
    return { pos, pulls, grows, lines, grew, won };
  }

  /** How many steps the puddle's edge is from the middle after it has grown `grows` times: never under 1. */
  function tugEdge(grows) {
    return Math.max(1, TUG_STEPS - grows);
  }

  /**
   * One round of Tug of war.
   *   pools    { blue, yellow }: each side's facts (questionPool of that side's tables). A plus or minus fact is
   *            refused by name, as duoRun does: the game is never on the younger side.
   *   rng      the round's random source; each side's questions get a source of their own made from it.
   *   helpers  { blue, yellow }: helper dogs on each team, 0 to TUG_HELPERS_MAX; a side pulls 1 + its helpers.
   *   owed     { blue, yellow }: facts each side still owed at the end of the last round, asked first.
   * ask(side)            { n, fact }: that side's question, the same until it is answered, or null once a side has won.
   * answer(side, given)  a number, or null for Pass. Returns { type, side, key, given, correct, steps, pos, lines,
   *                      grew, won }: type "right", "miss", "pass", or "ignored" (no question open for that side, an
   *                      unknown side, or the round already won; an ignored event has no key). A right answer moves
   *                      `pos` (negative is toward Blue) by the side's pull, counts a pull, grows the puddle on every
   *                      TUG_CLOSE_EVERY-th pull in all while its edge is more than a step from the middle (`grew`),
   *                      and then the side wins if the rope has reached or passed the edge on the other team's side
   *                      (`lines`: the steps from the middle to the edge). A miss or a Pass books the comeback.
   */
  function tugRun(pools, rng, helpers = {}, owed = {}) {
    for (const side of DUO_SIDES) {
      for (const f of pools[side] || []) {
        const op = factOp(f);
        if (isPlusMinus(op)) throw new Error("tugRun: " + shownValue(f) + " is a " + OP_TABLE[op].said + " fact, and Tug of war is not played with plus and minus facts");
      }
    }
    const help = { blue: tugHelpersOk(helpers.blue), yellow: tugHelpersOk(helpers.yellow) };
    const pull = { blue: 1 + help.blue, yellow: 1 + help.yellow };
    const streams = {};
    for (const side of DUO_SIDES) streams[side] = tugStream(pools[side] || [], mulberry32(Math.floor(rng() * 0x7fffffff)), owed[side] || []);
    let pos = 0, pulls = 0, grows = 0, winner = null;
    const open = { blue: null, yellow: null }, n = { blue: 0, yellow: 0 };
    const answered = { blue: 0, yellow: 0 }, right = { blue: 0, yellow: 0 };   // a right answer is a pull
    const missed = new Map();                         // key: fact, anyone missed or passed, for the end's list
    const owes = { blue: new Map(), yellow: new Map() };   // missed or passed and not answered right since (D11)
    const lines = () => tugEdge(grows);
    function ask(side) {
      if (winner || !DUO_SIDES.includes(side)) return null;
      if (open[side]) return open[side];
      const fact = streams[side].next();
      if (!fact) return null;
      n[side]++;
      open[side] = { n: n[side], fact };
      return open[side];
    }
    function answer(side, given) {
      if (winner || !DUO_SIDES.includes(side) || !open[side]) return { type: "ignored", side };
      const fact = open[side].fact;
      open[side] = null;
      answered[side]++;
      const isPass = given === null || given === undefined;
      const correct = !isPass && given === fact.answer;
      const event = { type: correct ? "right" : isPass ? "pass" : "miss", side, key: fact.key, given: isPass ? null : given, correct, steps: 0, pos, lines: lines(), grew: false, won: null };
      if (!correct) {
        streams[side].missed(fact);
        missed.set(fact.key, fact);
        owes[side].set(fact.key, fact);
        return event;
      }
      right[side]++;
      owes[side].delete(fact.key);
      const s = tugStep({ pos, pulls, grows }, side, pull[side]);
      pos = s.pos; pulls = s.pulls; grows = s.grows; winner = s.won;
      return Object.assign(event, { steps: pull[side], pos, lines: s.lines, grew: s.grew, won: winner });
    }
    return {
      ask, answer,
      get pos() { return pos; },
      get lines() { return lines(); },
      get pulls() { return pulls; },
      get winner() { return winner; },
      helpers: () => Object.assign({}, help),
      answered: () => Object.assign({}, answered),
      right: () => Object.assign({}, right),
      /** The rope as the words and the drawing read it: { pos, lines, pull }. */
      state: () => ({ pos, lines: lines(), pull: Object.assign({}, pull) }),
      /** The facts anyone missed or passed this round, once each, in table order. */
      missed: () => [...missed.values()].sort(compareFacts),
      /** The facts `side` missed or passed and has not answered right since, in table order: asked first next round. */
      owed: (side) => (owes[side] ? [...owes[side].values()].sort(compareFacts) : [])
    };
  }

  // ---------- Pull together (the younger side) ----------
  //
  // Issue #329, step 10 (plans/329-pm-look-and-games.md, "Pull together"): two children on one team, taking turns
  // on one set of keys, pull the park's dogs into the puddle. It is not a race, so its rules are not tugRun's (which
  // keeps refusing plus and minus facts): the rope pulls one step after EVERY turn, right or missed, once that
  // turn's answer tap is done, and the puddle's edge is PM_PULL_STEPS steps away, so the splash always follows the
  // last turn's pull and a miss costs nothing. Each side's questions come from its own tugStream, which deals its
  // pool and brings a miss back later in that side's own questions.

  const PM_PULL_TURNS = 10;                     // turns each child takes in a round
  const PM_PULL_STEPS = 2 * PM_PULL_TURNS;      // steps to the puddle's edge: one a turn, so the 20th pull reaches it

  /**
   * One round of Pull together.
   *   pools  { blue, yellow }: each side's plus and minus facts (pmPool at the level). A times or divide fact is
   *          refused by name, and so is an empty pool: the game is offered only where pmPool has facts.
   *   rng    the round's random source; each side's questions get a source of their own made from it, as tugRun does.
   * ask()          { n, side, fact }: the open turn (Blue first, then turn about), the same until it ends; null once
   *                the round is over.
   * answer(given)  the number tapped. Returns { type, side, key, given, correct, pulled, rope, splash }:
   *                "right"   a right first tap: the turn ends and the rope pulls a step.
   *                "miss"    a wrong first tap: the turn waits for the lit answer, and the fact comes back later.
   *                "lit"     the tap on the lit answer after a miss: the turn ends and the rope pulls a step.
   *                          `correct` is null, since the child tapped the answer shown, not one she knew.
   *                "ignored" any other tap: none open, or a waiting turn's other keys (no key on the event).
   *                Only "right" and "miss" are the child's own answers, the ones the screen may record.
   *                `rope` is the steps pulled so far; `splash` is true on the pull that reaches the edge.
   */
  function pmPullRun(pools, rng) {
    for (const side of DUO_SIDES) {
      const pool = pools[side] || [];
      if (!pool.length) throw new Error("pmPullRun: " + side + " has no facts");
      for (const f of pool) {
        const op = factOp(f);
        if (!isPlusMinus(op)) throw new Error("pmPullRun: " + shownValue(f) + " is a " + OP_TABLE[op].said + " fact, and Pull together is played with plus and minus facts only");
      }
    }
    const streams = {};
    for (const side of DUO_SIDES) streams[side] = tugStream(pools[side], mulberry32(Math.floor(rng() * 0x7fffffff)));
    let rope = 0, open = null, waiting = false;
    const ticks = { blue: 0, yellow: 0 };   // first-try right answers, for the end's two ten frames
    const missed = new Map();               // key: fact, anyone missed, for the tests (the end lists none)
    const done = () => rope >= PM_PULL_STEPS;
    // Turn n (from 1) is Blue's when n is odd: one turn, one pull, so the turn number is always the rope plus one.
    const sideOf = (n) => DUO_SIDES[(n - 1) % 2];

    function ask() {
      if (done()) return null;
      if (!open) {
        const n = rope + 1, side = sideOf(n);
        open = { n, side, fact: streams[side].next() };
      }
      return open;
    }
    /** The open turn ends: the rope pulls one step. */
    function pull(event) {
      rope++;
      open = null;
      waiting = false;
      return Object.assign(event, { pulled: true, rope, splash: rope === PM_PULL_STEPS });
    }
    function answer(given) {
      if (done() || !open) return { type: "ignored", pulled: false, rope, splash: false };
      const { side, fact } = open;
      const base = { side, key: fact.key, given };
      if (waiting) {
        if (given !== fact.answer) return { type: "ignored", side, pulled: false, rope, splash: false };
        return pull(Object.assign(base, { type: "lit", correct: null }));
      }
      if (given === fact.answer) {
        ticks[side]++;
        return pull(Object.assign(base, { type: "right", correct: true }));
      }
      waiting = true;
      streams[side].missed(fact);
      missed.set(fact.key, fact);
      return Object.assign(base, { type: "miss", correct: false, pulled: false, rope, splash: false });
    }
    /**
     * The open turn's question was shown by the drawn hand (task 10.6, question 11): it is not an answer, so nothing is counted and the rope
     * does not move. Its fact is booked to come back later in that child's questions, and the turn, still the same child's, is dealt another.
     */
    function shown() {
      if (done() || !open || waiting) return null;
      streams[open.side].missed(open.fact);
      open.fact = streams[open.side].next();
      return open;
    }
    return {
      ask, answer, shown,
      get rope() { return rope; },
      get done() { return done(); },
      get waiting() { return waiting; },
      /** Whose turn it is, or null once the round is over. */
      get side() { return done() ? null : sideOf(rope + 1); },
      ticks: () => Object.assign({}, ticks),
      /** The facts anyone missed this round, once each, in table order. */
      missed: () => [...missed.values()].sort(compareFacts)
    };
  }

  /**
   * What Pull together says as a turn opens (task 10.3 of Issue #329, "What VoiceOver hears"): one line, so nothing
   * replaces part of it before it is said. The result of the turn before ("Right." after a right first tap; nothing
   * after the tap on a lit answer, whose miss line was said already), then whose turn it is, then the question, then
   * how far the rope has come, which the owner picked on 2026-12-10 to join the turn's line, not to be a line of its
   * own: "Right. Now yellow. 5 plus 2. Rope 7 of 20." The first turn has pulled nothing, so it says no count:
   * "Blue first. 3 plus 4." `turn` is pmPullRun's ask(); the rope's count is the turn number less one, since every turn pulls once.
   */
  function pmPullTurnSaid(turn, right) {
    const who = turn.side === DUO_SIDES[0] ? "Blue" : "Yellow";
    const rope = turn.n - 1;
    return (right ? "Right. " : "") + (rope === 0 ? who + " first. " : "Now " + who.toLowerCase() + ". ") + pmQuestionSaid(turn.fact) +
      (rope > 0 ? " Rope " + rope + " of " + PM_PULL_STEPS + "." : "");
  }

  /**
   * The turn the drawn hand shows (task 10.6, question 11): the first turn's line with the tap, "Blue first. 3 plus 4. Tap 7." The hand is
   * hidden from screen readers, so this line says what it shows.
   */
  function pmPullShownSaid(turn) {
    return pmPullTurnSaid(turn, false) + " Tap " + turn.fact.answer + ".";
  }

  /**
   * The end of a round of Pull together, said as one team (task 10.3): "Blue and yellow, 15 right." `right` is the team's
   * first-try right answers, both children's together. Never a count each, so neither child is set against the other.
   */
  function pmPullEndSaid(right) {
    return "Blue and yellow, " + right + " right.";
  }

  /**
   * The helper dogs for the next round, after `winner` won with `pulls` ({ blue, yellow }, the right answers each
   * side made). A helped winner gives one helper back (a helper a grown-up set too); otherwise a win by a lot (the
   * winner's pulls at least TUG_BIG_WIN times the loser's, which counts a loser with none) gives the losing side one
   * more, up to TUG_HELPERS_MAX. Anything else leaves them as they were. Does not change its inputs.
   */
  function tugHelpersNext(helpers, winner, pulls) {
    const next = { blue: tugHelpersOk(helpers && helpers.blue), yellow: tugHelpersOk(helpers && helpers.yellow) };
    if (!DUO_SIDES.includes(winner) || !pulls) return next;
    const loser = duoOther(winner);
    if (next[winner] > 0) next[winner]--;
    else if ((pulls[winner] || 0) >= TUG_BIG_WIN * (pulls[loser] || 0)) next[loser] = Math.min(TUG_HELPERS_MAX, next[loser] + 1);
    return next;
  }

  /**
   * The stats after one Tug of war answer event: the only place the game writes them, and only for the side picked
   * to save (`saved`, or null for nobody). A right answer is an untimed right that never makes a fact fast
   * (untimedRightNotFast); a miss or a Pass is an untimed miss. The copy after a miss is never an event, so it is
   * never saved. Anything else (an ignored event, the other side's) returns `stats` itself.
   */
  function tugRecord(stats, event, saved, at = Date.now()) {
    if (!event || !saved || event.side !== saved || !event.key) return stats;
    if (!event.correct) return recordAnswer(stats, event.key, false, null, at);
    return untimedRightNotFast(stats, event.key, at);
  }

  /**
   * How many pulls of the other side `side`'s team can take before it is in the puddle, at `state` ({ pos, lines,
   * pull }): the steps from the rope to that team's edge, over the other side's pull, rounded up. 0 once it is in.
   */
  function tugPullsLeft(state, side) {
    const steps = side === "yellow" ? state.lines + state.pos : state.lines - state.pos;
    return Math.max(0, Math.ceil(steps / state.pull[duoOther(side)]));
  }

  /** "1 pull", "3 pulls". */
  const tugPulls = (n) => n + (n === 1 ? " pull" : " pulls");

  /**
   * The team nearer the puddle, in words, the one rule every sentence about the rope follows (Issue #239, D8):
   * the team at risk, counted in the pulls of the team pulling it. "Yellow is 3 pulls from the puddle." or, when the
   * two are the same, "Both teams are 6 pulls from the puddle." `tail` ends the sentence ("the puddle" or "it").
   */
  function tugRopeSaid(state, tail = "the puddle") {
    const b = tugPullsLeft(state, "blue"), y = tugPullsLeft(state, "yellow");
    if (b === y) return "Both teams are " + tugPulls(b) + " from " + tail + ".";
    const side = y < b ? "yellow" : "blue";
    return DUO_NAMES[side] + " is " + tugPulls(Math.min(b, y)) + " from " + tail + ".";
  }

  /** The rope in the board's own line, both teams: "Yellow is 3 pulls from the puddle. Blue is 7 pulls from it." */
  function tugRopeLine(state) {
    const b = tugPullsLeft(state, "blue"), y = tugPullsLeft(state, "yellow");
    if (b === y) return tugRopeSaid(state);
    const [near, far] = y < b ? ["yellow", "blue"] : ["blue", "yellow"];
    return DUO_NAMES[near] + " is " + tugPulls(Math.min(b, y)) + " from the puddle. " + DUO_NAMES[far] + " is " + tugPulls(Math.max(b, y)) + " from it.";
  }

  /** What is said when the puddle grows: "The puddle grows. Yellow is 3 pulls from it." */
  function tugGrowSaid(state) {
    return "The puddle grows. " + tugRopeSaid(state, "it");
  }

  /** The near-end line, when the team at risk is 2 pulls or fewer from the puddle, else null. The screen says it once a count. */
  function tugNearSaid(state) {
    const near = Math.min(tugPullsLeft(state, "blue"), tugPullsLeft(state, "yellow"));
    return near > 0 && near <= 2 ? tugRopeSaid(state) : null;
  }

  /** The copy prompt said after a miss: "Now type 21, then press Go." where the box waits for Go, else "Now type 21." */
  function tugCopySaid(fact, waits) {
    return "Now type " + fact.answer + (waits ? ", then press Go." : ".");
  }

  /**
   * What a half shows and says for its own answer event, as { shown: { text, tone }, said }: tone "good" is green,
   * "plain" the text color (a miss is never red, Issue #148). `state` is the rope after the event, for a right
   * answer's sentence. Signs are said as words. Null for an ignored event.
   *
   * A miss or a Pass also gives `copyShown` and `copySaid`, the line once the box takes the copy: the fact with
   * "Now type it." added. Through the pause before it the line is the fact alone, as Practice's is, so a child is
   * never told to type while the box ignores every key (the third learning review, finding 3).
   */
  function tugLine(event, state, fact) {
    if (!event || event.type === "ignored") return null;
    if (event.type === "right") return { shown: { text: "Right!", tone: "good" }, said: "Right. " + tugRopeSaid(state) };
    const whole = factShown(fact) + " = " + fact.answer;
    const lead = event.type === "pass" ? "Passed. " : "";
    const said = lead + factSaid(fact) + " is " + fact.answer + ".";
    return {
      shown: { text: lead + whole + ".", tone: "plain" },
      said,
      copyShown: { text: lead + whole + ". Now type it.", tone: "plain" },
      copySaid: said + " Now type it."
    };
  }

  /** A half's tables on the Ready step: "Tables: 6 and 7". */
  function tugTablesLine(tables) {
    return "Tables: " + tablesLabel(tables);
  }

  /** A half's helpers on the Ready step: "No dog helps you", "Pepper helps you", "Pepper and Olive help you". */
  function tugHelpersLine(side, count) {
    const names = TUG_HELPERS[side].slice(0, tugHelpersOk(count)).map(tugHelperName);
    if (!names.length) return "No dog helps you";
    return tablesLabel(names) + (names.length === 1 ? " helps you" : " help you");
  }

  /**
   * The note about next round's helpers, from the helpers this round had (`before`) and next round's (`after`), or
   * null when nothing changes: { side, dog, text }. The rule changes one side at a time.
   */
  function tugHelperNote(before, after) {
    for (const side of DUO_SIDES) {
      const was = tugHelpersOk(before && before[side]), now = tugHelpersOk(after && after[side]);
      if (now > was) {
        const dog = TUG_HELPERS[side][now - 1];
        // Says whose pulls grow and by how much, in the grade 3 words (the third learning review's note: "Each right
        // answer pulls 2." said neither whose answers nor 2 of what).
        const name = DUO_NAMES[side], far = (1 + now) + " times as far.";
        const text = now > 1
          ? "Next round, " + tugHelperName(dog) + " helps " + name + " too, so " + name + " pulls " + far
          : "Next round, " + tugHelperName(dog) + " helps " + name + " pull " + far;
        return { side, dog, text };
      }
      if (now < was) {
        const dog = TUG_HELPERS[side][was - 1];
        return { side, dog, text: "Next round, " + tugHelperName(dog) + " goes home." };
      }
    }
    return null;
  }

  /**
   * The end of a round, after a win: { title, rights (one line a side), together, note (the helper note or null),
   * facts (anyone missed or passed, in table order), saved (what was kept, in a sentence) }. Each child's right
   * answers are out of the questions they answered, so the question left open at the win is not counted. No stars,
   * times, or count of wins. `config` is the page's settings, for where the saved line says the answers were kept.
   */
  function tugEnd(run, saved, before, after, config) {
    const winner = run.winner || "blue", loser = duoOther(winner);
    const a = run.answered(), r = run.right();
    return {
      title: "Splash! " + DUO_NAMES[winner] + " pulls " + DUO_NAMES[loser] + " into the puddle.",
      rights: DUO_SIDES.map((side) => ({ side, text: DUO_NAMES[side] + ": " + r[side] + " of " + a[side] + " right." })),
      together: "Together you made " + tugPulls(run.pulls) + ".",
      note: tugHelperNote(before, after),
      facts: run.missed(),
      saved: duoSavedLine(saved, config)
    };
  }

  // ---------- Tug of war: the scene's arithmetic ----------
  //
  // The rope strip above the two halves. The owner first picked look B ("the camera stays on the rope", round two),
  // and after playing it asked for one that looks "more like tug of war" (Issue #252, 2026-11-30): the teams move and
  // dig in. So the ground, the trees, and the puddle stay put, the puddle marking the middle, and on every pull the
  // rope, the ribbon, and both teams slide a step toward the team that pulled, which leans back hard while the dragged
  // team skids. The puddle grows toward both teams as the edge comes in, so its edge is at the losing front dog's
  // mouth on the pull that wins. The numbers are
  // worked out here, where a node test can hold them (tests/tug-scene.test.js), and app.js draws them (tugSceneArt)
  // and moves them (tugScene), as the trail's strip is planned here (trailStripPlan) and drawn there.

  /**
   * Every dog a team can have, in the units of its own drawing: Leo's is app.js's dogMarkup (100 by 70, facing
   * right), and each friend's is its symbol in art/dog (40 by 36, facing left). `mouth` is where the dog holds the
   * rope (just under its nose); `hind` is the hind foot it leans back about, on the ground; `collar` is the collar its
   * team's scarf hides (x, y, width, height), with Leo's tag below his (`tag`: x, y, radius). tests/tug-scene.test.js
   * finds each collar in the dog's drawing, so a drawing whose collar moves fails there until this table follows.
   */
  const tugFriend = (symbol, mouth, collar) => Object.freeze({ symbol, box: [40, 36], faces: "left", mouth, hind: [28, 36], collar });
  const TUG_DOGS = Object.freeze({
    leo: Object.freeze({ symbol: null, box: [100, 70], faces: "right", mouth: [89, 34], hind: [32, 68], collar: [60, 33, 16, 6], tag: [68, 41, 2.6] }),
    biscuit: tugFriend("dg-friend-biscuit", [7.8, 17.2], [12.8, 18, 8.8, 3.2]),
    scout: tugFriend("dg-park-dog-scout", [8.2, 17.2], [12.8, 18.4, 8, 2.8]),
    daisy: tugFriend("dg-park-dog-daisy", [8.3, 16.8], [12.8, 18.4, 8, 2.8]),
    pepper: tugFriend("dg-friend-pepper", [8.2, 17.6], [12.8, 18.4, 8, 2.8]),
    olive: tugFriend("dg-friend-olive", [7.8, 14.8], [12, 16.8, 9.6, 3.2]),
    mabel: tugFriend("dg-friend-mabel", [8.2, 14.8], [12, 16, 9.6, 3.2]),
    pickle: tugFriend("dg-friend-pickle", [7, 19.2], [14.4, 20.4, 8, 3.2]),
    juniper: tugFriend("dg-friend-juniper", [7.8, 15.6], [12, 16.8, 9.6, 3.2]),
    finn: tugFriend("dg-friend-finn", [8.2, 17.6], [12.8, 18.4, 8, 2.8])
  });
  /** Each team before its helpers, the front dog first: Leo and Biscuit, and the park's regulars, Scout and Daisy. */
  const TUG_TEAMS = Object.freeze({ blue: Object.freeze(["leo", "biscuit"]), yellow: Object.freeze(["scout", "daisy"]) });
  /**
   * The scene's proportions. A dog is at most `tallest` of the strip's height, so the hill and the trees show above
   * the teams, and small enough that a step is at least `minStep` of a dog's height, so a pull shows at every width,
   * with room at each end for a team pulled all the way (TUG_STEPS steps) to stay inside the strip (Issue #252);
   * each dog stands over the one behind it by `overlap` of its width; `margin` px stay clear at each end. The ground
   * line is `feet` down the strip. A scarf is `scarf` of a dog's height wide: 0.33 is the least that hides every
   * collar (Olive's, the widest), so this leaves a tenth to spare (tests/tug-scene.test.js).
   */
  const TUG_SCENE = Object.freeze({ tallest: 0.6, minStep: 0.34, overlap: 0.3, margin: 8, feet: 0.85, scarf: 0.36 });

  /** A side's dogs with `helpers` helper dogs (tugHelpersOk's rule: 0 to TUG_HELPERS_MAX, anything else 0), the front dog first. */
  function tugTeam(side, helpers) {
    return TUG_TEAMS[side].concat(TUG_HELPERS[side].slice(0, tugHelpersOk(helpers)));
  }

  /**
   * Where a dog's team scarf goes, in px: the dog `id` drawn `dogH` tall with its box's top at `top`, and the middle
   * of its collar at `collarMid` across (as the dog is drawn, mirrored or not). The scarf's band (its symbol's units 1
   * to 19 across, from 1 down) is laid 0.3 of the dog's units above the collar's top, TUG_SCENE.scarf of the dog's
   * height wide. The scene and the table picker's small picture both lay scarves with it, so one collar table serves
   * both (tests/tug-scene.test.js holds every scarf over its collar).
   */
  function tugScarfBox(id, collarMid, top, dogH) {
    const d = TUG_DOGS[id], k = dogH / d.box[1], sw = dogH * TUG_SCENE.scarf, su = sw / 20;
    return { x: collarMid - 10 * su, y: top + (d.collar[1] - 0.3) * k - su, w: sw, h: 18 * su };
  }

  /**
   * Where everything stands at the start of a round in a strip `w` by `h` CSS px, with { blue, yellow } helper dogs
   * on each team. A step (the rope's move for one pull) is the same px on both sides; the front dogs hold the rope
   * TUG_STEPS + 1 steps from the middle, so a team pulled `lines` steps toward a puddle edge that is `lines` steps
   * from the middle has its front dog's mouth at that edge. Each end keeps TUG_STEPS steps clear behind the back dog,
   * the farthest a team is ever pulled, so the teams can move along still ground and stay in the strip (Issue #252).
   * A team with more dogs makes every dog a little smaller, both teams alike. Returns
   *   { w, h, cx, step, dogH, ground, hill (a path's d), trees [{ x, y, w, h }], path { y, h, mid, dots },
   *     puddle { cx, cy, rx, ry, edge } (drawn at its largest, a step short of the front dogs; tugScenePose scales it),
   *     rope { w, edge, light, lift }, ribbon { w, h, knot [x, y] },
   *     dogs { blue: [...], yellow: [...] }, each { id, side, i, symbol, x, y, w, h, flip, mouth [x, y], pivot [x, y],
   *       scarf { x, y, w, h } }, front dog first,
   *     dust { blue: [...], yellow: [...] } and splash { blue: [...], yellow: [...] }, boxes { x, y, w, h } at that
   *       side's front dog: the dust it raises while dragged, and the drops when it lands in the puddle }.
   * A dog that `flip`s is drawn mirrored: Blue's team faces right, toward the middle, and so does Leo's drawing alone.
   * `scene` is laid over TUG_SCENE for this plan: the app's own look hands over a smaller `minStep` (ios/look/look.js,
   * PULL), so its dogs are bigger and a pull is shorter, with the same clear ground behind each team. The website hands over nothing.
   */
  function tugScenePlan(w, h, helpers = {}, scene = {}) {
    const S = Object.assign({}, TUG_SCENE, scene), D0 = TUG_STEPS + 1, span = D0 + TUG_STEPS;   // span: steps from the middle to a back dog's room
    const teams = { blue: tugTeam("blue", helpers.blue), yellow: tugTeam("yellow", helpers.yellow) };
    const wide = (id) => TUG_DOGS[id].box[0] / TUG_DOGS[id].box[1];   // a dog's width for a height of 1
    const long = (ids) => ids.reduce((sum, id) => sum + wide(id), 0) - S.overlap * (ids.length - 1);
    const longest = Math.max(long(teams.blue), long(teams.yellow));
    const half = w / 2 - S.margin;
    const dogH = Math.min(h * S.tallest, half / (span * S.minStep + longest));
    const step = (half - longest * dogH) / span;
    const cx = w / 2, ground = Math.round(h * S.feet);
    const pathH = Math.max(9, dogH * 0.24), pathY = ground - pathH * 0.35;
    const path = { y: pathY, h: pathH, mid: pathY + pathH / 2, dots: Math.max(2, pathH * 0.18) };
    const dogs = {}, dust = {}, splash = {};
    for (const side of DUO_SIDES) {
      const sign = side === "blue" ? -1 : 1, facesRight = side === "blue";
      let mouthX = cx + sign * D0 * step;
      dogs[side] = teams[side].map((id, i) => {
        const d = TUG_DOGS[id], k = dogH / d.box[1], dw = d.box[0] * k;
        const flip = (d.faces === "right") !== facesRight;
        const across = (u) => (flip ? dw - u * k : u * k);   // a point's x from the box's left edge, as drawn
        const x = mouthX - across(d.mouth[0]), y = ground - d.hind[1] * k;
        const c = d.collar;
        const dog = {
          id, side, i, symbol: d.symbol, x, y, w: dw, h: dogH, flip,
          mouth: [mouthX, y + d.mouth[1] * k],
          pivot: [x + across(d.hind[0]), y + d.hind[1] * k],
          scarf: tugScarfBox(id, x + across(c[0] + c[2] / 2), y, dogH)
        };
        mouthX += sign * dw * (1 - S.overlap);
        return dog;
      });
      // Dust at the front dog's front paws, out toward its own side; drops where it lands, toward the middle. Each
      // is [along, up or down, size], in dog heights, from round two's film.
      const front = dogs[side][0], out = sign;   // out: away from the middle, toward this side's end of the strip
      dust[side] = [[0.05, 0, 0.13], [0.3, -0.06, 0.09], [0.5, 0.02, 0.07]].map(([along, dy, r]) => {
        const pw = r * dogH * 2.4, ph = pw * 13 / 20;   // the puff's symbol is 20 by 13, its foot at 11.5
        const px = front.mouth[0] + out * (along + 0.05) * dogH;
        return { x: px - pw / 2, y: ground + dy * dogH - ph * 11.5 / 13, w: pw, h: ph };
      });
      splash[side] = [[-0.6, -0.5, 0.07], [-0.32, -0.82, 0.06], [0, -0.95, 0.075], [0.32, -0.8, 0.06], [0.6, -0.48, 0.07], [-0.85, -0.15, 0.05], [0.85, -0.15, 0.05]].map(([along, up, r]) => {
        const dh = r * dogH * 2.6, dw = dh * 12 / 17;   // the drop's symbol is 12 by 17, point up
        const sx = front.mouth[0] - out * dogH * 0.35 + along * dogH;
        return { x: sx - dw / 2, y: ground + up * dogH, w: dw, h: dh };
      });
    }
    // The trees stand on the hill behind the teams, their feet at the same height at every size; in a short strip
    // (a phone sideways) a tree is made smaller to fit under the strip's top, rather than cut off by it.
    const treeFoot = ground - dogH * 0.72, tree = Math.min(dogH * 0.62, (treeFoot - 2) * 32 / 44), ropeW = Math.max(4, dogH * 0.1);
    return {
      w, h, cx, step, dogH, ground, path, dogs, dust, splash,
      hill: "M0 " + n2(ground - dogH * 1.05) + " Q " + n2(w * 0.25) + " " + n2(ground - dogH * 1.3) + " " + n2(w * 0.5) + " " + n2(ground - dogH * 1.08) +
        " T " + n2(w) + " " + n2(ground - dogH * 1.12) + " V " + h + " H 0 Z",
      trees: [w * 0.07, w * 0.93 - tree].map((x) => ({ x, y: treeFoot - tree * 44 / 32, w: tree, h: tree * 44 / 32 })),   // the tree's symbol is 32 by 44
      puddle: { cx, cy: path.mid, rx: (D0 - 1) * step, ry: Math.max(6, pathH * 0.72), edge: Math.max(2, dogH * 0.035) },
      rope: { w: ropeW, edge: ropeW + 3, light: Math.max(1, ropeW * 0.22), lift: ropeW * 0.22 },
      ribbon: { w: dogH * 0.4, h: dogH * 0.72, knot: [dogH * 0.2, dogH * 0.18] }   // the symbol's knot is at (10, 9) of 20 by 36
    };
  }
  /** A number to two places, for the path strings, so they stay short and the same number always reads the same. */
  function n2(v) { return Math.round(v * 100) / 100; }

  /**
   * How far a dog leans back, in degrees, for a phase of the round: standing at rest, 14 once the rope is tight (and
   * through the pulls: dug in, the way a tug of war team pulls, Issue #252; it was 9), and at the win the winners sit
   * back (24) while the losers stumble in, the front dog furthest (-22, the others -10).
   */
  function tugLean(phase, side, i) {
    if (phase === "rest") return 0;
    if (phase === "win-" + side) return 24;
    if (phase === "win-blue" || phase === "win-yellow") return i === 0 ? -22 : -10;
    return 14;
  }

  /** Where point `p` lands after a turn of `deg` degrees about `about`, clockwise on the screen (CSS's rotate). */
  function tugTurn(p, about, deg) {
    const a = deg * Math.PI / 180, dx = p[0] - about[0], dy = p[1] - about[1];
    return [about[0] + dx * Math.cos(a) - dy * Math.sin(a), about[1] + dx * Math.sin(a) + dy * Math.cos(a)];
  }

  /**
   * The scene at a moment of the round, for `plan` (tugScenePlan) and `state` { phase ("rest", "set", "win-blue",
   * "win-yellow"), pos, lines } (pos and lines as tugRun gives them; a pull past the edge is drawn at the edge):
   *   { shift: the teams' move in px along the still ground (the rope, the ribbon, the dust, and the splash go with
   *     them; positive is toward Yellow's end), puddle: its scale across (1 at its largest),
   *     dogs { blue: [{ deg, drop }], yellow: [...] } (each dog's turn about its hind foot, clockwise, and how far the
   *     losing front dog drops into the puddle), rope: the path's d through every mouth (slack between the front dogs
   *     at rest), ribbon [x, y]: the rope's middle }.
   * The rope's path has the same commands in every phase, so a browser that can glide one into another (CSS d) does.
   */
  function tugScenePose(plan, state) {
    const D0 = TUG_STEPS + 1, phase = state.phase || "rest";
    const lines = Math.max(1, Math.min(TUG_STEPS, Math.round(Number(state.lines) || TUG_STEPS)));
    const at = Math.max(-lines, Math.min(lines, Number(state.pos) || 0));
    const won = phase === "win-blue" || phase === "win-yellow";
    const dogs = {}, mouths = {};
    for (const side of DUO_SIDES) {
      mouths[side] = [];
      dogs[side] = plan.dogs[side].map((d) => {
        const lean = tugLean(phase, side, d.i), deg = side === "blue" ? -lean : lean;
        const drop = won && phase !== "win-" + side && d.i === 0 ? plan.dogH * 0.2 : 0;
        const m = tugTurn(d.mouth, d.pivot, deg);
        mouths[side].push([m[0], m[1] + drop]);
        return { deg, drop };
      });
    }
    // The rope runs from beyond Blue's back dog, through every mouth, to beyond Yellow's: a curve to each point whose
    // control is halfway (so a straight run), but at rest the run between the front dogs sags. Each control is halfway
    // across, so a curve's x moves evenly with its t, and the ribbon is the middle run's point at the strip's middle.
    const pts = mouths.blue.slice().reverse().concat(mouths.yellow);
    const tail = plan.dogH * 0.45, hang = plan.dogH * 0.1, middle = mouths.blue.length;
    let d = "M" + n2(pts[0][0] - tail) + " " + n2(pts[0][1] + hang), ribbon = null;
    pts.forEach((p, i) => {
      const a = pts[i - 1] || p;
      const ctrl = [(a[0] + p[0]) / 2, phase === "rest" && i === middle ? Math.max(a[1], p[1]) + plan.dogH * 0.22 : (a[1] + p[1]) / 2];
      d += " Q " + n2(ctrl[0]) + " " + n2(ctrl[1]) + " " + n2(p[0]) + " " + n2(p[1]);
      if (i === middle) {
        const t = (plan.cx - a[0]) / (p[0] - a[0]);
        ribbon = [plan.cx, (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * ctrl[1] + t * t * p[1]];
      }
    });
    const last = pts[pts.length - 1];
    d += " L " + n2(last[0] + tail) + " " + n2(last[1] + hang);
    return { shift: at * plan.step, puddle: (D0 - lines) / (D0 - 1), dogs, rope: d, ribbon };
  }

  // ---------- Pull together's scene (task 10.4 of plans/329-pm-look-and-games.md) ----------
  //
  // The children's team (Leo and the friend, the front dog first) stays where it stands; the park's dogs (Scout and Daisy) are
  // pulled toward the puddle, one step a pull, PM_PULL_STEPS steps in all, so the strip holds those steps once and the dogs
  // can be as big as it lets them be. The front dog of the park's team stands PM_PULL_STEPS steps from the puddle's edge at the
  // start and, on the 20th pull and no earlier, tips in at the edge. The rope the children pull in gathers in a coil behind
  // their back dog (one loop for every PM_PULL_LOOP pulls). There is no ribbon, and the puddle stays at its largest.
  const PM_PULL_LOOP = 4;
  const PM_PULL_SCENE = Object.freeze({ tallest: 0.54, minStep: 0.18, overlap: 0.3, margin: 8, feet: 0.85, scarf: 0.36, coil: 0.5, puddle: 0.55 });

  /**
   * Where everything stands in a strip `w` by `h` CSS px, with the same parts as tugScenePlan's answer and these more: `pull`
   * (the steps, PM_PULL_STEPS), `coil` { x, y, w, h, loops } (where the rope's loops lie, behind the children's back dog), and
   * `reach` { blue, yellow }: how far each team's dogs stretch from the front mouth, in px. A pull is `step` px, at least
   * `minStep` of a dog's height; the dogs are as tall as `tallest` of the strip lets them be.
   */
  function pmPullPlan(w, h, scene = {}) {
    const S = Object.assign({}, PM_PULL_SCENE, scene), N = PM_PULL_STEPS;
    const teams = { blue: tugTeam("blue", 0), yellow: tugTeam("yellow", 0) };
    // A team laid with its front mouth at 0 for a dog `dogH` tall: [{ id, i, x, y, w, h, ... }] and how far it reaches.
    const lay = (side, dogH, mouth, ground) => {
      const sign = side === "blue" ? -1 : 1, facesRight = side === "blue";
      let mouthX = mouth;
      return teams[side].map((id, i) => {
        const d = TUG_DOGS[id], k = dogH / d.box[1], dw = d.box[0] * k;
        const flip = (d.faces === "right") !== facesRight;
        const across = (u) => (flip ? dw - u * k : u * k);
        const x = mouthX - across(d.mouth[0]), y = ground - d.hind[1] * k, c = d.collar;
        const dog = {
          id, side, i, symbol: d.symbol, x, y, w: dw, h: dogH, flip,
          mouth: [mouthX, y + d.mouth[1] * k], pivot: [x + across(d.hind[0]), y + d.hind[1] * k],
          scarf: tugScarfBox(id, x + across(c[0] + c[2] / 2), y, dogH)
        };
        mouthX += sign * dw * (1 - S.overlap);
        return dog;
      });
    };
    const reachOf = (side) => {
      const dogs = lay(side, 1, 0, 0);
      return side === "blue" ? -Math.min(...dogs.map((d) => d.x)) : Math.max(...dogs.map((d) => d.x + d.w));
    };
    const unitsB = reachOf("blue"), unitsY = reachOf("yellow");   // in dog heights
    // The park's front dog's nose stands this far (in dog heights) before its mouth: the dog is over the puddle once its box is.
    const lead = Math.max(0, -lay("yellow", 1, 0, 0)[0].x);
    const room = w - 2 * S.margin, fixed = S.coil + unitsB + unitsY + 2 * S.puddle + lead;
    const dogH = Math.min(h * S.tallest, room / (fixed + (N - 1) * S.minStep));
    const step = (room - fixed * dogH) / (N - 1), rx = S.puddle * dogH, ground = Math.round(h * S.feet);
    const mouthB = S.margin + (S.coil + unitsB) * dogH, cx = mouthB + rx, mouthY = cx + rx + (lead * dogH) + (N - 1) * step;
    const pathH = Math.max(9, dogH * 0.24), pathY = ground - pathH * 0.35;
    const path = { y: pathY, h: pathH, mid: pathY + pathH / 2, dots: Math.max(2, pathH * 0.18) };
    const dogs = { blue: lay("blue", dogH, mouthB, ground), yellow: lay("yellow", dogH, mouthY, ground) };
    const dust = {}, splash = {};
    for (const side of DUO_SIDES) {
      const out = side === "blue" ? -1 : 1, front = dogs[side][0];
      dust[side] = [[0.05, 0, 0.13], [0.3, -0.06, 0.09], [0.5, 0.02, 0.07]].map(([along, dy, r]) => {
        const pw = r * dogH * 2.4, ph = pw * 13 / 20, px = front.mouth[0] + out * (along + 0.05) * dogH;
        return { x: px - pw / 2, y: ground + dy * dogH - ph * 11.5 / 13, w: pw, h: ph };
      });
      splash[side] = [[-0.6, -0.5, 0.07], [-0.32, -0.82, 0.06], [0, -0.95, 0.075], [0.32, -0.8, 0.06], [0.6, -0.48, 0.07], [-0.85, -0.15, 0.05], [0.85, -0.15, 0.05]].map(([along, up, r]) => {
        const dh = r * dogH * 2.6, dw = dh * 12 / 17, sx = front.mouth[0] - out * dogH * 0.35 + along * dogH;
        return { x: sx - dw / 2, y: ground + up * dogH, w: dw, h: dh };
      });
    }
    const treeFoot = ground - dogH * 0.72, tree = Math.min(dogH * 0.62, (treeFoot - 2) * 32 / 44), ropeW = Math.max(4, dogH * 0.1);
    const coilW = S.coil * dogH, coilLeft = S.margin;
    return {
      w, h, cx, step, dogH, ground, path, dogs, dust, splash, pull: N,
      hill: "M0 " + n2(ground - dogH * 1.05) + " Q " + n2(w * 0.25) + " " + n2(ground - dogH * 1.3) + " " + n2(w * 0.5) + " " + n2(ground - dogH * 1.08) +
        " T " + n2(w) + " " + n2(ground - dogH * 1.12) + " V " + h + " H 0 Z",
      trees: [w * 0.07, w * 0.93 - tree].map((x) => ({ x, y: treeFoot - tree * 44 / 32, w: tree, h: tree * 44 / 32 })),
      puddle: { cx, cy: path.mid, rx, ry: Math.max(6, pathH * 0.72), edge: Math.max(2, dogH * 0.035) },
      rope: { w: ropeW, edge: ropeW + 3, light: Math.max(1, ropeW * 0.22), lift: ropeW * 0.22 },
      ribbon: { w: dogH * 0.4, h: dogH * 0.72, knot: [dogH * 0.2, dogH * 0.18] },
      coil: { x: coilLeft, y: ground - dogH * 0.2, w: coilW, h: dogH * 0.2, loops: Math.floor(N / PM_PULL_LOOP) },
      reach: { blue: unitsB * dogH, yellow: unitsY * dogH }
    };
  }

  /**
   * The scene after `state.steps` pulls (0 to PM_PULL_STEPS; `state.phase` is "set" or, at the last pull, "win-blue"): the
   * park's dogs are `dx` px along toward the puddle, and every dog dug in (tugLean), the front one of the park's team
   * dropped into the puddle at the 20th pull. Returns { dx { blue, yellow }, dogs { blue, yellow: [{ deg, drop }] }, rope (a
   * path's d, with the same commands at every pull), coil (loops showing, one for every PM_PULL_LOOP pulls), puddle: 1 }.
   */
  function pmPullPose(plan, state) {
    const k = Math.max(0, Math.min(PM_PULL_STEPS, Math.round(Number(state.steps) || 0)));
    const phase = k >= PM_PULL_STEPS ? "win-blue" : "set", dx = { blue: 0, yellow: -k * plan.step };
    const dogs = {}, mouths = {};
    for (const side of DUO_SIDES) {
      mouths[side] = [];
      dogs[side] = plan.dogs[side].map((d) => {
        // Dug in at every pull (14), and at the 20th the children's team sits back a little (16) while the park's dogs stumble: the
        // front one (-16) tips into the puddle, dropping a tenth of its height. Less than Tug of war's win, so no dog leaves the strip.
        const lean = phase === "set" ? 14 : side === "blue" ? 16 : d.i === 0 ? -16 : -8, deg = side === "blue" ? -lean : lean;
        const drop = phase !== "set" && side === "yellow" && d.i === 0 ? plan.dogH * 0.1 : 0;
        const m = tugTurn(d.mouth, d.pivot, deg);
        mouths[side].push([m[0] + dx[side], m[1] + drop]);
        return { deg, drop };
      });
    }
    const pts = mouths.blue.slice().reverse().concat(mouths.yellow), tail = plan.dogH * 0.45, hang = plan.dogH * 0.1;
    let d = "M" + n2(pts[0][0] - tail) + " " + n2(pts[0][1] + hang);
    pts.forEach((p, i) => {
      const a = pts[i - 1] || p;
      d += " Q " + n2((a[0] + p[0]) / 2) + " " + n2((a[1] + p[1]) / 2) + " " + n2(p[0]) + " " + n2(p[1]);
    });
    const last = pts[pts.length - 1];
    d += " L " + n2(last[0] + tail) + " " + n2(last[1] + hang);
    return { dx, dogs, rope: d, coil: Math.floor(k / PM_PULL_LOOP), puddle: 1 };
  }

  // ---------- Dog to the park ----------
  //
  // Emmett's game. One run is one street of stops. Each stop is an obstacle
  // that takes one, two, or three right answers (small, medium, big), and
  // the street ends with a finale climbed one move per right answer. Size
  // sets pacing, never which facts: those come from pickNext, like practice.
  // A miss sits the dog down, shows the answer, and the fact comes back a
  // few right answers later as a stop's last question; anything still owed
  // is asked at the finale. Everything here is pure, so the screen only draws.

  const DOG_SIZES = Object.freeze({ small: 1, medium: 2, big: 3 });

  /**
   * Obstacle kinds. `w` and `h` are the box the art fills (the dog is 100 by
   * 70); `perch` lists the heights the dog rests on while climbing (the lid,
   * the seat, a rail, from the art in art/dog), so the moves to clear one are
   * perch.length + 1 and match its answers. A small obstacle is one hop (or
   * a tiptoe over the cat).
   */
  const DOG_KINDS = Object.freeze({
    "trash-can": { label: "a trash can", size: "small", w: 40, h: 52, perch: [] },
    puddle: { label: "a puddle", size: "small", w: 64, h: 10, perch: [] },
    cat: { label: "a sleeping cat", size: "small", w: 60, h: 28, perch: [], tiptoe: true },
    skateboard: { label: "a skateboard", size: "small", w: 64, h: 16, perch: [], ride: true },   // cleared, it can be ridden: a bonus question
    drain: { label: "a storm drain", size: "small", w: 64, h: 8, perch: [] },
    "ice-cream-cart": { label: "an ice cream cart", size: "medium", w: 76, h: 64, perch: [60] },
    "hot-dog-cart": { label: "a hot dog cart", size: "medium", w: 80, h: 66, perch: [44] },
    bench: { label: "a park bench", size: "medium", w: 72, h: 42, perch: [24] },
    fence: { label: "a fence", size: "big", w: 60, h: 72, perch: [39, 70] },
    hedge: { label: "a hedge", size: "big", w: 72, h: 66, perch: [34, 66] },
    // Shell Beach's own (Issue #123, plans/123-shell-beach.md). The crab is a tiptoe, as the cat is: it scuttles off.
    crab: { label: "a crab", size: "small", w: 48, h: 22, perch: [], tiptoe: true },
    bucket: { label: "a sand bucket", size: "small", w: 36, h: 40, perch: [] },
    "beach-ball": { label: "a beach ball", size: "small", w: 40, h: 40, perch: [] },
    seaweed: { label: "a pile of seaweed", size: "small", w: 62, h: 14, perch: [] },
    sandcastle: { label: "a sandcastle", size: "medium", w: 78, h: 62, perch: [40] },
    "beach-chair": { label: "a beach chair", size: "medium", w: 64, h: 50, perch: [28] },
    cooler: { label: "a cooler", size: "medium", w: 66, h: 44, perch: [44] },
    rock: { label: "a big rock", size: "big", w: 84, h: 74, perch: [38, 74] },
    crates: { label: "a stack of crates", size: "big", w: 80, h: 68, perch: [34, 68] },
    // Snowy Hill's own (Issue #124, plans/124-snowy-hill.md). The bunny is a tiptoe and hops off, as the crab scuttles;
    // the sled is a ride, as the skateboard is: cleared, Leo can hop on for one extra question.
    bunny: { label: "a bunny", size: "small", w: 48, h: 26, perch: [], tiptoe: true },
    snowball: { label: "a snowball", size: "small", w: 38, h: 36, perch: [] },
    ice: { label: "a patch of ice", size: "small", w: 64, h: 10, perch: [] },
    pinecones: { label: "a pile of pine cones", size: "small", w: 54, h: 22, perch: [] },
    sled: { label: "a sled", size: "small", w: 64, h: 18, perch: [], ride: true },
    snowman: { label: "a snowman", size: "medium", w: 58, h: 66, perch: [34] },
    log: { label: "a fallen log", size: "medium", w: 80, h: 34, perch: [34] },
    stump: { label: "a tree stump", size: "medium", w: 56, h: 44, perch: [44] },
    snowbank: { label: "a big snowbank", size: "big", w: 86, h: 70, perch: [36, 70] },
    logs: { label: "a stack of logs", size: "big", w: 80, h: 68, perch: [34, 68] },
    // Up and Away's own (Issue #125, plans/125-up-and-away.md). Leo floats over them in a balloon, so every rest is 64
    // or less and the balloon stays in the strip. The bird is a tiptoe (it flies off); the gust of wind is a ride, as
    // the skateboard is, with its own words (rideWords: the offer, its two buttons, what the dog does, and the miss).
    bird: { label: "a bird", size: "small", w: 44, h: 26, perch: [], tiptoe: true },
    kite: { label: "a kite", size: "small", w: 36, h: 40, perch: [] },
    puff: { label: "a puff of cloud", size: "small", w: 60, h: 26, perch: [] },
    gust: { label: "a gust of wind", size: "small", w: 64, h: 20, perch: [], ride: true,
      rideWords: { offer: "A gust of wind! Ride it? One extra question.", yes: "Ride it", no: "Float", rides: "rides the gust of wind!", miss: "floats this time." } },
    "big-cloud": { label: "a big cloud", size: "medium", w: 80, h: 50, perch: [34] },
    "rain-cloud": { label: "a rain cloud", size: "medium", w: 76, h: 52, perch: [40] },
    geese: { label: "a flock of geese", size: "medium", w: 80, h: 56, perch: [44] },
    "tall-cloud": { label: "a tall cloud", size: "big", w: 84, h: 62, perch: [30, 60] },
    "weather-vane": { label: "a weather vane", size: "big", w: 50, h: 62, perch: [30, 60] }
  });

  /**
   * A ridden kind's words (Issue #125): its own `rideWords` when it has them, as the gust of wind does, else the words
   * every board says, from its label (Issue #124): "A sled! Ride it? One extra question.", "Hop on" or "Walk", "hops on
   * and rides the sled!", and on a miss "walks this time." dogRideOffer and dogRideLine read them.
   */
  function rideWords(kind) {
    const k = DOG_KINDS[kind];
    if (k && k.rideWords) return k.rideWords;
    const label = k ? k.label : "a ride";
    return { offer: label.charAt(0).toUpperCase() + label.slice(1) + "! Ride it? One extra question.", yes: "Hop on", no: "Walk", rides: "hops on and rides the " + label.replace(/^an? /, "") + "!", miss: "walks this time." };
  }

  /**
   * The big thing at the end of a street: moves = perch.length + 1, one per
   * right answer. A climb (the default) goes up at `at`, the middle unless
   * the art says otherwise, and its last move comes down the far side, or
   * glides down a chute with `slide`. A crossing (`stones`) steps along
   * footholds spaced evenly, w / moves apart, then off the far end.
   */
  const DOG_FINALES = Object.freeze({
    "back-gate": { label: "the Back Gate", w: 100, h: 130, perch: [44, 88, 130] },
    "stepping-stones": { label: "the Stepping Stones", w: 300, h: 40, perch: [12, 12, 12, 12], stones: true },
    "rope-bridge": { label: "the Rope Bridge", w: 320, h: 64, perch: [22, 16, 16, 22], stones: true },
    "big-slide": { label: "the Big Slide", w: 160, h: 140, perch: [35, 70, 105, 140], at: 35, slide: true },
    // Shell Beach's. Each moves as one above does, so the walk needs nothing new: the tower's ramp is drawn on the
    // Big Slide's curve (the walk's CHUTE is keyed to it), the rocks and the tide pool are crossed like the stones.
    "lifeguard-tower": { label: "the Lifeguard Tower", w: 160, h: 140, perch: [35, 70, 105, 140], at: 35, slide: true, glide: "down the ramp!" },
    "big-rocks": { label: "the Big Rocks", w: 300, h: 44, perch: [16, 24, 18, 14], stones: true },
    "pier-steps": { label: "the Pier Steps", w: 110, h: 120, perch: [40, 80, 120] },
    "tide-pool": { label: "the Tide Pool", w: 320, h: 30, perch: [12, 12, 12, 12], stones: true },
    // Snowy Hill's (Issue #124), each again a move above: the fort is climbed as the Back Gate, the bridge and the pond
    // are crossed as the Rope Bridge and the Stones, and the sled run is the Big Slide's shape, whose glide down is
    // ridden on a sled (`board`: the kind the dog rides for the glide).
    "snow-fort": { label: "the Snow Fort", w: 100, h: 130, perch: [44, 88, 130] },
    "log-bridge": { label: "the Log Bridge", w: 320, h: 64, perch: [22, 16, 16, 22], stones: true },
    "ice-pond": { label: "the Ice Pond", w: 300, h: 40, perch: [12, 12, 12, 12], stones: true },
    "big-sled-run": { label: "the Big Sled Run", w: 160, h: 140, perch: [35, 70, 105, 140], at: 35, slide: true, glide: "down on the sled!", board: "sled" },
    // Up and Away's (Issue #125): crossings and one climb, so the walk needs nothing new, each kept low for the balloon.
    rooftops: { label: "the Rooftops", w: 300, h: 44, perch: [24, 36, 30, 20], stones: true },
    lighthouse: { label: "the Lighthouse", w: 70, h: 64, perch: [20, 40, 64] },
    "cloud-steps": { label: "the Cloud Steps", w: 320, h: 44, perch: [12, 22, 32, 42], stones: true },
    rainbow: { label: "the Rainbow", w: 320, h: 56, perch: [33, 53, 53, 33], stones: true }
  });

  /** The park's regulars: there from the first walk, so the park is never empty when the dog arrives. */
  const PARK_REGULARS = Object.freeze([{ id: "scout", name: "Scout" }, { id: "daisy", name: "Daisy" }]);

  const DOG_FRIENDS = Object.freeze([
    { id: "pepper", name: "Pepper" }, { id: "olive", name: "Olive" }, { id: "biscuit", name: "Biscuit" },
    { id: "pickle", name: "Pickle" }, { id: "mabel", name: "Mabel" }, { id: "juniper", name: "Juniper" },
    // Shell Beach's friends (Issue #123): they wait at the Beach Blanket, not in the park.
    { id: "coral", name: "Coral" }, { id: "finn", name: "Finn" }, { id: "skipper", name: "Skipper" }, { id: "pebbles", name: "Pebbles" },
    // Snowy Hill's friends (Issue #124): they wait at the Warm Cabin.
    { id: "maple", name: "Maple" }, { id: "bear", name: "Bear" }, { id: "flurry", name: "Flurry" }, { id: "nugget", name: "Nugget" },
    // Up and Away's friends (Issue #125, the owner's names): they wait at the Landing Field.
    { id: "sunny", name: "Sunny" }, { id: "puff", name: "Puff" }, { id: "robin", name: "Robin" }, { id: "comet", name: "Comet" }
  ]);

  /** What the park gains, one per finished walk, in this order; then it is full. */
  const PARK_PIECES = Object.freeze([
    { id: "bench", name: "a bench" }, { id: "pond", name: "a pond" }, { id: "tree", name: "a second tree" },
    { id: "flowers", name: "a flower bed" }, { id: "slide", name: "a slide" }, { id: "kite", name: "a kite" },
    { id: "duck", name: "a duck" }, { id: "blanket", name: "a picnic blanket" }, { id: "lamp", name: "a lamp post" },
    { id: "fountain", name: "a fountain" }, { id: "treehouse", name: "a tree house" }, { id: "bandstand", name: "a bandstand" }
  ]);

  /**
   * The streets. A recipe is the sizes in order; the rhythm rules are kept
   * by hand and checked by a test: the first two small, never two bigs in a
   * row, a small after every big, and a small or medium right before the
   * finale. `bone` is the stop index a bone lies after, `friendAt` the stop
   * the friend waits behind, `moment` the stop a question-free moment
   * follows. Answers for a street: the sizes added up plus the finale's moves.
   * From the third street on, one entry is a "fork": one big or three
   * smalls, the child's pick, which counts as a big for the rhythm. The
   * names are Emmett's (streets three to six named 2026-10-23).
   */
  const DOG_STREETS = Object.freeze([
    { id: "encino-circle", name: "Encino Circle", light: "morning", finale: "back-gate", friend: "pepper",
      recipe: ["small", "small", "medium", "small", "big", "small", "medium", "medium", "small", "big", "small"], bone: 2, friendAt: 6, moment: 7 },
    { id: "black-diamond-drive", name: "Black Diamond Drive", light: "evening", finale: "stepping-stones", friend: "olive",
      recipe: ["small", "small", "medium", "big", "small", "medium", "small", "big", "small", "medium", "small"], bone: 3, friendAt: 7, moment: 4 },
    { id: "oak-street", name: "Oak Street", light: "noon", finale: "rope-bridge", friend: "biscuit",
      recipe: ["small", "small", "medium", "fork", "small", "medium", "small", "big", "small", "medium", "small"], bone: 2, friendAt: 8, moment: 5 },
    { id: "main-street", name: "Main Street", light: "dusk", finale: "big-slide", friend: "pickle",
      recipe: ["small", "small", "big", "small", "medium", "small", "fork", "small", "medium", "small", "small"], bone: 3, friendAt: 7, moment: 4 },
    { id: "aura-avenue", name: "Aura Avenue", light: "morning", finale: "back-gate", friend: "mabel",
      recipe: ["small", "small", "medium", "small", "big", "small", "medium", "small", "fork", "small", "medium"], bone: 5, friendAt: 6, moment: 3 },
    { id: "squishy-square", name: "Squishy Square", light: "evening", finale: "stepping-stones", friend: "juniper",
      recipe: ["small", "small", "fork", "small", "medium", "small", "big", "small", "medium", "medium", "small"], bone: 4, friendAt: 8, moment: 6 }
  ]);

  /**
   * Shell Beach's streets (Issue #123), walked the way the neighborhood's are
   * and kept to the same rhythm rules; each has one fork, since a Pup has
   * walked the neighborhood already. Names are first suggestions; the owner
   * and the kids can rename any.
   */
  const BEACH_STREETS = Object.freeze([
    { id: "sandy-cove", name: "Sandy Cove", light: "morning", finale: "lifeguard-tower", friend: "coral",
      recipe: ["small", "small", "medium", "small", "fork", "small", "medium", "small", "big", "small", "medium"], bone: 2, friendAt: 6, moment: 3 },
    { id: "crab-rocks", name: "Crab Rocks", light: "noon", finale: "big-rocks", friend: "finn",
      recipe: ["small", "small", "big", "small", "medium", "small", "fork", "small", "medium", "small", "small"], bone: 3, friendAt: 7, moment: 5 },
    { id: "pier-walk", name: "Pier Walk", light: "evening", finale: "pier-steps", friend: "skipper",
      recipe: ["small", "small", "medium", "fork", "small", "medium", "small", "big", "small", "medium", "small"], bone: 2, friendAt: 8, moment: 5 },
    { id: "tide-pool-path", name: "Tide Pool Path", light: "dusk", finale: "tide-pool", friend: "pebbles",
      recipe: ["small", "small", "fork", "small", "medium", "small", "big", "small", "medium", "medium", "small"], bone: 4, friendAt: 8, moment: 6 }
  ].map(Object.freeze));

  /**
   * Snowy Hill's streets (Issue #124), on the beach's four recipes, which
   * already keep the rhythm rules. "Big Hill" stands for the issue's "the
   * Big One", so no name starts with a lowercase "the". Names are first
   * suggestions; the owner and the kids can rename any.
   */
  const HILL_STREETS = Object.freeze([
    { id: "bunny-hill", name: "Bunny Hill", light: "morning", finale: "snow-fort", friend: "maple",
      recipe: ["small", "small", "medium", "small", "fork", "small", "medium", "small", "big", "small", "medium"], bone: 2, friendAt: 6, moment: 3 },
    { id: "pine-run", name: "Pine Run", light: "noon", finale: "log-bridge", friend: "bear",
      recipe: ["small", "small", "big", "small", "medium", "small", "fork", "small", "medium", "small", "small"], bone: 3, friendAt: 7, moment: 5 },
    { id: "snowman-hill", name: "Snowman Hill", light: "evening", finale: "ice-pond", friend: "flurry",
      recipe: ["small", "small", "medium", "fork", "small", "medium", "small", "big", "small", "medium", "small"], bone: 2, friendAt: 8, moment: 5 },
    { id: "big-hill", name: "Big Hill", light: "dusk", finale: "big-sled-run", friend: "nugget",
      recipe: ["small", "small", "fork", "small", "medium", "small", "big", "small", "medium", "medium", "small"], bone: 4, friendAt: 8, moment: 6 }
  ].map(Object.freeze));

  /**
   * Up and Away's rides (Issue #125), walked the way the neighborhood's streets are and kept to the same rhythm
   * rules, one fork each. `below` is the place each one flies over, drawn far down in its backdrop (app.js SCENES.sky):
   * a place's id, or "all" for the Long Ride. Names approved by the owner 2026-11-11; the kids can rename any.
   */
  const SKY_STREETS = Object.freeze([
    { id: "rooftop-ride", name: "Rooftop Ride", light: "morning", finale: "rooftops", friend: "sunny", below: "neighborhood",
      recipe: ["small", "small", "medium", "small", "fork", "small", "medium", "small", "big", "small", "medium"], bone: 2, friendAt: 6, moment: 3 },
    { id: "seaside-ride", name: "Seaside Ride", light: "noon", finale: "lighthouse", friend: "puff", below: "shell-beach",
      recipe: ["small", "small", "big", "small", "medium", "small", "fork", "small", "medium", "small", "small"], bone: 3, friendAt: 7, moment: 5 },
    { id: "snowcap-ride", name: "Snowcap Ride", light: "evening", finale: "cloud-steps", friend: "robin", below: "snowy-hill",
      recipe: ["small", "small", "medium", "fork", "small", "medium", "small", "big", "small", "medium", "small"], bone: 2, friendAt: 8, moment: 5 },
    { id: "long-ride", name: "Long Ride", light: "dusk", finale: "rainbow", friend: "comet", below: "all",
      recipe: ["small", "small", "fork", "small", "medium", "small", "big", "small", "medium", "medium", "small"], bone: 4, friendAt: 8, moment: 6 }
  ].map(Object.freeze));

  const DOG_NAMES = Object.freeze(["Leo", "Biscuit", "Pepper", "Olive", "Scout", "Mabel", "Pickle", "Juniper", "Rocket", "Daisy", "Max", "Ruby"]);
  const DOG_COATS = Object.freeze(["blonde", "brown", "grey"]);
  const DOG_COMEBACK_AFTER = 3;   // right answers before a missed fact may come back
  const DOG_GENTLE_BELOW = 0.35;  // average mastery under this: bigs become mediums

  /** A street of any place, by id; null for an id no place knows. */
  function dogStreet(id) { return allStreets().find((s) => s.id === id) || null; }

  /** The neighborhood's streets, all open from the first day. A later place's are its own (placeStreets). */
  function openStreets() { return DOG_STREETS; }

  /** True when the chosen tables are mostly new in the operation being walked, so the street should ask less. */
  function dogGentle(tables, stats, settings, op = "mul") {
    const s = normalizeSettings(settings);
    const scores = tables.map((t) => tableProgress(t, stats, s.from, s.to, op).score);
    return scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length) < DOG_GENTLE_BELOW;
  }

  /**
   * Lay out a street: each recipe size becomes a stop with a kind of that
   * size, never the same kind twice running, dealt with the seed so a
   * replay looks different. A "fork" entry becomes one stop holding both
   * ways past it: `over`, one big (a medium when gentle), and `around`, one
   * small per answer the big asks (three, or two when gentle), all of
   * different kinds, so either way asks the same; dogRun swaps in the way
   * the child picks. Every stop has a `key`, unique on the street, for the
   * screen to name its drawings by. Returns the stops (with the bone,
   * friend, and moment marked on them), the finale, and the answers the
   * street asks.
   */
  function buildStreet(street, rng, gentle = false, opts = {}) {
    // Only the kinds of the street's own place: a beach street never meets a trash can (Issue #123). A street no
    // place lists (a test's own) draws from the neighborhood's.
    const place = placeOf(street.id) || DOG_PLACES[0];
    // A short street on the younger side (Issue #136): `opts.recipe` is the street's entry in PM_WALK_RECIPES, with
    // its own stops and its own bone, friend, and moment stops. A ride is an offer read in words, so a short street
    // never deals one. Without the option, the street is laid out exactly as before.
    const short = opts && opts.recipe ? opts.recipe : null;
    const plan = short || street;
    const byType = {};
    for (const id of place.kinds) { const k = DOG_KINDS[id]; if (short && k.ride) continue; (byType[k.size] = byType[k.size] || []).push(id); }
    const decks = {};
    let lastKind = null;
    /** The next kind of a size from its shuffled deck; a kind in `avoid` goes to the bottom while the deck has another. */
    function deal(size, avoid) {
      if (!decks[size] || !decks[size].length) decks[size] = shuffle(byType[size], rng);
      const deck = decks[size];
      let kind = deck.shift();
      for (let n = deck.length; avoid.includes(kind) && n > 0; n--) { deck.push(kind); kind = deck.shift(); }
      lastKind = kind;
      return kind;
    }
    const stopOf = (kind, index, key, marks) => {
      const k = DOG_KINDS[kind];
      return Object.assign({ index, key, kind, label: k.label, size: k.size, answers: DOG_SIZES[k.size], w: k.w, h: k.h, perch: k.perch, tiptoe: Boolean(k.tiptoe), ride: Boolean(k.ride) }, marks);
    };
    const unmarked = { bone: false, friend: null, moment: false };
    const stops = plan.recipe.map((rawSize, i) => {
      if (rawSize === "fork") {
        // The big stands off to the side of the deal: the first small around follows the stop before the fork.
        const before = lastKind;
        const over = stopOf(deal(gentle ? "medium" : "big", [before]), i, i + "-over", unmarked);
        const around = [];
        for (let j = 0; j < over.answers; j++) around.push(stopOf(deal("small", [before, ...around.map((a) => a.kind)]), i, i + "-around-" + j, unmarked));
        return Object.assign({ index: i, key: String(i), fork: true, kind: "fork", label: "a fork in the street", size: "fork", answers: over.answers, over, around }, unmarked);
      }
      const size = gentle && rawSize === "big" ? "medium" : rawSize;
      return stopOf(deal(size, [lastKind]), i, String(i), { bone: i === plan.bone, friend: i === plan.friendAt ? street.friend : null, moment: i === plan.moment });
    });
    const f = DOG_FINALES[street.finale];
    // `glide` is what the last move of a slide says ("down the slide!", or the tower's "down the ramp!").
    const finale = { id: street.finale, label: f.label, w: f.w, h: f.h, perch: f.perch, stones: Boolean(f.stones), slide: Boolean(f.slide), glide: f.slide ? f.glide || "down the slide!" : null, board: f.board || null, at: f.at === undefined ? f.w / 2 : f.at, answers: f.perch.length + 1 };
    const answers = stops.reduce((n, s) => n + s.answers, 0) + finale.answers;
    return { street, stops, finale, answers };
  }

  /**
   * The run itself: which question to ask and what an answer does.
   *   ask()            the next fact for the current stop (or the finale)
   *   answer(fact, ok) one answer: fills a move, or books a comeback
   *   askBone()        the bone's extra question; answerBone(fact, ok)
   *   choose(way)      at a fork, "over" or "around": the chosen stops take its place
   *   current()        where the run is, for the screen (fork: true while a fork waits)
   * `stats` is a function returning the latest per-fact stats, since the
   * screen records every answer as it happens. Rules, in order: after a
   * miss, a known fact (when at least three exist); at the finale, a known
   * fact for the last move, then owed facts oldest first, then the usual
   * draw; on a stop's last question, a comeback that is due; on the first
   * two stops, a known fact; otherwise pickNext over the facts that are not
   * owed. An owed fact never comes up by chance, unless every other fact is
   * owed (then one comes up early rather than the fact just asked twice
   * running), and the one just missed is never the next question. Whatever the finale could not fit is let go.
   * At a fork nothing is asked or answered until a way is chosen; the
   * chosen stops then run like any others, so comebacks, the gentle rule,
   * and the finale need nothing special.
   *
   * `opts.fresh` (a later place's walks, Issue #123): a function that is true
   * for a fact not learned yet (placeFresh). With it, the usual draw is made
   * from the fresh facts while any are left among those it would draw from,
   * and from all of them once none are. A fact that becomes known on the
   * walk (the live stats) is no longer fresh, and the finale's draw, like
   * the stops', never asks the fact just asked. The kind moments (a known fact on
   * the first two stops, after a miss, and for the finale's last move), the
   * comebacks, the owed facts at the finale, and the bone's question are
   * unchanged. Without it the run draws exactly as before.
   */
  function dogRun(built, pool, stats, rng, opts = {}) {
    const stops = built.stops.slice();   // the run's own list: a fork is swapped for the way chosen
    const finale = built.finale;
    let i = 0, filled = 0, lastKey = null, afterMiss = false, done = false;
    // { fact, due }: due is right answers still to go before it may return. A walk starts empty; a spot may hand in facts
    // it wants brought back (`owed`, Bone Meadow's bones), which every rule below then treats like a comeback.
    const pocket = (built.owed || []).map((o) => ({ fact: o.fact, due: o.due }));
    const atFinale = () => i >= stops.length;
    const atFork = () => !atFinale() && Boolean(stops[i].fork);
    const need = () => (atFinale() ? finale.answers : stops[i].answers);
    const level = (f) => factLevel(stats()[f.key]);
    const owedKey = (f) => pocket.some((p) => p.fact.key === f.key);
    /** The pool without the facts that are owed: those come back only as comebacks. */
    const free = () => { const f = pool.filter((x) => !owedKey(x)); return f.length ? f : pool; };
    const isKnown = (f) => level(f) === "known" || level(f) === "fast";
    /** A known fact, when the pool holds at least three; never the last one asked, never an owed one if it can be helped. */
    const anyKnown = () => {
      const all = pool.filter(isKnown);
      if (all.length < 3) return null;
      const fresh = all.filter((f) => f.key !== lastKey && !owedKey(f));
      const c = fresh.length ? fresh : all.filter((f) => f.key !== lastKey);
      return c.length ? c[Math.floor(rng() * c.length)] : null;
    };
    const pick = (f) => { lastKey = f.key; afterMiss = false; return f; };
    const owed = () => pocket.length;
    const due = () => DOG_COMEBACK_AFTER + Math.floor(rng() * 3);
    /**
     * The usual draw's facts: with opts.fresh, the ones among `list` not learned yet, while there are any, else `list`.
     * A fact learned on this walk (three right in a row, read from the live stats) stops counting as fresh, so a lone
     * fact still to learn stops crowding the walk once it is learned (Issue #123 review).
     */
    const freshFirst = (list) => {
      if (!opts.fresh) return list;
      const f = list.filter((x) => opts.fresh(x) && !isKnown(x));
      return f.length ? f : list;
    };

    function ask() {
      if (done || atFork()) return null;
      const last = need() - filled === 1;
      // After a miss the next question is always one the child knows, when there are enough to choose from.
      if (afterMiss) { const k = anyKnown(); if (k) return pick(k); }
      if (atFinale()) {
        // The street ends on a win: the last move is a known fact. Before that, what is owed, oldest first,
        // but never the fact that was just missed.
        if (last) { const k = anyKnown(); if (k) return pick(k); }
        const j = pocket.findIndex((p) => p.fact.key !== lastKey);
        if (j >= 0) return pick(pocket.splice(j, 1)[0].fact);
        // Never the fact just asked, as below: narrowed to the fresh facts, the list could hold that one alone.
        const notLast = free().filter((f) => f.key !== lastKey);
        return pick(pickNext(freshFirst(notLast.length ? notLast : free()), stats(), rng, lastKey));
      }
      if (last) {
        const d = pocket.findIndex((p) => p.due <= 0 && p.fact.key !== lastKey);
        if (d >= 0) return pick(pocket.splice(d, 1)[0].fact);
      }
      if (i < 2) { const k = anyKnown(); if (k) return pick(k); }
      // Never the fact just asked: once every other fact is owed, free() holds only that one, so an owed fact comes
      // up early instead, as in balloonRun (Issue #56, B10: the walk asked one fact up to three times running).
      // The fact just asked is taken out of the fallback too, before freshFirst narrows the list: handed the whole
      // pool, freshFirst could narrow it to the one fact still to learn, the one just asked, and pickNext cannot
      // keep the last key out of a list of one (review of the four places: asked up to three times running).
      // Only a pool of one fact has nothing else to ask. Without opts.fresh the draw is the same as before, since
      // pickNext already left the last key out of the whole pool.
      const notLast = (list) => list.filter((f) => f.key !== lastKey);
      const open = notLast(free());
      const others = open.length ? open : notLast(pool);
      return pick(pickNext(freshFirst(others.length ? others : pool), stats(), rng, lastKey));
    }
    function book(fact) {
      afterMiss = true;
      const j = pocket.findIndex((p) => p.fact.key === fact.key);
      if (j >= 0) pocket[j].due = due();
      else pocket.push({ fact, due: due() });
    }
    function answer(fact, correct) {
      if (done || atFork()) return null;
      const moves = need();
      const stop = atFinale() ? null : stops[i];   // reported back, so the screen knows what was climbed even once the run moves on
      if (!correct) { book(fact); return { correct: false, move: filled, moves, cleared: false, finale: atFinale(), stop, owed: owed() }; }
      filled++;
      const j = pocket.findIndex((p) => p.fact.key === fact.key);
      if (j >= 0) pocket.splice(j, 1);   // answered right by whatever path: no longer owed
      for (const p of pocket) p.due--;
      const cleared = filled >= moves;
      const out = { correct: true, move: filled, moves, cleared, finale: atFinale(), stop, owed: owed() };
      if (cleared) {
        if (atFinale()) { done = true; pocket.length = 0; }   // whatever the finale could not fit is let go
        else { i++; filled = 0; }
      }
      out.owed = owed();
      return out;
    }
    /** The bone's question: the oldest comeback if one is owed, else a sure thing, else the usual draw. */
    function askBone() {
      if (pocket.length) return pick(pocket[0].fact);
      return pick(anyKnown() || pickNext(free(), stats(), rng, lastKey));
    }
    function answerBone(fact, correct) {
      const idx = pocket.findIndex((p) => p.fact.key === fact.key);
      if (correct) { if (idx >= 0) pocket.splice(idx, 1); for (const p of pocket) p.due--; }
      else book(fact);
      return { correct, owed: owed() };
    }
    /** Take the fork's chosen way: its stops replace the fork where it stands. Null when there is no fork here, or no such way. */
    function choose(way) {
      if (!atFork() || (way !== "over" && way !== "around")) return null;
      const f = stops[i];
      stops.splice(i, 1, ...(way === "over" ? [f.over] : f.around));
      return current();
    }
    function current() {
      return { index: i, stop: atFinale() ? null : stops[i], finale: atFinale() ? finale : null, fork: atFork(), filled, need: done ? 0 : need(), owed: owed(), done };
    }
    return { ask, answer, askBone, answerBone, choose, current, get done() { return done; }, get owed() { return owed(); }, get owedKeys() { return pocket.map((p) => p.fact.key); } };
  }

  // The dog's own record, kept inside the progress object so one clear
  // wipes everything and the privacy page keeps listing three keys.
  // `namedAt` is when the name or coat was last chosen (0 if never), so a
  // signed-in merge keeps the latest choice. The name comes only from
  // DOG_NAMES (decided 2026-10-23): a typed name could identify a child, so
  // anything else, including a name typed before that, becomes the first one.

  function normalizeDog(raw) {
    const r = raw && typeof raw === "object" ? raw : {};
    const name = DOG_NAMES.includes(r.name) ? r.name : DOG_NAMES[0];
    const streets = {};
    for (const s of allStreets()) {
      const v = r.streets && r.streets[s.id];
      if (v && typeof v === "object") streets[s.id] = { walks: Math.max(0, Math.floor(Number(v.walks) || 0)), stars: Math.min(3, Math.max(0, Math.floor(Number(v.stars) || 0))), at: Number(v.at) || 0 };
    }
    const friends = Array.isArray(r.friends) ? r.friends.filter((f) => DOG_FRIENDS.some((d) => d.id === f)) : [];
    // A spot is in the record only once it has been finished, so a record without a run is dropped.
    const spots = {};
    for (const s of DOG_SPOTS) {
      const v = r.spots && r.spots[s.id];
      const runs = v && typeof v === "object" ? Math.max(0, Math.floor(Number(v.runs) || 0)) : 0;
      if (runs) spots[s.id] = Object.assign({ runs, at: Math.max(0, Number(v.at) || 0) }, s.picks ? { look: spotLook(s, v.look) } : {});
    }
    return {
      name,
      coat: DOG_COATS.includes(r.coat) ? r.coat : DOG_COATS[0],
      walks: Math.max(0, Math.floor(Number(r.walks) || 0)),
      streets,
      friends: [...new Set(friends)],
      bones: Math.max(0, Math.floor(Number(r.bones) || 0)),
      spots,
      namedAt: Math.max(0, Number(r.namedAt) || 0)
    };
  }

  /**
   * A stored record with any typed dog name replaced by the list's first
   * name, so a name typed under the old build does not stay in storage
   * (the app only shows normalized names, but a stored one would be saved
   * back as it was). Returns { progress, changed }. Does not mutate.
   */
  /**
   * What the round clock (#75) left in a record, removed (Issue #77): its
   * count bests, under keys ending "|balloon|<pace>|1m" or "|2m", and the
   * `clock` field on Balloon pop sessions. The stopwatch replaced the clock,
   * and the privacy page no longer names them. Returns { progress, changed }.
   */
  function withoutClockLeftovers(progress) {
    if (!progress || typeof progress !== "object") return { progress, changed: false };
    const old = /\|balloon\|[a-z]+\|(1m|2m)$/;
    const bests = progress.bests && typeof progress.bests === "object" ? progress.bests : null;
    const dropKeys = bests ? Object.keys(bests).filter((k) => old.test(k)) : [];
    const sessions = Array.isArray(progress.sessions) ? progress.sessions : null;
    const clocked = sessions ? sessions.some((x) => x && typeof x === "object" && "clock" in x) : false;
    if (!dropKeys.length && !clocked) return { progress, changed: false };
    const out = Object.assign({}, progress);
    if (dropKeys.length) { out.bests = Object.assign({}, bests); for (const k of dropKeys) delete out.bests[k]; }
    if (clocked) out.sessions = sessions.map((x) => { if (!x || typeof x !== "object" || !("clock" in x)) return x; const c = Object.assign({}, x); delete c.clock; return c; });
    return { progress: out, changed: true };
  }

  function withoutTypedDogName(progress) {
    const dog = progress && progress.dog;
    if (!dog || typeof dog !== "object" || DOG_NAMES.includes(dog.name)) return { progress, changed: false };
    return { progress: Object.assign({}, progress, { dog: Object.assign({}, dog, { name: DOG_NAMES[0] }) }), changed: true };
  }

  /** A finished walk: counts it, keeps the street's best stars, adds the friend and the bones. Does not mutate. */
  function markWalk(progress, streetId, starsEarned, friend, bones, at = Date.now()) {
    const dog = normalizeDog(progress.dog);
    const prev = dog.streets[streetId] || { walks: 0, stars: 0, at: 0 };
    const streets = Object.assign({}, dog.streets, { [streetId]: { walks: prev.walks + 1, stars: Math.max(prev.stars, starsEarned), at } });
    const friends = friend && !dog.friends.includes(friend) ? dog.friends.concat(friend) : dog.friends;
    return Object.assign({}, progress, { dog: Object.assign({}, dog, { walks: dog.walks + 1, streets, friends, bones: dog.bones + (bones || 0) }) });
  }

  /** The park pieces placed so far: one per walk and one per spot finished, in order, up to all twelve. */
  function parkPieces(progress) {
    const dog = normalizeDog(progress && progress.dog);
    return PARK_PIECES.slice(0, Math.min(PARK_PIECES.length, dog.walks + Object.keys(dog.spots).length));
  }

  /**
   * Where a row of waiting dogs is drawn, from a friends spot (x: the left
   * edge, y: where the front row's feet stand). Used by the picture at
   * the end of a Plus and Minus walk (app.js, pmEndPicture), in the park
   * and at each later place's end. The maps themselves are paw trails,
   * whose friends are placed by pawMapPlan and pawPlacePlan. Four to a row, 52 by 46 each,
   * side by side; from the fifth dog a second row stands half a dog right
   * and 30 up, behind the first. Two rows hold the eight dogs the
   * neighborhood's park can have (the regulars and the six friends).
   * Returns { i, x, y, w, h } in drawing order: the back row first, so the
   * front row stands in front of it. `i` is the dog's place in the list.
   */
  function mapParkSpots(count, x, y) {
    const W = 52, H = 46, PER_ROW = 4, ROW_UP = 30;
    const spots = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / PER_ROW);
      spots.push({ i, x: x + (i % PER_ROW) * W + row * W / 2, y: y - H - row * ROW_UP, w: W, h: H });
    }
    return spots.sort((a, b) => Math.floor(b.i / PER_ROW) - Math.floor(a.i / PER_ROW) || a.i - b.i);
  }

  /**
   * The street to suggest. With an operation, a street not walked in it yet
   * comes first (walkedIn, so old walks count for both); then, as always,
   * the open one walked least, earliest in the list on a tie. With no
   * operation it is that last rule alone, and with every street walked in
   * `op` the two agree. `placeId` names the place whose streets are picked
   * from (Issue #123): the neighborhood unless said, so "Another street"
   * after a beach walk stays at the beach.
   */
  function nextStreet(progress, op, placeId = "neighborhood") {
    const dog = normalizeDog(progress && progress.dog);
    const open = placeStreets(placeId);
    const walked = OPS.includes(op) ? walkedIn(progress, op) : null;
    let best = open[0], fewest = Infinity, bestNew = false;
    for (const s of open) {
      const n = dog.streets[s.id] ? dog.streets[s.id].walks : 0;
      const isNew = Boolean(walked) && !walked.includes(s.id);
      // A street new to this operation beats any that is not; among equals, fewer walks, and the first found keeps a tie.
      if ((isNew && !bestNew) || (isNew === bestNew && n < fewest)) { fewest = n; best = s; bestNew = isNew; }
    }
    return best;
  }

  // ---------- The paw trail map's layout (Issue #195) ----------
  //
  // Leo's neighborhood map as a paw trail (plans/195-paw-trail-map.md): six
  // round stones on one winding path to the park, on both sides (times tables
  // and division, "older"; Plus and Minus, "younger"). Where everything goes
  // is arithmetic, kept here so it is tested with no browser
  // (tests/paw-map-plan.test.js). Nothing here reads a screen: the page
  // measures the map's width, pawMapUnits turns it into drawing units, and
  // pawMapPlan says where things go in those units.
  //
  // The layout is three columns (left, middle, right), each stacked from the
  // top, so nothing in a column can overlap:
  //
  //   left:    stone 1, its name, the park,       stone 6, its name, Kite Hill
  //   middle:  Bone Meadow,       stone 2, name,  the empty lot, stone 5, name
  //   right:   stone 3, its name, Splash Pond,    stone 4, its name, the Picnic
  //
  // So the stones wind 1 (top left), 2 (lower, middle), 3 (top right), down
  // the right side, 4, 5 (lowest, middle), 6, and from 6 up into the park.
  // Each of the five gaps the bends leave sits between the two streets that
  // open its spot (DOG_SPOTS). The younger side has no names and its gaps
  // hold scenery that takes no tap; the arithmetic is the same.

  const PAW_PX_PER_UNIT = 0.4075;   // one unit on a phone: 800 units across a 390 px phone's 326 px map
  const PAW_UNITS_MIN = 628;        // a 320 px phone's 256 px map
  const PAW_UNITS_MAX = 800;        // a 390 px phone and everything wider
  const PAW_NARROW = 720;           // under this many units the columns stand closer and the park holds fewer dogs
  const PAW_PLATE = 11;             // the yellow plate of the stone up next reaches this far past the stone
  const PAW_PLATE_CLEAR = 15;       // and stays this far (6 px on a phone) from every picture
  const PAW_TAP_GAP = 15;           // two tap areas stay this far apart (6.1 px on a phone; the floor is 6)
  const PAW_STONE_RING = 17;        // a stone's focus ring: its outer edge this far past the stone
  const PAW_SPOT_RING = 7;          // a spot's focus ring: its outer edge this far past the picture
  const PAW_EDGE = 12;              // a gap's box stays this far from the map's edge, so its ring is inside the map
  const PAW_PATH_WIDTH = 36;        // the sand path's width
  // The path's shape. Where it bends down the right side, its two points sit PAW_BEND under stone 3 and over
  // stone 4: near enough that it leaves stone 3 sideways and turns down beyond that stone's name, not across the
  // name's corner. Between stones 4 and 5, and 5 and 6, it passes a point PAW_SWING_ACROSS of the way to the
  // outer column and PAW_SWING under the upper stone's middle, so on a narrow phone it runs beside the names
  // under stones 4 and 6. PAW_TURN is the corner it rounds where it turns into the park.
  const PAW_BEND = 48, PAW_SWING = 37, PAW_SWING_ACROSS = 0.55, PAW_TURN = 26;
  // Street names (older side): 35 units is 14.3 px on a phone, over the 14 px floor Issue #149 asks for (the
  // plan's decision 14). Lines are 36 apart; a name's box has 9 units beyond its lines for the letters' tails.
  const PAW_FONT = 35, PAW_LINE = 36, PAW_NAME_PAD = 9;
  // Node cannot measure text. A word's width is taken as 0.56 of the type size a letter, wide for this typeface's
  // letters, so a name's box errs large. tools/map-check.js measures the real ink once the map is drawn.
  const PAW_LETTER = 0.56;
  // A friend in the park is the dog art's 52 by 46 box, drawn smaller. A second row stands half a dog to the
  // right and 30 (at full size) up, behind the first, as mapParkSpots does it at the end of a walk.
  const PAW_FRIEND_W = 52, PAW_FRIEND_H = 46, PAW_FRIEND_ROW_UP = 30, PAW_FRIENDS_PER_ROW = 4;
  // What the two sides do differently. `h` is the drawing's height; `r` a stone's radius (`rNarrow` under
  // PAW_NARROW units: the younger stones give way a little so the path shows between them); `top` is the space
  // over stones 1 and 3; `inset` is the space right of column three for the path's bend; `meadowB` is the foot of
  // the gap over stone 2; `parkH` and `pondH` are the heights of the park and of the room the pond's column has;
  // `foot` is the space under stone 5 (and its name); `lotHalf` is half the width of the gap between stones 2
  // and 5 where there is room for it.
  const PAW_SIDES = Object.freeze({
    older: Object.freeze({ h: 772, r: 70, rNarrow: 70, top: 18, inset: 58, meadowB: 126, parkH: 137, pondH: 140, foot: 8, lotHalf: 96 }),
    younger: Object.freeze({ h: 636, r: 80, rNarrow: 72, top: 20, inset: 48, meadowB: 122, parkH: 130, pondH: 126, foot: 38, lotHalf: 100 })
  });
  // The five gaps in the order they are read (and the order of the five sentences under the older map).
  const PAW_GAP_ORDER = Object.freeze(["meadow", "pond", "doghouse", "picnic", "hill"]);

  /** A number to one decimal place, so the plan's numbers are short and the same on every machine. */
  function pawRound(n) {
    return Math.round(n * 10) / 10;
  }

  /**
   * The drawing's width in units for a map that measures `widthPx` CSS px
   * across. One unit is 0.4075 px on a phone, so between a 320 px phone (a
   * 256 px map, 628 units) and a 390 px phone (326 px, 800 units) a stone, a
   * name, and a picture keep their size in px and the columns move closer
   * instead. Wider than that the drawing stays 800 units and every unit
   * grows; narrower it stays 628 and every unit shrinks. A whole number, so
   * the page redraws only when it changes. A width that is no measure (the
   * map is not on the page yet) gives 800.
   */
  function pawMapUnits(widthPx) {
    if (typeof widthPx !== "number" || !Number.isFinite(widthPx) || widthPx <= 0) return PAW_UNITS_MAX;
    return Math.max(PAW_UNITS_MIN, Math.min(PAW_UNITS_MAX, Math.round(widthPx / PAW_PX_PER_UNIT)));
  }

  /**
   * A smooth line through `pts` ([x, y] each) as cubic curves, each
   * [x0, y0, x1, y1, x2, y2, x3, y3]: a Catmull-Rom spline, so the line
   * passes through every point and bends gently between them.
   */
  function pawCurves(pts) {
    const curves = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i - 1] || pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] || c;
      curves.push([b[0], b[1], b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(pawRound));
    }
    return curves;
  }

  /** A straight stretch from (x0, y0) to (x1, y1) as a cubic curve, so the whole path is one kind of piece. */
  function pawLine(x0, y0, x1, y1) {
    return [x0, y0, x0 + (x1 - x0) / 3, y0 + (y1 - y0) / 3, x0 + 2 * (x1 - x0) / 3, y0 + 2 * (y1 - y0) / 3, x1, y1].map(pawRound);
  }

  /**
   * Where everything on the paw trail map goes, in drawing units, for a
   * drawing `units` wide (pawMapUnits; brought into 628 to 800) on `side`
   * ("younger" for Plus and Minus; anything else is the older side). All
   * boxes are { l, t, r, b }. Returns:
   *
   *   side, units, height, narrow
   *   stone    { r, plate, ring }: a stone's radius, how far the plate of the
   *            stone up next reaches from its middle, and how far its focus
   *            ring's outer edge does
   *   font     { size, line }: the street names' type size and line height
   *   stones   six, in the streets' order: { id, n (1 to 6), x, y, tap (the
   *            stone's own square, so a finger at its corner still finds
   *            it), name }. `name` is null on the younger side; on the older
   *            it is the name's box under the stone with `lines`, one word a
   *            line: { text, x (the middle), y (the baseline) }
   *   gaps     five, in reading order (meadow, pond, doghouse, picnic,
   *            hill): { id, between (the two streets that open the spot),
   *            tap (the box that takes a tap on the older side), pic (the
   *            box the picture is drawn in, inside `tap` and clear of every
   *            plate), ring (the outer edge of its focus ring) }
   *   park     its box, with `end` (where the path ends, at the bowl), `leo`
   *            ({ x, feet, w, h }: where the dog waits when the next walk is
   *            elsewhere), and `friends`: a place for each friend that fits,
   *            { i, row (0 the front), x, y, w, h }
   *   friends  how many friends fit (3 on the narrowest phones, up to 8)
   *   path     { width, curves }: the sand path as cubic curves, from stone 1
   *            through each stone to stone 6, up into the park, and along
   *            its foot to the bowl
   */
  function pawMapPlan(units, side) {
    const w = Math.max(PAW_UNITS_MIN, Math.min(PAW_UNITS_MAX, Math.round(Number(units)) || PAW_UNITS_MAX));
    const younger = side === "younger", k = younger ? PAW_SIDES.younger : PAW_SIDES.older;
    const narrow = w < PAW_NARROW, h = k.h, r = narrow ? k.rNarrow : k.r;
    const streets = DOG_PLACES[0].streets;
    const reach = r + PAW_PLATE + PAW_PLATE_CLEAR;   // a picture's edge is at least this far from a stone's middle

    // The three columns. The path bends down the map's right side, `xr` in from the edge; the middle column sits
    // a little right of half way, which gives the park and Kite Hill their width.
    const xr = w - 28;
    const c1 = (narrow ? 22 : 40) + r, c3 = xr - r - k.inset, c2 = Math.round(c1 + 0.55 * (c3 - c1));
    const colX = [c1, c2, c3, c3, c2, c1];

    // A name's words, its height under its stone, and half its width (the widest word).
    const words = streets.map((s) => (younger ? [] : dogStreet(s.id).name.split(" ")));
    const nameH = words.map((ws) => (ws.length ? PAW_NAME_PAD + PAW_LINE * ws.length : 0));
    const nameHalf = words.map((ws) => pawRound(ws.reduce((most, word) => Math.max(most, word.length), 0) * PAW_LETTER * PAW_FONT / 2));

    // Each column stacked from the top. Stones 1 and 3 stand at the top; stone 2 under the meadow's gap; stone 6
    // under the park; stone 4 under the pond; stone 5 as low as its name lets it go.
    const ys = [];
    ys[0] = ys[2] = k.top + r;
    ys[1] = k.meadowB + PAW_TAP_GAP + r;
    ys[4] = h - k.foot - nameH[4] - r;
    // The park starts under stone 1's name, or, with no name (the younger side), clear of stone 1's plate.
    const parkT = ys[0] + r + nameH[0] + (younger ? PAW_PLATE + 4 : 8);
    const pondT = ys[2] + r + nameH[2] + 8;
    ys[5] = parkT + k.parkH + 14 + r;
    ys[3] = pondT + k.pondH + PAW_PLATE + r;

    const stones = streets.map((s, i) => {
      const x = colX[i], y = ys[i];
      const name = younger ? null : {
        l: pawRound(x - nameHalf[i]), t: y + r, r: pawRound(x + nameHalf[i]), b: y + r + nameH[i],
        // The first baseline is one type size and 2 units under the stone; then a line height a word.
        lines: words[i].map((text, n) => ({ text, x, y: y + r + PAW_FONT + 2 + n * PAW_LINE }))
      };
      return { id: s.id, n: i + 1, x, y, tap: { l: x - r, t: y - r, r: x + r, b: y + r }, name };
    });
    // The foot of stone i with its name, and its top: what the gap under or over it is measured from.
    const footOf = (i) => ys[i] + r + nameH[i];
    const topOf = (i) => ys[i] - r;
    // A picture under a stone with no name (the younger side) starts clear of that stone's plate; under a name
    // the tap gap has already made the room.
    const under = younger ? PAW_PLATE + PAW_PLATE_CLEAR - PAW_TAP_GAP : 0;

    // The five gaps: a tap box, and inside it the picture's box, held back so that the plate of any stone up
    // next stays PAW_PLATE_CLEAR from it.
    const park = { l: 10, t: parkT, r: c2 - reach, b: parkT + k.parkH };
    // The lot's box stays a tap gap from the squares of stones 6 and 4 on either side of it.
    const lotHalf = Math.min(k.lotHalf, c3 - r - PAW_TAP_GAP - c2, c2 - c1 - r - PAW_TAP_GAP);
    const lotPicHalf = Math.min(lotHalf, c3 - c2 - reach, c2 - c1 - reach);
    // The pond sits right of stone 2's column and left of the path's bend (the bend's middle line is xr - 12).
    const pondL = Math.max(c2 + Math.max(r, nameHalf[1]) + PAW_TAP_GAP, c3 - 150);
    const boxes = {
      meadow: {     // between stones 1 and 3, over stone 2
        tap: { l: c1 + r + PAW_TAP_GAP, t: PAW_EDGE, r: c3 - r - PAW_TAP_GAP, b: k.meadowB },
        pic: { l: c1 + reach, t: PAW_EDGE, r: c3 - reach, b: topOf(1) - PAW_PLATE - PAW_PLATE_CLEAR }
      },
      pond: {       // inside the bend from stone 3 to stone 4
        tap: { l: pondL, t: footOf(2) + PAW_TAP_GAP, r: xr - 34, b: topOf(3) - PAW_TAP_GAP },
        pic: { l: Math.max(pondL + 5, c2 + reach), t: footOf(2) + PAW_TAP_GAP + under, r: xr - 39, b: topOf(3) - PAW_PLATE - PAW_PLATE_CLEAR }
      },
      doghouse: {   // between stones 2 and 5
        tap: { l: c2 - lotHalf, t: footOf(1) + PAW_TAP_GAP, r: c2 + lotHalf, b: topOf(4) - PAW_TAP_GAP },
        pic: { l: c2 - lotPicHalf, t: footOf(1) + PAW_TAP_GAP + under, r: c2 + lotPicHalf, b: topOf(4) - PAW_PLATE - PAW_PLATE_CLEAR }
      },
      picnic: {     // under stone 4, beside stone 5
        tap: { l: c2 + r + PAW_TAP_GAP, t: footOf(3) + PAW_TAP_GAP, r: w - PAW_EDGE, b: h - PAW_EDGE },
        pic: { l: c2 + reach, t: footOf(3) + PAW_TAP_GAP + under, r: w - PAW_EDGE, b: h - PAW_EDGE }
      },
      hill: {       // under stone 6, beside stone 5
        tap: { l: PAW_EDGE, t: footOf(5) + PAW_TAP_GAP, r: c2 - r - PAW_TAP_GAP, b: h - PAW_EDGE },
        pic: { l: PAW_EDGE, t: footOf(5) + PAW_TAP_GAP + under, r: c2 - reach, b: h - PAW_EDGE }
      }
    };
    const tidy = (box) => ({ l: pawRound(box.l), t: pawRound(box.t), r: pawRound(box.r), b: pawRound(box.b) });
    const gaps = PAW_GAP_ORDER.map((id) => {
      const pic = tidy(boxes[id].pic);
      return {
        id, between: dogSpot(id).opensAfter.slice(), tap: tidy(boxes[id].tap), pic,
        ring: { l: pic.l - PAW_SPOT_RING, t: pic.t - PAW_SPOT_RING, r: pic.r + PAW_SPOT_RING, b: pic.b + PAW_SPOT_RING }
      };
    });

    // The park: the path ends at a bowl near its right, the dog waits behind the bowl, and the friends stand in
    // rows from its left, as many as fit left of the dog.
    const end = { x: park.r - (narrow ? 46 : 50), y: park.b - 28 };
    const leoW = narrow ? 70 : 88;
    const leo = { x: end.x, feet: end.y - 22, w: leoW, h: pawRound(leoW * 78 / 100) };   // the dog's art is 100 by 78 with a crown's room
    const scale = narrow ? 0.62 : 0.77, fw = pawRound(PAW_FRIEND_W * scale), fh = pawRound(PAW_FRIEND_H * scale);
    const left = park.l + 12, feet = end.y - 24, room = leo.x - leo.w / 2 - 4 - left;
    // The narrowest phones show one row of three at most (the plan's decision 13); wider, a row of up to four
    // and a second row behind it.
    const front = Math.max(0, Math.min(narrow ? 3 : PAW_FRIENDS_PER_ROW, Math.floor(room / fw)));
    const back = narrow ? 0 : Math.max(0, Math.min(front, Math.floor((room - fw / 2) / fw)));
    const friends = [];
    for (let i = 0; i < front + back; i++) {
      const row = i < front ? 0 : 1, n = row ? i - front : i;
      friends.push({ i, row, x: pawRound(left + n * fw + row * fw / 2), y: pawRound(feet - fh - row * PAW_FRIEND_ROW_UP * scale), w: fw, h: fh });
    }

    // The path: through the six stones in order, round the right side between 3 and 4, then from stone 6
    // straight up into the park, round a corner, and along the park's foot to the bowl.
    const pts = stones.map((s) => [s.x, s.y]);
    pts.splice(3, 0, [xr - 12, ys[2] + PAW_BEND], [xr - 12, ys[3] - PAW_BEND]);
    // Between stones 4 and 5, and between 5 and 6, it swings out sideways before it drops.
    pts.splice(6, 0, [Math.round(c2 + PAW_SWING_ACROSS * (c3 - c2)), ys[3] + PAW_SWING]);
    pts.splice(8, 0, [Math.round(c2 - PAW_SWING_ACROSS * (c2 - c1)), ys[5] + PAW_SWING]);
    const s6 = stones[5], turn = PAW_TURN;
    const curves = pawCurves(pts);
    curves.push(pawLine(s6.x, s6.y, s6.x, end.y + turn));
    // The corner: a quarter turn, as a cubic with its handles two thirds of the way to the corner's point.
    curves.push([s6.x, end.y + turn, s6.x, end.y + turn / 3, s6.x + turn / 3, end.y, s6.x + turn, end.y].map(pawRound));
    curves.push(pawLine(s6.x + turn, end.y, end.x, end.y));

    return {
      side: younger ? "younger" : "older", units: w, height: h, narrow,
      stone: { r, plate: r + PAW_PLATE, ring: r + PAW_STONE_RING },
      font: { size: PAW_FONT, line: PAW_LINE },
      stones, gaps,
      park: Object.assign(tidy(park), { end, leo, friends }),
      friends: friends.length,
      path: { width: PAW_PATH_WIDTH, curves }
    };
  }

  // ---------- end of the paw trail map's layout ----------

  // ---------- The later places' paw trails: their layouts (Issue #196) ----------
  //
  // Shell Beach, Snowy Hill, and Up and Away as paw trails
  // (plans/196-later-places-paw-trails.md, option A): four round stones on
  // one path to the place's end, each place with a trail of its own. The
  // stones, plates, rings, and names are the neighborhood's, so the shared
  // drawers draw them. As above, this is arithmetic with no screen in it,
  // held by tests/paw-place-plan.test.js at every width from 628 to 800 units.
  //
  //   Shell Beach   a wave along the shore: low, high, low, high. The rocks,
  //                 the pier, and the tide pools stand at the water's edge
  //                 over stones 2, 3, and 4; the path comes back along the
  //                 foot to the Beach Blanket.
  //   Snowy Hill    four steps down from the top left, the slope's line and
  //                 the pale sky over them. The snowman stands uphill of
  //                 stone 3; the path loops back along the foot to the Warm
  //                 Cabin, at the foot on the left.
  //   Up and Away   an arch: up from the left, across the top, down the
  //                 right, and in to the Landing Field. Room for the dog's
  //                 balloon is kept clear over every stone, since any of the
  //                 four can be the one up next.
  //
  // Four tap squares side by side, a tap gap between them and a focus ring's
  // room at each edge, need 8 stone radii and 79 units: 639 on the older
  // side, 655 on the younger with its narrow stones. A 320 px phone gives
  // 628. So under those widths the rows move apart as well (the plan's
  // decision 11): the beach's low stones drop until their squares stand a
  // tap gap under the high ones, and the hill's middle step drops the same
  // way while its middle columns close up. The arch needs neither, because
  // its stones already stand at three heights.

  const PAW_SEA_FOOT = 100;         // Shell Beach: nothing of the sea, its foam included, is drawn under this line
  const PAW_SHORE = 24;             // and the rocks and tide pools reach this far under it, onto the sand
  const PAW_WAVE = 125;             // how far the beach's low stones stand under its high ones
  const PAW_HILL_STEP = 90;         // Snowy Hill: each stone stands this far under the one before
  const PAW_SLOPE_UP = 126;         // and the slope's line passes this far over each stone's top
  const PAW_ARCH_DOWN = 180;        // Up and Away: stone 4 stands this far under the two top stones
  const PAW_ARCH_START = 210;       // and stone 1 this far under them where no name sets it lower (the younger side)
  const PAW_LAND = 52;              // the land strip along the sky map's foot is this tall at its tallest
  const PAW_PLACE_TURN = 26;        // the corner the path rounds where it turns along a place's foot
  const PAW_CHANNEL = 24;           // where the path runs down a map's right side, its middle is this far in
  // The dog's balloon (app.js, BALLOON_BACK), in stone radii from the stone's middle: mapLeo draws the dog 1.5
  // radii wide with its feet 0.3 under the middle, so one of the dog's 100 units is 0.015 of a radius, and the
  // envelope's curves (x 2 to 78, y -85 to -16) reach 0.72 left, 0.42 right, and 2.025 up.
  const PAW_BALLOON = Object.freeze({ left: 0.72, right: 0.42, up: 2.025 });
  // A friend at a place's end: the dog art's 52 by 46 box at the wide park's 0.77, at every width (decision 18),
  // and how far one friend's left edge is from the next one's.
  const PAW_PLACE_FRIEND_W = 40, PAW_PLACE_FRIEND_H = 35.4, PAW_PLACE_FRIEND_STEP = 42;

  /** A box with its numbers to one decimal place. */
  function pawBox(l, t, r, b) {
    return { l: pawRound(l), t: pawRound(t), r: pawRound(r), b: pawRound(b) };
  }

  /**
   * A quarter turn of the path as a cubic curve: from (ax, ay) to (bx, by),
   * rounding the corner at (kx, ky), with each handle two thirds of the way
   * to the corner. The curve stays inside the triangle of the three points.
   */
  function pawTurn(ax, ay, kx, ky, bx, by) {
    return [ax, ay, ax + 2 * (kx - ax) / 3, ay + 2 * (ky - ay) / 3, bx + 2 * (kx - bx) / 3, by + 2 * (ky - by) / 3, bx, by].map(pawRound);
  }

  /** Four friends side by side, the first one's left edge at `left`, all with their feet at `feet`: the row's box and each friend's place. */
  function pawFriendRow(left, feet) {
    const friends = [0, 1, 2, 3].map((i) => ({ i, x: pawRound(left + i * PAW_PLACE_FRIEND_STEP), y: pawRound(feet - PAW_PLACE_FRIEND_H), w: PAW_PLACE_FRIEND_W, h: PAW_PLACE_FRIEND_H }));
    return { friends, room: pawBox(left - 4, feet - PAW_PLACE_FRIEND_H - 4, left + 3 * PAW_PLACE_FRIEND_STEP + PAW_PLACE_FRIEND_W + 4, feet) };
  }

  /**
   * Shell Beach. `c` is what pawPlacePlan knows before it asks: w (the
   * width), r (a stone's radius), reach (how far a picture's edge stays
   * from a stone's middle), spare (the width left over once four squares
   * stand side by side; under 0 they do not fit), younger, nameH (each
   * name's height under its stone, 0 on the younger side), and nameHalf.
   * Returns xs and ys (the stones' middles), h, curves, landmarks, end, and
   * bands; so do the other two places' functions.
   */
  function pawBeachPlan(c) {
    const { w, r, reach, spare, younger, nameH } = c;
    const tight = spare < 0;
    // Four even columns. With room to spare a seventh of it goes to each edge and the rest between the stones.
    const edge = PAW_STONE_RING + (tight ? 0 : spare / 7), step = (w - 2 * edge - 2 * r) / 3;
    const xs = [0, 1, 2, 3].map((i) => pawRound(edge + r + i * step));
    // The high stones stand clear of the rocks and pools at the water's edge, so their rings are on the sand
    // (decision 22). The low ones stand a wave's height under them; where the squares no longer fit side by
    // side, a whole square and a tap gap under them.
    const yH = PAW_SEA_FOOT + PAW_SHORE + reach, yL = yH + (tight ? 2 * r + PAW_TAP_GAP : PAW_WAVE);
    const ys = [yL, yH, yL, yH];
    // The blanket lies at the foot in the middle, under the low stones' names (or clear of their plates).
    const top = yL + (younger ? reach + 4 : r + Math.max(nameH[0], nameH[2]) + 6);
    const box = pawBox(w / 2 - 145, top, w / 2 + 145, top + 48);
    const footY = top + 24, cx = w - PAW_CHANNEL, stop = { x: box.r - 36, y: footY }, turn = PAW_PLACE_TURN;
    // The wave through the four stones, leaving stone 1 on a slant and level at stones 2, 3, and 4; then right
    // and down beside stone 4's name (which is narrower than its stone), round the corner, and back along the
    // foot onto the blanket.
    const curves = pawCurves([[xs[0], yL], [xs[1], yH], [xs[2], yL], [xs[3], yH], [2 * xs[3] - xs[2], yL]]).slice(0, 3);
    curves.push(pawTurn(xs[3], yH, cx, yH, cx, yH + 60));
    curves.push(pawLine(cx, yH + 60, cx, footY - turn));
    curves.push(pawTurn(cx, footY - turn, cx, footY, cx - turn, footY));
    curves.push(pawLine(cx - turn, footY, stop.x, stop.y));
    const row = pawFriendRow(box.l + 16, box.b - 6);
    const shellsT = younger ? yH + reach + 8 : yH + r + nameH[1] + 24;
    return {
      xs, ys, h: box.b + 12, curves,
      landmarks: [
        { id: "rocks", symbol: "rocks", street: "crab-rocks", box: pawBox(xs[1] - 55, PAW_SEA_FOOT - 36, xs[1] + 55, PAW_SEA_FOOT + PAW_SHORE) },
        // The pier stands over Pier Walk: out of the sea and down the sand to just over stone 3.
        { id: "pier", symbol: "pier", street: "pier-walk", box: pawBox(xs[2] - 18, 0, xs[2] + 18, yL - reach - 4) },
        { id: "pools", symbol: "pools", street: "tide-pool-path", box: pawBox(xs[3] - 50, PAW_SEA_FOOT + 2, xs[3] + 50, PAW_SEA_FOOT + PAW_SHORE) },
        { id: "shells-1", symbol: "shells", street: null, box: pawBox(xs[0] - 30, PAW_SEA_FOOT + 36, xs[0] + 30, PAW_SEA_FOOT + 56) },
        { id: "shells-2", symbol: "shells", street: null, box: pawBox(xs[1] - 28, shellsT, xs[1] + 28, shellsT + 18) }
      ],
      end: { symbol: "blanket", box, room: row.room, stop, friends: row.friends },
      bands: { sea: { foot: PAW_SEA_FOOT } }
    };
  }

  /** Snowy Hill: see pawBeachPlan for `c` and what comes back. */
  function pawHillPlan(c) {
    const { w, r, reach, spare, younger, nameH, nameHalf } = c;
    // Each column a square and a tap gap from the last, starting at the left edge (the first 3 units to spare go
    // there); the rest of the room to spare is on the right, where the path loops back. Stone 4 stands level
    // with stone 3's name, so on the older side it stands further off where that name is wide: far enough for
    // its plate to keep the plate's clearance from the name (`push`; "Snowman" asks 10 units). Where the columns
    // no longer fit, the two middle columns close up (their squares may even share columns of the map) and stone
    // 3 drops a whole square and a tap gap under stone 2, and deeper still where stone 2's name would otherwise
    // come within the clearance of stone 3's plate (8 units, on the narrowest phone alone).
    const d = 2 * r + PAW_TAP_GAP, push = younger ? 0 : Math.max(0, nameHalf[2] + reach - d);
    const tight = spare < push, mid = tight ? d + spare - push : d;
    let deep = PAW_HILL_STEP;
    if (tight) {
      // Stone 3's middle is `mid` right of stone 2's and `deep` under it; stone 2's name ends nameHalf right and
      // r + nameH under. The plate's reach from the name's corner sets how far down stone 3 must stand.
      const dx = mid - (younger ? 0 : nameHalf[1]);
      deep = younger || dx >= reach ? d : Math.max(d, pawRound(r + nameH[1] + Math.sqrt(reach * reach - dx * dx)));
    }
    const x1 = PAW_STONE_RING + (tight ? 0 : Math.min(3, spare - push)) + r, y1 = r + 20;
    const xs = [x1, x1 + d, x1 + d + mid, x1 + 2 * d + mid + push];
    const ys = [y1, y1 + PAW_HILL_STEP, y1 + PAW_HILL_STEP + deep, y1 + 2 * PAW_HILL_STEP + deep];
    // The path's last stretch runs along the foot, under stone 4's name (or clear of its ring), and the cabin
    // stands just over it at the left, in the corner the steps leave free.
    const footY = ys[3] + r + (younger ? PAW_STONE_RING : nameH[3]) + 22;
    const box = pawBox(12, footY - 122, 210, footY - 22), door = (box.l + box.r) / 2;
    const stop = { x: door, y: footY - PAW_PLACE_TURN }, turn = PAW_PLACE_TURN;
    // The path: straight from stone to stone down the steps; then right and down beside stone 4's name, back
    // along the foot, and up to the cabin's door.
    const cx = Math.min(w - PAW_CHANNEL, xs[3] + 130), ry = Math.min(cx - xs[3], 100, footY - ys[3] - 40);
    const curves = [0, 1, 2].map((i) => pawLine(xs[i], ys[i], xs[i + 1], ys[i + 1]));
    curves.push(pawTurn(xs[3], ys[3], cx, ys[3], cx, ys[3] + ry));
    curves.push(pawLine(cx, ys[3] + ry, cx, footY - turn));
    curves.push(pawTurn(cx, footY - turn, cx, footY, cx - turn, footY));
    curves.push(pawLine(cx - turn, footY, door + turn, footY));
    curves.push(pawTurn(door + turn, footY, door, footY, stop.x, stop.y));
    // The slope's line, the pale sky over it: from the map's top edge, over stones 3 and 4, to the right edge.
    const up = r + PAW_SLOPE_UP, fall = PAW_HILL_STEP / d;
    const slope = pawCurves([[xs[1] + (up - ys[1]) / fall, 0], [xs[2], ys[2] - up], [xs[3], ys[3] - up], [w, ys[3] - up + (w - xs[3]) * fall]]);
    // The friends wait in a row on the snow beside the cabin, their feet on its ground line.
    const row = pawFriendRow(box.r + 10, box.b);
    const pinesT = y1 + (younger ? reach + 6 : r + nameH[0] + 16);
    const landmarks = [
      // The snowman stands uphill of Snowman Hill's stone, over it and a little to its right: on the narrowest
      // phones stone 2 is level with it on the left, and it must read as stone 3's.
      { id: "snowman", symbol: "snowman", street: "snowman-hill", box: pawBox(xs[2] - 6, ys[2] - reach - 64, xs[2] + 34, ys[2] - reach - 4) },
      { id: "pines-1", symbol: "pines", street: null, box: pawBox(14, pinesT, 58, pinesT + 56) }
    ];
    // More pines right of the path's loop, where a wide map has the room.
    if (w - 12 - (cx + 26) >= 44) landmarks.push({ id: "pines-2", symbol: "pines", street: null, box: pawBox(cx + 26, ys[3] - 20, cx + 70, ys[3] + 36) });
    return { xs, ys, h: footY + 24, curves, landmarks, end: { symbol: "cabin", box, room: row.room, stop, friends: row.friends }, bands: { slope: { curves: slope } } };
  }

  /** Up and Away: see pawBeachPlan for `c` and what comes back. */
  function pawSkyPlan(c) {
    const { w, r, reach, younger, nameH, nameHalf } = c;
    // The two outer columns stand a ring's room from the edges on the narrowest phone and 23 more on the widest.
    const edge = PAW_STONE_RING + (w - PAW_UNITS_MIN) * 23 / (PAW_UNITS_MAX - PAW_UNITS_MIN);
    const x1 = edge + r, x4 = w - edge - r;
    // The least each column may stand from the next. 1 to 2: the balloon over stone 1 keeps a tap gap from stone
    // 2's name (older) or square (younger), which stand beside it. 2 to 3: two squares side by side. 3 to 4:
    // stone 3's name keeps a tap gap from stone 4's square (older); the balloon over stone 4 keeps one from
    // stone 3's square (both). Half of what is left over goes to the first gap and a quarter to each other.
    const least = [
      (younger ? r : nameHalf[1]) + PAW_BALLOON.right * r + PAW_TAP_GAP,
      2 * r + PAW_TAP_GAP,
      Math.max(younger ? 0 : nameHalf[2] + r, (1 + PAW_BALLOON.left) * r) + PAW_TAP_GAP
    ];
    const over = x4 - x1 - least[0] - least[1] - least[2];
    const xs = [x1, x1 + least[0] + over / 2, x4 - least[2] - over / 4, x4].map(pawRound);
    // The top stones stand low enough for the balloon over them. Stone 1 stands under stone 2's name by a tap
    // gap (older), and stone 4 part of the way down, so the squares of 3 and 4 are at least a tap gap apart in height.
    const yT = Math.ceil(PAW_BALLOON.up * r) + 6;
    const y1 = yT + (younger ? PAW_ARCH_START : 2 * r + nameH[1] + PAW_TAP_GAP), y4 = yT + PAW_ARCH_DOWN;
    const ys = [y1, yT, yT, y4];
    // The land lies along the foot, under stone 1's name (or its ring), and the field stands on it, between
    // the outer stones: clear of stone 1's name and of both stones' plates.
    const land = y1 + r + (younger ? PAW_STONE_RING + 4 : nameH[0] + 6), h = land + PAW_LAND;
    const fieldT = h - 102, fieldB = h - 22;
    const beside = (y) => { const dy = fieldT - y; return dy >= reach ? 0 : Math.sqrt(reach * reach - dy * dy); };
    const lo = x1 + Math.max(younger ? 0 : nameHalf[0] + 8, beside(y1) + 2), hi = x4 - Math.max(younger ? 0 : nameHalf[3] + 8, beside(y4) + 2);
    const fieldW = Math.min(300, hi - lo), fieldL = (lo + hi - fieldW) / 2;
    const box = pawBox(fieldL, fieldT, fieldL + fieldW, fieldB);
    const stop = { x: pawRound(box.r - 40), y: fieldT + 50 };
    // The arch: straight up from stone 1, round into stone 2, across to stone 3, round and straight down into
    // stone 4, and from there a slow curve down and in to the field, left of stone 4's name.
    const bend = 110;
    const curves = [
      pawLine(xs[0], y1, xs[0], yT + bend),
      pawTurn(xs[0], yT + bend, xs[0], yT, xs[1], yT),
      pawLine(xs[1], yT, xs[2], yT),
      pawTurn(xs[2], yT, xs[3], yT, xs[3], yT + bend),
      pawLine(xs[3], yT + bend, xs[3], y4),
      [xs[3], y4, xs[3] - 90, y4 + 30, stop.x + 20, stop.y - 90, stop.x, stop.y].map(pawRound)
    ];
    const row = pawFriendRow(box.l + 24, fieldB - 14);
    const mid = (xs[1] + xs[2]) / 2, cloudT = yT + (younger ? reach + 30 : r + nameH[1] + 36);
    return {
      xs, ys, h, curves,
      landmarks: [
        // No ride has a landmark (decisions 24 and 25): clouds and birds stand for none.
        { id: "cloud-1", symbol: "cloud", street: null, box: pawBox(mid - 60, cloudT, mid + 60, cloudT + 46) },
        { id: "cloud-2", symbol: "cloud", street: null, box: pawBox(12, 14, 112, 54) },
        { id: "cloud-3", symbol: "cloud", street: null, box: pawBox(w - 112, 14, w - 12, 54) },
        { id: "birds", symbol: "birds", street: null, box: pawBox(mid - 20, yT - r - 60, mid + 20, yT - r - 34) }
      ],
      end: { symbol: "field", box, room: row.room, stop, friends: row.friends },
      bands: { land: { top: land } }
    };
  }

  const PAW_PLACE_PLANS = Object.freeze({ "shell-beach": pawBeachPlan, "snowy-hill": pawHillPlan, "up-and-away": pawSkyPlan });

  /**
   * Where everything on a later place's paw trail map goes, in drawing
   * units, for a drawing `units` wide (pawMapUnits; brought into 628 to
   * 800) on `side` ("younger" for Plus and Minus; anything else is the
   * older side) at `placeId` ("shell-beach", "snowy-hill", "up-and-away").
   * Null for the neighborhood, whose layout is pawMapPlan, and for a place
   * nobody knows. All boxes are { l, t, r, b }. Returns:
   *
   *   place, side, units, height, narrow
   *              `height` grows on the narrowest phones, where a place's
   *              rows move apart; `narrow` is under 720 units, as on the
   *              neighborhood
   *   stone      { r, plate, ring } and
   *   font       { size, line }: the neighborhood's own at this width, which
   *              the shared drawers read
   *   stones     four, in the streets' order: { id, n (1 to 4), x, y, tap
   *              (the stone's own square), name, balloon }. `name` is null
   *              on the younger side; on the older it is the name's box
   *              under the stone with `lines`, one word a line: { text, x,
   *              y (the baseline) }. `balloon` is null but on Up and Away,
   *              where it is the box of the envelope of the dog's balloon
   *              over that stone, down to the stone's square: clear room,
   *              and a second tap shape of the stone the dog is on
   *              (decision 21)
   *   landmarks  the scenery that is placed by the layout: { id, symbol (its
   *              picture on the art sheet), street (the street it stands
   *              for, or null), box }. A list that may be longer on a wide
   *              map. None takes a tap
   *   end        the place's end: { symbol ("blanket", "cabin", "field"),
   *              box (the picture's; the field's holds its windsock too),
   *              stop { x, y } (where the path ends, on the picture), room
   *              (the box the friends stand in: inside the picture, or
   *              beside the cabin), friends (four places, { i, x, y, w, h },
   *              side by side) }. It keeps no place for the dog, who is
   *              always on a stone at a later place (decision 2)
   *   path       { width, curves }: cubic curves from stone 1 through each
   *              stone to the end's stop
   *   bands      the edges of the ground's painted bands at this width.
   *              Shell Beach: sea { foot } (nothing of the sea is under it).
   *              Snowy Hill: slope { curves } (the slope's line, from the
   *              top edge to the right edge, the pale sky over it). Up and
   *              Away: land { top } (the strip along the foot)
   */
  function pawPlacePlan(units, side, placeId) {
    const place = dogPlace(placeId);
    if (!place || !PAW_PLACE_PLANS[place.id]) return null;
    const w = Math.max(PAW_UNITS_MIN, Math.min(PAW_UNITS_MAX, Math.round(Number(units)) || PAW_UNITS_MAX));
    const younger = side === "younger", k = younger ? PAW_SIDES.younger : PAW_SIDES.older;
    const narrow = w < PAW_NARROW, r = narrow ? k.rNarrow : k.r;
    // A name's words, its height under its stone, and half its width (the widest word), as pawMapPlan has them.
    const words = place.streets.map((s) => (younger ? [] : s.name.split(" ")));
    const nameH = words.map((ws) => (ws.length ? PAW_NAME_PAD + PAW_LINE * ws.length : 0));
    const nameHalf = words.map((ws) => pawRound(ws.reduce((most, word) => Math.max(most, word.length), 0) * PAW_LETTER * PAW_FONT / 2));
    const made = PAW_PLACE_PLANS[place.id]({
      w, r, younger, nameH, nameHalf,
      reach: r + PAW_PLATE + PAW_PLATE_CLEAR,
      spare: w - 8 * r - 2 * PAW_STONE_RING - 3 * PAW_TAP_GAP
    });
    const sky = place.id === "up-and-away";
    const stones = place.streets.map((s, i) => {
      const x = made.xs[i], y = made.ys[i];
      const name = younger ? null : {
        l: pawRound(x - nameHalf[i]), t: y + r, r: pawRound(x + nameHalf[i]), b: y + r + nameH[i],
        lines: words[i].map((text, n) => ({ text, x, y: y + r + PAW_FONT + 2 + n * PAW_LINE }))
      };
      const balloon = sky ? pawBox(x - PAW_BALLOON.left * r, y - PAW_BALLOON.up * r, x + PAW_BALLOON.right * r, y - r) : null;
      return { id: s.id, n: i + 1, x, y, tap: pawBox(x - r, y - r, x + r, y + r), name, balloon };
    });
    return {
      place: place.id, side: younger ? "younger" : "older", units: w, height: made.h, narrow,
      stone: { r, plate: r + PAW_PLATE, ring: r + PAW_STONE_RING },
      font: { size: PAW_FONT, line: PAW_LINE },
      stones, landmarks: made.landmarks, end: made.end,
      path: { width: PAW_PATH_WIDTH, curves: made.curves },
      bands: made.bands
    };
  }

  // ---------- end of the later places' layouts ----------

  // ---------- Leo's Dash: the trail strip's layout (Issue #233) ----------
  //
  // Since #233 (2026-11-24, plans/233-dash-locked-bones.md, task 1.2) Leo's
  // Dash shows Leo's progress on a strip above the board, in the paw trail's
  // look: pale green ground, one sand path, one round stone a fact, and a
  // small lawn at the right end that holds the errand. Where everything on
  // the strip goes is arithmetic, kept here beside the maps' layouts so it is
  // tested with no browser (tests/trail-strip-plan.test.js).
  //
  // Every length but the box itself is a number of stone radii, so one sum
  // gives the largest radius a width can hold. The numbers below are those
  // multiples. They were chosen on 2026-11-24 from the plan's pictures (a
  // strip 104 tall with stones of radius 21 to 28) and from the one hard
  // promise the plan makes: seven stones at least 20 px across on a strip
  // 268 px wide and 57 px tall, a 320 px phone.

  // Under this many px across the strip is the narrow layout: a phone held
  // upright, where the strip is the screen less 52 px (268 at 320, 378 at
  // 430). An iPad's is 688 either way up. 480 sits in the wide space between
  // them, so no screen the app is promised on is near the line.
  const TRAIL_STRIP_WIDE = 480;
  // The most of the strip's height a stone's radius may be. Leo standing on a
  // stone is 2.8 radii from his ears to the stone's foot (below), so at 0.27
  // the two take three quarters of the height and the rest is clear ground
  // above and below. The pictures' large stones are 28 of 104, the same share.
  const TRAIL_STRIP_R_OF_H = 0.27;
  // Leo is three radii wide, in the art's 100 by 70 shape, and his feet stand
  // 0.3 of a radius under the stone's middle, as on the maps (pawMapStone).
  // Three, where the maps have 1.5: these stones are a third the maps' size,
  // and the dog is who the child watches.
  const TRAIL_STRIP_LEO = 3, TRAIL_STRIP_FEET = 0.3;
  // From one stone's middle to the next, at the least: 2.15 on a phone, where
  // seven stones only just fit, which leaves 0.15 of a radius (1.5 px) of
  // path between two stones; 2.3 on the wide layout. Past the last stone the
  // lawn begins 0.3 of a radius from the stone's edge.
  const TRAIL_STRIP_STEP = Object.freeze({ narrow: 2.15, wide: 2.3 }), TRAIL_STRIP_TO_LAWN = 1.3;
  // The errand's picture gets a box 2.4 radii by 2: the widest errand, the
  // ice cream cart, is 76 by 64 (1.19 to 1), so the box errs wide and every
  // errand fits it with its own shape kept.
  const TRAIL_STRIP_ERRAND_W = 2.4, TRAIL_STRIP_ERRAND_H = 2;
  // The lawn's width. From its left edge: Leo, whose box starts 0.3 of a
  // radius before the lawn (flush with the last stone's edge) and so ends 2.7
  // in; 0.1 clear; the errand's box, to 5.2; and then the room that step two
  // of the plan fills with three places for bones (decision 5: the lawn is
  // sized for them now, so adding them moves no stone). A place is taken as
  // 1.6 radii by 0.7. On a phone the three stand one over another, so the
  // room is one place wide: 0.2 clear, 1.6, and 0.3 to the lawn's edge, 7.3
  // in all. On the wide layout they lie side by side 0.2 apart: 0.2 clear,
  // 5.2, and 0.4 to the edge, 11 in all.
  const TRAIL_STRIP_LAWN = Object.freeze({ narrow: 7.3, wide: 11 });
  const TRAIL_STRIP_LEO_ON_LAWN = 1.2, TRAIL_STRIP_ERRAND_AT = 2.8;
  // The lawn stands this share of the strip's height in from the top and the
  // foot (12 of 104 in the pictures). On the wide layout it stands as far
  // from the right edge, and Leo's first place as far from the left. On a
  // phone those two are 3 px: every px there is a stone's.
  const TRAIL_STRIP_EDGE = 0.11, TRAIL_STRIP_SIDE_NARROW = 3;
  // The ground's corners are rounded by a quarter of its height (26 of 104).
  const TRAIL_STRIP_CORNER = 0.25;
  // The sand path is 0.85 of a radius wide (18 for a stone of 21), and swings
  // 0.4 of a radius to each side of the stones' line between two stones.
  const TRAIL_STRIP_PATH = 0.85, TRAIL_STRIP_SWING = 0.4;
  // What the plan is laid out for when the strip has not been measured yet
  // (it is not on the page, or a measure is not a number): an iPad's strip.
  const TRAIL_STRIP_W = 688, TRAIL_STRIP_H = 110;
  // The most stones a strip is ever laid out with. A board has 3 facts or 7,
  // so no board comes near this; it is here because the stones are made in
  // a loop, and a count with no end (Infinity, or a slip like 1e9) would
  // otherwise run that loop until the page ran out of memory. Found by the
  // check of task 1.2 on 2026-11-24 (#233). Twenty is far past where the
  // stones on any strip the app shows are too small to see as stones.
  const TRAIL_STRIP_MOST = 20;

  /**
   * Where everything on the trail strip of Leo's Dash goes, for a strip
   * whose own box measures `width` by `height` CSS px (as
   * getBoundingClientRect gives them) on a board of `facts` facts (3 on a
   * Short board, 7 on a Long one). All boxes are { l, t, r, b } unless said.
   * Returns:
   *
   *   w, h       the box, as given. The drawer's viewBox is "0 0 w h", so
   *              one unit is one CSS px and the drawing fills its box with
   *              no letterbox and no stretch
   *   facts, wide
   *              how many stones, and whether this is the wide layout (480 px
   *              across or more) or the narrow one
   *   ground     the whole box, with `corner`, the radius its corners are
   *              rounded by
   *   stone      { r }: a stone's radius, the lesser of what the height
   *              allows (0.27 of it) and what the width has room for
   *   stones     one a fact, left to right in a level row: { n (1 up), x, y }
   *              (the middle). Stone n turns green when n facts are done,
   *              whichever facts they were (trailSteps)
   *   path       { width, curves }: cubic curves from Leo's first place
   *              through every stone and onto the lawn, swinging a little
   *              between stones
   *   lawn       its box, its `corner`, and `stop` { x, y }, where the path
   *              ends on it. It is wide enough for Leo, the errand, and
   *              three places for bones, which step two of the plan adds
   *   errand     the box the errand's picture is drawn in, on the lawn
   *   leo        where the dog stands: `stops`, one more than the stones
   *              (stops[k] is his place when k facts are done and the board
   *              is not finished: stops[0] before the first stone, stops[k]
   *              on stone k), and `lawn`, his place when every fact is done.
   *              Each is the box of the dog's drawing, 100 by 70, with his
   *              feet on the stone: { l, t, w, h } in px, and `left`, `top`,
   *              `width`, `height` as fractions of the strip's w and h, which
   *              is how the page places an element over the drawing
   *
   * This differs from pawPlacePlan in what sets the size. There the layout
   * is in drawing units and returns a height, which the drawing gives its
   * svg: the map grows as tall as its layout says. Here CSS sets the strip's
   * height (--strip-h, the plan's decision 7), because the three sums that
   * size the board count that height before anything is drawn, and a strip
   * that chose its own height would push the number pad off a short screen.
   * So this layout is handed both sizes and fits itself to them.
   *
   * What is promised (and held by the tests) is for strips from 268 by 57 to
   * 688 by 110: nothing overlaps, everything is inside the ground, and
   * seven stones are at least 20 px across at 268 by 57. A smaller box still
   * gets a layout of the same proportions, with smaller stones. A size that
   * is no measure at all gives an iPad's strip, and `facts` that is no
   * count (not a number, under one, or Infinity) gives one stone, so nothing
   * here is ever NaN. A count past TRAIL_STRIP_MOST is held to it, so the
   * layout is always a finite list however it is called.
   */
  function trailStripPlan(width, height, facts) {
    const measure = (v, or) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : or);
    const w = measure(width, TRAIL_STRIP_W), h = measure(height, TRAIL_STRIP_H);
    // Number.isFinite, and not a plain truth test: Math.round(Infinity) is
    // Infinity, which is truthy, and the stones' loop below would never end.
    const count = Math.round(Number(facts));
    const n = Number.isFinite(count) && count >= 1 ? Math.min(count, TRAIL_STRIP_MOST) : 1;
    const wide = w >= TRAIL_STRIP_WIDE, kind = wide ? "wide" : "narrow";
    const edge = pawRound(h * TRAIL_STRIP_EDGE), side = wide ? edge : TRAIL_STRIP_SIDE_NARROW;
    const half = TRAIL_STRIP_LEO / 2, step = TRAIL_STRIP_STEP[kind], lawnR = TRAIL_STRIP_LAWN[kind];
    // The width's sum, in radii, between the two sides: half of Leo before
    // his first place, a step to each stone, from the last stone to the
    // lawn, and the lawn. The radius is rounded down, so the rounded layout
    // is never wider than its room.
    const across = half + n * step + TRAIL_STRIP_TO_LAWN + lawnR;
    const r = Math.floor(Math.max(0, Math.min(h * TRAIL_STRIP_R_OF_H, (w - 2 * side) / across)) * 10) / 10;
    // Up and down: Leo on a stone, from his ears (the top of his box) to the
    // stone's foot, is 2.8 radii, and stands in the middle of the height.
    const leoW = TRAIL_STRIP_LEO * r, leoH = leoW * 70 / 100, feet = TRAIL_STRIP_FEET * r;
    const y = pawRound((h - (leoH - feet + r)) / 2 + leoH - feet);
    const lawn = pawBox(w - side - lawnR * r, edge, w - side, h - edge);
    // The lawn's corners keep to the ground's: the ground's radius less the
    // larger of the lawn's two insets, which leaves each corner of the lawn
    // inside the ground's own curve whichever inset is the smaller.
    const corner = pawRound(h * TRAIL_STRIP_CORNER);
    lawn.corner = Math.max(0, pawRound(corner - Math.max(edge, side)));
    lawn.stop = { x: pawRound(lawn.l + TRAIL_STRIP_LEO_ON_LAWN * r), y };
    // The stops are evenly apart from Leo's first place to the last stone,
    // so any width the radius did not use goes between the stones.
    const x0 = side + half * r, xn = lawn.l - TRAIL_STRIP_TO_LAWN * r, apart = (xn - x0) / n;
    const stones = [];
    for (let i = 1; i <= n; i++) stones.push({ n: i, x: pawRound(x0 + i * apart), y });
    // The path: through every stop, and between each two through a point to
    // one side and then the other, so it winds as the maps' paths do.
    const swing = TRAIL_STRIP_SWING * r, xs = [pawRound(x0)].concat(stones.map((s) => s.x), [lawn.stop.x]);
    const pts = [[xs[0], y]];
    for (let i = 1; i < xs.length; i++) pts.push([(xs[i - 1] + xs[i]) / 2, y + (i % 2 ? -swing : swing)], [xs[i], y]);
    /** The dog's box with his feet at (x, the stones' line plus `feet`), in px and as fractions of the strip. */
    const stand = (x) => {
      const l = pawRound(x - leoW / 2), t = pawRound(y + feet - leoH), bw = pawRound(leoW), bh = pawRound(leoH);
      const part = (v, of) => Math.round(v / of * 10000) / 10000;
      return { l, t, w: bw, h: bh, left: part(l, w), top: part(t, h), width: part(bw, w), height: part(bh, h) };
    };
    const errandL = lawn.l + TRAIL_STRIP_ERRAND_AT * r, errandB = y + feet;
    return {
      w, h, facts: n, wide,
      ground: { l: 0, t: 0, r: w, b: h, corner },
      stone: { r },
      stones,
      path: { width: pawRound(TRAIL_STRIP_PATH * r), curves: pawCurves(pts) },
      lawn,
      // The errand stands on the line Leo's feet are on, to his right.
      errand: pawBox(errandL, errandB - TRAIL_STRIP_ERRAND_H * r, errandL + TRAIL_STRIP_ERRAND_W * r, errandB),
      leo: { stops: xs.slice(0, n + 1).map(stand), lawn: stand(lawn.stop.x) }
    };
  }

  // ---------- end of the trail strip's layout ----------

  // ---------- Leo's happy dance at the end of a trail (Issue #249) ----------
  //
  // When the last fact is done Leo walks onto the lawn and smiles; since #249 (the owner's pick A, 2026-11-29,
  // plans/249-dash-celebration.md) he then dances: two hops, a turn of his body in the second, his ears and tail
  // wagging, the six sparkles every drawing of him holds (dogMarkup's .spark) flying out of him twice, and the
  // errand's picture bouncing beside him. Under Less motion or the system's setting the sparkles are simply there,
  // round him, and nothing moves. All of it runs inside the end's wait (1.6 s, 0.9 s still), never longer.
  //
  // The strip is short (48 to 110 px), and above it are words: the errand line on the wide layout, the head (Quit,
  // the count) on a phone. A hop as high as the walk's would carry Leo over them. So the screen measures `gap`, the
  // px between the strip's top and the lowest words above the dance, and this plans every height to stay below
  // those words with 2 px to spare. Heights are in CSS px; the sparkles' points are in the dog drawing's own units
  // (100 by 70, as dogMarkup draws him), since they move inside his drawing.

  const TRAIL_DANCE_HOP_MS = 460;             // one hop, as the walk's hops are about (400 and 420 at the park)
  const TRAIL_DANCE_HOPS = [0.7, 0.55];       // each hop's top as a share of his height, if the room allows
  const TRAIL_DANCE_SPARK_MS = 600, TRAIL_DANCE_SPARK_GAP = 20, TRAIL_DANCE_BURST_AT = [150, 560];
  const TRAIL_DANCE_SPARK_SCALE = 3, TRAIL_DANCE_STILL_SCALE = 2.6;
  const TRAIL_DANCE_ERRAND = { at: 150, ms: 1000, ups: [0.45, 0.25, 0.1] };
  // A sparkle is drawn 10 units across (its path runs from -5 to 5), so at a scale k it reaches 5k from its point.
  const TRAIL_DANCE_SPARK_HALF = 5;
  // The middle the sparkles fly out from, Leo's chest, in his drawing's units.
  const TRAIL_DANCE_MIDDLE = Object.freeze({ x: 52, y: 36 });
  // How far his drawing reaches above its own box, in units: at rest 8, room for a Top Dog's crown (as the maps
  // keep, mapLeo); turned, 20. The body turns about a point 55% down its own box (app.css, .dog-leo .body), and its
  // farthest point from there, the tail's tip or a Top Dog's crown, is under 52 units away (worked from dogMarkup's
  // shapes, 2026-11-29); 20 above the box covers either, with a little to spare.
  const TRAIL_DANCE_REACH = 8, TRAIL_DANCE_TURN_REACH = 20;
  // The sparkles' oval: 70 units to either side of his middle and at most 48 above and below.
  const TRAIL_DANCE_RX = 70, TRAIL_DANCE_RY = 48, TRAIL_DANCE_STILL_RX = 66;
  // The still sparkles' places, in degrees round his middle (0 is to his right, 90 below), kept off his face: his
  // head is up and to the right (the eye at 79, 21 and the nose at 92, 29), so none sits from -90 to -20.
  const TRAIL_DANCE_STILL_ANGLES = [-160, -110, -15, 25, 110, 160];

  /**
   * Leo's dance on the lawn, for the strip's layout `plan` (trailStripPlan) and `gap`, the px free above the strip
   * (from its top up to the lowest words over the dance; 0 or less is taken as 0). Returns
   *   room           px free above Leo's box: his box's top in the strip, plus the gap, less 2
   *   hops           [{ at, ms, up, turn }], up in px, at least 0; the second turns his body once
   *   wag            { at, ms } for his ears and tail
   *   middle         { x, y }, his chest in his drawing's units, where the sparkles fly out from
   *   sparks         twelve flights [{ at, ms, x, y }], from his middle to (x, y) in his drawing's units, growing to
   *                  sparkScale; the second burst is set half a step round from the first
   *   errand         { at, ms, ups: [px, ...] }, the errand picture's three bounces, each lower
   *   still          six sparkles at rest [{ x, y }] at stillScale, for Less motion and the system's setting
   *   ends           ms from the smile to the last movement's end
   * Every height keeps his drawing, his turned body, every sparkle at its largest, and the errand inside the room:
   * tests/trail-dance.test.js holds that for every strip the app can show, and tools/trail-check.js item 22 measures
   * the drawn dance in a browser.
   */
  function trailDancePlan(plan, gap) {
    const g = Math.max(0, Number(gap) || 0);
    const leo = plan.leo.lawn, unit = leo.w / 100;
    const room = Math.max(0, leo.t + g - 2);
    // Each hop is as high as its share of his height, less what his drawing reaches above its box (more when turned).
    const hops = TRAIL_DANCE_HOPS.map((share, i) => {
      const reach = (i === 1 ? TRAIL_DANCE_TURN_REACH : TRAIL_DANCE_REACH) * unit;
      return { at: i * TRAIL_DANCE_HOP_MS, ms: TRAIL_DANCE_HOP_MS, up: pawRound(Math.max(0, Math.min(share * leo.h, room - reach))), turn: i === 1 };
    });
    // A sparkle moves with his drawing, so its height over the box is counted from his highest hop while it flies
    // (each burst overlaps both hops' tops). Above: his middle less the oval's height less the sparkle's own reach.
    const lift = Math.max(...hops.map((h) => h.up));
    const sparkHalf = TRAIL_DANCE_SPARK_HALF * (TRAIL_DANCE_SPARK_SCALE + 0.2);   // it grows a little more as it fades
    const roomUnits = (room - lift) / unit;
    const ry = Math.max(0, Math.min(TRAIL_DANCE_RY, TRAIL_DANCE_MIDDLE.y - sparkHalf + roomUnits));
    const sparks = [];
    TRAIL_DANCE_BURST_AT.forEach((at, burst) => {
      for (let i = 0; i < 6; i++) {
        const a = ((i + burst * 0.5) / 6) * Math.PI * 2 - Math.PI / 2;
        sparks.push({ at: at + i * TRAIL_DANCE_SPARK_GAP, ms: TRAIL_DANCE_SPARK_MS,
          x: pawRound(TRAIL_DANCE_MIDDLE.x + Math.cos(a) * TRAIL_DANCE_RX), y: pawRound(TRAIL_DANCE_MIDDLE.y + Math.sin(a) * ry) });
      }
    });
    // The still ones: no hop to lift them, so the oval may be taller; the same rule for the room above.
    const stillHalf = TRAIL_DANCE_SPARK_HALF * TRAIL_DANCE_STILL_SCALE;
    const stillRy = Math.max(0, Math.min(TRAIL_DANCE_RY, TRAIL_DANCE_MIDDLE.y - stillHalf + room / unit));
    const still = TRAIL_DANCE_STILL_ANGLES.map((deg) => {
      const a = deg * Math.PI / 180;
      return { x: pawRound(TRAIL_DANCE_MIDDLE.x + Math.cos(a) * TRAIL_DANCE_STILL_RX), y: pawRound(TRAIL_DANCE_MIDDLE.y + Math.sin(a) * stillRy) };
    });
    // The errand: its picture's top is at or below its box's top, so the box's top is the safe one to count from.
    const errandRoom = Math.max(0, plan.errand.t + g - 2), eh = plan.errand.b - plan.errand.t;
    const errand = { at: TRAIL_DANCE_ERRAND.at, ms: TRAIL_DANCE_ERRAND.ms, ups: TRAIL_DANCE_ERRAND.ups.map((s) => pawRound(Math.min(s * eh, errandRoom))) };
    const ends = Math.max(hops[1].at + hops[1].ms, ...sparks.map((s) => s.at + s.ms), errand.at + errand.ms);
    return { room: pawRound(room), hops, wag: { at: 0, ms: TRAIL_DANCE_HOP_MS * hops.length }, middle: TRAIL_DANCE_MIDDLE, sparks,
      sparkScale: TRAIL_DANCE_SPARK_SCALE, still, stillScale: TRAIL_DANCE_STILL_SCALE, errand, ends };
  }

  // ---------- end of Leo's happy dance ----------

  // ---------- The garden hedge round the trail's board (Issue #238) ----------
  //
  // Where the garden shows (an iPad's window; app.css's garden block), Leo's Dash's board has a garden hedge round
  // its number squares (plans/238-dash-park-board.md, task 1.6; the plan's decisions 10 to 12). The page draws it
  // from the paw trail's art sheet (dg-paw-bush-a, -b and -c), in four strips outside the board, one a side, each
  // holding the run of bushes this gives for that side. It is scenery: never tapped, never read.
  //
  // The sizes, in CSS px (the screen draws the hedge with no viewBox, so a unit is a px and nothing stretches).
  // The hedge's inner edge stands `gap` off the board, so the ring round the chosen box's facts, which reaches 2.2
  // px past the board on an outer path, always has ground before the hedge. Each side is `depth` deep from that
  // edge out: the far side, above the board, a little lower than the near ones, as a hedge across a garden looks
  // lower than the one beside you. A run is `run` px long, the longest side there is (7 squares at the 56 px cap
  // of app.css's --board-w): the screen draws each side exactly as long as the board's side and cuts the run off
  // there, under the next corner's bush, so nothing past 392 px is ever seen. (Runs were 480 px until the review
  // pass of 2026-11-29 found their last 88 px drawn and never shown; every bush before 392 px is as it was.) A bush's box
  // is its body and, under it, its shade (the body again, `shade` of the box lower), as the art sheet draws them in
  // a box 27 wide by 22 tall. Across the board (the top and bottom sides) a bush is drawn as the art has it, so its
  // box is 27/22 as long as it is deep; down the sides it is turned on its end by its box alone (the art does not
  // keep its proportions), 1.485 as long as it is deep, so its body is 1.35 as long along its side as it is deep
  // either way, as the design drew them: a shrub is wider than it is tall.
  //
  // `shallow` is a second bottom side, 8 px deep, for a window 834 px tall or less (an iPad held sideways): the
  // owner's decision 22 (b), 2026-11-29, after the Simulator found the app's insets 32 and 20 (task 3.1). There the
  // board gets no room below it, so the hedge's bottom side must end 12 px under the board (4 of gap and 8 of
  // bushes) to keep 6 px from the line, and Show me stays where it was before the garden. app.css shows one bottom
  // side or the other; the shallow run is drawn like the bottom one, with its own seed.
  const TRAIL_HEDGE = Object.freeze({
    gap: 4,
    depth: Object.freeze({ top: 18, right: 20, bottom: 20, left: 20, shallow: 8 }),
    run: 392,
    shade: 2 / 22,
    long: Object.freeze({ top: 27 / 22, bottom: 27 / 22, left: 1.485, right: 1.485, shallow: 27 / 22 })
  });
  // The seed of each side's run, so every board on every device has the same hedge and the tests can hold it.
  const TRAIL_HEDGE_SEED = Object.freeze({ top: 23801, right: 23802, bottom: 23803, left: 23804, shallow: 23805 });

  /**
   * The bushes of the garden hedge, one run a side (Issue #238, task 1.6). Returns, frozen, { top, right, bottom,
   * left, shallow } (shallow: the 8 px bottom side of decision 22 (b), above), each a list of bushes in the order they are drawn, each bush { along, out, len, dep, shape }: the middle
   * of its box along its side from the side's start corner (the board's top left corner for the top and left sides,
   * its top right for the right side, its bottom left for the bottom one) and out from the hedge's inner edge; the
   * box's length along the side and depth out from it; and its shape, "a", "b" or "c" (dg-paw-bush-<shape>).
   *
   * Why it looks as it does. The drawn design stood its bushes on a straight band along the inner edge, and the band
   * showed between them as a straight line inside the hedge (the design review's point 2), and its bushes repeated
   * every 76 px (point 3). Here there is no band and no repeat. A front row of bushes, big, middling and small
   * (never two of a size together; each 0.88 to 1 of its size's depth, 1, 0.84 or 0.68 of the side's), stands
   * against the inner edge, each lifted off it by 1.2 px at most, and reaches out to a loose, lumpy outer edge. Its
   * neighbours overlap (their middles are 0.74 of their half lengths apart, give or take 15%), and behind each pair a
   * small bush (0.42 to 0.56 of the depth) against the inner edge fills the notch their round sides leave there, so
   * from 2 px out to the middle of the depth no ground shows between them. Every number comes from mulberry32 with a
   * seed of the side's own, so no two sides are alike, and a bush that would make a stretch of three recur along its
   * run is drawn again (recurs, below). tests/trail-hedge.test.js holds each of these.
   */
  function trailHedgeRuns() {
    return TRAIL_HEDGE_RUNS;
  }
  const TRAIL_HEDGE_RUNS = (() => {
    // To a hundredth of a px, and a bush's depth to an even hundredth, so that half of it is exact and a bush that
    // stands against the inner edge (or the outer one) touches it and never crosses it by a rounding.
    const at = (v) => Math.round(v * 100) / 100, even = (v) => Math.round(v * 50) / 50, down = (v) => Math.floor(v * 100) / 100;
    // Whether the last three bushes of `line` (the run so far, in order along it) are a stretch that recurs earlier
    // in it: each bush within a px out and half a px in size of its fellow, and the two gaps within a px. Random
    // sizes this close are rare, but a run has thousands of pairs of stretches, so a few would be alike by chance;
    // a new bush that makes one is drawn again (from the same seeded numbers, so the run is still fixed). Their depths
    // need no test of their own: on one side a bush's length is its depth times the same factor, 1.227 or more, so
    // lengths within half a px have depths within 0.42.
    // `k` (the run's `scale`, below) scales the px of "alike" to the run's size: 1 for the four sides (the bottom side's 20 px of depth, and
    // the top's 18 near it, as these were made), and 8 / 20 for the shallow bottom side of decision 22 (b), whose
    // bushes are that much smaller, so that two of its stretches are alike only as near in proportion.
    const alike = (x, y, k) => Math.abs(x.out - y.out) <= k && Math.abs(x.len - y.len) <= 0.5 * k;
    const recurs = (line, k) => {
      const n = line.length - 3, gap = (k) => line[k + 1].along - line[k].along;
      for (let i = 0; i < n; i++) {
        if ([0, 1, 2].every((m) => alike(line[i + m], line[n + m], k)) && Math.abs(gap(i) - gap(n)) <= k && Math.abs(gap(i + 1) - gap(n + 1)) <= k) return true;
      }
      return false;
    };
    const runs = {};
    for (const side of ["top", "right", "bottom", "left", "shallow"]) {
      const rng = mulberry32(TRAIL_HEDGE_SEED[side]), depth = TRAIL_HEDGE.depth[side], long = TRAIL_HEDGE.long[side];
      const scale = side === "shallow" ? depth / TRAIL_HEDGE.depth.bottom : 1;   // for `alike`, above
      const front = [], back = [], line = [];
      let before = null, kind = -1;
      // The front row, to the end of the run; behind each pair of neighbours, one small bush, midway between them.
      while (!before || before.along - before.len / 2 <= TRAIL_HEDGE.run) {
        let k, bush, small = null;
        for (let tries = 0; ; tries++) {
          do { k = Math.floor(rng() * 3); } while (k === kind);
          // Under the side's depth: the product is less than it, and both are whole fiftieths, so rounding cannot pass it.
          const dep = even(depth * [1, 0.84, 0.68][k] * (0.88 + 0.12 * rng()));
          const len = at(long * dep), lift = down(Math.min(depth - dep, 1.2) * rng());
          const along = before ? before.along + 0.74 * (before.len / 2 + len / 2) * (0.85 + 0.3 * rng()) : -len / 4;
          bush = Object.freeze({ along: at(along), out: at(dep / 2 + lift), len, dep, shape: "abc"[Math.floor(rng() * 3)] });
          if (before) {
            const d = even(depth * (0.42 + 0.14 * rng()));
            small = Object.freeze({ along: at((before.along + bush.along) / 2), out: at(d / 2), len: at(long * d), dep: d, shape: "abc"[Math.floor(rng() * 3)] });
          }
          if (!small || tries >= 40 || !(recurs(line.concat([small]), scale) || recurs(line.concat([small, bush]), scale))) break;
        }
        if (small) { back.push(small); line.push(small); }
        front.push(bush);
        line.push(bush);
        before = bush;
        kind = k;
      }
      runs[side] = Object.freeze(back.concat(front));
    }
    return Object.freeze(runs);
  })();

  // ---------- The dog's level ----------
  //
  // The dog grows from Puppy to Pup to Good Dog to Top Dog, once for times
  // tables and once for division, kept apart (Issue #121,
  // plans/121-leo-level.md). A level needs two things together, in one
  // operation: every walk of every built place below it, walked at least
  // once in that operation, and enough facts ever learned in it. So easy
  // walks alone cannot move it, and practice alone cannot either. Nothing
  // here ever takes anything away: a fact counts for good once it has been
  // known, a walk stays walked, and the highest level reached is stored.
  //
  // The record is one optional section, progress.level, and not a part of
  // progress.dog: an older build deletes fields it does not know inside the
  // dog's record on its next walk (normalizeDog), but passes an unknown
  // top-level section through untouched.
  //
  //   level: { mul: { ever, walked, top, said }, div: { ... } }
  //
  // `ever` is 144 characters of 0 and 1, one per fact of the operation in
  // chart order (levelFacts), 1 once the fact has been known. `walked` is
  // the ids of walks finished at least once in the operation. `top` is the
  // highest level reached, 1 (Puppy) to 4 (Top Dog), and `said` the highest
  // one a card has been shown for.

  /** The four levels, lowest first; a level's number is its place here plus one. `facts` is how many of the 144 must have been learned. */
  const DOG_LEVELS = Object.freeze([
    { id: "puppy", name: "Puppy", facts: 0 }, { id: "pup", name: "Pup", facts: 12 },
    { id: "good-dog", name: "Good Dog", facts: 60 }, { id: "top-dog", name: "Top Dog", facts: 100 }
  ].map(Object.freeze));

  /**
   * The places a dog walks. `opensAt` is the level number that opens a
   * place, and `walks` the ids of its walks. A level needs every walk of
   * every place that opens below it, so a place's walks are asked of the
   * levels above its own and of no other. Each place adds one entry here
   * (plans/123-shell-beach.md, "The place machinery"):
   *   streets  its street objects, in its order (walks is their ids)
   *   kinds    the obstacles its streets deal from (DOG_KINDS ids)
   *   friends  its friends (DOG_FRIENDS ids), one waiting on each street
   *   scene    the walk's backdrop, path, moment post, and end, drawn by the page (app.js SCENES)
   *   park     true for the one place whose walks end at the park (the neighborhood); every other place has its own end
   *   endName  where its walks end, as a sentence says it
   *   moment   what the dog does at the walk's question-free moment, after its name ("stops to watch the gulls.")
   *   arrive   what the dog does at the end when no friend waits there yet, after its name
   *   street   what one of its walks is called in the sign after a street ("street", "beach street")
   *   blurb    the line its card on the dog's map shows once it is open
   *   fresh    true when its walks ask the facts not learned yet first (dogRun's `fresh`)
   * and, optional (Issue #125: a balloon ride is not "walked"), with the neighborhood's words when left out:
   *   did      the sign's verb, "You rode Seaside Ride!" ("walked")
   *   done     how a finished one is said in counts and lists, "2 of 4 sky rides flown" ("walked")
   *   goes     what the dog does toward the end after the finale, "floats down to" ("runs for")
   *   walk     one of its walks, a noun and a verb alike, "3 rides", "Ride it." ("walk")
   * The list is kept in opening order, so a place's card and walks sit in that order whichever was added first.
   */
  const DOG_PLACES = Object.freeze([
    {
      id: "neighborhood", name: "The neighborhood", opensAt: 1, streets: DOG_STREETS,
      kinds: ["trash-can", "puddle", "cat", "skateboard", "drain", "ice-cream-cart", "hot-dog-cart", "bench", "fence", "hedge"],
      friends: ["pepper", "olive", "biscuit", "pickle", "mabel", "juniper"],
      scene: "street", park: true, endName: "the park", moment: "stops to sniff the lamp post.", arrive: "runs into the park!",
      street: "street", blurb: "", fresh: false
    },
    {
      id: "shell-beach", name: "Shell Beach", opensAt: 2, streets: BEACH_STREETS,
      kinds: ["crab", "bucket", "beach-ball", "seaweed", "sandcastle", "beach-chair", "cooler", "rock", "crates"],
      friends: ["coral", "finn", "skipper", "pebbles"],
      scene: "beach", park: false, endName: "the Beach Blanket", moment: "stops to watch the gulls.", arrive: "sits down on the Beach Blanket!",
      street: "beach street", blurb: "Four streets by the sea.", fresh: true
    },
    {
      id: "snowy-hill", name: "Snowy Hill", opensAt: 3, streets: HILL_STREETS,
      kinds: ["bunny", "snowball", "ice", "pinecones", "sled", "snowman", "log", "stump", "snowbank", "logs"],
      friends: ["maple", "bear", "flurry", "nugget"],
      scene: "snow", park: false, endName: "the Warm Cabin", moment: "stops to catch snowflakes.", arrive: "curls up at the Warm Cabin!",
      street: "hill street", blurb: "Four streets in the snow.", fresh: true
    },
    {
      id: "up-and-away", name: "Up and Away", opensAt: 4, streets: SKY_STREETS,
      kinds: ["bird", "kite", "puff", "gust", "big-cloud", "rain-cloud", "geese", "tall-cloud", "weather-vane"],
      friends: ["sunny", "puff", "robin", "comet"],
      scene: "sky", park: false, endName: "the Landing Field", moment: "waves to the birds.", arrive: "lands on the Landing Field!",
      street: "sky ride", blurb: "Four balloon rides over every place.", fresh: true, did: "rode", done: "flown", goes: "floats down to", walk: "ride"
    }
  ].sort((a, b) => a.opensAt - b.opensAt).map((p) => Object.freeze(Object.assign({}, p, { walks: Object.freeze(p.streets.map((s) => s.id)), kinds: Object.freeze(p.kinds), friends: Object.freeze(p.friends) }))));

  /**
   * The younger side's short streets (Issue #136, plans/136-pm-leo-walks.md, "What a walk asks"): one recipe for
   * each street of every place, kept apart from DOG_STREETS so the older streets do not change. buildStreet takes
   * one through its `recipe` option. Each is six stops of smalls and mediums, the first two small, adding up to
   * 11 less the street's finale's moves, so every younger walk asks exactly 11 right answers: a finale of 5 moves
   * has six smalls, one of 4 has one medium. `bone`, `friendAt`, and `moment` are stops of the six, the bone and the
   * moment never on the same stop (the scene draws both at one x). The street's own friend and finale are kept.
   */
  const PM_WALK_RECIPES = Object.freeze({
    "encino-circle": { recipe: ["small", "small", "small", "medium", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "black-diamond-drive": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "oak-street": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "main-street": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "aura-avenue": { recipe: ["small", "small", "small", "medium", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "squishy-square": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "sandy-cove": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "crab-rocks": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "pier-walk": { recipe: ["small", "small", "small", "medium", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "tide-pool-path": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "bunny-hill": { recipe: ["small", "small", "small", "medium", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "pine-run": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "snowman-hill": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "big-hill": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "rooftop-ride": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "seaside-ride": { recipe: ["small", "small", "small", "medium", "small", "small"], bone: 2, friendAt: 4, moment: 5 },
    "snowcap-ride": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 1, friendAt: 3, moment: 4 },
    "long-ride": { recipe: ["small", "small", "small", "small", "small", "small"], bone: 2, friendAt: 4, moment: 5 }
  });
  const PM_WALK_ANSWERS = 11;   // the right answers every younger walk asks

  /** A street's short recipe on the younger side; null for a street no place lists. */
  function pmWalkRecipe(streetId) {
    return Object.prototype.hasOwnProperty.call(PM_WALK_RECIPES, streetId) ? PM_WALK_RECIPES[streetId] : null;
  }

  /** A place by id; null for an id no place has. */
  function dogPlace(id) { return DOG_PLACES.find((p) => p.id === id) || null; }

  /** The place a street belongs to; null for a street no place lists. */
  function placeOf(streetId) { return DOG_PLACES.find((p) => p.walks.includes(streetId)) || null; }

  /** Every place's streets, in place order. */
  function allStreets() { return DOG_PLACES.reduce((all, p) => all.concat(p.streets), []); }

  /** A place's streets; the neighborhood's for an id no place has. */
  function placeStreets(placeId) { return (dogPlace(placeId) || DOG_PLACES[0]).streets; }

  /** The friends the dog has met at a place, in the order met. */
  function placeFriends(dog, placeId) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    return dog.friends.filter((f) => place.friends.includes(f));
  }

  /**
   * True when a place is open in an operation: the dog's level there is at
   * least the one that opens it. The level is never below the stored `top`,
   * so a place once open stays open. An unknown place is never open.
   */
  function placeOpen(progress, op, placeId) {
    const place = dogPlace(placeId);
    return Boolean(place) && dogLevel(progress, op).level >= place.opensAt;
  }

  /**
   * The walk to suggest from the dog's map (Issue #123): the first street, in place order, of a place open in `op`
   * that is not walked in `op` yet, so a Pup who has walked the neighborhood is sent to the beach, whose streets the
   * next level needs. With every open street walked, the neighborhood's own suggestion (nextStreet), as before.
   */
  function nextWalk(progress, op) {
    const walked = walkedIn(progress, op);
    for (const place of DOG_PLACES) {
      if (!placeOpen(progress, op, place.id)) continue;
      const fresh = nextStreet(progress, op, place.id);
      if (!walked.includes(fresh.id)) return fresh;
    }
    return nextStreet(progress, op);
  }

  /**
   * "Walk Oak Street", or with a later place's street, "Walk Sandy Cove at Shell Beach": the Walk button's words. A
   * balloon ride starts with its place's verb: "Ride Seaside Ride at Up and Away" (Issue #125).
   */
  function walkLabel(street) {
    const place = placeOf(street.id);
    return dogWalkVerb(place ? place.id : "neighborhood") + " " + street.name + (place && !place.park ? " at " + place.name : "");
  }

  /**
   * For a place's walk, which facts are still to learn (Issue #123: a
   * place's streets ask the facts not learned yet first). Returns a function
   * of a fact: true when its `ever` mark is 0 and the chart does not call it
   * known or fast today. A fact outside 1 to 12 by 1 to 12 has no mark and
   * is judged by the chart alone. Worked out once, from the record as the
   * walk starts.
   */
  function placeFresh(progress, op) {
    const o = op === "div" ? "div" : "mul";
    const ever = everLearned(progress, o), keys = levelFacts(o);
    const stats = progress && isPlainObject(progress.stats) ? progress.stats : {};
    return (f) => {
      const i = keys.indexOf(f.key);
      if (i >= 0) return ever[i] === "0";
      const level = factLevel(stats[f.key]);
      return level !== "known" && level !== "fast";
    };
  }

  const LEVEL_TABLES = 12;                             // the level counts the facts from 1 to 12 by 1 to 12
  const LEVEL_FACT_COUNT = LEVEL_TABLES * LEVEL_TABLES;
  const NO_FACTS_EVER = "0".repeat(LEVEL_FACT_COUNT);
  const DOG_BANNER_MS = 1800;                          // how long the banner after a street holds; here so a check tool can stretch it
  const LEVEL_FACTS = {};                              // levelFacts' two lists, built once each

  /**
   * The 144 keys of an operation in chart order: the fact for table `a` and
   * other number `b`, both 1 to 12, sits at (a - 1) * 12 + (b - 1). Its
   * times key is "a×b" and its division key "(a × b)÷a", as the chart draws
   * them. The same frozen list every time.
   */
  function levelFacts(op) {
    const o = op === "div" ? "div" : "mul";
    if (!LEVEL_FACTS[o]) {
      const keys = [];
      for (let a = 1; a <= LEVEL_TABLES; a++) for (let b = 1; b <= LEVEL_TABLES; b++) keys.push(o === "div" ? a * b + DIV + a : a + "×" + b);
      LEVEL_FACTS[o] = Object.freeze(keys);
    }
    return LEVEL_FACTS[o];
  }

  /** Every walk id of the places, in place order. */
  function placeWalks(places) {
    return places.reduce((ids, p) => ids.concat(p.walks), []);
  }

  /**
   * A level number from a stored value: a whole number from 1 to `max`, and 1
   * for anything that is not a finite number. Text and lists are not read as
   * numbers (Number("0x4") is 4, Number([3]) is 3): `top` only ever rises, so
   * a damaged value read as a high level would stay for good.
   */
  function levelNumber(v, max) {
    return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(1, Math.floor(v))) : 1;
  }

  /**
   * The level section made safe to read, join, or store: both operations,
   * always, and nothing else. `ever` is kept only when it is exactly 144
   * characters of 0 and 1; `walked` keeps the ids the places know, each
   * once, in place order; `top` is 1 to 4 and `said` 1 to `top`. A damaged
   * value goes to its floor (no marks, no walks, Puppy), never to a guess:
   * the facts known today and the walks in the dog's record are counted
   * again from the rest of the record (everLearned, walkedIn), so the floor
   * costs only what cannot be worked out again.
   */
  function normalizeLevel(raw, places = DOG_PLACES) {
    const r = isPlainObject(raw) ? raw : {};
    const out = {};
    for (const op of OPS) {
      const v = isPlainObject(r[op]) ? r[op] : {};
      const listed = Array.isArray(v.walked) ? v.walked : [];
      const top = levelNumber(v.top, DOG_LEVELS.length);
      out[op] = {
        ever: typeof v.ever === "string" && /^[01]*$/.test(v.ever) && v.ever.length === LEVEL_FACT_COUNT ? v.ever : NO_FACTS_EVER,
        walked: placeWalks(places).filter((id) => listed.includes(id)),
        top,
        said: levelNumber(v.said, top)
      };
    }
    return out;
  }

  /**
   * The facts ever learned in an operation, as 144 characters of 0 and 1 in
   * levelFacts order: the stored marks joined with the facts the chart
   * calls known or fast today (factLevel: three right in a row). A stored
   * mark stays whatever happens to the fact later. Facts outside 1 to 12 by
   * 1 to 12 have no place in the list, so they never count, and the two
   * operations never share a mark.
   */
  function everLearned(progress, op) {
    const o = op === "div" ? "div" : "mul";
    const stored = normalizeLevel(progress && progress.level)[o].ever;
    const stats = progress && isPlainObject(progress.stats) ? progress.stats : {};
    return levelFacts(o).map((key, i) => {
      const level = stored[i] === "1" ? "known" : factLevel(stats[key]);
      return level === "known" || level === "fast" ? "1" : "0";
    }).join("");
  }

  /** How many facts an `ever` string marks. */
  function everCount(ever) {
    return String(ever).split("1").length - 1;
  }

  /**
   * The walks finished at least once in an operation, in place order: the
   * stored list, joined with every street that has walks in the dog's
   * record but is in neither operation's list. Such a street was walked
   * before the level was kept, or by an older build, and the record cannot
   * say in which operation, so it counts for both. This holds whenever it
   * is found, with or without a stored section: it is the stated, generous
   * limit, and it never takes a walk away.
   */
  function walkedIn(progress, op, places = DOG_PLACES) {
    const o = op === "div" ? "div" : "mul";
    const level = normalizeLevel(progress && progress.level, places);
    const streets = normalizeDog(progress && progress.dog).streets;
    const unlisted = (id) => streets[id] && streets[id].walks > 0 && !level.mul.walked.includes(id) && !level.div.walked.includes(id);
    return placeWalks(places).filter((id) => level[o].walked.includes(id) || unlisted(id));
  }

  /** The walks a level number needs: every walk of every place that opens below it. */
  function levelWalks(n, places) {
    return placeWalks(places.filter((p) => p.opensAt < n));
  }

  /**
   * The dog's level in an operation, from the record as it is now:
   *   { level, id, name, facts, next }
   * `level` is 1 to 4: the highest whose walks are all walked and whose
   * facts are learned, and never below the stored `top`, so a level once
   * reached is kept when a new place adds walks to it. `facts` is how many
   * facts have ever been learned. `next` is null at Top Dog, else the level
   * after this one and how far along its two needs are:
   *   { level, id, name, walksDone, walksNeeded, factsDone, factsNeeded }
   * where the done counts never pass what is needed.
   */
  function dogLevel(progress, op, places = DOG_PLACES) {
    const o = op === "div" ? "div" : "mul";
    return levelClimb(everCount(everLearned(progress, o)), walkedIn(progress, o, places), normalizeLevel(progress && progress.level, places)[o].top, places);
  }

  /**
   * The climb both sides share (Issue #136): from how many facts have ever been learned, which walks are walked,
   * and the highest level stored, the level now and how far along the next one is, in dogLevel's shape. Times
   * tables and division call it through dogLevel, the younger side through pmDogLevel, each with its own facts,
   * walks, and top, so neither side's level ever reads the other's.
   */
  function levelClimb(facts, walked, top, places) {
    const walksDone = (n) => levelWalks(n, places).filter((id) => walked.includes(id)).length;
    let level = top;
    // The needs only grow from one level to the next, so the first one not met ends the climb.
    for (let n = level + 1; n <= DOG_LEVELS.length; n++) {
      if (facts < DOG_LEVELS[n - 1].facts || walksDone(n) < levelWalks(n, places).length) break;
      level = n;
    }
    const at = DOG_LEVELS[level - 1], up = DOG_LEVELS[level];
    const next = up ? { level: level + 1, id: up.id, name: up.name, walksDone: walksDone(level + 1), walksNeeded: levelWalks(level + 1, places).length, factsDone: Math.min(facts, up.facts), factsNeeded: up.facts } : null;
    return { level, id: at.id, name: at.name, facts, next };
  }

  /**
   * The record with its level section brought up to date: the facts known
   * today marked in `ever`, walks from before the section credited to both
   * operations' lists, and `top` raised to the level now reached. It only
   * adds. The same object comes back when nothing changes, and no section
   * is made for a record with nothing to put in one. Run on a record before
   * a change, it banks what the record held as it stood, so a miss in that
   * change cannot cost a mark. Does not mutate.
   *
   * Its last step banks the younger side's level too (withPmLevel, Issue #136), so every place that banks the
   * level (each save, the load scrub, a move's join, and sync) banks both with no change of its own. withPmLevel
   * makes no section for a record with no known plus or minus fact and no younger walk, so for every such record
   * this returns exactly what it returned before.
   */
  function withLevel(progress) {
    if (!isPlainObject(progress)) return progress;
    const stored = normalizeLevel(progress.level);
    const level = {};
    for (const op of OPS) {
      level[op] = { ever: everLearned(progress, op), walked: walkedIn(progress, op), top: dogLevel(progress, op).level, said: stored[op].said };
    }
    const before = isPlainObject(progress.level) ? progress.level : normalizeLevel(null);
    return withPmLevel(canonical(level) === canonical(before) ? progress : Object.assign({}, progress, { level }));
  }

  /**
   * A walk finished in an operation, kept in that operation's list. Old
   * walks are credited first (withLevel), so a street walked before the
   * level was kept stays counted for the other operation too; then the walk
   * is listed, and `top` raised if it completed a level. Call it on the
   * record BEFORE markWalk counts the walk: once a never-walked street has
   * a walk and is in neither list, nothing can tell it from an old walk, and
   * it would be credited to both. An id no place knows changes nothing.
   * Does not mutate.
   */
  function markWalked(progress, id, op) {
    const o = op === "div" ? "div" : "mul";
    const credited = withLevel(isPlainObject(progress) ? progress : {});
    const level = normalizeLevel(credited.level);
    if (!placeWalks(DOG_PLACES).includes(id) || level[o].walked.includes(id)) return credited;
    level[o] = Object.assign({}, level[o], { walked: level[o].walked.concat(id) });
    // normalizeLevel puts the list back in place order; withLevel then raises `top` when this walk was the last one needed.
    return withLevel(Object.assign({}, credited, { level: normalizeLevel(level) }));
  }

  /**
   * The level-up cards owed: one entry for each operation whose level now
   * is above the highest a card has been shown for, times tables first.
   *   { op, level, id, name, facts, next, place }
   * `level` is the level reached (two steps at once give one entry, naming
   * the higher), `facts` the count that level asks, `next` the name of the
   * level after it (null at Top Dog), and `place` the name of the place
   * that level opens. Every level from Pup up opens one now, so null is
   * only for a level with no place in DOG_PLACES (a level added before its
   * place, or a place taken out). Empty when nothing is owed.
   */
  function levelUps(progress) {
    const stored = normalizeLevel(progress && progress.level);
    const out = [];
    for (const op of OPS) {
      const now = dogLevel(progress, op);
      if (now.level <= stored[op].said) continue;
      const place = DOG_PLACES.find((p) => p.opensAt === now.level);
      out.push({ op, level: now.level, id: now.id, name: now.name, facts: DOG_LEVELS[now.level - 1].facts, next: now.next ? now.next.name : null, place: place ? place.name : null });
    }
    return out;
  }

  /**
   * The record once its level-up cards have been shown: `said` raised to
   * the level now reached in each operation, and `top` with it, so `said`
   * is never above `top`. The same object when no card was owed. Does not
   * mutate.
   */
  function markLevelsSaid(progress) {
    if (!levelUps(progress).length) return progress;
    const credited = withLevel(isPlainObject(progress) ? progress : {});
    const level = normalizeLevel(credited.level);
    for (const op of OPS) level[op] = Object.assign({}, level[op], { said: level[op].top });
    return Object.assign({}, credited, { level });
  }

  // The words a child reads about the level, here so the tests hold them
  // (plans/121-leo-level.md, "What a child sees"). No sentence uses × or ÷,
  // or the word "level", which already means a fact's standing on the chart
  // and Secret Squares' three puzzles. Each is 12 words or fewer, in words a
  // third grader reads; a test checks both.

  /** An operation as these sentences say it: "times tables" or "division". */
  function dogOpSaid(op) {
    return op === "div" ? "division" : "times tables";
  }

  /** A level's name from its number, 1 to 4; a number off either end reads as the nearest. */
  function dogLevelName(n) {
    return DOG_LEVELS[levelNumber(n, DOG_LEVELS.length) - 1].name;
  }

  /** Home's line, and the first row of the map's block: "Leo is a Pup in times tables." */
  function dogLevelLine(name, level, op) {
    return name + " is a " + dogLevelName(level) + " in " + dogOpSaid(op) + ".";
  }

  /**
   * The rows of the map's block, from dogLevel's answer `status`: the level
   * line, then "To become a Good Dog:" and one row for each need, which
   * ends "4 of 6." or "done."; at Top Dog the level line and "Facts
   * learned: 131." A count never shows above its goal.
   */
  function dogMapRows(name, status, op) {
    const rows = [dogLevelLine(name, status.level, op)];
    const next = status.next;
    if (!next) return rows.concat("Facts learned: " + status.facts + ".", dogTopLine());
    const row = (lead, done, needed) => lead + ": " + (done >= needed ? "done" : done + " of " + needed) + ".";
    return rows.concat("To become a " + next.name + ":", row("Walk every street", next.walksDone, next.walksNeeded), row("Learn " + next.factsNeeded + " facts", next.factsDone, next.factsNeeded));
  }

  /**
   * The map's last row at Top Dog (Issue #125): there is nothing past it. "Top Dog is the top. Up and Away is just for
   * fun.", naming the place Top Dog opens, so a renamed place renames it. Up and Away opens there now; were no
   * place to open at the top level, the line would be the first sentence alone.
   */
  function dogTopLine() {
    const last = DOG_LEVELS[DOG_LEVELS.length - 1];
    const place = DOG_PLACES.find((p) => p.opensAt === DOG_LEVELS.length);
    return last.name + " is the top." + (place ? " " + place.name + " is just for fun." : "");
  }

  /**
   * A place's word for its walks (Issue #125): `did` ("walked", "rode"), `done` ("walked", "flown"), `goes` ("runs
   * for", "floats down to"), or `walk` ("walk", "ride"), which is both the noun and the verb.
   */
  function placeWord(placeId, which) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    return place[which] || { did: "walked", done: "walked", goes: "runs for", walk: "walk" }[which];
  }

  /** How many times a street was walked, in its place's word: "1 walk", "3 walks", "3 rides" (Issue #125). */
  function dogWalkCount(n, placeId = "neighborhood") {
    return n + " " + placeWord(placeId, "walk") + (n === 1 ? "" : "s");
  }

  /** The word that starts a walk at a street's place, capitalized: "Walk", or "Ride" for a balloon ride (Issue #125). */
  function dogWalkVerb(placeId = "neighborhood") {
    const w = placeWord(placeId, "walk");
    return w.charAt(0).toUpperCase() + w.slice(1);
  }

  const DOG_MORE_TABLES_LINE = "Pick more tables to learn more facts.";
  // The sentences under the neighborhood's paw trail map on the times tables and division side (Issue #195,
  // the plan's decision 6, choice c). The yellow plate with the dog on it is the mark that is new, so the middle
  // sentence says what it means. Every word is one a third grader reads (tests/paw-map-words.test.js).
  const PAW_MAP_LINES = Object.freeze(["Tap a street to walk it.", "The dog is on the street that is up next.", "A green check is a walked street."]);

  /**
   * The line under the neighborhood's paw trail map. `dogOnStone` is true
   * while the street up next is on this map, so the dog stands on its
   * stone. Once the next walk is at a later place the dog waits in the
   * park, and the middle sentence, which would not be true, is left out.
   */
  function pawMapLine(dogOnStone) {
    return PAW_MAP_LINES.filter((line, i) => i !== 1 || dogOnStone).join(" ");
  }

  /**
   * The spots the next walk would open on the neighborhood's map (Issue
   * #231): the closed ones whose only street still to walk is `next`, in
   * the order the map reads them. None when the next walk is at a later
   * place, or when it opens nothing.
   */
  function pawNextOpens(progress, next) {
    if (!next) return [];
    return PAW_GAP_ORDER.filter((id) => { const left = spotStreetsLeft(progress, id); return left.length === 1 && left[0] === next.id; });
  }

  /**
   * The one line between the neighborhood's map and its Walk button (Issue
   * #231): what the next walk opens, "Walk Oak Street to open Bone
   * Meadow.", or nothing when it opens no spot, since the button already
   * names the walk. It stands where five sentences stood, one for every
   * spot whether or not its turn was near; those are in a fold now.
   */
  function pawNextLine(progress, next) {
    const opens = pawNextOpens(progress, next);
    return opens.length ? walkLabel(next) + " to open " + tablesLabel(opens.map((id) => dogSpot(id).name)) + "." : "";
  }

  /**
   * The hidden sentence after a later place's map on the Plus and Minus
   * side (Issue #196, the plan's decision 26 (a)): where the trail ends and
   * who waits there, since that side draws both and says neither. `names`
   * are the friends met at the place, in the order met: "At the Beach
   * Blanket: Coral and Finn." With none met yet, "At the Beach Blanket."
   * The names are joined as the times tables side's card joins them
   * (tablesLabel), and every other word is a third grader's.
   */
  function pawPlaceEndLine(place, names) {
    return "At " + place.endName + (names.length ? ": " + tablesLabel(names) : "") + ".";
  }

  /**
   * The map's hint for narrowed tables: DOG_MORE_TABLES_LINE when every fact
   * of the picked tables and range has been learned in this operation and
   * the next level's fact goal is still not met, so more practice on these
   * tables cannot reach it; else "". A fact outside 1 to 12 by 1 to 12 is
   * learned when the chart calls it known today. Nothing at Top Dog, and
   * nothing with no facts picked.
   */
  function dogMoreTablesLine(progress, op, tables, settings) {
    const o = op === "div" ? "div" : "mul";
    const next = dogLevel(progress, o).next;
    const pool = questionPool(tables || [], settings, o);
    if (!next || next.factsDone >= next.factsNeeded || !pool.length) return "";
    const ever = everLearned(progress, o), keys = levelFacts(o);
    const stats = progress && isPlainObject(progress.stats) ? progress.stats : {};
    const learned = (f) => (keys.includes(f.key) ? ever[keys.indexOf(f.key)] === "1" : ["known", "fast"].includes(factLevel(stats[f.key])));
    return pool.every(learned) ? DOG_MORE_TABLES_LINE : "";
  }

  /**
   * What a street's spoken name gains for the operation on screen: "walked in division" or "not walked in division
   * yet"; an Up and Away ride says "flown" (its place's `done`, Issue #125).
   */
  function dogStreetWords(walked, op, placeId = "neighborhood") {
    const done = placeWord(placeId, "done");
    return walked ? done + " in " + dogOpSaid(op) : "not " + done + " in " + dogOpSaid(op) + " yet";
  }

  /** The sentence a street's row in the list under the map leads with: "Walked in division." or "Not walked in division yet." */
  function dogStreetLine(walked, op, placeId = "neighborhood") {
    const words = dogStreetWords(walked, op, placeId);
    return words[0].toUpperCase() + words.slice(1) + ".";
  }

  /**
   * The banner after a street, two lines: "You walked Oak Street!", with
   * "again" when the street already counted as walked in this operation
   * before this walk (`again`, read before the walk is marked); then "4 of
   * 6 streets walked in times tables.", or "Every street walked in times
   * tables!" once all of them are. `walked` is the count after this walk.
   */
  function dogBannerLines(streetName, again, walked, total, op, placeId = "neighborhood") {
    const count = Math.min(Math.max(0, Math.floor(Number(walked) || 0)), total);
    // A later place names its streets ("beach street"), so "every street" is never said of one place while another
    // has streets left (Issue #123). The neighborhood's words are as they were.
    // A ride is "rode" and "flown" (Issue #125): "You rode Seaside Ride!", "2 of 4 sky rides flown in times tables."
    const word = (dogPlace(placeId) || DOG_PLACES[0]).street, done = placeWord(placeId, "done");
    return [
      "You " + placeWord(placeId, "did") + " " + streetName + (again ? " again!" : "!"),
      count >= total ? "Every " + word + " " + done + " in " + dogOpSaid(op) + "!" : count + " of " + total + " " + word + "s " + done + " in " + dogOpSaid(op) + "."
    ];
  }

  /**
   * A place's card on the dog's map (Issue #123): while closed, what opens
   * it, "Shell Beach opens when Leo is a Pup in times tables."; once open,
   * the place's own line, "Four streets by the sea."
   */
  function placeCardLine(name, placeId, op, open) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    if (open) return place.blurb;
    const rest = " opens when " + name + " is a " + dogLevelName(place.opensAt) + " in " + dogOpSaid(op) + ".";
    // A sentence about the level is 12 words or fewer (the reading gate). "Up and Away opens when Leo is a Top Dog in
    // times tables." is 13, so a long place name gives way to "It", in both operations alike: the card's heading
    // already names the place (Issue #125). The longest case decides: a one-word dog name and "times tables".
    const longest = (place.name + " opens when Leo is a " + dogLevelName(place.opensAt) + " in " + dogOpSaid("mul") + ".").split(" ").length;
    return (longest > 12 ? "It" : place.name) + rest;
  }

  // ---------- The words on the app's own map (Issue #286) ----------
  //
  // plans/286-leos-map.md, decisions 5 and 9. The app shows the neighborhood as one road under a sign, with the dog's
  // button, the five spots, and the later places on the horizon. These are the words that map has and the website's
  // does not: the sign's one line, and spoken names for things that had none. Each sentence is short enough for the
  // reading gate (12 words), and each spoken name starts with the words shown on its button, so a child who says
  // "Tap Shell Beach" to Voice Control finds it.

  const LOOK_PICK_LINE = "Pick a street to walk.";
  // Stars took the place of the website map's green checks, so this says what a star means there. Unlike that map's
  // sentences it is said on the dog's page, where every other explanation is.
  // What stands at a street on each map is drawn differently, so each has its own word. A balloon's street is a ride.
  const LOOK_STOP_WORDS = Object.freeze({ neighborhood: "house", "shell-beach": "hut", "snowy-hill": "cabin", "up-and-away": "balloon" });

  /**
   * How the app's map works, for the operation on screen and the place the map is of: "Stars on a house mean you have
   * walked it in division. The yellow one is next. You can walk any street." In the sky, "Stars on a balloon mean you
   * have flown it in division. ... You can take any ride."
   */
  function lookMapLine(op, placeId = "neighborhood") {
    const ride = placeWord(placeId, "walk") === "ride";
    return "Stars on a " + (LOOK_STOP_WORDS[placeId] || LOOK_STOP_WORDS.neighborhood) + " mean you have " + placeWord(placeId, "done") + " it in " + dogOpSaid(op) +
      ". The yellow one is next. " + (ride ? "You can take any ride." : "You can walk any street.");
  }

  /**
   * The line on the sign of a later place's own map: "Pier Walk is next." That map has only its own four streets, and no
   * spots to open, so which is next is all there is to say. (With no table picked the screen says that instead.)
   */
  function lookPlaceLine(street) {
    return street.name + " is next.";
  }

  /**
   * The line on the map's sign, the first of these that is true: the next walk opens a spot, "Walk Main Street to
   * open Splash Pond."; it is at a later place, which the road cannot show, "Walk Sandy Cove at Shell Beach."; else
   * the plain "Pick a street to walk.", since the yellow plate already says which is next. (With no table picked the
   * screen says so instead, in the words it already has.)
   */
  function lookSignLine(progress, next) {
    const here = DOG_PLACES[0].walks.includes(next.id);
    return pawNextLine(progress, next) || (here ? LOOK_PICK_LINE : walkLabel(next) + ".");
  }

  /**
   * What a closed later place answers, naming the place in every case. placeCardLine says only "It opens when ..."
   * for Up and Away, since on the website that line stands under a heading with the name. On a sign it stands alone.
   */
  function placeClosedSaid(name, placeId, op) {
    const place = dogPlace(placeId) || DOG_PLACES[0], line = placeCardLine(name, placeId, op, false);
    return line.startsWith(place.name) ? line : place.name + ". " + line;
  }

  /** Whose a closed later place is, as its tag on the horizon says it: "for a Pup". */
  function placeForLine(placeId) {
    return "for a " + dogLevelName((dogPlace(placeId) || DOG_PLACES[0]).opensAt);
  }

  /**
   * A later place's spoken name on the horizon. Closed: "Shell Beach, for a Pup. It opens when Leo is a Pup in times
   * tables." Open: "Shell Beach. Four streets by the sea.", with "up next" after the name while the next walk is
   * there, which the yellow and the arrow show.
   */
  function placeSaid(name, placeId, op, open, upNext) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    if (!open) return place.name + ", " + placeForLine(placeId) + ". " + placeCardLine(name, placeId, op, false).replace(place.name, "It");
    return place.name + (upNext ? ", up next" : "") + ". " + place.blurb;
  }

  /**
   * The tag under a spot on the lawn: its name without "the", so it fits one line of a phone ("Picnic", "Empty lot").
   * Once the house is built the lot is "Leo's house", as its spoken name is.
   */
  function spotTag(name, id, done) {
    return id === "doghouse" && done ? name + "'s house" : dogSpot(id).name.replace(/^the /, "").replace(/^./, (c) => c.toUpperCase());
  }

  /** The dog's button: what its tag shows, then where it goes. "Puppy. Leo's page." */
  function dogPageSaid(name, level) {
    return dogLevelName(level) + ". " + name + "'s page.";
  }

  // ---------- The words and rules on the app's own Times tables and Division pages (Issue #284) ----------
  //
  // plans/284-app-look.md, decisions 11 to 11c. In the app, Times tables and Division open on three choices ("Choose":
  // Walk with Leo, Practice, Play a game), and each has a page behind it. Here is what those pages say and which one
  // key on each is yellow, which means "go here next". Nothing here draws, and the website shows none of it.
  //
  // Three things are handed in by most callers, as the picker already has them: `tables`, the picked tables in order;
  // `waiting`, what Review has as { weak, old } (app.js, reviewWaiting); and `child`, lookChild's answer.

  // Where each game has its key, by its id in HOME_GROUPS. The pages draw their keys from these lists, so a game on
  // none of them could not be reached in the app: a test holds that together they are exactly HOME_GROUPS' games.
  // Review is not in HOME_GROUPS. Its key joins Practice's two while there is something to review (lookPracticeKeys).
  // The app-only games (APP_ONLY_GAMES) are on these lists and not in HOME_GROUPS, so together the lists are exactly
  // HOME_GROUPS' games plus those.
  const LOOK_GAMES = Object.freeze({
    walk: Object.freeze(["walk"]),
    practice: Object.freeze(["learn", "practice"]),
    play: Object.freeze([
      Object.freeze({ name: "1 player", games: Object.freeze(["balloon", "memory", "speed", "words", "trail", "squares", "tags"]) }),
      Object.freeze({ name: "2 players", games: Object.freeze(["duo", "tug"]) })
    ])
  });

  // The games that are in the app's own look and not on the website (Issue #320, question 2: Tag Shuffle is app only
  // at first). Each has a key on Play a game (LOOK_GAMES) and a tableGames entry in app.js, but no place in
  // HOME_GROUPS, so the website's table picker makes no tile for it, and its addresses go to the picker there.
  // The first game that is app only: plans/284-app-look.md, rule 3, has the written exception.
  const APP_ONLY_GAMES = Object.freeze(["tags"]);

  // Every word on these pages that does not change with the child. The walk's key is called by the dog's own name and
  // each game by its own, so those names stay where they are made (app.js, tableGames).
  const LOOK_WORDS = Object.freeze({
    ask: "What do you want to do?", askNew: "Start with Practice.",                                     // Choose's sign
    practice: "Practice", start: "Start here", learnFacts: "Learn your facts", oldFacts: "Old facts to check",   // its Practice key
    play: "Play a game", players: "1 or 2 players",                                                     // its Play key
    tables: "Your tables", change: "Change", pick: "Pick your tables",                                  // its small key
    pickFirst: "Pick tables first",                                                                     // a key that is off
    pickOne: "Pick a table.", tap: "Tap to pick.", ownBars: "Division has its own bars.", done: "Done", // Your tables
    drill: "Practice your tables", learnLine: "Step by step", review: "Review", reviewLine: "Facts from any table",   // Practice
    settings: "Settings", bars: "The bars show how well you know each table.",                          // Settings
    chart: "The chart", tapNumber: "Tap a number.", grown: "For a grown-up", diplomas: "Diplomas", everyOne: "Get every answer right.", wellDone: "Well done!", typeName: "Type your name.", yourName: "Your name",                            // the chart, and the last on the diplomas too
    more: "More games"                                                                                  // the way back from one of Play's games
  });

  // Which way back (decision 11b): where each address goes when a child leaves it by its Quit, or by the button back to
  // the games on its setup page, its results, or the card that says it cannot start. The address decides, so a reload
  // gives the same answer. On the website every one of these goes to the table picker, as it always has.
  const LOOK_WAY_BACK = Object.freeze({
    "/tables/play": Object.freeze(["/balloon", "/balloon/go", "/memory", "/speed", "/speed/go", "/words", "/trail", "/trail/go", "/squares", "/squares/go", "/tags", "/tags/go", "/duo", "/tug"]),
    "/tables/practice": Object.freeze(["/practice", "/review", "/learn"]),
    "/tables": Object.freeze(["/dog/go"]),
    "/dog": Object.freeze(["/dog/build", "/dog/swim", "/dog/dig", "/dog/picnic", "/dog/climb"]),
    "/fractions": Object.freeze(["/fractions/street", "/fractions/share", "/fractions/lineup", "/fractions/same", "/fractions/half", "/fractions/together"]),
    "/diploma": Object.freeze(["/diploma/go"])
  });

  // The yellow key on Choose and on Practice for each child lookChild tells apart. Choose's keys are "walk",
  // "practice", "play" and "tables"; Practice's are "learn", "practice" and "review".
  const LOOK_NEXT = Object.freeze({
    choose: Object.freeze({ none: "tables", new: "practice", review: "walk", unstarted: "walk", going: "walk" }),
    practice: Object.freeze({ none: "learn", new: "learn", review: "review", unstarted: "learn", going: "practice" })
  });

  const LOOK_TABLES_SHOWN = 4;   // how many picked tables are named one by one; more than these are a count

  /** The address a child goes to on leaving `path` (LOOK_WAY_BACK), or null for one that has no rule. */
  function lookWayBack(path) { return Object.keys(LOOK_WAY_BACK).find((to) => LOOK_WAY_BACK[to].includes(path)) || null; }

  /**
   * What the button back to the list of games is called on `path`, "More games" or "Practice", or "" where there is none:
   * a walk and a play spot have buttons of their own to the map, and a diploma has the diplomas.
   */
  function lookBackName(path) { return { "/tables/play": LOOK_WORDS.more, "/tables/practice": LOOK_WORDS.practice }[lookWayBack(path)] || ""; }

  /**
   * Whether any fact of this operation was ever known: one has a mark (everLearned), or is known or fast today. The
   * marks cover 1 to 12 by 1 to 12 only, so the second half is what counts a table past 12.
   */
  function lookEverKnown(progress, op) {
    const o = op === "div" ? "div" : "mul";
    if (everLearned(progress, o).includes("1")) return true;
    const stats = progress && isPlainObject(progress.stats) ? progress.stats : {};
    return Object.keys(stats).some((key) => isFactKey(key) && keyOp(key) === o && ["known", "fast"].includes(factLevel(stats[key])));
  }

  /**
   * Whether a child is new in this operation: no finished Practice round or Learn a table of it among the saved
   * sessions, and no fact of it ever known. Both, since only the latest SESSION_LIMIT sessions are kept, and a child
   * with an old record must not become new again. A Plus and Minus round is saved as practice with no operation, just
   * as a times tables round is, so those are told apart by their side and never count.
   */
  function lookIsNew(progress, op) {
    const o = op === "div" ? "div" : "mul";
    const sessions = progress && Array.isArray(progress.sessions) ? progress.sessions : [];
    const taught = (s) => isPlainObject(s) && !isPmSession(s) && (s.mode === "practice" || s.mode === "learn") && (s.op === undefined ? "mul" : s.op) === o;
    return !sessions.some(taught) && !lookEverKnown(progress, o);
  }

  /**
   * Whether any of `tables` has been started: a fact of it in this operation has been seen, whatever the range is now.
   * Seen is factLevel's, which lets an empty entry pass: the page does not clean the record it reads.
   */
  function lookStarted(progress, op, tables) {
    const o = op === "div" ? "div" : "mul";
    const stats = progress && isPlainObject(progress.stats) ? progress.stats : {};
    return Object.keys(stats).some((key) => isFactKey(key) && keyOp(key) === o && factLevel(stats[key]) !== "new" && tables.includes(factTable(factFromKey(key))));
  }

  /** Whether there is anything to review: facts to practice, or old facts to check. */
  function lookHasReview(waiting) { return waiting.weak > 0 || waiting.old; }

  /**
   * Which child this is, the first that fits (decision 11a): "none", no table is picked; "new" in this operation;
   * "review", something to review; "unstarted", no picked table has been started; "going", anyone else.
   */
  function lookChild(progress, op, tables, waiting) {
    if (!tables.length) return "none";
    if (lookIsNew(progress, op)) return "new";
    if (lookHasReview(waiting)) return "review";
    return lookStarted(progress, op, tables) ? "going" : "unstarted";
  }

  /**
   * The one yellow key on a page, or null for none. `page` is "choose", "practice", "pick" (Your tables, where it is
   * "done" once a table is picked, and nothing before that), "play" or "settings" (nothing on either, ever).
   */
  function lookNextKey(page, child) {
    if (page === "pick") return child === "none" ? null : "done";
    return LOOK_NEXT[page] ? LOOK_NEXT[page][child] : null;
  }

  /**
   * How many facts Review says it has: those it will ask, never more than REVIEW_COUNT. Old facts are not counted, so
   * time away never shows a child a growing number. 0 with only old facts, where Review's key has a check instead.
   */
  function lookReviewCount(waiting) { return Math.min(waiting.weak, REVIEW_COUNT); }

  /** The keys on Practice, in order: Learn a table, Practice your tables, and Review when there is something to review. */
  function lookPracticeKeys(waiting) { return LOOK_GAMES.practice.concat(lookHasReview(waiting) ? "review" : []); }

  /** Whether the picks are exactly 1 to 12. A link can pick tables past 12, and 1 to 12 with 15 is not "all 12". */
  function lookAllTwelve(tables) { return tables.length === 12 && allPicked(tables); }

  /** The picked tables in short: "2, 5, 10" for up to four, else "7 tables", or "All 12". "" for none. */
  function lookTablesShort(tables) {
    if (tables.length <= LOOK_TABLES_SHOWN) return tables.join(", ");
    return lookAllTwelve(tables) ? "All 12" : tables.length + " tables";
  }

  /**
   * What Choose's small key shows: { name, tables, count, change }. Up to four picked tables are listed in `tables`,
   * for the page to draw each with its bar. More are `count`, "7 tables". With none it is "Pick your tables", alone.
   */
  function lookTablesKey(tables) {
    if (!tables.length) return { name: LOOK_WORDS.pick, tables: [], count: "", change: "" };
    const few = tables.length <= LOOK_TABLES_SHOWN;
    return { name: LOOK_WORDS.tables, tables: few ? tables.slice() : [], count: few ? "" : lookTablesShort(tables), change: LOOK_WORDS.change };
  }

  /** The operation as Choose's sign and the other pages' tag name it: "Times tables" or "Division". */
  function lookOpName(op) {
    const said = dogOpSaid(op);
    return said.charAt(0).toUpperCase() + said.slice(1);
  }

  /** The line on Choose's sign: what to press for a new child, else the question. */
  function lookChooseLine(child) { return child === "new" ? LOOK_WORDS.askNew : LOOK_WORDS.ask; }

  /**
   * The lines under "Walk with Leo": the next street, "Next: Oak Street", and "4 more walks to grow" when that is all
   * the dog needs. A level needs facts and walks together (dogLevel), so while facts are missing the walks alone would
   * not grow him, and the line is not there. Nor is it for a new child, who has no facts yet, or at Top Dog.
   */
  function lookWalkLines(progress, op) {
    const o = op === "div" ? "div" : "mul";   // nextStreet reads a missing operation as neither, not as times tables
    const next = dogLevel(progress, o).next;
    const walks = next && next.factsDone >= next.factsNeeded ? next.walksNeeded - next.walksDone : 0;
    return ["Next: " + nextWalk(progress, o).name].concat(walks > 0 ? walks + " more walk" + (walks === 1 ? "" : "s") + " to grow" : []);
  }

  /**
   * The line under Choose's Practice key: "Start here" while it is the yellow one, which wins over a count; "6 facts to
   * review"; "Old facts to check"; else "Learn your facts".
   */
  function lookPracticeKeyLine(child, waiting) {
    if (lookNextKey("choose", child) === "practice") return LOOK_WORDS.start;
    const n = lookReviewCount(waiting);
    if (n) return n + (n === 1 ? " fact" : " facts") + " to review";
    return waiting.old ? LOOK_WORDS.oldFacts : LOOK_WORDS.learnFacts;
  }

  /** The line under Choose's Play a game key, which is off while no table is picked. */
  function lookPlayKeyLine(tables) { return tables.length ? LOOK_WORDS.players : LOOK_WORDS.pickFirst; }

  /** The line on the sign of Your tables. `barsNew` is whether to say that Division's bars are its own (app.js, divisionBarsNew). */
  function lookPickLine(tables, barsNew) {
    if (!tables.length) return LOOK_WORDS.pickOne;
    return barsNew ? LOOK_WORDS.ownBars : LOOK_WORDS.tap;
  }

  /**
   * The line on Practice's sign. When the dog's next level needs more facts, how many, "Learn 12 facts to help Leo."; but
   * when the picked tables are all learned these cannot give them, and it says to pick more (dogMoreTablesLine), as long as
   * 1 to 12 have more to give: with a narrow range they may all be learned too, and then only a wider range helps and
   * there is no table to pick. With no facts missing, "Learn your facts."
   */
  function lookPracticeLine(name, progress, op, tables, settings) {
    const more = dogMoreTablesLine(progress, op, tables, settings);
    if (more && !dogMoreTablesLine(progress, op, rangeList(1, 12), settings)) return more;
    const next = dogLevel(progress, op).next, facts = next ? next.factsNeeded - next.factsDone : 0;
    return facts > 0 ? "Learn " + facts + (facts === 1 ? " fact" : " facts") + " to help " + name + "." : LOOK_WORDS.learnFacts + ".";
  }

  /** The line under "Practice your tables", a round of `questions`: "20 questions on 2, 5, 10". It is off while no table is picked. */
  function lookDrillLine(tables, questions) {
    return tables.length ? questions + " questions on " + lookTablesShort(tables).replace("All", "all") : LOOK_WORDS.pickFirst;
  }

  /**
   * The line on the sign of Play a game, which tables the games will ask: "Times tables 2, 5, 10", "Times tables: 7
   * picked", "All 12 times tables"; "Dividing by 2, 5, 10", "Division: 7 tables picked", "Dividing by all 12 tables". One
   * table is "Times table 7". A count never comes before "times tables" or after "Dividing by": a child can read "7 times
   * tables", or the start of "Dividing by 7 tables", as the 7s. "All 12" cannot be read as one table.
   */
  function lookPlayLine(op, tables) {
    if (!tables.length) return LOOK_WORDS.pickFirst;
    const short = lookTablesShort(tables), div = op === "div";
    if (lookAllTwelve(tables)) return div ? "Dividing by all 12 tables" : short + " times tables";
    if (tables.length > LOOK_TABLES_SHOWN) return lookOpName(op) + ": " + (div ? short : tables.length) + " picked";   // "Times tables" has said what is counted, "Division" has not
    return (div ? "Dividing by " : tables.length === 1 ? "Times table " : "Times tables ") + short;
  }

  // What each level on the chart is called (factLevel's names). The cells say it, and so do the key under the chart and the sign in the app.
  const LEVEL_WORDS = Object.freeze({ new: "not tried", learning: "still learning", known: "known", fast: "fast" });

  /**
   * What the chart's sign says of a number that was tapped, as two lines: the fact as a child says it, and its level
   * (plans/286-progress-pages.md, decision 9). ["3 × 7 = 21.", "Still learning."] in Times tables. In Division the row is
   * what you divide by and the column is the answer: ["21 ÷ 3 = 7.", "Still learning."].
   */
  function lookChartLine(op, row, column, level) {
    const fact = op === "div" ? row * column + " ÷ " + row + " = " + column : row + " × " + column + " = " + row * column, says = LEVEL_WORDS[level];
    return [fact + ".", says.charAt(0).toUpperCase() + says.slice(1) + "."];
  }

  /** "Tables 1 to 12", "Tables 1 to 5, and 10": tables in a row are said by their ends, unlike tablesLabel, which names each. */
  function lookTablesSpan(tables) {
    const runs = [];
    for (const t of tables) {
      const last = runs[runs.length - 1];
      if (last && t === last[1] + 1) last[1] = t; else runs.push([t, t]);
    }
    return "Tables " + runs.map(([from, to]) => (from === to ? String(from) : from + " to " + to)).join(", and ");
  }

  /**
   * The four lines in a diploma's empty frame: what it takes, in the order a child asks (decision 17 of the same plan).
   * The minutes follow a grown-up's Time allowed, and the last line the range the questions come from. Its card's whole
   * sentence says the same for VoiceOver.
   */
  function lookDiplomaLines(spec, settings) {
    return [spec.questions + " questions", minutesText(diplomaSeconds(spec, settings)), lookTablesSpan(spec.tables),
      (spec.op === "div" ? "answers " : "times ") + settings.from + " to " + settings.to];
  }

  /** A diploma's name on its key, under its side's own: "Little diploma" on both. Its heading says which side too. */
  function lookDiplomaName(spec) { return spec.label.replace(" division", ""); }

  /**
   * A key's spoken name: the words it shows, in order, each a sentence. "Practice. 6 facts to review." The lines are in
   * the name and not a hint, since hints can be turned off, and Voice Control finds a key by the words on it. A line that
   * ends with a mark of its own gets no second one.
   */
  function lookKeySaid(name, lines) { return [name].concat(lines).map((s) => (/[.?!]$/.test(s) ? s : s + ".")).join(" "); }

  // ---------- What is said on a walk ----------

  /**
   * What is said as the dog reaches a walk's end. At the park: the regulars
   * and friends there, "Scout and Daisy are there to meet Leo!". At a
   * place's own end the friends met there, "Coral and Finn are there to
   * meet Leo!", or with none yet "Leo sits down on the Beach Blanket!"
   */
  function dogEndLine(name, placeId, there) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    if (!there.length) return name + " " + place.arrive;
    return tablesLabel(there) + (there.length === 1 ? " is" : " are") + " there to meet " + name + "!";
  }

  /**
   * The short line on the app's question sign (Issue #284): what the right answers are for, in one breath, where the
   * website's status line has room for two sentences. "4 right answers to climb the Lifeguard Tower", then "3 more to
   * climb the Lifeguard Tower"; "1 right answer to hop the puddle". `stop` is a DOG_KINDS or DOG_FINALES row, `left`
   * the right answers still to come, and `total` how many it asks in all. At most 48 characters for every stop there
   * is (tests/dog-sign.test.js), so the sign keeps one size. Only drawn: what is said aloud is the status line's own.
   */
  function dogSignLine(stop, left, total) {
    const verb = stop.tiptoe ? "tiptoe over" : total === 1 ? "hop" : stop.stones ? "cross" : "climb";
    const answers = left < total ? " more" : left === 1 ? " right answer" : " right answers";
    return left + answers + " to " + verb + " " + stop.label.replace(/^an? /, "the ");
  }

  /** The walk's question-free moment: "Leo stops to watch the gulls." */
  function dogMomentLine(name, placeId) {
    return name + " " + (dogPlace(placeId) || DOG_PLACES[0]).moment;
  }

  /**
   * What a ride says (Issue #124: the sled is the first ride that is not the
   * skateboard), from the kind's words (rideWords): the offer, "A sled! Ride it?
   * One extra question.", and once ridden, "Leo hops on and rides the sled!".
   */
  function dogRideOffer(kind) {
    return rideWords(kind).offer;
  }
  function dogRideLine(name, kind) {
    return name + " " + rideWords(kind).rides;
  }

  /** What a walk's end says about the park: "The park gained a kite." at the park, "The park back home gained a kite." elsewhere. */
  function dogParkLine(placeId, gained) {
    const home = (dogPlace(placeId) || DOG_PLACES[0]).park ? "The park" : "The park back home";
    return gained ? home + " gained " + gained.name + "." : home + " is full.";
  }

  /** The level-up card's heading: "Leo grew!" */
  function dogGrewHeading(name) {
    return name + " grew!";
  }

  /**
   * The level-up card's lines for one entry of levelUps: "Leo is a Pup now
   * in times tables.", "You walked every street and learned 12 facts.",
   * then "A new place is open: <name>." when that level opens a built
   * place, and "Next: Good Dog." unless this is Top Dog.
   */
  function dogCardLines(name, up) {
    const lines = [name + " is a " + up.name + " now in " + dogOpSaid(up.op) + ".", "You walked every street and learned " + up.facts + " facts."];
    if (up.place) lines.push("A new place is open: " + up.place + ".");
    if (up.next) lines.push("Next: " + up.next + ".");
    return lines;
  }

  /** What the status line says as the card is drawn: the heading, then the first line of each entry of `ups`. "Leo grew! Leo is a Pup now in times tables." */
  function dogCardSaid(name, ups) {
    return [dogGrewHeading(name)].concat(ups.map((up) => dogCardLines(name, up)[0])).join(" ");
  }

  // ---------- Leo's level on the younger side ----------
  //
  // (Issue #136, plans/136-pm-leo-walks.md.) Plus and Minus has its own level for the dog, Puppy to Top Dog, by
  // the older side's rule and numbers (levelClimb): every walk of every place below the level, walked on this
  // side, and 12, 60, or 100 plus or minus facts ever known. It is kept in a top-level section of its own,
  // `pmDog`, and never inside `level`, for three reasons found in the code: normalizeLevel keeps exactly the two
  // operations, so a third would be erased on every save; a younger walk counted in `dog.streets` would be
  // credited to times tables and division by walkedIn, so younger walks are listed here and never there; and the
  // pilot's server must drop all of it, which is one rule for a whole section.
  //
  //   pmDog: { ever, walked, top, said }
  //
  // `ever` is one character per key of pmLevelFacts (462), 1 once the fact has been known; `walked` the ids of
  // walks finished on this side, in place order; `top` the highest level reached here, 1 to 4; `said` the highest
  // one a card was shown for, 1 to `top`. No section is made for a record with no known plus or minus fact and no
  // younger walk, so every other record is byte for byte what it was.

  const PM_DOG_FACTS = [];   // pmLevelFacts' list, built once

  /**
   * Every plus and minus key the record admits, in one fixed order: the adding keys by first number then second
   * (0+0, 0+1, ... 20+0), then the take-away keys by total then the number taken (0−0, 1−0, 1−1, ... 20−20).
   * 231 of each, 462 in all; `pmDog.ever` has one character per key, in this order, so the order is for good.
   * The 30 sets offer 242 of them; the rest are there so a later step can offer them with no change to the record.
   */
  function pmLevelFacts() {
    if (!PM_DOG_FACTS.length) {
      for (let a = 0; a <= PM_TOTAL_MAX; a++) for (let b = 0; a + b <= PM_TOTAL_MAX; b++) PM_DOG_FACTS.push(a + PLUS + b);
      for (let t = 0; t <= PM_TOTAL_MAX; t++) for (let k = 0; k <= t; k++) PM_DOG_FACTS.push(t + MINUS + k);
      Object.freeze(PM_DOG_FACTS);
    }
    return PM_DOG_FACTS;
  }

  /**
   * The younger level section made safe to read, join, or store, as normalizeLevel does for the older one: `ever`
   * kept only when it is exactly 462 characters of 0 and 1, `walked` the ids the places know, once each, in place
   * order, `top` 1 to 4, `said` 1 to `top`. A damaged value goes to its floor (no marks, no walks, Puppy): the
   * facts known today are counted again from `stats` (pmEverLearned), so the floor costs only what cannot be.
   */
  function normalizePmDog(raw, places = DOG_PLACES) {
    const r = isPlainObject(raw) ? raw : {};
    const listed = Array.isArray(r.walked) ? r.walked : [];
    const count = pmLevelFacts().length;
    const top = levelNumber(r.top, DOG_LEVELS.length);
    return {
      ever: typeof r.ever === "string" && r.ever.length === count && /^[01]*$/.test(r.ever) ? r.ever : "0".repeat(count),
      walked: placeWalks(places).filter((id) => listed.includes(id)),
      top,
      said: levelNumber(r.said, top)
    };
  }

  /**
   * The plus and minus facts ever learned, as 462 characters in pmLevelFacts order: the stored marks joined with
   * the facts pmKnown calls known today (three right in a row). A mark stays whatever happens to the fact later.
   * A fact met only in Cards has no run of right answers, so it is not known and does not count until answered.
   */
  function pmEverLearned(progress) {
    const stored = normalizePmDog(progress && progress.pmDog).ever;
    const stats = progress && isPlainObject(progress.stats) ? progress.stats : {};
    return pmLevelFacts().map((key, i) => (stored[i] === "1" || pmKnown(stats[key]) ? "1" : "0")).join("");
  }

  /** The walks finished on the younger side, in place order. Only this side's own list: no older walk counts here. */
  function pmWalkedIn(progress, places = DOG_PLACES) {
    return normalizePmDog(progress && progress.pmDog, places).walked;
  }

  /** The dog's level on the younger side, in dogLevel's shape: { level, id, name, facts, next }. */
  function pmDogLevel(progress, places = DOG_PLACES) {
    return levelClimb(everCount(pmEverLearned(progress)), pmWalkedIn(progress, places), normalizePmDog(progress && progress.pmDog, places).top, places);
  }

  /**
   * The record with its younger level section brought up to date: known facts marked in `ever`, `top` raised to
   * the level now reached. It only adds. The same object comes back when nothing changes, and no section is made
   * for a record with no known plus or minus fact and no younger walk. Does not mutate.
   */
  function withPmLevel(progress) {
    if (!isPlainObject(progress)) return progress;
    const has = isPlainObject(progress.pmDog);
    const stored = normalizePmDog(progress.pmDog);
    const ever = pmEverLearned(progress);
    if (!has && !ever.includes("1") && !stored.walked.length) return progress;
    const pmDog = { ever, walked: stored.walked, top: pmDogLevel(progress).level, said: stored.said };
    if (has && canonical(pmDog) === canonical(progress.pmDog)) return progress;
    return Object.assign({}, progress, { pmDog });
  }

  /**
   * A walk finished on the younger side, listed in this side's own list, and `top` raised if it completed a level.
   * An id no place knows, or one already listed, changes nothing but the credit. Does not mutate.
   */
  function pmMarkWalked(progress, id) {
    const credited = withPmLevel(isPlainObject(progress) ? progress : {});
    const pmDog = normalizePmDog(credited.pmDog);
    if (!placeWalks(DOG_PLACES).includes(id) || pmDog.walked.includes(id)) return credited;
    // normalizePmDog puts the list in place order; withPmLevel then raises `top` when this walk was the last one needed.
    return withPmLevel(Object.assign({}, credited, { pmDog: normalizePmDog(Object.assign({}, pmDog, { walked: pmDog.walked.concat(id) })) }));
  }

  /**
   * The younger level-up card owed, as a list of none or one, in the shape levelUps gives, with `side: "pm"` in
   * place of an operation: { side, level, id, name, facts, next, place }. Two steps at once give one, naming the
   * higher. Empty when nothing is owed.
   */
  function pmLevelUps(progress) {
    const said = normalizePmDog(progress && progress.pmDog).said;
    const now = pmDogLevel(progress);
    if (now.level <= said) return [];
    const place = DOG_PLACES.find((p) => p.opensAt === now.level);
    return [{ side: PM_SIDE, level: now.level, id: now.id, name: now.name, facts: DOG_LEVELS[now.level - 1].facts, next: now.next ? now.next.name : null, place: place ? place.name : null }];
  }

  /** The record once the younger card has been shown: `said` raised to `top`. The same object when none was owed. Does not mutate. */
  function markPmLevelsSaid(progress) {
    if (!pmLevelUps(progress).length) return progress;
    const credited = withPmLevel(isPlainObject(progress) ? progress : {});
    const pmDog = normalizePmDog(credited.pmDog);
    return Object.assign({}, credited, { pmDog: Object.assign({}, pmDog, { said: pmDog.top }) });
  }

  /** True when a place is open on the younger side: its level here is at least the one that opens it. */
  function pmPlaceOpen(progress, placeId) {
    const place = dogPlace(placeId);
    return Boolean(place) && pmDogLevel(progress).level >= place.opensAt;
  }

  /**
   * The walk the younger map's go button walks: the first street, in place order, of a place open on this side
   * and not yet walked here; with every open street walked, the first street of the latest open place.
   */
  function pmNextWalk(progress) {
    const walked = pmWalkedIn(progress);
    let latest = DOG_PLACES[0];
    for (const place of DOG_PLACES) {
      if (!pmPlaceOpen(progress, place.id)) continue;
      latest = place;
      const fresh = place.streets.find((s) => !walked.includes(s.id));
      if (fresh) return fresh;
    }
    return latest.streets[0];
  }

  /**
   * A younger walk finished, in the record: one walk more for the family's dog (so the park grows a piece, as
   * every walk does), the friend met and the bones found, and the street listed as walked on this side
   * (pmMarkWalked). It never touches `dog.streets`, which the older map's marks, stars, "Up next", and the
   * challenges' openings read, and which walkedIn would credit to times tables and division. The dog's friends
   * are the family's, so a friend met here also swims in Splash Pond and can be the trail's errand on the older
   * side (the plan's "one dog"). Does not mutate.
   */
  function pmMarkWalk(progress, streetId, friend, bones) {
    const base = isPlainObject(progress) ? progress : {};
    const dog = normalizeDog(base.dog);
    const friends = friend && DOG_FRIENDS.some((f) => f.id === friend) && !dog.friends.includes(friend) ? dog.friends.concat(friend) : dog.friends;
    const found = Math.max(0, Math.floor(Number(bones) || 0));
    return pmMarkWalked(Object.assign({}, base, { dog: Object.assign({}, dog, { walks: dog.walks + 1, friends, bones: dog.bones + found }) }), streetId);
  }

  /**
   * A younger walk's run: the street laid out short (PM_WALK_RECIPES) and dogRun over the facts Balloons and
   * Cards draw from at `level` (pmPool: every fact of the ideas met there). No `fresh`: on this side the facts not
   * learned yet are nearly those Play still shows dots for, and a walk has none, so every place draws as the
   * neighborhood does, pickNext already favoring new and learning facts. `stats` is a function returning the latest
   * stats, as dogRun's. Returns { built, pool, run }; null for a street with no short recipe.
   */
  function pmWalkRun(street, level, progress, rng, stats) {
    const recipe = pmWalkRecipe(street && street.id);
    if (!recipe) return null;
    const built = buildStreet(street, rng, false, { recipe });
    const pool = pmPool(level, progress);
    return { built, pool, run: dogRun(built, pool, stats, rng) };
  }

  /**
   * The younger walk's bar in the app's own look (task 9.1 of plans/329-pm-look-and-games.md, question 14 C, as the owner
   * picked it on 2026-12-09). Each stop and the finale take an equal part of the bar, so its length says how many stops are
   * left: children of this age read "how far" by length, and by answers the six stops of one answer sat in the bar's first
   * half, so a child halfway along looked a third of the way (the learning and design reviews of task 9.0).
   *   parts   each stop's right answers, in order, then the finale's (built.stops and built.finale)
   *   done    the right answers given so far
   * Returns { share, at, ends }: how full the bar is, 0 to 1 (the stops passed, and the part of the one Leo is at); the
   * part he is at, 0 based (parts.length once the walk is done); and where each stop's notch is, as a share of the bar.
   * The finale's part ends at the bar's goal, so it has no notch.
   */
  function pmWalkBar(parts, done) {
    let left = Math.max(0, done), passed = 0, part = 0;
    for (const n of parts) {
      if (left >= n) { passed += 1; left -= n; continue; }
      part = left / n;
      break;
    }
    const count = parts.length;
    return { share: count ? (passed + part) / count : 0, at: passed, ends: parts.slice(0, -1).map((_, i) => (i + 1) / count) };
  }

  // The younger walk's sentences (Issue #136, "Reading"). A child on this side need read no word to play, so these
  // are for a screen reader (and the Grown-ups lines for a grown-up): nothing here is drawn. Each reader's sentence
  // is short, says no sign and no operation, and uses words a 6 year old knows by ear; tests/pm-walk-words.test.js
  // holds them to 8 words, counting a name (the dog's, a friend's, a street's, a place's, a level's) as one.

  /** A level's name in a sentence: "a Pup", "a Top Dog". */
  function pmLevelSaid(n) {
    return "a " + dogLevelName(n);
  }

  /** The Walk tile's accessible name, its word first: "Walk with Leo. Leo is a Pup." */
  function pmWalkTileName(name, level) {
    return "Walk with " + name + ". " + name + " is " + pmLevelSaid(level) + ".";
  }

  /**
   * The map's level row for a screen reader, from pmDogLevel's answer: "Leo is a Pup.", "Next is Good Dog.",
   * then "Walk 4 more streets." (or "Streets: all walked.") and "Know 37 more facts." (or "Facts: all known.").
   * The counts are how many more, never above what is needed. At Top Dog the first sentence alone.
   */
  function pmMapRows(name, status) {
    const rows = [name + " is " + pmLevelSaid(status.level) + "."];
    const next = status.next;
    if (!next) return rows;
    const walks = Math.max(0, next.walksNeeded - next.walksDone), facts = Math.max(0, next.factsNeeded - next.factsDone);
    return rows.concat(
      "Next is " + next.name + ".",
      walks ? "Walk " + walks + " more street" + (walks === 1 ? "" : "s") + "." : "Streets: all walked.",
      facts ? "Know " + facts + " more fact" + (facts === 1 ? "" : "s") + "." : "Facts: all known."
    );
  }

  const PM_NUMBER_WORDS = Object.freeze({ 10: "Ten", 20: "Twenty" });

  /**
   * The map's hint, when every fact the level picked offers is learned and the next level's fact goal is still
   * not met, so more of this level cannot reach it: "Ten has more facts. Go to 10." Else "". As counted from the
   * sets, it can only show at level 5 (20 facts, against goals of 60 and 100); the rule is written for any level.
   */
  function pmMoreFactsLine(progress, level) {
    const up = PM_LEVELS[PM_LEVELS.indexOf(level) + 1];
    const next = pmDogLevel(progress).next;
    if (!up || !next || next.factsDone >= next.factsNeeded) return "";
    const ever = pmEverLearned(progress), keys = pmLevelFacts();
    const offered = new Set(pmLevelSets(level).reduce((all, s) => all.concat(s.facts), []));
    for (const key of offered) if (ever[keys.indexOf(key)] !== "1") return "";
    return PM_NUMBER_WORDS[up] + " has more facts. Go to " + up + ".";
  }

  /**
   * A street's name on the younger map: "Oak Street, walked." / "Oak Street, not walked yet."; a ride says
   * "flown". With `next`, the street the go button would walk, it ends ", up next." (Issue #195, decision 23 a):
   * on the paw trail map the dog on its yellow plate marks that stone for the eye, and this says it aloud. No
   * number is in the name, though an unwalked stone shows one: on a math side a spoken bare number may be heard
   * as an answer.
   *
   * With `number`, the plate's number on the app's own look of the map (task 8.1 of plans/329-pm-look-and-games.md,
   * question 10 B: a house for each street with a number on its plate, and no word), it opens the name: "Street 3,
   * Oak Street, walked." So Voice Control can hear "Tap Street 3" for the plate it sees. The owner picked this on
   * 2026-12-09. The website's stones have no plate and pass no number, so its names are as they were.
   */
  function pmStreetName(street, walked, next, number) {
    const place = placeOf(street.id);
    const done = placeWord(place ? place.id : "neighborhood", "done");
    return (number ? "Street " + number + ", " : "") + street.name + ", " + (walked ? done : "not " + done + " yet") + (next ? ", up next" : "") + ".";
  }

  /** A place card on the younger map: "Shell Beach opens when Leo is a Pup." while closed, "Go to Shell Beach." once open. */
  function pmPlaceCardName(name, placeId, open) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    return open ? "Go to " + place.name + "." : place.name + " opens when " + name + " is " + pmLevelSaid(place.opensAt) + ".";
  }

  /** The go button's name: "Walk Oak Street.", or for a balloon ride "Ride Seaside Ride.". */
  function pmGoName(street) {
    const place = placeOf(street.id);
    return dogWalkVerb(place ? place.id : "neighborhood") + " " + street.name + ".";
  }

  /**
   * The sign after a street, for a screen reader: "You walked Oak Street!" then "4 of 6 streets walked.", or
   * "Every street walked!" once all of this place's are; a later place names its streets ("Every beach street
   * walked!"), and a ride its own words ("You rode Seaside Ride!", "2 of 4 sky rides flown."). `walked` is the
   * count after this walk. No operation is named: this side has one.
   */
  function pmSignLines(street, walked, total) {
    const place = placeOf(street.id) || DOG_PLACES[0];
    const count = Math.min(Math.max(0, Math.floor(Number(walked) || 0)), total);
    const done = placeWord(place.id, "done");
    return [
      "You " + placeWord(place.id, "did") + " " + street.name + "!",
      count >= total ? "Every " + place.street + " " + done + "!" : count + " of " + total + " " + place.street + "s " + done + "."
    ];
  }

  /** The end of a younger walk's heading: "Leo is at the park.", "Leo is at the Beach Blanket." */
  function pmEndHeading(name, placeId) {
    return name + " is at " + (dogPlace(placeId) || DOG_PLACES[0]).endName + ".";
  }

  /** The friend met on this walk, for the end's text: "Pepper came along."; "" when none was met. */
  function pmFriendLine(friendId) {
    const friend = DOG_FRIENDS.find((f) => f.id === friendId);
    return friend ? friend.name + " came along." : "";
  }

  /** The younger card's text under its heading: "Leo is a Pup now.", then "A new place is open: Shell Beach." when it opens one. */
  function pmCardLines(name, up) {
    const lines = [name + " is " + pmLevelSaid(up.level) + " now."];
    if (up.place) lines.push("A new place is open: " + up.place + ".");
    return lines;
  }

  /** What the status line says as the younger card is drawn: "Leo grew! Leo is a Pup now. A new place is open: Shell Beach." */
  function pmCardSaid(name, up) {
    return [dogGrewHeading(name)].concat(pmCardLines(name, up)).join(" ");
  }

  /** An obstacle's name with "the": "a sleeping cat" is "the sleeping cat", "an ice cream cart" "the ice cream cart". */
  function pmThe(label) {
    return String(label).replace(/^(a|an|the) /i, "the ");
  }

  /**
   * One move of a younger walk, for a screen reader: what the dog does for one right answer. `kind` is a
   * DOG_KINDS id or a DOG_FINALES id, `i` the move (0 first) and `n` how many the obstacle asks. A one-answer
   * obstacle: "Leo hops over the puddle." or "Leo tiptoes past the crab."; a two-answer one: "Leo climbs the park
   * bench." then "Leo jumps down."; a finale: "Leo climbs the Back Gate.", "Up you go!", and its last move "Leo
   * made it!". A slide's last move says its glide: "Leo goes down the slide!".
   */
  function pmMoveLine(name, kind, i, n) {
    const finale = DOG_FINALES[kind];
    if (finale) {
      if (i === 0) return name + " climbs " + pmThe(finale.label) + ".";
      if (i < n - 1) return "Up you go!";
      return finale.slide ? name + " goes " + (finale.glide || "down the slide!") : name + " made it!";
    }
    const k = DOG_KINDS[kind];
    if (!k) return name + " goes on.";
    if (n <= 1) return name + (k.tiptoe ? " tiptoes past " : " hops over ") + pmThe(k.label) + ".";
    return i === 0 ? name + " climbs " + pmThe(k.label) + "." : name + " jumps down.";
  }

  /** A friend who joins on the walk, for a screen reader: "Pepper comes too!"; "" for no friend the dog knows. */
  function pmFriendJoinLine(friendId) {
    const friend = DOG_FRIENDS.find((f) => f.id === friendId);
    return friend ? friend.name + " comes too!" : "";
  }

  /** The street's bone, found as the dog passes (it asks no question on this side): "Leo finds a bone!" */
  function pmBoneLine(name) {
    return name + " finds a bone!";
  }

  /** The run to the walk's end, for a screen reader: "Leo runs for the park!", "Leo runs for the Beach Blanket!" */
  function pmArriveLine(name, placeId) {
    const place = dogPlace(placeId) || DOG_PLACES[0];
    return name + " " + placeWord(place.id, "goes") + " " + place.endName + "!";
  }

  /**
   * A picture of the dog in a level's look, named for a screen reader where it is a picture of its own (the
   * level-up card): "Leo in a collar." (Puppy), "Leo in a blue bandana." (Pup), "Leo in a bandana with a star."
   * (Good Dog), "Leo in a crown." (Top Dog). The shapes are #121's (app.css: lv-bandana, lv-star, lv-crown).
   */
  function pmLookName(name, level) {
    const look = ["in a collar", "in a blue bandana", "in a bandana with a star", "in a crown"][levelNumber(level, DOG_LEVELS.length) - 1];
    return name + " " + look + ".";
  }

  /** The walk's question-free moment and its start, for a screen reader: "Leo stops to watch the gulls.", "Leo sets off." */
  function pmMomentLine(name, placeId) {
    return dogMomentLine(name, placeId);
  }
  function pmStartLine(name) {
    return name + " sets off.";
  }

  /**
   * The Grown-ups page's section on the walks, in words for a grown-up: the level line, what the next level needs,
   * the open places, and the notes the plan names (walk answers count toward Play's sets; what Top Dog means; the
   * level 5 hint; one dog per device; where motion is turned down). `switchHere` is true where the page has the Less
   * motion switch itself (the app's look, task 4.3 of plans/329-pm-look-and-games.md), so the last line points to it.
   */
  function pmGrownupsLines(name, progress, level, switchHere = false) {
    const status = pmDogLevel(progress);
    const lines = [name + " is " + pmLevelSaid(status.level) + " in Plus and Minus."];
    if (status.next) {
      const n = status.next;
      lines.push("To become a " + n.name + ": walk every street, " + Math.min(n.walksDone, n.walksNeeded) + " of " + n.walksNeeded + "; know " + n.factsNeeded + " facts, " + n.factsDone + " of " + n.factsNeeded + ".");
    }
    const open = DOG_PLACES.filter((p) => !p.park && pmPlaceOpen(progress, p.id)).map((p) => p.name);
    lines.push(open.length ? "Places open: " + tablesLabel(open) + "." : "Shell Beach opens when " + name + " is a Pup.");
    lines.push("Answers on a walk count toward Play's sets, as Play's own do.");
    lines.push("Top Dog comes with about 100 facts known, about the end of level 10: adding and taking away within 10, a first-grade goal. Level 20 adds more facts but no more for the dog.");
    if (pmMoreFactsLine(progress, level)) lines.push("Level " + level + " has " + pmLevelKeys(level).length + " facts. " + name + " needs facts from level " + PM_LEVELS[PM_LEVELS.indexOf(level) + 1] + " to grow past " + dogLevelName(status.level) + ".");
    lines.push(name + " is one dog for this device. Children who share it share his walks and his level on this side.");
    lines.push(switchHere ? "To stop the dog's movement, turn on Less motion above, or Reduce Motion in the device's settings." : "To stop the dog's movement, turn on Reduce Motion in the device's settings, or Less motion on the dog's own map in the other part of this app.");
    return lines;
  }

  // ---------- Green-space spots ----------
  //
  // The map's hills, ponds, and open grass hold one-off challenges (PLAN.md,
  // green-space challenges). Each is a spot with a short run of its own, kept
  // to the walk's rules: every answer records, a miss shows the answer and
  // costs nothing, no clock. A spot opens once the streets beside it have
  // been walked, so the map fills in outward from the trail. The first finish
  // gives the spot its ribbon and the park a piece, as a walk does; doing it
  // again leaves only what it builds (the doghouse's new look).
  //
  // The first spot is the empty lot, where right answers build the dog a
  // house, one piece each (issue #15). The park is a reward the child is
  // given, a piece per walk in a fixed order; the doghouse is one the child
  // makes, in front of them, in the look they pick.

  /**
   * The doghouse's pieces, in building order, one per right answer. `name`
   * is what is said before it goes on ("Next: the door."), `done` how it is
   * said once it is there ("The door is in."). The top is named by the
   * option picked for it.
   */
  const DOGHOUSE_PIECES = Object.freeze([
    { id: "floor", name: "the floor", done: "down" }, { id: "wall-left", name: "the left wall", done: "up" }, { id: "wall-right", name: "the right wall", done: "up" },
    { id: "door", name: "the door", done: "in" }, { id: "roof-left", name: "the left side of the roof", done: "on" }, { id: "roof-right", name: "the right side of the roof", done: "on" },
    { id: "window", name: "the round window", done: "in" }, { id: "sign", name: "the name plate", done: "up" }, { id: "bowl", name: "the bowl", done: "out" }, { id: "top", name: "the top", done: "up" }
  ]);

  /**
   * The doghouse's twist: three times the child picks how it looks. `before`
   * is the index of the piece the pick comes just before, so the choice
   * shows on the very next piece. Each option is named in words, never by
   * color alone; the first is the default for a damaged record.
   */
  const DOGHOUSE_PICKS = Object.freeze([
    { id: "paint", before: 1, ask: "What color are the walls?", options: [{ id: "yellow", label: "Yellow walls" }, { id: "blue", label: "Blue walls" }] },
    { id: "roof", before: 4, ask: "What color is the roof?", options: [{ id: "red", label: "A red roof" }, { id: "green", label: "A green roof" }] },
    { id: "top", before: 9, ask: "What goes on top?", options: [{ id: "flag", label: "A flag", name: "the flag" }, { id: "vane", label: "A weathervane", name: "the weathervane" }] }
  ]);

  /**
   * The spots on the map, by id (the map's `data-spot`). `name` is how the
   * map names it, `opensAfter` lists the streets beside it, and `picks` (the
   * doghouse's) are what the child chooses there. Splash Pond (issue #57,
   * named by Emmett) is the little pond at the map's top left. Bone Meadow is
   * the grass under the top-left hill. `opensAfter` is the streets that open a
   * spot, usually the ones beside it; the meadow also takes Encino Circle and
   * the Picnic Aura Avenue, so that the spots open one after another through
   * the game.
   */
  const DOG_SPOTS = Object.freeze([
    { id: "doghouse", name: "the empty lot", opensAfter: ["black-diamond-drive", "aura-avenue"], picks: DOGHOUSE_PICKS },
    { id: "pond", name: "Splash Pond", opensAfter: ["oak-street", "main-street"] },
    { id: "meadow", name: "Bone Meadow", opensAfter: ["encino-circle", "oak-street"] },
    { id: "picnic", name: "the Picnic", opensAfter: ["main-street", "aura-avenue"] },
    { id: "hill", name: "Kite Hill", opensAfter: ["aura-avenue", "squishy-square"] }
  ]);

  // Of the doghouse's ten pieces, the last three are its finale, run like a
  // street's: what is owed first, and the very last piece a known fact.
  const DOGHOUSE_FINALE_MOVES = 3;

  function dogSpot(id) { return DOG_SPOTS.find((s) => s.id === id) || null; }

  /** The streets beside the spot not walked yet, in its order: what the map names while the spot is closed. None for an unknown spot. */
  function spotStreetsLeft(progress, id) {
    const spot = dogSpot(id);
    if (!spot) return [];
    const dog = normalizeDog(progress && progress.dog);
    return spot.opensAfter.filter((s) => !(dog.streets[s] && dog.streets[s].walks > 0));
  }

  /** True once every street beside the spot has been walked at least once. An unknown spot never opens. */
  function spotOpen(progress, id) {
    return Boolean(dogSpot(id)) && spotStreetsLeft(progress, id).length === 0;
  }

  /** The look of a spot with picks, made safe: each pick one of its options, else the first. */
  function spotLook(spot, raw) {
    const r = isPlainObject(raw) ? raw : {};
    const look = {};
    for (const p of spot.picks) look[p.id] = p.options.some((o) => o.id === r[p.id]) ? r[p.id] : p.options[0].id;
    return look;
  }

  /**
   * A spot's run: the walk's dogRun over a fixed plan, so its rules are the
   * walk's own and not a copy. `count` one-answer stops (the first two ask
   * known facts; a comeback that is due can be any stop's question, since
   * each is its stop's last) and a finale of `finaleMoves`, which asks what
   * is owed first and ends on a known fact. A miss fills nothing. dogRun
   * reads only how many answers each stop and the finale take, so that is
   * all they carry. `owed` ({ fact, due }, none by default) starts the run with
   * those facts already to come back: a fact there is asked on the stop where
   * its due has reached zero, and never by chance before it.
   */
  function spotRun(count, finaleMoves, pool, stats, rng, owed = []) {
    const stops = Array.from({ length: count }, () => ({ answers: 1 }));
    return dogRun({ stops, finale: { answers: finaleMoves }, owed }, pool, stats, rng);
  }

  /** The doghouse's run: seven pieces as stops and the last three as the finale, ten right answers in all, one per piece. */
  function doghouseRun(pool, stats, rng) {
    return spotRun(DOGHOUSE_PIECES.length - DOGHOUSE_FINALE_MOVES, DOGHOUSE_FINALE_MOVES, pool, stats, rng);
  }

  // Splash Pond (issue #57, Emmett's design): each right answer the next dog
  // jumps off the dock, the child's dog first, then every dog it has met; once
  // everyone is in, the lap across is the finale, a stroke per right answer.
  // More friends, a longer swim: eight to twelve right answers once the
  // streets beside the pond have brought their friends.
  const POND_LAP_STROKES = 3;

  /**
   * Who swims, in the order they jump: the child's dog (id "dog", by its
   * chosen name), the park's two regulars, then each neighborhood friend in
   * the order met (a later place's friend waits where that place's walks
   * end, Issue #123).
   * Every one is drawn at the dog's height, as everywhere in the game.
   */
  function pondSwimmers(progress) {
    const dog = normalizeDog(progress && progress.dog);
    return [{ id: "dog", name: dog.name }].concat(
      PARK_REGULARS.map((r) => ({ id: r.id, name: r.name })),
      placeFriends(dog, "neighborhood").map((id) => ({ id, name: DOG_FRIENDS.find((f) => f.id === id).name })));
  }

  /** The pond's run: one right answer per dog jumping in (`jumps`), then the lap's three strokes. */
  function pondRun(jumps, pool, stats, rng) {
    return spotRun(jumps, POND_LAP_STROKES, pool, stats, rng);
  }

  // Bone Meadow (issue #5): three bones are buried, and each is a fact that got away from the child. They start the run
  // owed, so the walk's own rules bring them back: nothing else asks them by chance, the first comes after the two
  // known facts every run warms up on, a miss sends one back for a few questions, and the finale asks what is left. The
  // last three digs lift a big bone whatever they ask, so a bone let go and the big bone coming out never contradict.
  // Nothing marks a bone as hard: the screen says the dog smells one, and which facts they were is never stored.
  const MEADOW_STOPS = 7;
  const MEADOW_BIG_DIGS = 3;
  const MEADOW_BONES = 3;

  /**
   * The facts in the pool that most need another go, at most three: weak ones (missed, or known but slow), weakest
   * first as Review orders them; then facts still being learned that were never missed (Issue #166: these are no
   * longer weak, and without their own place here they would never be a bone), least recently asked first; then
   * known but not fast, slowest first; then facts not yet asked; then the slowest fast facts, so a strong record
   * still has bones to find. A known fact is passed over while taking it would leave
   * fewer than three known facts free, since the warm-up and the comfort after a miss draw on those. Only if that
   * leaves too few (a pool of little but known facts) are they taken anyway, and a bone may then be asked early, which
   * the screen digs like any other. Pure: `stats` is read, never changed.
   */
  function meadowBones(pool, stats) {
    const level = (f) => factLevel(stats[f.key]);
    const known = (f) => level(f) === "known" || level(f) === "fast";
    const slowestFirst = (a, b) => stats[b.key].lastMs - stats[a.key].lastMs;
    const order = [
      ...pool.filter((f) => isWeak(stats[f.key])).sort((a, b) => weight(stats[b.key]) - weight(stats[a.key]) || stats[a.key].lastAt - stats[b.key].lastAt),
      ...pool.filter((f) => level(f) === "learning" && !isWeak(stats[f.key])).sort((a, b) => stats[a.key].lastAt - stats[b.key].lastAt),
      ...pool.filter((f) => level(f) === "known" && !isWeak(stats[f.key])).sort(slowestFirst),
      ...pool.filter((f) => level(f) === "new"),
      ...pool.filter((f) => level(f) === "fast").sort(slowestFirst)
    ];
    let knownFree = pool.filter(known).length;
    const bones = [];
    for (const f of order) {
      if (bones.length === MEADOW_BONES) break;
      if (known(f)) { if (knownFree <= 3) continue; knownFree--; }
      bones.push(f);
    }
    for (const f of order) if (bones.length < MEADOW_BONES && !bones.includes(f)) bones.push(f);
    return bones;
  }

  /** The meadow's run: seven stops and the big bone's three digs, the bones owed from the start, one every other stop after the warm-up. */
  function meadowRun(pool, stats, rng) {
    const owed = meadowBones(pool, stats()).map((fact, k) => ({ fact, due: 2 + 2 * k }));
    return spotRun(MEADOW_STOPS, MEADOW_BIG_DIGS, pool, stats, rng, owed);
  }

  // The Picnic (issue #5): a lap of the facts the child knows best, the one place to feel fast. Nothing else in the game
  // asks known facts on purpose, and that is what turns known into fast and keeps a known fact known. pickNext's weights
  // lean toward the known facts that are not yet quick. Seven treats and a watermelon in three: ten right answers.
  const PICNIC_TREATS = 10;
  const PICNIC_FINALE_MOVES = 3;
  const PICNIC_MIN_SURE = 6;   // anyKnown needs three, and ten questions from fewer than six would go round the same few

  /**
   * What a picnic asks: every known or fast fact in the pool when there are at least six; otherwise the six best by the
   * record (known first; then learning facts answered right at least once, by longest streak and most right; then facts
   * not yet asked; then facts never yet right), so a thin record still has a lap and the words only ever promise "best
   * facts". Ties go in table order. A pool under six is used whole. Pure, and in a fixed order.
   */
  function picnicFacts(pool, stats) {
    const level = (f) => factLevel(stats[f.key]);
    const sure = pool.filter((f) => level(f) === "known" || level(f) === "fast").sort(compareFacts);
    if (sure.length >= PICNIC_MIN_SURE) return sure;
    const learning = pool.filter((f) => level(f) === "learning");
    const someRight = learning.filter((f) => stats[f.key].right > 0).sort((a, b) => stats[b.key].streak - stats[a.key].streak || stats[b.key].right - stats[a.key].right || compareFacts(a, b));
    const neverRight = learning.filter((f) => stats[f.key].right === 0).sort(compareFacts);
    const fresh = pool.filter((f) => level(f) === "new").sort(compareFacts);
    return sure.concat(someRight, fresh, neverRight).slice(0, PICNIC_MIN_SURE);
  }

  /** The Picnic's run: seven treats as stops and the watermelon's three heaves as the finale, over the child's best facts. The set is fixed at the start, so a fact missed here stays in it and comes back. */
  function picnicRun(pool, stats, rng) {
    return spotRun(PICNIC_TREATS - PICNIC_FINALE_MOVES, PICNIC_FINALE_MOVES, picnicFacts(pool, stats()), stats, rng);
  }

  // Kite Hill (issue #5): the facts the child is still learning, asked again and again on the way up, with known facts as
  // footholds between, so that some become known by the top. Being known is the record's own rule, a streak of three, so
  // no run-wide count is kept that a child could lose. pickNext does the rest: learning facts weigh more than known
  // ones, and a climber that turns known mid-climb drops back, leaving the draws to the others. Nine ledges and three rocks.
  const HILL_LEDGES = 9;
  const HILL_ROCKS = 3;
  const HILL_CLIMBERS = 3;
  const HILL_FOOTHOLDS = 5;   // misses on two different footholds still leave three known facts for the comfort after a miss

  /**
   * Who climbs. `climbers`: up to three learning facts, weakest first as Review orders them; then facts not yet asked,
   * then known facts slower than SLOW_MS, then the slowest known facts, so a strong record still has a climb.
   * `footholds`: five other known facts, fast ones first, picked by `rng` so each climb differs. `pool`: those two
   * together, or the whole pool when it holds under three known facts (a new table climbs as a first walk does) or
   * eight facts or fewer (nothing to narrow). Pure: the record and the pool are read, never changed.
   */
  function hillFacts(pool, stats, rng) {
    const level = (f) => factLevel(stats[f.key]);
    const known = (f) => level(f) === "known" || level(f) === "fast";
    const slowestFirst = (a, b) => stats[b.key].lastMs - stats[a.key].lastMs;
    const order = [
      ...pool.filter((f) => level(f) === "learning").sort((a, b) => weight(stats[b.key]) - weight(stats[a.key]) || stats[a.key].lastAt - stats[b.key].lastAt),
      ...shuffle(pool.filter((f) => level(f) === "new"), rng),
      ...pool.filter(known).sort(slowestFirst)
    ];
    const climbers = order.slice(0, HILL_CLIMBERS);
    const others = pool.filter((f) => known(f) && !climbers.includes(f));
    const footholds = [...shuffle(others.filter((f) => level(f) === "fast"), rng), ...shuffle(others.filter((f) => level(f) === "known"), rng)].slice(0, HILL_FOOTHOLDS);
    const whole = pool.filter(known).length < 3 || pool.length <= HILL_CLIMBERS + HILL_FOOTHOLDS;
    return { climbers, footholds, pool: whole ? pool : climbers.concat(footholds) };
  }

  /** The hill's run: nine ledges as stops and three rocks as the finale, over the climbers and their footholds. On the run for the screen: `climbers`, and `asked`, the facts it draws from. */
  function hillRun(pool, stats, rng) {
    const chosen = hillFacts(pool, stats(), rng);
    const run = spotRun(HILL_LEDGES, HILL_ROCKS, chosen.pool, stats, rng);
    run.climbers = chosen.climbers;
    run.asked = chosen.pool;
    return run;
  }

  /** Which of the climbers went from learning or not yet asked to known or fast between two records, in climber order. */
  function newlySure(climbers, before, after) {
    const sure = (stat) => ["known", "fast"].includes(factLevel(stat));
    return climbers.filter((f) => !sure(before[f.key]) && sure(after[f.key]));
  }

  /**
   * A finished spot: counts the run and keeps when it was, and for a spot
   * with picks the look just built, which replaces the last one. Does not
   * mutate. An unknown spot changes nothing.
   */
  function markSpot(progress, id, look, at = Date.now()) {
    const spot = dogSpot(id);
    if (!spot) return progress;
    const dog = normalizeDog(progress.dog);
    const prev = dog.spots[id];
    const rec = Object.assign({ runs: (prev ? prev.runs : 0) + 1, at }, spot.picks ? { look: spotLook(spot, look) } : {});
    return Object.assign({}, progress, { dog: Object.assign({}, dog, { spots: Object.assign({}, dog.spots, { [id]: rec }) }) });
  }

  // ---------- Sync ----------
  //
  // Signed in, the same progress record lives on each device and on the
  // server, and any copy can change while the others are offline.
  // mergeProgress joins two copies. Every rule picks a winner by a fixed
  // order or takes a max, a min, or a union, which makes the merge
  // commutative, associative, and idempotent: copies can meet in any order,
  // any number of times (a retried save, a lost reply), and still end on one
  // record, with no lock and no "last synced" copy to keep. The price is that
  // counts made on two devices between syncs are not added together: the
  // later record for a fact wins whole, and the dog's bones take the larger
  // count. Walks are the exception, since the streets' own counts add up.

  const SESSION_LIMIT = 50;   // session summaries kept, newest last
  // Per-fact keys are "3×4" and "28÷4" (isFactKey). Learned ticks, bests, and diplomas keep division under "÷"-led
  // keys and the two division diploma ids, inside the same sections, so the record has no new section and no new
  // storage key; an older copy keeps what it does not read. (Issue #21.)
  // Plus and minus facts (plans/younger-plus-and-minus.md, step 3a) are two more key shapes in `stats`, "3+4" and
  // "7−3", and nothing else: no tick, no best, no diploma. No time is kept under them: normalizeStat sets best
  // and lastMs to null there, and normalizeProgress, strictProgress, and mergeProgress all clean through it, so
  // a time sent from elsewhere (an edited record, another copy) is not kept either.
  // The place on the younger side's path (step 3c) is one small section more, `pmPlace`: level to the number of
  // sets passed, { "5": 4, "10": 3 }. It is in the progress record and not the settings because it is the
  // child's work: Clear progress removes it with the facts, sign-in carries it with them, and two devices join
  // it (the larger number wins). It is written only when a level is past 0, so the record of a child who never
  // opens the younger side is what it was, byte for byte. All three of normalizeProgress, strictProgress, and
  // mergeProgress clean it through normalizePmPlace. A core from before step 3c does not know the section: its
  // normalizeProgress keeps it as it is, its merge keeps one copy's whole, and its strictProgress drops it, so
  // a Worker built from an older core loses the place. (A core from step 3a or 3b keeps the plus and minus keys and
  // loses only the place; one from before step 3a loses those keys too.)
  // A session of the younger side (step 4) names it: `side: "pm"`, with its level and its set when the round
  // had them (pmSessionEntry). It is one more shape inside `sessions`, not a section. It holds no average time,
  // no stopwatch time, and no operation: all three cleaners take them out (untimedPmSession), as they take a
  // time out from under a plus or minus key. A session with no `side` is today's side's, exactly as before.
  // strictProgress can be told that the younger side is off (`plusMinus: false`), and then leaves out the plus
  // and minus keys, the place, and these sessions together.
  const PICKED_SECTIONS = ["bests", "diplomas", "learned"];
  // The dog's level (Issue #121) is a section of its own, `level`, with its own join rule (mergeLevel). It has to
  // be known here: an unknown section is joined by picking one copy whole, which could lower a level.
  // The younger side's level (Issue #136) is one more, `pmDog`, with its own join rule (mergePmDog), for the same
  // reason. It is made only for a record with a known plus or minus fact or a younger walk, so other records are
  // byte for byte what they were; strictProgress leaves it out where the younger side is off, with the rest of it.
  // A core from before #136 keeps it as it is (normalizeProgress), joins it by keeping one copy whole (its
  // mergeProgress), and drops it (its strictProgress), so a Worker built from an older core loses it.
  const KNOWN_SECTIONS = ["stats", "sessions", "dog", "level", "pmPlace", "pmDog"].concat(PICKED_SECTIONS);

  function isPlainObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  /** A finite number, else 0, so a damaged field can never make an order inconsistent. */
  function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  /** A non-negative time in ms, or null for none or nonsense. */
  function msOrNull(v) {
    if (v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  /** JSON with object keys sorted, so equal values always give equal text (the last tie-break). */
  function canonical(v) {
    if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
    if (isPlainObject(v)) return "{" + Object.keys(v).sort().map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }

  function cmpText(x, y) {
    return x < y ? -1 : x > y ? 1 : 0;
  }

  /** One fact's record with a number in every field. `key` is the fact's key: under a plus or minus key no time is kept (keyTimed). */
  function normalizeStat(v, key) {
    const count = (x) => Math.max(0, Math.floor(num(x)));
    const timed = keyTimed(key);
    return { seen: count(v.seen), right: count(v.right), streak: count(v.streak), best: timed ? msOrNull(v.best) : null, lastMs: timed ? msOrNull(v.lastMs) : null, lastAt: Math.max(0, num(v.lastAt)) };
  }

  /** True for a session of the younger side: one that names it (`side` is "pm"). A session with no `side` is today's side's. */
  function isPmSession(s) {
    return isPlainObject(s) && s.side === PM_SIDE;
  }

  /**
   * A session as the record may hold it. One of today's side is returned as it is, the same object. A younger
   * session never holds a time or an operation, whatever was sent: its average time is null, and `ms` (a
   * stopwatch's time) and `op` are taken out, as normalizeStat keeps no time under a plus or minus key. So no
   * cleaner (normalizeProgress, strictProgress, mergeProgress) keeps an average time for a younger round, and
   * no younger round reads as division. Returns a copy; does not mutate. The copy is made field by field and
   * a field named "__proto__" (JSON.parse makes one as an own key) is not copied: writing it would not add a
   * field, it would swap the copy's prototype, and an `op` or an `ms` held there would then read as the session's.
   */
  function untimedPmSession(s) {
    if (!isPmSession(s)) return s;
    const out = {};
    for (const k of Object.keys(s)) if (k !== "__proto__" && k !== "ms" && k !== "op") out[k] = s[k];
    out.avgMs = null;
    return out;
  }

  /** Sessions (each with a finite `at`) in time order, ties in a fixed order, so every copy lists them alike. */
  function sortSessions(list) {
    return list.map((s) => [canonical(s), s]).sort(([ka, x], [kb, y]) => x.at - y.at || cmpText(ka, kb)).map(([, s]) => s);
  }

  /**
   * A progress record made safe to merge or store: per-fact records with
   * numbers in every field and keys like "3×4", "28÷4", "3+4", or "7−3" (the last two with no time), sessions that carry a time
   * (the last SESSION_LIMIT), the record sections as objects of objects, a
   * normalized dog, the dog's level section (normalizeLevel) when the
   * record has one (none is made for a record without it, so a record from
   * before the level reads exactly as it always did), and the younger
   * side's place as whole numbers in range (normalizePmPlace). Sections this
   * version does not know are kept as they are, so an older copy never
   * erases what a newer one wrote.
   */
  function normalizeProgress(raw) {
    return cleanProgress(raw, null);
  }

  /**
   * normalizeProgress's work. `keepSession`, when given, is asked about each session before the last
   * SESSION_LIMIT are counted, and one it refuses is left out first. strictProgress passes its own test, so a
   * session the server will not store never takes the place of one it will: fifty refused sessions sent after
   * fifty good ones leave the fifty good ones. normalizeProgress passes none and keeps every session with a time.
   */
  function cleanProgress(raw, keepSession) {
    const r = isPlainObject(raw) ? withoutClockLeftovers(raw).progress : {};
    const out = { stats: {}, sessions: [] };
    if (isPlainObject(r.stats)) {
      for (const key of Object.keys(r.stats)) if (isFactKey(key) && isPlainObject(r.stats[key])) out.stats[key] = normalizeStat(r.stats[key], key);
    }
    if (Array.isArray(r.sessions)) out.sessions = sortSessions(r.sessions.filter((s) => isPlainObject(s) && Number.isFinite(s.at)).map(untimedPmSession).filter((s) => !keepSession || keepSession(s))).slice(-SESSION_LIMIT);
    for (const name of PICKED_SECTIONS) {
      if (!isPlainObject(r[name])) continue;
      out[name] = {};
      for (const key of Object.keys(r[name])) if (isPlainObject(r[name][key])) out[name][key] = r[name][key];
    }
    if (isPlainObject(r.dog)) out.dog = normalizeDog(r.dog);
    if (isPlainObject(r.level)) out.level = normalizeLevel(r.level);
    // The place is read only as the record's own section, never one it inherits.
    const place = Object.prototype.hasOwnProperty.call(r, "pmPlace") ? normalizePmPlace(r.pmPlace) : null;
    if (place) out.pmPlace = place;
    // The younger side's level (Issue #136), also read only as the record's own section.
    if (Object.prototype.hasOwnProperty.call(r, "pmDog") && isPlainObject(r.pmDog)) out.pmDog = normalizePmDog(r.pmDog);
    // A section named "__proto__" (JSON.parse makes one as an own key) is not kept: writing it here would not
    // add a section, it would swap this record's prototype, and whatever it held would then read as sections
    // no cleaner had seen.
    for (const name of Object.keys(r)) if (name !== "__proto__" && !KNOWN_SECTIONS.includes(name) && r[name] !== undefined) out[name] = r[name];
    return out;
  }

  // ---------- The server's strict copy ----------
  //
  // What the sync Worker may store (plans/79-district-pilot.md, audit F-13):
  // normalizeProgress makes a record safe to merge, but keeps whatever the
  // picked sections and a session carry. The server must hold only the
  // fields the privacy page lists, in their expected types and bounds, so
  // nothing a browser is made to send (a name in a session, a note in a
  // best) can land in the database. strictProgress is that filter: every
  // field below is one the page writes; anything else is dropped, and a
  // session or entry that is not recognizable goes entirely.

  const SESSION_MODES = ["practice", "speed", "review", "learn", "memory", "duo", "tug", "dog", "balloon", "diploma", "trail", "squares", "words", "tags"];
  const COUNT_MAX = 10000000;      // more answers than a child could give; a counter past it is clamped
  const TABLE_MAX = 999;           // a table or a range end is a small whole number
  const SESSION_TABLES_MAX = 100;  // how many tables one session may name
  // What may lead a per-operation key: one of the rows' prefixes (opKey), or nothing. "(?:÷)?" today.
  const OP_PREFIX = "(?:" + OPS.map((op) => OP_TABLE[op].prefix).filter(Boolean).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")?";
  const BEST_KEY = new RegExp("^" + OP_PREFIX + "[\\d,]{0,80}\\|\\d{1,3}-\\d{1,3}\\|(?:flip)?\\|[a-z0-9]{0,12}\\|[a-z0-9]{0,12}\\|(?:cap|stopwatch)?$");   // bestKey or balloonBestKey: six fields
  const LEARNED_KEY = new RegExp("^" + OP_PREFIX + "\\d{1,3}$");

  /** A whole number from 0 to `max`, or null when `v` is not a finite number. */
  function strictCount(v, max = COUNT_MAX) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.floor(n))) : null;
  }
  /** A non-negative time, clamped, or null when `v` is not one (a missing avgMs is null on purpose). */
  function strictMs(v) {
    const n = msOrNull(v);
    return n === null ? null : Math.min(n, 1e13);
  }
  /**
   * A session as the server may keep it, or null when it is not one the page writes. `pm` false refuses a
   * younger session (strictProgress's `plusMinus`).
   *
   * Everything names itself, so nothing is read as times tables by what it lacks. Only a session with no `op`
   * and no `side` at all is a times tables session of today's side. One that names an operation the core does
   * not know, or a side it does not know, goes entirely: until step 4 such a session was kept with its `op`
   * taken out, which made it a times tables session with someone else's counts. `op: "mul"` is known, and is
   * kept without it, as before.
   *
   * A younger session is { mode, tables: [], asked, correct, avgMs: null, at, side: "pm" } with its level
   * (`pmLevel`: 5, 10, or 20) and its set (`set`: 1 to 30) when it names them, and nothing else: no operation,
   * no tables, and no time of any kind (no average, no stopwatch's `ms`), whatever was sent. A set says its own
   * level, as in pmSessionEntry and in a link: with a set the level kept is the set's, whatever was sent.
   */
  function strictSession(s, pm = true) {
    if (!isPlainObject(s) || !SESSION_MODES.includes(s.mode) || strictMs(s.at) === null) return null;
    if (s.side !== undefined) {
      if (s.side !== PM_SIDE || !pm) return null;
      const set = pmSet(s.set) ? s.set : null;
      const pmLevel = set !== null ? pmSet(set).level : PM_LEVELS.includes(s.pmLevel) ? s.pmLevel : null;
      // A younger walk keeps its street (Issue #136); no other younger round has one, so it is dropped there.
      const street = s.mode === "dog" && allStreets().some((st) => st.id === s.street) ? s.street : null;
      return Object.assign({ mode: s.mode, tables: [], asked: strictCount(s.asked) || 0, correct: strictCount(s.correct) || 0, avgMs: null, at: strictMs(s.at), side: PM_SIDE },
        pmLevel !== null ? { pmLevel } : {}, set !== null ? { set } : {}, street !== null ? { street } : {});
    }
    if (s.op !== undefined && !OPS.includes(s.op)) return null;
    const out = { mode: s.mode, tables: [], asked: strictCount(s.asked) || 0, correct: strictCount(s.correct) || 0, avgMs: strictMs(s.avgMs), at: strictMs(s.at) };
    if (Array.isArray(s.tables)) out.tables = s.tables.slice(0, SESSION_TABLES_MAX).map((t) => strictCount(t, TABLE_MAX)).filter((t) => t !== null);
    // Only an operation that names itself is kept (the row's `named`); a times session carries none.
    if (OPS.includes(s.op) && OP_TABLE[s.op].named) out.op = s.op;
    if (allStreets().some((st) => st.id === s.street)) out.street = s.street;
    if (DOG_SPOTS.some((sp) => sp.id === s.spot)) out.spot = s.spot;
    if (BALLOON_PACES.some((p) => p.id === s.pace)) out.pace = s.pace;
    if (s.mode === "balloon" && strictMs(s.ms) !== null) out.ms = strictMs(s.ms);
    if (s.mode === "trail" && strictMs(s.ms) !== null) out.ms = strictMs(s.ms);
    if (s.mode === "trail" && TRAIL_SIZES.some((z) => z.id === s.size)) out.size = s.size;
    // A Secret Squares session names its level (Issue #107). One the server does not know is dropped, and the
    // session kept: its counts are still the child's.
    if (s.mode === "squares" && SQUARES_LEVELS.some((l) => l.id === s.level)) out.level = s.level;
    // A Tag Shuffle session (Issue #320) names its level and counts the tags found, and never has an average time.
    // Hard mode has no answer tap, so its `correct` is 0 whatever was sent: it counts toward no table.
    if (s.mode === "tags") {
      out.avgMs = null;
      if (TAG_LEVELS.includes(s.level)) out.level = s.level;
      if (out.level === "hard") out.correct = 0;
      const found = strictCount(s.found);
      if (found !== null) out.found = Math.min(found, out.asked);
    }
    return out;
  }
  /** A learned mark { at, from, to }, or null. */
  function strictLearned(v) {
    if (!isPlainObject(v) || strictMs(v.at) === null) return null;
    return { at: strictMs(v.at), from: strictCount(v.from, TABLE_MAX) || 0, to: strictCount(v.to, TABLE_MAX) || 0 };
  }
  /**
   * A best: a speed run { correct, asked, avgMs, at }; under a balloon key a
   * time { ms, correct, asked, at }; under a trail key the same with the
   * wrong numbers that break a tie, { ms, wrong, correct, asked, at }; or null.
   */
  function strictBest(key, v) {
    if (!isPlainObject(v) || strictMs(v.at) === null) return null;
    if (isBalloonTimeKey(key) || isTrailTimeKey(key)) {
      if (strictMs(v.ms) === null) return null;
      const out = { ms: strictMs(v.ms), correct: strictCount(v.correct) || 0, asked: strictCount(v.asked) || 0, at: strictMs(v.at) };
      return isTrailTimeKey(key) ? Object.assign({ ms: out.ms, wrong: strictCount(v.wrong) || 0 }, out) : out;
    }
    return { correct: strictCount(v.correct) || 0, asked: strictCount(v.asked) || 0, avgMs: strictMs(v.avgMs), at: strictMs(v.at) };
  }
  /** A diploma record { at, from, to, flip, ms }, or null. */
  function strictDiploma(v) {
    if (!isPlainObject(v) || strictMs(v.at) === null) return null;
    return { at: strictMs(v.at), from: strictCount(v.from, TABLE_MAX) || 0, to: strictCount(v.to, TABLE_MAX) || 0, flip: v.flip === true, ms: strictMs(v.ms) };
  }
  /** A map's entries through `keep(key, value)`, dropping keys `okKey` refuses and values that come back null. */
  function strictMap(raw, okKey, keep) {
    const out = {};
    if (!isPlainObject(raw)) return out;
    for (const key of Object.keys(raw)) {
      if (!okKey(key)) continue;
      const v = keep(key, raw[key]);
      if (v !== null) out[key] = v;
    }
    return out;
  }

  /**
   * The record as the server may store it: only the known sections, and in
   * each only the fields the page writes, typed and bounded. Built on
   * normalizeProgress (fact keys, counts, no time under a plus or minus key, the dog from its lists), then
   * tightened: sessions in the modes the page has, with only their known
   * fields; learned marks, bests, and diplomas by key shape and field; the
   * dog's counts clamped; the dog's level section through normalizeLevel,
   * which keeps its four fields for each operation and nothing else; the
   * younger side's place as normalizeProgress leaves it. Idempotent, and a
   * merge of two strict records is strict, so the server can apply it after
   * every merge.
   *
   * The off setting (plans/younger-plus-and-minus.md, step 4, decision 13): `options.plusMinus` exactly false
   * is a server where the younger side is off. Everything that side keeps is then left out: every plus and
   * minus key in `stats`, the place on the path (`pmPlace`), and every younger session. The rest of the record
   * is kept as it would be, so a save is never turned away for holding them: they are dropped as a section or a
   * key the server does not know is dropped, and the page keeps its own copy. That is how the pilot's server
   * holds nothing its privacy page does not list. With no options, or any other value, the side is kept: the
   * page's own copy and the tests call it so. The Worker reads the setting from its variables and fails closed
   * (worker/src/app.js, PLUS_MINUS). With the setting off the filter is still idempotent, and a merge of two
   * such records is still one.
   *
   * A place is believed as it is sent, with or without facts to bear it: three small whole numbers in range
   * say nothing about anyone, a true merge of two devices can hold a place ahead of its facts for a while, and
   * a rule that cut the place down to the facts would let the server move a child back, which nothing else may.
   *
   * A session this filter refuses (a younger one where the side is off, an unknown mode, operation, or side)
   * is left out before the last SESSION_LIMIT are counted, so it never crowds out one the server keeps. A
   * server that merges two copies must filter each before the merge for the same reason, since the merge
   * counts its own last SESSION_LIMIT (worker/src/app.js does).
   */
  function strictProgress(raw, options) {
    const pm = !(isPlainObject(options) && options.plusMinus === false);
    const r = cleanProgress(raw, (s) => strictSession(s, pm) !== null);
    const stats = {};
    for (const key of Object.keys(r.stats)) {
      if (!pm && isPlusMinus(keyOp(key))) continue;
      const s = r.stats[key];
      stats[key] = { seen: strictCount(s.seen), right: strictCount(s.right), streak: strictCount(s.streak), best: strictMs(s.best), lastMs: strictMs(s.lastMs), lastAt: strictMs(s.lastAt) || 0 };
    }
    const out = {
      stats,
      sessions: sortSessions(r.sessions.map((s) => strictSession(s, pm)).filter(Boolean)).slice(-SESSION_LIMIT),
      learned: strictMap(r.learned, (k) => LEARNED_KEY.test(k), (k, v) => strictLearned(v)),
      bests: strictMap(r.bests, (k) => BEST_KEY.test(k), strictBest),
      diplomas: strictMap(r.diplomas, (k) => DIPLOMAS.concat(DIVISION_DIPLOMAS).some((d) => d.id === k), (k, v) => strictDiploma(v))
    };
    if (r.dog) {
      const d = r.dog;
      out.dog = Object.assign({}, d, { walks: strictCount(d.walks), bones: strictCount(d.bones), namedAt: strictMs(d.namedAt) || 0, streets: {}, spots: {} });
      for (const id of Object.keys(d.streets)) out.dog.streets[id] = Object.assign({}, d.streets[id], { walks: strictCount(d.streets[id].walks), at: strictMs(d.streets[id].at) || 0 });
      for (const id of Object.keys(d.spots)) out.dog.spots[id] = Object.assign({}, d.spots[id], { runs: strictCount(d.spots[id].runs), at: strictMs(d.spots[id].at) || 0 });
    }
    if (r.level) out.level = normalizeLevel(r.level);
    // The younger side's place, cleaned again here so this filter keeps its own promise: three whole numbers in
    // range at most, whatever normalizeProgress was handed.
    const place = pm && Object.prototype.hasOwnProperty.call(r, "pmPlace") ? normalizePmPlace(r.pmPlace) : null;
    if (place) out.pmPlace = place;
    // The younger side's level (Issue #136), cleaned again here, and left out where the side is off.
    if (pm && r.pmDog) out.pmDog = normalizePmDog(r.pmDog);
    return out;
  }

  /** The keys of both maps, each value from the side that has it, or `both(a, b, key)` when both do. */
  function mergeMaps(a, b, both) {
    const out = {};
    for (const key of new Set(Object.keys(a).concat(Object.keys(b)))) {
      out[key] = !(key in b) ? a[key] : !(key in a) ? b[key] : both(a[key], b[key], key);
    }
    return out;
  }

  /** `a` or `b`: the one `keep` prefers (keep > 0 means a), and on a tie the one whose text sorts last. */
  function pick(a, b, keep) {
    return (keep(a, b) || cmpText(canonical(a), canonical(b))) >= 0 ? a : b;
  }

  /** One fact: the record asked last wins whole, except the best time, which is the fastest either has. */
  function mergeStat(a, b) {
    const later = pick(a, b, (x, y) => x.lastAt - y.lastAt || x.seen - y.seen || x.right - y.right || x.streak - y.streak || (x.lastMs === null ? -1 : x.lastMs) - (y.lastMs === null ? -1 : y.lastMs));
    const bests = [a.best, b.best].filter((t) => t !== null);
    return Object.assign({}, later, { best: bests.length ? Math.min(...bests) : null });
  }

  // How each record section picks between two entries for the same key:
  // the better speed run (an equal one keeps the earlier date, as on one
  // device), the diploma pass that asked more, then the faster, then the
  // earlier (diplomaOrder, as markDiploma keeps, which needs the diploma's
  // id: the key), the latest learned mark (as markLearned overwrites).
  const KEEP = {
    // A Balloon pop best time (Issue #77) compares by its own rule, beatsTime; every other best is a speed run.
    bests: (a, b, key) => (isBalloonTimeKey(key) ? (beatsTime(a, b) ? 1 : beatsTime(b, a) ? -1 : 0)
      : isTrailTimeKey(key) ? (beatsTrailTime(a, b) ? 1 : beatsTrailTime(b, a) ? -1 : 0)
      : (beats(a, b) ? 1 : beats(b, a) ? -1 : 0)) || num(b.at) - num(a.at),
    diplomas: diplomaOrder,
    learned: (a, b) => num(a.at) - num(b.at)
  };

  /**
   * One spot on two devices: the most runs, the latest time, and the look
   * from the later finish. The look is chosen by its own time and then its
   * text, never by the run count, so which look wins does not depend on the
   * order copies meet in.
   */
  function mergeSpot(s, t) {
    const later = pick(s, t, (p, q) => p.at - q.at || cmpText(canonical(p.look || null), canonical(q.look || null)));
    return Object.assign({ runs: Math.max(s.runs, t.runs), at: Math.max(s.at, t.at) }, later.look ? { look: later.look } : {});
  }

  /**
   * The dog: the latest name and coat; per street the most walks, the best
   * stars, the latest date; every friend met, in the order of DOG_FRIENDS;
   * the larger bone count; every spot finished on either (mergeSpot); and
   * walks never fewer than the streets add up to, so walks on different
   * streets from two devices both count.
   */
  function mergeDog(x, y) {
    const a = normalizeDog(x), b = normalizeDog(y);
    const named = pick(a, b, (p, q) => p.namedAt - q.namedAt || cmpText(canonical([p.name, p.coat]), canonical([q.name, q.coat])));
    const streets = mergeMaps(a.streets, b.streets, (s, t) => ({ walks: Math.max(s.walks, t.walks), stars: Math.max(s.stars, t.stars), at: Math.max(s.at, t.at) }));
    const streetWalks = Object.keys(streets).reduce((n, id) => n + streets[id].walks, 0);
    return {
      name: named.name,
      coat: named.coat,
      walks: Math.max(a.walks, b.walks, streetWalks),
      streets,
      friends: DOG_FRIENDS.map((f) => f.id).filter((id) => a.friends.includes(id) || b.friends.includes(id)),
      bones: Math.max(a.bones, b.bones),
      spots: mergeMaps(a.spots, b.spots, mergeSpot),
      namedAt: named.namedAt
    };
  }

  /**
   * The dog's level section for the join of two normalized records, made
   * when either has one. Each side is first given its own credit, worked
   * out from that side's own record: its facts known today into `ever`
   * (everLearned) and its walks in neither list into both (walkedIn). Then
   * `ever` joins by "either", `walked` by union in place order, and `top`
   * and `said` by the larger. Crediting before the join matters: an old
   * record with six streets joined with a new copy that lists Oak Street in
   * times tables only would otherwise lose Oak Street's credit for
   * division, since the joined record no longer shows it in neither list.
   * Every rule only adds, so a join never lowers a level, a count, or what
   * a child was shown.
   *
   * One stated limit: two copies that both lack the section join without
   * one, as they always have, so a fact known on one and missed later on
   * the other is not banked by that join. Grouped another way with a third
   * copy that has the section, the same three copies bank it. The two
   * results differ only in that mark, and joining them heals it.
   */
  function mergeLevel(a, b) {
    const la = normalizeLevel(a.level), lb = normalizeLevel(b.level);
    const out = {};
    for (const op of OPS) {
      const ea = everLearned(a, op), eb = everLearned(b, op);
      const wa = walkedIn(a, op), wb = walkedIn(b, op);
      out[op] = {
        ever: levelFacts(op).map((key, i) => (ea[i] === "1" || eb[i] === "1" ? "1" : "0")).join(""),
        walked: placeWalks(DOG_PLACES).filter((id) => wa.includes(id) || wb.includes(id)),
        top: Math.max(la[op].top, lb[op].top),
        said: Math.max(la[op].said, lb[op].said)
      };
    }
    return out;
  }

  /**
   * The younger side's level section of two copies as one (Issue #136), by mergeLevel's rules: each side is
   * credited first with its own facts known today (pmEverLearned), then `ever` joins by either, `walked` by union,
   * and `top` and `said` by the larger. Every rule only adds, so the join is the same in any order and never lowers
   * a level, a count, or what a child was shown. Called only when either copy has the section.
   */
  function mergePmDog(a, b) {
    const da = normalizePmDog(a.pmDog), db = normalizePmDog(b.pmDog);
    const ea = pmEverLearned(a), eb = pmEverLearned(b);
    return {
      ever: pmLevelFacts().map((key, i) => (ea[i] === "1" || eb[i] === "1" ? "1" : "0")).join(""),
      walked: placeWalks(DOG_PLACES).filter((id) => da.walked.includes(id) || db.walked.includes(id)),
      top: Math.max(da.top, db.top),
      said: Math.max(da.said, db.said)
    };
  }

  /**
   * Join two copies of the progress record (either may be null or damaged)
   * into one, by the rules above. Sessions are joined once each and the
   * newest SESSION_LIMIT kept. The younger side's place is the larger number
   * for each level. Sections only one side has are kept; a section neither
   * has is not invented. Does not mutate.
   */
  function mergeProgress(x, y) {
    const a = normalizeProgress(x), b = normalizeProgress(y);
    const sessions = new Map();
    for (const s of a.sessions.concat(b.sessions)) sessions.set(canonical(s), s);
    const out = {
      stats: mergeMaps(a.stats, b.stats, mergeStat),
      sessions: sortSessions([...sessions.values()]).slice(-SESSION_LIMIT)
    };
    for (const name of PICKED_SECTIONS) {
      if (a[name] || b[name]) out[name] = mergeMaps(a[name] || {}, b[name] || {}, (p, q, key) => pick(p, q, (x, y) => KEEP[name](x, y, key)));
    }
    if (a.dog || b.dog) out.dog = mergeDog(a.dog || b.dog, b.dog || a.dog);
    if (a.level || b.level) out.level = mergeLevel(a, b);
    const own = (p) => (Object.prototype.hasOwnProperty.call(p, "pmPlace") ? p.pmPlace : null);
    const place = mergePmPlace(own(a), own(b));
    if (place) out.pmPlace = place;
    if (a.pmDog || b.pmDog) out.pmDog = mergePmDog(a, b);
    const unknown = (p) => Object.fromEntries(Object.entries(p).filter(([name]) => !KNOWN_SECTIONS.includes(name)));
    return Object.assign(out, mergeMaps(unknown(a), unknown(b), (p, q) => pick(p, q, () => 0)));
  }

  // ---------- Sign-in ----------
  //
  // The page's half of Google's authorization code flow with PKCE (the
  // Worker in worker/ holds the other half). The page sends the child to
  // Google with a one-time `state` and the hash of a secret `verifier`, both
  // kept in this tab; Google sends them back with a code; the Worker trades
  // the code and the verifier for a sign-in. Only `openid` is asked for, so
  // Google shares an account number and nothing else. These use the Web
  // Crypto API, which browsers and Node both have.

  const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";

  function base64url(bytes) {
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  /** A fresh random key, 32 bytes as 43 URL-safe characters: long enough for a PKCE verifier. */
  function randomKey() {
    return base64url(globalThis.crypto.getRandomValues(new Uint8Array(32)));
  }

  /** The PKCE challenge Google is sent: the verifier's SHA-256, base64url (RFC 7636, S256). */
  async function pkceChallenge(verifier) {
    const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return base64url(new Uint8Array(digest));
  }

  /** Where Google sends the child back: this page, as registered with the OAuth client (no index.html). */
  function redirectUriFor(origin, pathname) {
    return origin + pathname.replace(/index\.html$/, "");
  }

  /**
   * Google's sign-in address. `prompt=select_account` shows the account list
   * every time, for shared devices. `hd`, when given, is a Google Workspace
   * domain passed as a hint so the chooser shows school accounts first; it is
   * only a hint (Google's own documentation says so), and the Worker decides
   * which domains may sign in.
   */
  function googleAuthUrl({ clientId, redirectUri, state, challenge, hd }) {
    const q = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "openid", state, code_challenge: challenge, code_challenge_method: "S256", prompt: "select_account" });
    if (hd) q.set("hd", hd);
    return GOOGLE_AUTH_URL + "?" + q;
  }

  /**
   * Google's answer in the page's query string, checked against what this
   * tab saved before leaving ({ state, verifier, back }). Null on an
   * ordinary visit; { error } when the child cancelled, Google refused, or
   * the state does not match (a link this tab did not start); otherwise
   * { code, verifier, back }.
   */
  function readSignInReturn(search, saved) {
    const q = new URLSearchParams(search);
    if (!q.has("code") && !q.has("error")) return null;
    if (!saved || q.get("state") !== saved.state) return { error: "state_mismatch" };
    if (q.has("error")) return { error: q.get("error") };
    return { code: q.get("code"), verifier: saved.verifier, back: saved.back };
  }

  /**
   * Whether any part of sign-in may run on this page: only when it is
   * switched on (`live`), or on this computer for testing. Switched off,
   * the page must never contact the sign-in server, even for a browser
   * that still holds a sign-in from before.
   */
  function signInOpen(live, hostname) {
    return Boolean(live) || onThisComputer(hostname);
  }

  /**
   * Where the page says progress is kept: "in this browser" on the website,
   * "on this device" inside the iOS app (plans/18-ios-app.md), whose
   * config.js sets `app` to "ios". In the app there is no browser a child
   * or parent can see, so "this browser" would read as wrong there, and
   * the app's shell keeps a copy of the store on the device, so "this
   * device" is the truer word. Pure, so the Node tests pin both strings;
   * every wording in app.js goes through here, which
   * tests/games-core.test.js holds it to by reading app.js as text.
   */
  function whereKept(config) {
    return config && config.app ? "on this device" : "in this browser";
  }

  /**
   * The footer's opening words, filled into index.html's #fees-line span.
   * The website is free, so "No ads, no fees."; the app is paid up front
   * (decision 0 of plans/18-ios-app.md), so there "no fees" would be false
   * and the footer says "No ads." alone. The app does not point at the free
   * website: whether a paid Kids Category app may name a free companion is
   * an open question in docs/ios/pricing-market-analysis.md.
   */
  function footerLead(config) {
    return config && config.app ? "No ads." : "No ads, no fees.";
  }

  /**
   * Whether the certificate screen offers Print. The website does. The iOS
   * app does not (Issue #221, the owner, 2026-11-21): the system print sheet
   * has its own Share and Save to Files, which are not behind the app's
   * grown-up hold, and it hands out a PDF with the name a child typed. With
   * no Print, the app has no button that prints, shares, or saves a typed
   * name. (The device's own Copy and screenshot are not the app's.)
   */
  function canPrint(config) {
    return !(config && config.app);
  }

  /**
   * The certificate's words, which follow canPrint: on the website they
   * speak of printing; in the app, where there is no Print, they speak only
   * of the screen. Pure, so the Node tests pin both sets, and app.js takes
   * every one of these five from here.
   *   after      the end of the Diplomas screen's opening line: what comes after a pass
   *   link       the link from a diploma card or a passed run to the certificate
   *   notEarned  the end of the line shown when the diploma is not earned yet
   *   lead       the line under the certificate screen's heading
   *   hint       the line under the name box, saying where the name goes
   */
  function certWords(config) {
    return canPrint(config)
      ? {
        after: "Afterwards the certificate prints from here.",
        link: "Print certificate",
        notEarned: "Pass it and the certificate is ready to print.",
        lead: "Type the name, then print. Letter paper, one page.",
        hint: "The name goes on the printed page only. It is not saved anywhere."
      }
      : {
        after: "Afterwards the certificate shows here.",
        link: "See certificate",
        notEarned: "Pass it and the certificate is ready.",
        lead: "Type the name to see it on the certificate.",
        hint: "The name is only shown here. It is not saved anywhere."
      };
  }

  // ---------- Leo home (plans/159-leo-home.md) ----------
  //
  // The app's home is a screen with two or three houses: Plus and Minus (where that side is on), Times tables,
  // and Division. It is at "#/" and is drawn on every launch; nothing about it is stored. Picking a house opens
  // that choice's own screen: "#/pm", "#/tables", or "#/tables?op=div". The rules below are pure, so the tests
  // hold them without a browser, and app.js only draws.

  const LEO_HOME_HASH = "#/";
  const TABLES_PATH = "/tables";

  /** The text of a query, with a leading "?" taken off; "" for anything that is not text. */
  function queryText(query) {
    return typeof query === "string" ? query.replace(/^\?/, "") : "";
  }

  /**
   * What a home address ("#/" plus `query`) means. A home address that names tables (t=) or carries any setting
   * the link reader takes (settingsFromParams) is an old link to the table picker, from before the picker had an
   * address of its own: { screen: "tables", hash } with the same query, moved to the picker's address. Anything
   * else is Leo home: { screen: "leo" }. The rule asks the reader itself, not a second list of names, so a
   * setting added to links later cannot be forgotten here.
   */
  function homeRoute(query) {
    const text = queryText(query);
    const params = new URLSearchParams(text);   // never throws for text: a part it cannot read is simply not a setting
    const old = params.get("t") !== null || Object.keys(settingsFromParams(params)).length > 0;
    return old ? { screen: "tables", hash: "#" + TABLES_PATH + "?" + text } : { screen: "leo" };
  }

  /** A params value (URLSearchParams or a plain object) as query text, for homeRoute. */
  function paramsText(params) {
    if (params && typeof params.toString === "function" && typeof params.get === "function") return params.toString();
    if (params && typeof params === "object") return new URLSearchParams(params).toString();
    return "";
  }

  /**
   * The place a screen is in, worked out once by the router: "pm" on a younger address where that side is on
   * (`on` is exactly true), "none" for the account screen and the app's page for grown-ups (they belong to no side), "leo" for Leo home, else
   * "mul" or "div" by the address. Nothing stored is read: a link with no op= and no t= is times tables.
   * The top bar's Home button takes its roof color from this.
   */
  function screenPlace(path, params, on) {
    if (screenSide(path, on)) return PM_SIDE;
    if (path === "/account" || path === "/grownups") return "none";
    if ((path === "/" || path === "") && homeRoute(paramsText(params)).screen === "leo") return "leo";
    return screenOp(path, params, "mul");
  }

  /** A dog's name for a sentence: the name given when it is one of the twelve, else the first of them. */
  function leoHomeName(name) {
    return DOG_NAMES.includes(name) ? name : DOG_NAMES[0];
  }

  /**
   * The words on Leo home, with the dog's name slotted in (the owner's words of 2026-11-16, approved line by
   * line). `how` is the link at the end of the grown-up line.
   */
  function leoHomeLines(name) {
    const dog = leoHomeName(name);
    return {
      h1: dog + " wants to go to the park.",
      sub: "Math practice you can play.",
      bubble: "Each right answer is one more step to the park.",
      caption: "Take " + dog + " on a math adventure.",
      balloons: "Or pop balloons.",
      cards: "Or flip cards.",
      ask: "Pick a house to start.",
      how: "How it works"
    };
  }

  /**
   * The houses, in the owner's order. Each has an id (also its place: see screenPlace), the fact it leads with,
   * its name, one short line, and the address it opens. The fact is a real fact, so its sign and its spoken
   * word come from the one table every other screen uses.
   */
  const LEO_HOME_HOUSES = Object.freeze([
    Object.freeze({ id: PM_SIDE, fact: Object.freeze({ a: 2, b: 3, answer: 5, op: "add" }), name: "Plus and Minus", note: "Ages 5 to 7", hash: "#" + PM_HOME }),
    Object.freeze({ id: "mul", fact: Object.freeze({ a: 3, b: 4, answer: 12, op: "mul" }), name: "Times tables", note: "Tables 1 to 12", hash: "#" + TABLES_PATH }),
    Object.freeze({ id: "div", fact: Object.freeze({ a: 12, b: 3, answer: 4, op: "div" }), name: "Division", note: "The other way", hash: "#" + TABLES_PATH + "?op=div" })
  ]);
  const LEO_HOME_HOUSES_SIDE_OFF = Object.freeze(LEO_HOME_HOUSES.filter((h) => h.id !== PM_SIDE));

  /** The houses a build shows: all three where the younger side is on (`on` is exactly true), else the two older ones. */
  function leoHomeHouses(on) {
    return on === true ? LEO_HOME_HOUSES : LEO_HOME_HOUSES_SIDE_OFF;
  }

  /** A house's fact as shown: "2 + 3 = 5". */
  function leoHouseFact(house) {
    return factShown(house.fact) + " = " + house.fact.answer;
  }

  /**
   * A house's name for a screen reader. It starts with the visible name (so speech control finds it), then says
   * the fact in words, never a sign, then the short line: "Division. 12 divided by 3 equals 4. The other way."
   */
  function leoHouseName(house) {
    return house.name + ". " + factSaid(house.fact) + " equals " + house.fact.answer + ". " + house.note + ".";
  }

  /**
   * The dog's look on Leo home, 1 to 4: the highest reached on any side, since Leo home is on no side. The
   * younger side's look counts only where that side is on. A new device shows the plain puppy.
   */
  function leoHomeLevel(progress, on) {
    const levels = [dogLevel(progress, "mul").level, dogLevel(progress, "div").level];
    if (on === true) levels.push(pmDogLevel(progress).level);
    return Math.max(...levels);
  }

  /**
   * The quiet line for a grown-up under Leo home. It has three wordings so it is true wherever the app runs:
   * the website is free; the app is paid, so it cannot say "no fees"; and where sign-in is live (the pilot) a
   * signed-in student's progress record is kept on a small server, so "Nothing is collected" alone would be
   * false. The fees words are the footer's own (footerLead). It keys on config.signInLive, which only the
   * pilot build sets, not on whether sign-in happens to be open on this computer.
   */
  function leoHomeGrownLine(config) {
    return "Grown-ups: practice games, not lessons. " + grownFacts(config);
  }
  /** The same line where the screen is already called Grown-ups: the app's page for them (Issue #284). */
  function grownupsLead(config) {
    return "Practice games, not lessons. " + grownFacts(config);
  }
  /** What both say after it: the footer's words about money, and what is collected. */
  function grownFacts(config) {
    return footerLead(config) + " " + (config && config.signInLive === true
      ? "Nothing is collected unless a student signs in. Then a small server keeps their progress record."
      : "Nothing is collected.");
  }

  /** The second screen's heading: it names the side, then asks the question the picker has always asked. */
  function tablesTitle(op) {
    return (op === "div" ? "Division" : "Times tables") + ": which tables today?";
  }

  /**
   * Settings without the two values that used to remember a place: `op` (the times or division switch) and
   * `side` (the side used last). Every launch now starts on Leo home and every link says its own operation, so
   * nothing reads them. Returns { settings, removed }: the same object and false when neither was there, so a
   * caller writes only when something left. Does not mutate.
   */
  function settingsWithoutOldPlace(settings) {
    if (!isPlainObject(settings) || !("op" in settings || "side" in settings)) return { settings, removed: false };
    const rest = Object.assign({}, settings);
    delete rest.op;
    delete rest.side;
    return { settings: rest, removed: true };
  }
  // ---------- end of Leo home ----------

  /** True when the page is served from this computer (testing), not the live site. */
  function onThisComputer(hostname) {
    return hostname === "localhost" || hostname === "127.0.0.1";
  }

  /**
   * Where Printable worksheets goes, in division its division page. One
   * address for every build: the worksheets live at the apps' home,
   * worksheets.hearthandwit.com (plans/89-hearthandwit-move.md), so neither
   * the website nor the app sends anyone to the owner's personal site
   * (decision 7 of plans/18-ios-app.md). Both builds' links come from here:
   * app.js for the footer, tools/build-ios.js for the static pages. The
   * config is still taken so a caller need not know the builds agree.
   */
  function worksheetsUrl(config, op) {
    void config;
    return "https://worksheets.hearthandwit.com/" + (screenRow(op) || OP_TABLE.mul).worksheets;   // a link helper: anything but division is the front page
  }

  /**
   * The address printed at the foot of a diploma. A diploma goes on a fridge
   * and gets read, so it counts as sending people somewhere: the website
   * prints its own address, timestables.hearthandwit.com, and the app prints
   * the apps' home rather than the personal site (decision 7).
   */
  function certFoot(config) {
    return config && config.app ? "hearthandwit.com" : "timestables.hearthandwit.com";
  }

  // ---------- The certificate's border (Issue #91) ----------

  // Tiles across the top and bottom, and down each side counting the corners. The sheet is 7.5 by 9.25 inches, so
  // 14 by 17 makes the tiles nearly square, with the side columns' tiny spare height spread between tiles. app.css
  // divides the sheet's width by the same across count; a test holds the two together.
  const CERT_ACROSS = 14, CERT_DOWN = 17;
  const CERT_TINTS = 4;   // one fewer than the five symbols, so a symbol does not always wear the same color

  /**
   * The math symbol border of a certificate, as four lists in the order each
   * edge is drawn: top and bottom left to right, the sides top to bottom. The
   * sides own the corners, so the top and bottom are two tiles shorter.
   *
   * The symbols and tints walk clockwise from the top left corner, so no two
   * neighbors match anywhere on the ring, including where it closes. The first
   * tile is the diploma's own operation, so a division diploma leads with its
   * division sign (the row's `border`). Each tile is { symbol, tint }; drawing
   * them is app.js's job. Throws for an operation the core does not know,
   * which has no sign to lead with.
   */
  function certBorder(op = "mul") {
    const symbols = screenRowOrThrow(op, "certBorder").border;
    let i = 0;
    const next = () => { const tile = { symbol: symbols[i % symbols.length], tint: i % CERT_TINTS }; i++; return tile; };
    const walk = (n) => Array.from({ length: n }, next);
    // Clockwise: the corner, the top going right, the right going down, the bottom going left, the left going up.
    const corner = next();
    const top = walk(CERT_ACROSS - 2);
    const right = walk(CERT_DOWN);
    const bottom = walk(CERT_ACROSS - 2).reverse();
    const left = [corner, ...walk(CERT_DOWN - 1).reverse()];
    return { top, right, bottom, left };
  }

  // ---------- The move from the old address (plans/89-hearthandwit-move.md) ----------
  //
  // The app was at www.andrew-mceachin.com/times-tables-games/ until November
  // 2026. A one-time page there reads what this app saved in that origin's
  // storage and sends the browser here with it in the fragment, which
  // browsers never send to any server: #/move?v=1&d=<base64url of JSON
  // { progress, tables, settings }>&to=<the route the old link named>.

  const MOVE_ROUTE = "#/move?";
  const MOVE_MAX = 1000000;   // characters of data read from a fragment; a full record is tens of thousands

  /** base64url (RFC 4648 section 5, no padding) of a string's UTF-8 bytes, for the fragment. */
  function toBase64Url(text) {
    const bytes = new TextEncoder().encode(String(text));
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  /** The string whose UTF-8 bytes toBase64Url encoded. Throws on a damaged string. */
  function fromBase64Url(text) {
    const bin = atob(String(text).replace(/-/g, "+").replace(/_/g, "/"));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  }

  /** A route to land on: "#/" and printable ASCII only, else the home screen. */
  function moveRoute(to) {
    return typeof to === "string" && /^#\/[\x21-\x7e]*$/.test(to) ? to : "#/";
  }

  /**
   * What the old address sent, or null when the hash is not the move route.
   * Each part is null when missing or damaged, and `to` is always a route.
   * Nothing here is trusted: the caller joins progress with mergeProgress
   * (which normalizes both sides), takes tables only as parseTables reads
   * them, and settings only as normalizeSettings leaves them. A fragment
   * over MOVE_MAX characters is treated as damaged.
   */
  function readMove(hash) {
    const h = String(hash || "");
    if (!h.startsWith(MOVE_ROUTE)) return null;
    const q = new URLSearchParams(h.slice(MOVE_ROUTE.length));
    let data = null;
    const d = q.get("d") || "";
    if (d && d.length <= MOVE_MAX) {
      try { data = JSON.parse(fromBase64Url(d)); } catch { data = null; }
    }
    const obj = data && typeof data === "object" && !Array.isArray(data) ? data : {};
    const progress = obj.progress && typeof obj.progress === "object" && !Array.isArray(obj.progress) ? obj.progress : null;
    const tables = Array.isArray(obj.tables) && obj.tables.length ? parseTables(obj.tables.map(String).join(",")) : null;
    const settings = obj.settings && typeof obj.settings === "object" && !Array.isArray(obj.settings) ? normalizeSettings(obj.settings) : null;
    return { progress, tables, settings, to: moveRoute(q.get("to")) };
  }

  /** The fragment the old address builds, so the two sides are one rule (tests/move.test.js checks the page's copy against this). */
  function moveHash(data, to) {
    return MOVE_ROUTE + "v=1&d=" + toBase64Url(JSON.stringify(data)) + "&to=" + encodeURIComponent(moveRoute(to));
  }

  /** A stored session that can still be used. */
  function sessionActive(session, now) {
    return Boolean(session && typeof session.token === "string" && session.expiresAt > now);
  }

  /**
   * The account id inside a session token from the Worker (base64url JSON
   * { u, iat, exp }, a dot, a signature), or null. Read only to tell two
   * sign-ins apart on one device; the Worker alone checks the signature.
   */
  function tokenUser(token) {
    try {
      const part = String(token).split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
      const claims = JSON.parse(atob(part));
      return claims && typeof claims.u === "string" ? claims.u : null;
    } catch {
      return null;
    }
  }

  // ---------- Playtest timing ----------
  //
  // For the stopwatch playtest (PLAN.md): a walk with the playtest link
  // records when each question was asked and answered, and how long the
  // child spent deciding on an offer. The targets: at least 7 right answers
  // a minute for a fluent child, and under 2 seconds of scene between
  // questions. Nothing here is saved.

  function median(list) {
    if (!list.length) return null;
    const v = list.slice().sort((a, b) => a - b);
    const m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }

  /**
   * The playtest numbers from a walk's events, in order: { type: "ask", at },
   * { type: "answer", at, correct }, { type: "wait", ms } (a choice the
   * child made, such as taking the bone, which is their time, not the
   * scene's). Thinking is ask to answer; a scene is answer to the next ask,
   * less any waits. Scenes after a miss are kept apart, since the correction
   * stays up on purpose.
   */
  function playtestSummary(events) {
    let askAt = null, answer = null, waited = 0, firstAsk = null, lastAnswer = null;
    const thinkMs = [], sceneAfterRightMs = [], sceneAfterMissMs = [], slowScenes = [];
    let answers = 0, right = 0;
    for (const e of events) {
      if (e.type === "ask") {
        if (firstAsk === null) firstAsk = e.at;
        if (answer) {
          const ms = e.at - answer.at - waited;
          (answer.correct ? sceneAfterRightMs : sceneAfterMissMs).push(ms);
          // A slow scene after a right answer names what it led into (the ask's label), so it can be found and cut.
          if (answer.correct && ms > 2000) slowScenes.push({ ms, before: e.label || "" });
        }
        askAt = e.at; answer = null; waited = 0;
      } else if (e.type === "answer") {
        answers++;
        if (e.correct) right++;
        if (askAt !== null) thinkMs.push(e.at - askAt);
        answer = e; lastAnswer = e.at; waited = 0;
      } else if (e.type === "wait") {
        waited += e.ms;
      }
    }
    const minutes = answers ? (lastAnswer - firstAsk) / 60000 : 0;
    return {
      answers, right, minutes,
      rightPerMinute: minutes > 0 ? right / minutes : 0,
      thinkMs, sceneAfterRightMs, sceneAfterMissMs,
      thinkMedianMs: median(thinkMs),
      sceneMedianMs: median(sceneAfterRightMs),
      sceneMaxMs: sceneAfterRightMs.length ? Math.max(...sceneAfterRightMs) : null,
      scenesOver2s: sceneAfterRightMs.filter((ms) => ms > 2000).length,
      slowScenes
    };
  }

  // ---------- Session summary ----------

  /**
   * One answer of a round, for summarize: the fact's own fields (op included, when it has one) with what was given,
   * whether it was right, and the time. `ms` is the time as measured (the average time tile shows it). `via`
   * (optional, "type" or "pick") says how it was given, so summarize can judge "slow" by thinkingMs; a row without
   * it gets no typing allowance, as before.
   */
  function resultEntry(fact, given, correct, ms, via) {
    return copyFact(fact, via ? { given, correct, ms, via } : { given, correct, ms });
  }

  /**
   * One session for the record: the mode, the tables, the counts and
   * average time from the summary, when, and any extra fields (a walk's
   * street, a spot, a Balloon pop pace). A division session says op "div";
   * a times session carries no op, as every session before division (the
   * row's `named`). Throws for an operation the core does not know, which
   * would otherwise be saved as a times tables session. This is today's
   * side's session: a younger round's is pmSessionEntry's, and an `extra`
   * that names a side throws, since the session made here would carry the
   * round's average time under that side's name.
   */
  function sessionEntry(mode, tables, summary, op, extra, at = Date.now()) {
    const row = screenRowOrThrow(op, "sessionEntry");
    if (extra && extra.side !== undefined) throw new Error("sessionEntry: a session that names a side (" + shownValue(extra.side) + ") is made by pmSessionEntry");
    return Object.assign({ mode, tables, asked: summary.asked, correct: summary.correct, avgMs: summary.avgMs, at }, row.named ? { op: row.op } : {}, extra || {});
  }

  /**
   * One younger session for the record (plans/younger-plus-and-minus.md, step 4): the mode, the counts from the
   * summary, when, and the side by name, { mode, tables: [], asked, correct, avgMs: null, at, side: "pm" },
   * then its level (`pmLevel`) and its set (`set`) when the round had them. `level` is 5, 10, or 20; `set` is
   * the one set a round of Play was on (1 to 30), and is left out for a level's mix, Balloons, and Cards, which
   * are on no one set. A set says its own level, so with a set the level written is the set's.
   *
   * `mode` is one of today's (SESSION_MODES): "practice" for Play, "balloon" for Balloons, "memory" for Cards.
   * The side is what tells a younger round from an older one, not the mode, and the strict filter drops a
   * session whose mode it does not know, so a new mode is added to SESSION_MODES first.
   *
   * The average time is null whatever the summary holds: the rule sits here, by the session's side, so no
   * screen can forget it. No operation is written (the side is not an operation, and a younger round is never
   * a division session, wherever an older child's toggle stands), and `tables` is empty, never a set's number:
   * a page from before the side would call set 8 "the 8 times table". The empty list does not make such a
   * page right: its "Last time" line reads the session as a times tables round on no tables ("on the  and
   * undefined times tables", tablesLabel of an empty list), so home's line must know the side (isPmSession)
   * in the step that first saves one of these. Throws for a mode, a level, or a set that is not one, and for
   * a level that is not the set's own, as every function that makes a record refuses what it does not know.
   */
  function pmSessionEntry(mode, summary, { set, level, street } = {}, at = Date.now()) {
    const none = (v) => v === undefined || v === null;
    if (!SESSION_MODES.includes(mode)) throw new Error("pmSessionEntry: " + shownValue(mode) + " is not a mode the record keeps");
    // A younger walk (Issue #136) names its street, as an older walk does; no other younger round has one.
    if (!none(street) && (mode !== "dog" || !allStreets().some((st) => st.id === street))) throw new Error("pmSessionEntry: " + shownValue(street) + " is not a street of a walk");
    if (!none(set) && !pmSet(set)) throw new Error("pmSessionEntry: " + shownValue(set) + " is not a set");
    if (!none(level) && !PM_LEVELS.includes(level)) throw new Error("pmSessionEntry: " + shownValue(level) + " is not a level");
    if (!none(set) && !none(level) && pmSet(set).level !== level) throw new Error("pmSessionEntry: set " + set + " is of level " + pmSet(set).level + ", not " + level);
    const pmLevel = none(set) ? level : pmSet(set).level;
    return Object.assign({ mode, tables: [], asked: summary.asked, correct: summary.correct, avgMs: null, at, side: PM_SIDE }, none(pmLevel) ? {} : { pmLevel }, none(set) ? {} : { set }, none(street) ? {} : { street });
  }

  /**
   * How long to wait after a miss before the next question, so what is said
   * can finish: the sentence's words as they are read aloud (a number is a
   * word for each of its spoken parts: 28 is two, 120 three, 1188 six) at
   * MISS_WORD_MS each, plus a little, and never less than MISS_PAUSE_MIN_MS,
   * the pause every miss has always had. The page's one status line is
   * replaced by the next question's, so a fixed pause would cut a longer
   * sentence off, or leave it queued while the next question's clock runs.
   * The rate is a first guess, to be tuned by ear (plans/21-division.md).
   */
  const MISS_PAUSE_MIN_MS = 1800;
  const MISS_WORD_MS = 350;
  const MISS_PAUSE_EXTRA_MS = 600;

  /** The words a number takes to say: "28" is two, "120" three ("one hundred twenty"), "1188" six ("one thousand one hundred eighty eight"). */
  function spokenNumberWords(n) {
    const v = Math.abs(Math.floor(n));
    if (v < 20) return 1;
    if (v < 100) return v % 10 ? 2 : 1;
    if (v < 1000) return 2 + (v % 100 ? spokenNumberWords(v % 100) : 0);
    return 2 + (v % 1000 ? spokenNumberWords(v % 1000) : 0);
  }

  function missPauseMs(said) {
    const words = String(said || "").split(/\s+/).filter(Boolean);
    const count = words.reduce((n, w) => n + (/^\d+$/.test(w.replace(/[.,!?]+$/, "")) ? spokenNumberWords(Number(w.replace(/[.,!?]+$/, ""))) : 1), 0);
    return Math.max(MISS_PAUSE_MIN_MS, count * MISS_WORD_MS + MISS_PAUSE_EXTRA_MS);
  }

  /**
   * How long two players' reveal stays before the next question: as long as
   * its sentence takes to say (missPauseMs), and never under DUO_NEXT_MS, so
   * a screen reader is not cut off by the next question (Issue #56, B26: the
   * fixed 2.5 s was shorter than every reveal sentence).
   */
  function duoRevealMs(said) {
    return Math.max(DUO_NEXT_MS, missPauseMs(said));
  }

  /**
   * The review of every answer at the end of a round of balloons (Issue #234, plans/234-balloon-review.md): one row
   * per answer, in the order asked, from the round's result rows (resultEntry). Each row is
   *   { key, shown, answer, right, said }
   * `shown` is the question as drawn on the balloon ("7 × 8", "6 − 2"), `answer` the right answer, and `said` the one
   * sentence a screen reader hears for the whole balloon ("7 times 8 is 56, right."). A row comes back for every
   * answer, a fact asked twice included, since the child saw it twice.
   *
   * The child's own number (`given`) is left out on purpose: the owner chose the drawing that shows only the right
   * answer (option A, 2026-11-25), so neither the picture nor the sentence repeats a wrong fact. A miss and a
   * balloon that floated away (`given` null) are the same row. A miss is "one to try again", never "wrong": a miss is
   * not a loss (PLAN.md, Issue #148), and the missed fact does come back in a later round.
   *
   * Works for every operation the core can show (times, division, plus, minus), so both sides' balloons share it.
   */
  function answerReview(results) {
    return results.map((r) => {
      const right = r.correct === true;
      return {
        key: r.key,
        shown: factShown(r),
        answer: r.answer,
        right,
        said: factSaid(r) + " is " + r.answer + (right ? ", right." : ", one to try again.")
      };
    });
  }

  /**
   * Sum up a finished session. `results` is a list of
   * { key, a, b, answer, given, correct, ms, via? } (resultEntry). Returns counts,
   * accuracy, the average time of right answers, the missed facts (once
   * each), and the slowest right answers.
   *
   * This is today's side's summary, and it throws for a list that holds a
   * plus or minus fact (step 4). A younger round's summary is pmSummary:
   * this one would give that round an average time, its slowest answers,
   * and an accuracy for stars, and a session made from it would store the
   * time. Step 3b left the question open; refusing is the safe answer, as
   * for every function that makes a record. Times tables and division rows
   * are summed up exactly as before.
   */
  function summarize(results) {
    // By the row's operation and by its key alone: a row that says "mul" over the key "3+4" is refused too.
    const pm = results.find((r) => isPlusMinus(factOp(r)) || isPlusMinus(keyOp(r && r.key)));
    if (pm) throw new Error("summarize: " + shownValue(pm.key) + " is a plus or minus fact, and a younger round's summary is pmSummary (no average time)");
    const asked = results.length;
    const rightOnes = results.filter((r) => r.correct);
    const correct = rightOnes.length;
    const avgMs = correct ? Math.round(rightOnes.reduce((s, r) => s + r.ms, 0) / correct) : null;
    const missedKeys = new Set();
    const missed = [];
    for (const r of results) {
      if (!r.correct && !missedKeys.has(r.key)) { missedKeys.add(r.key); missed.push(r); }
    }
    // Slow is judged as the record judges it, less the typing allowance (thinkingMs), so a two-digit answer is not
    // listed for the time its second digit took to type.
    const think = (r) => thinkingMs(r.ms, r.answer, r.via);
    const slowest = rightOnes.slice().sort((x, y) => think(y) - think(x)).slice(0, 3).filter((r) => think(r) > FAST_MS);
    return { asked, correct, accuracy: asked ? correct / asked : 0, avgMs, missed, slowest };
  }

  /** Stars for a session: 3 for all right, 2 for 90%+, 1 for 70%+, else 0. */
  function stars(summary) {
    if (!summary.asked) return 0;
    if (summary.correct === summary.asked) return 3;
    if (summary.accuracy >= 0.9) return 2;
    if (summary.accuracy >= 0.7) return 1;
    return 0;
  }

  /** Seconds and tenths, like "4.2 s", or minutes for long runs, like "6:00". */
  function formatMs(ms) {
    if (ms === null || !Number.isFinite(ms)) return "–";
    if (ms < 60000) return (ms / 1000).toFixed(1) + " s";
    // Round to whole seconds first, so 359,999 ms is 6:00 and never 5:60.
    const total = Math.round(ms / 1000);
    return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
  }

  // ---------- Answer log and recall (Issue #100) ----------
  //
  // plans/100-growth-suggestions.md is the design. In short: the page keeps a
  // log of answers on this device only (its own key, ttg.log.v1, never synced),
  // and everything here is worked out from that log each time it is needed.
  // Nothing derived (a forecast, a pattern, a note) is ever stored.
  //
  // A row is an array, to keep 3,000 of them small:
  //   [at, key, ok, ms, fm, given, via, game]
  // at: epoch ms; key: a fact key; ok: 1 or 0; ms: question to answer, or
  // null; fm: question to first digit typed, or null; given: the number given,
  // or null; via: "type" or "pick"; game: one of LOG_GAMES.
  //
  // Time is always elapsed time, never a calendar date, so the results do not
  // depend on the time zone of whatever runs this code (plan, section 2).

  const LOG_VERSION = 1;
  const LOG_LIMIT = 3000;
  const LOG_VIAS = Object.freeze(["type", "pick"]);
  const LOG_GAMES = Object.freeze([
    "practice", "speed", "speed:cap", "review", "diploma", "balloon", "dog",
    "dog:doghouse", "dog:pond", "dog:meadow", "dog:picnic", "dog:hill", "learn:mixed", "learn:check", "tags"
  ]);
  // The games whose times can count as quick. "speed:cap" answers under time pressure and Balloon pop's time
  // includes pauses (app.js, balloonScreen), so their right answers count as right but never quick.
  // Tag Shuffle's answer tap ("tags", Issue #320) is timed from the six numbers showing to the tap, with no clock
  // and no pause, so it can count as quick, by the pick's own line (RECALL.quickPickMs).
  const TIMING_GAMES = Object.freeze(LOG_GAMES.filter((g) => g !== "speed:cap" && g !== "balloon"));
  const DAY_MS = 86400000;
  const HOUR_MS = 3600000;

  // The forecast's constants, all in one place so the calibration check (plan, step 3) can change them by name.
  const RECALL = Object.freeze({
    quickFirstMs: 2000,  // a typed answer is quick when its first digit comes this fast
    quickPickMs: FAST_MS, // a picked answer is quick when the tap comes this fast (the chart's own "fast" line)
    startQuick: 1, startSlow: 0.5, startWrong: 0.25,  // a fact's first observation, in days
    startOldQuick: 4, startOldSlow: 2,                // the same for a fact practiced outside the log
    oldExtra: 3,         // that many more answers in the stat record than in the log means "practiced outside it"
    growQuick: 1.5, growSlow: 0.7, spacingCap: 2,     // h × (1 + grow × min(d / h, spacingCap))
    wrongFactor: 0.5, minH: 0.25, maxH: 180,
    floor: 0.03, ceiling: 0.97,                       // P(d) = floor + (ceiling − floor) × (1 + d / h)^(−psi)
    // Forgetting that slows with time (a power curve), not a fixed half-life: a first run against simulated learners
    // whose forgetting slows found the half-life curve worse than guessing a child's average (plan, "After the first
    // run"). 0.5 is the decay memory research most often uses (Anderson and Schooler 1991; ACT-R), not a value fitted
    // here. Under it the chance above the floor halves at d = 3h.
    psi: 0.5
  });

  // Every gate's number, so tests and tuning refer to names, never repeated literals.
  const GATES = Object.freeze({
    gapHours: 8,          // an answer this long after a fact's last observation is a new observation
    windowDays: 28,       // patterns, mix-ups, and worked-out notes read this many days back
    maxMs: 60000,         // a time over a minute (a tab left in the middle of a question) is stored as none
    opDays: 3,            // practice days an operation needs before any note
    fadingObs: 3, fadingSinceDays: 3, fadingP: 0.6, fadingMax: 3,
    mixupObs: 4, mixupObsOneDigit: 5, mixupShare: 0.5,  // 3 and 4 let ordinary slips name a mix-up over a year
    habitFacts: 3, habitDays: 2, habitTail: 0.005,
    anchorObs: 15, anchorDays: 2,
    tableObs: 12, tableFacts: 4, tableDays: 3, tableRatio: 2.5, tableTest: 0.01
  });
  const FADING_MAX = GATES.fadingMax;

  // The comparison model in recallReport: Bayesian Knowledge Tracing with a daily forgetting rate (Qiu and others
  // 2011). It is never used to choose anything, only to check that the half-life forecast does at least as well.
  const BKT = Object.freeze({ L0: 0.3, learn: 0.15, slip: 0.1, guessType: 0.05, guessPick: 0.25, forget: 0.05 });

  /** An empty, readable log. */
  function emptyLog() { return { v: LOG_VERSION, e: [], carry: {} }; }

  /** A time in ms for the log: a non-negative number rounded to the ms, null over GATES.maxMs or for nonsense. */
  function logMs(v) {
    const n = msOrNull(v);
    return n === null || n > GATES.maxMs ? null : Math.round(n);
  }

  /**
   * One row checked and tidied, or null. `now` bounds `at` (a day of clock
   * drift is allowed); times over a minute become null rather than dropping
   * the row, since the answer itself is still good evidence. A row under a
   * plus or minus key is no row (isLogKey): nothing is logged for those.
   */
  function logRow(r, now) {
    if (!Array.isArray(r) || r.length !== 8) return null;
    const [at, key, ok, ms, fm, given, via, game] = r;
    if (!Number.isFinite(at) || at <= 0 || at > now + DAY_MS) return null;
    if (!isLogKey(key) || (ok !== 0 && ok !== 1)) return null;   // not a plus or minus key: none is logged
    if (ms !== null && !(Number.isFinite(ms) && ms >= 0)) return null;
    if (fm !== null && !(Number.isFinite(fm) && fm >= 0)) return null;
    if (given !== null && !(Number.isInteger(given) && given >= 0 && given <= 9999)) return null;
    if (!LOG_VIAS.includes(via) || !LOG_GAMES.includes(game)) return null;
    return [at, key, ok, logMs(ms), logMs(fm), given, via, game];
  }

  /**
   * A log row from named fields, as the page records an answer, or null when
   * a field is unusable. `ok` may be a boolean.
   */
  function logEntry({ at, key, ok, ms = null, fm = null, given = null, via, game }) {
    return logRow([at, key, ok === true ? 1 : ok === false ? 0 : ok, ms ?? null, fm ?? null, given ?? null, via, game], Infinity);
  }

  /**
   * A carry item checked, or null: [h, at, n, halved, last], the state replayLog
   * keeps for a fact, so a trimmed log gives exactly the forecast the full one would.
   */
  function carryItem(c) {
    if (!Array.isArray(c) || c.length !== 5) return null;
    const [h, at, n, halved, last] = c;
    if (!(Number.isFinite(h) && h >= RECALL.minH && h <= RECALL.maxH)) return null;
    if (!(Number.isFinite(at) && at > 0) || !(Number.isInteger(n) && n >= 1) || (halved !== 0 && halved !== 1)) return null;
    if (!(Number.isFinite(last) && last >= at)) return null;
    return [h, at, n, halved, last];
  }

  /** True for a log this version can read and write. A newer version's log is never written over. */
  function isLogReadable(log) {
    return !!log && typeof log === "object" && log.v === LOG_VERSION && Array.isArray(log.e);
  }

  /**
   * The log as stored, checked: rows tidied or dropped, sorted by `at`
   * (stably, so two tabs or a clock moved back cannot change what the forecast
   * reads), the newest LOG_LIMIT kept and the rest folded into `carry`.
   * `stats` is the progress record's, used only when folding (see foldRows).
   *
   * A plain object whose `v` is a number other than 1 is a newer version's
   * log: it comes back untouched, and isLogReadable says no, so the page
   * neither reads it nor writes over it. Anything else unreadable becomes the
   * empty log.
   */
  function normalizeLog(raw, now = Date.now(), stats = {}) {
    if (raw && typeof raw === "object" && !Array.isArray(raw) && typeof raw.v === "number" && raw.v !== LOG_VERSION) return raw;
    if (!isLogReadable(raw)) return emptyLog();
    const rows = [];
    for (const r of raw.e) {
      const row = logRow(r, now);
      if (row) rows.push(row);
    }
    rows.sort((x, y) => x[0] - y[0]);
    const carry = {};
    if (raw.carry && typeof raw.carry === "object" && !Array.isArray(raw.carry)) {
      for (const [key, c] of Object.entries(raw.carry)) {
        const item = isLogKey(key) ? carryItem(c) : null;
        if (item) carry[key] = item;
      }
    }
    return trimLog({ v: LOG_VERSION, e: rows, carry }, stats);
  }

  /**
   * A new log with `row` added (a row from logEntry), in time order, trimmed
   * to LOG_LIMIT. Only the new row is checked: the rows already there were
   * checked when the log was read, so an answer never re-checks 3,000 rows.
   * Returns `log` itself for a row that is null or a log it cannot write.
   */
  function appendLog(log, row, stats = {}) {
    if (!row || !isLogReadable(log)) return log;
    const e = log.e.slice();
    let i = e.length;
    while (i > 0 && e[i - 1][0] > row[0]) i--;  // nearly always the end; a clock moved back walks back a little
    e.splice(i, 0, row);
    return trimLog({ v: LOG_VERSION, e, carry: Object.assign({}, log.carry) }, stats);
  }

  /**
   * The log with its oldest rows folded into `carry` until `limit` (LOG_LIMIT) remain. `stats` may be a function
   * returning them, so a caller (the page, on every answer) reads the progress record only when a fold happens.
   */
  function trimLog(log, statsOrFn, limit = LOG_LIMIT) {
    const over = log.e.length - limit;
    if (over <= 0) return log;
    const stats = typeof statsOrFn === "function" ? statsOrFn() : statsOrFn;
    const old = log.e.slice(0, over);
    const states = recallStates({ v: LOG_VERSION, e: old, carry: log.carry }, stats, RECALL, countAnswers(log.e));
    const carry = Object.assign({}, log.carry);
    for (const [key, s] of Object.entries(states)) carry[key] = [s.h, s.at, s.n, s.halved, s.last];
    return { v: LOG_VERSION, e: log.e.slice(over), carry };
  }

  /**
   * The log at half its rows, the oldest folded into `carry` so no forecast changes: what the page saves when the
   * browser's storage is full (plan, section 1).
   */
  function halveLog(log, stats = {}) {
    return isLogReadable(log) ? trimLog(log, stats, log.e.length >> 1) : log;
  }

  /** How many rows each fact has, for the "practiced outside the log" start. */
  function countAnswers(rows) {
    const out = {};
    for (const r of rows) out[r[1]] = (out[r[1]] || 0) + 1;
    return out;
  }

  /** Whether a row's right answer was quick, by the clock that fits how it was given (plan, section 3). */
  function isQuick(row, R) {
    const [, , ok, ms, fm, , via, game] = row;
    if (ok !== 1 || !TIMING_GAMES.includes(game)) return false;
    return via === "type" ? fm !== null && fm <= R.quickFirstMs : ms !== null && ms <= R.quickPickMs;
  }

  function clampH(h, R) { return Math.min(R.maxH, Math.max(R.minH, h)); }

  /**
   * Walk every row of the log in time order, keeping each fact's state
   * { h, at, n, halved } (the time scale in days, the last observation's time, the
   * number of observations, whether a miss since then already halved h), and
   * call `visit(row, before, isObs)` with the state as it was before the row.
   * `before` is null for a fact's very first observation. Returns the states.
   *
   * The rules (plan, section 3): an observation is an answer GATES.gapHours or
   * more after the fact's last observation. Growth needs an observation and
   * shrinks to nothing with the gap, so repeats in one sitting earn nothing; a
   * miss inside the gap halves h once. A fact with no carry whose stat record
   * holds R.oldExtra more answers than the log was practiced outside the log
   * (before it began, or in a game the log leaves out) and starts higher.
   *
   * A plus or minus key is passed over, in a carry and in a row, with no state and no visit: the log may not hold
   * one (isLogKey) and normalizeLog drops any, and this keeps the forecast, the fold (trimLog, halveLog) and
   * recallReport clear of them for a log handed over uncleaned too. Every other key is read as it always was.
   */
  function replayLog(log, stats, R, counts, visit) {
    const states = {};
    for (const [key, c] of Object.entries(log.carry || {})) {
      if (isPlusMinus(keyOp(key))) continue;
      states[key] = { h: c[0], at: c[1], n: c[2], halved: c[3], last: c[4] };
    }
    const logged = counts || countAnswers(log.e);
    const gap = GATES.gapHours * HOUR_MS;
    for (const row of log.e) {
      const key = row[1];
      if (isPlusMinus(keyOp(key))) continue;
      const s = states[key];
      if (!s) {
        const stat = stats && stats[key];
        const old = !!stat && Number.isFinite(stat.seen) && stat.seen - (logged[key] || 0) >= R.oldExtra;
        const h = row[2] === 0 ? R.startWrong : isQuick(row, R) ? (old ? R.startOldQuick : R.startQuick) : (old ? R.startOldSlow : R.startSlow);
        if (visit) visit(row, null, true);
        states[key] = { h, at: row[0], n: 1, halved: 0, last: row[0] };
        continue;
      }
      const elapsed = row[0] - s.at;
      const isObs = elapsed >= gap;
      if (visit) visit(row, Object.assign({}, s), isObs);
      if (isObs) {
        const d = elapsed / DAY_MS;
        const spaced = Math.min(d / s.h, R.spacingCap);
        if (row[2] === 0) s.h = clampH(s.h * R.wrongFactor, R);
        else s.h = clampH(s.h * (1 + (isQuick(row, R) ? R.growQuick : R.growSlow) * spaced), R);
        s.at = row[0]; s.n += 1; s.halved = 0;
      } else if (row[2] === 0 && !s.halved) {
        // A miss soon after an observation still counts against the fact, once; a right answer there adds nothing.
        s.h = clampH(s.h * R.wrongFactor, R);
        s.halved = 1;
      }
      s.last = Math.max(s.last, row[0]);
    }
    return states;
  }

  /**
   * Each fact's forecast state from the log: { h, at, n, halved, last }, where
   * `last` is the time of its latest answer of any kind. `counts` is for
   * folding only (the whole log's answer counts while part of it is folded).
   */
  function recallStates(log, stats = {}, R = RECALL, counts) {
    return isLogReadable(log) ? replayLog(log, stats, R, counts) : {};
  }

  /** One fact's state, or null when the log has nothing for it. */
  function halfLife(log, key, stats = {}, R = RECALL) {
    return recallStates(log, stats, R)[key] || null;
  }

  /**
   * The chance of a right answer at `now` for a state: floor + (ceiling − floor) × (1 + d / h)^(−psi), with d the
   * days since the fact's last observation, never negative. `h` is the fact's time scale in days.
   */
  function forecast(state, now, R = RECALL) {
    const d = Math.max(0, (now - state.at) / DAY_MS);
    return R.floor + (R.ceiling - R.floor) * Math.pow(1 + d / state.h, -R.psi);
  }

  /**
   * The log's observations, in time order, as { row, first } (first: the
   * fact's first observation, with nothing before it to predict from).
   */
  function observations(log, stats = {}) {
    const out = [];
    if (!isLogReadable(log)) return out;
    replayLog(log, stats, RECALL, null, (row, before, isObs) => { if (isObs) out.push({ row, first: before === null }); });
    return out;
  }

  /**
   * How many practice days a list of times holds (plan, section 2): a new one
   * starts at the first time GATES.gapHours or more after the start of the
   * one before. Elapsed time, so the answer is the same in every time zone.
   */
  function practiceDays(times) {
    const sorted = times.slice().sort((x, y) => x - y);
    let days = 0, start = -Infinity;
    for (const t of sorted) {
      if (t - start >= GATES.gapHours * HOUR_MS) { days++; start = t; }
    }
    return days;
  }

  /** Whether a fact's record may be offered to Review as one to look at again: known or fast, and not weak. */
  function reviewable(stat) {
    const level = factLevel(stat);
    return (level === "known" || level === "fast") && !isWeak(stat);
  }

  /** Orders two keys as text, for a stable tie-break. */
  function byKey(x, y) {
    return x.key < y.key ? -1 : x.key > y.key ? 1 : 0;
  }

  /**
   * Known facts that may have faded (plan, section 4), lowest chance first:
   * level known or fast and not weak, at least GATES.fadingObs observations,
   * no answer for GATES.fadingSinceDays, and a forecast under GATES.fadingP.
   */
  function fadingFacts(stats, log, now, op = "mul", states) {
    if (!screenRow(op) || !isLogReadable(log)) return [];
    if (!states) states = recallStates(log, stats);  // growthNotes passes the states it already has
    const out = [];
    for (const [key, s] of Object.entries(states)) {
      if (keyOp(key) !== op || !reviewable(stats && stats[key])) continue;
      if (s.n < GATES.fadingObs || now - s.last < GATES.fadingSinceDays * DAY_MS) continue;
      const p = forecast(s, now);
      if (p < GATES.fadingP) out.push({ key, p });
    }
    out.sort((x, y) => x.p - y.p || byKey(x, y));
    return out.map(({ key }) => factFromKey(key)).filter(Boolean);
  }

  /**
   * Known facts not asked for a while, least recently asked first: what
   * stands in for fadingFacts where there is no answer log to read (Issue
   * #168). The log is off wherever sign-in is open, which is every pilot
   * build, so until this a signed-in child's Review never went back to a
   * fact once it was known. With no log there is no forecast to make, so the
   * rule is the plain one underneath it: level known or fast and not weak,
   * and no answer for GATES.fadingSinceDays, read from the `lastAt` every
   * record already holds. A record with no time (lastAt 0) is left out,
   * since nothing says how old it is.
   */
  function staleFacts(stats, now, op = "mul") {
    const out = [];
    const row = screenRow(op);
    if (!row) return out;
    for (const key of Object.keys(stats || {})) {
      const f = factFromKey(key);
      const stat = stats[key];
      if (!f || factOp(f) !== row.op || !reviewable(stat)) continue;
      if (!(stat.lastAt > 0) || now - stat.lastAt < GATES.fadingSinceDays * DAY_MS) continue;
      out.push({ fact: f, key, lastAt: stat.lastAt });
    }
    out.sort((x, y) => x.lastAt - y.lastAt || byKey(x, y));
    return out.map(({ fact }) => fact);
  }

  /**
   * Review's facts: weakFacts in its own order, then at most FADING_MAX
   * known facts worth another look, and only into places the weak facts
   * leave within REVIEW_COUNT. With a log those are fadingFacts, as before;
   * a log that is readable and empty adds none, as before. With no readable
   * log (sign-in open, or storage that refused it) they are staleFacts, so
   * Review still goes back to old facts there (Issue #168).
   */
  function reviewFacts(stats, log, now, op = "mul") {
    if (!screenRow(op)) return [];
    const weak = weakFacts(stats, op);
    const readable = isLogReadable(log);
    if (readable && !log.e.length) return weak;
    const room = Math.min(FADING_MAX, REVIEW_COUNT - weak.length);
    if (room <= 0) return weak;
    // fadingFacts and staleFacts take only facts that are not weak (reviewable), so they never repeat one of `weak`.
    const old = readable ? fadingFacts(stats, log, now, op) : staleFacts(stats, now, op);
    return weak.concat(old.slice(0, room));
  }

  // ---------- Mix-ups and patterns ----------

  function reversedDigits(n) { return Number(String(n).split("").reverse().join("")); }

  const NO_MIXUPS = "has no mix-ups to name: the notes read the answer log, which holds no plus or minus fact";

  /**
   * How a wrong typed answer relates to its fact (plan, section 5), first
   * match wins:
   *   times a × b = c: "other" for the answer to a fact one step away (6 × 8 for
   *   7 × 8), "added" for a + b, "swapped" for c's digits reversed, "other" for
   *   any other fact's answer in the range (the nearest), else "none";
   *   division a ÷ b = q: "divisor" for b, "near" for q ± 1, "swapped", else "none".
   * Returns null for no answer, the right answer, or an answer with more
   * digits than the right one (a paste: typed entry stops at the answer's length).
   * `from` is the range setting's lower end, the smallest multiplier in play.
   * Throws for a plus or minus fact with a wrong answer: it has no rule here.
   */
  function classifyMiss(fact, given, from = DEFAULT_FROM) {
    if (!fact || !Number.isInteger(given) || given === fact.answer || digitCount(given) > digitCount(fact.answer)) return null;
    return factRule(fact, "classifyMiss", "miss", NO_MIXUPS)(fact, given, from);
  }

  /** classifyMiss for a division fact. */
  function divisionMiss(fact, given) {
    const { b, answer } = fact;
    if (given === b) return { kind: "divisor" };
    if (Math.abs(given - answer) === 1) return { kind: "near" };
    if (answer >= 10 && given === reversedDigits(answer)) return { kind: "swapped" };
    return { kind: "none" };
  }

  /** classifyMiss for a times fact. */
  function timesMiss(fact, given, from) {
    const { a, b, answer } = fact;
    const near = [[a, b - 1], [a, b + 1], [a - 1, b], [a + 1, b]].filter(([x, y]) => x >= 1 && y >= 0 && x * y === given);
    if (near.length) return { kind: "other", x: near[0][0], y: near[0][1] };
    if (given === a + b) return { kind: "added" };
    if (answer >= 10 && given === reversedDigits(answer)) return { kind: "swapped" };
    let best = null;
    for (let x = 1; x <= Math.max(12, a); x++) {
      for (let y = Math.max(0, from); y <= Math.max(12, b); y++) {
        if (x * y !== given || (x === a && y === b)) continue;
        const dist = Math.abs(x - a) + Math.abs(y - b);
        if (!best || dist < best.dist) best = { x, y, dist };
      }
    }
    return best ? { kind: "other", x: best.x, y: best.y } : { kind: "none" };
  }

  const missChanceCache = new Map();

  /**
   * The chance that a wrong typed answer to `fact` would match `rule` by luck
   * (plan, section 5): the share of the fact's possible wrong answers that
   * classifyMiss gives that kind. The possible answers are the distinct
   * answers to the other facts of the operation in range, with no more digits
   * than the right answer; every rule gets a floor of one typeable wrong
   * integer's share, so a target that is not a product is never impossible.
   * Every rule's chance for a fact is worked out in one pass and cached by
   * fact, rule, and the range's lower end, which changes the possible answers.
   */
  function missChance(fact, rule, from = DEFAULT_FROM) {
    // The operation is part of the id, and looked up before the cache is: a fact of no known operation throws here
    // even when a times fact with the same key was asked about first.
    factRule(fact, "missChance", "answers", NO_MIXUPS);
    const id = factRow(fact, "missChance").op + "|" + fact.key + "|" + from;
    if (!missChanceCache.has(id)) missChanceCache.set(id, missChances(fact, from));
    return missChanceCache.get(id)[rule] || missChanceCache.get(id).floor;
  }

  /** Every kind's chance for one fact: { floor, other, added, swapped, divisor, near, none }. */
  function missChances(fact, from) {
    const digits = digitCount(fact.answer);
    const row = factRow(fact, "missChance");
    const values = row.answers(fact, from);
    const hits = {};
    let total = 0;
    for (const v of values) {
      if (v === fact.answer || digitCount(v) > digits) continue;
      total++;
      // Every value here is another fact's answer, so a times value that is not one step away, added, or swapped
      // is "other": no need for classifyMiss's search for the nearest fact.
      const kind = row.missKind(fact, v, from);
      hits[kind] = (hits[kind] || 0) + 1;
    }
    const floor = 1 / (Math.pow(10, digits) - 1);  // one of 0 to 10^digits − 1, less the right answer
    const out = { floor };
    for (const kind of ["other", "added", "swapped", "divisor", "near", "none"]) {
      out[kind] = Math.min(1, Math.max(total ? (hits[kind] || 0) / total : 0, floor));
    }
    return out;
  }

  /** The answers a child might give a times fact by mistake: every product of the facts in range. */
  function timesAnswers(fact, from) {
    const values = new Set();
    for (let x = 1; x <= Math.max(12, fact.a); x++) {
      for (let y = Math.max(0, from); y <= Math.max(12, fact.b); y++) values.add(x * y);
    }
    return values;
  }

  /** The same for a division fact: every answer from 0 to 12, or to one past its own. */
  function divisionAnswers(fact) {
    const values = new Set();
    for (let q = 0; q <= Math.max(12, fact.answer + 1); q++) values.add(q);
    return values;
  }

  /** classifyMiss's kind for a times value known to be another fact's answer, without the search. */
  function quickKind(fact, v) {
    const { a, b, answer } = fact;
    if ((b >= 1 && a * (b - 1) === v) || a * (b + 1) === v || (a > 1 && (a - 1) * b === v) || (a + 1) * b === v) return "other";
    if (v === a + b) return "added";
    if (answer >= 10 && v === reversedDigits(answer)) return "swapped";
    return "other";
  }

  // ---------- Small statistics ----------
  //
  // Generic and small, kept here rather than in a file of their own because
  // the repository is one core file by design (PLAN.md, Principles).

  /** P(X ≥ k) for X a sum of independent Bernoulli(ps[i]): the Poisson-binomial tail, exactly, by dynamic programming. */
  function tailAtLeast(ps, k) {
    if (k <= 0) return 1;
    if (k > ps.length) return 0;
    let dist = [1];
    for (const p of ps) {
      const next = new Array(dist.length + 1).fill(0);
      for (let j = 0; j < dist.length; j++) {
        next[j] += dist[j] * (1 - p);
        next[j + 1] += dist[j] * p;
      }
      dist = next;
    }
    let tail = 0;
    for (let j = k; j < dist.length; j++) tail += dist[j];
    return Math.min(1, tail);
  }

  /** The standard normal upper tail, from the complementary error function (Numerical Recipes' erfc, error under 1.2e-7). */
  function normalUpper(z) {
    const x = Math.abs(z) / Math.SQRT2;
    const t = 1 / (1 + 0.5 * x);
    const erfc = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
      t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return z >= 0 ? erfc / 2 : 1 - erfc / 2;
  }

  /** Mid-ranks (1-based) of a list, ties sharing their average rank. */
  function midRanks(values) {
    const order = values.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]);
    const ranks = new Array(values.length);
    for (let i = 0; i < order.length;) {
      let j = i;
      while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
      for (let k = i; k <= j; k++) ranks[order[k][1]] = (i + j) / 2 + 1;
      i = j + 1;
    }
    return ranks;
  }

  /**
   * One-sided Mann-Whitney test: the p-value for "xs tend to be larger than
   * ys". Exact (the permutation distribution of the rank sum, by dynamic
   * programming over doubled mid-ranks, so ties are exact too) up to 30 values
   * in all, where it is cheap; a normal approximation with continuity and tie
   * corrections above. `mode` "exact" or "normal" forces one, for the tests.
   */
  function mannWhitneyGreater(xs, ys, mode = "auto") {
    const n1 = xs.length, n2 = ys.length, N = n1 + n2;
    if (!n1 || !n2) return 1;
    const ranks = midRanks(xs.concat(ys));
    const r1 = ranks.slice(0, n1).reduce((s, r) => s + r, 0);
    if (mode === "exact" || (mode !== "normal" && N <= 30)) {
      const twice = ranks.map((r) => Math.round(r * 2));
      const max = twice.reduce((s, r) => s + r, 0);
      // ways[m][s]: ways to choose m of the ranks seen so far with doubled sum s.
      let ways = Array.from({ length: n1 + 1 }, () => new Float64Array(max + 1));
      ways[0][0] = 1;
      for (const r of twice) {
        for (let m = Math.min(n1, N) - 1; m >= 0; m--) {
          const from = ways[m], to = ways[m + 1];
          for (let s = max - r; s >= 0; s--) if (from[s]) to[s + r] += from[s];
        }
      }
      const target = Math.round(r1 * 2);
      let hit = 0, all = 0;
      for (let s = 0; s <= max; s++) { all += ways[n1][s]; if (s >= target) hit += ways[n1][s]; }
      return all ? hit / all : 1;
    }
    const u = r1 - n1 * (n1 + 1) / 2;
    const counts = new Map();
    for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
    let ties = 0;
    for (const t of counts.values()) ties += t * t * t - t;
    const variance = (n1 * n2 / 12) * ((N + 1) - ties / (N * (N - 1)));
    if (variance <= 0) return 1;
    return normalUpper((u - n1 * n2 / 2 - 0.5) / Math.sqrt(variance));
  }

  /** The middle value of a non-empty list (the mean of the two middle ones for an even count). */
  function medianOf(xs) {
    const s = xs.slice().sort((p, q) => p - q);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  // ---------- Notes for a parent or teacher ----------

  /** A fact whose time to the first digit is a fair yardstick for this child (plan, section 6). */
  function isAnchorFact(f) {
    return factRow(f, "isAnchorFact").anchor(f);
  }

  /**
   * The notes for one operation (plan, sections 5 to 8), as objects, never
   * words; the page writes the sentences. One of:
   *   [{ kind: "wait" }]     not enough practice days yet
   *   [{ kind: "empty" }]    no answers in this operation lately, but some in the other
   *   [{ kind: "quiet" }]    enough data, nothing passes a gate
   * or up to three findings, at most one of each kind, in this order:
   *   { kind: "mixup", key, given, relation, times }
   *   { kind: "added" | "swapped", facts, example: { key, given } }
   *   { kind: "worked", table, ratio, via }
   *   { kind: "fading", keys, days }
   * `from` is the range setting's lower end. An operation the core does
   * not know has no notes at all: an empty list.
   */
  function growthNotes(stats, log, now, op = "mul", from = DEFAULT_FROM) {
    const mode = screenRow(op);
    if (!mode) return [];
    if (!isLogReadable(log)) return [{ kind: "wait" }];
    const since = now - GATES.windowDays * DAY_MS;
    const recent = log.e.filter((r) => r[0] >= since && r[0] <= now);
    const mine = recent.filter((r) => keyOp(r[1]) === op);
    if (!mine.length) return [{ kind: recent.length ? "empty" : "wait" }];
    if (practiceDays(mine.map((r) => r[0])) < GATES.opDays) return [{ kind: "wait" }];

    // One replay gives both the observations and every fact's state.
    const all = [];
    const states = replayLog(log, stats, RECALL, null, (row, before, isObs) => { if (isObs) all.push(row); });
    const obs = all.filter((r) => r[0] >= since && r[0] <= now && keyOp(r[1]) === op);
    const wrongTyped = obs.filter((r) => r[2] === 0 && r[6] === "type" && r[5] !== null)
      .map((r) => ({ row: r, fact: factFromKey(r[1]) }))
      .map((w) => Object.assign(w, { c: classifyMiss(w.fact, w.row[5], from) }))
      .filter((w) => w.c);
    const notes = [];

    // Mix-up: one fact, one wrong value, again and again.
    const byFact = new Map();
    for (const w of wrongTyped) {
      if (!byFact.has(w.fact.key)) byFact.set(w.fact.key, []);
      byFact.get(w.fact.key).push(w);
    }
    let mix = null;
    for (const [key, ws] of byFact) {
      const tally = new Map();
      for (const w of ws) tally.set(w.row[5], (tally.get(w.row[5]) || 0) + 1);
      const need = digitCount(ws[0].fact.answer) === 1 ? GATES.mixupObsOneDigit : GATES.mixupObs;
      for (const [given, times] of tally) {
        if (times < need || times / ws.length < GATES.mixupShare) continue;
        const relation = ws.find((w) => w.row[5] === given).c;
        if (!mix || times > mix.times || (times === mix.times && key < mix.key)) mix = { kind: "mixup", key, given, relation, times };
      }
    }
    if (mix) notes.push(mix);

    // Habits across facts: adding, and swapping digits. Each against its own chance (Poisson-binomial tail).
    for (const rule of mode.habits) {
      const matches = wrongTyped.filter((w) => w.c.kind === rule);
      const facts = new Set(matches.map((w) => w.fact.key));
      if (facts.size < GATES.habitFacts || practiceDays(matches.map((w) => w.row[0])) < GATES.habitDays) continue;
      const tail = tailAtLeast(wrongTyped.map((w) => missChance(w.fact, rule, from)), matches.length);
      if (tail < GATES.habitTail) {
        notes.push({ kind: rule, facts: facts.size, example: { key: matches[matches.length - 1].fact.key, given: matches[matches.length - 1].row[5] } });
      }
    }

    // Worked out: a table much slower to start than this child's own easy facts.
    const worked = workedOut(obs, op);
    if (worked) notes.push(worked);

    // Fading: known facts not asked for a while.
    const fading = fadingFacts(stats, log, now, op, states).slice(0, 2);
    if (fading.length) {
      const days = Math.min(...fading.map((f) => Math.floor((now - states[f.key].last) / DAY_MS)));
      notes.push({ kind: "fading", keys: fading.map((f) => f.key), days });
    }

    return notes.length ? notes.slice(0, 3) : [{ kind: "quiet" }];
  }

  /** The worked-out finding for a set of observations, typed answers first, then picked ones; null when none qualifies. */
  function workedOut(obs, op) {
    for (const via of LOG_VIAS) {
      const clock = via === "type" ? 4 : 3;  // fm for typed answers, ms for picked ones
      const timed = obs.filter((r) => r[2] === 1 && r[6] === via && TIMING_GAMES.includes(r[7]) && r[clock] !== null && r[clock] > 0)
        .map((r) => ({ row: r, fact: factFromKey(r[1]), t: r[clock] }));
      const anchor = timed.filter((x) => isAnchorFact(x.fact));
      if (anchor.length < GATES.anchorObs || practiceDays(anchor.map((x) => x.row[0])) < GATES.anchorDays) continue;
      const base = medianOf(anchor.map((x) => x.t));
      const tables = new Map();
      for (const x of timed) {
        if (isAnchorFact(x.fact)) continue;
        const t = factTable(x.fact);
        if (!tables.has(t)) tables.set(t, []);
        tables.get(t).push(x);
      }
      const ready = [...tables].filter(([, xs]) => xs.length >= GATES.tableObs &&
        new Set(xs.map((x) => x.fact.key)).size >= GATES.tableFacts && practiceDays(xs.map((x) => x.row[0])) >= GATES.tableDays);
      let best = null;
      const anchorLogs = anchor.map((x) => Math.log(x.t));
      for (const [table, xs] of ready) {
        const ratio = medianOf(xs.map((x) => x.t)) / base;
        if (ratio < GATES.tableRatio) continue;
        const p = mannWhitneyGreater(xs.map((x) => Math.log(x.t) - Math.LN2), anchorLogs);
        if (p >= GATES.tableTest / ready.length) continue;
        if (!best || ratio > best.ratio) best = { kind: "worked", table, ratio, via };
      }
      if (best) return Object.assign(best, { ratio: Math.round(best.ratio), op });
    }
    return null;
  }

  // ---------- Checking the forecast ----------

  /**
   * Replays the log, predicting each observation before seeing it (a fact's
   * first observation is skipped: nothing came before it), and scores the
   * predictions made between opts.from and opts.to (epoch ms; the whole log by
   * default) while still replaying everything before. Returns
   *   { n, wrong, brier, skill, skillLow, skillHigh, topGap, ece, auc, bkt: { brier, skill } }
   * skill is 1 − brier / (ȳ(1 − ȳ)), against always predicting this child's own
   * accuracy; skillLow and skillHigh a 90 percent interval from opts.boot
   * (1,000) resamples of whole practice days, seeded so a rerun agrees; topGap
   * the mean prediction minus the accuracy in the top fifth of predictions; ece
   * over five equal-count bins; bkt the same replay through BKT.
   */
  function recallReport(log, stats = {}, R = RECALL, opts = {}) {
    const from = Number.isFinite(opts.from) ? opts.from : -Infinity;
    const to = Number.isFinite(opts.to) ? opts.to : Infinity;
    const boot = Number.isInteger(opts.boot) ? opts.boot : 1000;
    const items = [];
    const bkt = {};
    if (isLogReadable(log)) {
      replayLog(log, stats, R, null, (row, before, isObs) => {
        if (!isObs) return;
        const key = row[1];
        // BKT, per fact: forget for the days since its last observation, predict, then update and learn.
        const g = row[6] === "pick" ? BKT.guessPick : BKT.guessType;
        let k = bkt[key];
        if (!k) k = bkt[key] = { L: BKT.L0, at: row[0] };
        k.L *= Math.pow(1 - BKT.forget, Math.max(0, (row[0] - k.at) / DAY_MS));
        const pb = k.L * (1 - BKT.slip) + (1 - k.L) * g;
        const post = row[2] ? k.L * (1 - BKT.slip) / pb : k.L * BKT.slip / (k.L * BKT.slip + (1 - k.L) * (1 - g));
        k.L = post + (1 - post) * BKT.learn;
        k.at = row[0];
        if (before === null || row[0] < from || row[0] >= to) return;
        items.push({ p: forecast(before, row[0], R), pb, y: row[2], at: row[0] });
      });
    }
    const n = items.length;
    const none = { n, wrong: items.filter((x) => !x.y).length, brier: null, skill: null, skillLow: null, skillHigh: null, topGap: null, ece: null, auc: null, bkt: { brier: null, skill: null } };
    if (!n) return none;
    const scoreOf = (xs, pick) => {
      const ybar = xs.reduce((s, x) => s + x.y, 0) / xs.length;
      const brier = xs.reduce((s, x) => s + (pick(x) - x.y) ** 2, 0) / xs.length;
      const base = ybar * (1 - ybar);
      return { brier, skill: base > 0 ? 1 - brier / base : null };
    };
    const main = scoreOf(items, (x) => x.p);
    const byP = items.slice().sort((x, y) => x.p - y.p);
    const top = byP.slice(byP.length - Math.max(1, Math.ceil(n / 5)));
    const topGap = top.reduce((s, x) => s + x.p - x.y, 0) / top.length;
    let ece = 0;
    for (let b = 0; b < 5; b++) {
      const bin = byP.slice(Math.floor(b * n / 5), Math.floor((b + 1) * n / 5));
      if (!bin.length) continue;
      ece += (bin.length / n) * Math.abs(bin.reduce((s, x) => s + x.p - x.y, 0) / bin.length);
    }
    const pos = items.filter((x) => x.y === 1), neg = items.filter((x) => x.y === 0);
    let auc = null;
    if (pos.length && neg.length) {
      const ranks = midRanks(items.map((x) => x.p));
      const rpos = items.reduce((s, x, i) => s + (x.y === 1 ? ranks[i] : 0), 0);
      auc = (rpos - pos.length * (pos.length + 1) / 2) / (pos.length * neg.length);
    }
    // The interval: resample whole practice days, since answers on one day are not independent.
    const dayOf = [];
    let day = -1, start = -Infinity;
    for (const x of items) { if (x.at - start >= GATES.gapHours * HOUR_MS) { day++; start = x.at; } dayOf.push(day); }
    const days = Array.from({ length: day + 1 }, () => []);
    items.forEach((x, i) => days[dayOf[i]].push(x));
    const rng = mulberry32(100);
    const skills = [];
    for (let b = 0; b < boot; b++) {
      const sample = [];
      for (let i = 0; i < days.length; i++) sample.push(...days[Math.floor(rng() * days.length)]);
      const s = scoreOf(sample, (x) => x.p).skill;
      if (s !== null) skills.push(s);
    }
    skills.sort((x, y) => x - y);
    const q = (f) => skills.length ? skills[Math.min(skills.length - 1, Math.floor(f * skills.length))] : null;
    return {
      n, wrong: neg.length, brier: main.brier, skill: main.skill, skillLow: q(0.05), skillHigh: q(0.95),
      topGap, ece, auc, bkt: scoreOf(items, (x) => x.pb)
    };
  }

  // Everything the page, sync.js, the Worker, and the tests use. Some names reach the page only through other core
  // functions and are here for the tests (facts, opKey, factFromKey, flipFor, settingsToParams, weight, isWeak, beats,
  // balloonLimit, DIPLOMAS, recordMet, memoryLeft, DOG_STREETS, DOG_SPOTS, and others): keep them (Issue #56, D19).
  return {
    FAST_MS, SLOW_MS, TYPE_DIGIT_MS, GO_PRESS_MS, WAIT_FOR_GO, STRAY_TAP_MS, GO_IDLE_MS, answerWaits, thinkingMs, isFastAnswer, factStrategy, padScroll, RANGE_MIN, RANGE_MAX, RANGE_PRESETS, SPEED_LENGTHS, BALLOON_PACES, DEFAULT_SETTINGS,
    mulberry32, shuffle, parseTables, rangeList, allToggle, allPicked, tablesLabel, facts, parseRange,
    PM_SETS, PM_PATH, PM_LEVELS, PM_SET_MAX, parseSets, pmSet, pmSetFacts, pmLevelSets, pmSetsOf, keyOp, isLogKey,
    PM_ROUND, PM_COMEBACKS, PM_OWED, PM_EACH_SIGN, PM_DOTS_UNTIL, PM_NO_FIRST_ROUND, pmFactLevel, pmAddingFact, pmQuestionSaid, pmShownSaid, pmComeBackAt, PM_HAND_IDS, pmMissSaid, pmCardsStartSaid, pmKnown, pmLastWrong, pmSetProgress, pmLevelProgress, pmLevelName, pmLevelDone, PM_GAMES_WORD, pmGamesSaid, pmNextSet, pmPlace, pmMarkPlace,
    pmSetOpened, pmRound, pmPool, pmReachedPool, pmCardPairs, pmSummary, pmShowDots, pmDots,
    PM_WALK_RECIPES, PM_WALK_ANSWERS, pmWalkRecipe, pmMarkWalk, pmWalkRun, pmWalkBar,
    pmFriendJoinLine, pmBoneLine, pmArriveLine, pmLookName, pmLevelFacts, normalizePmDog, pmEverLearned, pmWalkedIn, pmDogLevel, withPmLevel, pmMarkWalked, pmLevelUps, markPmLevelsSaid, pmPlaceOpen, pmNextWalk,
    pmWalkTileName, pmMapRows, pmMoreFactsLine, pmStreetName, pmPlaceCardName, pmGoName, pmSignLines, pmEndHeading, pmFriendLine, pmCardLines, pmCardSaid, pmMoveLine, pmMomentLine, pmStartLine, pmGrownupsLines,
    PM_SIDE, PM_LEVEL_DEFAULT, PM_PATHS, screenSide, pmLinkTo, pmFromLink, pmLevelFor, pmSessionEntry, isPmSession,
    OPS, FACT_OPS, divisionFacts, factOp, factShown, factSaid, factTable, factTables, compareFacts, opKey, isFactKey, factFromKey, flipFor,
    screenOp, linkTo, withOp, resultEntry, answerReview, sessionEntry, missPauseMs, MISS_PAUSE_MIN_MS,
    normalizeSettings, settingsFromParams, settingsToParams, questionPool, deal, choices,
    HOME_GROUPS, HOME_MAP_LINE, HOME_OPEN_DEFAULT, homeGroupName, homeFolding, homeOpenList, homeOpenIsDefault,
    digitCount, emptyStat, recordAnswer, factLevel, weight, pickNext,
    practiceRun, PRACTICE_COMEBACK_AFTER, staleFacts, missDeck,
    tableProgress, REVIEW_COUNT, isWeak, weakFacts, reviewLinkText, reviewTitle, speedPlan, bestKey, beats, recordBest, speedBestNote, speedBlurb,
    BALLOON_COUNT, BALLOON_GRACE_MS, BALLOON_BEST_MIN_RIGHT, BALLOON_RISE_MS, balloonPlan, balloonBestKey, stopwatchShown, stopwatchSaid, beatsTime, recordBalloonTime, balloonTimeNote, noteText, withoutClockLeftovers, balloonLevel, balloonLimit, questionClock, balloonRun, balloonNote,
    TAG_COUNT, TAG_SWAPS, TAG_SPOTS, TAG_PICTURES, TAG_BALLS, TAG_LEVELS, TAG_SURPRISE, TAG_TURNS, TAG_SPOT_NAMES, TAG_SIGN_MOMENTS, TAG_WORDS, tagPlan, tagTurnLine, tagSpotsTouch, tagStartPictures, tagOrderAfter, tagSwaps, tagChoices, tagPictureChoice, pmFactSaid, pmTagName, pmTagsTurnSaid, pmTagsLostSaid, pmTagsFindShownSaid, tagRun, tagRecord, tagSessionEntry, tagPictureName, tagSign, tagFoundLine, tagStars, tagSessionWords, tagSwapCount, tagSwapSaid, tagButtonName, tagQuestionSaid,
    DIPLOMAS, DIPLOMA_TIMES, diplomaSeconds, diplomaOutcome, learnCheckOutcome, reviewOutcome, DIPLOMA_LOST_LINE, diplomaSpec, diplomasFor, diplomaSpecFor, diplomaQuestions, diplomaPassed, diplomaOrder, markDiploma, diploma, LEARN_STAGES, LEARN_CHECK_COUNT, tableFacts, matchPairs, learnRun, markLearned, isLearned,
    MEMORY_PAIRS, MEMORY_MIN_PAIRS, MEMORY_HELP, memoryNeedsRange,
    memoryFacts, memoryStart, memoryPick, memoryFace, recordMet, recordUntimed, memoryRecord, memoryCardName, memoryLeft, memoryLine, memoryMove, memorySummary,
    TRAIL_SIZES, TRAIL_SHAPES, TRAIL_ERRANDS, TRAIL_SHOW_ME_AFTER, trailSquares, trailNumberSquares, trailShape, trailPath, trailFacts, trailFillOrder, trailFill,
    trailSolvable, trailBlanks, trailBuild, trailSign, trailDrawn, trailStart, trailKnown, trailReady, trailOpen, trailEnter, trailCanShow, trailShowMe,
    trailLegs, trailDogAt, trailSteps, trailLocked, trailRecord, trailSummary, trailBoxName, trailBoxSaid, trailStripSaid, trailNotYetLine, trailStartSaid, trailMove, trailPlan, trailBestKey, isTrailTimeKey, beatsTrailTime, recordTrailTime,
    trailTimeNote, trailErrand, trailErrandLine, trailErrandDone,
    SQUARES_MIN, SQUARES_MAX, SQUARES_LEVELS, squaresLevel, squaresGridKey, squaresCounts, squaresAxes,
    squaresBoard, squaresPut, squaresSteps, squaresSolve, squaresBuild,
    SQUARES_SHOW_ME_AFTER, SQUARES_EARLY_DIGITS, squaresBoxId, squaresState, squaresEnter, squaresShowMeOffered, squaresShowMe, squaresRecord,
    squaresHintTarget, squaresHintPress, squaresHinted,
    squaresBoxName, squaresBoxLook, squaresBoxClues, squaresLeft, squaresLine, squaresSummary, squaresSetupWords, squaresSessionWords,
    DUO_COUNT, DUO_NEXT_MS, DUO_BEAT_MS, DUO_GO_MS, duoRevealMs, DUO_SIDES, DUO_NAMES, DUO_TILE_TAG, duoKey, duoOther, duoRun, duoRecord, duoSummary, duoLine, duoSaveLine, duoSavedLine, duoEnd, untimedRightNotFast,
    TUG_STEPS, TUG_CLOSE_EVERY, TUG_HELPERS_MAX, TUG_BIG_WIN, TUG_GO_MS, TUG_NEXT_MS, TUG_RIGHT_SHOW_MS, TUG_HELPERS, tugHelperName, tugHelpersOk, tugStream, tugStep, tugRun, tugHelpersNext, tugRecord, PM_PULL_TURNS, PM_PULL_STEPS, pmPullRun, pmPullTurnSaid, pmPullShownSaid, pmPullEndSaid,
    tugPullsLeft, tugRopeSaid, tugRopeLine, tugGrowSaid, tugNearSaid, tugCopySaid, tugLine, tugTablesLine, tugHelpersLine, tugHelperNote, tugEnd,
    TUG_DOGS, TUG_TEAMS, TUG_SCENE, tugEdge, tugTeam, tugScarfBox, tugScenePlan, tugLean, tugTurn, tugScenePose, PM_PULL_LOOP, PM_PULL_SCENE, pmPullPlan, pmPullPose, n2,
    DOG_SIZES, DOG_KINDS, DOG_FINALES, DOG_FRIENDS, PARK_REGULARS, PARK_PIECES, DOG_STREETS, DOG_NAMES, DOG_COATS, DOG_COMEBACK_AFTER,
    HILL_STREETS, dogRideOffer, dogRideLine,
    BEACH_STREETS, SKY_STREETS, rideWords, dogSignLine, placeWord, dogWalkCount, dogWalkVerb, dogTopLine, dogPlace, placeOf, allStreets, placeStreets, placeFriends, placeOpen, placeFresh, placeCardLine, LOOK_PICK_LINE, lookMapLine, lookPlaceLine, lookSignLine, placeClosedSaid, placeForLine, placeSaid, spotTag, dogPageSaid,
    LOOK_GAMES, APP_ONLY_GAMES, LOOK_WORDS, lookWayBack, lookBackName, lookEverKnown, lookIsNew, lookStarted, lookChild, lookNextKey, lookReviewCount, lookPracticeKeys, lookTablesShort, lookTablesKey,
    lookOpName, lookChooseLine, lookWalkLines, lookPracticeKeyLine, lookPlayKeyLine, lookPickLine, lookPracticeLine, lookDrillLine, lookPlayLine, lookKeySaid,
    LEVEL_WORDS, lookChartLine, lookDiplomaLines, lookDiplomaName, minutesText,
    dogEndLine, dogParkLine, dogMomentLine, nextWalk, walkLabel,
    dogStreet, openStreets, dogGentle, buildStreet, dogRun, normalizeDog, withoutTypedDogName, markWalk, parkPieces, mapParkSpots, nextStreet,
    pawMapUnits, pawMapPlan, pawPlacePlan, trailStripPlan, trailDancePlan, TRAIL_HEDGE, trailHedgeRuns, PAW_GAP_ORDER, PAW_MAP_LINES, pawMapLine, pawNextOpens, pawNextLine, pawPlaceEndLine,
    DOG_LEVELS, DOG_PLACES, DOG_BANNER_MS, normalizeLevel, levelFacts, everLearned, everCount, walkedIn, dogLevel, withLevel, markWalked, levelUps, markLevelsSaid,
    dogOpSaid, dogLevelName, dogLevelLine, dogMapRows, DOG_MORE_TABLES_LINE, dogMoreTablesLine, dogStreetWords, dogStreetLine, dogBannerLines, dogGrewHeading, dogCardLines, dogCardSaid,
    DOG_SPOTS, DOGHOUSE_PIECES, DOGHOUSE_PICKS, dogSpot, spotStreetsLeft, spotOpen, spotRun, doghouseRun, markSpot,
    MEADOW_STOPS, MEADOW_BIG_DIGS, meadowBones, meadowRun, PICNIC_TREATS, picnicFacts, picnicRun,
    HILL_LEDGES, HILL_ROCKS, HILL_FOOTHOLDS, hillFacts, hillRun, newlySure,
    POND_LAP_STROKES, pondSwimmers, pondRun,
    whereKept, footerLead, canPrint, certWords,
    LEO_HOME_HASH, homeRoute, screenPlace, leoHomeLines, LEO_HOME_HOUSES, leoHomeHouses, leoHouseFact, leoHouseName, leoHomeLevel, leoHomeGrownLine, grownupsLead, tablesTitle, settingsWithoutOldPlace,
    SESSION_LIMIT, KNOWN_SECTIONS, normalizeProgress, strictProgress, SESSION_MODES, mergeProgress, randomKey, pkceChallenge, redirectUriFor, googleAuthUrl, readSignInReturn, signInOpen, onThisComputer, sessionActive, tokenUser,
    worksheetsUrl, certFoot, certBorder, MOVE_MAX, toBase64Url, fromBase64Url, readMove, moveHash,
    playtestSummary, summarize, stars, formatMs,
    LOG_LIMIT, LOG_GAMES, TIMING_GAMES, RECALL, GATES, FADING_MAX, BKT, normalizeLog, isLogReadable, logEntry, appendLog, halveLog, observations, practiceDays,
    recallStates, halfLife, forecast, fadingFacts, reviewFacts, classifyMiss, missChance, tailAtLeast, mannWhitneyGreater, isAnchorFact, growthNotes, recallReport
  };
});
