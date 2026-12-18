/*
 * The iPhone and iPad app's own look (Issue #284, plans/284-app-look.md). The app has this from version 2.1; the website
 * never does (tools/build-ios.js, tests/look-split.test.js). It loads before app.js, which reads window.TTG_LOOK once.
 *
 * The look plays no game. app.js makes the same nodes, says the same words, and keeps the same records with it or
 * without it; here those nodes are moved and sized, and look.css paints them. Now it has Walk with Leo, on the streets
 * look-art.js draws, with the sky behind that walk's results; the five side adventures (Issue #286), each with its own ground
 * down to the window's foot; the room a child answers questions in, on the same sizes; Home, the same street close up, with the
 * page for grown-ups on the same sky; Leo's map, the whole neighborhood on one road, with a page for the dog; the pages for
 * Times tables and Division; the page before a round and the page after one, for every game of theirs; what a child has done: the
 * chart, outdoors on its board, and the diplomas and the certificate in frames on Leo's wall; Balloon pop itself, over the street;
 * Memory match, on a line of washing; a round of Word problems, which is Movie night; a puzzle of Secret Squares, which is a house that
 * wakes up; a puzzle of Leo's Dash, where every fact is a long dog asleep in the street; and the two games for two children, each child
 * on a blanket in the park. Every other screen is as it was.
 *
 *   TTG_LOOK.walk({ scene, light })   the look of one walk, or null for a place it does not draw. dogScreen holds it:
 *     scene, dogAt            for walkStage: the parts of the SCENES row drawn here, and how far in the dog stands
 *     arrange(nodes)          lays the card out, before the street is drawn
 *     progress(pct)           how far down the street Leo is, for his face on the bar
 *     panFor(right, width)    how far to slide the street left so a thing that ends at `right` shows
 *     asked()                 a question or an offer is up
 *     offering(up)            an offer's buttons have taken the keyboard, or are about to give it back
 *     signUp(sign)            the sign after the street is up
 *     leave()                 the child left the walk
 *     arrived(parts)          where the walk ended, for the foot of the page after it (see arrived and after, below)
 *   TTG_LOOK.spot(id)       the look of one side adventure, by its id in G.DOG_SPOTS, or null for one it does not draw. Its
 *     screen holds it, and spotKit (app.js) does the telling. arrange, asked, offering, and leave are a walk's, and:
 *     art                     what is behind and under the game, from look-art.js
 *     moved(done, marked)     how many right answers there are now, for the bar; marked(i) says which parts have a dot
 *   TTG_LOOK.room(side, goal, dog)   the room a child answers questions in at rest or against the clock: Practice, Review,
 *                           the Speed test and a diploma's run (Issue #286). holdRoom (app.js)
 *                           holds it. progress, asked, and leave are a walk's, and:
 *     above                   the room, for quizFrame to put between the top row and the question
 *     arrange(nodes)          a walk's, with no stage, no status line and no offer to hand over. A timed run hands over its
 *                             clock and tags as well (clockUp, below), the bar for one question's time (cap), and a line
 *                             that comes with the first miss (note)
 *     next()                  a question is up, maybe with the last correction still over it
 *   TTG_LOOK.learn(side, dog)   the same room for Learn's five steps (Issue #286), held from the first to the last. above, next,
 *                           asked, and leave are a room's, and:
 *     open({ card, head, body, count })   the top row, with a bar in five parts. `body` holds one step's parts at a time
 *     at(i, name)             the step it is at
 *     part(done, total)       how far that step is
 *     step(nodes)             a step with a question: a room's arrange, with the step's own line (opening)
 *     still(nodes)            a step with none (see still, below): a table to read, pairs to match, or a step's end
 *   TTG_LOOK.board(parts)   a page in the same room with no question, an empty Review, or Learn's twelve tables:
 *                           { nodes, up, leave } (see board, below)
 *   TTG_LOOK.balloons(parts)   Balloon pop's round, over the street (Issue #286): { progress, next, leave } (see balloons, below)
 *   TTG_LOOK.tags(parts)       Tag Shuffle's round, the sign over the street and the tags on the lawn (Issue #320): { progress, next, cap, leave } (see tags, below)
 *   TTG_LOOK.clothesline(parts)   Memory match's round and its end, on washing lines: { progress, results, leave } (see clothesline, below)
 *   TTG_LOOK.unbroken(words)   a sentence for a sign, with each fact in it on one line
 *   TTG_LOOK.home(parts)    Home, for leoHomeScreen: { nodes, up, leave } (see home, below)
 *   TTG_LOOK.titled(heading, back, { tag })   a page with no top bar, on the same sky: { head, up, leave } (see titled, below)
 *   TTG_LOOK.map(parts)     Leo's map, for lookMapScreen: { nodes, up, leave, tell } (see map, below)
 *   TTG_LOOK.tables(parts)  a page of Times tables or Division: { nodes, up, leave, picked, again } (see tables, below)
 *   TTG_LOOK.chart(parts)   the chart: { nodes, up, leave } (see chart, below)
 *   TTG_LOOK.wall(parts)    the diplomas: { nodes, up, leave, asks } (see wall, below)
 *   TTG_LOOK.paper(parts)   a certificate, or the page for one that is not earned: { nodes, up, leave } (see paper, below)
 *   TTG_LOOK.before(parts)  the page before a round, or the one that says a game cannot start: as tables (see before, below)
 *   TTG_LOOK.after(parts)   the page after a round: { nodes, up, leave } (see after, below)
 *   TTG_LOOK.movie(parts)   the look of a round of Word problems (see movie, below). wordsScreen holds it:
 *     arrange(nodes)          lays the card out, once it is up
 *     story(parts), solve(was), answered(correct)   a new story; its sentence is checked; its answer is in
 *     leave()                 the round is over, or the child left it
 *   TTG_LOOK.wake(parts)    the look of a puzzle of Secret Squares (see wake, below). squaresScreen holds it:
 *     arrange(nodes)          lays the card out, once it is up
 *     found(n)                how many boxes are found
 *     said(event), asked()    the line about a move has new words; Which squares are left? is answered
 *     ended(parts)            all are found, and the end is in the number keys' place
 *     leave()                 the child left the puzzle
 *   TTG_LOOK.dash(parts)    the look of a puzzle of Leo's Dash (see dash, below). trailScreen holds it:
 *     arrange(nodes)          lays the card out, once it is up
 *     chosen(), drawn(facts), said(event)   a box is chosen; the board has changed; a line was said
 *     runs(from, to, ms)      a step of Leo's, as a promise that is always fulfilled
 *     last(), rides(), paused(on), leave()   the last number is in; the end's words are there; a pause; the puzzle is over, or the child left it
 *   TTG_LOOK.blankets(parts) two children on one screen: Lightning round and Tug of war. { scene, arrange, step, first, fit, leave } (see blankets, below)
 *   TTG_LOOK.pull(dog)       Pull together on the younger side (task 10.4): one sign over the park's strip, the keys under it. { arrange, leave } (see pull, below)
 *   TTG_LOOK.keepsPictureRow(pad)     whether the help picture for Go has a row above `pad` (app.js, pictureFits)
 *
 * The sizes and the road are worked out by pure functions (sizeSteps, sizesAcross, sizesDown, roadPlan, chartSizes,
 * wallSizes, balloonSizes, tagSizes, lineSizes, movieSizes, wakeSizes, dashWindow, dashWords, dashBoard,
 * blanketSizes, readySizes), which the tests run in Node.
 */
"use strict";
(() => {
  // What a place needs, in the units it is drawn in: `up` above the dog's feet, `across` from one side to the other, and
  // `tag`, how many px further from the Map button the small tag hangs, which is for a picture at the bar's end (GOAL) that
  // is wider than the street's tree. On a street it is Leo on a tall climb, and the road ahead (plans/284-app-look.md,
  // decision 5). His feet are 14 above the foot of the strip wherever he is.
  const STREET = { up: 255, across: 490, tag: 0 }, FEET = 14, GOAL = 34;
  // The five side adventures (plans/286-side-adventures.md). The tallest thing in each, and so its `up`: the tray of bones,
  // a dog's leap off the dock, the flag on the roof, a flip and the toss, and the kite at the top. `across` is the same for
  // all but the pond, where the dog whose turn is next stands far out on the dock and has to be whole.
  // `beside` is how far from the middle everything is that grows or floats beside the keys (look-art.js), or 0 for none.
  const ADVENTURES = {
    meadow: { up: 226, across: 436, tag: GOAL, beside: 145 },
    pond: { up: 190, across: 524, tag: GOAL, beside: 178 },
    doghouse: { up: 206, across: 436, tag: GOAL, beside: 145 },
    picnic: { up: 190, across: 436, tag: GOAL, beside: 0 },
    hill: { up: 226, across: 436, tag: GOAL, beside: 0 }
  };
  // Inside the side's own house (plans/286-practice-pages.md), where a child answers questions at rest. `up` is the window
  // on the wall, and `low` Leo on his rug with his crown, which is all there has to be height for: where the window, the
  // shelf, the plant or the door would be cut, or stand behind the board, it is left out (wholePieces). The question is
  // `big` times a walk's and the words `words` times. `frame` is indoors: the sign hangs on the wall in a wooden frame and
  // has no posts, and in a window wider than tall the keys stand on a chest.
  const INSIDE = { up: 156, low: 108, across: 330, tag: 0, big: 1.15, words: 1.2, frame: true };
  // The furniture's boxes as look-art.js draws it: x from the middle of the floor the room shows, y down from the strip's top.
  const PIECES = {
    window: { l: -13, t: 75, r: 77, b: 162 },
    shelf: { l: 87, t: 105, r: 155, b: 201 },
    plant: { l: -162, t: 89, r: -116, b: 169 },
    door: { l: -301, t: 59, r: -225, b: 197 },
    window2: { l: 193, t: 75, r: 283, b: 162 }
  };
  // What stands under a board, or beside it, where there is no question on it. Each has two numbers for an iPhone and an iPad:
  //   most, side   how tall a key is where there is room for it, under the board and beside it
  //   cols         how many keys there are across, in a window taller than wide and in one wider than tall
  //   keys         how wide the keys may be beside the board, and what part of the window, where it is not the number keys' width
  //   floor        beside the board the one key stands on the floor, with Leo over it, and there is no chest
  //   bare         Leo is left out where there is no room for him (decision 10)
  const GROUPS = {
    ways: { cols: [1, 1], most: [60, 75], side: [60, 75] },
    next: { cols: [1, 1], most: [60, 75], side: [60, 75], floor: true },
    tables: { cols: [3, 4], most: [78, 100], side: [96, 150], keys: { phone: 380, tablet: 522, part: 0.46 } },
    pairs: { cols: [2, 4], most: [53, 79], side: [60, 120], keys: { phone: 436, tablet: 622, part: 0.53 }, bare: true }
  };

  /**
   * The ways a table can be set on the board: { cols, fit }, how many columns, and how big its lines are beside their usual size.
   * Division has a times fact under each line, so it is in two columns in any window. Two are read down the first and then
   * down the second. Where nothing fits the page is longer than the window: at the usual text size by as little as can be, and for
   * a child who has set larger text with the lines as big as they were.
   */
  const tableWays = (two) => (two ? [2, 1] : [1, 2]).flatMap((cols) => [1, 0.88, 0.78].map((fit) => ({ cols, fit })));

  const FRAME = { phone: 8, tablet: 10 };   // the wood and the ink line round it, outside the sign's own edge
  const DOG_AT = 0.2;         // how far in Leo stands: less than the website's 28%, for his size, with room for the friend behind
  const TAGS_UNDER = 10;      // how far under the round button a timed run's tags are, where they have a row of their own
  const KEY_LEAST = 44, KEY_SMALL = 48;   // keys shrink to 48 before anything scrolls, and are never under 44 (decision 7)

  /** The street's scale on the website in a window this size (app.css, --k): the look is never smaller. */
  function scaleToday(W, H) {
    if (W / H >= 4 / 3 && W >= 760 && H >= 600) return 0.85;
    if (H <= 720) return 0.5;
    return W >= 720 ? 0.85 : W <= 480 ? 0.62 : 0.75;
  }

  /**
   * What to try in a window, in order, until the page need not scroll: each is the last argument of sizesAcross. An iPad's
   * sizes come first. Then the question gives way, since it is the biggest thing there is and a child who sets large
   * text needs the words more; then the words, a little at a time; and last an iPhone's sizes, for a window hardly
   * bigger than one. The words are held to even sizes, so a bigger text setting may give words a step (2 px) smaller,
   * where it also needs a taller sign, and never more than that.
   */
  function sizeSteps(W, H, text) {
    if (Math.min(W, H) < 600) return [{}];
    const steps = [88, 72, 56].map((most) => ({ most }));
    for (let words = 2 * Math.ceil(13 * text) - 2; words > 16 * text; words -= 2) steps.push({ most: 56, words });
    return [...steps, { small: true }];
  }

  /**
   * The sizes that come from the window's width: where the sign and the keys stand, and how big the words are.
   *   W, H      the window; safe { t, r, b, l } the parts of it a notch, the clock, or the home line covers
   *   text      the child's text size, 1 to 2 (100% to 200%)
   *   lineEm    how wide this walk's widest question is, in its own font size
   *   room      what the place needs (STREET, one of ADVENTURES, or INSIDE)
   *   least     the question's least size in px, or 0: a younger walk's question is never smaller than today's (task 9.1 of
   *             plans/329-pm-look-and-games.md), unless the sign is too narrow for its widest fact on one line
   *   step      from sizeSteps: { most, words } the biggest question and the words' size on an iPad, or { small } for an
   *             iPhone's sizes in a window big enough for an iPad's
   * `wide` (wider than tall) puts the keys on a hedge at the right; otherwise they are on the grass under the street.
   */
  function sizesAcross({ W, H, safe, text, lineEm, room, least = 0 }, { most = 88, words = 26 * text, small = false } = {}) {
    const { big = 1, words: wordier = 1, frame = false, keys = { phone: 290, tablet: 380, part: 0.44 } } = room;
    const phone = small || Math.min(W, H) < 600, wide = W > H;
    const side = phone ? 14 : 28;
    const left = Math.max(side, safe.l + 4), right = Math.max(side, safe.r + 4);
    const round = phone ? 46 : 58;                             // the two round buttons, Quit and Map
    const gap = phone ? (wide ? 8 : 10) : 14;                  // between keys
    const keysW = wide ? Math.min(phone ? keys.phone : keys.tablet, Math.round(W * keys.part)) : Math.min(phone ? W - left - right - 12 : 450, 450);
    const keysX = wide ? W - right - keysW : Math.round((W - keysW) / 2);
    // A frame takes its own width beside the keys. Over them there is margin enough for it.
    const wood = frame && wide ? (phone ? FRAME.phone : FRAME.tablet) : 0;
    const signX = wide ? left + wood : phone ? left : Math.max(left, Math.round(W * 0.1));
    const signW = wide ? keysX - left - (phone ? 30 : 44) - Math.max(0, 2 * wood - 2) : W - signX - (phone ? right : signX);
    const inner = signW - 2 * (phone ? 10 : 16) - 8;           // inside the sign's edge and its own margin
    // The question does not grow with the text, since it is already the biggest thing there is; a long one
    // (99 × 20 = 1980) gives way to the sign's width.
    // A younger walk's floor (least) is today's question, which only the sign's width may take it under (the owner's pick of
    // 2026-12-09: a question wider than the sign is smaller, on one line). With least 0 this is the older walk's size.
    const question = Math.floor(Math.min(Math.max((phone ? (wide ? 42 : 54) : most) * big, Math.ceil(least)), inner / lineEm));   // today's 52.8 is 53, not 52
    // The small tag, "12 to ask back", hangs from near the bar's right end (look.css) and grows to the left: its 7 em, its
    // edge and margins (20), and a little air have to stop short of the Quit button.
    // Larger words give way between 100% and 130% text, all of it by then: the setting makes them bigger still, and they never get smaller.
    const grown = 1 + (wordier - 1) * Math.max(0, Math.min(1, (1.3 - text) / 0.3));
    const tagMost = (W - left - right - 2.45 * round - 26 - room.tag) / 7;
    return {
      phone, wide, left, right, round, gap, keysW, keysX, signX, signW, question,
      words: (phone ? 16 * text : words) * grown, tag: Math.min((phone ? 13.6 : 17) * text, tagMost), keyFont: (phone ? 27 : 36) * Math.min(text, 1.45), offerFont: (phone ? 18 : 30) * Math.min(text, 1.5),
      streetW: wide ? keysX - 18 : W                           // the part of the window the street shows in
    };
  }

  /**
   * Play's number keys on the Plus and Minus side (task 3.3 of plans/329-pm-look-and-games.md, round 2's Part A): how
   * many across, and how big, in the look's key area for the window.
   *   W       the window's width
   *   count   6 or 11 number tiles (levels 5 and 10), or 4 choices (level 20)
   *   today   { h, w }: today's younger key in the same window and text size (tests/fixtures/pm-key-today.json is the
   *           record of them), the floor. A key is never smaller, and never under 44
   *   a       sizesAcross's answer for the window: keysW, keysX, gap, wide
   * Four choices are 2 by 2. Otherwise the keys are six across where six of today's keys, each as wide as the larger of
   * its two sides, and five gaps fit the key area, and else three across (the owner picked three across over four for 11
   * in an upright phone window, and the look's own area for an upright iPad, 2026-12-07). Where today's keys at that
   * count need more than the area, it widens to just what they need and keeps its side: the right of a sideways window,
   * the middle of an upright one (the owner's answer, 2026-12-07: "Widen the area"; the board narrows beside it). The
   * keys share the area's width and are today's height. A number n stands in column n % across, so under three across
   * every number keeps its column from level 5 to level 10.
   */
  function countSizes({ W, count, today }, a) {
    const keyH = Math.max(KEY_LEAST, today.h), floorW = Math.max(KEY_LEAST, today.w), gap = a.gap;
    const across = count === 4 ? 2 : 6 * Math.max(keyH, floorW) + 5 * gap <= a.keysW ? 6 : 3;
    const need = Math.ceil(across * floorW + gap * (across - 1)), areaW = Math.max(a.keysW, need);
    const areaX = areaW === a.keysW ? a.keysX : a.wide ? a.keysX + a.keysW - areaW : Math.round((W - areaW) / 2);
    return { across, rows: Math.ceil(count / across), keyW: (areaW - gap * (across - 1)) / across, keyH, gap, areaW, areaX, widened: areaW - a.keysW };
  }

  /**
   * Play on the Plus and Minus side (task 5.1 of plans/329-pm-look-and-games.md): every size of the page in the green house,
   * from the window, by the rule task 5.0 drew and the owner picked (2026-12-08). The board is made once for the most it
   * shows (the dots, the question and the adding line), so it never grows when the dots come back.
   *   W, H, safe, text   as sizesAcross has them
   *   count              6 or 11 number tiles, or 4 choices
   *   today              { h, w }: today's key in this window and text size, the floor (countSizes)
   *   todayPx            today's question's font size: the question is never smaller, unless it would not fit on one line
   *   lineEm             the widest the question's line is, in ems, with the "?" or with the answer in its place
   * The board gives way first: its dots, down to 60%, until it stands over the room Leo needs at his least size. Past that
   * the page grows and scrolls, with Leo whole (the owner's answer, 2026-12-07). The keys never give way.
   */
  function pmPlaySizes({ W, H, safe, text, count, today, todayPx, lineEm }) {
    const a = sizesAcross({ W, H, safe, text, lineEm: 1, room: INSIDE }, {});
    const { phone, wide, round } = a;
    const keys = countSizes({ W, count, today }, a), lift = 5;   // lift: the ink edge under a key
    const footGap = Math.max(safe.b, 14) + 6, wood = phone ? FRAME.phone : FRAME.tablet;
    let foot = H - footGap, top = foot - keys.rows * (keys.keyH + lift) - (keys.rows - 1) * keys.gap;
    const head = safe.t + (phone ? (wide ? 10 : 4) : 12);
    const signY = Math.ceil(head + Math.max(round + (phone ? 16 : 26), round / 2 + 10 + a.tag * 1.3 + 4 + 6)) + Math.max(0, wood - 2);
    const boardW = wide ? Math.min(a.signW, keys.areaX - a.signX - (phone ? 30 : 44) - wood + 2) : a.signW;
    const least = scaleToday(W, H), leastRoom = least * (INSIDE.low + FEET) + 6;
    const grassLeast = phone ? 14 : 40, grassMost = phone ? 24 : 96;
    let grass = wide ? grassLeast : Math.max(0, Math.round(H - (top - 22)));
    const room0 = (wide ? H - Math.max(safe.b, 8) - 12 : top - 16) - signY;
    const roomLeo = Math.min(room0, H - grass - leastRoom - wood - signY);
    // The question's room across is the board's width less its edge and margin (sizesAcross's inner).
    const roomW = Math.floor(boardW - 2 * (phone ? 10 : 16) - 8);
    let widest = Math.floor(roomW / lineEm);
    const todayFits = todayPx * lineEm <= roomW;
    if (todayFits) widest = Math.max(widest, todayPx);
    const usual = { px: phone ? 50 : 80, cell: phone ? 26 : 38, pad: phone ? 40 : 56 };
    const dotRows = count === 4 ? 4.4 : count === 11 ? 2 : 1;
    const pxAt = (s) => Math.min(widest, Math.max(todayPx, usual.px * s)), cellAt = (s) => Math.round(usual.cell * s);
    const need = (s) => cellAt(s) * dotRows + 6 + pxAt(s) * 1.75 + usual.pad;   // dots, the question, the adding line
    let k = 1;
    while (k > 0.6 + 1e-9 && need(k) > roomLeo) k -= 0.02;
    k = Math.max(0.6, k);
    const grows = need(k) > roomLeo + 0.5;
    if (grows) k = 0.6;
    const px = pxAt(k), cell = cellAt(k), boardH = need(k), signEnd = signY + boardH + wood;
    let pageH = H;
    if (wide) {
      grass = Math.max(grassLeast, Math.min(grassMost, Math.floor(H - signEnd - leastRoom)));
      pageH = Math.ceil(Math.max(H, foot + footGap, signEnd + leastRoom + grass));
    } else if (grows) {
      pageH = Math.ceil(Math.max(H, signEnd + leastRoom + grass));
      top += pageH - H;
      foot += pageH - H;
    }
    const streetW = wide && keys.widened ? Math.max(0, keys.areaX - 18) : a.streetW;
    const scale = Math.max(least, Math.min(streetW / INSIDE.across, (pageH - grass - signEnd - 6) / (INSIDE.up + FEET)));
    return Object.assign({}, keys, { phone, wide, top, foot, signX: a.signX, signY, boardW, boardH, signEnd, px, cell, dots: k, todayFits, grass, pageH, streetW, scale });
  }

  /**
   * The younger walk's keys (task 9.1 of plans/329-pm-look-and-games.md, as task 9.0 drew them and the owner picked on
   * 2026-12-09): where the look's keypad stands, three across from the foot of its key area up, number tiles 0 to 5 at level 5
   * and 0 to 10 at level 10, and four keys two by two at level 20, as today. The area is sizesDown's four rows, so the keys'
   * foot and width stay put from one level to the next (the design review of task 9.0).
   *   W, safe     the window and what the device covers
   *   count       6 or 11 number tiles, or 4 choices
   *   today       { w, h }: today's younger key in this window and text size. No key is smaller, nor under 44
   *   a, s        sizesAcross's and sizesDown's answers for the window
   *   sign        { right, bottom }: where the sign ends
   * Each key is today's or the look's, whichever is larger. A row wider than the area (today's keys are wider than the look's
   * slots on every window held sideways) keeps 12 from the window's right edge and reaches left past the hedge's edge; where
   * that would meet the sign, the keys start under it instead. Rows that do not fit the area start at its top and the page
   * grows, so they never stand over the street and Leo. Returns { across, rows, keyW, keyH, gap, x, y, rowW, foot, pageH }.
   */
  function pmWalkKeys({ W, safe, count, today }, a, s, sign) {
    const across = count === 4 ? 2 : 3, rows = Math.ceil(count / across), gap = a.gap;
    const keyH = Math.max(KEY_LEAST, s.key, today.h);
    const keyW = Math.max(KEY_LEAST, today.w, (a.keysW - gap * (across - 1)) / across);
    const rowW = across * keyW + (across - 1) * gap;
    const x = Math.min(a.keysX + (a.keysW - rowW) / 2, W - safe.r - 12 - rowW);
    const area = 4 * s.key + 3 * gap, need = rows * keyH + (rows - 1) * gap;
    let y = need <= area + 0.5 ? s.keysY + area - need : s.keysY;
    if (x < sign.right + 8 && y < sign.bottom + 8) y = sign.bottom + gap;
    const foot = y + need;
    return { across, rows, keyW, keyH, gap, x, y, rowW, foot, pageH: Math.max(s.pageH, Math.ceil(foot + Math.max(safe.b, 14) + 6)) };
  }

  /** Whether what grows beside the keys is clear of them, so that nothing is half behind one. It is so on a tablet held upright, until large text makes the place small. */
  const keysClear = (across, scale, room) => !across.wide && across.keysW / 2 <= (room.beside || 0) * scale;

  /**
   * The sizes that come from the window's height, once the sign's words have been measured at the sizes above.
   *   signH     how tall the sign is; picture whether the keys may have a row for the help picture, `pictureH` tall
   *   room      what the place needs, as above. `low` is how much of its `up` there has to be height for: all of it, where
   *             the room does not say. `up` still says how big things are drawn where there is height for them
   *   below     whether the small tags have a row of their own under the round button (a timed run's two, at large text)
   *   rows      how many rows of keys the key area holds: 4, the number keypad's, unless told otherwise. A younger walk's keys
   *             stand in this area from its foot up (task 9.1 of plans/329-pm-look-and-games.md)
   *   keyLeast  the least a key may be, or 0: a younger walk's keys are never smaller than today's in this window and text
   *             size. A key this tall that no longer fits makes the page longer, as anything else that does not fit does
   * The keys give way first, from their full height to 48. If Leo would still be smaller than the website draws him, the
   * page is made taller than the window and scrolls (pageH), and nothing is cut off.
   */
  function sizesDown({ W, H, safe, signH, pictureH, room, below = false, rows = 4, keyLeast = 0 }, across) {
    const { phone, wide, round, gap, streetW } = across;
    const top = safe.t + (phone ? (wide ? 10 : 4) : 12);
    // The gap over the sign holds the small tag, "2 to ask back", which hangs from 10 px under the middle of the bar.
    const { low = room.up, frame = false } = room, wood = frame ? (phone ? FRAME.phone : FRAME.tablet) : 0;
    const signY = Math.ceil(top + Math.max(round + (phone ? 16 : 26), (below ? round + TAGS_UNDER : round / 2 + 10) + across.tag * 1.3 + 4 + 6)) + Math.max(0, wood - 2);
    const signEnd = signY + signH + wood;
    const foot = Math.max(safe.b, 14) + 6;                     // under the last key, clear of the home line
    const least = scaleToday(W, H), most = streetW / room.across;
    const roomFor = (k) => k * (room.up + FEET) + 6, leastRoom = least * (low + FEET) + 6;
    const padH = (key, picture) => rows * key + (rows - 1) * gap + (picture ? pictureH + gap : 0);
    if (wide) {
      // The grass is only a strip under the road here, so most of it gives way before anything a child reads does.
      const keysY = signY + (phone ? 14 : 24), grass = Math.max(phone ? 14 : 40, Math.min(phone ? 24 : 96, Math.floor(H - signEnd - leastRoom)));
      const left = (key) => H - keysY - foot - padH(key, true);
      const picture = pictureH > 0 && left(KEY_SMALL) >= 0;
      const key = Math.max(KEY_LEAST, keyLeast, Math.floor((H - keysY - foot - padH(0, picture)) / rows));
      const pageH = Math.ceil(Math.max(H, keysY + padH(key, picture) + foot, signEnd + leastRoom + grass));
      const scale = Math.max(least, Math.min(most, (pageH - grass - signEnd - 6) / (room.up + FEET)));
      return { top, signY, signEnd, keysY, key, grass, picture, pageH, scale };
    }
    const grassFor = (key, picture) => 22 + padH(key, picture) + foot;
    const scaleFor = (key, picture, up = room.up) => Math.min(most, (H - grassFor(key, picture) - signEnd - 6) / (up + FEET));
    let key = Math.max(phone ? 56 : 78, keyLeast);
    // The picture only takes room nothing else wants: with it the street is as big as without it. Indoors it is worth a
    // smaller Leo, since nothing happens to him there, and it is in Practice that a child learns to press Go.
    const picture = pictureH > 0 && scaleFor(key, true) >= (frame ? least : Math.max(least, scaleFor(key, false)));
    // Leo as big as the width allows, or keys at their full size: the keys come first, down to the website's own Leo.
    while (key > Math.max(KEY_SMALL, keyLeast) && scaleFor(key, picture, low) < least) key -= 1;
    // A window much taller than it is wide (an iPad's narrow ones) has sky to spare over the tallest climb. Some of it
    // goes to the keys, so the sign is not on posts half the window long.
    const spare = H - grassFor(key, picture) - signEnd - roomFor(most) - 120;
    if (spare > 0) key = Math.max(keyLeast, Math.min(84, key + Math.floor(spare / 8)));
    const grass = grassFor(key, picture);
    const pageH = Math.ceil(Math.max(H, signEnd + leastRoom + grass));
    const scale = Math.max(least, Math.min(most, (pageH - grass - signEnd - 6) / (room.up + FEET)));
    return { top, signY, signEnd, keysY: pageH - grass + 22, key, grass, picture, pageH, scale };
  }

  /**
   * The sizes of a page in the room with no question on its board: words, and a few big keys (plans/286-practice-pages.md,
   * decisions 12 to 18). It stands as a question page does, so going from one to the other moves nothing that both have.
   *   boardH    how tall the board is, measured at `across`'s sizes; rows how many rows of keys there are
   *   most      a key's height where there is room for it. They give way to `fewest` before the page scrolls
   *   floor, bare   as GROUPS has them
   * `leo` is whether he is there, and `streetX` where the part of the floor he is on starts.
   */
  function boardSizes({ W, H, safe, boardH, rows, most, fewest = KEY_SMALL, floor: onFloor = false, bare = false }, across) {
    const { phone, wide, round, gap, streetW } = across, { up, low } = INSIDE, wood = phone ? FRAME.phone : FRAME.tablet;
    const top = safe.t + (phone ? (wide ? 10 : 4) : 12);
    // The gap over the board holds the bar's tag, as sizesDown's does.
    const signY = Math.ceil(top + Math.max(round + (phone ? 16 : 26), round / 2 + 20 + across.tag * 1.3)) + wood - 2, signEnd = signY + boardH + wood;
    const foot = Math.max(safe.b, 14) + 6, least = scaleToday(W, H), leastRoom = least * (low + FEET) + 6;
    const keysH = (key) => rows * key + (rows - 1) * gap;
    if (wide && onFloor) {
      // The board may take the window's whole height, since Leo is beside it and not under it. The key is at the end of a page that scrolls: what is on the board is read first.
      const key = Math.max(most, fewest), grass = 22 + keysH(key) + foot, from = top + round + 6, pageH = Math.ceil(Math.max(H, signEnd + foot, from + leastRoom + grass)), streetX = across.signX + across.signW + wood + 6;
      return { top, signY, signEnd, keysY: pageH - foot - keysH(key), key, grass, pageH, leo: true, streetX, clearOf: from, scale: Math.max(least, Math.min((W - streetX) / INSIDE.across, (pageH - grass - from - 6) / (up + FEET))) };
    }
    const floorFor = (key) => 22 + keysH(key) + foot;
    // At the right the keys stand on a chest that is as tall as they are, and over them there is only the wall.
    const fits = (key) => (wide ? signY + keysH(key) + foot : signEnd + (bare ? 0 : leastRoom) + floorFor(key)) <= H;
    let key = Math.max(most, fewest);
    while (key > fewest && !fits(key)) key -= 1;
    const grass = wide ? Math.max(phone ? 14 : 40, Math.min(phone ? 24 : 96, Math.floor(H - signEnd - leastRoom))) : floorFor(key);
    const pageH = Math.ceil(Math.max(H, signEnd + (bare && !wide ? 0 : leastRoom) + grass, wide ? signY + keysH(key) + foot : 0));
    const scale = Math.max(least, Math.min(streetW / INSIDE.across, (pageH - grass - signEnd - 6) / (up + FEET)));
    // Where a long board at large text makes the page taller than the window, the keys beside it stay in the window, on a taller chest.
    const keysY = wide ? Math.max(signY, H - foot - keysH(key)) : pageH - foot - keysH(key);
    return { top, signY, signEnd, keysY, key, grass, pageH, leo: pageH - grass - signEnd >= leastRoom - 0.5, streetX: 0, clearOf: signEnd, scale };
  }

  /**
   * The furniture that stands whole in the part of the wall the room shows: [its names], in PIECES' order. Each is left out
   * where the edge of the window, the chest or the top row's board would cut it (plans/286-practice-pages.md, decision 10).
   *   streetW     how wide the floor is that shows; scale, pageH, grass and signEnd as sizesDown gives them
   */
  function wholePieces({ streetW, scale, pageH, grass, signEnd }) {
    const down = (y) => pageH - grass - (240 - y) * scale, across = (x) => streetW / 2 + x * scale;
    return Object.keys(PIECES).filter((name) => { const p = PIECES[name]; return across(p.l) >= 2 && across(p.r) <= streetW - 2 && down(p.t) >= signEnd + 2; });
  }

  // Leo's map (Issue #286, plans/286-leos-map.md). The kerb is the white edge and the ink line on each side of the road, and
  // TUCK how far of it is under a name plate's edge, so that a house stands on the road and not near it.
  const KERB = 6, TUCK = 4, PLATE_EDGE = 5;   // PLATE_EDGE: the ink edge under a plate
  const DOG_TALL = 0.7, DOG_LEAST = 44;       // his drawing is 100 by 70 (app.js, dogMarkup)
  const FLYING = 1.58;                        // and 100 by 158 in his balloon, which hangs over that box

  /**
   * What he covers, drawn `w` wide and `tall` times as tall with the corner of it all at `x`, `y`: one box, or in his balloon
   * two. The balloon is narrower than he is, and nearer his tail. His basket and his crown are in the lower one.
   */
  function dogBoxes(x, y, w, tall, left) {
    const b = y + w * tall, whole = { l: x, t: y, r: x + w, b };
    if (tall <= 1) return [whole];
    const [from, to] = left ? [0.29, 0.91] : [0.09, 0.71];
    return [{ ...whole, t: b - w * 0.82 }, { l: x + w * from, t: y, r: x + w * to, b: b - w * 0.82 }];
  }

  /** Whether two boxes { l, t, r, b } overlap. */
  const overlap = (p, q) => p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b;

  /**
   * The road through a map's houses, worked out from where the page put them. Everything is in px inside the land, the
   * box the houses stand in.
   *   W, H     the land's size
   *   shape    "up": a climb from the lawn to the hills, with the houses left and right in turn (a window taller than
   *            wide). "across": from edge to edge, with the houses over and under it in turn (an iPad on its side).
   *            "row": straight, in front of one row of houses (an iPhone on its side).
   *   houses   in the streets' order, any number: { plate, top, star }, the box of the name plate, where the house's
   *            roof starts, and the box of its stars or null
   *   next     which one the dog stands at, or -1 when the next walk is at a later place: then he is at the road's far end
   *   dogW     how wide to draw him where there is room
   *   keep     more boxes he may not stand on
   *   end      a later place's road stops where its walks do (step 2 of plans/284-app-look.md): the box of that sign, or
   *            null where the road goes on off the land, as the neighborhood's does
   *   tall     how tall he is for his width. In his balloon (FLYING) he is taller than he is wide
   * Returns `thick` (the road without its kerb), `points` (its middle, one for each house and one past each end) and `d`
   * (the same as a path), `dog` ({ x, y, w, left }, facing left or right, or null where there is no room for him at all:
   * the yellow plate says what he says), and `trees` ({ x, y, k }) for wide land beside the houses. `x`, `y` is the corner
   * of the dog himself: his balloon is over it.
   */
  function roadPlan({ W, H, shape, houses, next = -1, dogW = 80, keep = [], end = null, tall = DOG_TALL }) {
    const up = shape === "up", mid = W / 2, plates = houses.map((h) => h.plate), onLeft = (p) => (p.l + p.r) / 2 < mid;
    // A climbing road is as wide as the land asks for, or as the plates on its two sides leave: large text widens them.
    const between = Math.min(...plates.filter((p) => !onLeft(p)).map((p) => p.l)) - Math.max(...plates.filter(onLeft).map((p) => p.r));
    // Beside one column of names the road has only the edge of the land, and a place's keeps to it.
    const column = Boolean(end && up && !plates.some(onLeft));
    const edge = column ? Math.min(end.l, ...plates.map((p) => p.l)) + TUCK - 2 * KERB - 1 : Infinity;
    const thick = shape === "row" ? 26 : shape === "across" ? 46 : Math.max(20, Math.min(48, Math.max(26, Math.min(W, H) * 0.075), between - 2 * (KERB - TUCK), edge));
    const half = thick / 2 + KERB;
    let points;
    if (up) {
      // Past each plate on its side of the land, as near as the plates across from it leave room for.
      points = plates.map((p) => {
        const beside = plates.filter((q) => q.t < p.b + half && p.t < q.b + half);
        const from = Math.max(...beside.filter(onLeft).map((q) => q.r), -Infinity) + half - TUCK, to = Math.min(...beside.filter((q) => !onLeft(q)).map((q) => q.l), Infinity) - half + TUCK;
        return [from > to ? (from + to) / 2 : onLeft(p) ? from : to, (p.t + p.b) / 2];
      });
      points = [[mid + (points[0][0] - mid) * 0.2, H + 30], ...points, [mid, -thick]];   // behind the lawn, and behind the middle place's key
    } else if (shape === "across") {
      // Between the two rows of houses: just under the plates over it, and just over the roofs below it.
      points = houses.map((h, i) => [(h.plate.l + h.plate.r) / 2, i % 2 ? h.top - half - 4 : h.plate.b + PLATE_EDGE + half + 4]);
      const level = points.reduce((sum, p) => sum + p[1], 0) / points.length;
      points = [[-30, level], ...points, [W + 30, level]];
    } else {
      const y = H - half - 12;   // the lawn's top edge is drawn over the last 12
      points = [[-30, y], ...plates.map((p) => [(p.l + p.r) / 2, y]), [W + 30, y]];
    }
    if (end) {
      const [, y] = points[points.length - 2], middle = (end.l + end.r) / 2, level = (end.t + end.b) / 2;
      let stop = [middle, end.b + half + 4];                              // it comes up under the end's sign
      if (shape === "across") stop = [end.l + TUCK - half, level];        // or runs into its side
      else if (!up) stop = [middle, y];                                   // or stops in front of it
      else if (column) {
        // In the one column of the largest text the road goes straight up beside all the names: a bend would be under one.
        // It stops beside the end's sign where that is as wide as they are, and under it where it is wider.
        const x = Math.min(...points.slice(1, -1).map((p) => p[0]));
        for (const p of points) p[0] = x;
        stop = [x, x + half <= end.l + TUCK + 1 ? level : end.b + half + 4];
      }
      if (up) points[0][1] = H - 4;   // its round end is behind the ground's top edge, and not so far down that it comes out under it
      points[points.length - 1] = stop;
    }
    // Each stretch leaves one point and reaches the next going straight up (or straight across), so it turns once.
    const d = points.map(([x, y], i) => {
      if (!i) return "M" + x.toFixed(1) + " " + y.toFixed(1);
      const [x0, y0] = points[i - 1], mx = (x0 + x) / 2, my = (y0 + y) / 2;
      return "C" + (up ? [x0, my, x, my, x, y] : [mx, y0, mx, y, x, y]).map((n) => n.toFixed(1)).join(" ");
    }).join("");

    // The dog: beside the plate on the road's side, with his feet level with its foot, or on the road under or over the
    // house. Where that would cover a name or a star he is moved a little at a time, and then drawn smaller.
    const covered = [...plates.map((p) => ({ l: p.l, t: p.t, r: p.r, b: p.b + PLATE_EDGE })), ...houses.map((h) => h.star).filter(Boolean), ...keep, ...(end ? [end] : [])];
    const at = next < 0 ? points[points.length - 1] : points[next + 1], plate = plates[next], left = Boolean(up && plate && onLeft(plate));
    // Sideways there is no room on the road for a balloon, so his is where the next street's own was: on its name, or on
    // the stars over that. He is drawn smaller there before he is moved aside, and the balloon's top may be in the sky over the land.
    const instead = !up && tall > 1 && Boolean(plate), roof = instead ? -30 : 0;
    const stands = (w) => {
      const h = w * tall;
      if (instead) return [(plate.l + plate.r - w) / 2, (houses[next].star || plate).t - 1 - h];
      if (!up) return [next < 0 ? W - w - 8 : at[0] - w / 2, (next < 0 ? points[points.length - 2][1] : at[1]) + thick / 2 - h];
      if (next < 0) return [at[0] - w / 2, 6];
      return [left ? plate.r + 5 : plate.l - w - 5, plate.b + PLATE_EDGE - h];
    };
    let dog = null;
    for (const [size, above] of [[1], [0.85], [0.7], [0.55], ...(instead ? [[0.4]] : [[1, true], [0.7, true], [0.55, true]])]) {
      const w = Math.max(DOG_LEAST, dogW * size), h = w * tall, [x0, y0] = stands(w);
      // Last of all he may stand over the plate, beside the house on it: a window so narrow has no room beside the plates.
      const moves = [];
      for (let i = instead ? -1 : -12; i <= (instead ? 1 : 12); i++) for (let j = above ? -20 : -4; j <= 4; j++) moves.push([i * 8, j * 6]);
      moves.sort((p, q) => Math.hypot(...p) - Math.hypot(...q));
      const move = moves.find(([dx, dy]) => {
        const box = { l: x0 + dx, t: y0 + dy, r: x0 + dx + w, b: y0 + dy + h };
        return box.l >= 2 && box.r <= W - 2 && box.t >= roof && box.b <= H - 6 && !dogBoxes(box.l, box.t, w, tall, left).some((part) => covered.some((c) => overlap(part, c)));
      });
      if (move) { dog = { x: x0 + move[0], y: y0 + move[1] + w * (tall - DOG_TALL), w, left }; break; }
    }
    const trees = !up ? [] : houses.map((h) => {
      const k = 0.8, room = onLeft(h.plate) ? h.plate.l : W - h.plate.r;
      const x = onLeft(h.plate) ? room / 2 : W - room / 2, y = h.plate.b - 14, box = { l: x - 36 * k, t: y - 122 * k, r: x + 36 * k, b: y };
      return room >= 80 * k + 8 && !covered.some((c) => overlap(box, c)) ? { x, y, k } : null;
    }).filter(Boolean);
    return { thick, points, d, dog, trees };
  }

  // The chart and Leo's wall (Issue #286, plans/286-progress-pages.md). Sizes are the approved drawings' own.
  const DIGIT = 0.605, CLOSE = 0.055;   // how wide one bold figure of Andika is, in its font size, and how much nearer each may stand to the next
  const NUMBER_LEAST = 13;             // a tile's number, in px at the usual text size: under it the board slides instead

  /** The column at the left on a device's side, where the sign stands still. */
  const COLUMN = (phone) => (phone ? 232 : 320);

  /** Whether a window has an iPhone's sizes, and how far the page's two sides are from its edges: clear of a notch, and `least` where there is none. */
  function sides({ W, H, safe }, phone, tablet) {
    const small = Math.min(W, H) < 600, least = small ? phone : tablet;
    return { phone: small, left: Math.max(least, safe.l + 8), right: Math.max(least, safe.r + 8) };
  }

  /**
   * The chart's board: where the sign stands, and how big a tile is (decisions 10 and 11).
   *   W, H, safe, text   as above
   *   cols, digits       how many columns there are, and the figures in the biggest number
   *   tall               what was measured: `all` and `part`, how far down the window the left column reaches with the key to
   *                      the levels in it and without, and `sign`, how far down the held sign does. Infinity where its
   *                      words do not fit across.
   * Returns
   *   place     "left": the buttons, the sign and the key to the levels stand still at the left, and the board is at the
   *             right. "left part": the same with the key under the board. "over": all in one column, with the sign held at
   *             the top. "over line": the same with only the sign's line held.
   *   column    the left column's width, or 0; `between`, what is between it and the board
   *   tile, height, row, number, gap, head   a tile's width and height, the width of the column of row numbers, the number's size,
   *             what is between two tiles, and the height of the row of column numbers
   *   close     whether the figures stand nearer to each other, which they do only where that makes the number bigger
   *   inner     the width the tiles have, inside the board's edge; `slides`, whether they are wider than that
   */
  function chartSizes({ W, H, safe, text, cols, digits, tall }) {
    const foot = Math.max(safe.b, 8), held = { over: tall.sign > H / 3 ? "over line" : "over" };
    const over = board(held.over);
    if (W <= H) return over;
    for (const [place, need] of [["left", tall.all], ["left part", tall.part]]) {
      if (need + foot > H) continue;
      const left = board(place);
      if (!left.slides) return left;   // every column in sight is worth more than the sign at the side
    }
    return over;

    function board(place) {
      const beside = place.startsWith("left"), { phone, left, right } = sides({ W, H, safe }, beside ? 14 : 8, beside ? 30 : 40);
      const column = beside ? COLUMN(phone) : 0, between = beside ? (phone ? 14 : 30) : 0;
      const gap = phone ? (cols > 10 ? 2 : 2.5) : 5, edge = phone ? 1.5 : 2, frame = phone ? 18 : 24;   // a tile's own edge; the board's edge and margin, both sides
      const room = W - left - right - column - between - frame;
      const across = (tile) => Math.min((tile - 2 * edge) / (digits * DIGIT), (phone ? 17 : 25) * text);
      let tile = Math.min((room - (cols + 2) * gap) / (cols + 1), phone ? 60 : 92), row = tile, inner = tile * (cols + 1) + (cols + 2) * gap;
      let number = across(tile), close = false, slides = false;
      if (number < (phone ? 17 : 25) * text) {
        const nearer = Math.min((tile - 2 * edge) / (digits * DIGIT - (digits - 1) * CLOSE), (phone ? 17 : 25) * text);
        close = nearer > number;
        number = nearer;
      }
      number = Math.floor(number * 10) / 10;
      if (number < NUMBER_LEAST * text) {
        // Too small to read, so the tiles are big enough to press and slide under the finger. Half a tile at the edge shows
        // that there is more.
        slides = true;
        close = false;
        inner = room;
        number = (phone ? 15 : 20) * text;
        row = Math.max(36, Math.ceil(2 * DIGIT * (number + 1) + 8));
        tile = Math.max(KEY_LEAST, Math.ceil(digits * DIGIT * number + 2 * edge + 6));
        const shown = Math.floor((room - row - 2 * gap) / (tile + gap) - 0.5) + 0.5;
        if (shown >= 1.5 && shown < cols) tile = (room - row - 2 * gap) / shown - gap;
        // The row's own numbers are narrower than these tiles, so now and then every column has room after all.
        const all = (room - row - (cols + 2) * gap) / cols;
        if (all >= tile) { slides = false; tile = all; }
      }
      // Twelve rows share the height that what is over and under the board leaves; a number keeps its own room in any case.
      const high = H - safe.t - safe.b, share = (others, least, most) => Math.max(least, Math.min(most, (high - others) / 12 - gap));
      const usual = phone ? (beside ? 40 : share(261, 36, 44)) : beside ? share(92, 44, 60) : share(404, 48, 64);
      const height = Math.max(usual, slides ? KEY_LEAST : 0, Math.ceil(number * 1.5));
      return { place, phone, left, right, column, between, gap, tile, height, row, number, close, inner, slides, head: Math.max(phone ? 24 : 34, Math.ceil((number + 1) * 1.35)) };
    }
  }

  /**
   * Leo's wall (decisions 16 to 24): how wide a frame is for each way the four can hang, and the certificate's paper.
   *   ways     in the order they are tried: { name, frame }, "four" in a row on a device's side, "two" by two upright, "one"
   *            under another. The first whose words fit is the one.
   *   left, right   what is at the wall's two sides; `gap`, between two frames
   *   floor    how much of the window the floor has, under the wall
   *   column   on a device's side the certificate's buttons and sign stand in a column this wide, with the paper at the right,
   *            `between` further on. 0 where they are over the paper: upright, and in a window with too little room at the side
   *   paper, font   the paper's width, and the size its words go by. Its height is its words', and at least letter paper's.
   */
  function wallSizes({ W, H, safe, text }) {
    const wide = W > H, { phone, left, right } = sides({ W, H, safe }, wide ? 14 : 20, wide ? 30 : Math.min(80, Math.round(W * 0.0976)));
    const gap = wide || phone ? 22 : 70, most = phone ? 240 : 320, across = W - left - right;
    const frame = (n, between) => Math.floor(Math.min(most, (across - (n - 1) * between) / n));
    const ways = [...(wide ? [{ name: "four", frame: frame(4, 22) }] : []), { name: "two", frame: frame(2, gap) }, { name: "one", frame: Math.floor(Math.min(most * 1.35, across - 28)) }];
    // The paper is inside its frame's wood. On an iPad all of it is in sight. On an iPhone that would make its words too small,
    // so there it is as wide as there is room for.
    const wood = phone ? 30 : 46, sheet = (others) => (H - safe.t - safe.b - others) / (9.25 / 7.5);
    const side = COLUMN(phone), between = phone ? 14 : 30, beside = wide && across - side - between - wood >= 300;
    const room = beside ? across - side - between - wood : W - safe.l - safe.r - 30 - wood;
    const paper = Math.floor(Math.min(room, phone ? (beside ? 360 : 420) : Math.max(360, Math.min(beside ? room : W * 0.695, sheet(beside ? 100 : 433)))));
    return { phone, wide, left, right, gap, ways, column: beside ? side : 0, between: beside ? between : 0, floor: phone ? 118 : 176, paper, font: Math.round(Math.max(13, paper * (phone ? 0.0403 : 0.036)) * text * 10) / 10 };
  }

  // Balloon pop. ROOFS: how far the chimneys are over Leo's feet, in the street's units. BALLOON: a balloon's height is this much of its width (app.css).
  // RESTS: how far down its air each balloon comes to rest, so the four are not in a row.
  const ROOFS = 154, BALLOON = 1.2, RESTS = [0.33, 1, 0.07, 0.67];

  /**
   * The sizes of a round of Balloon pop (plans/286-four-games.md, decisions 7 to 10): the street at the window's foot, the sign
   * under the top row, and all the sky between them for the balloons.
   *   W, H, safe, text, lineEm   as for sizesAcross
   *   floats   whether the balloons race a clock (Steady and Quick). Then each is whole, in front of the houses, from its first
   *            moment; in Calm it comes up from behind them
   *   keys     how many round buttons are in the top row: 2 with Pause
   *   tags     how many letters the small tags under the bar have between them, and between how many
   *   signTall(sizes)   how tall the sign is at these sizes, measured on the page (or, in a test, worked out)
   * Where the window is too low for all of it, the balloons come further down over the street, then get smaller, and then the
   * page is made taller than the window and scrolls (pageH). `front` is whether they are in front of the houses.
   */
  function balloonSizes({ W, H, safe, text, lineEm, floats, keys, tags }, signTall) {
    const { phone, wide, left, right, round, words, signW: upright } = sizesAcross({ W, H, safe, text, lineEm, room: STREET }, Math.min(W, H) < 600 ? {} : { words: 26 * Math.min(text, 1.7) });
    const across = W - left - right, top = safe.t + (phone ? (wide ? 10 : 4) : 12);
    // The tags hang from the bar side by side, so they are no wider than it. On an iPhone on its side they are no taller than the gap there is for them.
    const bar = across - keys * round * 1.45;
    const tag = Math.min((phone ? 13.6 : 17) * text, (bar - 34 - 26 * tags.count) / (0.62 * tags.letters), wide && phone ? 18 : Infinity);
    const signW = wide ? Math.min(across, (phone ? 400 : 620) * Math.max(1, text / 1.25)) : upright, signX = left + (across - signW) / 2;
    const question = Math.floor(Math.min(phone ? (wide ? 38 : 54) : 84, (signW - 2 * (phone ? 10 : 16) - 8) / lineEm));
    const signY = Math.ceil(top + Math.max(round + (phone ? (wide ? 8 : 18) : 30), round / 2 + 10 + tag * 1.3 + 8));
    const on = { phone, wide, left, right, round, top, tag, words, question, signX, signW, signY }, signH = signTall(on), signEnd = signY + signH;

    // The street is as big as it is on the owner's drawings, and smaller in a window lower than theirs.
    const scale = (wide ? (phone ? 0.5 : 1.15) : phone ? 0.86 : 1.62) * Math.min(1, H / (wide ? (phone ? 340 : 740) : phone ? 660 : 1000));
    const foot = Math.max(safe.b + 6, wide ? (phone ? 22 : 40) : phone ? 70 : 96);
    const two = text >= 1.6 && W < 600, rows = two ? 2 : 1, gap = phone ? 12 : 18;
    const skyW = Math.min(across + 16, W - 2 * Math.max(safe.l, safe.r) - 4, wide ? (phone ? 560 : 860) : 900), skyX = left + (across - skyW) / 2;
    const col = skyW / (two ? 2 : 4), most = Math.min(col - (phone ? 6 : 22), two ? 128 : wide ? (phone ? 88 : 150) : 168), least = Math.min(most, two ? 84 : phone ? 62 : 100);

    let pageH = H, balloon = most;
    const feet = () => pageH - foot - FEET * scale, roofs = () => feet() - ROOFS * scale;
    // What a balloon needs of its lane: air over it for the ring round it, itself, and, where it races a clock, some way to rise.
    const need = (w) => rows * (gap + BALLOON * w + 6 + (floats ? (phone ? 34 : 60) : 0));
    // Behind the houses only where a balloon at rest has its whole number over them.
    const front = floats || two || signEnd + gap + 0.8 * BALLOON * most > roofs();
    let end = feet() - (front ? 46 : 30) * scale;
    if (front) {
      end = Math.min(feet(), Math.max(end, signEnd + need(most)));
      while (balloon > least && signEnd + need(balloon) > end) balloon -= 1;
      const over = Math.ceil(signEnd + need(balloon) - end);
      if (over > 0) { pageH += over; end += over; }
    }
    const lane = (end - signEnd) / rows, tall = BALLOON * balloon;
    // Never as far down as where a balloon starts: app.js would take that for a lane with no way to rise, and leave it there (balloonWidget, rise).
    const air = Math.max(0, Math.min(0.3 * lane, front ? lane - gap - tall - 6 - 10 : roofs() - signEnd - gap - 0.8 * tall));
    return Object.assign(on, {
      signH, signEnd, pageH, scale, foot, feet: feet(), roofs: roofs(), front, two, skyX, skyW, skyH: end - signEnd, lane, col, balloon,
      rests: RESTS.map((part) => gap + part * air),
      // The number grows with the text as far as the balloon holds three figures of it, and where an answer has four, four.
      font: Math.min((two ? 2.6 : phone ? (wide ? 1.7 : 1.9) : 3.2) * 16 * (two ? 1 : Math.min(text, 1.25)), (balloon - 14) / (3 * DIGIT)), longFont: Math.min((two ? 2 : phone ? 1.5 : 2.6) * 16, (balloon - 12) / (4 * DIGIT))
    });
  }

  /**
   * The sizes of a round of Balloons on the Plus and Minus side (task 6.1 of plans/329-pm-look-and-games.md), by the rule
   * the owner's drawings of round 2 set (plans/329-pm-look-and-games/source/draw-rounds.js, pmBalloons): balloonSizes'
   * street, with no clock to race, and a sign that holds the question and its adding line and no line of words.
   *   W, H, safe, text   as balloonSizes has them
   *   lineEm      the widest question's line, with its answer, in ems
   *   addEm       the widest adding line ("4 + 3 = 7", the answer first), in ems; 0 where the round has no take-away
   *   todayPx     the question's font size on the website's page in this window and text size: the question is never smaller,
   *               unless it would not fit on one line
   *   signTall(on)  how tall the sign is at these sizes, measured on the page (or, in a test, worked out)
   * The question is as large as the look's Balloon pop draws it (54 on an upright phone, 38 on its side, 84 on an iPad) or
   * today's rounded up, whichever is larger, and smaller only where the sign's inside is too narrow for the widest
   * question on one line. The adding line goes beside the question at half its size where the window is on its side
   * and the two fit side by side across the sign (it then adds nothing to the sign's height), and else under it at 0.6 of
   * it. Its room is kept at every question, shown or not, and the sign is made once for the widest, so nothing moves
   * between questions or after a miss. Returns balloonSizes' answer and `addPx`, `beside`, `gap` (between the two when
   * beside) and `addW` (the adding line's room across, beside).
   */
  function pmBalloonSizes({ W, H, safe, text, lineEm, addEm, todayPx }, signTall) {
    const inner = (on) => on.signW - 2 * (on.phone ? 10 : 16) - 8;
    return balloonSizes({ W, H, safe, text, lineEm, floats: false, keys: 1, tags: { count: 1, letters: 1 } }, (on) => {
      const room = inner(on), fit = Math.floor(room / lineEm);
      // balloonSizes has already held its own size to one line (`on.question`): today's is ranked with it.
      const px = Math.max(1, Math.min(Math.max(on.question, Math.ceil(todayPx)), fit)), gap = Math.round(px * 0.35);
      const beside = on.wide && addEm > 0 && lineEm * px + gap + addEm * Math.round(px * 0.5) <= room;
      const addPx = Math.round(px * (beside ? 0.5 : 0.6));
      Object.assign(on, { question: px, addPx, beside, gap, addW: Math.ceil(addEm * addPx) });
      return signTall(on);
    });
  }

  // Tag Shuffle (Issue #320, plans/320-collar-shuffle.md). A tag is drawn in its own units (look-art.js, tag): its gold disc
  // is 148 across with its middle at 0, its loop on top reaches 106 up, and its cap is 124 across. `cell` and `row` are what
  // one takes of the lawn, so a ring round a tag (192 across) reaches into the gap and not past the window's edge; `hitW`
  // and `hitH` are its button, from the top of the loop to the foot of the disc. The cap is never under 44 pt (CAP_LEAST).
  // `over` is the least scale of a tag (a cap of 74 px) for which the sign may stand over the tags in a window wider than
  // tall: below it the sign stands beside them, as it always does on an iPhone on its side and at the largest text.
  const TAG = { cell: 176, row: 192, cap: 124, hitW: 148, hitH: 180, up: 106, over: 0.6 }, CAP_LEAST = 44;

  // ---------- Tag Shuffle for little kids: the paint of a tag (task 7.5) ----------
  // The owner picked part D's paint on a tag in round 2 (plans/329-pm-look-and-games/source/draw-tags.js, pale): a tag that is done
  // with is painted by COLOR, never by opacity (the older look's own `tag-faded` fades the whole tag by opacity, which would fade a
  // focus ring too). Its ink lines are the done-with grey of a key's edge, its numeral the done-with grey of a key's number and of a
  // done-with balloon's, and every other color of it grey and pale. The right tag is lit: its light colors a pale green.
  const DONE = { edge: "#6d7886", numeral: "#5c6774", pale: [238, 241, 245], mix: 0.55, lit: "#8fd1a8", light: ["#e8c87a", "#c9a456"] };

  /** One color of a tag's drawing, `#rrggbb`, in the done-with paint: dark ones (ink) the edge grey, the rest toward a pale grey by their own brightness. */
  function doneColor(hex) {
    const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), y = 0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2];
    if (y < 130) return DONE.edge;
    return "#" + DONE.pale.map((q) => Math.round(y + (q - y) * DONE.mix).toString(16).padStart(2, "0")).join("");
  }
  /** A tag's or a cap's drawing (an svg's markup, in `#rrggbb` colors) in the done-with paint: every color changed, and nothing see-through. */
  function doneSvg(svg) {
    return svg.replace(/#[0-9a-fA-F]{6}\b/g, doneColor).replace(/ opacity="[^"]*"/g, "");
  }
  /** The tag's drawing with its two honeys, the loop's and the disc's, a pale green: the right tag. Its ink and its white stay. */
  function litSvg(svg) {
    return DONE.light.reduce((out, honey) => out.split(honey).join(DONE.lit), svg);
  }
  /** The hung tag the sign's "which" form shows: its cap's figure is the asked "?", in blue and with the line every asked fact has (task 7.0's design review: it was the cap's brown). */
  function askedHung() {
    return ART.hung(0).replace(/(<text class="look-capnum"[^>]*)>0</, '$1 fill="#2c5ba6">?<').replace("</text>", '</text><rect x="-24" y="34" width="48" height="7" rx="2" fill="#2c5ba6"/>');
  }

  /**
   * The sizes of a round of Tag Shuffle (task 3.1): the top row, the sign under it, Leo's street behind the sign, and under
   * it the lawn with the six tags in two rows of three. Sideways on an iPhone, at the largest text, and wherever the tags
   * over the lawn would be small, the sign stands beside the tags on the left, and the street is behind both. The choice is
   * made from the window's size and the sign's own measured height, never from a media query (the app's text size never
   * reaches one: memory "ios-text-size-no-media-query").
   *   W, H, safe, text, lineEm   as for sizesAcross; lineEm is the widest fact the round can show, with its answer
   *   letters        how many letters the count under the bar has ("8 / 8")
   *   signTall(on)   how tall the sign is at the sizes `on` gives, measured on the page (or, in a test, worked out)
   * Where the window is too low for caps of 44 pt the lawn is longer than the window and the page scrolls (pageH).
   * Everything is in px from the page's top left. `spots` are the middles of the six tags' discs, in the order of the keys 1 to 6.
   */
  function tagSizes({ W, H, safe, text, lineEm, letters, todayPx = 0, younger = false }, signTall) {
    const { phone, wide, left, right, round, words, signW: upright } = sizesAcross({ W, H, safe, text, lineEm, room: STREET }, Math.min(W, H) < 600 ? {} : { words: 26 * Math.min(text, 1.7) });
    const across = W - left - right, top = safe.t + (phone ? (wide ? 10 : 4) : 12);
    // The count hangs from the bar's end, as Balloon pop's does, and is never wider than the bar or taller than its gap.
    const bar = across - round * 1.45;
    const tag = Math.min((phone ? 13.6 : 17) * text, (bar - 34 - 26) / (0.62 * letters), wide && phone ? 18 : Infinity);
    const signY = Math.ceil(top + Math.max(round + (phone ? (wide ? 8 : 18) : 30), round / 2 + 10 + tag * 1.3 + 8)), barEnd = signY - (phone ? 6 : 12);
    // The street's scale, as on the owner's drawings (plans/320-collar-shuffle/source/draw.js): the houses are a band behind the sign.
    const scale = wide ? (phone ? 0.5 : 0.8) : phone ? 0.62 : 1;
    const padX = (phone ? 10 : 35) + Math.max(safe.l, safe.r), least = CAP_LEAST / TAG.cap;

    /** The page with the sign over the tags, or beside them. */
    function way(beside) {
      const signW = beside ? Math.round(W * 0.48) - left : wide ? Math.min(across, (phone ? 400 : 620) * Math.max(1, text / 1.25)) : upright;
      const signX = beside ? left : left + (across - signW) / 2;
      // The fact never wraps: a long one (99 × 20 = 1980) is drawn smaller, to the sign's width.
      const most = phone ? (wide ? 38 : 54) : 84, fit = Math.floor((signW - 2 * (phone ? 10 : 16) - 8) / lineEm);
      // On the younger side (task 7.5) the question is as large as this game draws it or as today's younger question (Balloons'),
      // whichever is larger, and smaller only where the sign's inside is too narrow for the widest fact on one line. The adding
      // line of a missed take-away goes under it at 0.6 of its size, never beside it, so the sign never changes height.
      const question = younger ? Math.max(1, Math.min(Math.max(most, Math.ceil(todayPx)), fit)) : Math.floor(Math.min(most, fit));
      const on = { phone, wide, beside, left, right, round, top, tag, words, question, signX, signW, signY };
      if (younger) on.addPx = Math.round(question * 0.6);   // before the sign is measured: the measuring reads it
      const signH = signTall(on), signEnd = signY + signH;
      // The street's road: under the sign's foot, so the houses stand behind it, and never higher than the top row lets it.
      // Beside the tags the sign stands on the street, and the road is just under the top row. Its grass begins 240 units under its top.
      let road = beside ? barEnd - 60 * scale : Math.max(barEnd - 60 * scale, signEnd - (phone ? 70 : 120) * scale), grassY = road + 240 * scale;
      let lawnY = (beside ? grassY : Math.max(grassY, signEnd + 8)) + (phone ? 4 : 14);
      const lawnX = beside ? signX + signW + 10 : padX, cell = (W - lawnX - padX) / 3;
      let pageH = Math.max(H, Math.ceil(signEnd + Math.max(safe.b, 12) + 12)), lawnEnd = pageH - safe.b - (phone ? 8 : 26);
      let k = Math.min(cell / TAG.cell, (lawnEnd - lawnY) / 2 / TAG.row, phone ? 1 : 1.15);
      // On an iPad the younger sign covers the roofs of the houses behind it, and the green house is one of them (task 7.5, the
      // review of the drawings). Where the room allows it, the street goes down until the roofs clear the sign's foot (they stand
      // 45 units over the sign's foot at the older road). It is not done where the tags would have to shrink by more than a tenth.
      if (younger && !phone && !beside) {
        const low = signEnd + 51 * scale, lowGrass = low + 240 * scale, lowLawn = Math.max(lowGrass, signEnd + 8) + 14;
        const lowK = Math.min(cell / TAG.cell, (lawnEnd - lowLawn) / 2 / TAG.row, 1.15);
        if (low > road && lowK >= k * 0.9) { road = low; grassY = lowGrass; lawnY = lowLawn; k = lowK; }
      }
      const fits = k >= least;
      if (!fits) { k = least; lawnEnd = lawnY + 2 * TAG.row * k; pageH = Math.max(pageH, Math.ceil(lawnEnd + safe.b + 12)); }
      const rowH = (lawnEnd - lawnY) / 2;
      // The disc's middle is a little under the middle of its row, so the loop and the disc together are in the middle.
      // On the younger side (task 7.5) the grid is centred in the lawn with a capped pitch, so a tall window (an iPad's third) does
      // not throw the two rows to the lawn's ends and a wide one (an iPad on its side) does not throw the columns apart. The older
      // game keeps its even spread.
      const pitchX = younger ? Math.min(cell, TAG.cell * k * 1.45) : cell, pitchY = younger ? Math.min(rowH, TAG.row * k * 1.5) : rowH;
      const midX = lawnX + cell * 1.5, midY = lawnY + rowH;
      const spots = [0, 1, 2, 3, 4, 5].map((i) => ({ x: midX + pitchX * ((i % 3) - 1), y: midY + pitchY * (Math.floor(i / 3) - 0.5) + 12 * k }));
      // Leo, low on the road at its right, his head clear of the sign; on an iPhone on its side he is small, as the street is.
      const feet = road + 228 * scale, dogMost = wide && phone ? 64 : phone ? 92 : wide ? 140 : 170;
      const dog = Math.floor(beside ? dogMost : Math.max(40, Math.min(dogMost, (feet - signEnd - 4) / DOG_TALL)));
      // The dashed ring on two tags about to trade (184 units, and its ink 3.5 more each side) is no wider than a column, less
      // 4 px, so two that stand side by side never cross. A gold or a blue ring is on one tag at a time, and keeps its size.
      const ring = Math.min(184 * k, cell - 4 - 7 * k);
      return Object.assign(on, {
        signH, signEnd, road, grassY, grass: pageH - grassY, lawnX, lawnY, lawnEnd, cell, rowH, k, fits, spots, pageH, scale, ring,
        cap: TAG.cap * k, hitW: TAG.hitW * k, hitH: TAG.hitH * k, hitUp: TAG.up * k, feet, dog, dogX: W - safe.r - dog - (phone ? 26 : 60)
      });
    }
    if (!wide) return way(false);
    const over = phone || text >= 1.5 ? null : way(false);
    return over && over.k >= TAG.over ? over : way(true);
  }

  /** A sentence for a sign, with each fact in it on one line: "3 × 7" broken after the 3 is hard on a child who has just learned to read it. */
  const unbroken = (words) => words.replace(/(\d) ([×÷]) (?=\d)/g, "$1\u00a0$2\u00a0");

  /**
   * Memory match's sizes (Issue #286, decisions 11 to 13): a sign, and under it every card on washing lines between two posts,
   * questions over answers. All of it is in the window at the usual text size. On an iPhone on its side the sign stands beside
   * the cards, so they have the whole height, unless that leaves them too narrow for the longest fact: then it is over them.
   *   pairs     how many there are, 3 to 6: `cols` to a row
   *   factEm    the widest fact's width in its own font size; digits, how many the longest answer has
   *   keyEm     the same of the words on the key
   *   signTall  given the sizes it depends on, how tall the sign is for the longest it can say: measured once for a size, so it never changes
   * Everything is in px from the window's top left: `lines` are the tops of the rows of cards, `names` those of the words over the two groups.
   */
  const PEG = { phone: 13, tablet: 17 }, LEAST_FACT = 15;      // how far a peg stands over its card (look.css), and the smallest a fact may be before the cards are placed another way
  function lineSizes({ W, H, safe, text, pairs, factEm, digits, keyEm }, signTall) {
    const { phone, wide, left, right, round, signW: upright } = sizesAcross({ W, H, safe, text, lineEm: 1, room: STREET });
    const between = (low, x, high) => Math.max(low, Math.min(high, x)), across = W - left - right, low = phone && wide, large = text > 1.4;
    const top = safe.t + (phone ? (wide ? 10 : 4) : 12), headEnd = top + round, peg = phone ? PEG.phone : PEG.tablet;
    const tight = (least, most) => between(least, (H - 560) * 0.2, most);   // a gap on an iPad, which a low window gives to the cards
    const gapX = low ? 7 : phone ? 12 : 18, gapY = low ? peg + 9 : gapX, margins = low ? 14 : phone ? 25 : 42;   // a card's edge and the air inside it, both sides
    // Three to a row upright, and two where there are four pairs, where the text is large, and where a third of the width is too little for the longest fact.
    const narrow = W < 600 && (large || ((across - 12 - 2 * gapX) / 3 - margins) / factEm < LEAST_FACT);
    const cols = wide ? (low && large && pairs > 4 ? 3 : pairs) : pairs === 4 || narrow ? 2 : 3, each = Math.ceil(pairs / cols), rows = 2 * each;

    // Where the cards may be, from side to side, and the sign.
    const columnW = between(160, W * 0.25, 214), column = { x: left + columnW + 24, w: W - left - columnW - 24 - right - 8 }, full = phone ? { x: left + 6, w: across - 12 } : { x: 60, w: W - 120 };
    const cardIn = (place) => Math.min(phone ? (large ? 172 : 120) : 210, (place.w - (cols - 1) * gapX) / cols);
    const beside = low && !large && (cardIn(column) - margins) / factEm >= LEAST_FACT, place = beside ? column : full;
    const cardW = cardIn(place), gridW = cols * cardW + (cols - 1) * gapX, gridX = place.x + (place.w - gridW) / 2;
    const words = phone ? (beside ? (H < 380 ? 16 : 17) * Math.min(text, 1.15) : (low ? 16 : 17) * text) : Math.min(30, H / 27) * Math.min(text, 1.47);   // smaller in a low window of an iPad, where the cards need the height
    const signW = beside ? columnW : low ? Math.min(across, 620) : wide ? Math.min(across, 720) : upright, signX = beside ? left : (W - signW) / 2;
    const signY = headEnd + (beside ? 10 : low ? 6 : phone ? 12 : tight(10, 26)), headW = beside ? columnW : across;
    const on = { phone, wide, beside, left, right, round, top, words, signX, signW, signY, headW }, signH = signTall(on), signEnd = signY + signH;

    const foot = Math.max(safe.b, beside ? 12 : 14) + (beside ? 0 : low ? 2 : phone ? 8 : 16), keyFont = Math.min((phone ? 17 : 21.6) * text, ((beside ? columnW : across) - 30) / keyEm);
    // As tall as the keys that take its place at the end (look.css), so the end is no longer than the round.
    const keyH = Math.max(phone ? (low ? 44 : 46) : 62, Math.ceil(keyFont * 1.3 + 16)), keyGap = phone ? (low ? 10 : 14) : tight(16, 26);
    // The names of the two groups hang over them. On an iPhone on its side there is no height for them: a card's color and the sign say the same.
    const named = !low, tag = named ? Math.min((phone ? 15.6 : 21.6) * Math.min(text, 1.5), (W / 2 - 14) / 8.4) : 0, over = named ? tag * 1.5 + peg + (phone ? 5 : 9) : peg + 4;
    const part = phone ? (low ? 8 : 10) : 20;                 // between the last question and the answers
    let pageH = H, cardH, boardY, keyY;
    if (beside) {
      const from = safe.t + 10 + peg, free = H - foot - from - gapY;
      cardH = Math.min(170, 1.9 * cardW, free / 2);
      boardY = from + (free - 2 * cardH) / 2;
      keyY = Math.max(H - foot - keyH, signEnd + 12);
    } else {
      // The air over the cards, and the grass under the key for Leo and the basket, are what gives way in a lower window.
      const air = large || low ? 6 : phone ? between(6, (H - 640) * 0.2, 40) : between(10, (H - 700) * 0.2, 56), grass = large || low ? 0 : phone ? between(0, (H - 660) * 0.32, 56) : between(0, (H - 700) * 0.32, 86);
      const from = signEnd + air, free = H - foot - keyH - grass - keyGap - from - 2 * over - part - (rows - 2) * gapY, most = phone ? (low ? 110 : 130) : wide ? 190 : 176;
      cardH = Math.max(large ? (phone ? 100 : 120) : phone ? 56 : 72, Math.min(most, free / rows));
      boardY = from + Math.max(0, free - rows * cardH) / 3;
      keyY = boardY + 2 * over + part + rows * cardH + (rows - 2) * gapY + keyGap;
    }
    pageH = Math.max(H, Math.ceil(keyY + keyH + foot));
    const group = over + each * cardH + (each - 1) * gapY + part, lines = [], names = [];
    for (let d = 0; d < 2; d++) {
      if (named) names.push(boardY + d * group);
      for (let r = 0; r < each; r++) lines.push(beside ? boardY + d * (cardH + gapY) : boardY + over + d * group + r * (cardH + gapY));
    }
    const boardEnd = lines[rows - 1] + cardH;

    // What a card says. A matched one has the fact and its answer under its letter, so that is what the numbers leave room for.
    const corner = between(12, cardH * 0.15, phone ? 16 : 22), tall = cardH - 10 - corner;
    const fact = Math.min((cardW - margins) / factEm, tall / 1.95, cardH * 0.36, phone ? (large ? 42 : 32) : 56), sub = Math.max(Math.min(fact, 13), 0.74 * fact);
    const answer = Math.min((cardW - margins) / (Math.max(2, digits) * DIGIT), cardH * 0.46, (tall - 1.1 * sub) / 1.12), letter = Math.min(cardH * 0.4, cardW * 0.5);
    const scale = (wide ? (phone ? 0.65 : 1.1) : phone ? 0.78 : 1.57), horizon = beside ? H * 0.62 : boardEnd - (phone ? 70 : 60);
    return Object.assign(on, {
      signH, signEnd, pageH, foot, cols, each, rows, gapX, gapY, part, over, named, tag, gridX, gridW, cardW, cardH, boardY, boardEnd, lines, names, keyY, keyH, keyFont,
      keyX: beside ? signX : left, keyW: beside ? signW : across, corner, fact, sub, answer, letter, scale, horizon
    });
  }

  // ---------- Cards on the younger side: the clothesline with the younger option (task 6.2) ----------
  // plans/329-pm-look-and-games.md, "Round 2 of Balloons and Cards (task 6.0)" and "For the build tasks: 6.2"; the drawing is
  // plans/329-pm-look-and-games/source/draw-rounds.js (pmCards). The clothesline is the one above (lineSizes lays out its cards and
  // posts); what the younger option changes is the sign (pictures only, as tall as its row of pictures), the backs (the sign as large
  // as the card holds, the letter small), a ring of its own round the deck to turn next, and Play again as the one key at the end.

  /** The sign's arrow between the two backs, and Play again's round arrow: shapes only, sized and inked by look.css. */
  const PM_ARROW = '<svg class="look-pm-arrow" viewBox="0 0 30 20" aria-hidden="true" focusable="false"><path d="M2 10h22M18 3l8 7-8 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PM_TICK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="11"/><path d="M6.5 12.5l3.6 3.6 7.4-8.2" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PM_TURN = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7M19.8 3.2v4.4h-4.4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /** The sign's row of pictures at the child's text size (never more than 1.6 of it): the chips, the gap between its parts, and its height. */
  function pmSign(text, phone) {
    const t = Math.min(text, 1.6), chipH = Math.round((phone ? 36 : 48) * t);
    return { chipH, chipW: Math.round(chipH * 1.5), gap: Math.round(16 * t), inner: Math.ceil(chipH * 1.35), glyph: Math.round(chipH * 0.6), arrow: Math.round(chipH * 0.85), fact: Math.round(chipH * 0.82), tick: Math.round(chipH * 1.1) };
  }
  /** What a card's back draws: the sign as large as the card holds, and the letter at 0.42 of it, never under 13 points. */
  function pmBack(cardW, cardH) {
    const glyph = Math.round(Math.min(cardH * 0.55, cardW * 0.45));
    return { glyph, letter: Math.max(13, Math.round(glyph * 0.42)) };
  }
  /** The ring round the deck to turn next: its line, its air round the cards, and the room of the pegs over them. It is not the focus ring (3 px ink, no white edge, further out). */
  function pmRing(phone) { return { line: 3, pad: phone ? 10 : 14, pegs: phone ? 12 : 17, radius: phone ? 20 : 26 }; }
  /**
   * The size of Play again at the end, which is never under today's (the younger end of Cards, which draws the turning arrow in a row with the
   * side's mark: about 452 by 80 on an iPad at 100%). Today's height grows with the text, and its width is the pair's. `room` is how wide it may
   * be where it stands (the window less its margins, or the column beside the cards). Returns { w, h }.
   */
  function pmAgainSize({ W, text, phone, wide, room, keyH }) {
    const t = Math.min(2, Math.max(1, text)), rise = ([one, half, two]) => (t < 1.5 ? one + (half - one) * (t - 1) / 0.5 : half + (two - half) * (t - 1.5) / 0.5);
    // Upright on a phone the pair wraps (today's is 91.5 tall at 100%), and in a window a third of an iPad's width (320) it wraps more.
    const upright = W < 500 || (phone && !wide), points = W < 340 ? [104.4, 150.5, 184.9] : upright ? [91.5, 150.5, 184.9] : W < 700 ? [80, 136.4, 181.1] : [80, 120, 181.1];
    const h = Math.ceil(Math.max(keyH, rise(points))), w = Math.floor(Math.min(room, upright ? 0.54 * W : 452));
    return { w, h };
  }
  /**
   * The sizes of a round of Cards on the younger side: lineSizes' own (the cards are the look's, and a window that holds them on the older
   * side holds them here), and what the option adds: `sign` (the row of pictures; the sign is as tall as that row, from `signTall`, which
   * measures it), `back`, `ring` with its sides clear of the window, and `again`, where it stands and how large: under the cards in the key's
   * place, growing down from its top, or in the column beside them, growing up from its foot. A page that Play again makes longer grows.
   * `input` is lineSizes' (its `keyEm` may be 0: there is no key to ask).
   */
  function pmLineSizes(input, signTall) {
    const s = lineSizes(input, signTall), W = input.W, text = input.text, sign = pmSign(text, s.phone), back = pmBack(s.cardW, s.cardH), base = pmRing(s.phone);
    const room = s.beside ? s.signW : W - s.left - s.right - (s.phone ? 32 : 80), again = pmAgainSize({ W, text, phone: s.phone, wide: s.wide, room, keyH: s.keyH });
    // Taller than the key it stands for: down from the key's top under the cards, up from its foot in the column (but not into the sign).
    if (s.beside) again.h = Math.max(s.keyH, Math.min(again.h, s.keyY + s.keyH - (s.signEnd + 8)));
    again.x = s.beside ? s.signX + (s.signW - again.w) / 2 : (W - again.w) / 2;
    again.y = s.beside ? s.keyY + s.keyH - again.h : s.keyY;
    // The page is as long as the round has it (the key's place); Play again, taller than the key, makes it longer once it is there (`pageEnd`).
    s.pageEnd = Math.max(s.pageH, Math.ceil(again.y + again.h + s.foot));
    // The ring's sides stay inside the window: where the cards are close to its edge the air round them is the edge's less 3 px.
    const padX = Math.max(3, Math.min(base.pad, s.gridX - 3, W - (s.gridX + s.gridW) - 3));
    return Object.assign(s, { sign, back, ring: Object.assign({}, base, { padX }), again });
  }

  /**
   * Leo and the basket, on the grass at the two sides of the keys, or over the keys in the sign's column: { d, foot, x, basket }, his width,
   * where the two stand, and their left edges. Null where there is no room clear of the keys and the cards: `keys` is { x, w, y, h }.
   */
  function washersAt(s, { W, safe }, keys) {
    const d = s.phone ? 78 : 114, tall = DOG_TALL * d + 6, basket = 0.8 * d;
    if (s.beside) {
      const foot = keys.y - 12;
      return keys.x < s.signX + s.signW && s.signW >= d + basket + 6 && foot - tall >= s.signEnd + 4 ? { d, foot, x: s.signX + 2, basket: s.signX + s.signW - basket - 2 } : null;
    }
    const foot = s.pageH - (s.phone ? Math.max(14, safe.b - 8) : 18), edge = s.left + (s.phone ? 0 : s.wide ? 50 : 12);
    const apart = keys.x - edge >= d + 8, under = foot - tall >= keys.y + keys.h + 6;
    return foot - tall >= s.boardEnd + 8 && (apart || under) ? { d, foot, x: edge, basket: W - s.right - (edge - s.left) - basket } : null;
  }

  // ---------- Word problems, "Movie night" (Issue #286, plans/286-words-squares.md): where everything is ----------
  // The numbers are the drawing's (plans/286-three-games/round2/boards/words-b.cjs), in px of an iPhone of 390 by 844 and an iPad of
  // 820 by 1180, and of the same two on their sides. A window is of one of the two families, and movieSizes works out the rest.
  //
  //   u       how large the cloth's own parts are drawn: pegs, hem, stripes, fringe
  //   sheet   `in` (and `out`, at the right) is how far it stays from the sides, `rope` how far its rope hangs under the clock's
  //           part of the screen, and `hem` how much cloth there is under the longest story: the dogs' heads stand in front of it
  //   story   its words: `l` and `r` inside the sheet's sides, how far under the rope, size, line, the space between sentences and
  //           over the question
  //   ground  how far the lawn begins under the sheet's foot: park, garden, school yard, beach
  //   leo     his width while he sits. `least` is the smallest he may be before the page grows, `air` is over his head, and `slack`
  //           the room he leaves over it in the window he was drawn in. What a window has beyond that makes the sheet longer
  //   blanket how far its far edge is behind the dogs' feet, how far its near edge is under the sentence, its slant, and how far
  //           that edge is over the one key there is after the answer
  //   pillow  a place of the sentence: width, height, gap, the room of "=", the answer's width, and the digits' size. `three` and
  //           `four` are for a round with a first number of so many digits
  //   tile    a tile: width, height, gap, the digits' size, the grass over it and under it
  //   check, next   the wide key of step one, and the one after the answer: width, height, size, how far its foot is over the foot
  //   pad     the number keys: columns, width, height, gaps, digits, their foot. `go` is the size of "Go" where it is another one
  //   choose  the four answers to choose from, in the keys' room: columns, width of them all, height, gap, digits
  //   say     the lines over the sentence: [size, height, space under]. `lead` and `yes` have their height from two rows. `yes` has
  //           the size of step one's line and how tall a row of it is. `room` is all of it up to the dogs' feet, in step one and in
  //           step two, `alone` the space under that line after the answer, and `two` the air over it where it has two rows
  //   tell    the lines after the answer: sizes, and the height there is for them
  //   sits    Leo beside the child after a miss: his middle from the window's, how far his feet are over step one's line, his width
  //   stage   the happy scene: how large at most, how far its front dogs are over step one's line
  //   bar     how far it begins after Quit, and how far it ends before Read it (or before Stop's place). `tag` is the count's: from
  //           the bar's end, width, height, size. `read` and `stop` are how wide those two are
  //   trees   the two that hold the sheet
  //   side    held sideways only: the child's own side. All of it is from the window's safe right edge, `x` is where its hedge begins
  const MOVIE_PHONE = {
    u: 1, round: 46, edge: 16, over: 6, sheet: { in: 13, out: 13, rope: 71, hem: 45.5 }, ground: [23, 12, 20, 25],
    story: { l: 17, r: 11, under: 27, size: 22, line: 26.5, gap: 2.5, ask: 9 },
    leo: { w: 108, least: 84, air: 8, slack: 20 }, blanket: { far: 44, hem: 16, farIn: 10, nearIn: -14, after: 20 },
    pillow: { w: 62, h: 55, g: 8, eq: 30, big: 96, size: 33, three: { w: 70, g: 8, eq: 24, big: 78, size: 29 }, four: { w: 70, g: 8, eq: 24, big: 78, size: 22 } },
    tile: { w: 76, h: 60, g: 13, size: 33, over: 23, under: 18, three: { w: 80, g: 8, size: 31 }, four: { w: 80, g: 8, size: 26 } },
    check: { w: 342, h: 57, size: 21, end: 9 }, next: { w: 342, h: 57, size: 22, end: 9 },
    pad: { cols: 6, w: 362, h: 52, gx: 8, gy: 10, size: 23.92, go: 23.92, end: 6 }, choose: { cols: 2, w: 342, h: 56, g: 14, size: 30 },
    say: { x: 12, tell: [17, 22, 1], lead: [16, 38, 13], early: [19, 17, 16], yes: [18, 44, 6, 21], solve: [22, 28, 10], alone: 11, two: 8, over: 0, room: [88, 88] },
    tell: { x: 10, under: 2.5, h: 79, right: 24, no: 26, miss: 20, foot: 0 },
    sits: { x: -13, up: 12, w: 168 }, stage: { k: 1, up: 15 },
    bar: { x: 30, end: 28, at: 29, thick: 20, tag: [-6, 21, 46, 20, 14], read: 112, readSize: 17, stop: 100, space: 9 },
    trees: { x: [1, 0], w: [30, 28], crown: [[0, 29, 0.95], [0, 29, 0.92]], knots: [[-6, 15], [15, -6]], tie: 4 }
  };
  const MOVIE_PAD = {
    u: 2, round: 58, edge: 24, over: 14, sheet: { in: 32, out: 32, rope: 106, hem: 50 }, ground: [20, 0, 22, 30],
    story: { l: 32, r: 32, under: 46, size: 34, line: 43, gap: 10, ask: 16 },
    leo: { w: 200, least: 170, air: 8, slack: 31 }, blanket: { far: 98, hem: 28, farIn: 34, nearIn: -14, after: 30 },
    pillow: { w: 116, h: 90, g: 18, eq: 48, big: 172, size: 54, three: { w: 126, g: 16, eq: 44, big: 154, size: 52 }, four: { w: 126, g: 16, eq: 44, big: 154, size: 44 } },
    tile: { w: 132, h: 88, g: 26, size: 48.4, over: 32, under: 20, three: { w: 132, g: 26, size: 48.4 }, four: { w: 132, g: 26, size: 46 } },
    check: { w: 420, h: 66, size: 28, end: 10 }, next: { w: 420, h: 72, size: 30, end: 14 },
    pad: { cols: 6, w: 620, h: 66, gx: 14, gy: 16, size: 30.36, go: 30.36, end: 16 }, choose: { cols: 4, w: 620, h: 100, g: 20, size: 50 },
    say: { x: 16, tell: [28, 36, 2], lead: [23, 32, 22], early: [30, 26, 23], yes: [27, 64, 8, 31], solve: [33, 42, 10], alone: 16, two: 12, over: 0, room: [110, 110] },
    tell: { x: 16, under: 6, h: 102, right: 37, no: 38, miss: 30, foot: 0 },
    sits: { x: -13, up: 19, w: 320 }, stage: { k: 1.76, up: 17 },
    bar: { x: 40, end: 70, at: 43, thick: 24, tag: [0, 31, 72, 28, 20], read: 164, readSize: 25, stop: 142, space: 14 },
    trees: { x: [17, 17], w: [48, 48], crown: [[24, 68, 1.5], [24, 68, 1.45]], knots: [[4, 44], [44, 4]], tie: 20 }
  };
  /** A window of a family: the family's numbers with its own over them, as deep as they go. A list is taken whole. */
  const but = (family, own) => {
    const out = { ...family };
    for (const k in own) out[k] = own[k] && typeof own[k] === "object" && !Array.isArray(own[k]) ? but(family[k] || {}, own[k]) : own[k];
    return out;
  };
  // What the smallest iPhone has in place of an iPhone's: the sky over the sheet goes first, then the story goes to its least size.
  const MOVIE_SMALL = but(MOVIE_PHONE, {
    round: 44, edge: 14, sheet: { in: 12, out: 12, rope: 64, hem: 38 }, story: { l: 15, r: 12, under: 23, size: 20, line: 24, gap: 2, ask: 8 }, ground: [17, 8, 14, 18],
    leo: { slack: 0 }, blanket: { far: 38, hem: 15, after: 13 }, pillow: { w: 60, h: 48, eq: 28, size: 30, three: { w: 68, big: 76, size: 28 }, four: { w: 68, big: 76, size: 22 } }, tile: { w: 74, h: 50, g: 12, size: 30, over: 15, under: 13, three: { w: 79, size: 29 }, four: { w: 79, size: 26 } },
    check: { w: 347, h: 48, end: 9 }, next: { w: 347, h: 48, end: 8 }, pad: { w: 347, h: 48, gx: 7, gy: 9, size: 23, go: 23, end: 9 }, choose: { w: 347, h: 49, g: 11, size: 28 },
    say: { lead: [16, 38, 9], yes: [18, 42, 1, 21], solve: [22, 26, 5], alone: 8, two: 5, room: [74, 74] }, tell: { under: 3, h: 72, right: 23, no: 23, miss: 18 },
    sits: { x: -11.5, up: 7, w: 146 }, stage: { k: 0.86, up: 8 }, bar: { read: 106, stop: 96, end: 31 }
  });
  // Held sideways. The movie is at the left, and the child's own blanket, with the lines, the tiles or the keys, is at the right.
  const MOVIE_PHONE_SIDE = but(MOVIE_PHONE, {
    edge: 8, sheet: { in: 38, out: 12, rope: 61, hem: 27 }, story: { l: 20, r: 14, under: 19, size: 20, line: 24, gap: 2, ask: 7 }, ground: [10, 4, 8, 11],
    leo: { air: 3, slack: 0 }, blanket: { far: 36, hem: 18, farIn: 44 }, pillow: { w: 70, h: 48, g: 10, eq: 30, big: 110, size: 31, end: 5, three: { w: 72, g: 8, eq: 24, big: 80, size: 28 }, four: { w: 72, g: 8, eq: 24, big: 80, size: 22 } },
    tile: { cols: 4, w: 62, h: 62, g: 9, size: 32, three: { w: 62, g: 9, size: 24 }, four: { w: 62, g: 9, size: 20 } }, check: { w: 275, h: 54, end: 9 }, next: { w: 275, h: 54, end: 9 },
    pad: { cols: 3, w: 275, h: 45, gx: 10, gy: 8, size: 23, go: 23, end: 6 }, choose: { w: 275, h: 88, g: 13, size: 36 },
    say: { tell: [17, 40, 3], lead: [16, 38, 0], early: [19, 17, 16], yes: [17, 40, 1, 19.6], solve: [21, 24, 0] }, tell: { right: 24, no: 26, miss: 20, under: 8 },
    stage: { k: 0.64, up: 6 }, bar: { end: 34, read: 112, stop: 96, space: 15 },
    trees: { x: [20, 10], w: [34, 32], crown: [[14, 22, 0.98], [8, 18, 0.8]], knots: [[8, 36], [26, -4]], tie: 22 },
    side: { x: -293, top: 60, col: [-277, -2], words: [-283, 0], cloth: [-295, 15], far: 64, tiles: 140, keys: 8, next: 15, air: [8, 8], rim: 9, bump: 29, v: 0.5, guest: { x: -145, up: 8, miss: 122, right: 112 } }, gap: 10, spread: 34
  });
  const MOVIE_PAD_SIDE = but(MOVIE_PAD, {
    sheet: { in: 26, out: 24, rope: 88, hem: 54 }, story: { l: 29, r: 11, under: 42, size: 32, line: 41, gap: 9, ask: 15 }, ground: [18, 0, 20, 28],
    leo: { w: 222, air: 8, slack: 54 }, blanket: { far: 104, hem: 22, farIn: 40 }, pillow: { w: 122, h: 92, big: 180, size: 55, end: 8, three: { w: 130, g: 16, eq: 44, big: 160, size: 54 }, four: { w: 130, g: 16, eq: 44, big: 160, size: 44 } },
    tile: { cols: 2, w: 176, h: 112, g: 20, size: 58, three: { w: 176, g: 20, size: 58 }, four: { w: 176, g: 20, size: 50 } }, check: { w: 372, h: 78, size: 30, end: 12 }, next: { w: 372, h: 78, size: 32, end: 12 },
    pad: { cols: 3, w: 372, h: 102, gx: 16, gy: 16, size: 46, go: 46, end: 14 }, choose: { cols: 2, w: 372, h: 160, g: 20, size: 60 },
    say: { tell: [28, 66, 6], lead: [23, 80, 0], early: [28, 24, 22], yes: [26, 92, 6, 30], solve: [34, 42, 0] }, tell: { right: 36, no: 40, miss: 30, under: 20 },
    stage: { k: 1.66, up: 16 }, bar: { end: 37, read: 164, stop: 130, space: 13 }, trees: { crown: [[24, 50, 1.5], [16, 48, 1.25]] },
    side: { x: -416, top: 92, col: [-396, -24], words: [-386, -34], cloth: [-407, -13], far: 114, tiles: 382, keys: 18, next: 26, air: [20, 18], rim: 13, bump: 46, v: 1.5, guest: { x: -208, up: 44, miss: 300, right: 248 } }, gap: 16, spread: -20
  });
  // The largest text, twice the usual. Words are twice as large, the digits on keys and cushions up to 1.45 times, the words on a
  // key 1.5 times, and nothing else grows. A text size between the two is as far between these numbers.
  const MOVIE_LARGEST = {
    phone: but(MOVIE_PHONE, {
      sheet: { in: 8, out: 8, rope: 85, hem: 44 }, story: { l: 13, r: 9, under: 26, size: 44, line: 51, gap: 6, ask: 18 }, leo: { air: 24, slack: 0 },
      pillow: { w: 65, g: 8, eq: 24, big: 93, size: 38, three: { w: 72, g: 8, eq: 22, big: 74, size: 31 }, four: { w: 72, g: 8, eq: 22, big: 74, size: 24 } }, tile: { size: 42, three: { w: 80, g: 8, size: 34 }, four: { w: 80, g: 8, size: 28 } }, check: { size: 31 }, next: { size: 33 }, pad: { size: 34, go: 29 }, choose: { size: 42 },
      say: { tell: [34, 0, 8], lead: [32, 0, 14], early: [36, 32, 32], yes: [36, 0, 6, 41.4], solve: [44, 56, 8], alone: 14, over: 12 },
      tell: { under: 12, h: 0, foot: 14, right: 48, no: 52, miss: 40 }, sits: { up: 8 }, stage: { up: 12 }, bar: { x: 28, end: 36, tag: [-14, 29, 76, 34, 28], read: 138, readSize: 25, stop: 122 }
    }),
    pad: but(MOVIE_PAD, {
      sheet: { in: 24, out: 24, rope: 122, hem: 52 }, story: { l: 28, r: 28, under: 48, size: 68, line: 80, gap: 16, ask: 28 }, leo: { air: 36, slack: 0 },
      pillow: { size: 66, three: { w: 130, g: 14, eq: 44, big: 152, size: 58 }, four: { w: 130, g: 14, eq: 44, big: 152, size: 46 } }, tile: { size: 64, three: { size: 58 }, four: { size: 48 } }, check: { size: 42 }, next: { size: 45 }, pad: { size: 43, go: 43 }, choose: { size: 70 },
      say: { x: 36, tell: [56, 0, 8], lead: [46, 0, 20], early: [54, 46, 46], yes: [54, 0, 5, 62.1], solve: [66, 84, 9], alone: 20, over: 16 },
      tell: { x: 24, under: 14, h: 0, foot: 30, right: 74, no: 76, miss: 60 }, sits: { up: 12 }, stage: { up: 16 }, bar: { end: 52, tag: [-12, 40, 110, 50, 40], read: 226, readSize: 37, stop: 196 }
    }),
    phoneSide: but(MOVIE_PHONE_SIDE, {
      sheet: { rope: 70, hem: 30 }, story: { l: 14, r: 8, under: 24, size: 40, line: 47, gap: 5, ask: 14 }, leo: { air: 12 },
      pillow: { size: 37, three: { size: 31 }, four: { size: 24 } }, tile: { size: 38, three: { size: 27 }, four: { size: 21 } }, check: { size: 31 }, next: { size: 33 }, pad: { size: 33, go: 29 }, choose: { size: 48 },
      say: { tell: [34, 0, 8], lead: [32, 0, 0], early: [36, 32, 32], yes: [34, 0, 6, 39], solve: [42, 50, 0] }, tell: { under: 10, right: 46, no: 50, miss: 38 },
      bar: { end: 40, tag: [-14, 27, 76, 34, 28], read: 138, readSize: 25, stop: 122 }, side: { top: 72, far: 76 }
    }),
    padSide: but(MOVIE_PAD_SIDE, {
      sheet: { in: 18, out: 18, rope: 104, hem: 52 }, story: { l: 24, r: 14, under: 46, size: 64, line: 75, gap: 14, ask: 26 }, leo: { air: 30, slack: 0 },
      pillow: { w: 104, g: 14, eq: 40, big: 152, size: 60, three: { w: 110, g: 12, eq: 38, big: 132, size: 52 }, four: { w: 110, g: 12, eq: 38, big: 132, size: 40 } }, tile: { w: 226, h: 96, size: 70, three: { w: 226, size: 70 }, four: { w: 226, size: 64 } },
      check: { w: 472, size: 44 }, next: { w: 472, size: 46 }, pad: { w: 472, h: 78, gy: 14, size: 52, go: 46 }, choose: { w: 472, h: 120, size: 74 },
      say: { tell: [54, 0, 8], lead: [44, 0, 0], early: [52, 46, 44], yes: [52, 0, 6, 60], solve: [62, 78, 0] }, tell: { under: 22, right: 70, no: 74, miss: 56 },
      bar: { end: 50, tag: [-12, 38, 110, 50, 40], read: 226, readSize: 37, stop: 196 }, side: { x: -526, top: 106, col: [-496, -24], words: [-494, -26], cloth: [-515, -7], far: 126, guest: { x: -260 } }
    })
  };
  const MOVIE_DIGIT = 0.606;   // how wide a digit of the typeface is, in its size
  // The most rows any of the 59 stories needs when the sheet is so many of its letters' sizes wide, at the usual text and with the
  // longest name and numbers (tests/look-words.test.js counts them). So the letters have one size in all of them.
  const STORY_ROWS = [[21, 5], [19, 6], [15.25, 7], [12.75, 8], [0, 9]];
  /** Two tables of one shape, `t` of the way from the first to the second, times `f`. A number of columns is no size. */
  const between = (a, b, t, f = 1) => {
    if (typeof a === "number") return (a + (b - a) * t) * f;
    if (Array.isArray(a)) return a.map((v, i) => between(v, b[i], t, f));
    return Object.fromEntries(Object.keys(a).map((k) => [k, k === "cols" ? a[k] : between(a[k], b[k], t, f)]));
  };
  /** `to` with `t` times what `b` has more than `a`: the largest text's own, in a window that is already a little smaller. */
  const added = (to, a, b, t) => {
    if (typeof to === "number") return to + (b - a) * t;
    if (Array.isArray(to)) return to.map((v, i) => added(v, a[i], b[i], t));
    return Object.fromEntries(Object.keys(to).map((k) => [k, k === "cols" ? to[k] : added(to[k], a[k], b[k], t)]));
  };

  // How a line breaks. `wide(word, bold)` is how wide a word is, in its letters' size: the page measures it, and the test has the typeface's own list.
  /**
   * Splits `text` at every space where `at(before, after)` is true: `before` is the text up to the space, `after` the text after it.
   * It does what splitting at a regular expression with a lookbehind and a lookahead does. Safari older than 16.4 cannot parse a regular expression with a lookbehind, and
   * one in this file stops the whole file loading there, so the app's look is lost (Issue #385: an iPad Air 2 stops at iPadOS 15).
   * tests/look-old-safari.test.js keeps a lookbehind out of the look's files and checks this against the regular expressions it replaced.
   */
  function splitSpaces(text, at) {
    const parts = [];
    let from = 0;
    for (let i = text.indexOf(" "); i !== -1; i = text.indexOf(" ", i + 1)) {
      if (at(text.slice(0, i), text.slice(i + 1))) { parts.push(text.slice(from, i)); from = i + 1; }
    }
    parts.push(text.slice(from));
    return parts;
  }

  /**
   * Where a row may not end: between a number and what it counts ("24 stickers", "100 jump ropes"), inside a fact ("24 ÷ 6 = 4"),
   * and between "first" and "number". It is done with no-break spaces, so the words and their signs stay the app's. `nouns` are the
   * story's own, as it writes them ("jump ropes"), so the look has no list of words. With the largest text in a small window "40 jump
   * ropes." can be wider than a whole row. Then it is better parted than cut off: `fits` says whether a thing has its row, and one that
   * has not breaks before its "=", or before its last word.
   */
  function glued(text, nouns = [], fits = () => true) {
    const own = nouns.map((n) => n.replace(/[^a-z ]/gi, "")).filter((n) => n.includes(" ")).sort((a, b) => b.length - a.length);
    const kept = new RegExp("\\d+ [×÷] \\d+(?: = \\d+)?\\.?|\\d+ (?:" + [...own, "[a-z]+"].join("|") + ")[.,?]?|(?:first|second) number", "g");
    const whole = (t) => t.replace(/ /g, "\u00a0");
    return text.replace(kept, (t) => {
      const at = t.includes(" = ") ? t.indexOf(" = ") : t.lastIndexOf(" ");
      return fits(whole(t)) ? whole(t) : whole(t.slice(0, at)) + " " + whole(t.slice(at + 1));
    });
  }
  /** Whether a thing has its row, for glued: the letters' size and the row's width are the row's own. */
  const fitting = (size, width, bold, wide) => (t) => wide(t, bold) * size <= width + 0.01;
  /** What a story of the bank counts, as it writes it ("jump ropes"): the two forms of each noun in its lines. */
  const nounsOf = (story) => [...story.lines, story.how, story.answer, story.equal || ""].flatMap((t) => [...t.matchAll(/\{(?:groups|size|total)\|([^|}]+)\|([^}]+)\}/g)].flatMap((m) => [m[1], m[2]]));
  /** How many rows words take at a size and a width. */
  function rowsOf(text, size, width, bold, wide) {
    let rows = 1, at = 0;
    for (const word of text.split(" ")) {
      const w = wide(word, bold) * size, next = at ? at + wide(" ", bold) * size + w : w;
      if (at && next > width) { rows++; at = w; } else at = next;
    }
    return rows;
  }
  /**
   * Where a line of the app breaks, and how many rows it then has. A child reads a row at a time, so a row should be a thing that can
   * be understood by itself. A line that does not fit one row is cut into parts, after each sentence and each comma ("Yes! 3 puddles,"
   * and "7 in each puddle: 3 × 7."), or only after each sentence. Parts that fit a row together share it, and one that needs two rows
   * is cut at its colon if it can be. The first way that costs no row and has no part of two rows is taken. Where there is none it may
   * cost `spare`, as long as the line then has no more than `most` rows. Where that fails too the line breaks in even rows.
   */
  function breaks(text, size, width, { bold = true, spare = 0, most = 9, nouns, wide }) {
    const rows = (t) => rowsOf(glued(t, nouns, fitting(size, width, bold, wide)), size, width, bold, wide), free = rows(text), more = Math.max(free, Math.min(free + spare, most)), plain = { rows: free, parts: [text] };
    if (free === 1) return plain;
    const ways = [/[.!,]$/, /[.!]$/].map((end) => {
      const parts = [];
      for (const one of splitSpaces(text, (before) => end.test(before))) {
        const both = parts.at(-1) + " " + one;
        if (parts.length && rows(both) === 1) parts[parts.length - 1] = both; else parts.push(one);
      }
      const cut = parts.flatMap((t) => { const two = splitSpaces(t, (before) => before.endsWith(":")); return rows(t) > 1 && two.length > 1 && rows(two[0]) + rows(two[1]) <= rows(t) ? two : [t]; });
      return { parts: cut, rows: cut.reduce((sum, t) => sum + rows(t), 0), whole: cut.every((t) => rows(t) === 1) };
    }).filter((w) => w.parts.length > 1);
    return ways.find((w) => w.whole && w.rows <= free) || ways.find((w) => w.whole && w.rows <= more) || ways.find((w) => w.rows <= free) || ways.find((w) => w.rows <= more) || plain;
  }
  /** The size of a line that may be up to `less` px smaller, where it then has a part to a row, or else a row less. */
  function fitted(text, size, width, how, less = 1) {
    const sizes = Array.from({ length: less + 1 }, (_, i) => size - i), at = (s) => breaks(text, s, width, how), least = at(size - less).rows;
    return sizes.find((s) => at(s).rows <= Math.max(2, least) && at(s).parts.every((t) => rowsOf(glued(t, how.nouns, fitting(s, width, how.bold !== false, how.wide)), s, width, how.bold !== false, how.wide) === 1)) || sizes.find((s) => at(s).rows === least);
  }

  /**
   * Everything's place on Movie night, in px. All y are of the page. `page` is how tall it is: the window's own height, or more where
   * the words need it, and then it scrolls.
   *   W, H, safe, text   the window, what the device covers of it, and the child's text size (1 to 2)
   *   step     "build", "solve", or "right" or "miss" after the answer
   *   place    "park", "garden", "yard" or "beach"
   *   digits   the most digits a place and the answer can have in this round: { place, answer }
   *   choose   whether the answer is chosen from four, so that there are no number keys
   *   crown    whether Leo is a Top Dog, who has his crown on and is so much taller
   *   words    what is read: `lines` (the story's sentences), `nouns` (what it counts), `build` and `lead` (step one's two lines),
   *            `early` (the line of an early Check, or ""), `sure` (step one's line, had the sentence been right), `yes` (that line as it
   *            is), `quiet` (whether it is thin), `solve` (step two's line), `told` (the answer's lines), `opens` ("Not quite." of those, or "")
   *   wide     how wide a word is, in its letters' size: (word, bold)
   * Window by window: an iPhone's numbers or an iPad's, as large as the window allows. A short iPhone has the smallest one's. Where that
   * is still too much, all of it gets smaller, as far as the story's least size (30 px on a whole iPad, 20 elsewhere, at the usual
   * text), and then Leo does. After that the page grows.
   */
  function movieSizes(given) {
    const { W, H, safe, text } = given, side = W > H, usableH = H - safe.t - safe.b, usableW = W - safe.l - safe.r;
    const pad = side ? W >= 850 && usableH >= 500 : W >= 700 && usableH >= 700, whole = pad && (side ? W >= 1000 && H >= 740 : W >= 740 && H >= 1000);
    const s = Math.max(0, Math.min(1, text - 1)), name = (pad ? "pad" : "phone") + (side ? "Side" : "");
    const base = side ? (pad ? MOVIE_PAD_SIDE : MOVIE_PHONE_SIDE) : pad ? MOVIE_PAD : MOVIE_PHONE;
    // A window shorter than the iPhone's is part of the way to the smallest one's numbers, and at its height all the way.
    const short = !side && !pad ? Math.max(0, Math.min(1, (763 - usableH) / 116)) : 0;
    const table = added(short ? between(base, MOVIE_SMALL, short) : base, base, MOVIE_LARGEST[name], s);
    const across = side ? usableW / (pad ? 1180 : 750) : W / (pad ? 820 : 390), down = usableH / (side ? (pad ? 776 : 369) : pad ? 1136 : 763);
    // An iPad's dogs have room to give, so it is not as much smaller as it is shorter.
    const first = Math.min(pad ? 1.25 : 1.45, short ? Math.max(1, across) : across, pad && down < 1 ? 1 - (1 - down) * 0.75 : short ? 1 : down);
    for (let f = first; ; f -= 0.02) {
      const last = s > 0 || f - 0.02 < first * 0.78, at = movieAt(given, { side, pad, s, T: between(table, table, 0, f), least: (whole ? 30 : 20) * text, last });
      if (at.page <= H || last) return at;
    }
  }
  /** The same at one size of all its parts: movieSizes tries several. `T` is the table, and `least` the story's least size. On the `last` try an iPhone held sideways may have a smaller Leo, or none. */
  function movieAt({ W, H, safe, text, step, place, digits, choose, crown, words, wide }, { side, pad, s, T, least, last }) {
    const after = step === "right" || step === "miss", build = step === "build", grows = s > 0, large = s > 0.2, u = T.u, R = W - Math.max(safe.r, side && !pad ? 10 : 0), top = safe.t, foot = H - safe.b;
    const how = { nouns: words.nouns, wide }, yesHow = { ...how, spare: large || (side && pad) ? 1 : 0, most: 3, bold: !words.quiet }, rows = (t, size, w, bold) => rowsOf(glued(t, words.nouns, fitting(size, w, bold, wide)), size, w, bold, wide);
    const S = T.story, say = { ...T.say }, tell = { ...T.tell }, B = T.blanket, K = T.pad, PAD = side ? T.side : null;
    // A notch is at both sides of an iPhone held sideways. One without has the sheet nearer to the window's side.
    const shy = side && !pad ? 14 * (1 - Math.min(1, safe.l / 47)) : 0, M = side ? R + PAD.x : W, x0 = T.sheet.in - shy, x1 = M - T.sheet.out, mid = side ? (x0 + x1) / 2 : W / 2;
    const round = Math.max(44, Math.round(T.round)), left = safe.l + T.edge, right = W - safe.r - T.edge;

    // The story. A round has one size of it, and at the usual text room for the longest one.
    const size = Math.max(least, S.size), pitch = S.line * size / S.size, storyX = Math.max(x0 + S.l, safe.l + 4), storyW = x1 - S.r - storyX, ask = words.lines.length - 1;
    const ownRows = words.lines.reduce((sum, t, i) => sum + rows(t, size, storyW, i === ask), 0), many = grows ? ownRows : Math.max(ownRows, STORY_ROWS.find(([em]) => storyW / size >= em)[1]);
    const said = (n, lines) => n * pitch + (lines - 2) * S.gap + S.ask;
    const rope = top + Math.max(T.sheet.rope, T.over + round + 8), from = rope + S.under, own = said(ownRows, words.lines.length), end = from + (grows ? own : said(many, 4));

    // The lines on the blanket, and how they break.
    const lineW = side ? PAD.words[1] - PAD.words[0] : W - safe.l - safe.r - 2 * say.x, tellW = side ? lineW : W - safe.l - safe.r - 2 * tell.x;
    const line = (said, most, width, h, way) => {
      // A number and what it counts stay together, and with large text "1200 windows." can be wider than the row: then the line is as large as that
      // allows. But it is never under the floor for that. In the smallest windows at the largest text the two are parted (see glued).
      const px = Math.min(most, Math.max(Math.min(most, floor), width / Math.max(...glued(said, words.nouns).split(" ").map((w) => wide(w, way.bold !== false))))), b = breaks(said, px, width, way);
      return { text: said, size: px, line: h, w: width, ...b, h: b.rows * px * h };
    };
    // Words are no smaller than this in any window, however small its parts are, and with larger text they are that much larger. Only in
    // the narrowest windows it is a little less, since a row would have one word.
    const floor = 15 * text * (grows && W < 375 ? 13 / 15 : 1);
    for (const [k, px] of [["tell", floor], ["lead", floor], ["yes", floor], ["solve", floor * 1.2]]) say[k] = say[k].map((v, at) => (at ? v : Math.max(px, v)));
    say.early = say.early.map((v) => Math.max(floor, v));
    for (const [k, px] of [["right", floor], ["no", floor * 1.2], ["miss", floor]]) tell[k] = Math.max(px, tell[k]);
    const yesSize = grows ? say.yes[0] : fitted(words.yes, say.yes[0], lineW, yesHow, say.yes[0] - floor >= 1 ? 1 : 0), yes = line(words.yes, yesSize, lineW, 1.15, yesHow);
    const lines = {};
    if (build) {
      lines.tell = line(words.build, say.tell[0], lineW, 1.15, how);
      lines.lead = line(words.lead, say.lead[0], lineW, 1.15, { ...how, bold: false, spare: large ? 1 : 0 });
      // The line of an early Check is the loudest thing there: the first of its sizes that fits into the room of the two lines it stands in for.
      // With large text, where the page may be as tall as its words, it goes down to the other line's own size for it, so that nothing moves when it comes.
      const room = Math.max(lines.lead.h, grows || side ? 0 : say.lead[1]), sizes = grows ? Array.from({ length: Math.max(1, Math.ceil(say.early[0] - say.lead[0]) + 1) }, (_, i) => Math.max(say.lead[0], say.early[0] - i)) : say.early;
      if (words.early) lines.early = line(words.early, sizes.find((px) => { const n = breaks(words.early, px, lineW, how).rows; return n === 1 || n * px * 1.15 <= room + 2; }) || sizes.at(-1), lineW, 1.15, how);
      lines.lead.room = room;
    } else {
      lines.yes = yes;
      // Over the keys of an iPhone held sideways there is room for a third row if the rows stand closer and "Now solve it." is smaller.
      const third = side && !pad && !grows && yes.rows > 2 && step === "solve";
      if (third) { yes.line = 1.1; yes.h = yes.rows * yes.size * 1.1; }
      if (step === "solve") lines.solve = line(words.solve, third ? Math.min(18, say.solve[0]) : say.solve[0], lineW, 1.15, how);
      else {
        // The fact after a miss has its own row where there is room for it, and so has "Yes!".
        const own = { ...how, spare: large || (side && pad) ? 1 : 0 }, cheer = { ...how, spare: side && pad ? 1 : 0 }, right = step === "right", px = right ? tell.right : side && !grows ? fitted(words.told, tell.miss, tellW, own, 2) : tell.miss;
        if (!right) lines.opens = line(words.opens, tell.no, tellW, 1.2, how);
        lines.told = line(words.told, px, tellW, 1.2, right ? cheer : own);
      }
    }
    if (grows) {
      say.tell[1] = build ? lines.tell.h + 2 : 0; say.lead[1] = build ? Math.max(lines.lead.h + 2, lines.early ? lines.early.h : 0) : 0; say.yes[1] = yes.h + 2;
      const a = say.lead[2] + say.lead[1] + say.tell[2] + say.tell[1] + say.over, b = say.solve[2] + say.solve[1] + say.yes[2] + say.yes[1] + say.over;
      say.room = [a, b];
      if (after) tell.h = lines.told.h + (lines.opens ? lines.opens.h : 0) + 4;
    } else if (!side) {
      // Nearly all of Division's on an iPhone have two rows there, and in a window 320 wide so has step one's line. The dogs stand a little higher
      // then, in both steps, so nobody moves at Check. An iPad has that room every time, since there the line after a wrong sentence has two rows where a right one's has one.
      const sure = pad || breaks(words.sure, fitted(words.sure, say.yes[0], lineW, how), lineW, how).rows > 1 ? say.solve[2] + say.solve[1] + say.yes[2] + 2 * say.yes[3] + say.two : 0;
      const first = breaks(words.build, say.tell[0], lineW, how), task = first.rows > 1 ? say.lead[2] + say.lead[1] + say.tell[2] + first.rows * say.tell[0] * 1.15 + say.over + 4 : 0;
      say.room = say.room.map((r) => Math.max(r, sure, task));
    }

    // The number sentence. Places, tiles and the wide key are 48 px at least, and 8 apart. One size of digit for a whole round, and never under 15 px.
    const some = digits.place > 3 ? "four" : digits.place > 2 ? "three" : "", P = { ...T.pillow, ...(some ? T.pillow[some] : {}) }, Q = { ...T.tile, ...(some ? T.tile[some] : {}) };
    const span = (side ? M - safe.l - 8 : W - safe.l - safe.r) - 16, spanned = () => 3 * P.w + 4 * P.g + P.eq + P.big;
    P.g = Math.max(8, P.g);
    if (spanned() > span) P.g = Math.max(8, P.g - (spanned() - span) / 4);
    if (spanned() > span) P.eq = Math.max(20, P.eq - (spanned() - span));
    if (spanned() > span) { const k = (span - 4 * P.g - P.eq) / (3 * P.w + P.big), w = Math.max(48, P.w * k); P.big = span - 4 * P.g - P.eq - 3 * w; P.w = w; }
    P.w = Math.floor(Math.max(48, P.w)); P.h = Math.max(48, P.h); P.g = Math.max(8, Math.round(P.g));
    P.size = Math.min(Math.max(15, P.size), (P.w - (some === "four" ? 10 : 16)) / (MOVIE_DIGIT * Math.max(2, digits.place)), (P.big - 16 - (pad ? 10 : 7)) / (MOVIE_DIGIT * Math.max(2, digits.answer)));
    // The tiles and the keys.
    const across = (w) => Math.min(w, side ? PAD.col[1] - PAD.col[0] : W - safe.l - safe.r - 28), col = (w) => (side ? R + PAD.col[0] + (PAD.col[1] - PAD.col[0] - w) / 2 : (W - w) / 2);
    const cols = side && (pad || across(1e4) < 4 * 48 + 3 * 8) ? 2 : 4, tileRows = 4 / cols;
    Q.g = Math.max(8, Q.g);
    if (cols * Q.w + (cols - 1) * Q.g > across(1e4)) { Q.g = 8; Q.w = (across(1e4) - (cols - 1) * 8) / cols; }
    Q.w = Math.floor(Math.max(48, Q.w)); Q.h = Math.round(Math.max(48, Q.h)); Q.g = Math.max(8, Math.round(Q.g));
    Q.size = Math.min(Math.max(15, Q.size), (Q.w - (some === "four" ? 8 : 14)) / (MOVIE_DIGIT * Math.max(2, digits.place)));
    const checkH = Math.max(48, T.check.h), nextH = Math.max(48, T.next.h), padW = across(K.w), six = K.cols === 6 && (padW - 5 * Math.min(8, K.gx)) / 6 >= 44, keyCols = six ? 6 : 3, gx = six ? Math.min(Math.max(6, K.gx), (padW - 6 * 44) / 5) : Math.max(6, K.gx), gy = Math.max(6, K.gy), keyH = Math.max(44, K.h);
    const keyW = (padW - (keyCols - 1) * gx) / keyCols, keyRows = 12 / keyCols, keysH = keyRows * keyH + (keyRows - 1) * gy;

    // From the foot up: the wide key, the tiles, the blanket's near edge, the number sentence, the lines over it, the dogs' feet. Held sideways
    // the keys are beside all that, and the sentence itself stands on the foot.
    let check = foot - T.check.end - checkH, next = foot - T.next.end - nextH, keys = foot - K.end - keysH;
    let tiles = check - Q.under - Q.h, row = side ? foot - P.end - P.h : Math.min(tiles - Q.over, keys - (six ? 0 : 10)) - B.hem - P.h, feet = row - (side ? T.gap : say.room[build ? 0 : 1]);
    // The child's own blanket: its near edge, over the tiles, over the keys, or over the one key there is after the answer.
    const tilesH = tileRows * Q.h + (tileRows - 1) * Q.g, read = (...list) => list.filter(Boolean).reduce((sum, l) => sum + l.h, 0);
    let cloth = 0, clothTop = 0, sayH = 0, over = 0;
    if (side) {
      clothTop = top + Math.max(PAD.far, T.over + round + 14);
      const edge = { build: check - Math.max(grows || !pad ? tilesH + 16 : 0, Math.min(PAD.tiles, check - clothTop - 60)), solve: (choose ? Math.min(keys, foot - K.end - 2 * Math.max(48, T.choose.h) - T.choose.g) : keys) - PAD.keys, after: next - PAD.next };
      cloth = edge[after ? "after" : step];
      sayH = build ? lines.tell.h + say.tell[2] + Math.max(lines.lead.h + (grows ? 2 : 0), lines.early ? lines.early.h : 0) : step === "solve" ? yes.h + say.yes[2] + lines.solve.h : yes.h + tell.under + read(lines.opens, lines.told);
      const need = (h, at, tight) => Math.ceil(h + 2 * (pad ? 8 : tight ? 3.5 : PAD.air[0]) - (at - clothTop));
      over = Math.max(0, need(sayH, cloth, yes.line === 1.1));
      // At the usual text nothing changes its size from step to step or from story to story, so all of them have the room the longest lines
      // there are need: step one's two, and three rows of what is said about the sentence, over "Now solve it.".
      if (!grows) {
        const tellH = breaks(words.build, say.tell[0], lineW, how).rows * say.tell[0] * 1.15 + say.tell[2] + breaks(words.lead, say.lead[0], lineW, { ...how, bold: false }).rows * say.lead[0] * 1.15;
        const threeH = 3 * say.yes[0] * (pad ? 1.15 : 1.1) + say.yes[2] + (pad ? say.solve[0] : Math.min(18, say.solve[0])) * 1.15;
        over = Math.max(over, need(tellH, edge.build), need(threeH, edge.solve, true));
      }
    }

    // The dogs have what is between the story's end and their feet. Leo is 1.04 times as tall as he is wide when he sits. If there is not
    // even room for his least size the page is so much taller, and all that stands on its foot goes down with it.
    const tall = 1.0375, L = T.leo, room = feet - end - L.air;
    // With large text the question, the sentence and all twelve keys are in view together: where they need more than there is, the dogs give way.
    const question = rows(words.lines[ask], size, storyW, true) * pitch, view = side ? 0 : keys + keysH + (T.over + 2) - (feet - L.air - question), give = grows && !side && step === "solve" ? Math.max(0, L.least * tall - (H - top - safe.b - view)) : 0;
    let smallest = Math.max(0, L.least - give / tall);
    if (side && !pad && last && room < smallest * tall) smallest = room >= 48 * tall || grows ? 48 : 0;   // the smallest iPhone held sideways: down to 48 px, and then no dogs
    const sat = Math.min(L.w, Math.max(smallest, room / tall)), leo = sat < 40 ? 0 : sat, more = Math.max(over, Math.ceil(end + (leo ? L.air + leo * tall : 4) - feet));
    const grown = Math.max(0, more);
    // After the answer its lines may need more than the tiles had.
    const tail = after && !side ? Math.max(0, Math.ceil(row + P.h + tell.under + tell.h + tell.foot - (next - B.after))) : 0;
    check += grown; tiles += grown; row += grown; feet += grown; keys += grown; next += grown + tail; cloth += grown;
    const page = H + grown + tail;
    // A window taller than the one drawn has the longer sheet for it, so that the dogs' heads are always in front of its hem.
    const spare = Math.max(0, feet - end - L.air - leo * tall - L.slack), sheetFoot = end + T.sheet.hem + (grows ? Math.max(0, spare - 20) : spare);
    const ground = T.ground[["park", "garden", "yard", "beach"].indexOf(place)], horizon = sheetFoot + ground;
    // After the answer the dogs stand on step one's line. The happy gang is 169 tall at its own size (203 with a Top Dog's crown), and smaller where a story and its lines leave less than that.
    const base = side ? row : row - say.alone - yes.rows * say.yes[3], front = base - T.stage.up, k = Math.min(T.stage.k, (front - end) / (crown ? 203 : 169));
    // With no room for a dog the child's blanket begins under the story.
    const far = Math.max(feet - B.far, grows && step === "right" ? front - 96 * k + 11 * u : 0, side || leo ? 0 : end + 2), near = !side && after ? next - B.after : row + P.h + B.hem;

    // ---------- every box ----------
    const px = (v) => Math.round(v), box = (x, y, w, h) => ({ x: px(x), y: px(y), w: px(w), h: px(h) });
    const rowX = Math.round(mid - spanned() / 2), step3 = P.w + P.g, boxes = {
      quit: box(left, top + T.over, round, round), story: { x: storyX, y: from, w: storyW, h: end - from },
      places: [0, 1, 2].map((i) => box(rowX + i * step3, row, P.w, P.h)), equals: box(rowX + 3 * step3, row, P.eq, P.h), answer: box(rowX + 3 * step3 + P.eq + P.g, row, P.big, P.h)
    };
    // The top row. Held sideways Stop has a place of its own. Held upright it is where the bar and its count are.
    const A = T.bar, readMost = right - (left + round + A.x) - A.end - 64, readW = Math.min(A.read, Math.max(92, readMost)), readX = right - readW, stopX = readX - A.space - A.stop, barX = left + round + A.x, barW = (side ? stopX : readX) - A.end - barX, cy = top + A.at;
    boxes.read = box(readX, top + T.over, readW, round);
    boxes.stop = box(stopX, top + T.over, A.stop, round);
    boxes.bar = { x: barX, y: cy - A.thick / 2, w: Math.max(30, barW), h: A.thick };
    const tag = A.tag;
    boxes.count = box(barX + Math.max(30, barW) + tag[0] - tag[2] / 2, cy + tag[1] - tag[3] / 2, tag[2], tag[3]);
    // What is pressed. Held sideways the tiles lie in the middle of the grass between the lines' blanket and Check.
    const tileX = Math.round(col(cols * Q.w + (cols - 1) * Q.g)), tileY = side ? (cloth + u * 5 + check - tilesH - 5) / 2 : tiles;
    boxes.tiles = [0, 1, 2, 3].map((i) => box(tileX + (i % cols) * (Q.w + Q.g), tileY + Math.floor(i / cols) * (Q.h + Q.g), Q.w, Q.h));
    boxes.check = box(col(across(T.check.w)), check, across(T.check.w), checkH);
    boxes.next = box(col(across(T.next.w)), next, across(T.next.w), nextH);
    boxes.pad = box(col(padW), keys, padW, keysH);
    const C = T.choose, cw = across(C.w), ch = Math.max(48, C.h), chooseH = (4 / C.cols) * ch + (4 / C.cols - 1) * C.g, ca = side ? cloth + (pad ? 10 : 6) : near + 9 * u, cb = foot + grown - (side || pad ? 0 : 6);
    boxes.choose = box(col(cw), ca + Math.max(0, (cb - ca - chooseH - 5) / 2), cw, chooseH);
    // The lines.
    const put = (l, x, y, h = l.h) => { if (l) Object.assign(l, { x, y, box: h }); }, lx = side ? R + PAD.words[0] : safe.l + say.x, tx = side ? lx : safe.l + tell.x;
    if (side) {
      const inView = (last, high) => Math.min(last - (H - top - safe.b) + 6, cloth - high - 8);   // on a page taller than the window the words are so far down that they and what is pressed are in view together
      let y = after ? clothTop + (pad ? 34 : 12) : clothTop + (cloth - clothTop - sayH) / 2;
      if (step === "solve" && page > H) y = Math.max(y, inView(keys + keysH, sayH));
      if (build) { put(lines.tell, lx, y); y += lines.tell.h + say.tell[2]; put(lines.lead, lx, y); put(lines.early, lx, y, Math.max(lines.lead.h, lines.early ? lines.early.h : 0)); }
      else if (step === "solve") { put(yes, lx, y); put(lines.solve, lx, y + yes.h + (yes.line === 1.1 ? 0 : say.yes[2])); }
      else {
        if (page > H) y = Math.max(y, inView(next + nextH, read(lines.opens, lines.told)) - yes.h - tell.under);
        put(yes, lx, y); y += yes.h + tell.under;
        if (lines.opens) { put(lines.opens, tx, y); y += lines.opens.h; }
        put(lines.told, tx, y);
      }
    } else if (build) {
      const ly = row - say.lead[2] - say.lead[1], th = Math.max(say.tell[1], lines.tell.h);
      put(lines.tell, lx, ly - say.tell[2] - th, th); put(lines.lead, lx, ly, say.lead[1]); put(lines.early, lx, ly, say.lead[1]);
    } else {
      const sy = row - say.solve[2] - say.solve[1], yesFoot = after ? row - say.alone : sy - say.yes[2];
      put(yes, lx, yesFoot - yes.h);
      if (lines.solve) put(lines.solve, lx, sy, say.solve[1]);
      if (after) { const all = read(lines.opens, lines.told); let y = row + P.h + tell.under + Math.max(0, (tell.h - all) / 2); if (lines.opens) { put(lines.opens, tx, y); y += lines.opens.h; } put(lines.told, tx, y); }
    }
    // Somebody comes over the hedge to the child's blanket after the answer: as large as the room under the words.
    let guest = null;
    if (side && after) {
      const g = PAD.guest, y = cloth - g.up, free = y - (lines.told.y + lines.told.h) - 4;
      if (free > 34) guest = { x: R + g.x, y, miss: Math.min(g.miss, free / 0.66), right: Math.min(g.right, free / 0.9) };
    }
    return {
      page, side, pad, u, s, M, x0, x1, mid, top: rope, sky: top, from, end, foot: sheetFoot, horizon, feet, leo, row, near, far, base, front, k, guest, lines, boxes,
      // A piece of popcorn on Leo's head lies up to 5 of his 80 units lower where the question comes nearer to it than 8 px, and what is taller is not there in a story that comes down to it.
      sunk: leo ? Math.min(5, Math.max(0, from + own + 8 - feet + 89 * leo / 80) * 80 / leo) : 0, hat: feet - 99 * leo / 80 > from + own - 0.12 * pitch,
      // A crown and a straw hat are never away: where the question is near they are worn a little lower and are a little smaller.
      worn: leo ? Math.max(0, Math.min(1, ((crown ? 104 : 98) - (feet - from - own) * 80 / leo) / (crown ? 12 : 8))) : 0,
      story: { size, line: pitch, gap: S.gap, ask: S.ask }, digit: P.size, tileDigit: Q.size, checkSize: T.check.size, nextSize: T.next.size, readSize: Math.min(A.readSize, A.readSize * readW / A.read), stopSize: A.readSize, tagSize: tag[4],
      key: { w: keyW, h: keyH, cols: keyCols, gx, gy, size: Math.min(K.size, keyH * 0.62), go: Math.min(K.go, keyW * 0.62) }, choose: { cols: C.cols, w: (cw - (C.cols - 1) * C.g) / C.cols, h: ch, g: C.g, size: C.size },
      cloth: side ? { x0: R + PAD.cloth[0], x1: R + PAD.cloth[1], far: clothTop, near: cloth, v: PAD.v } : null, hedge: side ? { x: M, y: top + Math.max(PAD.top, T.over + round + 10), rim: PAD.rim, bump: PAD.bump } : null,
      blanket: { farIn: B.farIn, nearIn: B.nearIn }, spread: T.spread || 0, sits: { x: W / 2 + T.sits.x, y: base - T.sits.up, w: T.sits.w }, stage: T.stage, trees: T.trees, safeFoot: foot, W, H, safe
    };
  }

  // Where each story is at the movies (the bank's own names, word-problems-bank.js). A story is always in the same place. A star is
  // Leo alone on the blanket, where the story has a number of dogs in it, and a word after a slash is the plain form of the place, where
  // the story counts what the place is made of (`plain`, look-art.js). A story that is not here fails tests/look-words.test.js.
  const MOVIE_STORIES = {
    park:
      "park-balls dogs-park-puddles dogs-park-bench-ducks dogs-park-picture* dogs-park-holes dogs-park-balls-share* " +
      "dogs-park-pond-toys* dogs-park-sticks* dogs-park-kites garden-animals-ant-legs sports-outdoors-wagon-wheels " +
      "sports-outdoors-bike-rows sports-outdoors-park-laps sports-outdoors-bike-wheels sports-outdoors-dog-boxes " +
      "big-numbers-park-birds/trees",
    garden:
      "garden-carrots garden-spiders garden-animals-nest-eggs garden-animals-duck-rows garden-animals-rabbit-carrots " +
      "garden-animals-spider-legs garden-animals-flower-bunches/flowers garden-animals-flower-friends/flowers " +
      "space-sea-music-robot-pancakes space-sea-music-robot-eyes space-sea-music-song-verses space-sea-music-toy-rockets " +
      "big-numbers-apple-farm big-numbers-letter-pictures",
    yard:
      "sticker-friends show-chairs garden-animals-seed-rows build-art-class-robot-towers/tower " +
      "build-art-class-crayon-boxes/crayons build-art-class-desk-rows build-art-class-block-boxes build-art-class-book-shelves " +
      "build-art-class-paint-desks build-art-class-sticker-pages space-sea-music-fish-tanks space-sea-music-star-picture " +
      "space-sea-music-singers sports-outdoors-rope-boxes sports-outdoors-rope-teams big-numbers-book-pages " +
      "big-numbers-tower-windows big-numbers-sticker-book big-numbers-seed-pots space-sea-music-planet-moons " +
      "garden-animals-flower-bees space-sea-music-moon-planets sports-outdoors-team-balls space-sea-music-class-bells " +
      "sports-outdoors-cone-rows",
    beach:
      "beach-shells space-sea-music-boats big-numbers-shell-picture dogs-park-beach-holes"
  };
  const MOVIES = new Map(Object.entries(MOVIE_STORIES).flatMap(([place, list]) => list.split(" ").map((one) => {
    const [name, plain = ""] = one.split("/");
    return [name.replace("*", ""), { place, plain, alone: name.endsWith("*") }];
  })));
  /** A story's place. One that has none yet is in the school yard, as most are, with Leo alone, so that it is still a page. */
  const movieOf = (id) => MOVIES.get(id) || { place: "yard", plain: "", alone: true };

  // ---------- Secret Squares, "Wake the house" (Issue #286, plans/286-words-squares.md): where everything is ----------
  // The numbers are the drawing's (plans/286-three-games/round2/boards/squares-b.cjs), in px of an iPhone of 390 by 844 and an iPad of
  // 820 by 1180, of the same two on their sides, and of the smallest iPhone. A window is of one of the two families, and wakeSizes works
  // out the rest. The house stands on the ground, so its heights are from there, and up is less, as on the page.
  //
  //   w       how much of the window the house and what is beside it take: their x are in it
  //   tower, main   left edge and width of the house's two parts
  //   step, win, head   how far it is to the next column and to the next floor, a square's window, and the radius of a round one
  //   leaf, ring, first   how far an open shutter stands out, the chosen window's ring, and the ring of the window to find first
  //   arch    a roof front's inner radius, and the width of its frame
  //   roof    from the ridge to the middle of the column numbers, from there to the eave, and from there to the first floor's windows
  //   base, band   from the foot of the lowest windows to the ground, and to the ledge over the ground floor
  //   cap     px of a unit of the nightcap's drawing, across and up, and how far its cuff is over the eave. `times` is the size of its ×
  //   num, lift   the size of the digits, and the room under a square's, where its flowers are
  //   mark, bloom, line, door, bay, pot   a wrong number's cross, a box of flowers, an ink line, the door, the friends' window, a tree in a pot
  //   walk, leo, up, sit   the path, and Leo: his middle, his foot and his width asleep, then with his head up, then sitting
  //   garden  the garden sign: its top, its foot and the foot of its posts, then its left edge, its width and the air at each side of its words
  //   low     a house of one floor: how tall its windows are, its round ones and fronts, Pickle's room on the ridge, his size, the sign's feet
  //   four    a house of four columns: its two parts, and closer windows, fronts, rings and shutters
  //   sign    the roof's: left edge, width, height, how far its foot is over the ridge, and the air at each side of its words. `feet` is its own
  //   type    the sizes of its words (plain, what is said about an answer, the end), then of the garden sign's, the largest first
  //   top     the top row: Quit's size and place, the bar's middle, how far the bar is from Quit and from the count, how thick it is, then the
  //           count (width, height, size, how far from the side) and how far the sign is under the clock's part of the screen
  //   tools   the small keys: how far under the ground, their height, their words' size, and their widths and the gap: two of them, and three
  //   keys    the number keys: how far under the small ones, the width of them all, the height of one, the gaps, the digits, the room under them
  //   table   the end. `box` is the cloth's front with its foot from the ground, `keys` the room between it and the three keys, their
  //           height, their gaps and the room under them. `leo` is his middle, his foot from the cloth's edge and his width. `tall` is for a cloth
  //           with more on it: the pancakes' middle and size, Leo's middle, his most, and the folded nightcap. `least` is how near the lowest windows a
  //           cloth may come, and `front` is where Leo sits before it on an iPad. `list` is the size of its words
  //   is      what is no size: how much lower Leo's lifted head is in units of his drawing, line heights, how many rows a cloth has room for as it is
  const WAKE_PHONE = {
    w: 390, tower: [16, 86], main: [102, 268], step: [89, 71], win: [58, 53], head: 24.5, leaf: [9, 6], ring: [8, 3, 4.5], first: [10.5, 8.5], arch: [35, 5.3], roof: [49, 34, 17], base: 95, band: 12,
    cap: [1.05, 1, 8], tassel: 0.92, times: 45, num: 30, lift: 5, mark: 3.6, bloom: [3, 4.9, 5, 4, 8.5], line: 2.5, door: [44, 65], bay: [114, -70, 97, 45], walk: [-7, 25], leo: [292, 19, 141], up: 141, sit: 118, garden: [-84, 26, 37, 4, 382, 8],
    low: { tall: 76, head: 28, arch: [38, 5.3], under: 60, dog: 1.9, feet: [124, 354] }, four: { tower: [12, 74], main: [86, 290], head: 24, arch: [30, 4.5], ring: [6, 2.5, 3.5], first: [8.5, 6.5], leaf: [8, 5] },
    sign: [104, 272, 96, 14, 8], feet: [150, 324], type: [16, 17, 20, 20, 18, 16], top: { round: 46, edge: 16, y: 2, mid: 25, bar: [28, 38, 20], tag: [56, 30, 17, 14], over: 56 },
    tools: { y: 33, h: 44, size: 16, two: [84, 270, 8], three: [58, 86, 202, 8] }, keys: { y: 10, w: 362, h: 52, gx: 8, gy: 10, size: 23.92, go: 23.92, end: 6 },
    table: { box: [16, 139, 358, 72], keys: [13, 49, 8, 15, 6], cakes: 166, k: 1.22, cap: [62, 1.15], drop: 13, leo: [303, 14, 170], tall: [230, 0.82, 316, 140, 78, 0.9], least: 40.6, list: 16, size: 16, wide: [92, 140, 110] },
    sun: [[84, -303], [88, -365], [87, -387], [78, -415]], sunR: 32, moon: [60, 83, 13], skyUp: 200, hills: 2, wave: 90, is: { nod: 11, high: 1.22, list: 1.3, title: 1.06, rows: 2 }
  };
  const WAKE_PAD = {
    w: 820, tower: [84, 148], main: [232, 504], step: [168, 117], win: [104, 88], head: 44, leaf: [20, 11], ring: [13, 5, 7], first: [17, 14], arch: [62, 9], roof: [80, 50, 27], base: 159, band: 22,
    cap: [1.64, 1.36, 13], tassel: 1.45, times: 70, num: 50, lift: 9, mark: 6, bloom: [5, 8, 9, 7, 14], line: 3.5, door: [76, 108], bay: [260, -113, 192, 72], walk: [-9, 40], leo: [600, 32, 232], up: 232, sit: 196, garden: [-138, 40, 54, 34, 752, 22],
    low: { tall: 128, head: 50, arch: [68, 9], under: 100, dog: 3, feet: [270, 700] }, four: { tower: [44, 136], main: [180, 600], head: 44, arch: [62, 9], ring: [13, 5, 7], first: [17, 14], leaf: [20, 11] },
    sign: [232, 504, 114, 24, 16], feet: [330, 638], type: [24, 27, 30, 30, 27, 24], top: { round: 58, edge: 24, y: 6, mid: 35, bar: [40, 70, 24], tag: [84, 42, 25, 24], over: 72 },
    tools: { y: 56, h: 50, size: 22, two: [130, 330, 14], three: [130, 130, 330, 14] }, keys: { y: 10, w: 620, h: 66, gx: 14, gy: 16, size: 30.36, go: 30.36, end: 16 },
    table: { box: [34, 199, 752, 104], keys: [20, 55, 16, 16, 6], cakes: 400, k: 2, cap: [134, 1.95], drop: 18, leo: [650, 22, 296], tall: [508, 1.45, 660, 228, 180, 1.5], least: 80, front: [716, 9, 196, 172], list: 24, size: 22, wide: [168, 232, 148] },
    sun: [[60, -260], [62, -400], [62, -540], [66, -650]], sunR: 42, moon: [54, 136, 22], skyUp: 120, hills: 2.6, wave: 120, is: { nod: 11, high: 1.25, list: 1.22, title: 1.06, rows: 2 }
  };
  // What the smallest iPhone has in place of an iPhone's: the floors are closer, and the ground floor, the roof and the path are lower.
  const WAKE_SMALL = but(WAKE_PHONE, {
    w: 375, tower: [14, 82], main: [96, 260], step: [86, 58], win: [56, 44], head: 23, ring: [6, 2.5, 3.5], first: [8.5, 6.5], arch: [33, 4.5], roof: [42, 30, 12], base: 73, band: 10,
    cap: [1, 0.83, 7], tassel: 0.8, times: 40, num: 28, lift: 6, mark: 3.1, bloom: [1, 4.3, 3.5, 3, 7.5], door: [38, 49], bay: [107, -49, 92, 32], walk: [-7, 15], leo: [284, 12, 120], up: 111, sit: 90, garden: [-67, 21, 26, 4, 367, 5],
    low: { tall: 64, head: 26, arch: [36, 4.5], under: 54, dog: 1.7, feet: [120, 340] }, four: { tower: [12, 70], main: [82, 281], head: 23, arch: [29, 4.5], leaf: [7, 5] },
    sign: [98, 263, 92, 6, 8], top: { round: 44, edge: 14, mid: 21, bar: [26, 35, 20], over: 45 }, tools: { y: 22, two: [80, 259, 8], three: [50, 86, 197, 7] }, keys: { w: 347, h: 46, gx: 7, gy: 9, size: 22, go: 22, end: 10 },
    table: { box: [14, 111, 347, 72], keys: [15, 48, 8, 15, 13], cakes: 160, k: 1.02, cap: [58, 1.05], drop: 12, leo: [292, 22, 146], tall: [222, 0.7, 306, 130, 73, 0.82], least: 34, wide: [90, 137, 104] },
    sun: [[78, -230], [84, -280], [83, -308], [74, -340]], sunR: 28, moon: [42, 76, 11], skyUp: 160, hills: 1.6, is: { nod: 15, high: 1.2 }
  });
  // Held sideways the keys are four rows of three on a hedge at the right, with the small keys over them. There `tools.y` is from the hedge's top,
  // and `two` and `three` are in as wide a row as the keys. `hedge` is how far it begins before the keys and under the clock's part, how wide one of
  // its round tops is, and how far the keys are from the side. `again` is the end's keys on it: how far under its top, their height, the gap, their words.
  // `sky` is how far an iPhone's ridge is under the clock's part, with the top row over it.
  // On an iPhone nothing can stand on the roof, so the sign is in the garden at the left, on two posts, with Leo between them.
  const WAKE_PHONE_SIDE = but(WAKE_PHONE, {
    w: 750, sky: 57, tower: [227, 68], main: [295, 208], step: [68, 57], win: [50, 44], head: 22, leaf: [6, 4.5], ring: [5.5, 2.2, 3], first: [8, 6], arch: [28.5, 3.5], roof: [41, 30, 12], base: 70, band: 9,
    cap: [0.82, 0.65, 7], tassel: 0.62, times: 31, num: 26, lift: 6, mark: 3, bloom: [1, 4.2, 3.5, 3, 7.5], door: [34, 44], bay: [311, -50, 104, 32], pot: 466, walk: [-7, 17], leo: [113, 14, 198], up: 198, sit: 166, garden: [-66, 7, 16, 2, 510, 8],
    low: { tall: 62, head: 24, arch: [30, 3.5] }, four: { tower: [221, 60], main: [281, 224], head: 22, arch: [24.5, 3], ring: [4.5, 1.8, 2.5], first: [6.5, 5], leaf: [3.5, 3] },
    sign: [2, 209, 136, 45, 8], feet: [33, 177], type: [16, 19, 21, 20, 17, 16], top: { edge: 8, y: 4, mid: 27, bar: [64, 43, 20], tag: [56, 30, 17, 4], over: 60 },
    hedge: [11.5, 51, 28, 4], tools: { y: 23, size: 15, two: [67, 143, 8], three: [44, 46, 116, 6] }, keys: { y: 16, w: 218, h: 48, size: 24, go: 24, end: 13 }, again: [59, 56, 18, 20],
    table: { box: [-25, 4, 312, 68], cakes: 198, k: 1, cap: [34, 0.9], drop: 11, leo: [81, 11, 170] }, sun: [[0, 0], [69, -114], [71, -132], [145, -322]], sunR: 21, moon: [103, 28, 11], skyUp: 110, hills: 1.1, wave: 60, is: { list: 1.22 }
  });
  /**
   * An iPad's house in a low window: the house of one held sideways. Its floors, its roof and its ground floor are lower, and what has to keep its shape
   * is smaller with them: the round windows, the door, the friends' window, the nightcap and Leo. The walls and the sign keep their widths.
   */
  const lower = (T) => but(T, {
    step: [T.step[0], 104], win: [T.win[0], 78], head: 42, ring: [12, 5, 7], first: [16, 13], arch: [58, 8], roof: [70, 46, 22], base: 128, band: 18, cap: [T.cap[0] * 0.96, 1.3, 11], tassel: 1.4, times: 67, mark: 5.5, bloom: [2.5, 7.4, 7.5, 6, 13],
    door: [70, 92], bay: [T.bay[0], -91, 180, 55], walk: [-9, 24], leo: [T.leo[0], 18, 208], up: 186, sit: 157, garden: [-111, 18, 26, ...T.garden.slice(3)], low: { tall: 112, head: 47, arch: [63, 8], under: 94, dog: 2.8 }, four: { head: 42, arch: [58, 8], ring: [12, 5, 7], first: [16, 13] }, is: { nod: 15 }
  });
  const WAKE_PAD_SIDE = but(lower(WAKE_PAD), {
    w: 786, tower: [66, 142], main: [208, 504], bay: [236, -91, 180, 55], leo: [588, 18, 208], garden: [-111, 18, 26, 40, 732, 22], low: { feet: [246, 676] }, four: { tower: [24, 128], main: [152, 566] },
    sign: [208, 504, 109, 24, 16], feet: [306, 614], top: { tag: [84, 42, 25, 26], over: 71 },
    hedge: [34, 80, 46, 28], tools: { y: 36, h: 54, two: [158, 158, 16], three: [158, 158, 332, 14] }, keys: { y: 26, w: 332, h: 110, gx: 16, size: 38, go: 38 }, again: [44, 78, 20, 28],
    table: { box: [-58, -8, 432, 104], cakes: 150, k: 1.9, cap: [41, 1.3], drop: 16, leo: [312, 22, 288] }, sun: [[60, -228], [44, -308], [44, -428], [58, -552]], sunR: 40, moon: [52, 136, 22], hills: 2.2
  });
  /** And with the lowest floors it can have. */
  const lowest = (T) => but(T, {
    step: [T.step[0], 82], win: [T.win[0], 62], head: 35, leaf: [T.leaf[0], 9], ring: [8.5, 3.5, 5], first: [11.5, 9], arch: [48, 7], roof: [58, 40, 16], base: 110, band: 14, cap: [T.cap[0] * 0.86, 1, 9], tassel: 1.1, times: 54, num: 44, lift: 8, mark: 5, bloom: [1.5, 6, 5.5, 4.5, 11],
    door: [58, 78], bay: [T.bay[0], -80, 170, 46], walk: [-9, 22], leo: [T.leo[0], 17, 172], up: 156, sit: 134, garden: [-96, 17, 25, ...T.garden.slice(3)], low: { tall: 88, head: 40, arch: [53, 7], under: 84, dog: 2.5 }, four: { head: 37, arch: [49, 7], ring: [8.5, 3.5, 5], first: [11.5, 9] }, is: { nod: 15 }
  });
  // The largest text, twice the usual. Words are twice as large and the digits on the keys 1.46 times, and nothing else grows. An iPad's house is as wide as its
  // screen, with closer floors. On an iPhone the house is close to the smallest one's.
  const LARGE_PHONE = but(WAKE_PHONE, {
    sign: [104, 272, 96, 14, 4], type: [32, 34, 40, 34, 33, 32], top: { bar: [28, 40, 20], tag: [96, 46, 32, 16] }, tools: { y: 33, h: 58, size: 22, two: [78, 276, 8], three: [64, 116, 168, 7] }, keys: { size: 35, go: 28 },
    table: { box: [16, 278, 358, 208], keys: [22, 54, 8, 15, 11], list: 32, size: 24, wide: [92, 186, 164] }, is: { high: 1.2, list: 1.2, title: 0.92, rows: 4 }
  });
  const LARGE_PHONE_LOW = but(LARGE_PHONE, {
    tools: { y: 23 },
    tower: [16, 78], main: [94, 276], step: [91, 60], win: [60, 46], head: 23.5, ring: [6.5, 2.5, 3.5], first: [9, 7], arch: [33, 4.5], roof: [43, 31, 12], base: 75, band: 10,
    cap: [0.95, 0.71, 7], tassel: 0.66, times: 38, lift: 6, mark: 3.2, bloom: [1, 4.4, 3.5, 3, 8], door: [38, 50], bay: [107, -53, 96, 36], walk: [-7, 16], leo: [296, 13, 125], up: 117, sit: 94, garden: [-72, 16, 30, 4, 382, 8],
    low: { tall: 62, head: 26, arch: [36, 4.5] }, four: { tower: [12, 70], main: [82, 294], head: 23.5, arch: [31, 4.5], leaf: [7, 5] }, sun: [[78, -286], [84, -336], [83, -364], [74, -396]], sunR: 23, skyUp: 160, hills: 1.6, is: { nod: 15 }
  });
  const LARGE_PAD = but(WAKE_PAD, {
    tower: [24, 112], main: [136, 648], step: [212, 92], win: [112, 70], head: 38, ring: [10, 4, 6], first: [13, 10.5], arch: [52, 8], roof: [64, 44, 19], base: 139, band: 16,
    cap: [1.25, 1.12, 10], tassel: 1.15, times: 56, num: 46, bloom: [1.5, 6.8, 6.5, 5, 12], door: [64, 90], bay: [166, -103, 190, 60], walk: [-9, 32], leo: [640, 25, 214], up: 207, sit: 178, garden: [-124, 32, 46, 24, 772, 22],
    low: { tall: 96, head: 44, arch: [58, 8], under: 95, feet: [250, 684] }, four: { tower: [24, 112], main: [136, 648], head: 44, arch: [58, 8], ring: [10, 4, 6], first: [13, 10.5] },
    sign: [127, 674, 240, 19, 4], feet: [250, 684], type: [46, 50, 60, 50, 48, 46], top: { bar: [40, 106, 24], tag: [128, 64, 44, 24], over: 75 }, tools: { y: 40, h: 54, size: 33, two: [124, 482, 14], three: [120, 184, 444, 12] }, keys: { y: 16, size: 44, go: 44 },
    table: { box: [24, 182, 772, 176], keys: [26, 58, 14, 15, 8], cakes: 440, k: 1.5, cap: [190, 1.38], leo: [650, 34, 215], list: 46, size: 33, wide: [200, 290, 222] }, sun: [[60, -266], [46, -506], [46, -586], [58, -726]], sunR: 40, moon: [54, 158, 22], hills: 2, is: { nod: 15, high: 1.16, list: 1.2, title: 1 }
  });
  const LARGE_PHONE_SIDE = but(WAKE_PHONE_SIDE, { type: [32, 36, 40, 36, 34, 32], top: { bar: [64, 45, 20], tag: [96, 46, 32, 4] }, tools: { h: 52, size: 20 }, keys: { size: 33, go: 28 }, again: [59, 56, 18, 28], table: { list: 32 }, is: { high: 1.2, list: 1.2, title: 1 } });
  const LARGE_PAD_SIDE = but(lowest(WAKE_PAD_SIDE), {
    tower: [16, 112], main: [128, 634], step: [206, 82], win: [112, 62], leaf: [20, 9], cap: [1.25, 1, 9], bay: [156, -80, 170, 46], garden: [-96, 17, 25, 16, 754, 22], four: { tower: [16, 112], main: [128, 634] }, low: { feet: [240, 660] },
    sign: [106, 672, 221, 14, 4], feet: [240, 660], type: [46, 50, 60, 50, 48, 46], top: { bar: [40, 106, 24], tag: [128, 64, 44, 26], over: 71 }, tools: { size: 28 }, keys: { size: 50, go: 50 }, again: [44, 78, 20, 38], table: { list: 46, size: 33 }, is: { high: 1.16, list: 1.2, title: 1 }
  });
  // Two lower houses on an iPhone held sideways. The smallest iPhone has no room under the foot of the screen that is the home line's, so there the roof and the floors are closer, and
  // the ground floor is as tall as the longest list of squares takes on its narrow garden sign. An iPhone 375 px high has that room, and the same roof and floors.
  const sideSmall = (T) => but(T, { sky: 48, step: [T.step[0], 56], roof: [39, 29, 11], base: 84, door: [T.door[0], 52], bay: [T.bay[0], -62, 104, 38], garden: [-81, 6, 14, ...T.garden.slice(3)] });
  const sideLower = (T) => but(sideSmall(T), { base: 70, door: T.door, bay: T.bay, garden: [-67, 14, 19, ...T.garden.slice(3)] });
  // For each kind of window: how it is drawn, and then how it is in a lower one. Each is at the usual text and at the largest, and a size between is between.
  const WAKE = {
    phone: [[WAKE_PHONE, LARGE_PHONE], [WAKE_SMALL, LARGE_PHONE_LOW]], pad: [[WAKE_PAD, LARGE_PAD], [lower(WAKE_PAD), lowest(LARGE_PAD)], [lowest(WAKE_PAD), lowest(LARGE_PAD)]],
    phoneSide: [[WAKE_PHONE_SIDE, LARGE_PHONE_SIDE], [sideLower(WAKE_PHONE_SIDE), sideLower(LARGE_PHONE_SIDE)]], bareSide: [[sideSmall(WAKE_PHONE_SIDE), sideSmall(LARGE_PHONE_SIDE)], [sideLower(WAKE_PHONE_SIDE), sideLower(LARGE_PHONE_SIDE)]], padSide: [[WAKE_PAD_SIDE, LARGE_PAD_SIDE], [lowest(WAKE_PAD_SIDE), LARGE_PAD_SIDE]]
  };
  // What grows and shines there, for the same four: stars from under the clock's part of the screen, clouds, trees and bushes from the ground, and what is on the grass.
  // An x is from the nearer side of the window. An iPhone with a home button has no tall clock's part, so its stars are lower. A house that is as wide as an iPad has no
  // trees beside it, and what grows there is in the two narrow strips that are left (`padWide`, `padSideWide`).
  const WAKE_YARD = {
    bare: { stars: [[20, 102], [80, 72], [246, -6], [300, -12], [74, -8], [366, 156]], clouds: [], trees: [], bushes: [[4, 44], [386, 46]], tufts: [], tuftsEnd: [], flowers: [] },
    padWide: { stars: [[100, 108], [30, 98], [26, 258], [104, 208], [806, 348]], clouds: [], trees: [], bushes: [[6, 80], [812, 70]], tufts: [[24, 114], [46, 234], [796, 144], [776, 244]], tuftsEnd: [], flowers: [[60, 154], [30, 184], [766, 174], [794, 214]] },
    padSideWide: { stars: [[100, 96], [176, 98], [24, 228], [758, 108], [752, 184], [40, 298]], clouds: [], trees: [], bushes: [[6, 80], [780, 70]], tufts: [], tuftsEnd: [], flowers: [] },
    phone: { stars: [[26, 77], [86, 65], [246, -13], [300, -25], [120, -21], [60, -7], [378, 179]], clouds: [], trees: [], bushes: [[4, 44], [386, 46]], tufts: [], tuftsEnd: [], flowers: [] },
    pad: {
      stars: [[100, 96], [196, 108], [30, 218], [786, 138], [772, 294], [64, 290]], clouds: [[742, -612, 1.05]], trees: [[786, 6, 250], [26, 4, 210]], bushes: [[40, 110], [776, 120]],
      tufts: [[30, 84], [62, 200], [786, 130], [748, 80], [772, 240], [36, 270]], tuftsEnd: [[26, 86], [796, 86], [60, 256], [770, 260]], flowers: [[40, 120], [70, 150], [26, 216], [66, 250], [764, 104], [792, 174], [756, 196], [790, 260]]
    },
    phoneSide: { stars: [[122, 18], [196, 40], [226, 14], [24, 40], [30, 130], [20, 200]], clouds: [], trees: [[10, 4, 150]], bushes: [[266, 40]], tufts: [], tuftsEnd: [], flowers: [] },
    padSide: { stars: [[100, 96], [176, 98], [24, 228], [758, 108], [752, 184], [40, 298]], clouds: [[737, -520, 0.62]], trees: [[14, 4, 200], [762, 6, 190]], bushes: [[34, 90], [744, 90]], tufts: [], tuftsEnd: [], flowers: [] }
  };
  // How wide the words on the small keys are, in their size: Hint, Show me, Which squares are left?, and the wider of the two rows of the last two, "Show / me" and "Which squares / are left?".
  // HEADING is how wide the end's heading is in its size, in the numbers' typeface: "How you found them", the widest of its two rows and of its three, and "What next?".
  const TOOL_EMS = { one: [1.97, 4.28, 11.28], two: [1.97, 2.48, 6.91] }, HEADING = { one: 9.82, two: 5.5, three: 4.06, short: 5.66 };   // a hair more than they are: a word that has no room goes to a next row
  const WIN_LEAST = KEY_LEAST, NUMBER_LEAST_WAKE = 22, DIGITS_3 = 1.82, DIGITS_2 = 1.212, TOOL_GAP = 6;   // a window that is pressed, a digit in it, how wide three and two digits are in their size, and the least between two small keys
  const WAKE_SIGN = 4, CAP_TIP = 160;   // a sign's ink edge, and how many units the nightcap is tall when it stands up
  const PICKLE_HIGH = 31.7;   // how tall the dachshund on a low house stands with his nightcap on, in the units of his drawing
  const GO_EMS = 1.7, AGAIN_EMS = 14.2, KEY_AIR = 14;   // how wide Go is and the end's three longest keys' words together, in their size, and what one of those keys is wider than its words: its edge and a little air at both sides
  const LEO_SITS = 0.77, LEO_AIR = 14.5, LEO_ROOM = 112;   // how tall Leo sits with his nightcap on, in parts of his width, the air over and under him, and the least from the ground up to a sign in the garden: he is under it, and at the end behind the table

  /** How far the house is awake: 0 with nothing found, 3 when all is, and between them 1 for fewer than half and 2 from half on (decision 13). */
  function wakeStep(done, total) { return !done ? 0 : done >= total ? 3 : done < total / 2 ? 1 : 2; }

  /** Widths that share `room`: each has its part, but none less than its `least`, as long as they all have that. */
  function shared(widths, least, room) {
    const sum = (list) => list.reduce((a, b) => a + b, 0), part = widths.map((w) => w * room / sum(widths)), missing = sum(part.map((w, i) => Math.max(0, least[i] - w))), spare = sum(part.map((w, i) => Math.max(0, w - least[i])));
    return part.map((w, i) => (w < least[i] ? least[i] : w - (w - least[i]) * Math.min(1, missing / (spare || 1))));
  }

  /** Keeps together what is read together: "row 1", "is 10", "2 to 12" and a whole equation. `all` also keeps each box's name whole ("row 2, column 3;", "column 1 number,"). */
  function tied(text, all) {
    const t = text.replace(/\b(row|column|is) (\d)/gi, "$1\u00a0$2").replace(/(\d) to (?=\d)/g, "$1\u00a0to\u00a0").replace(/([\d?]) ([×÷=]) (?=[\d?])/g, "$1\u00a0$2\u00a0");
    return all ? t.replace(/(row\u00a0\d,) (column)/g, "$1\u00a0$2").replace(/((?:row|column)\u00a0\d) (number)/g, "$1\u00a0$2") : t;
  }

  /**
   * The words of the two signs, measured. A line is { text, size, bold, tone }: `bold` is true, or the pieces of it that are bold, and `tone`
   * is "muted", "good", "blue" or "". What is written there has its rows from the browser, so here only their number counts.
   */
  function wakeWords({ top, how, says, ends, wide }) {
    const known = [new Map(), new Map()], cut = new Map(), all = {};
    /**
     * The words of a text, each with how wide it is and how wide the space before it, in parts of its size, and the widest of them. A text is always bold in the
     * same places. Bold letters are wider, and so are the spaces inside a bold piece: a line with many of them would have a row too few if its spaces were counted as thin ones.
     */
    const measured = (text, bold) => {
      const mine = known[bold === true ? 1 : 0];
      if (!mine.has(text)) {
        let from = 0, at = 0;
        const pieces = (Array.isArray(bold) ? bold : []).flatMap((t) => { const i = text.indexOf(t, from); if (i < 0) return []; from = i + t.length; return [[i, from]]; }), heavy = (i) => bold === true || pieces.some(([a, b]) => i >= a && i < b);
        const list = text.split(" ").map((word) => { const one = [wide(word, heavy(at)), at ? wide(" ", heavy(at - 1)) : 0]; at += word.length + 1; return one; });
        mine.set(text, { list, widest: Math.max(...list.map(([w]) => w)) });
      }
      return mine.get(text);
    };
    const line = (text, size, bold = false, tone = "") => ({ text, size, bold, tone });
    /** How many rows a line has in a width. A word that is wider than its row has no place there, so then it is as if there were no room at all. */
    const rows = ({ text, size, bold }, width) => {
      const { list, widest } = measured(text, bold); let n = 1, at = 0;
      if (widest * size > width + 0.5) return 99;
      for (const [w, gap] of list) { const next = at ? at + (gap + w) * size : w * size; if (at && next > width) { n++; at = w * size; } else at = next; }
      return n;
    };
    const tall = (lines, width, high) => lines.reduce((sum, l) => sum + rows(l, width) * l.size * high, 0);
    const first = tied(top.level + (top.range ? " " + top.range : "")), example = splitSpaces(how, (before) => before.endsWith(":")).map((t) => tied(t)), level = (size, tone = "") => line(first, size, [top.level], tone), start = (size) => [level(size), ...example.map((t) => line(t, size, false, "muted"))];   // what it is for, and then the example, each begins a line
    /** The ways to write what is said about an answer, the best first: "Not quite." and the end's words have a line of their own, and then they run on. */
    const ways = (said, [plain, big, won], end, tone) => {
      if (!cut.has(said)) cut.set(said, [splitSpaces(said, (before, after) => before.endsWith("quite.") || (before.endsWith(".") && /^You (?:found|filled)/.test(after))).map((t) => tied(t)), [tied(said)]]);
      const [parts, whole] = cut.get(said), at = (size, list) => list.map((t) => line(t, size, true, tone));
      return [...(end ? [at(won, parts)] : []), at(big, parts), ...(parts.length > 1 ? [at(big, whole)] : []), at(plain, parts), ...(parts.length > 1 ? [at(plain, whole)] : [])];
    };
    /** How tall the sign has to be inside for all it ever says in this puzzle, when it has `room` as it is. It is asked for many widths with the same sizes, so what there is to say is written once for those. */
    const need = (width, room, type, high) => {
      if (all.type !== type) Object.assign(all, { type, start: start(type[0]), list: [...says.map((said) => ways(said, type, false, "")), ...ends.map((said) => ways(said, type, true, ""))] });
      const mine = tall(all.start, width, high), enough = Math.max(room, mine); let most = mine;
      for (const said of all.list) {
        let least = Infinity;
        for (const way of said) { least = Math.min(least, tall(way, width, high)); if (least <= enough + 1) break; }
        most = Math.max(most, least);
      }
      return most;
    };
    /** What is on it now. The level's line stays over an answer where there is room for both. */
    const roof = ({ said, good, end }, width, room, type, high) => {
      if (!said) return start(type[0]);
      const list = ways(said, type, !!end, good ? "good" : ""), fits = (lines) => tall(lines, width, high) <= room + 1, both = [level(type[0], "muted"), ...list[0]];
      return !end && fits(both) ? both : list.find(fits) || list[list.length - 1];   // the last way is the smallest, for a line that is longer than any the sign was made for
    };
    return { em: wide, line, rows, tall, need, roof };
  }

  /**
   * What a puzzle's shape makes of a window's numbers: how tall its windows are, how large its round ones and the fronts round them, and how far the
   * ridge is over the ground. Two floors are one step lower. One floor has taller windows, and four columns are closer.
   */
  function storeys(T, rows, cols) {
    const low = rows === 1, part = { ...T, ...(low ? { head: T.low.head, arch: T.low.arch } : {}), ...(cols === 4 ? T.four : {}) }, tall = low ? T.low.tall : T.win[1];
    return { part, tall, up: T.base + tall + (rows - 1) * T.step[1] + T.roof[0] + T.roof[1] + T.roof[2] + part.head - T.head + part.arch[0] - T.arch[0] };
  }
  /** The least a square's window is wide that has three digits in it, and how much wider a house of four columns has to be than its table for that. */
  const hundredsWide = (pad) => DIGITS_3 * NUMBER_LEAST_WAKE + (pad ? 18 : 11), wider = (T, { cols, most }, pad) => (most > 99 ? Math.max(0, (hundredsWide(pad) + (pad ? 14.1 : 11.1)) * cols - (cols === 4 ? T.four.main[1] : T.step[0] * cols)) : 0);
  /** How much lower a sign is on a house of two floors, where the cat lies on it: so she is under the bar, and on an iPhone under the count beside it. The look draws her as large in every window. */
  const underBar = (T, pad) => Math.max(0, T.top.mid + (pad ? T.top.bar[2] / 2 + 62 : T.top.tag[1] / 2 + 37) - T.top.over);
  /** How far from the house's left edge a sign may begin that stands on the roof beside the nightcap. The cap is the narrower the higher the sign's foot is over its cuff. */
  function pastCap(T, rows, cols) {
    const { part } = storeys(T, rows, cols), u = (T.roof[0] + T.roof[1] - T.cap[2] + T.sign[3] + (rows === 1 ? T.low.under : 0)) / (T.cap[1] * [1.3, 1.15, 1][rows - 1]);
    return part.tower[0] + part.tower[1] / 2 + T.cap[0] * Math.max(8, 53 - 0.245 * u) + T.line + 0.5;
  }
  /**
   * The house of one puzzle on the ground at `g`: the drawing's `room`, where the reasons are. `x` is where the numbers' left edge is on the
   * page, and `tip` how high the nightcap may stand. Held sideways a house that has to be wider is so to the left.
   */
  function wakeHouse(T, { rows, cols, most, head }, { pad, side, x, g, tip }) {
    const low = rows === 1, hundreds = most > 99, frame = pad ? 8 : 4.5, apart = pad ? 8 : 5, half = (v) => Math.floor(v * 2 + 0.02) / 2, { part: S, tall, up } = storeys(T, rows, cols);
    let [tower, main] = [S.tower, S.main].map(([a, w]) => [x + a, w]), leaf = S.leaf[0] * (hundreds ? 0.75 : 1), step = cols === 3 ? T.step[0] : main[1] / cols, air = hundreds ? 0 : pad ? 10 : 5;
    const wideOf = (f) => Math.max(WIN_LEAST, low || hundreds ? Math.min(step - 2 * f - apart, low ? tall * 1.15 : T.win[0] * 1.14) : Math.min(T.win[0], step - 2 * f - apart));
    // Three digits are never under 22 px. Where they would be, the shutters are narrower, then the windows are closer, then the house is wider.
    const least = hundredsWide(pad), more = wider(T, { cols, most }, pad), shift = more * (side ? 1 : 0.5);
    if (more) { step += more / cols; main = [main[0] - shift, main[1] + more]; tower = [tower[0] - shift, tower[1]]; }
    if (hundreds && wideOf(leaf) < least + 4) leaf = Math.max(3, Math.min(leaf, (step - apart - least - 4) / 2));
    leaf = Math.max(2, Math.min(leaf, (step - 2.5 - WIN_LEAST) / 2));
    const wide = wideOf(leaf), mid = main[0] + main[1] / 2, middle = tower[0] + tower[1] / 2;
    if (hundreds) air = Math.max(2, Math.min(wide * 0.11, wide - 2 * frame - DIGITS_3 * NUMBER_LEAST_WAKE));
    const num = Math.min(T.num * (low ? 1.25 : 1), (wide - 2 * frame - air) / (hundreds ? DIGITS_3 : DIGITS_2)), roundTwo = (S.head - frame - (pad ? 2 : 1)) / 0.71;
    const floors = g - T.base, first = floors - tall - (rows - 1) * T.step[1], eave = first - T.roof[2], headY = eave - T.roof[1] - (S.head - T.head), ridge = g - up, cuff = eave - T.cap[2];
    return {
      line: T.line, tower, main, ridge, headY, eave, rows: Array.from({ length: rows }, (_, i) => first + i * T.step[1]), cols: Array.from({ length: cols }, (_, i) => mid + (i - (cols - 1) / 2) * step), step: [step, T.step[1]],
      win: [wide, tall], head: S.head, leaf: [leaf, Math.min(S.leaf[1], step / 2 - S.head - 1.1)], ring: S.ring, first: S.first, arch: S.arch, band: T.band, floors, g,
      // The cap is the taller the lower the house is, as far as its tip has room.
      cap: [middle, cuff, T.cap[0] * Math.min(1, tower[1] / T.tower[1]), Math.min(T.cap[1] * (low ? 1.3 : rows === 2 ? 1.15 : 1), (cuff - tip - T.tassel * 20) / CAP_TIP)], tassel: T.tassel, times: T.times,
      num: half(num), numTwo: half(Math.min(num, roundTwo)), numRound: half(Math.min(num, head > 9 ? roundTwo : (2 * S.head - 2 * frame - 1.5) / DIGITS_2)), lift: T.lift, mark: T.mark, bloom: T.bloom,
      door: [middle, ...T.door], bay: [x + T.bay[0] + S.main[0] - T.main[0], g + T.bay[1], T.bay[2], T.bay[3]], pot: T.pot ? x + T.pot : 0, down: (3 - rows) * T.step[1] + T.win[1] - tall,
      walk: T.walk.map((v) => g + v), leo: [x + T.leo[0], g + T.leo[1], T.leo[2]], up: T.up, sit: T.sit, nod: T.is.nod, skyUp: T.skyUp, sunR: T.sunR
    };
  }

  /** A box for the page's own HTML, in whole px. Its edges are rounded and not its width, so that what stands side by side stays apart. */
  function boxed(x, y, w, h) { const l = Math.round(x), t = Math.round(y); return { x: l, y: t, w: Math.round(x + w) - l, h: Math.round(y + h) - t }; }
  /** Boxes beside each other from `x` on. */
  function inRow(widths, x, y, h, gap) { let at = x; return widths.map((w) => { const b = boxed(at, y, w, h); at += w + gap; return b; }); }
  /** Whole sentences in as few lines as they fit in: the next one goes on the same line where there is room for all of it. */
  function filled(parts, fits) { return parts.reduce((lines, t) => { const both = lines.length ? lines[lines.length - 1] + " " + t : ""; return both && fits(both) ? [...lines.slice(0, -1), both] : [...lines, t]; }, []); }

  /**
   * The numbers of one window: `c` levels lower than it is drawn, and as much larger as `size` says for their width, with
   * nothing under what it may be. `floor` is that for the signs' words, and `list` how tall the garden sign is at the
   * least, so that the longest list of squares fits on an iPad's, and in a window that is a third of one. The top row grows with a large house to 1.2 times its size at the most.
   */
  function wakeTable(c, size, { levels, floor, list, read }) {
    const i = Math.min(Math.floor(c), levels.length - 2), a = levels[i], b = levels[i + 1], k = size(a.w + (b.w - a.w) * (c - i)), T = { ...between(a, b, c - i, k), k, is: between(a.is, b.is, c - i), top: between(a.top, b.top, c - i, Math.min(k, 1.2)) };
    const held = (S) => { const head = Math.max(S.head, WIN_LEAST / 2); return { head, arch: [Math.max(S.arch[0], head + 2), S.arch[1]] }; }, words = Math.max(1, floor / T.type[0]);
    Object.assign(T, held(T), { low: { ...T.low, ...held(T.low), tall: Math.max(T.low.tall, WIN_LEAST) }, four: { ...T.four, ...held(T.four) }, win: T.win.map((v) => Math.max(v, WIN_LEAST)), type: T.type.map((v) => Math.max(v * words, floor)) });
    T.step = [T.step[0], Math.max(T.step[1], T.win[1] + 12)];
    T.roof = [Math.max(T.roof[0], T.arch[0] + T.arch[1] + 4), Math.max(T.roof[1], T.head + 4), Math.max(T.roof[2], 10)];
    T.top.round = Math.max(T.top.round, KEY_LEAST); T.tools = { ...T.tools, h: Math.max(T.tools.h, KEY_LEAST), size: Math.max(T.tools.size, 15), ...Object.fromEntries(["two", "three"].map((key) => [key, T.tools[key].map((v, i, all) => (i === all.length - 1 ? Math.max(v, TOOL_GAP) : v))])) }; T.keys = { ...T.keys, h: Math.max(T.keys.h, KEY_LEAST), size: Math.max(T.keys.size, 22), go: Math.max(T.keys.go, 20) };
    T.table = { ...T.table, size: Math.max(T.table.size, 15), keys: T.table.keys.map((v, i) => (i === 1 ? Math.max(v, KEY_LEAST) : v)), list: Math.max(T.table.list, read), air: Math.max(6, T.table.box[3] - (T.is.title + T.is.rows) * T.table.list * T.is.list) };
    // The garden sign is under the yellow ring of the lowest windows, but for a line of it: that can be round the very box a hint is about. Where that is too low for the list, the ground floor is taller.
    const [drawn, foot] = T.garden, top = Math.max(drawn, T.first[0] - 2.5 - T.base), short = Math.max(0, list - foot + top); T.garden = [top - short, ...T.garden.slice(1)]; T.base += short;
    return T;
  }
  /** A house with `f` of the room that is too much for it between its floors, in its windows, in the ground floor and in the keys. What is left over is sky. `rows` is how many rows of keys there are. */
  function airier(T, f, rows) {
    const more = (v, part) => v * (1 + part * f);
    return { ...T, win: [T.win[0], more(T.win[1], 0.12)], step: [T.step[0], more(T.step[1], 0.22)], base: more(T.base, 0.3), door: [more(T.door[0], 0.12), more(T.door[1], 0.3)], bay: [T.bay[0], more(T.bay[1], 0.3), T.bay[2], more(T.bay[3], 0.3)], low: { ...T.low, tall: more(T.low.tall, 0.12) }, keys: rows ? { ...T.keys, h: more(T.keys.h, 0.25) } : T.keys };
  }
  /** How tall a house with three floors can get by that. */
  const airiest = (T, rows) => T.win[1] * 0.12 + 2 * T.step[1] * 0.22 + T.base * 0.3 + rows * T.keys.h * 0.25;
  /**
   * How far a window's numbers go down, and how large they are: as drawn where that fits, then lower, then smaller, down to `least`. `lack` is asked with both how much taller
   * it all is than its room, and `of` is a part of the size the width allows. Where nothing fits the page grows, and the house is the size from `grown` on that makes it the shortest:
   * in a wide and low window a house as large as its width allows would only have to be moved the more.
   */
  function roomiest(most, least, grown, lack) {
    const fits = (c, of) => lack(c, of) <= 0.4, search = (from, to, ok) => { for (let i = 0; i < 7; i++) { const half = (from + to) / 2; if (ok(half)) to = half; else from = half; } return to; };
    if (fits(0, 1)) return [0, 1];
    if (fits(most, 1)) return [search(0, most, (c) => fits(c, 1)), 1];
    if (fits(most, least)) return [most, search(1, least, (of) => fits(most, of))];
    return [most, Array.from({ length: 6 }, (_, i) => 1 - i / 5 * (1 - grown)).map((of) => [lack(most, of), of]).reduce((best, one) => (one[0] < best[0] - 0.5 ? one : best))[1]];
  }

  /**
   * The small keys in a room `w` wide: Hint, Show me when there is one, and Which squares are left?, in one row, or that last one under the others
   * (`stack`). Their widths are the window's, and where words would touch the sides of a key it takes some from the others. Where they have no room
   * for their words in one row, `two` says so: then Show me is written as "Show / me" and the last as "Which squares / are left?", since their widths are reckoned for those rows.
   */
  function wakeTools(T, { x, y, w, stack }, showMe) {
    const { size, h } = T.tools, own = showMe ? T.tools.three : T.tools.two, gap = own[own.length - 1], least = (ems, air) => (showMe ? ems : [ems[0], ems[2]]).map((e) => Math.max(KEY_LEAST, e * size + air));
    if (stack) {
      const gx = T.tools.two[2], one = least(TOOL_EMS.one, 10), two = one[one.length - 1] > w || (showMe && one[0] + one[1] > w - gx), first = inRow(showMe ? shared([1, 1], two ? least(TOOL_EMS.two, 8).slice(0, 2) : one.slice(0, 2), w - gx) : [w], x, y, h, gx);
      return { size, two, hint: first[0], show: first[1] || null, left: boxed(x, y + h + T.tools.three[3], w, h) };
    }
    const widths = own.slice(0, -1), room = w - gap * (widths.length - 1), two = least(TOOL_EMS.one, 12).reduce((a, b) => a + b) > room, all = inRow(shared(widths, least(two ? TOOL_EMS.two : TOOL_EMS.one, two ? 8 : 12), room), x, y, h, gap);
    return { size, two, hint: all[0], show: showMe ? all[1] : null, left: all[all.length - 1] };
  }
  /** The number keys from a top left corner on. */
  function wakeKeys(T, x, y, w, cols) {
    const { h, gx, gy, size, go } = T.keys, b = boxed(x, y, w, 12 / cols * (h + gy) - gy), kw = (b.w - (cols - 1) * gx) / cols;
    return { ...b, cols, gx, gy, kw, kh: h, size, go: Math.min(go, (kw - 6) / GO_EMS) };
  }
  /** Quit, the bar and the count. With ten or more to find the count is wider from the start of the puzzle, and the bar shorter by as much. */
  function wakeTop(T, { W, safe, total }, from) {
    const { round, edge, y, mid, bar, tag } = T.top, quit = boxed(safe.l + edge, safe.t + y, round, round), w = tag[0] + (total > 9 ? tag[2] * 1.26 : 0), count = { ...boxed(W - safe.r - tag[3] - w, safe.t + mid - tag[1] / 2, w, tag[1]), size: tag[2] };
    const l = from || quit.x + round + bar[0], r = count.x - bar[1];
    return { quit, bar: boxed(l, safe.t + mid - bar[2] / 2, r - l, bar[2]), tag: count };
  }

  /**
   * Which part of the size its width allows a house has at the least, so that a page need not be moved. `head` is how large its round windows are at that size. The numbers
   * are the puzzle, so they get no smaller than on the smallest iPhone as it is drawn: there two digits are 24 px in a round window, and on an iPad they are 27.5 here. A house
   * whose round windows are that small already may be a little narrower, and they stay as they are.
   */
  const houseLeast = (wider, head, pad) => { const kept = (pad ? 29.5 : 22.6) / head, least = 0.9 * Math.min(1, 1 / wider); return kept < 1 ? Math.max(least, kept) : least; };
  /** How tall the page is for all that is on it. What is a few px more than the window has comes out of the air over the sign and what it has under it (underTop), and nobody has to move the page for it. */
  function pageOf(need, { H, safe }) { const all = Math.round(need + safe.t + safe.b); return all <= H + 6 ? H : all; }
  /** A sign on the roof, whose place is from the ground up, but never nearer than 5 px to what is over it in the top row: Quit has an ink edge of 4 px under it. */
  function underTop(b, top) { return { ...b, y: Math.max(b.y, ...[top.quit, top.bar, top.tag].filter((q) => q.x < b.x + b.w && q.x + q.w > b.x).map((q) => q.y + q.h + 5)) }; }
  /**
   * An upright window: from the top down the top row, the sign on the roof, the house, the path, the small keys and the number keys. What is spare is sky.
   * The sign is beside the nightcap, or `over` it, as wide as the screen, as at the largest text on an iPhone. That is so where a row beside the cap would be
   * shorter than 9.5 of its letters' sizes: it depends on the window and the text size and on no puzzle, so the sign is in one place from puzzle to puzzle.
   * Gives the window's numbers and where the sign, the ground and the page's foot are.
   */
  function wakeUpright(given, words, how) {
    const { levels, pad, s } = how, { W, H, safe, rows, cols } = given, room = W - safe.l - safe.r, least = H - safe.t - safe.b, edge = pad ? 24 : 14;
    const most = levels.length - 1, table = (c, of) => wakeTable(c, (w) => Math.min(pad ? 1.25 : 1.45, room / w) * of, how), size = houseLeast(room / levels[0].w, table(most, 1).head, pad), smallest = table(most, size), over = !pad && (room / 2 + smallest.w / 2 - 6 - pastCap(smallest, 3, 3)) / smallest.type[0] < 9.5;
    /** Where the number keys are. Six are in a row, and three where each would be too narrow for a finger beside the next. */
    const board = (T) => {
      const six = (room - 2 * edge - 5 * T.keys.gx) / 6, across = six < 46 ? 3 : 6, w = Math.min(room - 2 * edge, Math.max(T.keys.w, across * T.keys.h * (across < 6 ? 2 : 1.385) + (across - 1) * T.keys.gx));
      return { cols: across, w, lines: 12 / across, h: T.tools.y + T.tools.h + T.keys.y + 12 / across * (T.keys.h + T.keys.gy) - T.keys.gy + T.keys.end };
    };
    /** The sign's width and height. It has the table's as long as its words fit there. Then it is wider, as far as the cap and the side of the window, and then taller. */
    const sign = (T, at) => {
      const x0 = safe.l + (room - T.w) / 2, high = T.is.high;
      if (over) { const w = Math.floor(Math.min(room - 32 * Math.min(1, room / 390), 460 * T.k)); return { x: safe.l + (room - w) / 2, w, h: Math.max((T.sign[2] + 154 * s * T.k) * 358 * T.k / w, Math.ceil(words.need(w - 2 * WAKE_SIGN - 2 * T.sign[4], 0, T.type, high) + 2 * WAKE_SIGN + 11.6 * s * T.k)) }; }
      const [l, r] = [x0 + pastCap(T, at, cols), W - safe.r - (pad ? 14 : 6)], tall = (w) => Math.ceil(words.need(w - 2 * WAKE_SIGN - 2 * T.sign[4], T.sign[2] - 2 * WAKE_SIGN, T.type, high) + 2 * WAKE_SIGN - 1);
      let best = null;
      for (let w = Math.floor(Math.min(T.sign[1], r - l)); w <= r - l; w += pad ? 16 : 8) { const h = Math.max(T.sign[2], tall(w)); if (!best || h < best.h - 0.5) best = { w, h }; if (h === T.sign[2]) break; }
      return { ...best, x: Math.max(l, Math.min(r - best.w, x0 + T.sign[0] + (T.sign[1] - best.w) / 2)) };
    };
    /** How far the sign's foot is over the ground: the house with its ridge, the sign's feet, and on a house of one floor the room for the dachshund between them. */
    const foot = (T, at, of) => storeys(T, at, of).up + (over ? 66 * T.k : T.sign[3] + (at === 1 ? T.low.under : 0));
    /** How tall all of it is. On a house of two floors the cat lies on the sign, under the bar. */
    const need = (T, at, sn) => (over ? Math.max(T.top.over, T.top.y + T.top.round + 6) : T.top.over + (at === 2 ? underBar(T, pad) : 0)) + sn.h + foot(T, at, at === 3 ? 3 : cols) + board(T).h;
    const [c, of] = roomiest(most, size, Math.max(size, Math.min(1, levels[most].w / room)), (...at) => { const T = table(...at); return need(T, 3, sign(T, 3)) - least; });
    let T = table(c, of);
    if (!c && of === 1) { const { lines } = board(T); T = airier(T, Math.min(2, (least - need(T, 3, sign(T, 3))) / airiest(T, lines)), lines); }
    const sn = sign(T, rows), keys = board(T), page = pageOf(need(T, rows, sn), given), g = page - safe.b - Math.round(keys.h), top = wakeTop(T, given), box = underTop(boxed(sn.x, g - foot(T, rows, cols) - sn.h, sn.w, sn.h), top);
    const x = safe.l + (room - T.w) / 2, under = g + T.tools.y, across = (showMe) => { const own = showMe ? T.tools.three : T.tools.two, sum = own.slice(0, -1).reduce((a, b) => a + b) + own[own.length - 1] * (own.length - 2); return Math.min(room - 2 * edge, pad ? sum : keys.w); };
    const tools = (showMe) => { const w = across(showMe); return wakeTools(T, { x: safe.l + (room - w) / 2, y: under, w }, showMe); };
    return { T, x, g, page, over, top, tools, sign: box, stands: "roof", tip: over ? box.y + box.h + 4 : top.quit.y + top.quit.h + 8, keys: wakeKeys(T, safe.l + (room - keys.w) / 2, under + T.tools.h + T.keys.y, keys.w, keys.cols), hedge: null };
  }

  /**
   * A window held sideways: the keys are four rows of three on a hedge at the right, as tall as they are. On an iPad the sign is on the roof. On an iPhone it is
   * in the garden at the left with Leo under it, or `over` everything where a row in the garden would be shorter than 6.8 of its letters' sizes, since the longest equation
   * has no room in it then. As upright, that is the window's and no puzzle's.
   */
  function wakeSide(given, words, how, fromSign = false, overHouse = false) {
    const { levels, pad } = how, { W, H, safe, rows, cols } = given, room = W - safe.l - safe.r, least = H - safe.t - safe.b, most = levels.length - 1, drawn = levels[0], under = pad ? 12 : Math.max(1, 8 - safe.b);   // the ground is `under` over the foot of the window, so that the path before it ends there
    // An iPhone's sign and keys give way first, to 176 and 160, and only then the house, which takes 323 of 750 with the air beside it.
    const wide = pad ? Math.min(1.25, room / (drawn.w + drawn.hedge[0] + drawn.keys.w + drawn.hedge[3])) : room > drawn.w ? Math.min(1.6, room / drawn.w) : Math.min(1, (room - 336) / (drawn.w - drawn.sign[1] - drawn.keys.w)), table = (c, of) => wakeTable(c, () => wide * of, how);
    /**
     * How wide the sign and the keys are, and how much is free beside the house then: their own widths, and something of what there is. Where the window is narrower the sign gives way first.
     * What four columns of three digits need comes from the keys, which are wider than a finger needs, so that the sign need not have more rows. But then the small
     * keys are over each other, and where the page would have to be moved for them it comes `fromSign` after all.
     */
    const across = (T, more = wider(T, given, pad)) => {
      if (pad) return { sign: T.sign[1], keys: T.keys.w, more: 0 };
      const spare = room - T.w, lack = Math.max(0, -spare), gives = Math.min(lack, Math.max(0, T.sign[1] - 176)), gets = (part, most) => Math.max(0, Math.min(spare * part, most * T.k));
      const wideSign = T.sign[1] - gives + gets(0.5, 70), wideKeys = T.keys.w - lack + gives + gets(0.2, 40), keys = Math.max(3 * KEY_LEAST + 2 * T.keys.gx, wideKeys - (fromSign ? 0 : more)), sign = wideSign + wideKeys - more - keys;
      return { sign, keys, more, free: room - T.hedge[0] - T.hedge[3] - keys - sign - more - 307 * T.k };
    };
    const size = houseLeast(wide, table(most, 1).head, pad), smallest = table(most, size), bare = across(smallest, 0), over = overHouse || !pad && (bare.sign + Math.max(0, bare.free) - 2 * WAKE_SIGN - 2 * smallest.sign[4]) / smallest.type[0] < 6.8;
    /**
     * The hedge with the keys, which end at `foot`. It begins at `own`, and no higher than `from`. Where that is too low the air between the keys goes first, with
     * what the small ones are higher than a finger and two rows of words need, and then the number keys are lower. Where it is more than they need they are a little taller, and the hedge begins lower.
     */
    const column = (T, from, own, foot) => {
      const w = across(T).keys, three = T.tools.three, stack = pad || w < TOOL_EMS.two.reduce((a, b) => a + Math.max(KEY_LEAST, b * T.tools.size + 8), 0) + 2 * three[3], kw = (w - 2 * T.keys.gx) / 3;
      const full = [T.tools.y, three[3], T.keys.y, T.keys.gy, T.keys.end, T.tools.h], close = [12, TOOL_GAP, 8, 6, Math.min(under, 6), Math.max(KEY_LEAST, 2 * 1.08 * T.tools.size + 6)].map((v, i) => Math.min(v, full[i])), sum = (a) => a[0] + (stack ? a[1] + a[5] : 0) + a[2] + 3 * a[3] + a[4] + a[5], lack = sum(full) + 4 * T.keys.h - foot + from, part = Math.max(0, Math.min(1, lack / (sum(full) - sum(close))));
      const air = full.map((v, i) => v + (close[i] - v) * part), each = (foot - sum(air)) / 4, h = lack > 0 ? Math.max(KEY_LEAST, Math.min(T.keys.h, each - from / 4)) : Math.max(T.keys.h, Math.min(T.keys.h * 1.25, kw * 1.05, each - own / 4)), top = foot - sum(air) - 4 * h;
      return { top, h: sum(air) + 4 * h, stack, w, tools: top + air[0], keys: top + air[0] + air[5] + (stack ? air[1] + air[5] : 0) + air[2], T: { ...T, tools: { ...T.tools, h: air[5], three: [...three.slice(0, 3), stack ? air[1] : three[3]] }, keys: { ...T.keys, h, gy: air[3] } } };
    };
    /** The sign's width and height. Where its words need more it is wider, on an iPad as far as the cap and on an iPhone by what is free beside the house, and then it is taller. */
    const sign = (T) => {
      const at = across(T), own = Math.floor(over ? Math.min(room - 12, 900 * T.k) : at.sign), least = over ? 0 : T.sign[2], tall = (w) => Math.max(least, Math.ceil(words.need(w - 2 * WAKE_SIGN - 2 * T.sign[4], least - 2 * WAKE_SIGN, T.type, T.is.high) + 2 * WAKE_SIGN + (over ? 6 : -1)));
      const widest = Math.floor(over ? own : pad ? T.w - pastCap(T, rows, cols) : own + at.free); let best = { w: own, h: tall(own) };
      for (let w = own + 16; best.h > least && w <= widest; w += 16) { const h = tall(w); if (h < best.h - 0.5) best = { w, h }; }
      // Where the longest equation has no room in any of these (wakeWords then counts a great many rows) it can need all that is free, which is less than a step more.
      return best.h > H && widest > own ? { w: widest, h: tall(widest) } : best;
    };
    /** How far the sign's foot is over the ground where it is on the roof: the ridge, the sign's feet, and on a house of one floor the room for the dachshund between them. */
    const foot = (T, at, of) => storeys(T, at, of).up + T.sign[3] + (pad && at === 1 ? T.low.under : 0);
    const from = (T, sn) => (over ? T.top.over + sn.h + 8 : T.top.mid + T.top.tag[1] / 2 + 4);
    /** How tall all of it is. The house with what is over it, the sign with Leo under it, and the keys: each of them can be the tallest. On a house of two floors the cat lies on an iPad's sign, under the bar. */
    const need = (T, at, sn) => {
      const of = at === 3 ? 3 : cols, roof = pad || over;
      return Math.max((roof ? T.top.over + (pad && at === 2 ? underBar(T, pad) : 0) + sn.h + foot(T, at, of) : T.sky + storeys(T, at, of).up) + under, from(T, sn) + column(T, 1e4, 1e4, 0).h, roof ? 0 : T.top.over + sn.h + LEO_ROOM * T.k + under);
    };
    const [c, of] = roomiest(most, size, pad || over ? Math.max(size, Math.min(1, 1 / wide)) : size, (...at) => { const T = table(...at); return need(T, 3, sign(T)) - least; });
    let T = table(c, of);
    if (!c && of === 1) T = airier(T, Math.max(0, Math.min(1, (least - need(T, 3, sign(T))) / airiest(T, 0))), 0);
    const sn = sign(T), page = pageOf(need(T, rows, sn), given), bottom = page - safe.b, g = Math.round(bottom - under), { k } = T, keys = column(T, safe.t + from(T, sn), safe.t + (over ? from(T, sn) : T.hedge[1]), bottom), keysX = W - safe.r - T.hedge[3] - keys.w, hedgeX = keysX - T.hedge[0];
    // In a few windows of an iPad it has no room even then, since this puzzle's digits take some of it. So the sign is over the house.
    if (!pad && !over && !fromSign && sn.h > H) return wakeSide(given, words, how, false, true);
    if (page > H && !fromSign && across(T).more) { const other = wakeSide(given, words, how, true); if (other.page < page) return other; }
    // What is spare beside the house is at both its sides.
    const { sign: own, more, free } = across(T), beside = over ? own : sn.w, x = safe.l + (pad ? (hedgeX - safe.l - T.w) / 2 : beside + more - T.sign[1] + (free + own - beside) / 2), top = wakeTop(T, given, pad || over ? 0 : x + T.tower[0] + T.tower[1] / 2 + drawn.top.bar[0] * k);
    const at = over ? [safe.l + (room - sn.w) / 2, safe.t + T.top.over] : pad ? [Math.max(x + pastCap(T, rows, cols), Math.min(hedgeX - 8 - sn.w, x + T.sign[0] - (sn.w - T.sign[1]) / 2)), g - foot(T, rows, cols) - sn.h] : [safe.l + T.sign[0], Math.max(safe.t + T.top.over, g - 172 * k - sn.h)], box = pad ? underTop(boxed(...at, sn.w, sn.h), top) : boxed(...at, sn.w, sn.h);
    return {
      T, x, g, page, over, top, sign: box, stands: pad || over ? "roof" : "garden", tip: pad ? top.quit.y + top.quit.h + 8 : over ? box.y + box.h + 4 : safe.t + 4,
      tools: (showMe) => wakeTools(keys.T, { x: keysX, y: keys.tools, w: keys.w, stack: keys.stack }, showMe), keys: wakeKeys(keys.T, keysX, keys.keys, keys.w, 3), hedge: [hedgeX, keys.top, T.hedge[2]]
    };
  }

  /**
   * The garden sign: what a child asks for, and the number that is shown to get started. It stands before the ground floor, as wide as the house with its garden (and at larger text as the window), with
   * its top under the sills of the lowest windows, so it never covers a window with a number. Its words are as large as they fit. At one size they are set in the
   * first of three ways that fits: each sentence begins a line and a box's name is not broken, then the sentences run on, then a box's name may break too.
   * Where nothing fits it goes down as far as it needs, and upright the keys and the page go with it, until the child's next move takes it away.
   */
  function wakeAsked(S, { T, x: x0, hedge }, asked, words, s) {
    if (!asked) return S;
    const [from, low, post, inset, usual, side] = T.garden, own = S.side ? usual : usual + s * Math.max(0, Math.min(S.W - S.safe.l - S.safe.r - (S.pad ? 48 : 8), usual * 1.4) - usual), to = Math.min(low, S.page - S.g - 2), left = asked.kind === "left", x = S.side && !S.pad ? S.safe.l + inset : Math.max(S.safe.l + 4, x0 + inset - (own - usual) / 2), w = Math.floor((hedge ? hedge[0] - (S.pad ? 14 : 4.5) * T.k : Math.min(S.W - S.safe.r - 4, x + own)) - x), inner = w - 2 * WAKE_SIGN - 2 * side, y = S.g + from, room = to - from - 2 * WAKE_SIGN;
    const pieces = (t) => t.match(/Still secret:|Empty:|Hint:|.* is shown to get you started\./g) || false, at = (parts, size) => parts.map((t) => words.line(t, size, pieces(t), asked.kind === "helped" && pieces(t) ? "blue" : "")), sizes = T.type.slice(3);
    const ways = [splitSpaces(tied(asked.text, left), (before, after) => /[.?]$/.test(before) && /^[A-Z]/.test(after)), [tied(asked.text, left)], [tied(asked.text)]], tall = (lines, high = 1.2) => words.tall(lines, inner, high), tries = sizes.flatMap((size, i) => ways.slice(0, i < 2 ? 2 : 3).map((way) => at(way, size))), close = tries.find((lines) => tall(lines) <= room + 0.6) ? 1.2 : 1.1, fits = tries.find((lines) => tall(lines, close) <= room + 0.6), high = fits ? close : 1.2;
    // Where nothing fits, the list of squares has its least size, since it is the longest there is, and the others have their own.
    const lines = fits || at(ways.slice(0, 2).find((way) => tall(at(way, sizes[left ? 2 : 0])) < 1e4) || ways[2], sizes[left ? 2 : 0]), more = fits ? 0 : Math.ceil(tall(lines) - room + 8), box = boxed(x, y, w, to - from + more), lower = (b) => b && { ...b, y: b.y + more };
    const out = { ...S, page: S.page + more, garden: { ...box, side, over: more ? 4 : 0, size: lines[0].size, high, left, posts: S.g + post + more, lines } };
    return S.side ? out : { ...out, tools: { ...S.tools, hint: lower(S.tools.hint), show: lower(S.tools.show), left: lower(S.tools.left) }, keys: lower(S.keys) };
  }

  /**
   * What the three tables below are laid with: the sizes and the words of one end, how tall a cloth is for them, and the keys in their rows. The heading is written by the page in the
   * numbers' typeface, so only its size is here. The app's end has no list in a Warm-up, one to six lines elsewhere, and more under a line of stitches the day Leo has grown.
   */
  function wakeLaid(S, { T, x: x0, g, hedge }, { W, H, safe, text, now: { end } }, words, size) {
    const t = T.table, { pad, side } = S, phoneSide = side && !pad, n = end.keys.length, lines = end.list.map((v) => words.line(tied(v), size)), ems = end.keys.map((v) => words.em(tied(v), true)), count = (list, inner) => list.reduce((sum, l) => sum + words.rows(l, inner), 0);
    /** What he has grown into, in as few lines as whole sentences fit in. Its heading is bold. */
    const grown = (inner) => { const one = (v) => words.line(tied(v), size, [end.grew[0]]); return filled([end.grew[0] + " " + end.grew[1], ...end.grew.slice(2)], (v) => words.rows(one(v), inner - 4) === 1).map(one); };
    /** The heading's size and rows in a width. It shrinks a little for one row, but not under the words it is over: then it has two. */
    const heading = (inner, listed) => {
      const own = size * (listed ? T.is.title : 1.4), ems1 = listed ? HEADING.one : HEADING.short, one = Math.min(own, inner / ems1);
      return !listed || one >= Math.min(own, size) ? [one, 1] : [Math.min(own, inner / HEADING.two), 2];
    };
    /**
     * How tall the cloth is for its words in a width, with what he has grown into or not (`dog`). `close` is how close they are: 0 as drawn, 1 with closer lines
     * and less air round the words and the stitches, and 2 with no more between the lines than they need.
     */
    const cloth = (inner, dog, close = 0) => {
      const rows = count(lines, inner), more = dog ? grown(inner) : [], all = rows + count(more, inner), crowded = all > T.is.rows + 0.01, high = close === 2 ? 1.1 : close ? (pad ? 1.14 : 1.16) : crowded ? Math.min(T.is.list, 1.2) : T.is.list, gap = size * (close ? (pad ? 0.5 : 0.65) : 0.95), [title, titleRows] = heading(inner, rows);
      const h = (rows ? titleRows * title + rows * size : Math.max(size * 1.45, phoneSide ? 41.6 * T.k : 0)) * high + (more.length ? gap + (all - rows) * size * high : 0) + (close ? (pad ? 12 : 6) : t.air);
      return { h: rows && !crowded ? Math.max(h, t.box[3]) : h, high, gap, title, grown: more, many: rows > T.is.rows + 0.01 };
    };
    /** The keys in one row. Each has its part of the width, and no less than its words. */
    const row = (x, y, w, h, gap, own, px) => inRow(n === 3 ? shared(own, ems.map((e) => e * px + KEY_AIR), w - 2 * gap) : [(w - gap) / 2, (w - gap) / 2], x, y, h, gap);
    /** Again alone, and the others under it: beside each other where there are two, as wide as `own` says. */
    const two = (x, y, w, h, gap, down, own, px, wides = ems, air = KEY_AIR) => [boxed(x, y, w, h), ...(n === 3 ? inRow(shared(own, wides.slice(1).map((e) => e * px + air), w - gap), x, y + h + down, h, gap) : [boxed(x, y + h + down, w, h)])];
    /** How large the words can be on the keys that `two` gives: on the last two beside each other, or on one alone. */
    const pair = (w, px, gap) => Math.min(px, n === 3 ? (w - gap - 2 * KEY_AIR - 1) / (ems[1] + ems[2]) : (w - KEY_AIR) / Math.max(...ems));
    /** The keys one under the other on the hedge, from `top` down to `to` at the most, and lower only where each would be under what a finger needs. */
    const stacked = (top, to) => { const [, tall, apart] = T.again, gap = Math.min(apart, Math.max(10, (to - top - n * tall) / Math.max(1, n - 1))), h = Math.max(KEY_LEAST, Math.min(tall, (to - top - (n - 1) * gap) / n)); return ems.map((_, i) => boxed(S.keys.x, top + i * (h + gap), S.keys.w, h)); };
    /** The words on a cloth: from `l` on, `w` wide. */
    const said = (c, l, w, more) => ({ title: c.title, high: c.high, gap: c.gap, list: lines, grown: c.grown, cols: 1, l, r: l + w, card: null, ...more });
    const done = (page, again, table) => ({ ...S, page: Math.max(H, Math.ceil(page - 0.5)), again, table: { was: t.box[2], drop: t.drop, scallops: side ? (pad ? 14 : 12) : pad ? 20 : 14, face: side && !pad ? 1 : -1, front: null, risen: false, long: false, stays: false, beside: null, ...table } });
    // `foot` is where the lowest of some boxes ends, and `low` the size of words that are no taller than the lowest key.
    return { S, T, t, k: T.k, x0, g, hedge, W, H, safe, s: Math.min(1, text - 1), end, words, size, n, lines, ems, count, grown, cloth, row, two, pair, stacked, said, done, foot: (boxes) => Math.max(...boxes.map((b) => b.y + b.h)), low: (px, boxes) => Math.min(px, (Math.min(...boxes.map((b) => b.h)) - 7) / 1.08) };
  }

  /**
   * Upright the cloth's foot stays where it is and it grows upward, with Leo as large as there is room for his head over it. Where that is not enough its lines
   * go closer, then the keys are lower too, and then the page grows. Where that would be by much (a quarter of the window, and at the largest text a tenth), or the page is longer than
   * the window already, the cloth hangs from its place and grows downward, so that Leo and the table stay as they are. A cloth that is lower than its place is at the window's foot, and at larger text it is the nearer to its place, as drawn.
   */
  function tableUpright({ S, T, t, k, x0, g, W, H, safe, s, end, n, lines, ems, cloth, row, two, said, done, low }) {
    const { pad } = S, [over, h, gx, gy, under] = t.keys, px = t.size, sum = t.wide.reduce((a, b) => a + b) + 2 * gx, room = W - safe.l - safe.r, wide = Math.min(t.box[2] + s * Math.max(0, Math.min(room - (pad ? 48 : 32), t.box[2] * 1.5) - t.box[2]), room - 24), stack = wide < AGAIN_EMS * px + 3 * px + 2 * gx, x = safe.l + (room - wide) / 2, y0 = g + t.box[1] - t.box[3];
    const dog = !!end.grew, front = pad && dog && end.list.length > 3 ? t.front : null, inner = wide - (pad ? 36 : 14), least = (c) => S.floors + (pad && c.many && dog ? 58 * k : t.least);
    /** A cloth that is so close, with what is under it: the room over the keys, their height, the gap between two rows of them, and the room under them. It stands on them, and they on the window's foot. */
    const put = (close, keys, before) => { const c = cloth(inner - (before ? before[3] : 0), dog, close), below = keys[0] + (stack ? 2 * keys[1] + keys[2] : keys[1]) + keys[3] + safe.b; return { c, keys, before, below, y: H - below - c.h }; };
    const open = [over, h, gy, under], ways = [[0, open], [1, open], [2, [Math.min(over, pad ? 12 : 8), KEY_LEAST, Math.min(gy, 8), Math.min(under, 6)]]], tall = (q, y) => y + q.c.h + q.below;
    let at = null;
    if (S.page === H) {
      for (const [close, keys] of ways) { at = put(close, keys, front); if (at.y >= least(at.c)) break; }
      if (at.y < least(at.c)) { at = put(1, [over, h, gy, Math.min(under, 6)], front); at.y = least(at.c); if (tall(at, at.y) > (1.25 - 0.15 * s) * H) at = null; }
    }
    if (!at) { at = put(0, open, null); at.y = Math.max(y0, at.y); }
    if (at.y > y0) at.y += (y0 - at.y) * s;
    const { c, keys, before, y } = at, keysY = y + c.h + keys[0], across = stack ? wide : Math.min(sum, wide), kx = safe.l + (room - across) / 2, boxes = stack ? two(kx, keysY, across, keys[1], gx, keys[2], t.wide.slice(1), px) : row(kx, keysY, across, keys[1], gx, t.wide, px), again = { size: low(px, boxes), boxes }, risen = y < y0 - 1;
    const table = { k: t.k, cakes: x0 + t.cakes, cap: [x0 + t.cap[0], t.cap[1]], count: !lines.length && y > y0 + 1 ? 5 : 4, leo: [x0 + t.leo[0], y + t.leo[1], t.leo[2]], risen, box: [x, y, wide, c.h], words: said(c, x + (pad ? 18 : 7), inner - (risen && before ? before[3] : 0)) };
    if (!risen) return done(tall(at, y), again, table);
    // He is as large as there is room for his head between the ledge and the cloth, with his chest over its edge (all of his new scarf, the day he has grown). Where
    // that would make him small his head goes up to the sills, and then he looks over the edge with no more than his face.
    const [cakes, large, lx, most, cx, ck] = t.tall, ledge = S.floors + S.band + (pad ? 15 : 10) * k, sills = S.floors + (pad ? 14 : 6) * k, chest = dog ? 0.12 : 0.22, [w, deep] = [[ledge, chest], [sills, chest], [sills, 0.26]].reduce((best, [to, d]) => (best[0] > most * 0.8 ? best : [Math.min(most, (y - to) / (0.58 - d)), d]), [0, chest]), pile = Math.min(large, (y - sills) / 33 * 0.8), fx = before && x + wide - t.box[0] - t.box[2] + before[0];   // before the cloth he is at its right end, however wide it is
    return done(tall(at, y), again, { ...table, k: pile, cakes: x0 + cakes, cap: [x0 + cx, ck], count: pile < 0.9 * k ? 2 : 3, ...(before ? { leo: [fx, y + c.h + before[1], before[2]], front: [fx, y + c.h + before[1], before[2], before[3]] } : { leo: [x0 + lx, y + deep * w, w] }) });
  }

  /**
   * On an iPad held sideways breakfast is beside the house. So the cloth goes up as far as it needs, and what is over it gives way: the keys get lower, then the second and the third
   * share a row, then Leo is smaller, down to 0.6 of his size, then the lines go closer, and then the page grows. A long list and what he has grown into do not
   * fit there together, so that is on a sign before the ground floor then. Where the words are too large for a cloth so narrow, one before the house and the hedge makes the shorter page.
   */
  function tableBeside(kit) {
    const { S, T, t, k, g, hedge, W, safe, end, words, n, lines, ems, count, grown, cloth, two, pair, stacked, said, done, foot, low } = kit, [under, tall, apart, big] = T.again, top = hedge[1] + under, { x: keysX, w: keysW } = S.keys, px = Math.min(big, (keysW - KEY_AIR) / Math.max(...ems)), less = pair(keysW, T.tools.size, 14 * k), pancakes = lines.length ? 4 : 5;
    const right = hedge[0] + t.box[0] + t.box[2], x = Math.max(right - t.box[2], S.main[0] + S.main[1] + 6 * k), w = right - x, feet = g + t.box[1], many = count(lines, w - 36) > T.is.rows + 0.01, over = (part) => 0.51 * t.leo[2] * part + 14 * k, eaves = S.sign.x + S.sign.w > x ? S.sign.y + S.sign.h + 27 * t.cap[1] : 0;
    /** The keys over a cloth that begins at `y`, with Leo at `part` of his size between them, or null where they have no room. */
    const above = (y, part) => {
      const room = y - over(part) - top, each = Math.min(tall, (room - (n - 1) * apart) / n), half = Math.min(tall, (room - 18 * k) / 2);
      const one = each >= (n === 3 ? 54 * k : KEY_LEAST) - 0.01, boxes = one ? ems.map((_, i) => boxed(keysX, top + i * (each + apart), keysW, each)) : n === 3 && half >= KEY_LEAST - 0.01 ? two(keysX, top, keysW, half, 14 * k, 18 * k, [0.535, 0.465], less) : null;
      return boxes && { size: low(one ? px : less, boxes), boxes };
    };
    const way = [[0, 1], [0, 0.9], [0, 0.8], [0, 0.7], [0, 0.6], [1, 0.6]].find(([close, part]) => { const y = feet - cloth(w - 36, !!end.grew && !many, close).h; return y >= eaves && above(y, part); }) || [1, 0.6], [close, part] = way, c = cloth(w - 36, !!end.grew && !many, close);
    // Where nothing has room the cloth begins as high as the lowest keys let it, and the page is as much longer. It is never behind the sign on the roof, nor is the nightcap on its corner.
    const y = Math.max(eaves, feet - c.h, top + (n === 3 ? 2 * KEY_LEAST + 18 * k : n * KEY_LEAST + (n - 1) * apart) + over(0.6)); let beside = null, page = S.page + y + c.h - feet;
    if (end.grew && many) {
      const bx = safe.l + T.garden[3], bw = Math.floor(x - 6 * k - bx), air = 16 * k, all = grown(bw - 2 * WAKE_SIGN - 2 * air), h = Math.max(T.garden[1] - T.garden[0], words.tall(all, bw - 2 * WAKE_SIGN - 2 * air, 1.2) + 2 * WAKE_SIGN + 1);
      beside = { ...boxed(bx, g + T.garden[0], bw, h), side: air, flow: true, high: 1.2, lines: all }; page = Math.max(page, foot([beside]) + Math.max(2, safe.b - 10));
    }
    const near = done(page, above(y, part), { k: t.k, cakes: x + t.cakes, cap: [x + t.cap[0], t.cap[1]], count: pancakes, leo: [x + t.leo[0], y + t.leo[1] * part, t.leo[2] * part], stays: true, beside, box: [x, y, w, c.h], words: said(c, x + 18, w - 36) });
    if (near.page === S.page) return near;
    const wx = safe.l + 24 * k, ww = W - safe.r - 24 * k - wx, all = cloth(ww - 36, !!end.grew), boxes = stacked(top, g - 0.55 * t.leo[2]), wy = Math.max(g + 6 * k, foot(boxes) + over(1)), wide = done(wy + all.h + t.drop + safe.b, { size: low(px, boxes), boxes }, { k: t.k, cakes: wx + ww * 0.4, cap: [wx + t.cap[0] * 2, t.cap[1]], count: pancakes, leo: [hedge[0] + (W - safe.r - hedge[0]) * 0.45, wy + t.leo[1], t.leo[2]], box: [wx, wy, ww, all.h], words: said(all, wx + 18, ww - 36) });
    return near.page <= wide.page ? near : wide;
  }

  /**
   * What he has grown into on a card on the hedge, with the keys under it down to `limit`, or null where that has no room. Each sentence has its own line there, under a
   * larger heading, or where that is too tall they run on. Two keys share a row, and where their words would be too small for that each has them in two rows.
   */
  function cardOnHedge({ S, T, k, hedge, end, words, size, n, ems, row, two, pair, foot }, limit) {
    const { x, w } = S.keys, side = 8, inner = w - 2 * WAKE_SIGN - 2 * side, y = hedge[1] + 9 * k, h = Math.max(KEY_LEAST, 46 * k), one = pair(w, T.tools.size, 7), broken = n === 3 && one < 14.95, wides = broken ? end.keys.map((v) => Math.max(...v.split(" ").map((word) => words.em(word, true)))) : ems, air = broken ? 12 : KEY_AIR, px = broken ? Math.min(T.tools.size, (w - 7 - 2 * air) / (wides[1] + wides[2])) : one;
    for (const flow of [false, true]) {
      const lines = flow ? [words.line(tied(end.grew.join(" ")), size, [end.grew[0]])] : [words.line(end.grew[0], size * 1.2, true), ...end.grew.slice(1).map((v) => words.line(tied(v), size))], tall = (flow ? words.tall(lines, inner, 1.2) : words.tall(lines, inner, 1.2) + size * 0.24) + 2 * WAKE_SIGN + (flow ? 4 : 10), under = y + tall + 10;
      const boxes = n === 2 && 2 * (Math.max(...ems) * px + 10) + 7 <= w ? row(x, under, w, h, 7, [], px) : two(x, under, w, h, 7, 12, [113, 98], px, wides, air);
      if (foot(boxes) <= limit + 4) return { again: { size: px, two: broken, boxes }, beside: { ...boxed(x, y, w, tall), side, flow, high: 1.2, lines } };
    }
    return null;
  }
  /** Two columns from `l` to `r`, where the second begins, and how many rows the longer one has. They are as wide as each other, but where a line of one has no room for that it takes what the other has to spare. */
  function inColumns({ words, lines, size, count }, l, r) {
    const half = Math.ceil(lines.length / 2), both = r - l - 18, [one, other] = [lines.slice(0, half), lines.slice(half)], [a, b] = [one, other].map((list) => Math.max(0, ...list.map((v) => words.em(v.text, false) * size)) + 1), w = a > both / 2 ? Math.min(a, Math.max(both / 2, both - b)) : b > both / 2 ? Math.max(both - b, a) : both / 2;
    return { mid: [l + w, l + w + 18], rows: Math.max(count(one, w), count(other, both - w)) };
  }
  /**
   * An iPhone held sideways has no height for more than two lines at the left, under its sign. A long list is on a long table before the whole house and the hedge, in two columns, with the
   * heading on a card that stands on it. Where that is too low the table goes down, and the page with it. What Leo has grown into is on a card on the hedge with the keys under it,
   * and where that has no room, on the table too.
   */
  function tableLong(kit) {
    const { S, T, t, k, g, hedge, W, safe, end, size, lines, ems, count, cloth, stacked, said, done, foot, low } = kit, { x: keysX, w: keysW } = S.keys, hem = t.drop / 2 + 1, x = Math.max(8, safe.l + t.box[0]), signFoot = S.sign.y + S.sign.h, px = Math.min(T.again[3], (keysW - KEY_AIR) / Math.max(...ems));
    /** Leo behind a cloth that begins at `y`, with his head under the sign. */
    const seat = (y) => [x + t.leo[0], y + t.leo[1], Math.min(t.leo[2], (y + t.leo[1] - LEO_AIR - signFoot) / 0.58)], keys = (card, to) => { if (card) return card.again; const boxes = stacked(hedge[1] + T.again[0], to); return { size: low(px, boxes), boxes }; };
    // The cloth goes on under the clock's side of the screen, and its words by 3 px at the most. At its other end they have all of it, or a line of a list would need a second row.
    const from = Math.max(x + 7, safe.l - 3), inner = x + t.box[2] - 7 - from, c = cloth(inner, false), y = Math.min(g + t.box[1], S.page - hem) - c.h, foots = S.page - safe.b - 4, short = !c.many && y >= S.floors + 4 * k, beside = short && end.grew ? cardOnHedge(kit, foots) : null;
    if (short && (beside || !end.grew)) {
      // The pancakes are before the garden and not before the tower, whose lowest window is right behind them. Where the house is near they are smaller, and so is Leo. They are no higher than the sign over them.
      const [mid, feet, w] = seat(y), stop = S.cap[0] - S.head - S.leaf[1] - 3, near = x + t.cakes + 34 * k > stop, pile = near ? t.k * 0.85 : t.k, cakes = near ? stop - 34 * pile : x + t.cakes, most = Math.floor(((y - signFoot - 3) / pile - 13) / 7.5);
      return done(S.page, keys(beside, foots), { k: pile, cap: [x + t.cap[0], t.cap[1]], cakes, count: Math.min(most, lines.length ? 4 : 5), leo: [mid, feet, near ? Math.min(w, (cakes - 34 * pile - mid) / 0.38) : w], beside: beside && beside.beside, box: [x, y, t.box[2], c.h], words: said(c, from, inner) });
    }
    // The long table's words keep off the clock's side of the screen, though the cloth does not. Where its two columns need more room than it has, it is as much higher and lower as it can be.
    const right = W - Math.max(8, safe.r + t.box[0]), l = Math.max(x + 14, safe.l + 7), r = Math.min(right - 14, W - safe.r - 2), columns = inColumns(kit, l, r), close = columns.rows * size * 1.15 + 5, upper = S.floors + 4 * k, long = Math.max(70 * k, close), place = (room) => Math.max(upper, Math.min(g - 66 * k, S.page - 8 - room));
    // The heading's card is as large as drawn, so at larger text its words are as large as fit on it. Where they would be much smaller than the list's, or the sign is too low for it, the heading is on the cloth.
    const stand = 66 * k, cw = 78 * k, title = Math.min(size * T.is.title, (cw - 6) / HEADING.three, (stand - 6) / 3.45), heading = title >= size * 0.9 && close <= S.page - 8 - upper && place(long) - stand >= signFoot + 2, room = heading ? long : 70 * k, own = place(room);
    const card = end.grew ? cardOnHedge(kit, own - 8) : null, dog = !!end.grew && !card, carded = heading && !dog, flat = cloth(r - l, dog), cols = carded || (!dog && lines.length > 1 && columns.rows * 2 <= count(lines, r - l)) ? 2 : 1;
    // Where the page has to be moved anyway the table is a little lower, so that Leo is not very small, and never so high that a key is on it.
    const again = keys(card, own - 8), ly = Math.max(own, foot(again.boxes) + 8, carded ? 0 : Math.min(g, signFoot + LEO_AIR - t.leo[1] + 0.58 * 0.7 * t.leo[2])), h = carded ? room : Math.max(room, flat.h - (cols === 2 ? count(lines, r - l) - columns.rows : 0) * size * flat.high), at = seat(ly), pile = Math.min(4, Math.floor((ly - foot(again.boxes) - 18 * k) / (7.5 * k))), table = { k: t.k, cap: [x + t.cap[0], t.cap[1]], beside: card && card.beside, cakes: right - 122 * k, count: card || pile < 2 ? 0 : pile, long: true, box: [x, ly, right - x, h] };
    if (!carded) return done(ly + h + hem + safe.b, again, { ...table, leo: at, words: said(flat, l, r - l, { cols, mid: cols === 2 ? columns.mid : null }) });
    // He has all of his face beside the card: his nose is 0.46 of his width before his middle.
    const cx = Math.min(safe.l + 143 * k, S.tower[0] - cw - 6 * k), w = Math.min(at[2], (cx - 2 - Math.max(4, x - 4)) / 0.92);
    return done(Math.max(S.page, ly + h + hem), again, { ...table, leo: [Math.min(at[0], cx - 2 - 0.46 * w), at[1], w], words: said(flat, l, r - l, { cols, mid: columns.mid, title, high: Math.min(1.2, (h - 5) / columns.rows / size), card: boxed(cx, ly - stand + 2, cw, stand) }) });
  }

  /**
   * Breakfast, at the end, with what is written on the cloth in `size`. `words.l` and `words.r` are the edges the text has there, `words.mid` where the first of two columns ends and the
   * second begins, `words.card` the heading's own card, and where `again.two` is true the last two keys have their words in two rows.
   */
  function wakeBreakfast(S, plan, given, words, size) { return (!S.side ? tableUpright : S.pad ? tableBeside : tableLong)(wakeLaid(S, plan, given, words, size)); }

  /** How large a number is in its window: one size for a whole puzzle. Only three digits that a child types where none belong are smaller, so that they are whole in their window. A "?" is a little larger on an iPhone. */
  function wakeDigit(S, round, text) {
    if (text.length > 2) return Math.min(round ? S.numRound : S.num, (round ? 1.64 * S.head : S.win[0] - (S.pad ? 10 : 6)) / DIGITS_3);
    if (text === "?") return Math.min(S.num, 1.28 * S.head) * (S.pad ? 1 : 1.1);
    return !round ? S.num : text.length > 1 ? S.numTwo : S.numRound;
  }

  /**
   * Where everything of "Wake the house" is, for one window, one text size, one puzzle and one moment. look-art.js draws from it, and the page's own words and keys are put
   * where it says. `rows` and `cols` are the puzzle's, `most` its largest square, `head` its largest row or column number and `total` how many boxes there are to find. `top`,
   * `how`, `says` and `ends` are all that the roof's sign will have to say in it, so that the sign, the house and the digits have one size for a whole puzzle: from one moment to the
   * next only the garden sign, Show me and the end change anything. `now` is the moment. `wide` is how wide a word is, in parts of its size.
   */
  function wakeSizes(given) {
    const { W, H, safe, text, rows, cols, most, head, now } = given, room = W - safe.l - safe.r, tall = H - safe.t - safe.b, s = Math.max(0, Math.min(1, text - 1));
    // A window too narrow for the house and the keys beside each other is laid out upright, even where it is wider than it is tall.
    const side = W > H && room >= 640, pad = side ? Math.min(room / 1180, tall / 768) >= 0.78 : Math.min(W / 820, tall / 1128) >= 0.72, whole = pad && (side ? W >= 1000 && H >= 740 : W >= 740 && H >= 1000);
    // The words of the signs are never smaller than this. A third of an iPad is too narrow for an iPhone's 16 px, but where it is tall they are 18, since there the signs have room to be. On an iPad at the largest text they are one step of 2 px smaller than twice their size, as on the walk, since the first line would touch the sign's edges.
    const floor = whole ? 24 * text - 2 * s : (W < 360 ? 15 + 3 * Math.max(0, Math.min(1, tall / W - 2.2)) : 16) * text, kind = side ? (pad ? "padSide" : "phoneSide") : pad ? "pad" : "phone", words = wakeWords(given), how = { levels: WAKE[kind === "phoneSide" && safe.b < 8 ? "bareSide" : kind].map(([usual, large]) => between(usual, large, s)), pad, s, floor, list: s ? 0 : pad ? 4 * floor * 1.2 + 9 : tall > 3 * W ? 7 * floor * 1.1 + 9 : 0, read: whole ? floor : floor * (pad ? 0.67 : 1) };
    const plan = (side ? wakeSide : wakeUpright)(given, words, how), { T, x, g, page, over, sign, stands, hedge, top } = plan, k = T.k, yard = WAKE_YARD[pad && T.w - T.main[0] - T.main[1] < 60 ? kind + "Wide" : kind === "phone" && safe.t < 40 ? "bare" : kind];
    const house = wakeHouse(T, { rows, cols, most, head }, { pad, side, x, g, tip: plan.tip }), low = rows === 1, { ridge } = house;
    /** The sign's own feet, which stay under it where it is narrower than drawn. Where it stands straight on the ridge it has none. */
    const feet = () => {
      const at = stands === "garden" ? T.feet.map((v) => safe.l + v + (sign.w - T.sign[1]) * (v > T.sign[1] / 2 ? 0.85 : 0.15)) : over && side ? [0.1, 0.9].map((v) => house.main[0] + v * house.main[1]) : over ? [126, 328].map((v) => x + v * k) : (low ? T.low.feet : T.feet).map((v) => x + v);
      return stands === "roof" && ridge - sign.y - sign.h < 10 * k ? [] : stands === "garden" ? at : at.map((v) => Math.max(sign.x + 14 * k, Math.min(sign.x + sign.w - 14 * k, v)));
    };
    /** A place in the yard, from the side of the window it is nearer to. Held sideways on an iPhone what is farther in goes with the house. */
    const usualW = { pad: 820, phone: 390, padSide: 786, phoneSide: 750 }[kind], across = (v) => (kind === "phoneSide" ? (v > 100 ? x + (v - 47) * k : v * k) : v < usualW / 2 ? v * k : (side ? hedge[0] : W) - (usualW - v) * k);
    const spare = (side ? hedge[0] - safe.l : W) / 2 - usualW * k / 2, margin = !side && !pad && spare > 50 ? [spare * 0.5, W - spare * 0.5] : [];
    let { leo, up, sit } = house, sun = T.sun.map(([a, b]) => [x + a, g + b]), moon = [x + T.moon[0], safe.t + T.moon[1], T.moon[2]], sunR = T.sunR;
    if (stands === "garden") { const air = g + T.leo[1] - LEO_AIR - sign.y - sign.h; leo = [leo[0] + safe.l - x + (sign.w - T.sign[1]) / 2, leo[1], Math.min(leo[2], sign.w + 4, air / 0.55)]; up = Math.min(up, leo[2], air / 0.68); sit = Math.min(sit, air / LEO_SITS); }
    if (kind === "phoneSide") { const most = house.tower[0] - 5, mid = Math.min(Math.max(leo[0], 2 + Math.min(leo[2], most) / 2), house.tower[0] - 3 - Math.min(leo[2], most) / 2); leo = [mid, leo[1], Math.min(leo[2], most)]; up = Math.min(up, most); sit = Math.min(sit, most); }
    // Where the sign is over the cap, the moon and the first sun are in the sky between them. The cap of a lower house would be before them at the left, so they are at the right there.
    if (over) { const at = rows < 3 ? 362 : 26; moon = [x + at * k, ridge - 36 * k, 11 * k]; sun = [[78, 41], [at, -27], [at, -31], [227, -31]].map(([a, b]) => [x + a * k, ridge + b * k]); sunR = 23 * k; }
    // The sun is never behind Quit.
    sun = sun.map(([a, b]) => [a, a + sunR > top.quit.x && a - sunR < top.quit.x + top.quit.w && b - sunR < top.quit.y + top.quit.h + 6 ? top.quit.y + top.quit.h + 6 + sunR : b]);
    const sky = rows < 3 && stands === "roof" && !over && page === H, mid = safe.t + T.top.mid, cloud = [sign.x + sign.w * (low ? 0.6 : 0.2), sign.y - (low ? 0.42 : 0.3) * (sign.y - mid), (low ? 1 : 0.72) * (pad ? 1.05 : 0.62) * k];
    const left = house.cols[0] - house.step[0] / 2, tower = 2 * (left - house.cap[0]), each = low ? Math.max(house.step[1], house.win[1] + (pad ? 29 : 18)) : house.step[1], first = house.rows[0] - (each - house.win[1]) / 2, crown = 2 * (first - house.headY);
    const dog = low && stands === "roof" ? { dog: Math.min(T.low.dog, (ridge - sign.y - sign.h - (pad ? 10 : 6)) / PICKLE_HIGH) } : {};
    // A star is in the sky: not on the top row, behind the sign or the nightcap, or before the house. Where the sign is over the cap there are some between it and the roof too.
    const free = ([a, b]) => b > 4 && [[sign.x, sign.y, sign.w, sign.h], [house.tower[0], ridge, house.main[0] + house.main[1] - house.tower[0], page], [house.cap[0] - 44 * house.cap[2], house.cap[1] - 168 * house.cap[3], 92 * house.cap[2], page], ...[top.quit, top.bar, top.tag].map((q) => [q.x, q.y, q.w, q.h])].every(([l, t, w, h]) => a < l - 4 || a > l + w + 4 || b < t - 4 || b > t + h + 4);
    const stars = [...yard.stars.map(([a, b]) => [across(a), safe.t + b * k]), ...(over ? [[382, 21], [170, -41], [230, -23], [290, -43]].map(([a, b]) => [x + a * k, ridge + b * k]) : [])].filter(free);
    // What grows on the grass is not behind a key.
    const grass = (list) => list.map(([a, b]) => [across(a), g + b * k]), under = [plan.keys, ...Object.values(plan.tools(true)).filter((b) => b && b.w)], seen = ([a, b]) => under.every((q) => a < q.x - 6 || a > q.x + q.w + 6 || b < q.y - 4 || b > q.y + q.h + 12);
    const S = {
      W, H, page, safe, text, pad, side, R: rows, C: cols, ...house, low: low ? { ...T.low, ...dog } : null, sign, stands, feet: feet(), leo, up, sit, sun, sunR, moon, stars, clouds: sky ? [cloud] : yard.clouds.map(([a, b, c]) => [across(a), g + b * k, c * k]),
      hills: [T.hills, T.wave], trees: [...yard.trees.map(([a, b, h]) => [across(a), b * k, h * k]), ...margin.map((v) => [v, 4 * k, 170 * k])], bushes: yard.bushes.map(([a, w]) => [across(a), w * k]), tufts: grass(yard.tufts).filter(seen), tuftsEnd: grass(yard.tuftsEnd), flowers: grass(yard.flowers).filter(seen),
      hedge, flags: kind === "phoneSide" ? [hedge[0] + 12.5 * k, W - safe.r - 1, hedge[1] + 13 * k, 8 * k] : null, garden: null, table: null,
      quit: top.quit, bar: top.bar, tag: top.tag, roof: { lines: words.roof(now, sign.w - 2 * WAKE_SIGN - 2 * T.sign[4], sign.h - 2 * WAKE_SIGN, T.type, T.is.high), high: T.is.high, side: T.sign[4] }, tools: plan.tools(now.showMe), keys: plan.keys, again: null,
      grid: { x: left - tower, y: first - crown, w: tower + cols * house.step[0], h: crown + rows * each, tower, head: crown, col: house.step[0], floor: each }
    };
    if (!now.end) return wakeAsked(S, plan, now.asked, words, s);
    // The list at the end is a little smaller than drawn, px by px, where a page then need not be moved for it, or by less than a line. Where that saves nothing it keeps its size.
    const at = (size) => wakeBreakfast(S, plan, given, words, size), own = T.table.list, least = Math.max(pad ? 20 : 16, (pad ? 20 : 16) * text * (W < 360 ? 15 / 16 : 1)), end = at(own), goal = end.page === H || own <= least ? H : Math.max(H, at(least).page);
    if (end.page <= goal || goal > H + 12) return end;
    for (let size = own - 1; size > least; size--) { const less = at(size); if (less.page <= goal) return less; }
    return at(least);
  }

  // ---------- Leo's Dash, "The long dogs" (Issue #286, plans/286-leos-dash.md): where everything is ----------
  // The numbers are the drawing's (plans/286-three-games/round2/boards/dash-c.cjs, where each window's reasons are), in px of nine
  // windows: an iPhone and an iPad both ways up, the smallest iPhone both ways up, a third of an iPad, and the first two at the
  // largest text. dashWindow makes every other window from them.
  //   u       how many px a px of the iPhone's small things is
  //   grids   by rows and columns: the board's middle `x`, the middle of its first row `y`, how far it is from one number to the next (`across`,
  //           `down`), a box (`w`, `h`), and the type of the numbers and of × and =. Three values are for a board whose longest number has one or two digits, three, or four
  //   thin    how thick the sweater of a dog who waits is. `rim`: how far one who is chosen or finished goes out past his boxes. `round`: a box's corner
  //   ring    the blue ring's inner and outer edge, from the box. `air`: the least between a dog and what is not his
  //   street, side, lift, small   the heads, in px a unit: in Leo's street, at the board's left, lifted into the street, and between two facts. They are the most
  //   nook, neck, feet, hem       the room beside a small head, and how much is seen of a neck, of feet, and of the rib over them
  //   peek    a small head looks out from behind its number. `low`: nobody looks up at Leo in his run. `high`: he is over all heads in every pose
  //   hedge, pave, bump           the hedge's top and foot, and its round tops
  //   sun, hills, clouds, crowns, trunk   the rest of the place
  //   leo     by pose: px a unit, his height, his home from the window's edge, and his shadow. `gallops` is over the heads, `runs` beside them
  //   stage, bank, lawnAt         held sideways: the bit of street that is Leo's, the slope behind him, and the lawn with the keys
  //   fans, leaves, cat, pile, sides   who looks over the hedge, what flies, the cat's most and least width, the heap of leaves, and what lies beside the keys
  //   words   the longest dog, where the words are. `fat`: he has up to four rows. `fits`: the smaller sizes and rows of a long line
  //   ball, tool, keys, bar, watch, cover   what Leo came for, Show me, the number keys, the bar and its count, the stopwatch's two tags, and the patch in a pause
  //   end     the longest dog when he runs. `two` is what is other where the line is longer
  const DASH_WINDOWS = {
    iphone: {
      u: 1,
      grids: {
        "7 by 7": { x: 215, y: 320, across: 88, down: 79, w: [48, 54, 56], h: 44, num: [30, 24, 19], sign: [28, 28, 26] },
        "5 by 7": { x: 215, y: 328, across: 88, down: 107, w: [48, 54, 56], h: 50, num: [31, 24, 19], sign: [30, 28, 26] },
        "5 by 5": { x: 207, y: 328, across: 108, down: 107, w: [66, 66, 66], h: 58, num: [35.1, 28, 23], sign: 32 }
      },
      thin: 38, rim: 4, round: 11, ring: [3, 7], air: 2, street: 1.78, side: 1.46, lift: 1.34, small: 1.1, nook: 10, neck: 1, feet: 1, hem: 8,
      hedge: 203, pave: 240, bump: 30, sun: [214, 148, 24], hills: [0.92, 250], clouds: [[120, 116, 62], [286, 126, 46]],
      crowns: [[-2, 22, 1], [398, 34, -0.94]], trunk: 9,
      leo: { back: 20, bows: { k: 1.74, least: 1.5, y: 154, home: 8, shade: [102, 271, 200] }, sits: { k: 1.7, y: 272, home: 100, shade: [-2, 271, 122] }, tilts: { k: 1.66, y: 273, home: 104, shade: [6, 272, 120] }, sleeps: { k: 1.7, y: 272, home: 116, shade: [-4, 271, 186] }, gallops: [264, 171, 1.54, 1, 264, 262, 150] },
      cat: [132, 96],
      fans: { start: [], miss: [], right: [], short: [], sleeps: [], end: [["olive", 52, 240, 98, 1, 1], ["pepper", 156, 238, 96, 0, 1]] },
      leaves: {
        start: [[320, 132, 0.9, -50, "orange"], [268, 190, 0.8, 62, "rust"]], miss: [[322, 142, 0.9, -50, "orange"]], short: [[330, 140, 0.9, -62, "orange"]], sleeps: [],
        right: [[118, 206, 1.15, 66, "rust"], [44, 190, 1, 50, "orange"]], end: [[128, 124, 1, 62, "rust"], [316, 140, 1, -50, "orange"]]
      },
      words: { x0: 8, x1: 386, top: 612, foot: 668, size: 17, air: 7, head: 1.68 }, ball: [176, 16, 16], lawn: 674, tuft: 19.5, foot: 28,
      tool: { key: [274, 104, 47], slim: [0, 16, 16] }, bar: [192, 29, 42, 56, 30, 17], fits: [[16, 18], [15.5, 16.5]], watch: { time: [133, 64, 54, 22, 15], count: [241, 64, 50, 22, 15] }, cover: [196, 132, 30, 124, 50, 19],
      end: { lawn: 616, sink: 9, top: 712, h: 62, foot: 816, b: 296, head: 1.86, size: 26, two: { h: 74, size: 25.5 }, leo: [256, 1.5], riders: [["juniper", 84, 92]], hole: 168, wake: [[150, 654, 1, 70, "rust"], [24, 640, 1, 40, "rose"], [372, 640, 0.9, 30, "orange"], [70, 826, 1, 80, "orange"], [250, 822, 1, 112, "rust"]] }
    },
    ipad: {
      u: 1.8,
      grids: {
        "7 by 7": { x: 428, y: 464, across: 172, down: 122, w: [100, 100, 106], h: 68, num: [48, 42, 36], sign: 46 },
        "5 by 7": { x: 428, y: 480, across: 172, down: 165, w: [106, 106, 106], h: 82, num: [52, 44, 36], sign: 48 },
        "5 by 5": { x: 430, y: 480, across: 210, down: 165, w: [126, 126, 126], h: 90, num: [56, 48, 44], sign: 50 }
      },
      thin: 60, rim: 6, round: 18, ring: [4.5, 10], air: 3, street: 3, side: 2.7, lift: 2.48, small: 1.9, nook: 18, neck: 1, feet: 1, hem: 8,
      hedge: 276, pave: 336, bump: 48, sun: [330, 190, 40], hills: [1.5, 420], clouds: [[250, 136, 116], [560, 152, 92]],
      crowns: [[-6, 60, 1.9], [834, 74, -1.8]], trunk: 17,
      leo: { back: 68, bows: { k: 2.96, least: 2.6, y: 206, home: 70, shade: [170, 407, 330] }, sits: { k: 2.76, y: 406, home: 214, shade: [-4, 406, 200] }, tilts: { k: 2.7, y: 406, home: 232, shade: [12, 406, 200] }, sleeps: { k: 2.8, y: 406, home: 228, shade: [-6, 405, 306] }, gallops: [498, 229, 2.62, 2, 502, 390, 270] },
      cat: [236, 170],
      fans: { start: [["juniper", 738, 340, 146]], miss: [["juniper", 738, 340, 146]], short: [["juniper", 738, 340, 146, 0, 1]], sleeps: [["juniper", 738, 340, 146]], right: [["juniper", 738, 340, 146, 0, 1]], end: [["olive", 96, 340, 166, 1, 1], ["mabel", 300, 338, 156, 0, 1]] },
      pile: [43, 68, 0.92],
      leaves: {
        start: [[580, 190, 0.9, -50, "orange"]], miss: [[580, 190, 0.9, -50, "orange"]], short: [[580, 190, 1, -62, "orange"]], sleeps: [],
        right: [[214, 296, 1.2, 66, "rust"], [236, 168, 1, 60, "orange"]],
        end: [[268, 148, 1, 62, "rust"], [592, 156, 1, -50, "orange"]]
      },
      words: { x0: 34, x1: 784, top: 912, foot: 985, size: 26, high: 29, air: 10, head: 2.5 }, ball: [330, 27, 23], lawn: 989, tuft: 27.34, foot: 33,
      sides: { tufts: [[44, 1064], [778, 1046]], leaves: [[58, 1116, 0.9, -64, "rust"], [752, 1112, 0.9, 64, "orange"]] },
      tool: { key: [472, 156, 56], slim: [0, 0, 12], on: true }, bar: [520, 43, 66, 84, 42, 25], fits: [[24, 30], [23, 28]], watch: { time: [240, 84, 78, 32, 21], count: [436, 84, 70, 32, 21] }, cover: [320, 212, 46, 196, 74, 28],
      end: { lawn: 926, sink: 10, top: 1044, h: 84, foot: 1153, b: 620, head: 2.8, size: 42, two: { h: 94, foot: 1162, size: 35, wake: [[40, 950, 1, 40, "rose"], [206, 966, 1, 70, "rust"], [770, 1090, 1, 100, "orange"], [690, 1168, 1, 80, "orange"]] }, leo: [555, 2.04], riders: [["juniper", 116, 146], ["biscuit", 262, 146]], hole: 424, wake: [[40, 950, 1, 40, "rose"], [206, 966, 1, 70, "rust"], [770, 1090, 1, 100, "orange"], [300, 1146, 1, 80, "orange"]] }
    }
  };
  const dashLike = (from, own) => ({ ...DASH_WINDOWS[from], ...own });
  DASH_WINDOWS.small = dashLike("iphone", {
    grids: {
      "7 by 7": { x: 204.5, y: 213, across: 85, down: 75, w: [48, 54, 56], h: 44, num: [30, 24, 19], sign: [26, 26, 25] },
      "5 by 7": { x: 204.5, y: 216, across: 85, down: 103, w: [48, 54, 56], h: 50, num: [31, 24, 19], sign: [28, 25, 23] },
      "5 by 5": { x: 200, y: 220, across: 104, down: 101, w: [66, 66, 66], h: 58, num: [35.1, 28, 23], sign: 30 }
    },
    ring: [2.5, 6.5], hem: 6, street: 1.62, side: 1.4, lift: 1.1, nook: 8, neck: 0.8, feet: 0.8, peek: true, low: true,
    hedge: 116, pave: 148, bump: 28, sun: [204, 92, 20], hills: [0.7, 250], clouds: [[112, 84, 50], [270, 92, 40]], crowns: [[-8, -4, 0.9], [388, 4, -0.84]],
    leo: { back: 0, bows: { k: 1.4, least: 1.3, y: 86, home: 12, shade: [84, 181, 164] }, sits: { k: 1.38, y: 181, home: 92, shade: [-2, 180, 102] }, tilts: { k: 1.3, y: 181, home: 92, shade: [5, 180, 98] }, sleeps: { k: 1.5, y: 181, home: 104, shade: [-4, 180, 166] }, runs: { k: 1.4, y: 139, home: 98, shade: [0, 181, 140] } },
    fans: { start: [], miss: [], right: [], short: [], sleeps: [], end: [["olive", 52, 148, 84, 1, 1], ["pepper", 144, 147, 82, 0, 1]] },
    leaves: { start: [[238, 104, 0.8, 62, "rust"]], miss: [[238, 100, 0.8, -50, "orange"]], short: [[238, 100, 0.8, -62, "orange"]], sleeps: [], right: [[214, 122, 0.8, 72, "orange"]], end: [[216, 96, 0.9, 62, "rust"], [300, 104, 0.9, -50, "orange"]] },
    words: { x0: 6, x1: 371, top: 487, foot: 543, size: 17, air: 7, head: 1.62 }, ball: [170, 12.5, 12.5], lawn: 547, tuft: 18.75, foot: 0,
    keys: { cols: 6, x: 14, y: 557, w: 52, h: 46, gap: [7, 9], size: 21.2 },
    tool: { key: [262, 104, 47], slim: [0, 16, 16] }, bar: [186, 28, 40, 52, 28, 16], watch: { far: true, time: [93, 67, 52, 20, 15], count: [35, 67, 48, 20, 15] },
    end: { lawn: 480, sink: 6, top: 576, h: 56, foot: 658, b: 286, head: 1.7, size: 25, two: { h: 66, top: 572, size: 24.5 }, leo: [249, 1.28], riders: [["juniper", 80, 86]], hole: 160, wake: [[146, 532, 0.9, 70, "rust"], [22, 520, 0.9, 40, "rose"], [358, 520, 0.8, 30, "orange"]] }
  });
  DASH_WINDOWS.iphoneSide = dashLike("iphone", {
    grids: {
      "7 by 7": { x: 425, y: 75, across: 88, down: 70, w: [48, 54, 56], h: 44, num: [30, 24, 19], sign: 22 },
      "5 by 7": { x: 425, y: 78, across: 88, down: 101, w: [48, 54, 56], h: 50, num: [31, 24, 19], sign: [28, 28, 26] },
      "5 by 5": { x: 430, y: 82, across: 108, down: 98, w: [66, 66, 66], h: 58, num: [35.1, 28, 23], sign: 30 }
    },
    rim: 3, ring: [2, 5], street: 1.3, side: 1.4, lift: 1.08, small: 1.05, nook: 8, neck: 0.6, feet: 0.65, hem: 5, peek: true, low: true,
    stage: 208, bank: [70, 236, 34], lawnAt: [604, 106, 22],
    hedge: 204, pave: 246, bump: 26, sun: [150, 84, 22], hills: [1, 330], clouds: [[176, 44, 50], [30, 92, 40]], crowns: [[-14, -6, 1], [858, -8, -1]], trunk: 9,
    leo: { bows: { k: 1.62, y: 184, x: 6, shade: [100, 295, 188] }, sits: { k: 2.2, y: 300, x: 108, shade: [104, 299, 160] }, tilts: { k: 2.1, y: 301, x: 84, shade: [92, 300, 156] }, sleeps: { k: 1.7, y: 300, x: 108, shade: [104, 299, 190] }, runs: { k: 1.45, y: 190, x: 102, shade: [104, 290, 150] } },
    fans: { start: [], miss: [], right: [], short: [], sleeps: [], end: [["olive", 33, 234, 78, 1, 1]] },
    leaves: { start: [[40, 130, 0.9, 62, "rust"]], miss: [[121, 84, 0.9, -50, "orange"]], short: [[34, 110, 0.9, -62, "orange"]], sleeps: [], right: [[58, 104, 0.9, 72, "rust"]], end: [[150, 60, 1, 62, "rust"], [640, 90, 0.9, -50, "orange"]] },
    words: { x0: 20, x1: 598, top: 321, foot: 372, size: 17, high: 20, air: 8, head: 1.46 }, ball: [186, 16, 16], lawn: 374, tuft: 22, foot: 0,
    tool: { key: [402, 104, 44], slim: [0, 0, 0], on: true, inside: true }, bar: [148, 29, 74, 54, 26, 17, 628, 68], watch: { time: [640, 72, 56, 24, 15], count: [706, 72, 52, 24, 15], pause: [751, 54] },
    keys: { cols: 3, x: 615, y: 118, w: 56, h: 54, gap: [7, 9], size: 25 },
    end: { lawn: 333, top: 326, h: 32, foot: 387, b: 712, head: 1.75, size: 25, say: [206, 400, 5.5], thread: "flat", two: { size: 21, wake: [[780, 190, 1, 30, "orange"]] }, leo: [676, 1.72], riders: [["juniper", 66, 120], ["biscuit", 158, 112]], hole: 560, cart: [40, 1.9], wake: [[626, 200, 1, 40, "rose"], [780, 190, 1, 30, "orange"]] }
  });
  DASH_WINDOWS.smallSide = dashLike("iphoneSide", {
    grids: {
      "7 by 7": { x: [336, 334.5, 331.5], y: 75, across: [74, 75, 77], down: 70, w: [46, 52, 55], h: 44, num: [30, 23, 18.5], sign: [21, 18, 16.5] },
      "5 by 7": { x: [336, 334.5, 331.5], y: 78, across: [74, 75, 77], down: 101, w: [46, 52, 55], h: 50, num: [30, 23, 18.5], sign: [22, 18, 16.5] },
      "5 by 5": { x: 336, y: 82, across: 94, down: 98, w: [62, 62, 62], h: 58, num: [35.1, 28, 23], sign: 28 }
    },
    ring: [2, 5], side: 1.1, small: 1, nook: 5,
    stage: 155, bank: [40, 184, 34], lawnAt: [488, 108, 20],
    hedge: 203, pave: 250, bump: 25, sun: [82, 92, 17], hills: [0.9, 330], clouds: [[130, 46, 44], [24, 96, 34]], crowns: [[-18, -8, 0.95], [684, -8, -0.95]],
    leo: { sits: { k: 1.7, y: 297, x: 83, shade: [80, 296, 130] }, tilts: { k: 1.66, y: 301, x: 64, shade: [70, 300, 126] }, sleeps: { k: 1.22, y: 300, x: 78, shade: [74, 299, 136] }, runs: { k: 1.08, y: 198, x: 76.5, shade: [80, 290, 112] } },
    fans: { start: [], miss: [], right: [], short: [], sleeps: [], end: [] },
    leaves: { start: [[34, 130, 0.8, 62, "rust"]], miss: [[40, 136, 0.8, -50, "orange"]], short: [[28, 130, 0.8, -62, "orange"]], sleeps: [], right: [[44, 116, 0.8, 72, "rust"]], end: [[124, 66, 0.9, 62, "rust"]] },
    words: { x0: 6, x1: 482, top: 321, foot: 371, size: 17, high: 19.5, air: 5, head: 1.4 }, ball: [140, 15, 15], lawn: 376, tuft: 22,
    tool: { key: [296, 100, 44], slim: [0, 0, 12], on: true, inside: true }, bar: [120, 29, 40, 54, 26, 17, 513, 68], watch: { time: [522, 72, 52, 24, 14], count: [578, 72, 48, 24, 14], pause: [611, 54] },
    keys: { cols: 3, x: 499, y: 122, w: 48, h: 54, gap: [6, 9], size: 25 },
    end: { lawn: 327, top: 323, h: 30, foot: 373, b: 590, head: 1.5, size: 24, say: [118, 360, 6.5], thread: "flat", two: { size: 18.5, wake: [[650, 200, 0.9, 30, "orange"]] }, leo: [553, 1.42], riders: [["juniper", 70, 112]], hole: 456, cart: [20, 1.5], wake: [[516, 210, 0.9, 40, "rose"], [650, 200, 0.9, 30, "orange"]] }
  });
  DASH_WINDOWS.ipadSide = dashLike("ipad", {
    grids: {
      "7 by 7": { x: 466, y: 365, across: 182, down: 99, w: [100, 100, 106], h: 58, num: [44, 40, 35], sign: 37 },
      "5 by 7": { x: 466, y: 371, across: 182, down: 140, w: [106, 106, 106], h: 70, num: [50, 44, 36], sign: 44 },
      "5 by 5": { x: 440, y: 375, across: 220, down: 136, w: [126, 126, 126], h: 78, num: [54, 48, 44], sign: 46 }
    },
    thin: 48, rim: 5, ring: [3.5, 8], hem: 6, street: 2.4, side: 2.6, lift: 1.7, small: 1.8, nook: 14, neck: 0.8, feet: 0.7, peek: true, low: true, lawnAt: [836, 322, 40],
    hedge: 190, pave: 240, bump: 46, sun: [336, 152, 36], hills: [1.2, 420], clouds: [[290, 124, 100], [650, 134, 84]], crowns: [[-16, 20, 1.8], [1196, 44, -1.9]],
    leo: { back: 30, bows: { k: 2.3, least: 2, y: 138, home: 78, shade: [150, 293, 256] }, sits: { k: 2.2, y: 292, home: 190, shade: [-4, 291, 160] }, tilts: { k: 2.1, y: 292, home: 200, shade: [10, 291, 156] }, sleeps: { k: 2.2, y: 292, home: 190, shade: [-6, 291, 240] }, gallops: [592, 190, 1.92, 2, 596, 281, 200] },
    cat: [220, 150],
    fans: { start: [["juniper", 950, 248, 132]], miss: [["juniper", 950, 248, 132]], short: [["juniper", 950, 248, 132, 0, 1]], sleeps: [["juniper", 950, 248, 132]], right: [["juniper", 950, 248, 132, 0, 1]], end: [["olive", 120, 244, 140, 1, 1], ["mabel", 420, 242, 134, 0, 1]] },
    pile: [15, 49, 0.7],
    leaves: {
      start: [[560, 170, 0.9, 62, "rust"]], miss: [[560, 160, 0.9, -50, "orange"]], short: [[560, 150, 0.9, -62, "orange"]], sleeps: [],
      right: [[384, 214, 1.1, 66, "rust"], [286, 168, 0.9, 50, "orange"]], end: [[700, 150, 0.9, 62, "rust"], [960, 170, 0.9, -50, "orange"]]
    },
    words: { x0: 34, x1: 818, top: 730, foot: 801, size: 26, high: 29, air: 10, head: 2.4 }, ball: [287, 24, 19.4], lawn: 806, tuft: 36, foot: 0, sides: null,
    tool: { key: [508, 156, 56], slim: [0, 0, 12], on: true }, bar: [880, 43, 66, 84, 42, 25], watch: { aside: true, time: [400, 86, 78, 32, 21], count: [782, 86, 70, 32, 21] },
    keys: { cols: 3, x: 852, y: 336, w: 92, h: 100, gap: [14, 16], size: 44 },
    end: { lawn: 714, top: 722, h: 66, foot: 818, b: 1046, head: 2.4, size: 40, say: [110, 720, 5], two: { size: 34, wake: [] }, leo: [978, 2.6], thread: "hangs", riders: [], friends: [["juniper", 920, 452, 132, 1, 1], ["biscuit", 1084, 446, 132, 0, 1]], hole: 820, park: [858, 522, 1.85], wake: [[880, 590, 1, 40, "rose"]] }
  });
  // Its last size of words is for a long dog's name: with a short one the longest line is 26, as it is drawn, and with "Juniper" it is whole at 24.5 and nothing scrolls.
  DASH_WINDOWS.iphoneBig = dashLike("iphone", {
    grids: {
      "7 by 7": { x: 215, y: 257, across: 88, down: 75, w: [48, 54, 56], h: 44, num: [30, 24, 19], sign: [27, 27, 26] },
      "5 by 7": { x: 215, y: 260, across: 88, down: 108, w: [48, 54, 56], h: 50, num: [31, 24, 19], sign: [30, 28, 26] },
      "5 by 5": { x: 207, y: 264, across: 108, down: 102, w: [66, 66, 66], h: 58, num: [35.1, 28, 23], sign: 32 }
    },
    ring: [2.5, 6], hem: 6, street: 1.62, lift: 1.15, nook: 9, neck: 0.8, feet: 0.8, peek: true, low: true,
    hedge: 152, pave: 188, bump: 30, sun: [214, 128, 22], hills: [0.8, 250], clouds: [[120, 116, 50], [286, 122, 40]],
    leo: { back: 0, bows: { k: 1.58, least: 1.3, y: 117.5, home: 8, shade: [94, 225, 184] }, sits: { k: 1.48, y: 225, home: 96, shade: [-2, 224, 108] }, tilts: { k: 1.4, y: 225, home: 96, shade: [5, 224, 104] }, sleeps: { k: 1.6, y: 225, home: 110, shade: [-4, 224, 176] }, runs: { k: 1.48, y: 170, home: 102, shade: [0, 225, 144] } },
    fans: { start: [], miss: [], right: [], short: [], sleeps: [], end: [["olive", 52, 188, 92, 1, 1], ["pepper", 152, 187, 90, 0, 1]] },
    leaves: { start: [[246, 138, 0.9, 62, "rust"]], miss: [[250, 140, 0.9, -50, "orange"]], short: [[250, 140, 0.9, -62, "orange"]], sleeps: [], right: [[268, 138, 0.9, 62, "rust"]], end: [[222, 130, 1, 62, "rust"], [330, 140, 0.9, -50, "orange"]] },
    words: { fat: true, x0: 8, x1: 387, top: 527, foot: 685, size: 34, from: 20, head: 1.85 }, ball: [176, 12, 9.8], lawn: 688, foot: 0,
    tool: { key: [254, 126, 52], slim: [0, 0, 0], size: 23.5 }, bar: [174, 29, 52, 76, 36, 24], fits: [[34, 37], [30, 34], [28, 32], [25.4, 30], [24.5, 28]], watch: { far: true, time: [50, 72, 80, 30, 24], count: [50, 106, 80, 30, 24] }, cover: [270, 176, 56, 186, 60, 28],
    keys: { cols: 6, x: 14, y: 702, w: 53.6, h: 46, gap: [8, 10], size: 34 },
    end: { lawn: 556, top: 672, h: 117, foot: 822, b: 296, head: 1.9, size: 46, two: { h: 134, top: 664, foot: 824, size: 35, wake: [[348, 724, 1, 100, "rust"]] }, leo: [250, 1.75], riders: [["juniper", 84, 92]], hole: 168, wake: [[150, 616, 1, 70, "rust"], [24, 600, 1, 40, "rose"], [370, 590, 0.9, 30, "orange"]] }
  });
  DASH_WINDOWS.ipadBig = dashLike("ipad", {
    grids: {
      "7 by 7": { x: 428, y: 341, across: 172, down: 114, w: [100, 100, 106], h: 68, num: [48, 42, 36], sign: 42 },
      "5 by 7": { x: 428, y: 351, across: 172, down: 160, w: [106, 106, 106], h: 82, num: [52, 44, 36], sign: 48 },
      "5 by 5": { x: 430, y: 354, across: 210, down: 156, w: [126, 126, 126], h: 90, num: [56, 48, 44], sign: 50 }
    },
    ring: [4, 9], hem: 6, street: 2.6, lift: 1.9, low: true, neck: 0.8, feet: 0.8, peek: true,
    hedge: 190, pave: 242, sun: [330, 160, 34], hills: [1.2, 420], clouds: [[250, 126, 100], [560, 140, 84]], crowns: [[-12, 40, 1.8], [838, 54, -1.7]],
    leo: { back: 0, bows: { k: 2.38, least: 2, y: 128.5, home: 84, shade: [160, 290, 268] }, sits: { k: 2.32, y: 291, home: 196, shade: [-4, 290, 172] }, tilts: { k: 2.22, y: 291, home: 206, shade: [10, 290, 168] }, sleeps: { k: 2.4, y: 291, home: 206, shade: [-6, 290, 262] }, runs: { k: 2.18, y: 203, home: 190, shade: [0, 289, 220] } },
    fans: { start: [["juniper", 560, 246, 144]], miss: [["juniper", 560, 246, 144]], short: [["juniper", 560, 246, 144, 0, 1]], sleeps: [], right: [["juniper", 560, 246, 144, 0, 1]], end: [["olive", 96, 246, 150, 1, 1], ["mabel", 290, 244, 142, 0, 1]] },
    pile: [48, 52, 0.8],
    leaves: { start: [[424, 130, 0.9, 62, "rust"]], miss: [[420, 130, 0.9, 62, "rust"]], short: [[430, 130, 0.9, -62, "orange"]], sleeps: [], right: [[422, 130, 0.9, 62, "rust"]], end: [[440, 140, 0.9, 62, "rust"], [592, 150, 0.9, -50, "orange"]] },
    words: { fat: true, x0: 34, x1: 788, top: 752, foot: 988, size: 52, from: 20, head: 3 }, ball: [330, 20, 16], lawn: 992, foot: 0, sides: { tufts: [[44, 1076], [778, 1060]], leaves: [[58, 1120, 0.9, -64, "rust"], [752, 1120, 0.9, 64, "orange"]] },
    tool: { key: [594, 190, 64], slim: [0, 0, 0], size: 36 }, bar: [516, 43, 80, 112, 52, 36], fits: [[52, 54.7], [46, 51], [42, 47], [38, 43]], watch: { far: true, time: [94, 106, 132, 46, 36], count: [222, 106, 108, 46, 36] }, cover: [440, 268, 84, 288, 92, 42],
    keys: { cols: 6, x: 100, y: 1004, w: 91.6, h: 64, gap: [14, 14], size: 44 },
    end: { lawn: 800, top: 934, h: 162, foot: 1152, b: 620, head: 3, size: 62, two: { h: 186, top: 928, foot: 1166, size: 56, wake: [[40, 830, 1, 40, "rose"], [770, 960, 1, 100, "orange"]] }, leo: [548, 2.3], riders: [["juniper", 116, 146], ["biscuit", 262, 146]], hole: 424, wake: [[40, 830, 1, 40, "rose"], [206, 846, 1, 70, "rust"], [770, 960, 1, 100, "orange"]] }
  });
  DASH_WINDOWS.third = dashLike("iphone", {
    grids: {
      "7 by 7": { x: [174, 174, 172], y: 548, across: [70, 71, 73], down: 92, w: [44, 48, 52], h: 44, num: [28, 21, 17.5], sign: [18.5, 17, 15] },
      "5 by 7": { x: [174, 174, 172], y: 552, across: [70, 71, 73], down: 128, w: [44, 48, 52], h: 50, num: [28, 21, 17.5], sign: [18.5, 17, 15] },
      "5 by 5": { x: 172, y: 556, across: 88, down: 124, w: [58, 58, 58], h: 58, num: [33, 26, 20], sign: 25 }
    },
    thin: 38, rim: 3, ring: [2, 5], street: 1.6, side: 1.2, lift: 1.15, small: 1, nook: 5, peek: true, high: true,
    hedge: 368, pave: 416, bump: 30, sun: [204, 222, 30], hills: [1.6, 240], clouds: [[96, 154, 66], [236, 180, 50]], crowns: [[-18, 20, 1.25], [340, 36, -1.2]], trunk: 8,
    leo: { back: 0, bows: { k: 1.72, least: 1.6, y: 333, home: 58, shade: [104, 449, 194] }, sits: { k: 1.74, y: 450, home: 152, shade: [-2, 449, 128] }, tilts: { k: 1.7, y: 450, home: 148, shade: [6, 449, 124] }, sleeps: { k: 1.7, y: 450, home: 156, shade: [-4, 449, 188] }, gallops: [164, 360, 1.66, 1, 166, 452, 170] },
    fans: { start: [], miss: [], right: [], short: [], sleeps: [], end: [["olive", 70, 408, 108, 1, 1], ["pepper", 200, 407, 106, 0, 1]] },
    leaves: { start: [[268, 262, 0.9, -50, "orange"]], miss: [[268, 262, 0.9, -50, "orange"]], short: [[268, 262, 0.9, -62, "orange"]], sleeps: [], right: [[38, 340, 1.1, 66, "rust"], [66, 270, 1, 50, "orange"]], end: [[92, 250, 1, 62, "rust"], [270, 268, 1, -50, "orange"]] },
    words: { fat: true, x0: 4, x1: 317, top: 880, foot: 986, size: 17, from: 16, head: 1.62 }, ball: [138, 16, 16], lawn: 993, tuft: 20, foot: 28,
    tool: { key: [205, 104, 47], slim: [0, 0, 0] }, bar: [146, 28, 36, 48, 28, 15], fits: [[17, 21.25], [16, 19]], watch: { time: [106, 64, 52, 22, 15], count: [196, 64, 48, 22, 15] }, cover: [190, 136, 30, 124, 50, 19],
    keys: { cols: 6, x: 11.5, y: 1012, w: 44.5, h: 48, gap: [6, 9], size: 23 },
    end: { lawn: 918, top: 1012, h: 72, foot: 1118, b: 236, head: 1.7, size: 25, two: { h: 92, size: 24, wake: [[70, 1142, 1, 80, "orange"], [276, 1098, 1, 112, "rust"]] }, leo: [202, 1.4], riders: [["juniper", 66, 84]], hole: 130, wake: [[120, 952, 1, 70, "rust"], [20, 942, 1, 40, "rose"], [300, 942, 0.9, 30, "orange"], [70, 1142, 1, 80, "orange"]] }
  });
  // What the two drawings leave to the drawing's own two rows of six keys, and what is round and at the top: Quit's size and how far
  // it is from the side (over a notch), how far under the safe top it begins, and the safe part the numbers above are for.
  Object.assign(DASH_WINDOWS.iphone, { keys: { cols: 6, x: 14, y: 690, w: 161 / 3, h: 52, gap: [8, 10], size: 23.92 } });
  Object.assign(DASH_WINDOWS.ipad, { keys: { cols: 6, x: 100, y: 996, w: 275 / 3, h: 66, gap: [14, 16], size: 30.36 } });
  const DASH_DEVICES = {
    iphone: { w: 390, h: 844, top: 47, foot: 810, round: 46, x: 16 }, small: { w: 375, h: 667, top: 20, foot: 667, round: 44, x: 14 },
    third: { w: 320, h: 1180, top: 24, foot: 1160, round: 44, x: 12 }, ipad: { w: 820, h: 1180, top: 24, foot: 1160, round: 58, x: 24, pad: true },
    iphoneSide: { w: 844, h: 390, top: 0, foot: 369, round: 46, x: 8, side: true }, smallSide: { w: 667, h: 375, top: 0, foot: 375, round: 44, x: 12, side: true },
    ipadSide: { w: 1180, h: 820, top: 24, foot: 800, round: 58, x: 24, side: true, pad: true }
  };
  for (const name of ["iphone", "ipad"]) DASH_DEVICES[name + "Big"] = DASH_DEVICES[name];
  /** `t` of the way from one window's numbers to another's. What only one of them has is as it is there, and so are words, yes and no. */
  const toward = (a, b, t) => {
    if (typeof a === "number" && typeof b === "number") return a + (b - a) * t;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length ? a.map((v, i) => toward(v, b[i], t)) : t < 0.5 ? a : b;
    if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((k) => [k, k in a ? (k in b ? toward(a[k], b[k], t) : a[k]) : b[k]]));
    return t < 0.5 ? a : b;
  };
  /**
   * A window's numbers moved. `x` to the right, and `wide` is how much wider the window is, for what hangs at its right side. Down, each by its own:
   * `top` (the bar and what hangs under it), `sky`, `street` (the hedge, Leo and who looks over it), `board`, `keys`, and `foot` (the longest dog, the lawn, the end).
   * `row` is how much more there is from one row of numbers to the next.
   */
  function dashMoved(S, { x = 0, wide = 0, top = 0, sky = top, street = top, board = top, row = 0, foot = top, keys = foot }) {
    const each = (v, f) => (Array.isArray(v) ? v.map(f) : v === undefined ? v : f(v)), right = (v) => v + x, far = (v) => v + wide;
    const many = (list, dy) => (list || []).map(([a, b, ...more]) => [a + x, b + dy, ...more]), fans = (list) => (list || []).map(([id, a, b, ...more]) => [id, a + x, b + street, ...more]);
    const all = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)])), L = S.leo, stage = !!S.stage;
    const pose = (v) => ({ ...v, y: v.y + street, ...(stage ? { x: v.x + x } : { home: v.home + x }), shade: [stage ? v.shade[0] + x : v.shade[0], v.shade[1] + street, v.shade[2]] });
    const leo = {}; for (const k in L) leo[k] = k === "back" ? L.back : k === "gallops" ? [L.gallops[0] + x, L.gallops[1] + street, L.gallops[2], L.gallops[3], L.gallops[4] + x, L.gallops[5] + street, L.gallops[6]] : pose(L[k]);
    const out = {
      ...S, leo, hedge: S.hedge + street, pave: S.pave + street, sun: [S.sun[0] + x, S.sun[1] + sky, S.sun[2]], clouds: many(S.clouds, sky),
      grids: all(S.grids, (g) => ({ ...g, x: each(g.x, right), y: g.y + board, down: g.down + row * (g.down > S.grids["7 by 7"].down ? 1.5 : 1) })),
      crowns: [[S.crowns[0][0], S.crowns[0][1] + sky, S.crowns[0][2]], [far(S.crowns[1][0]), S.crowns[1][1] + sky, S.crowns[1][2]]],
      fans: all(S.fans, fans), leaves: all(S.leaves, (list) => many(list, street)), words: { ...S.words, x0: S.words.x0 + x, x1: S.words.x1 + x, top: S.words.top + foot, foot: S.words.foot + foot },
      ball: [S.ball[0] + x, ...S.ball.slice(1)], lawn: S.lawn + foot, tool: { ...S.tool, key: [S.tool.key[0] + x, ...S.tool.key.slice(1)] }, keys: { ...S.keys, x: S.keys.x + x, y: S.keys.y + keys }
    };
    if (stage) { out.stage = S.stage + x; out.bank = [S.bank[0] + x, S.bank[1] + x, S.bank[2] + top]; }
    if (S.lawnAt) out.lawnAt = [S.lawnAt[0] + x, S.lawnAt[1] + keys, S.lawnAt[2]];
    if (S.sides) out.sides = { tufts: many(S.sides.tufts, foot), leaves: many(S.sides.leaves, foot) };
    // The bar is as long as the top row lets it be, but over the keys, where it is as wide as they are.
    out.bar = S.bar.length > 6 ? [...S.bar.slice(0, 2), S.bar[2] + wide - x, ...S.bar.slice(3, 6), S.bar[6] + x, S.bar[7]] : [S.bar[0] + wide, ...S.bar.slice(1)];
    const tag = (v) => (S.watch.far ? v : [v[0] + x, ...v.slice(1)]);
    out.watch = { ...S.watch, time: tag(S.watch.time), count: tag(S.watch.count), ...(S.watch.pause ? { pause: [S.watch.pause[0] + x, S.watch.pause[1]] } : {}) };
    const E = S.end, ends = (e) => {
      const o = { ...e };
      for (const k of ["top", "foot", "lawn"]) if (k in e) o[k] = e[k] + foot;
      if (e.b !== undefined) o.b = e.b + x;
      if (e.hole !== undefined) o.hole = e.hole + x;
      if (e.leo) o.leo = [e.leo[0] + x, e.leo[1]];
      if (e.say) o.say = [e.say[0] + x, ...e.say.slice(1)];
      if (e.cart) o.cart = [e.cart[0] + x, e.cart[1]];
      if (e.park) o.park = [e.park[0] + x, e.park[1] + keys, e.park[2]];
      if (e.riders) o.riders = e.riders.map(([id, a, w]) => [id, a + x, w]);
      if (e.friends) o.friends = e.friends.map(([id, a, b, ...more]) => [id, a + x, b + keys, ...more]);
      if (e.wake) o.wake = many(e.wake, foot);
      return o;
    };
    out.end = { ...ends(E), ...(E.two ? { two: ends(E.two) } : {}) };
    return out;
  }
  /** Where the longest dog's sweater begins and ends, and where Show me is: a0, b0, keyX, keyY, kw, kh. `long` is 0 to 2, for a board's most digits. */
  function dashSweater(S, long) {
    const W = S.words, slim = S.tool.slim[long], kw = S.tool.key[1] - slim, kh = S.tool.key[2];
    return { a0: W.x0 + 27 * S.u, b0: W.x1 - 49 * W.head, keyX: S.tool.key[0] + slim, kw, kh, keyY: S.tool.inside ? (W.top + W.foot - kh) / 2 : S.tool.on ? (W.top + W.foot - kh - 5) / 2 : W.foot - kh - 5 };
  }
  /**
   * The words on the longest dog: { x, w, size, high, up, rows, left }. A row breaks after a sentence or a comma, on the fat dog also between two words, and
   * never inside a fact. They have their usual size if they can, and else the first of the smaller ones in which all is whole.
   *   tool   whether Show me is there, which takes a part of the sweater
   *   wide   how wide words are, in their letters' size
   * On the fat dog a row that stands beside his head or Show me has less room, and all begin at one left edge. `null` where a line is whole in no size.
   * Between the letters and the sweater's edges is `near` at least, and 8 px between them and Show me, so a line never looks as if it did not fit.
   */
  function dashWords(S, long, line, tool, wide) {
    const W = S.words, u = S.u, { a0, b0, keyX, keyY, kw } = dashSweater(S, long), sentences = splitSpaces(line, (before) => /[.,!]$/.test(before)), from = a0 + (W.fat ? W.from : 8) * u, near = W.near || 6 * u, apart = W.apart || 8 * u, H = W.foot - W.top, seam = u, collar = S.ball[2] * 0.1 + 1;
    // The rows are in the sweater's middle. Their letters go from 0.36 of their size over a row's middle (0.43 with the dot of an i, 0.4 with an f) to its line, which is 0.35
    // under it, or further with a g, p, q or y and with a comma. Where they are too near to his foot or his top they are a little higher (`up`) or lower. At his top are his seam, the
    // collar of what is in his sweater, which comes a little down into it, and on the fat dog the round end of his back, which the first row begins under (`round`).
    // `over` is how far they have to be higher for the rows over Show me, which are 8 px from it too. `null`: there is no room for them with their air.
    const under = (row) => (/[gjpqy]/.test(row) ? 0.54 : /,/.test(row) ? 0.48 : 0.35);
    const lifted = (rows, size, high, round = 0, over = -H) => {
      const past = (H - (rows.length - 1) * high) / 2, first = rows[0], last = rows[rows.length - 1];
      const least = Math.max(over, near + seam + under(last) * size - past), most = past - (/[ij]/.test(first) ? 0.43 : /f/.test(first) ? 0.4 : 0.36) * size - near - Math.max(collar, round + seam);
      return least <= most + 0.001 ? Math.max(least, Math.min(0, most)) : null;
    };
    if (!W.fat) {
      const to = tool ? keyX : b0 - 13 * u, usual = [W.size, W.high || W.size * 1.25];
      const broken = (size, room) => { const rows = [""]; for (const v of sentences) { if (wide(v) * size > room) return null; const both = (rows[rows.length - 1] ? rows[rows.length - 1] + " " : "") + v; if (wide(both) * size <= room) rows[rows.length - 1] = both; else rows.push(v); } return rows; };
      for (const air of [Math.max(W.air, near), near]) for (const [size, high] of [usual, ...S.fits]) {
        const w = to - from - air - Math.max(air, tool ? 8 * u : 0), rows = broken(size, w);
        const up = rows && (size !== W.size || rows.length < 3) ? lifted(rows, size, high) : null;
        if (up !== null) return { x: from + air, w, size, high, up, rows, left: false };
      }
      return null;
    }
    const edge = b0 - Math.max(17 * u, 13 * u + near), k = W.head, hx = tool ? keyX + kw - 35.5 * k : b0 + 13 * k, rise = 4 * u, ends = (b, ink) => (tool && ink - rise > keyY - apart ? keyX - 8 * u : tool && b > keyY - 25 * k ? Math.min(hx - 23 * k, b0 - 14 * u) - 3 * u : edge);
    // His back is round at both ends (sprawls in look-art.js). `in1` is how far in it is at a height, and how far down at a distance from his end, which is the same.
    const bend = Math.min(44 * u, 0.34 * (W.foot - W.top)), in1 = (down) => (down >= bend ? 0 : bend * (1 - Math.sqrt(Math.max(0, down) / bend)) ** 2);
    for (const [size, high] of S.fits) for (let many = 1; many * high <= H; many++) for (const x of [from, from - 6 * u, from + 8 * u].map((v) => Math.max(a0 + 8 * u + near, v))) for (const own of [false, true]) {   // `own`: a row for each sentence, where as many of them in a row as there is room for would leave a row over
      const y = (W.top + W.foot - many * high) / 2, rows = [""];
      const add = (v) => { const i = rows.length - 1, t = (rows[i] ? rows[i] + " " : "") + v; if (1.003 * wide(t) * size > ends(y + (i + 1) * high, y + (i + 0.5) * high + under(t) * size) - x) return false; rows[i] = t; return true; };
      let ok = true;
      for (const v of sentences) {
        if (own && rows[rows.length - 1]) rows.push("");
        if (add(v)) continue;
        if (rows[rows.length - 1]) rows.push("");
        if (add(v)) continue;
        if (v.includes("=")) { ok = false; break; }
        const first = rows.length - 1;
        for (const word of v.split(" ")) if (!add(word)) { rows.push(""); if (!add(word)) ok = false; }
        // The last word of a sentence does not stand alone if the row over it has three or more, and one as short as "on." never does: the word before it comes down to it.
        const l = rows.length - 1, over = (rows[l - 1] || "").split(" ");
        if (ok && l > first && !rows[l].includes(" ") && over.length > (rows[l].length > 4 ? 2 : 1)) { const last = rows[l]; rows[l] = ""; if (add(over[over.length - 1] + " " + last)) rows[l - 1] = over.slice(0, -1).join(" "); else rows[l] = last; }
      }
      const over = Math.max(-H, ...rows.map((row, i) => (tool && x + 1.003 * wide(row) * size > keyX - 8 * u ? y + (i + 0.5) * high + under(row) * size - keyY + apart : -H)));
      const up = ok && rows.length === many && (many === 1 || rows[many - 1].length > 4) ? lifted(rows, size, high, in1(x - a0 - 1.5 * seam), over) : null;
      if (up !== null) {
        const most = 1.01 * size * Math.max(...rows.map(wide));
        return { x: x + (tool ? 0 : Math.max(0, (edge - x - most) / 2)), w: b0 - 4 * u - x, size, high, up, rows, left: true };
      }
    }
    return null;
  }
  /** The largest text of a window that has no drawing of it: a fat dog whose foot is where it was, with the words, the tags and the patch of `big`. He is `tall` at least. */
  function dashLargest(S, big, { tall, end, fits = big.fits }) {
    const W = S.words, pad = S.u > 1, side = !!S.lawnAt, [, kw, kh] = big.tool.key, key = Math.min(kw, (W.x1 - W.x0) * (side ? 0.4 : 0.31)), up = W.foot - W.top - tall, b = big.bar;
    return {
      ...S, fits, cover: side && !pad ? [240, 150, 46, 160, 54, 26] : S.keys.w < 46 ? [240, 166, 50, 170, 58, 27] : big.cover, peek: true, low: !S.high,
      words: { fat: true, x0: W.x0, x1: W.x1, top: W.top + up, foot: W.foot, size: big.words.size, from: S.keys.w < 46 ? 14 : big.words.from, head: W.head },
      tool: { key: [W.x1 - (pad ? 4 : 7) - key, key, kh], slim: [0, 0, 0], size: Math.min(big.tool.size, key * 0.185) },
      bar: side && !pad ? [S.bar[0], S.bar[1], S.bar[2] + 8, 70, 34, 24, S.bar[6], S.bar[7] + 4] : S.keys.w < 46 ? [128, 28, 46, 62, 34, 22] : [pad && side ? S.bar[0] - 24 : S.bar[0] - 18, S.bar[1], b[2], b[3], b[4], b[5]],
      watch: side && !pad ? { ...S.watch, ...(S.keys.w < 50 ? { time: [522.5, 72, 55, 28, 18], count: [578.5, 72, 49, 28, 18] } : { time: [S.watch.time[0] + 2, S.watch.time[1] + 3, 66, 30, 21], count: [S.watch.count[0] + 5, S.watch.count[1] + 3, 60, 30, 21] }) } : side ? { ...S.watch, time: [S.watch.time[0], S.watch.time[1] + 4, 124, 42, 34], count: [S.watch.count[0], S.watch.count[1] + 4, 100, 42, 34] } : S.keys.w < 46 ? { ...S.watch, time: [104, 70, 78, 30, 23], count: [204, 70, 72, 30, 23] } : pad ? big.watch : { far: true, time: [48, 69, 74, 26, 21], count: [48, 98, 74, 26, 21] },
      keys: { ...S.keys, size: Math.min(S.keys.size * 1.45, S.keys.h * 0.74) },
      end: end(S.end)
    };
  }
  const DASH_BIG = { iphone: DASH_WINDOWS.iphoneBig, ipad: DASH_WINDOWS.ipadBig };
  // At the end he is as tall as the larger words need, `up` px higher, and the longer line has two rows of its own size.
  const dashTaller = (up, size, up2, size2) => (E) => ({ ...E, top: E.top - up, h: E.h + up, lawn: E.lawn - up * 0.7, size, two: { ...E.two, top: E.top - up2, h: E.h + up2, lawn: E.lawn - up2 * 0.7, size: size2 } });
  for (const [name, big, more] of [
    ["small", "iphone", { tall: 158, fits: [[34, 37], [30, 34], [27, 31], [24.5, 28]], end: () => dashMoved({ ...DASH_WINDOWS.iphoneBig }, { x: -8, foot: -164 }).end }],
    ["third", "iphone", { tall: 190, fits: [[34, 37], [30, 34], [25, 29], [22, 26]], end: (E) => ({ ...dashTaller(58, 34, 58, 28)(E), leo: [E.leo[0], 1.5] }) }],
    ["iphoneSide", "iphone", { tall: 98, end: dashTaller(16, 34, 25, 25) }], ["smallSide", "iphone", { tall: 98, fits: [[34, 37], [30, 34], [27, 30], [24.5, 26.5]], end: dashTaller(15, 31, 27, 24.5) }],
    ["ipadSide", "ipad", { tall: 152, fits: [[52, 54.7], [46, 51], [40, 45], [35, 40]], end: dashTaller(6, 60, 28, 45) }]
  ]) DASH_BIG[name] = dashLargest(DASH_WINDOWS[name], DASH_WINDOWS[big + "Big"], more);
  /** Which drawn windows a window is made of, and how large: { name, z }. `z` is how many px of the window one px of the drawing is. */
  function dashKind({ W, H, safe, text = 1 }) {
    const tall = H - safe.t - safe.b, side = safe.l + safe.r, shore = Math.max(safe.l, safe.r);
    if (W > H) {
      const z = Math.min((W - side) / 1180, tall / 776);
      if (z >= 0.76) return { name: "ipadSide", z };
      // With a notch Leo has his room beside it, so a larger iPhone held sideways is as the drawn one. Without one, and in the smaller ones, the smallest one's numbers are larger.
      const a = Math.min((W - 2 * shore) / 750, tall / 369);
      if (a >= 1 && shore > 30) return { name: "iphoneSide", z: a };
      const b = Math.min((W - 2 * shore) / 655, W / 667, tall / 375);
      if (W >= 667) return { name: "smallSide", z: Math.max(1, b) };
    } else {
      const z = Math.min(W / 820, tall / 1136);
      if (z >= 0.75) return { name: "ipad", z };
    }
    if (W < 375) return { name: "third", z: Math.max(1, W / 320) };
    return { name: "iphone", z: Math.max(1, Math.min(W / 390, tall / (647 + 102 * Math.max(0, Math.min(1, text - 1))))) };
  }
  /** Leo beside the heads in his run, where the street is too low for a leap over them: as large as he sits, nearly. */
  const dashRuns = ({ leo: { gallops, ...leo } }) => { const { y, k, home } = leo.sits, large = k * 0.94; return { ...leo, runs: { k: large, y: y - 40.4 * large, home, shade: [0, y - 2, 100 * large] } }; };
  /** The same from a window that was drawn with such a run, in a street of another height. */
  const dashRunsAs = ({ leo: { gallops, ...leo } }, { runs, sits }) => ({ ...leo, runs: { ...runs, y: runs.y + leo.sits.y - sits.y, shade: [runs.shade[0], runs.shade[1] + leo.sits.y - sits.y, runs.shade[2]] } });
  /** All of Leo's poses `f` times as large. */
  const dashSmaller = (leo, f) => Object.fromEntries(Object.entries(leo).map(([k, v]) => [k, k === "back" ? v : k === "gallops" ? [v[0], v[1], v[2] * f, ...v.slice(3)] : { ...v, k: v.k * f, ...(v.least ? { least: v.least * f, y: v.y + 60 * v.k * (1 - f) } : {}), shade: [v.shade[0] * f, v.shade[1], v.shade[2] * f] }]));
  /**
   * How much less tall than it is drawn a kind of window can be before its page is taller than the window, and what gives way: the sky, the street with Leo,
   * and a little between the rows. `q` is how much of that is needed. (An iPhone held upright goes to the smallest one's numbers, in dashWindow.)
   */
  const DASH_GIVES = {
    third: [436, (S, q) => {
      const low = q > 0.5, late = Math.max(0, 2 * q - 1), T = dashMoved(S, { sky: -90 * q, street: -331 * q + 67 * late, board: -331 * q, row: -17 * q, foot: -388 * q, keys: -397 * q });
      T.keys = { ...T.keys }; T.leo = dashSmaller(T.leo, 1 - 0.18 * late); if (low) T.leo.bows.least = 1.2; T.foot = 28 * (1 - q);
      return low ? { ...T, high: false, low: true, leo: dashRuns(T), hills: [S.hills[0] * 0.6, S.hills[1]], neck: 0.8, feet: 0.8 } : T;
    }],
    smallSide: [21, (S, q) => {
      const T = dashMoved(S, { street: -21 * q, board: -6 * q, row: -4 * q, foot: -21 * q, keys: -3 * q });
      return { ...T, feet: S.feet * (1 - 0.2 * q), street: S.street * (1 - 0.06 * q), leo: dashSmaller(T.leo, 1 - 0.05 * q), keys: { ...T.keys, h: S.keys.h - 5 * q, gap: [S.keys.gap[0], S.keys.gap[1] - q] } };
    }],
    ipadSide: [81, (S, q) => {
      const T = dashMoved(S, { sky: -14 * q, street: -50 * q, board: -60 * q, row: -7 * q, foot: -81 * q, keys: -50 * q }), leo = dashSmaller(T.leo, 1 - 0.26 * q);
      return { ...T, street: S.street * (1 - 0.1 * q), small: S.small * (1 - 0.1 * q), leo: q > 0.25 ? dashRuns({ leo }) : leo, keys: { ...T.keys, h: S.keys.h - 10 * q }, lawnAt: [T.lawnAt[0], T.lawnAt[1], T.lawnAt[2]] };
    }]
  };
  /** What is `t` of the way from one window's numbers to another's. What only one of them says of the end's longer line (`two`) is for the other what its shorter line has, so he is between the two and not at the one's place at once. */
  function dashBetween(a, b, t) {
    const full = (E, F) => ({ ...E, end: { ...E.end, two: Object.fromEntries([...new Set([...Object.keys(E.end.two), ...Object.keys(F.end.two)])].map((k) => [k, k in E.end.two ? E.end.two[k] : E.end[k]])) } });
    return toward(full(a, b), full(b, a), t);
  }
  /**
   * The numbers of any window: { z, d, S }. `d` is the window in the drawing's px, with `h` the page, which is taller than the window only where the rest
   * does not fit. `S` is in the form of DASH_WINDOWS, and in a drawn window it is that window's own.
   *   W, H, safe, text   the window, what the device covers of it, and the child's text size (1 to 2)
   *   long               a board's most digits: 0 for one and two, 1 for three, 2 for four
   *   says               the longest lines that can come: [line, whether Show me is there]
   *   wide               how wide words are, in their letters' size
   */
  function dashWindow(given) {
    const { W, H, safe, text, long = 0, says = [], wide } = given, { name, z } = dashKind(given), s = Math.max(0, Math.min(1, text - 1)), D = DASH_DEVICES[name], side = !!D.side, pad = !!D.pad;
    const w = W / z, top = safe.t / z, h = H / z, tall = h - top - safe.b / z, drawn = D.foot - D.top;
    /** One window's numbers at this text size. Between the usual and the largest the dog is as fat as he has to be, so he is the fat one as soon as the text is larger. */
    const at = (n) => {
      const near = (6 + 2 * s) / Math.min(1, z), apart = 8.1 / Math.min(1, z);   // the air round the words, at least 6 px of the window, and more round larger letters; and how far they are over Show me
      if (!s) return { ...DASH_WINDOWS[n], words: { ...DASH_WINDOWS[n].words, near, apart } };
      const a = DASH_WINDOWS[n], b = DASH_BIG[n], S = dashBetween(a, b, s), five = (v) => [0, 1, 2, 3, 4].map((i) => v[Math.min(i, v.length - 1)]);
      for (const k of ["low", "peek", "high"]) S[k] = b[k];
      S.fits = toward(five([[a.words.size, a.words.high || a.words.size * 1.1], ...a.fits]), five(b.fits), s);
      S.words = { ...S.words, fat: true, from: b.words.from, near, apart };
      S.tool = { key: toward([b.tool.key[0] + b.tool.key[1] - a.tool.key[1], ...a.tool.key.slice(1)], b.tool.key, s), slim: [0, 0, 0], size: toward(a.words.size, b.tool.size, s) };
      if (b.leo.runs && S.leo.gallops) S.leo = dashRunsAs(S, b.leo);
      S.watch = b.watch.far ? b.watch : S.watch;   // they stand one over the other there, and not beside each other
      S.end = { ...S.end, thread: a.end.thread };
      // On an iPhone held sideways his sweater is as low as one row. From a little over the usual text the longer line has two there, and he is at once as tall as two rows are.
      if (a.end.thread === "flat" && s > 0.25) { const { top, h, lawn } = b.end.two; S.end.two = { ...S.end.two, top, h, lawn }; }
      return S;
    };
    /** The longest dog is as tall as the longest line of this puzzle needs. In a drawn window he is already: 0. */
    const fattened = (T) => {
      let more = 0;
      if (T.words.fat && wide) while (more < 400 && !says.every(([line, tool]) => dashWords({ ...T, words: { ...T.words, top: T.words.top - more } }, long, line, tool, wide))) more += 2;
      return more < 400 ? more : 0;
    };
    /** At the usual text size three rows need a few px more than he has. They are taken from the room between him and the board, so nothing else is moved for them. */
    const stretched = (T) => {
      let up = 0;
      if (!T.words.fat && wide) while (up < 9 && !says.every(([line, tool]) => dashWords({ ...T, words: { ...T.words, top: T.words.top - up } }, long, line, tool, wide))) up += 1;
      return up;
    };
    const high = (T) => T.words.foot - T.words.top, taller = (T, n) => (n === "iphone" || n === "ipad" ? 0 : high(T) - high(DASH_WINDOWS[n]));
    let S = at(name), { round, x } = D, wider = D.w;
    let more = fattened(S), need = more + taller(S, name);   // what he needs over what he has at the usual text
    let spare = tall - drawn - need, page = h, still = 0;
    if (name === "iphone" && spare < 0) {
      // Part of the way to the smallest one's numbers, with what is at the top of both at one height.
      const low = at("small"), gives = drawn - 647 - taller(low, "small"), up = DASH_DEVICES.iphone.top - DASH_DEVICES.small.top, a = S, b = dashMoved(low, { top: up, foot: up + taller(low, "small") });
      // On that way he gets a little narrower, so he may have to be taller again (`still`). Then it is a little further to go, as long as there is any way left.
      for (let again = 0; ; again++) {
        const t = Math.min(1, (drawn + need - tall) / gives), leaps = !s && t < 0.1;
        S = dashBetween(a, b, t);
        S.leo = leaps ? (({ runs, ...leo }) => leo)(S.leo) : dashRunsAs(S, b.leo);
        Object.assign(S, { low: !leaps, peek: !!s || t > 0.02, watch: leaps ? a.watch : b.watch, leaves: t < 0.5 ? a.leaves : b.leaves });
        round = toward(D.round, 44, t); x = toward(D.x, 14, t); wider = toward(390, 375, t); spare = tall - drawn - need + gives * t;
        still = fattened({ ...S, words: { ...S.words, top: S.words.top - more } });
        if (!still || t === 1 || again === 5) break;
        more += still; need += still;
      }
    } else if (DASH_GIVES[name] && spare < 0) {
      const [gives, give] = DASH_GIVES[name], q = Math.min(1, -spare / gives);
      S = give(S, q); spare += gives * q;
    }
    more += still; spare -= still;
    if (spare < -0.01) page = h - spare;
    spare = Math.max(0, spare);
    // All of it is moved to this window: from its own safe top, and to the middle of its width. What a window has more of is sky, street and a little of the rows.
    const down = top - D.top, dx = (w - wider) / 2, part = side ? (pad ? [0.3, 0.6, 0.7, 0.06, 0.7] : [0.2, 1, 0.35, 0.15, 0.6]) : [0.3, 0.53, 0.67, 0.08, 1], [sky, street, board, row, keys] = part.map((v) => v * spare);
    S = dashMoved(S, { x: dx, wide: 2 * dx, top: down, sky: down + sky, street: down + street + (side && !pad ? need : 0), board: down + board, row: Math.min(16, row), foot: down + spare + need + still, keys: down + keys + (side && !pad ? need / 2 : need + still) });
    if (more) S.words = { ...S.words, top: S.words.top - more };
    const up = stretched(S);
    if (up) S.words = { ...S.words, top: S.words.top - up };
    S.tool = { ...S.tool, key: [...S.tool.key.slice(0, 2), Math.max(S.tool.key[2], 44 / z)] };   // what is pressed is 44 px tall on the device
    return { name, z, s, d: { name, w, h: page, top, foot: page - safe.b / z, left: safe.l / z, right: safe.r / z, round: Math.max(round, 44 / z), x: Math.max(x, side && !pad ? safe.l / z + x : x), pad, side, page }, S };
  }
  /**
   * The board as the drawing asks for it (longDogs in look-art.js), from the app's own puzzle and from what is seen on the page. `drawn` is GamesCore.trailDrawn(puzzle): every square with a number or a sign.
   * `seen` is the boxes by their state: `found` and `locked` are sets of squares, `typed` and `digits` say by square which wrong number stands there and what is half typed, `now` is the chosen box, `lit` are the facts that go with
   * it, `done` the finished facts, `line` the words and `tool` whether Show me is there. Rows and columns count the signs too, as the app's do.
   */
  function dashBoard(puzzle, drawn, { found = new Set(), locked = new Set(), typed = {}, digits = {}, now = null, lit = [], done = [], line = "", tool = false }) {
    const facts = puzzle.facts.map((f, i) => {
      const across = f.dir === "across", at = [0, 1, 2, 3, 4].map((k) => (across ? [f.r, f.c + k] : [f.r + k, f.c]));
      return { i, across, at, box: [...at[0], ...at[4]], done: done.includes(i), now: lit.includes(i) };
    });
    const cells = drawn.map(({ square, r, c, kind, sign, value, given }) => {
      const finished = facts.some((f) => f.done && f.at.some(([a, b]) => a === r && b === c));
      if (kind !== "number") return { r, c, v: sign, kind: "sign", done: finished };
      return { r, c, v: value, kind: given ? "given" : found.has(square) ? "found" : locked.has(square) ? "locked" : "open", now: square === now, done: finished, typed: typed[square] || null, digits: digits[square] || "" };
    });
    return { cells, facts, rows: puzzle.rows, cols: puzzle.cols, done: done.length, total: facts.length, line, tool };
  }
  /** A line's words in pieces: numbers and facts are in the board's typeface, a little smaller, so that 9 × 3 = 27 looks there as it does on the board, and no fact is ever broken. */
  const DASH_SUM = 0.95;
  const parts = (words) => words.split(/(\d[\d ×÷=]*\d|\d)/).filter(Boolean).map((text) => ({ text, sum: /^\d/.test(text) }));
  // ---------- end of the long dogs' sizes ----------

  // ---------- Two children, two blankets (Issue #286, plans/286-four-games.md): Lightning round and Tug of war ----------
  // Tug of war's dogs may be drawn closer together for being bigger: this is what its scene is handed (G.tugScenePlan, decision 14).
  const PULL = { minStep: 0.18 };
  // A question is never under ASK_LEAST px. RIM is a blanket's ink edge, which what lies on it is measured from.
  const ASK_LEAST = 22, RIM = 3;
  const SIGN_EM = 0.56, GAP_EM = 0.2, SPACE_EM = 0.28;   // how wide × and ÷ and = are, the gap round them in Tug of war's question, and a space in Lightning round's
  /**
   * How wide a question is, in its own font size: `fact` and `answer` are the most figures the two numbers have together and
   * the most an answer has. `one` is all of it on a line, the box for the answer or the answer itself with it, and `two` the
   * wider of the two lines it is on where the first is too wide.
   */
  function askEms(duo, { fact, answer }) {
    const numbers = fact * DIGIT + SIGN_EM, box = duo ? answer * DIGIT : answer * 0.64 + 0.3, gap = duo ? SPACE_EM : GAP_EM;
    const one = numbers + 2 * gap + SIGN_EM + 2 * gap + box;
    return { one: one * 1.04, two: Math.max(numbers + 2 * gap + (duo ? 0 : gap + SIGN_EM), box + (duo ? gap + SIGN_EM : 0)) * 1.04 };
  }

  /**
   * Where everything is in a round of Lightning round ("duo") or Tug of war ("tug"), for a window W by H px. `safe` is what the
   * device covers, `text` the child's text size, 1 at the usual one, and `longest` the figures of the longest fact either child
   * can be asked (askEms). Boxes are { x, y, w, h }: a blanket's in the window, and the rest inside their blanket's ink edge.
   *
   * The park is at the top and each child's question is on their own blanket, over their keys (decision 15). Blue's is over
   * Yellow's on an iPhone held upright, and beside it in every other window. What gives way, in this order, as the window gets
   * lower: the sign and the gaps; the sign goes beside the keys; the park; then the keys, to KEY_LEAST. The two blankets are
   * always the same size, and nobody's keys are smaller than the other's.
   */
  function blanketSizes({ game, W, H, safe, text = 1, longest = { fact: 4, answer: 3 } }) {
    const duo = game === "duo", phone = Math.min(W, H) < 600, wide = W > H, stacked = phone && !wide, side = phone && wide;
    const t = Math.min(text, phone ? 1.5 : 1.25), large = text > 1.5 && !duo;   // Tug of war's twelve keys need the height there
    const round = phone ? 46 : 58, edge = phone ? 14 : 28, left = Math.max(edge, safe.l + 4), right = Math.max(edge, safe.r + 4);
    const top = safe.t + (phone ? (wide ? 10 : 4) : 12), foot = side ? Math.max(8, safe.b - 12) : Math.max(safe.b, phone ? 10 : 16);
    const font = {
      key: phone ? (side ? 26 * Math.min(t, 1.2) : 27 * Math.min(t, 1.25)) : 40, line: phone ? (side ? 13 * Math.min(t, 1.2) : 15 * Math.min(t, 1.25)) : 22,
      tag: phone ? (side ? 14 : 15) * Math.min(t, 1.3) : 24, pass: phone ? (side ? 15 : 16) * Math.min(t, 1.3) : 22
    };
    const tagH = font.tag * 1.25 + 9, most = phone ? (stacked ? 34 * Math.min(t, 1.15) : duo ? 34 : 30) : wide ? 58 : 54, ems = askEms(duo, longest);
    // The blankets' left edges and width. Under a notch each stands as near to it as its ink edge may.
    const x = phone ? (side ? Math.max(8, Math.max(safe.l, safe.r) - 6) : 8) : 24, between = phone ? (side && W >= 600 ? 12 : 8) : 20;
    const w = stacked ? W - 2 * x : (W - 2 * x - between) / 2, narrow = phone && w < 300, pad = phone ? (narrow ? 6 : 10) : 20, air = phone ? (narrow ? 10 : 14) : 24, inW = w - 2 * pad;
    const full = side ? (duo ? 98 : 108) : stacked ? (large ? 76 : 116) : Math.min(wide ? 250 : 270, Math.round(H * 0.305));
    const stripY = side ? safe.t + (duo ? 22 : 4) : stacked ? top + round - 24 : wide ? (duo ? top + round - 10 : safe.t + 24) : top + round - (duo ? 0 : 40);
    const under = side ? 2 : stacked ? 4 : 8;

    /** One child's blanket `h` tall with keys at least `least` a side: what is on it, or null where it does not fit so. `beside` has the sign next to the keys. */
    function half(h, beside, least, tight) {
      const gap = large || narrow ? 6 : phone ? 7 : tight ? 10 : 14, foots = phone ? Math.max(11, safe.b - foot + 1) : 20, passH = phone ? (side ? 46 : duo ? 48 : 50) : tight ? 56 : 60;
      const signY = stacked ? Math.round(tagH * 0.78 - 5) : side ? (duo ? 14 : Math.round(tagH * 0.55 + 8)) : tight ? 22 : 26, over = stacked && beside ? tagH * 0.22 + 3 : stacked || (side && duo) ? 4 : tagH * 0.45 - 2;
      const rows = duo ? 2 : 4, cols = duo && wide ? 3 : duo ? 2 : 3, square = duo && !wide;   // `square` has its Pass under the keys
      const apart = duo && phone ? 8 : gap, own = square ? passH + apart : 0, keysOf = (room) => Math.min((room - (rows - 1) * apart - own) / rows, phone ? (duo ? 110 : 84) : duo ? (wide ? 172 : 240) : 110);
      const passW = phone ? (stacked && !beside ? Math.max(82, font.pass * 3.3 + 28) : 92) : 140;
      let sign, keys, pass = null, key;
      if (beside) {
        const fewest = cols * least + (cols - 1) * apart, want = stacked ? w - 3 * pad - Math.round(inW * 0.42) : phone ? Math.min(204, Math.max(fewest, w * 0.56)) : Math.min(420, w * 0.56, Math.max(cols * 64 + (cols - 1) * apart, w - 3 * pad - ems.one * 46 - air));
        const keysW = Math.min(want, w - 3 * pad - ems.two * ASK_LEAST - air);
        if (keysW < fewest) return null;
        const room = h - pad - foots - 2;
        key = keysOf(room);
        if (key < least) return null;
        const signW = w - keysW - 3 * pad, tall = rows * key + (rows - 1) * apart + own, signRoom = h - signY - foots - (duo ? 0 : passH + 12);
        sign = { x: pad, y: signY, w: signW, h: Math.min(signRoom, phone ? 150 : 230) };
        keys = { x: pad + signW + pad, y: pad + (room - tall) / 2, w: keysW, h: tall };
        if (!duo) pass = { x: sign.x + (signW - Math.min(passW, signW)) / 2, y: h - foots - passH - 1, w: Math.min(passW, signW), h: passH };
        if (sign.h < over + ASK_LEAST * 2.2 + font.line * 2.3 + 8) return null;
      } else {
        // In Tug of war on an iPhone held upright Pass is at the sign's end, and where the halves are side by side it is under the keys.
        const passUnder = !duo && !stacked, between = phone ? 8 : tight ? 10 : 16, low = over + (phone ? 1.1 : 1.12) * Math.min(most, phone ? 34 : tight ? 46 : most) + font.line * 1.2 + (phone ? 8 : 12);
        const signW = !duo && stacked ? inW - passW - 10 : inW;
        const room = h - signY - low - between - foots - (passUnder ? passH + (phone ? 8 : tight ? 12 : 18) : 0);
        key = keysOf(room);
        const keysW = Math.min(inW, phone ? 460 : 420);
        if (key < least || (keysW - (cols - 1) * apart) / cols < least) return null;
        const tall = rows * key + (rows - 1) * apart + own, spare = room - tall, more = Math.min(spare, phone ? (duo ? 14 : 24) : 18);   // the sign has the first of what is left over
        sign = { x: pad, y: signY, w: signW, h: low + more };
        keys = { x: (w - keysW) / 2, y: signY + low + more + between + (spare - more) / 2, w: keysW, h: tall };
        if (!duo) pass = stacked ? { x: w - pad - passW, y: sign.y + (sign.h - passH) / 2, w: passW, h: passH } : { x: (w - passW) / 2, y: keys.y + tall + (phone ? 8 : tight ? 12 : 18), w: passW, h: passH };
      }
      // The question: on one line where that is big enough, and else on two, where its sign has the height.
      const inside = sign.w - air, tallFor = (lines) => (sign.h - over - font.line * (beside ? 2.3 : 1.2) - 8) / (1.1 * lines), one = Math.min(most, inside / ems.one, tallFor(1));
      const two = one < ASK_LEAST || (beside && one < most * 0.75 && Math.min(most, inside / ems.two, tallFor(2)) > one), ask = two ? Math.min(most, inside / ems.two, tallFor(2)) : one;
      if (ask < ASK_LEAST - 0.01 && least >= KEY_LEAST) return null;
      if (beside) sign.h = Math.min(sign.h, over + 1.1 * ask * (two ? 2 : 1) + font.line * 3.6 + (phone ? 14 : 24));   // three lines of words under it
      const keyW = (keys.w - (cols - 1) * apart) / cols;
      return { sign, keys, pass, key: { w: keyW, h: key }, gap: apart, ask, two, beside, square, passH, font: Math.min(font.key * (duo && !phone ? 1.1 : 1), (key - 8) * 0.72, (keyW - 12) / (duo ? Math.max(3, longest.answer + 1) * DIGIT : 1.5)) };
    }

    // The first way that fits. A low window has less of the park before its keys are under an iPad's 56, and then under 44.
    const least = phone ? KEY_LEAST : 56, low = side ? 64 : stacked ? 64 : 110, ways = [];
    for (const k of least === KEY_LEAST ? [KEY_LEAST] : [least, KEY_LEAST]) for (let strip = full; strip >= low; strip -= 6) for (const beside of side && !duo ? [true, false] : [false, true]) for (const tight of phone ? [false] : [false, true]) ways.push([strip, beside, k, tight]);
    let strip = full, h = 0, on = null;
    for (const [tall, beside, k, tight] of ways) {
      const y = stripY + tall + under, room = H - y - foot;
      h = stacked ? (room - between) / 2 : room;
      on = half(h, beside, k, tight);
      if (on) { strip = tall; break; }
    }
    // Nothing fits in a window lower than any device has: it is as it would be in the lowest that it does, and the page is longer.
    for (let k = KEY_LEAST; !on; k -= 4) for (strip = low, h = 180; !on && h < 900; h += 4) on = half(h, false, k, true) || half(h, true, k, true);
    const boardY = stripY + strip + under, flip = (box) => box && { ...box, x: w - box.x - box.w };
    // On an iPhone's side, and in a low window, each child's keys are at the outer end, so four hands are apart.
    const outer = on.beside && !stacked;
    const boxes = { blue: { x, y: boardY, w, h }, yellow: stacked ? { x, y: boardY + h + between, w, h } : { x: W - x - w, y: boardY, w, h } };
    const sides = {};
    for (const c of ["blue", "yellow"]) { const turn = outer && c === "blue" ? flip : (box) => box; sides[c] = { blanket: boxes[c], sign: turn(on.sign), keys: turn(on.keys), pass: turn(on.pass) }; }
    return Object.assign({ duo, phone, wide, stacked, side, t, left, right, round, top, foot, x, between, strip: { y: stripY, h: strip }, boardY, sides, tagH, corner: stacked || (side && duo), pageH: Math.max(H, boxes.yellow.y + h + foot) }, font, {
      key: on.font, keyW: on.key.w, keyH: on.key.h, gap: on.gap, ask: on.ask, two: on.two, beside: on.beside, square: on.square, passH: on.passH
    });
  }

  /**
   * The Ready step of the same round: the name of the game on its sign, the dogs under it, the two blankets with a big Ready on
   * each, and whose answers are saved. `titleH` is how tall the sign is with its words. A blanket is `half` tall or as tall as
   * what is on it. `mid` is how wide the save choice is between the two, on an iPhone's side, or 0 where it is under them, where it is `underH` tall with the air over it and the page's foot under it.
   */
  const LINED = { phone: 144, tablet: 260 };   // how tall Tug of war's blanket is at the Ready step, with its tables and its helpers on it
  function readySizes(s, { W, H }, titleH, underH) {
    const strip = { h: s.side ? 92 : s.wide && !s.phone ? Math.min(190, Math.round(H * 0.232)) : s.strip.h }, low = s.phone && H < 700;
    strip.y = s.side ? s.top + titleH - 15 : s.top + titleH + (low ? -34 : s.phone ? 4 : s.wide ? -40 : 10);
    // Where Tug of war's blankets would be a little too tall for the page, the dogs stand closer under the sign, and on an iPad they are smaller.
    if (!s.duo && s.stacked && !low) strip.y -= Math.max(0, Math.min(34, strip.y + strip.h + 22 + 2 * LINED.phone + 22 + underH - H));
    if (!s.duo && s.wide && !s.phone) strip.h -= Math.max(0, Math.min(strip.h - 130, strip.y + strip.h + 34 + LINED.tablet + underH - H));
    const y = strip.y + strip.h + (s.phone ? 22 : 34), mid = s.side && s.t <= 1.2 && (W - 2 * s.x - 242) / 2 >= 190 ? 214 : 0;
    const under = mid ? s.foot : underH, gap = s.stacked ? 22 : mid ? mid + 28 : s.between;
    const room = H - y - under, half = Math.max(s.phone ? 132 : 200, Math.min(s.stacked ? (room - gap) / 2 : room, mid ? room : s.phone ? 250 : 420));
    return { strip, y, half, gap, mid };
  }

  /**
   * What the round arrow is called on a younger page (task 3.4 of plans/329-pm-look-and-games.md, question 7): on the
   * younger home it goes to Home and says so on its tag; in a round it has no tag, and its name, spoken only, says where
   * it goes. tests/pm-said-words.test.js holds both to the younger gate. Steps 4 and 5 give them to the arrow.
   */
  const YOUNGER_BACK = Object.freeze({ home: "Home", round: "Back to Plus and Minus" });
  /* A notch on a younger walk's bar where a stop ends (task 9.1, question 14 C): 4 points of ink across the bar, standing 6 out
     each side of it, with a 2 point white edge so it reads 3 to 1 or more on the bar's green fill too (the accessibility review of
     task 9.0). Its place along the bar is look.css's, from --look-at. */
  const NOTCH = '<svg viewBox="0 0 8 40" preserveAspectRatio="none" focusable="false"><rect x="2" y="2" width="4" height="36" rx="2" fill="#17202b" stroke="#ffffff" stroke-width="4" paint-order="stroke"/></svg>';

  /* The drawn hand (task 5.4 of plans/329-pm-look-and-games.md), as task 5.0 drew it: a pale blue glove pointing up, 62
     wide for 82 tall. The three short lines at the fingertip show only during its one tap (look.css). */
  const HAND_WIDE = 62 / 82;
  /* The least height the hand is drawn at. An assumption, not a measure: under 32 points the glove's fingers and cuff run
     together at a child's arm's length on an iPad, so it stops reading as a hand. A key without room for it gets none. */
  const LEAST_HAND = 32;

  /**
   * Where the hand goes in a key, from boxes in one coordinate system: `key`, its number `num`, and the tick `tick` when
   * it shows (else null). The room is inside the key's border, 2 points from the number, on either side of it and around
   * the tick; the largest wins, up to 0.8 of the key's height. Returns { left, top, height, flip }, from the key's top
   * left, or null where no room holds LEAST_HAND. Pure, so tests/pm-hand.test.js holds the rule.
   */
  function handPlace(key, num, tick) {
    const edge = 4;   // the key's border and 1 point of air
    const inner = { left: key.left + edge, right: key.right - edge, top: key.top + edge, bottom: key.bottom - edge };
    const meets = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
    const rooms = [];
    for (const side of [{ flip: false, left: num.right + 2, right: inner.right }, { flip: true, left: inner.left, right: num.left - 2 }]) {
      const r = { ...side, top: inner.top, bottom: inner.bottom };
      if (tick && meets(r, tick)) rooms.push({ ...r, top: Math.max(r.top, tick.bottom + 2) }, { ...r, right: Math.min(r.right, tick.left - 2) }, { ...r, left: Math.max(r.left, tick.right + 2) });
      else rooms.push(r);
    }
    const sizeIn = (r) => Math.floor(Math.min((key.bottom - key.top) * 0.8, r.bottom - r.top, (r.right - r.left) / HAND_WIDE));
    const best = rooms.reduce((a, b) => (sizeIn(b) > sizeIn(a) ? b : a));
    const height = sizeIn(best);
    if (height < LEAST_HAND) return null;
    // Against the room's outer side, away from the number, and in its middle from top to foot.
    const left = best.flip ? best.left : best.right - height * HAND_WIDE;
    return { left: left - key.left, top: best.top + (best.bottom - best.top - height) / 2 - key.top, height, flip: best.flip };
  }

  /**
   * Whether box `c` is wholly inside a shape, from boxes in one coordinate system: "ellipse" (a balloon: the box `r` less
   * `edge`, its outline the ellipse in it) or "rounded" (a card: the box `r` less `edge`, its corners rounded by `radius`
   * less `edge`). Pure, so tests/pm-hand.test.js holds it, and plans/329-pm-look-and-games/source/draw-rounds.js drew by it.
   */
  function insideShape(c, r, shape, edge, radius) {
    const L = r.left + edge, R = r.right - edge, T = r.top + edge, B = r.bottom - edge;
    if (c.left < L || c.right > R || c.top < T || c.bottom > B) return false;
    const corners = [[c.left, c.top], [c.right, c.top], [c.left, c.bottom], [c.right, c.bottom]];
    if (shape === "ellipse") {
      const cx = (L + R) / 2, cy = (T + B) / 2, a = (R - L) / 2, b = (B - T) / 2;
      return corners.every(([x, y]) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1);
    }
    const q = Math.max(0, (radius || 0) - edge);
    return corners.every(([x, y]) => {
      const dx = x < L + q ? L + q - x : x > R - q ? x - (R - q) : 0, dy = y < T + q ? T + q - y : y > B - q ? y - (B - q) : 0;
      return dx === 0 || dy === 0 || dx * dx + dy * dy <= q * q;
    });
  }

  /**
   * Where the hand goes in a balloon or a card (task 6.3 of plans/329-pm-look-and-games.md), as task 6.0 drew it and the owner
   * picked: wholly inside the shape, under the number or sign, to its right, or to its left, clear of it and of what
   * `avoid` lists (the tick, the card's letter), 2 points apart. It is the largest that fits, from 0.8 of the target's
   * height down to LEAST_HAND, and of the ways that hold that size, under comes first, then right, then left. handPlace is the key's: a rectangle,
   * beside the number only.
   *   target, mark   the balloon's or the card's box, and its number's or sign's text box
   *   avoid          boxes the hand stays off, null ones left out
   *   shape, edge, radius   as insideShape: "ellipse", or "rounded" with the card's corner radius; edge is its border and air
   * Returns { left, top, height, flip, way } from the target's top left, or null where no room holds LEAST_HAND.
   */
  function handPlaceIn({ target, mark, avoid = [], shape, edge, radius = 0 }) {
    const gap = 2, off = [mark, ...avoid.filter(Boolean)].map((b) => ({ left: b.left - gap, right: b.right + gap, top: b.top - gap, bottom: b.bottom + gap }));
    const meets = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
    const mx = (mark.left + mark.right) / 2, my = (mark.top + mark.bottom) / 2;
    for (let height = Math.floor((target.bottom - target.top) * 0.8); height >= LEAST_HAND; height--) {
      const w = height * HAND_WIDE;
      for (const [way, left, top] of [["under", mx - w / 2, mark.bottom + gap], ["right", mark.right + gap, my - height / 2], ["left", mark.left - gap - w, my - height / 2]]) {
        const box = { left, top, right: left + w, bottom: top + height };
        if (insideShape(box, target, shape, edge, radius) && !off.some((o) => meets(box, o))) return { left: left - target.left, top: top - target.top, height, flip: way === "left", way };
      }
    }
    return null;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { pmWalkKeys, doneColor, doneSvg, litSvg, DONE, YOUNGER_BACK, handPlace, handPlaceIn, insideShape, LEAST_HAND, countSizes, pmPlaySizes, tagSizes, TAG, CAP_LEAST, splitSpaces, wakeSizes, wakeStep, wakeDigit, DASH_WINDOWS, dashBoard, dashKind, dashWindow, dashWords, dashSweater, movieSizes, movieOf, MOVIES, nounsOf, rowsOf, glued, fitting, breaks, STORY_ROWS, unbroken, lineSizes, pmBalloonSizes, pmLineSizes, pmSign, pmBack, pmRing, pmAgainSize, washersAt, PEG, LEAST_FACT, balloonSizes, ROOFS, BALLOON, PULL, ASK_LEAST, RIM, askEms, blanketSizes, readySizes, GROUPS, tableWays, boardSizes, chartSizes, wallSizes, DIGIT, CLOSE, NUMBER_LEAST, roadPlan, dogBoxes, KERB, TUCK, FLYING, scaleToday, sizeSteps, sizesAcross, sizesDown, keysClear, wholePieces, STREET, ADVENTURES, INSIDE, PIECES, FRAME, FEET, KEY_LEAST, KEY_SMALL };
  if (typeof window === "undefined") return;   // the tests read the sums above and stop here

  const G = window.GamesCore, ART = window.TTG_LOOK_ART, BODY = document.body, ROOT = document.documentElement;
  if (window.DogArt) window.DogArt.symbols = ART.clearer(window.DogArt.symbols);   // dog-art.js is before this in the page, and app.js, which draws with it, is after
  BODY.classList.add("app-look");
  let now = null;   // the walk or the side adventure on screen, for keepsPictureRow

  /** A drawing's holder: hidden from screen readers, and `html` is always one of look-art.js's own strings. */
  function drawing(cls, html) {
    const n = document.createElement("div");
    n.className = cls;
    n.setAttribute("aria-hidden", "true");
    if (html) n.innerHTML = html;
    return n;
  }

  /** The parts of the window a notch, the clock, or the home line covers, in px: the padding look.css gives `probe` (--safe-t and so on). */
  function safeAreas(probe) {
    const s = getComputedStyle(probe), px = (v) => parseFloat(v) || 0;
    return { t: px(s.paddingTop), r: px(s.paddingRight), b: px(s.paddingBottom), l: px(s.paddingLeft) };
  }

  /** Tells the app which color to show behind the page, where the page ends or bounces: a street's light, or "" for every other screen. */
  function tellApp(light) {
    try { window.webkit.messageHandlers.backdrop.postMessage(light); } catch (e) { /* a browser, in the checks: there is no app behind the page */ }
  }

  /**
   * Paints the whole page as a street in this light: `cls` is the class look.css knows the screen by. Returns what takes
   * it all away again, which a screen's cleanup calls.
   */
  function paint(cls, light) {
    BODY.classList.add(cls);
    BODY.dataset.light = light;
    ROOT.style.overscrollBehavior = "none";   // the sky is over the page and the grass under it: past either is the wrong one
    tellApp(light);
    return () => { BODY.classList.remove(cls); delete BODY.dataset.light; ROOT.style.removeProperty("overscroll-behavior"); tellApp(""); };
  }

  const LIGHT = "noon";   // every screen but a walk is always in the middle of the day

  /** A span, for the parts of a link. A drawing's is hidden from screen readers. */
  function span(cls, what, drawn) {
    const n = document.createElement("span");
    n.className = cls;
    if (drawn) { n.setAttribute("aria-hidden", "true"); n.innerHTML = what; } else if (what) n.textContent = what;
    return n;
  }

  /** Puts words in a node with the numbers in the face the keys have: the other face draws a nought with a line through it. */
  function figured(node, text) {
    node.replaceChildren(...text.split(/(\d+)/).filter(Boolean).map((part) => (/^\d/.test(part) ? span("look-d", part) : part)));
    return node;
  }

  /** The sign with this heading on it, on its two posts. */
  function signFor(heading) {
    const sign = document.createElement("div");
    sign.className = "look-sign";
    sign.append(heading, drawing("look-post"), drawing("look-post"));
    return sign;
  }

  /** Makes a link a round button with its drawing, and its own words on a tag under it. */
  function round(link, art) {
    const words = span("look-tag", link.textContent);
    link.className = "look-corner";
    link.replaceChildren(span("look-round", art, true), words);
    return link;
  }

  /** A copy of the dog's drawing cut to his face, for a round button or the bar. `without` is more to leave out of it. */
  function faceOf(leo, box, without = "") {
    const copy = leo.cloneNode(true);
    copy.removeAttribute("style");
    copy.setAttribute("viewBox", box);
    copy.querySelectorAll(".halo, .spark, .board, .basket, .leo-balloon, .gust-ride" + without).forEach((n) => n.remove());
    return copy;
  }

  /**
   * The top row of a page with no top bar: the link `back` as a round button, then the h1 on the sign. A page may add a
   * small tag on the sign's top edge (`tag`), a line under the heading (`line`, a node), and another round button at the
   * other end (`more`, made by the caller with round).
   */
  function topRow(heading, back, { tag, line, more } = {}) {
    const head = document.createElement("div"), sign = signFor(heading);
    head.className = "look-head";
    round(back, ART.back);
    if (tag) heading.before(span("look-tag look-side", tag));
    if (line) heading.after(line);
    head.append(back, sign, ...(more ? [more] : []));
    return head;
  }

  /**
   * A page with no top bar and no footer, on the street's sky: `head` is its top row, the link `back` as a round button
   * and the h1 on the sign. Call `up` once the page is up, and `leave` as it goes. The rows of links in the card
   * (look-grown) are painted as keys. `also` is what topRow may add to the sign and the row: a tag is for a page whose name
   * does not say which operation it is for. `also.younger` makes it Plus and Minus's Grown-ups (youngerTitled, below):
   * { calm }, its Less motion row.
   */
  function titled(heading, back, also) {
    if (also && also.younger) return youngerTitled(heading, back, also.younger);
    const head = topRow(heading, back, also);
    let unpaint = null;
    return {
      head,
      up() { unpaint = paint("look-page", LIGHT); BODY.classList.add("look-titled"); },
      leave() { BODY.classList.remove("look-titled"); unpaint(); }
    };
  }

  /**
   * Home: the street Leo walks, close up, with the sign a walk has and a house for each side. app.js makes the links, the
   * words, and Leo, and says where each goes; here they are put on the street.
   *   heading    the h1, for the sign
   *   houses     [{ link, fact, name, note, picture }]: the link with its name for a screen reader on it, and what to draw
   *   diploma, chart, grownups   links with their words in them
   *   leo        his drawing, in the child's coat and level; road (w) the walk's own road, `w` units wide; things the
   *              ball and the bone on it
   * The order in the page is the order it is read and tabbed in: the sign, the houses, the two round buttons, Grown-ups.
   * Nothing on it moves. Returns the nodes for show(), `up` to call once they are in the page, and `leave`.
   */
  function home({ heading, houses, diploma, chart, grownups, leo, road, things }) {
    const street = document.createElement("div"), air = document.createElement("div"), sign = signFor(heading);
    street.className = "look-street";
    air.className = "look-air";
    const list = listOf("look-houses", houses.map((house, i) => {
      const wall = span("look-wall"), plate = span("look-plate look-press"), roof = span("look-roof"), step = span("look-doorstep", "", true);
      house.link.className = "look-house";
      roof.innerHTML = ART.home.roof;
      roof.setAttribute("aria-hidden", "true");   // the link's own name says the fact, in words
      // The fact is words, or (the Fractions house, Issue #358) a node: a fraction stacked.
      const fact = span("look-fact", typeof house.fact === "string" ? house.fact : "");
      if (typeof house.fact !== "string") fact.append(house.fact);
      roof.append(fact);
      plate.append(span("look-name", house.name), span("look-note", house.note));
      step.append(span("look-window", ART.home.window, true), span("look-door", ART.home.door, true), span("look-window", ART.home.window, true));
      wall.append(plate, house.picture, step);
      house.link.append(roof, wall);
      return [drawing("look-tree", ART.tree), ...(i ? [drawing("look-fence", ART.fence)] : []), ...(i === houses.length - 1 ? [drawing("look-tree look-last", ART.tree)] : []), house.link];
    }));
    list.style.setProperty("--look-n", String(houses.length));
    list.classList.toggle("look-even", houses.length % 2 === 0);
    air.append(drawing("look-far", ART.hills(LIGHT)), sign, list);
    round(diploma, ART.medal);
    round(chart, ART.grid);
    const ground = drawing("look-road", '<svg viewBox="0 172 3000 68" preserveAspectRatio="xMinYMin slice" focusable="false">' + road(3000) + things + "</svg>");
    ground.append(leo);
    leo.classList.add("look-leo");
    grownups.className = "look-press";
    const lawn = document.createElement("div");
    lawn.className = "look-lawn";
    lawn.append(drawing("look-scallop", ART.grassEdge), drawing("look-tuft look-tuft-l", ART.flowers), drawing("look-tuft look-tuft-r", ART.flowers), drawing("look-bush look-bush-l", ART.bush), drawing("look-bush look-bush-r", ART.bush), grownups);
    street.append(air, diploma, chart, ground, lawn);

    let watch = null, unpaint = null;
    /**
     * How much room each house's name has on its plate: the most it spills over (px, none when it fits) and the least share of
     * its room it takes. The ink is measured, not the box: a word does not wrap, so a name wider than its plate runs out of it.
     */
    function nameRoom() {
      let short = 0, ratio = Infinity;
      for (const plate of list.querySelectorAll(".look-plate")) {
        const edge = parseFloat(getComputedStyle(plate).borderLeftWidth) + 2;
        const room = plate.getBoundingClientRect().width - 2 * edge;
        const r = document.createRange();
        r.selectNodeContents(plate.querySelector(".look-name"));
        const ink = r.getBoundingClientRect().width;
        short = Math.max(short, ink - room);
        ratio = Math.min(ratio, room / ink);
      }
      return { short, ratio };
    }

    /**
     * Four houses in one row (the owner's pick A2, Issue #358): "Fractions" is the longest word on the row and cannot wrap, so
     * at the look's size it is wider than an iPhone's house. First all four are made a quarter of the row and their names are
     * sized alike to fit, to no less than 13 px and four fifths of the look's size (so large text stays large). Where that is not
     * enough (an iPhone SE, larger text on an iPhone), the houses widen by the shortfall instead, all alike, and the row slides.
     * Three houses are as ever. Starts from the look's own sizes each time, so the answer follows the window and the text size.
     */
    function fitNames() {
      list.classList.remove("look-four", "look-fitted", "look-wider");
      list.style.removeProperty("--look-name-fit");
      list.style.removeProperty("--look-house-min");
      if (houses.length < 4) return;
      list.classList.add("look-four");
      if (nameRoom().short <= 0) return;
      // A plate is as wide as its words, so it narrows as the names shrink: the size is found in half-pixel steps, measured
      // each time, not worked out once from a ratio.
      const look = parseFloat(getComputedStyle(list.querySelector(".look-name")).fontSize), least = Math.max(13, 0.8 * look);
      list.classList.add("look-fitted");
      for (let size = Math.floor(look * nameRoom().ratio * 2) / 2; size >= least; size -= 0.5) {
        list.style.setProperty("--look-name-fit", size + "px");
        if (nameRoom().short <= 0) return;
      }
      // Too small: the names keep the look's size (held, since it grows with a house's width), and the houses widen instead.
      list.style.setProperty("--look-name-fit", look + "px");
      list.classList.remove("look-four");
      list.classList.add("look-wider");
      // A house's padding grows with it, so a house wider by the shortfall gives its plate a little less than that: widen and
      // measure again, a few times at most, until the name fits.
      let want = list.querySelector(".look-house").getBoundingClientRect().width;
      for (let i = 0; i < 4; i++) {
        const { short } = nameRoom();
        if (short <= 0) break;
        want = Math.ceil(want + short / 0.9 + 1);
        list.style.setProperty("--look-house-min", want + "px");
      }
    }

    /** The row laid out again, and a house in the keyboard's focus brought back to the middle. */
    function again() {
      center();
      if (list.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: "nearest", inline: "center" });
    }

    const PEEK = 16;   // px of the next house that must show at each side of a row that slides, so it reads as one that slides

    /** Where the houses do not all fit, start with the middle one in the middle, so the houses beside it show at both edges. */
    function center() {
      fitNames();
      const first = list.firstChild.getBoundingClientRect(), last = list.lastChild.getBoundingClientRect(), edges = getComputedStyle(list);
      const room = list.clientWidth - parseFloat(edges.paddingLeft) - parseFloat(edges.paddingRight);
      const slides = last.right - first.left > room + 1;
      list.classList.toggle("look-slides", slides);
      list.scrollLeft = (list.scrollWidth - list.clientWidth) / 2;
      // Four houses have two in the middle. Where the two cannot both be whole with a little of the next house showing at
      // each side, the row starts on the first of them instead, whole and in the middle, so a child never meets two halves.
      const kids = [...list.children], a = Math.floor((kids.length - 1) / 2), z = Math.ceil((kids.length - 1) / 2);
      if (slides && a !== z) {
        const at = (n) => n.getBoundingClientRect(), pair = at(kids[z]).right - at(kids[a]).left;
        if (pair + 2 * PEEK > list.clientWidth) list.scrollLeft += (at(kids[a]).left + at(kids[a]).right) / 2 - (at(list).left + at(list).right) / 2;
      }
    }
    // A browser thinks a house is in view when a part of it is, so the keyboard's house is brought to the middle here. Only
    // the keyboard's: a tap on a house at the edge must not move it from under the finger.
    list.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) e.target.scrollIntoView({ block: "nearest", inline: "center" }); });
    return {
      nodes: [street],
      up() {
        unpaint = paint("look-home", LIGHT);
        // The window turning and the text size change what fits, and no one event tells of both. A house in the keyboard's
        // focus is then brought back to the middle.
        watch = new ResizeObserver(again);
        watch.observe(list);
        for (const item of list.children) watch.observe(item);
        center();
        // The names are fitted by measuring their letters (fitNames): letters that arrive later are measured again.
        if (document.fonts) document.fonts.addEventListener("loadingdone", again);
      },
      leave() { if (document.fonts) document.fonts.removeEventListener("loadingdone", again); watch.disconnect(); unpaint(); }
    };
  }

  /**
   * A list, of the nodes in each of its items. With no markers it loses its role in Safari with VoiceOver unless it says so.
   */
  function listOf(cls, items) {
    const ul = document.createElement("ul");
    ul.className = cls;
    ul.setAttribute("role", "list");
    ul.append(...items.map((item) => { const li = document.createElement("li"); li.append(...[].concat(item)); return li; }));
    return ul;
  }

  /**
   * A page of Times tables or Division (plans/284-app-look.md, step 4): Choose, Your tables, Practice, or Play a game.
   * app.js makes the links, with their spoken names on them, and says what each shows and which is next (its section "The
   * app's own pages for Times tables and Division"); here they become keys.
   *   page       "choose", "pick" (Your tables), "practice" or "play"
   *   house      "mul" or "div": whose house stands in the middle, and the color of a picked table
   *   heading, tag, line   for the sign: the h1, "Times tables" or "Division" where nothing else says so (else ""), and its words
   *   back, settings       the links at its two ends; `settings` is null on a page without it
   *   leo, road  his drawing, with his coat and level on it; the walk's own road, `w` units wide
   *   groups     [{ heading, keys }] in the order they are read: the h2 with its id for the small sign over them, or none
   *     a key    { id, link, name, lines, picture, next, arrow, off }: `next` is the page's one yellow key, and `arrow` whether
   *              an arrow says so (its words do where not); `off`, it cannot be pressed yet. Why not is in its spoken name
   *              always, and is shown on the key's own lines on Choose and Practice. Done's and Play's games' `lines` are
   *              empty, and for them the reason is the sign's line.
   *              The tables' key also has `bars`, [{ table, percent }] for up to four, or `count` ("7 tables"), and `change`.
   *              Review's has `count`, the number to review, or 0 for a check and no number.
   *   picker     on Your tables alone, { grid, all, said }: the twelve buttons and more (button.table-pick, with
   *              aria-pressed and a .bar), the one for all of them, and the sentence that is only heard
   *   lines      on Your tables alone: every line its sign can show, `line` among them, so that it has room for the longest
   *   body, foot what goes on the grass before the groups, and after them
   *   fit        a younger page's own last step of laying out (younger, below), called with the page each time it is laid out
   * A group marked `road` stands on the road, as Choose's walk does, and a group's `id` names its list; on the Plus and
   * Minus side the road has no ball.
   * Returns the nodes for show(), `up` to call once they are in the page, `leave`, and `picked(line, key)` for Your tables:
   * a table was pressed, so the sign has this line, and Done is this now. Nothing is laid out again for it, since a key
   * must not move under the finger that is pressing them.
   *
   * All four are one street: the sign and the round buttons, the houses, the road with Leo, and the grass with the keys. The
   * page is laid out the way the window's shape asks for (look.css), and gives way only where its words do not fit, which
   * is measured: no media query sees the app's text size. What was settled on is on the page:
   *   data-fit    "usual"; "tight", where the walk's key has a long name; "stacked", one key to a row; "stacked one", the
   *               games one to a row as well
   *   data-head   the sign "beside" the round buttons, or "under" them
   */
  function tables({ page: which, house, heading, tag, line, back, settings, leo, road: path, groups = [], picker, lines, body = [], foot = [], fit = null }) {
    const page = document.createElement("div"), scene = document.createElement("div"), lane = document.createElement("div"), lawn = document.createElement("div"), words = document.createElement("p");
    page.className = "look-tables";
    Object.assign(page.dataset, { page: which, house });
    words.className = "look-line";
    onSign(line);
    if (settings) round(settings, ART.gear);
    const head = topRow(heading, back, { tag, line: words, more: settings }), sign = head.querySelector(".look-sign");

    lane.className = "look-lane";
    lane.append(roadFor(path, leo, which !== "choose" && house !== "pm"));   // on Choose the walk's key has the ball's place; the younger road has none
    scene.className = "look-scene";
    scene.append(drawing("look-far", ART.hills(LIGHT)), head, drawing("look-yards", ART.yards(house)), lane);
    lawn.className = "look-lawn";
    lawn.append(drawing("look-scallop", ART.grassEdge), drawing("look-tuft look-tuft-l", ART.flowers), drawing("look-tuft look-tuft-r", ART.flowers), drawing("look-bush look-bush-l", ART.bush), drawing("look-bush look-bush-r", ART.bush));
    page.append(scene, lawn);

    /** Says a line on the sign. The others it can say stay there unseen, in the same place, so that the sign is as big for each. */
    function onSign(now) {
      if (!lines) return figured(words, now);
      words.replaceChildren(...lines.map((text) => figured(span(text === now ? "look-said" : "look-said look-unsaid"), text)));
    }
    /** The picked tables on the key to Your tables: each with its own bar, or how many there are. */
    function owned(key) {
      const all = span("look-owned");
      if (!key.bars.length) all.append(span("look-own", key.count));
      for (const { table, percent } of key.bars) {
        const one = span("look-own", String(table)), bar = span("bar", "<i></i>", true);
        bar.firstChild.style.width = percent + "%";
        one.append(bar);
        all.append(one);
      }
      return all;
    }
    /** Draws a key, or draws it again: its picture, its words, and the arrow. */
    function draw(key) {
      const a = key.link, shown = [], says = span("look-label");
      a.className = "look-press look-key";
      a.dataset.key = key.id;
      a.classList.toggle("look-next", key.next);
      a.classList.toggle("look-off", key.off);
      if (key.picture || key.id === "review") {
        const pics = span("look-pics");
        if (key.picture) pics.append(key.picture);
        else pics.append(span("look-count", key.count ? String(key.count) : ART.check, true));   // its spoken name says it in words
        shown.push(pics);
      }
      says.append(span("look-name", key.name), ...(key.change ? [] : key.lines.map((text) => figured(span("look-note"), text))));
      shown.push(says);
      if (key.change) shown.push(owned(key), span("look-change", key.change));
      if (key.arrow) shown.push(span("look-go", ART.map.arrow, true));
      a.replaceChildren(...shown);
      return a;
    }

    lawn.append(...body);
    if (picker) {
      // A check on one of these means picked, so the tick of a learned table is not drawn. It is still in the spoken name.
      for (const b of picker.grid.children) { b.classList.remove("learned"); b.classList.add("look-press"); b.append(span("look-check", ART.picked, true)); }
      picker.all.className = "look-press look-key look-all";
      lawn.append(picker.grid, picker.all, picker.said);
    }
    for (const group of groups) {
      const keys = group.keys.map(draw);
      if (which === "choose" && group.keys[0].id === "walk") { lane.append(keys[0]); continue; }   // on the road, beside Leo
      if (keys.length === 1) { (group.road ? lane : lawn).append(keys[0]); continue; }
      const list = listOf("look-keys", keys);
      list.dataset.n = String(keys.length);
      if (group.id) list.id = group.id;
      if (group.road) { lane.append(list); continue; }
      if (!group.heading) { lawn.append(list); continue; }
      const bed = document.createElement("div"), over = document.createElement("div");
      bed.className = "look-bed";
      over.className = "look-small";
      over.append(group.heading, drawing("look-peg"), drawing("look-peg"));
      list.setAttribute("aria-labelledby", group.heading.id);
      bed.append(over, list);
      lawn.append(bed);
    }
    lawn.append(...foot);

    // ---------- what fits ----------
    const ruler = drawing("look-ruler");   // as big as the window, less what the device covers, and with a letter in it
    ruler.append(span("", "", true));
    let watch = null, unpaint = null;
    /** Whether these words are inside what holds them, `air` px from its sides. Across it is the letters that count, and down the line they are on. */
    function inside(n, holder, air) {
      const letters = document.createRange();
      letters.selectNodeContents(n.querySelector(".look-called") || n);   // the rest of that heading is heard and not shown (before, below)
      const w = letters.getBoundingClientRect(), own = n.getBoundingClientRect(), b = holder.getBoundingClientRect(), edge = holder === n ? 0 : 3;
      return w.left >= b.left + air && w.right <= b.right - air && own.top >= b.top + edge && own.bottom <= b.bottom - edge;
    }
    /** Whether the sign has its words, clear of the round buttons, in no more than four lines and one line for its name where it can. */
    function signFits() {
      const b = sign.getBoundingClientRect(), left = back.getBoundingClientRect(), right = settings && settings.getBoundingClientRect();
      const clear = page.dataset.head === "under" || (left.right <= b.left && (!right || right.left >= b.right));
      return clear && left.left >= 0 && (right || b).right <= window.innerWidth && inside(heading, sign, 5) && (!words.textContent || inside(words, sign, 5)) &&   // a younger sign has no line
        words.offsetHeight <= 4.2 * parseFloat(getComputedStyle(words).fontSize);
    }
    /** A long dog's name runs on under the arrow before it runs out of its key. */
    const clearOfArrow = (go) => { const said = document.createRange(); said.selectNodeContents(go.parentNode.querySelector(".look-label")); const w = said.getBoundingClientRect(), b = go.getBoundingClientRect(); return w.right <= b.left || w.bottom <= b.top; };
    /** A name or a note in more than two lines is a column of single words: a whole row is easier to read. */
    const twoLines = (n) => n.offsetHeight <= 2.5 * parseFloat(getComputedStyle(n).lineHeight);
    /** Whether these buttons are side by side: where the words are too big for that each has a row of its own. */
    const sameRow = (pair) => [...pair.children].every((n) => n.offsetTop < pair.firstChild.offsetTop + pair.firstChild.offsetHeight / 2);
    // A row app.js has hidden (Tag Shuffle's hard rows in easy mode, Issue #320) is not on the page: its keys measure nothing,
    // and would make every layout fail.
    const shown = (n) => !n.closest("[hidden]");
    const keysFit = () => (page.dataset.fit.startsWith("stacked") || [...page.querySelectorAll(".look-name, .look-note")].every(twoLines)) && [...page.querySelectorAll(".look-label ~ .look-go")].every(clearOfArrow) && [...page.querySelectorAll(".look-key, .table-pick")].filter(shown).every((key) => [...key.querySelectorAll(".look-name, .look-note, .look-own, .look-change, .look-go, .num > span:first-child")].every((n) => inside(n, key, key.parentNode === lane ? 10 : 5))) &&
      [...page.querySelectorAll(".look-small h2, .look-corner .look-tag")].every((n) => inside(n, n.closest(".look-small") || n, 1)) &&
      [...page.querySelectorAll(".look-pair")].every((pair) => sameRow(pair) || page.dataset.fit.startsWith("stacked"));

    function layOut() {
      const y = window.scrollY, set = (fit, over) => Object.assign(page.dataset, { fit, head: over });
      page.removeAttribute("data-long");
      const usual = ["usual", "tight"].some((fit) => { set(fit, "beside"); return signFits() && keysFit(); });
      if (!usual) {
        for (const over of ["beside", "under"]) { set("stacked", over); if (signFits()) break; }
        if (!keysFit()) page.dataset.fit = "stacked one";
      }
      if (fit) fit(page);
      // A page that runs past the window's foot is told so, and look.css gives its scene less room where that brings Start up.
      page.toggleAttribute("data-long", page.offsetHeight > window.innerHeight + 1);
      // Tag Shuffle's two tags hang between the sign and the sidewalk, as big as the room there lets them be (look.css caps it),
      // and not at all where that is less than a cap's least size: the easy page's street is not made taller for them.
      const hangs = page.querySelector(".look-hangtag");
      if (hangs) {
        page.style.removeProperty("--look-hang");
        const room = hangs.getBoundingClientRect().bottom - head.getBoundingClientRect().bottom - 8;
        const wide = Math.floor(room * 148 / 180);   // a tag is 148 across and 180 tall
        page.style.setProperty("--look-hang", (wide * TAG.cap / TAG.hitW >= CAP_LEAST ? wide : 0) + "px");   // its cap (124 of 148) under a cap's least size: none at all
      }
      // The sign's posts stand in the gaps beside the middle house, wherever the sign is.
      page.style.setProperty("--look-mid", page.getBoundingClientRect().width / 2 - sign.getBoundingClientRect().left + "px");
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });   // the page was shorter for a moment
    }

    return {
      nodes: [page],
      picked(now, key) { onSign(now); draw(key); },
      /** Lays the page out again, for a page whose rows app.js shows or hides (Tag Shuffle's page before, Issue #320). */
      again() { if (watch) layOut(); },
      up() {
        unpaint = paint("look-choices", LIGHT);
        BODY.append(ruler);
        layOut();
        // The window turning, what the device covers, and the text size all change what fits, and no one event tells of all three.
        watch = new ResizeObserver(layOut);
        watch.observe(ruler);
        watch.observe(ruler.firstChild);
        if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (watch) layOut(); });
      },
      leave() { watch.disconnect(); watch = null; ruler.remove(); unpaint(); }
    };
  }

  /**
   * The page before a round: how long, how fast or which level, the switches, and Start. It is also the page that says a
   * game cannot start, and why. It is a page of tables (above): the same sign, street and road, here with Leo in the middle.
   * app.js makes everything on it, and the choices and switches go on working as they do on the website.
   *   game       the game's short name, for look.css: "balloon" has balloons tied at the two sides of the road
   *   house, heading, line, back, leo, road   as for tables. The part of the heading after the game's name, the tables in
   *              words, is heard and not shown, because the line under it says it
   *   lead       how to play, or null. On Balloon pop's page it is heard and not shown: that game's round says it on its sign
   *   card       the card the website shows, with its settings, its lines, and its row of buttons. Its parts are moved out of it
   *   hung       Tag Shuffle's two tags hung at the sides of the road, as [left face, right face] (ART.hung), or nothing
   * What a child presses is a key with the ink edge underneath, and what they only read is on paper with none.
   */
  function before({ game, house, heading, line, back, leo, road, lead, card, hung }) {
    const body = [];
    let paper = null;   // lines that follow each other are on one piece of paper
    if (lead) { lead.className = game === "balloon" ? "sr-only" : "look-paper"; body.push(lead); }
    for (const part of [...card.children]) {
      if (part.tagName === "P") {
        if (!paper) { paper = document.createElement("div"); paper.className = "look-paper"; body.push(paper); }
        paper.append(part);
        continue;
      }
      paper = null;
      if (part.classList.contains("settings")) part.querySelectorAll(".switch-row").forEach((row) => (row.querySelector(".choice-group") ? choiceKeys(row) : switchKey(row)));
      else goKeys(part);
      body.push(part);
    }
    const page = tables({ page: "before", house, heading, line, back, leo, road, body });
    page.nodes[0].dataset.game = game;
    if (game === "balloon") page.nodes[0].querySelector(".look-scene").append(drawing("look-tied look-tied-l", ART.balloons[0]), drawing("look-tied look-tied-r", ART.balloons[1]));
    if (hung) page.nodes[0].querySelector(".look-scene").append(drawing("look-tied look-tied-l look-hangtag", ART.hung(hung[0])), drawing("look-tied look-tied-r look-hangtag", ART.hung(hung[1])));
    return page;
  }

  /**
   * A row of choices becomes a small sign and, under it, a key for each choice. The picked one has the side's color and a check.
   * A key app.js marks with data-picture is Tag Shuffle's: it shows that cap (ART.cap) and no words, and keeps its words as its
   * name for a screen reader; one marked data-ask (Surprise me) has a cream disc with a question mark before its words.
   */
  /**
   * A row of choices becomes the look's Choice: its keys are keys with a check at the corner, the picked one painted.
   * With `keep` (the younger level keys, task 3.4 of plans/329-pm-look-and-games.md), a key keeps its own node and
   * everything in it (its drawing and number), and only gains the classes and the check; the row needs no small sign.
   * Either way the keys stay app.js's radios, so their aria-checked and roving Tab are untouched.
   */
  function choiceKeys(row, { keep = false } = {}) {
    row.classList.add("look-choose");
    if (keep) {
      for (const key of row.querySelectorAll(".choice-pill")) {
        key.classList.add("look-press", "look-key");
        if (!key.querySelector(".look-check")) key.append(span("look-check", ART.picked, true));
      }
      return;
    }
    row.querySelector(".text").append(drawing("look-peg"), drawing("look-peg"));
    for (const key of row.querySelectorAll(".choice-pill")) {
      const words = key.textContent, cap = key.dataset.picture ? ART.cap(key.dataset.picture) : "", check = span("look-check", ART.picked, true);
      key.classList.add("look-press", "look-key");
      if (cap) { key.setAttribute("aria-label", words); key.replaceChildren(span("look-keycap", cap, true), check); }
      else key.replaceChildren(...(key.dataset.ask ? [span("look-ask", key.dataset.ask, true)] : []), span("look-name", words), check);
    }
  }

  /**
   * Play's younger keys become the look's keys (task 3.3): each `.choice` in the grid gains look-press, so the look's
   * one key rule paints it, and the grid is laid out by `s`, countSizes' answer. Only the look's copy changes: the keys
   * stay app.js's buttons, with their names, and nothing that has focus is moved. Step 5 places the grid in Play's room.
   */
  function youngerKeys(grid, s) {
    for (const key of grid.querySelectorAll(".choice")) key.classList.add("look-press");
    for (const [name, value] of [["--look-pm-across", String(s.across)], ["--look-key-w", s.keyW + "px"], ["--look-key", s.keyH + "px"], ["--look-key-gap", s.gap + "px"]]) grid.style.setProperty(name, value);
  }

  /** A switch and its words become one key: a tap anywhere on it turns the switch, not only one on its words. */
  function switchKey(row) {
    row.classList.add("look-press", "look-switch");
    row.addEventListener("click", (e) => { if (!e.target.closest(".switch, .text")) row.querySelector(".switch").click(); });   // those two do it by themselves
  }

  /** The row of buttons becomes keys: the main one yellow with the arrow, and the others white beside it. */
  function goKeys(row, arrow = true) {
    row.className = "look-pair";
    for (const a of row.querySelectorAll("a")) {
      const words = a.textContent, main = a.classList.contains("primary");
      a.className = "look-press look-key" + (main ? " look-next" : "");
      a.replaceChildren(span("look-name", words), ...(main && arrow ? [span("look-go", ART.map.arrow, true)] : []));
    }
  }

  /** "Leo grew!": his picture, and beside it, or under it where it is narrow, all it says. */
  function grownCard(grew) {
    const words = document.createElement("div");
    words.className = "look-grew-words";
    words.append(...[...grew.children].slice(1));   // the first is the picture
    grew.append(words);
    grew.classList.add("look-grew");
  }

  /** The road at the foot of a street, `path` wide, with Leo on it (null for none) and the ball. */
  function roadFor(path, leo, ball) {
    const ground = drawing("look-road", '<svg viewBox="0 172 3000 68" preserveAspectRatio="xMinYMin slice" focusable="false">' + path(3000) + "</svg>");
    if (leo) { leo.classList.add("look-leo"); ground.append(leo); }
    if (ball) ground.append(drawing("look-ball", ART.ball));
    return ground;
  }

  /**
   * The page after a round, for every game that ends on the results screen: one white card, with the street and Leo at the
   * page's foot. app.js makes every part and they stay in the order they have on the website, which is the order they are read in.
   *   heading, lead   the title and the line under it. They are the top of the card, and their own sides are drawn as its sides.
   *              Plus and Minus's heading is only heard (class sr-only) and it has no lead (null): the card is then whole by itself
   *   grew       the card that says the dog grew, or null. It is drawn over the others. Leo is in it, big, so he is not on the road as well
   *   card       the stars, the counts, the notes, the facts and the buttons
   *   more       what follows the card, or null. Buttons become keys beside the others in the card, and anything else stays after it
   *   house, road, leo   the side's house, the walk's road, and his drawing
   *   end        after a walk, where it ended, at the page's foot in place of the street: what look.arrived gave (walk, below)
   *   pictures   the card's keys keep their own drawings and names (Plus and Minus): goKeys would put words in them
   * Nothing is measured here: the page is as tall as it has to be, and the street is at its foot.
   */
  function after({ heading, grew, lead, card, more, house, road: path, leo, end, pictures = false }) {
    const page = document.createElement("div");
    page.className = "look-tables";
    Object.assign(page.dataset, { page: "after", house, foot: end ? "place" : "street" });
    const unseen = heading.classList.contains("sr-only");
    if (!unseen) heading.classList.add("look-result");
    if (lead) lead.className = "look-result";
    card.className = "look-result";
    if (unseen && !lead) card.classList.add("look-whole");
    if (!pictures) for (const row of card.querySelectorAll(".actions")) goKeys(row, false);
    const keys = more && more.classList.contains("actions");
    if (keys) { goKeys(more, false); card.querySelector(".look-pair").append(...more.children); }
    if (grew) grownCard(grew);
    page.append(heading, ...(grew ? [grew] : []), ...(lead ? [lead] : []), card, ...(more && !keys ? [more] : []), end ? end.picture : streetFoot(house, path, grew ? null : leo));
    let unpaint = null;
    return {
      nodes: [page],
      up() { unpaint = paint("look-choices", end ? end.light : LIGHT); if (end) BODY.dataset.ground = end.ground; },
      leave() { unpaint(); delete BODY.dataset.ground; }
    };
  }

  /** The foot of a page after a round: the hills, the yards, and the road with Leo on it (null for none) and the ball. */
  function streetFoot(house, path, leo) {
    const foot = drawing("look-scene look-foot"), lane = document.createElement("div"), lawn = drawing("look-lawn");
    lane.className = "look-lane";
    lane.append(roadFor(path, leo, true));
    lawn.append(drawing("look-scallop", ART.grassEdge));
    foot.append(drawing("look-far", ART.hills(LIGHT)), drawing("look-yards", ART.yards(house)), lane, lawn);
    return foot;
  }


  /**
   * Leo's map: one road from the lawn to the hills with a house for each street, the five spots on the lawn, and the later
   * places over the hills (plans/286-leos-map.md). app.js makes the links and the buttons, with their spoken names on
   * them, and says where each goes and what each says; here they are painted and put on the land.
   *   heading, tag, line    for the sign: the h1, "Times tables" or "Division", and what is next
   *   back                  the link back
   *   dog                   { link, leo }: the link to the dog's page with his level for its words, and his drawing, with his coat and level on it
   *   streets               [{ link, name, stars, next }] in order; `stars` is null until the street is walked
   *   spots                 [{ node, id, name, pic, house, closed, done }]: `house` is the one the child built, to stand in the picture
   *   places                [{ node, name, scene, closed, next }]: `closed` is whose it is, "for a Pup", or ""
   *   park                  the art ids of the dogs who wait there
   *   answers               every sentence a closed thing here can answer with, so the sign has room for the longest
   *   scene, end            for a later place's own map (step 2 of plans/284-app-look.md): its scene, whose land it is, and what
   *                         its road ends at: { name, said }, the words on that sign and the sentence read there. Such a map
   *                         has no spots and no places, and `park` is who was met there
   *   younger               null, or Plus and Minus's map (task 8.1 of plans/329-pm-look-and-games.md, question 10 B and the
   *                         drawings of task 8.0): the same road, a number on each plate in place of a name, a tick over a walked
   *                         house in place of stars, and no word anywhere but the round arrow's tag. { level, go, hint, corner,
   *                         here, at }:
   *       level   the level row (app.js pmLevelRow), put in the sign, which is read only: Leo, a paw print for each walk, the
   *               facts bar. The sign's own tag and line are not drawn, and its heading is only heard
   *       go      { link, leo } the one yellow key, on the lawn, named by app.js: Leo and the arrow. Null where the plate is not
   *       hint    { link, frame, num } the small white key beside it, or null where the level 10 hint does not apply
   *       corner  the picture in the right corner's round button (a place's way back to Leo's map), or null: Leo's map has no
   *               dog's page on this side, so that corner holds no link at all (`dog.link` is null then)
   *       here    whether the next walk is on this map's own road. If it is not, Leo stands under the key of the place the go
   *               key walks to (`at`, its index in `places`) in place of at a house
   *       A place's `closed` is only whether it is closed, and its `name` is not drawn: the key is the place's picture, and a
   *       closed one holds the padlock on a white badge. The go key and the hint come straight after the sign in the order the
   *       page is read and tabbed in, and are laid on the lawn by look.css. A closed place that is asked is rung and shaken as
   *       the older map's is, but nothing is written on the sign: app.js says its sentence through the live region.
   * The order in the page is the order it is read and tabbed in: Back, the sign, the dog, the streets, the spots, the
   * places. look.css puts the places at the top. A later place's end is after its streets, in the same list. Returns the nodes for show(), `up` to call once they are in the page,
   * `leave`, and `tell(node, says, streets)`: a closed thing was asked, and its answer goes on the sign.
   */
  function map({ heading, tag, line, back, dog, streets, spots = [], places = [], park, answers = [], scene = "", end = null, younger = null }) {
    const LAND = ART.lands[scene] || null, flying = scene === "sky", Y = Boolean(younger);
    const page = document.createElement("div"), land = document.createElement("div"), lawn = document.createElement("div"), far = document.createElement("div");
    const words = document.createElement("p"), way = drawing("look-way"), crowd = LAND ? null : drawing("look-crowd", ART.map.park(park)), walker = drawing("look-walker");
    page.className = "look-hood";
    words.className = "look-line";
    words.textContent = line;

    let more = dog.link;
    if (Y && !more) {
      // Leo's map on the younger side has no dog's page to go to: its corner is kept, so the sign stays in the middle, and holds
      // no link at all (a link with no name reached VoiceOver in the drawing), only a round box nobody sees.
      more = document.createElement("div");
      more.className = "look-corner look-empty";
      more.setAttribute("aria-hidden", "true");
      more.append(span("look-round", "", true));
    } else {
      round(dog.link, "");
      const face = dog.link.querySelector(".look-round");
      if (Y) {
        // A place's way back to Leo's map: the folded map, named by app.js and heard as "Leo's map". It has no tag on this side.
        face.append(younger.corner);
        dog.link.querySelector(".look-tag").remove();
      } else {
        face.classList.add("look-dogface");
        Object.assign(face.dataset, { coat: dog.leo.dataset.coat, level: dog.leo.dataset.level });
        // A Top Dog's crown is over his head, so his picture starts higher.
        face.append(faceOf(dog.leo.firstChild, dog.leo.dataset.level === "4" ? "54 -8 46 54" : "54 2 46 46"));
      }
    }
    const head = topRow(heading, back, { tag, line: words, more }), sign = head.querySelector(".look-sign");
    if (Y) {
      // The heading is heard and not seen, and so are the sign's tag and line, which the layout below measures to choose where the
      // sign goes (beside the corners or under them), so they are kept as one space each and hidden by look.css. The sign holds the
      // level row instead, after the heading: read only, so it is no key.
      heading.classList.add("sr-only");
      for (const n of sign.querySelectorAll(".look-side, .look-line")) n.setAttribute("aria-hidden", "true");
      words.after(younger.level);
    }

    const GO = () => span("look-go", ART.map.arrow, true), LOCK = () => span("look-lock", ART.map.lock, true);
    const stops = streets.map((street, i) => {
      const pic = span("look-stop-pic", (LAND ? LAND.stop : ART.map.house)(i), true), plate = span("look-press look-nameplate", "");
      // The older side's stars are, on the younger side, one tick: done, as a right answer and a found card are in the look.
      if (street.stars !== null) pic.append(span("look-tag look-won", Y ? PM_TICK : [0, 1, 2].map((n) => ART.map.star(n < street.stars)).join(""), true));
      // The younger side's plates are white keys with a numeral (street.name): none is yellow, since the go key is the page's one
      // yellow thing, and none has the arrow. The house up next is still `look-here`, for Leo.
      plate.append(span("look-name", street.name), ...(street.next && !Y ? [GO()] : []));
      plate.classList.toggle("look-next", street.next && !Y);
      pic.classList.toggle("look-here", street.next);
      street.link.className = "look-stop";
      street.link.replaceChildren(pic, plate);
      return { link: street.link, plate, pic, won: pic.querySelector(".look-won"), next: street.next };
    });
    // Where a place's road ends is to read and not to press, so its name is on a sign with two posts and no ink edge under it.
    // What is read there has that name in it, with who waits, so the sign itself is not read again.
    let last = null;
    if (end) {
      const pic = span("look-stop-pic", LAND.end(park), true), plate = span("look-nameplate look-endplate", ""), name = span("look-name", end.name), stop = document.createElement("div");
      stop.className = "look-stop";
      plate.setAttribute("aria-hidden", "true");
      plate.append(name);
      stop.append(pic, plate, span("sr-only", end.said));
      last = { plate, pic, stop };
    }
    const road = listOf("look-stops", [...streets.map((street) => street.link), ...(last ? [last.stop] : [])]);
    road.style.setProperty("--look-n", String(streets.length));
    [...road.children].forEach((li, i) => { li.style.setProperty("--look-i", String(i)); li.classList.toggle("look-odd", i % 2 === 1); });
    if (last) road.lastChild.className = "look-end";
    walker.append(dog.leo);
    if (flying) walker.dataset.scene = scene;   // app.css draws the balloon he is in
    land.className = "look-land";
    land.append(way, ...(crowd ? [crowd] : []), road, walker);

    for (const spot of spots) {
      const pic = span(spot.closed ? "look-spotpic look-closed" : "look-spotpic look-round", ART.map.spot(spot.id, spot.pic), true);
      if (spot.house) pic.firstChild.append(spot.house);
      spot.node.className = "look-spot";
      spot.node.replaceChildren(pic, ...(spot.closed ? [LOCK()] : spot.done ? [span("look-ribbon", ART.map.ribbon, true)] : []), span("look-tag", spot.name));
    }
    lawn.className = "look-lawn";
    if (LAND) {
      // The walk's own ground, or under a ride the land far below.
      const { edge, tuft } = ART.scenes[scene].ground;
      page.dataset.land = scene;
      lawn.append(...(LAND.below ? [drawing("look-below", LAND.below())] : [drawing("look-scallop", edge), drawing("look-tuft look-tuft-l", tuft), drawing("look-tuft look-tuft-r", tuft)]));
    } else lawn.append(drawing("look-scallop", ART.grassEdge), ...(Y ? [] : [listOf("look-spots", spots.map((spot) => spot.node))]));
    // The younger side's keys: the go key, then the hint, on the lawn. They are put in the lawn, which is put straight after the sign in
    // the page's order (below), so they are read and tabbed to before the road; look.css puts the lawn at the page's foot.
    if (Y) {
      const keys = document.createElement("div");
      keys.className = "look-pm-keys";
      if (younger.go) {
        younger.go.link.className = "look-press look-next look-gokey";
        younger.go.leo.classList.add("look-gokey-leo");
        younger.go.link.replaceChildren(younger.go.leo, span("look-go", ART.map.arrow, true));
        keys.append(younger.go.link);
      }
      if (younger.hint) {
        const { link, frame, num } = younger.hint;
        link.className = "look-press look-hint";
        link.replaceChildren(span("look-hintframe", "", true), span("look-hintarrow", ART.map.arrow, true), span("look-hintnum", String(num)));
        link.firstChild.append(frame);
        keys.append(link);
      }
      const below = lawn.querySelector(".look-below");
      if (below) below.before(keys); else lawn.append(keys);
    }

    for (const place of places) {
      const whose = span("look-whose", "");
      if (place.closed) whose.append(LOCK(), ...(Y ? [] : [place.closed]));
      place.node.className = "look-placekey " + (place.closed ? "look-closed" : "look-press");
      place.node.classList.toggle("look-next", place.next && !Y);
      // On the younger side the place's own picture is its key, in place of a picture over a name; a closed place's is the look's pale
      // paint, and its padlock is on a white badge in the key's corner, so the picture stays whole and the padlock is read against white.
      if (Y) place.node.replaceChildren(drawing("look-placepic" + (place.closed ? " look-pale" : ""), ART.map.far[place.scene]), ...(place.closed ? [whose] : []));
      else place.node.replaceChildren(span("look-name", place.name), ...(place.closed ? [whose] : place.next ? [GO()] : []));
    }
    far.className = "look-beyond";
    if (LAND) far.append(drawing("look-far", LAND.far()));
    else far.append(drawing("look-far", ART.hills(LIGHT)), listOf("look-places", places.map((place) => [...(Y ? [] : [drawing("look-view" + (place.closed ? " look-pale" : ""), ART.map.far[place.scene])]), place.node])));
    page.append(head, ...(Y ? [lawn, land] : [land, lawn]), far);

    // ---------- where everything goes ----------
    // The app's text size is a font size on <html> that no media query sees, so what fits is measured. Each part of the page
    // is laid out the way the window's shape asks for, and gives way to a longer layout only where its own words do not fit.
    const ruler = drawing("look-ruler");   // as big as the window, less what the device covers, and with a letter in it
    ruler.append(span("", "", true));
    let watch = null, unpaint = null, told = null, ending = 0, arrive = null;
    /** Whether words are whole in these boxes: none runs out of its own, none comes within `air` of its edge, and none is off the page. */
    const whole = (nodes, air = 0) => nodes.every((n) => {
      const box = n.getBoundingClientRect(), within = (c) => { const b = c.getBoundingClientRect(); return b.left >= box.left + air - 0.5 && b.right <= box.right - air + 0.5; };
      return n.scrollWidth <= n.clientWidth + 1 && box.left >= -0.5 && box.right <= window.innerWidth + 0.5 && [...n.children].filter((c) => !c.matches(".look-lock, .look-ribbon")).every(within);
    });
    /** Tries each layout of a part in turn and keeps the first whose words are whole, or else the last. */
    function settle(part, ways, fits) {
      for (const one of ways) { page.dataset[part] = one; if (fits()) return; }
    }
    const boxIn = (frame, n) => { const b = n.getBoundingClientRect(); return { l: b.left - frame.left, t: b.top - frame.top, r: b.right - frame.left, b: b.bottom - frame.top }; };

    function layOut() {
      const W = window.innerWidth, H = window.innerHeight, small = Math.min(W, H) < 600, y = window.scrollY;
      // The window can change while an answer is on the sign. Every size is for the resting line, and the held top row has its
      // height from the last layout, so the answer is put aside while the page is measured.
      const said = words.textContent, held = page.classList.contains("look-answers");
      words.textContent = line;
      page.classList.remove("look-answers");
      const put = (name, px) => page.style.setProperty("--look-" + name, Math.round(px * 100) / 100 + "px");
      put("head-h", 0); put("room", 0);
      const tags = [...head.querySelectorAll(".look-tag")], threeLines = () => words.offsetHeight <= 4.2 * parseFloat(getComputedStyle(words).fontSize);
      // Past three lines the buttons are in the words' way, and the sign's own tag may be wider than the sign.
      const tagClear = () => { const side = boxIn(page.getBoundingClientRect(), tags.find((n) => n.matches(".look-side"))); return [back, dog.link].every((n) => !overlap(side, boxIn(page.getBoundingClientRect(), n))); };
      settle("head", ["beside", "over"], () => whole([...tags, heading, words]) && threeLines() && tagClear());
      settle("places", ["three", "list", "list bare"], () => whole(places.map((place) => place.node), 5));
      settle("spots", ["five", "three", "two"], () => whole(spots.flatMap((spot) => [spot.node, spot.node.lastChild])));
      // A younger place's own map is one column of plates, with the road up the left side, in every window: so the drawings of task 8.0
      // show it, and so the owner picked it. (Its end board has no words and takes no room, so the plates are the only thing to fit.)
      if (Y && last) page.dataset.shape = "side";
      else settle("shape", [...(W > H ? [small ? "row" : "across"] : []), "up", "up close", "side"], () => whole([...stops, ...(last ? [last] : [])].map((stop) => stop.plate), 6));
      // The longest answer grows the sign down over the hills. Room for it is kept from the start, so that it reaches no key
      // and nothing on the page moves when it comes or goes.
      const tall = (text) => { words.textContent = text; return sign.offsetHeight; };
      const most = Math.max(0, ...answers.map(tall)), rest = tall(line);   // last, so that the line is on the sign again
      put("head-h", head.getBoundingClientRect().height);   // to the hundredth: holding it must not move what is under it
      // What is under the sign: the later places' keys, or on a place's own map the near edge of its horizon, where the posts stand.
      const top = sign.getBoundingClientRect().top, keys = places.length ? Math.min(...places.map((place) => place.node.getBoundingClientRect().top)) : far.getBoundingClientRect().bottom - 34;
      const room = Math.max(0, top + Math.max(rest, most) + 8 - keys);   // it moves the keys down by as much
      put("room", room);
      put("posts", Math.max(0, keys + room + 12 - top - rest));
      // The biggest houses with which the page needs no scrolling. Where it scrolls in any case they are the second size: near
      // the biggest, and a little less to scroll.
      const sizes = small ? (page.dataset.shape === "row" ? [84, 78, 72, 66, 60, 54] : [92, 88, 82, 76, 70, 64]) : [150, 138, 126, 114, 102, 90, 78];
      put("house", (sizes.find((px) => { put("house", px); return document.documentElement.scrollHeight <= H; })) || sizes[1]);
      drawRoad(small);
      words.textContent = said;
      page.classList.toggle("look-answers", held);
      // While it was being measured the page was shorter for a moment, and the browser pulled a scrolled one up.
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
      if (arrive) arrive();   // the younger side keeps the go key in view as the page settles into its size
    }

    /** The road, the trees and the dog, from where the houses are now. */
    function drawRoad(small) {
      const frame = land.getBoundingClientRect(), box = (n) => boxIn(frame, n), shape = /up|side/.test(page.dataset.shape) ? "up" : page.dataset.shape;
      // Sideways, Leo in his balloon takes the place of the one tied at the next stop (look.css).
      page.classList.toggle("look-aloft", flying && shape !== "up");
      const plan = roadPlan({
        W: frame.width, H: frame.height, shape,
        houses: stops.map((stop) => ({ plate: box(stop.plate), top: box(stop.pic).t, star: stop.won ? box(stop.won) : null })),
        next: stops.findIndex((stop) => stop.next), dogW: small ? (shape === "row" ? 62 : 80) : shape === "across" ? 100 : 130,
        keep: crowd && crowd.offsetHeight ? [box(crowd)] : last ? [box(last.pic)] : [],
        ...(last ? { end: box(last.plate) } : {}), ...(flying ? { tall: FLYING } : {})
      });
      if (!plan.dog) page.classList.remove("look-aloft");
      way.innerHTML = '<svg focusable="false">' + (LAND || ART.map).road(plan, KERB) + "</svg>";
      way.firstChild.setAttribute("width", String(Math.ceil(frame.width)));
      way.firstChild.setAttribute("height", String(Math.ceil(frame.height)));
      walker.hidden = !plan.dog;
      if (Y) youngerFit(frame);
      if (!plan.dog) return;
      walker.classList.toggle("look-left", plan.dog.left);
      Object.assign(walker.style, { left: plan.dog.x + "px", top: plan.dog.y + "px", width: plan.dog.w + "px" });
      if (Y) youngerWalker();
    }

    /**
     * What the younger side's map does after the road is drawn (task 8.1). Where a place's road runs up the side (a phone held sideways
     * or at 200%) the look draws it from the page's top, through the sign and over the facts bar's number: it is cut off at the
     * sign's foot, with the amount in --look-clip (look.css). It is measured from the road's own box, which is the land's.
     */
    function youngerFit(frame) {
      const foot = sign.getBoundingClientRect().bottom + 4;
      way.style.setProperty("--look-clip", Math.round(foot - frame.top) + "px");
    }

    /**
     * With the next walk at a later place, the look stands Leo at the road's far end, which runs up to the middle place (closed, for a
     * Pup), and the drawings' reviews read that as "go there". So he stands under the key of the place the go key walks to, the way the
     * go key goes; with no such key on this map he stays where the look puts him. Where the houses stand right under the places (the
     * "row" shape on a short window) there is no room under the key: he would stand at a house and say that street is next, so he is
     * left out, and the go key, which holds Leo too, says it.
     */
    function youngerWalker() {
      walker.style.transform = "";
      walker.style.display = "";
      delete walker.dataset.atPlace;
      const key = younger.here ? null : places[younger.at] && places[younger.at].node;
      if (!key || walker.hidden) return;
      const kb = key.getBoundingClientRect(), wb = walker.getBoundingClientRect();
      walker.style.transform = "translate(" + Math.round(kb.left + kb.width / 2 - (wb.left + wb.width / 2)) + "px," + Math.round(kb.bottom + 10 - wb.top) + "px)";
      walker.dataset.atPlace = String(younger.at);
      const nb = walker.getBoundingClientRect();
      if (stops.some((stop) => { const b = stop.link.getBoundingClientRect(); return Math.min(nb.right, b.right) - Math.max(nb.left, b.left) > 8 && Math.min(nb.bottom, b.bottom) - Math.max(nb.top, b.top) > 8; })) {
        walker.hidden = true;
        walker.style.display = "none";
        delete walker.dataset.atPlace;
      }
    }

    // ---------- a closed thing's answer ----------
    /**
     * The top row was held at the window's top. It lets go half a second after the press that ended the answer is over, its
     * click with it: if it let go as the finger came down, or while it was still down, Back would move away from under the
     * finger and the tap would be lost.
     */
    function letGo() {
      holdOn();
      ending = setTimeout(() => page.classList.remove("look-answers"), 500);
    }
    /** Stops what letGo has begun, or the wait for the finger to come up. */
    function holdOn() {
      clearTimeout(ending);
      document.removeEventListener("pointerup", letGo, true);
      document.removeEventListener("pointercancel", letGo, true);
    }
    /** The tap or the key that ends an answer: the words and the rings go at once, whatever was pressed. */
    function forget(e) {
      document.removeEventListener("pointerdown", forget, true);
      document.removeEventListener("keydown", forget, true);
      if (!told) return;
      told.node.classList.remove("look-told");
      told.rings.forEach((n) => n.classList.remove("look-ringed"));
      told = null;
      words.textContent = line;
      if (e && e.type === "pointerdown") {
        document.addEventListener("pointerup", letGo, true);
        document.addEventListener("pointercancel", letGo, true);   // the finger turned out to be scrolling
      } else letGo();
    }
    function tell(node, says, at) {
      forget();
      holdOn();
      node.getBoundingClientRect();   // its padlock is seen at rest first, so a second tap shakes it again
      // On the younger side nothing is written on the sign (no word is drawn there) and nothing is held: the closed place is ringed and its
      // padlock shakes (a still tilt under Less motion and Reduce Motion, look.css), and app.js says the sentence through the live region.
      if (Y) {
        told = { node, rings: [] };
        node.classList.add("look-told");
        document.addEventListener("pointerdown", forget, true);
        document.addEventListener("keydown", forget, true);
        return;
      }
      const rings = at ? streets.filter((street) => at.includes(street.id)).map((street) => street.link) : [dog.link];
      told = { node, rings };
      node.classList.add("look-told");
      rings.forEach((n) => n.classList.add("look-ringed"));
      words.textContent = says;
      page.classList.add("look-answers");
      // Heard before any button's own listener: the tap or key that ends this answer may be the one that asks for another.
      document.addEventListener("pointerdown", forget, true);
      document.addEventListener("keydown", forget, true);
    }

    return {
      nodes: [page],
      tell,
      up() {
        unpaint = paint("look-map", LIGHT);
        if (Y) BODY.classList.add("look-younger", "look-pm-map");
        BODY.append(ruler);
        layOut();
        // The window turning, what the device covers, and the text size all change what fits, and no one event tells of all three.
        watch = new ResizeObserver(layOut);
        watch.observe(ruler);
        watch.observe(ruler.firstChild);
        if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (watch) layOut(); });
        // A page taller than the window (large text) opens at its top, unless the one next street is then out of sight. Its name
        // goes to the middle, with the house over it: the whole link can be taller than a window on its side.
        const next = stops.find((stop) => stop.next), end = next && next.plate.getBoundingClientRect().bottom;
        if (Y) {
          // The younger side opens with the go key in view where the page scrolls (a phone at 150 and 200%, any window on its side), since
          // the key is on the lawn at the page's foot and is what a child presses. The house up next is in view with it where both fit
          // in the window; where they cannot, the go key wins.
          // The page is laid out again a frame after it comes up (the device's covered parts and the app's letters arrive then), so this is
          // asked again after that, and goes on only while the child has not scrolled it themselves.
          // Goes on only until the child's own hand moves the page (a finger, the wheel, a key).
          let touched = false;
          const mine = () => { touched = true; };
          for (const type of ["touchstart", "wheel", "keydown"]) window.addEventListener(type, mine, { once: true, passive: true });
          arrive = () => {
            const go = younger.go && younger.go.link.getBoundingClientRect();
            if (!watch || !go || touched || go.bottom + 12 <= window.innerHeight) return;
            window.scrollTo({ top: Math.max(0, window.scrollY + go.bottom + 12 - window.innerHeight), behavior: "instant" });
          };
          arrive();
        } else if (next && end > window.innerHeight) next.plate.scrollIntoView({ block: "center", behavior: "instant" });
      },
      leave() { arrive = null; forget(); holdOn(); watch.disconnect(); watch = null; ruler.remove(); unpaint(); if (Y) BODY.classList.remove("look-younger", "look-pm-map"); }
    };
  }

  // ---------- The chart, the diplomas and the certificate (Issue #286, plans/286-progress-pages.md) ----------

  /**
   * Lays a page out when it comes up and again whenever what fits may have changed: the window turning, what the device
   * covers, the text size, and the app's own letters arriving. No one event tells of them all, so a box as big as the
   * window, less what the device covers, is watched, with a letter in it. `safe` is what the device covers, in px.
   */
  function refitted(layOut) {
    const ruler = drawing("look-ruler");
    ruler.append(span("", "", true));
    let watch = null;
    return {
      safe: () => safeAreas(ruler),
      start() {
        BODY.append(ruler);
        layOut();
        watch = new ResizeObserver(layOut);
        watch.observe(ruler);
        watch.observe(ruler.firstChild);
        if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (watch) layOut(); });
      },
      stop() { watch.disconnect(); watch = null; ruler.remove(); }
    };
  }

  /** The child's text size, 1 at the usual one. */
  const textSize = () => parseFloat(getComputedStyle(ROOT).fontSize) / 16;
  /** Whether this node's letters are inside its holder, `air` px from its sides. Down the page every holder here grows with its words. */
  function lettersIn(n, holder, air = 0) {
    const letters = document.createRange();
    letters.selectNodeContents(n);
    const w = letters.getBoundingClientRect(), b = holder.getBoundingClientRect();
    return w.left >= b.left + air - 0.5 && w.right <= b.right - air + 0.5;
  }
  /** Puts a node in another, after what is there, unless it is there already. What the keyboard was on in it stays the one it is on. */
  function moveTo(parent, node) {
    if (node.parentNode === parent) return;
    const on = node.contains(document.activeElement) ? document.activeElement : null;
    parent.append(node);
    if (on) on.focus({ preventScroll: true });
  }

  /**
   * The top row of these pages: topRow's, with a name for the eye that is not the h1. The h1 says what VoiceOver says and what
   * the page's title is, and is only heard. `shown` is on the sign in its place, with the tag and the line, and those are
   * only seen. `line` is a node, or the words of one that never changes.
   */
  function shownRow(heading, shown, back, { tag = "", line, more }) {
    if (typeof line === "string") {
      const p = document.createElement("p");
      p.className = "look-line";
      p.append(span("look-phrase", line));
      line = p;
    }
    const title = document.createElement("p"), head = topRow(heading, back, { tag, line, more }), sign = head.querySelector(".look-sign");
    title.className = "look-title";
    title.textContent = shown;
    heading.classList.add("sr-only");
    heading.after(title);
    for (const n of sign.querySelectorAll(".look-title, .look-line, .look-side")) n.setAttribute("aria-hidden", "true");
    return { head, sign, title };
  }
  /** Whether a shownRow's sign and round buttons have their words, clear of each other. `under` is the sign in a row of its own. */
  function rowFits({ sign, title }, back, more, under) {
    const box = (n) => n.getBoundingClientRect(), b = box(sign), l = box(back), r = more ? box(more) : { left: Infinity, right: 0 }, tag = sign.querySelector(".look-side"), t = tag ? box(tag) : b;
    return (under ? l.right <= r.left : l.right <= Math.min(b.left, t.left) && r.left >= Math.max(b.right, t.right)) && Math.min(l.left, b.left, t.left) >= 0 && Math.max(r.right, b.right, t.right) <= window.innerWidth &&
      lettersIn(title, sign, 5) && [...sign.querySelectorAll(".look-phrase")].every((n) => lettersIn(n, sign, 8));
  }

  /** The part for a grown-up: the small sign with `heading`, the h2, and a card with these rows in it (decision 5). */
  function forGrownUps(heading, rows) {
    const part = document.createElement("div"), over = document.createElement("div"), card = document.createElement("div");
    part.className = "look-aside";
    over.className = "look-small";
    over.append(heading, drawing("look-peg"), drawing("look-peg"));
    card.className = "look-asidecard";
    card.append(...rows);
    part.append(over, card);
    return part;
  }

  /**
   * The chart of Times tables or Division (decisions 6 to 14): today's table on a board, and the sign says the number that
   * was tapped. app.js makes the table and says what each tile says; here it is painted, sized and held.
   *   heading, title, tag   the h1, the sign's own name, and which side it is
   *   house                 "mul" or "div": the side on show, for its color and for the other's little house
   *   back, other           the link back, and the link to the other side's chart
   *   wrap, table           app.js's own, the one in the other
   *   levels, note          the key to the levels, a list, and a line about a range that is longer than the chart, or ""
   *   lead                  the sentence over the table, which is only heard
   *   says(row, column, level)   the two sentences for the sign. `longest` is the widest they get, and `rest` what the sign says
   *                         when nothing is tapped
   *   cols, digits          how many columns, and how many figures the biggest number has
   *   leo                   his drawing, with his coat and level on it
   *   grownHeading, grown   the h2 and the rows for a grown-up
   */
  function chart({ heading, title, tag, house, back, other, wrap, table, levels, note, lead, says, rest, longest, cols, digits, leo, grownHeading, grown }) {
    const page = document.createElement("div"), part = document.createElement("div"), stay = document.createElement("div"), go = document.createElement("div"), under = document.createElement("div");
    const panel = document.createElement("div"), line = document.createElement("p"), view = drawing("look-backdrop"), turf = drawing("look-turf"), dog = drawing("look-sitter");
    page.className = "look-chart";
    page.dataset.house = house;
    line.className = "look-line";
    round(other, ART.house(house === "div" ? "mul" : "div"));
    const row = shownRow(heading, title, back, { tag, line, more: other }), { head, sign } = row;

    const body = table.tBodies[0], tops = [...table.tHead.rows[0].cells], rows = [...body.rows].map((tr) => [...tr.cells]);
    const tiles = rows.flatMap((row) => row.slice(1));
    for (const row of rows) row[0].classList.toggle("look-yours", row[1].classList.contains("pick"));
    wrap.className = "chart look-slider";
    panel.className = "look-panel";
    panel.append(wrap, drawing("look-post"), drawing("look-post"));
    levels.className = "look-levels";
    const range = document.createElement("p");
    range.className = "look-tag look-range";
    figured(range, note);
    under.className = "look-under";
    under.append(turf, levels, ...(note ? [range] : []));
    turf.append(drawing("look-scallop", ART.grassEdge));
    dog.append(leo);
    view.append(drawing("look-far", ART.hills(LIGHT)), drawing("look-turf"));
    view.lastChild.append(drawing("look-scallop", ART.grassEdge));
    stay.className = "look-stay";
    stay.append(head, lead);
    lead.className = "sr-only";
    go.className = "look-go-on";
    go.append(panel, under);
    part.className = "look-part";
    part.append(stay, go);
    const aside = forGrownUps(grownHeading, grown);
    page.append(view, part, aside);

    // ---------- what the sign says ----------
    /** A line of the sign: whole sentences, so one is never broken over two lines while it fits on one. */
    function sentence(cls, sentences) {
      const n = span("look-said " + cls);
      sentences.forEach((text, i) => n.append(...(i ? [" "] : []), figured(span("look-phrase"), text)));
      return n;
    }
    /** The widest line, and the one at rest, stay there unseen in the same place, so the sign is as big for each and nothing moves (decision 9). */
    const onSign = (sentences) => line.replaceChildren(sentence("look-unsaid", longest), sentence("look-unsaid", [rest]), sentence("", sentences));

    let told = null, before = null;   // the tile on the sign, and the one that was there when the finger came down
    /** Puts a tile's fact on the sign, with its row and its column up to it strong and the rest pale. With none, the chart is at rest: every level in its full color. */
    function tell(td) {
      if (td === told) return;
      told = td;
      const r = td ? rows.findIndex((row) => row.includes(td)) : -1, c = td ? td.cellIndex : -1;
      table.classList.toggle("look-told", Boolean(td));
      tiles.forEach((n) => n.classList.remove("look-strong", "look-hot"));
      [...tops, ...rows.map((row) => row[0])].forEach((n) => n.classList.remove("look-strong"));
      if (!td) return onSign([rest]);
      for (let i = 1; i <= c; i++) rows[r][i].classList.add("look-strong");
      for (let i = 0; i <= r; i++) rows[i][c].classList.add("look-strong");
      rows[r][0].classList.add("look-strong");
      tops[c].classList.add("look-strong");
      td.classList.add("look-hot");
      onSign(says(r + 1, Number(tops[c].textContent), td.dataset.level));
    }
    // A tap puts the focus on a tile and then clicks it, so a second tap on the same one is told by what was on the sign
    // before either. That brings back rest, and so do a tap off the tiles and the keyboard leaving the chart. Scrolling does not.
    table.addEventListener("pointerdown", () => { before = told; });
    table.addEventListener("focusin", (e) => { if (e.target.closest("td")) tell(e.target.closest("td")); });
    table.addEventListener("focusout", (e) => { if (e.relatedTarget && !table.contains(e.relatedTarget)) tell(null); });
    page.addEventListener("click", (e) => {
      const td = e.target.closest(".look-slider td");
      tell(td === before ? null : td);
      before = null;
    });

    // ---------- where everything goes ----------
    const put = (name, px) => page.style.setProperty("--look-" + name, Math.round(px * 100) / 100 + "px");
    let hold = 0, held = 0;   // how far the page scrolls before the sign is held, and how far down the window it then reaches
    const watch = refitted(layOut);
    let unpaint = null;

    const headFits = () => rowFits(row, back, other, page.dataset.head === "under");
    /** Tries the keys to the levels side by side, and then one under another. */
    function settleLevels() {
      for (const way of ["row", "list"]) {
        page.dataset.levels = way;
        if ([...levels.children].every((li) => lettersIn(li, li) && li.offsetHeight <= (way === "row" ? 5.6 : 9) * parseFloat(getComputedStyle(li).fontSize))) return;
      }
    }

    function layOut() {
      const W = window.innerWidth, H = window.innerHeight, text = textSize(), safe = watch.safe(), y = window.scrollY, slid = wrap.scrollLeft;
      const set = (place, over) => Object.assign(page.dataset, { place, head: over });
      page.classList.remove("look-held");
      page.classList.toggle("look-small-window", Math.min(W, H) < 600);
      // First what the words need, in the column at the left and then over the board; then the sums; then the sizes.
      const tall = { all: Infinity, part: Infinity, sign: 0 };
      if (W > H) {
        set("left", "under");
        put("left", sides({ W, H, safe }, 14, 30).left); put("column", COLUMN(Math.min(W, H) < 600));
        stay.append(levels);
        settleLevels();
        if (headFits()) { tall.all = stay.offsetHeight; levels.remove(); tall.part = stay.offsetHeight; }
      }
      turf.after(levels);
      put("left", Math.max(safe.l, 0)); put("right", Math.max(safe.r, 0));
      for (const over of ["beside", "under"]) { set("over", over); if (headFits()) break; }
      const over = page.dataset.head;
      tall.sign = sign.offsetHeight;
      const s = chartSizes({ W, H, safe, text, cols, digits, tall }), left = s.place.startsWith("left");
      set(s.place, left ? "under" : over);
      if (s.place === "left") stay.append(levels); else turf.after(levels);
      for (const name of ["left", "right", "column", "between", "gap", "tile", "height", "row", "number", "inner"]) put(name, s[name]);
      put("tops", s.head);
      put("table", s.row + cols * s.tile + (cols + 2) * s.gap);
      table.classList.toggle("look-close", s.close);
      page.classList.toggle("look-slides", s.slides);
      settleLevels();
      moveTo(left ? go : page, aside);
      // Leo sits on the card for a grown-up, or stands on the grass under the sign, where the key to the levels leaves him room.
      dog.hidden = left ? s.phone || H - stay.offsetHeight < 170 : text > 1.35;
      (left ? view : aside).append(dog);
      if (!left && dog.getBoundingClientRect().right > aside.querySelector(".look-small").getBoundingClientRect().left + 2) dog.hidden = true;   // a window too narrow for both
      // What is held, where the sign is over the board: the whole sign, with the round buttons where they are beside it, or its line.
      const top = (n) => n.getBoundingClientRect().top - stay.getBoundingClientRect().top;
      // The posts reach from the sign down to the board. Each is measured from what it scrolls with: on a scrolled page the sign is held, and the board has gone up behind it.
      const down = panel.getBoundingClientRect().top - part.getBoundingClientRect().top;
      put("posts", left ? 60 : Math.max(0, down - top(sign) - sign.offsetHeight + 1));
      hold = left ? 0 : s.place === "over line" ? top(line) - safe.t - 3 : over === "beside" ? 0 : top(sign.querySelector(".look-side")) - safe.t - 4;
      hold = Math.max(0, hold);
      held = left ? 0 : stay.offsetHeight - hold;
      put("hold", -hold);
      put("cap", hold + safe.t);
      wrap.scrollLeft = slid;
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });   // the page was shorter for a moment
      onScroll();
    }

    /** Once the page has scrolled as far as that, the sky is behind the sign, over the board that goes under it. */
    function onScroll() { page.classList.toggle("look-held", held > 0 && window.scrollY > hold + 1); }
    /**
     * Whatever the keyboard comes to is brought whole into view, clear of the held sign and of the held row numbers. A finger
     * is on what it can see. Not asked by :focus-visible: after a tap, Safari's engine does not say it of a tile the arrow keys come to.
     */
    function intoView(e) {
      const n = e.target;
      if (byHand || stay.contains(n)) return;
      const b = n.getBoundingClientRect(), air = 12, top = held + air, foot = window.innerHeight - watch.safe().b - air;
      const dy = b.top < top ? b.top - top : b.bottom > foot ? Math.min(b.bottom - foot, b.top - top) : 0;
      if (dy) window.scrollBy({ top: dy, behavior: "instant" });
      if (!wrap.contains(n) || !page.classList.contains("look-slides")) return;
      const w = wrap.getBoundingClientRect(), from = n.parentNode.firstChild.getBoundingClientRect().right + 6;
      const dx = b.left < from ? b.left - from : b.right > w.right - 8 ? b.right - w.right + 8 : 0;
      if (dx) wrap.scrollLeft += dx;
    }
    let byHand = false;   // from a finger coming down until its click, which is when a tap moves the focus
    page.addEventListener("pointerdown", () => { byHand = true; }, true);
    for (const over of ["click", "pointercancel", "keydown"]) page.addEventListener(over, () => { byHand = false; }, true);
    page.addEventListener("focusin", intoView);
    // The two round buttons may have gone up with the page. The keyboard coming back to one brings the top back.
    stay.addEventListener("focusin", (e) => { if (hold && e.target.matches("a:focus-visible")) window.scrollTo({ top: 0, behavior: "instant" }); });

    onSign([rest]);
    return {
      nodes: [page],
      up() {
        unpaint = paint("look-progress", LIGHT);
        watch.start();
        window.addEventListener("scroll", onScroll, { passive: true });
      },
      leave() { window.removeEventListener("scroll", onScroll); watch.stop(); unpaint(); }
    };
  }

  /**
   * Leo's room: the wall with whatever hangs on it, and under it the floor with the rug and Leo. The top row's sign hangs on
   * two cords. `title` is the sign's own name, and the rest of the row is as shownRow has it.
   */
  function room({ heading, title = heading.textContent, line, back, more, leo }) {
    const page = document.createElement("div"), wall = document.createElement("div"), floor = document.createElement("div"), mat = drawing("look-mat", ART.rug), dog = drawing("look-sitter");
    const row = shownRow(heading, title, back, { line, more });
    page.className = "look-room";
    wall.className = "look-onwall look-part";
    floor.className = "look-floor";
    dog.append(leo);
    mat.append(dog);
    floor.append(mat);
    wall.append(row.head);
    page.append(wall, floor);
    return { page, wall, floor, mat, row, put: (name, px) => page.style.setProperty("--look-" + name, Math.round(px * 100) / 100 + "px") };
  }
  /** A frame to hang: wood, with a nail and its cord over it. `inside` goes in it. */
  function framed(cls, ...inside) {
    const frame = document.createElement("div");
    frame.className = "look-frame " + cls;
    frame.append(drawing("look-nail", ART.nail), ...inside);
    return frame;
  }

  /**
   * The diplomas (decisions 15 to 20): two to a side, each in a frame with its key under it. An earned one is a small diploma
   * with its day and a seal, and an empty frame says what it takes.
   *   heading, line, back, leo   as room has them. `lead` is only heard
   *   groups   the two sides, the child's first: { house, heading, items }, and an item is { said, way, name, does, day, asks }:
   *            the nodes a reader hears, the link and the two lines on its key, the day it was earned or "", and what gives an
   *            empty frame's lines as they are now
   *   grownHeading, grown   the h2 and the rows for a grown-up
   * `asks` is for when what a diploma takes has changed.
   */
  function wall({ heading, line, lead, back, groups, leo, grownHeading, grown }) {
    const { page, wall: hall, floor, row, put } = room({ heading, line, back, leo }), hung = document.createElement("div"), frames = [];
    hung.className = "look-hung";
    lead.className = "sr-only";
    for (const group of groups) {
      const side = document.createElement("div");
      side.className = "look-group";
      side.dataset.house = group.house;
      group.heading.className = "look-onside";
      side.append(group.heading, ...group.items.map((item) => {
        const n = document.createElement("div"), inside = drawing("look-inframe"), frame = framed(item.day ? "look-earned" : "look-bare", inside);
        n.className = "look-item";
        item.said.forEach((p) => p.classList.add("sr-only"));
        frame.setAttribute("aria-hidden", "true");
        if (item.day) frame.append(drawing("look-seal", ART.seal));
        frames.push({ item, inside });
        item.way.className = "look-press look-wallkey";
        item.way.replaceChildren(span("look-name", item.name), span("look-note", item.does));
        n.append(...item.said, frame, item.way);
        return n;
      }));
      hung.append(side);
    }
    hall.append(lead, hung);
    floor.append(forGrownUps(grownHeading, grown));

    /** Fills the frames: an earned one's drawing is as tall for its width as the frame is now. */
    function fill() {
      for (const { item, inside } of frames) {
        if (!item.day) { inside.replaceChildren(...item.asks().map((text) => figured(span("look-said"), text))); continue; }
        inside.innerHTML = ART.smallDiploma(page.dataset.ways === "four" && Math.min(window.innerWidth, window.innerHeight) < 600 ? 134 : 164);
        const [word, day] = inside.querySelectorAll("text");
        word.textContent = item.name.split(" ")[0];
        day.textContent = item.day;
      }
    }
    const watch = refitted(layOut);
    let unpaint = null;
    function layOut() {
      const y = window.scrollY, s = wallSizes({ W: window.innerWidth, H: window.innerHeight, safe: watch.safe(), text: textSize() });
      for (const name of ["left", "right", "gap", "floor"]) put(name, s[name]);
      for (const head of ["beside", "under"]) { page.dataset.head = head; if (rowFits(row, back, null, head === "under")) break; }
      for (const way of s.ways) {
        page.dataset.ways = way.name;
        put("frame", way.frame);
        fill();
        if ([...hung.querySelectorAll(".look-said, .look-name, .look-note")].every((n) => lettersIn(n, n.parentNode, 4))) break;
      }
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });   // the page was shorter for a moment, and Time allowed is at its foot
    }
    return {
      nodes: [page],
      asks: layOut,
      up() { unpaint = paint("look-progress", "room"); watch.start(); },
      leave() { watch.stop(); unpaint(); }
    };
  }

  /**
   * The certificate (decisions 21 to 26): its paper in a big frame, with the name typed on it. On a device's side the sign
   * and the buttons stand still at the left and the paper goes by at the right.
   *   heading, title, line, back, more, leo   as room has them. `lead` is only heard
   *   sheet     app.js's own certificate, and `ribbon` the heading on its ribbon
   *   box       { field, input, name }: the box's label, the box, and the line that shows a long name whole
   *   note      what is said about the name, on a small tag
   * Where the diploma is not earned, `sheet` is one sentence, there is no box, and `way` is the link to the test.
   */
  function paper({ heading, title, line, lead, back, more, sheet, ribbon, box, note, way, leo }) {
    const { page, wall: hall, floor, mat, row, put } = room({ heading, title, line, back, more: more && round(more, ART.again), leo }), stay = document.createElement("div"), go = document.createElement("div");
    let frame = null;
    stay.className = "look-stay";
    go.className = "look-go-on";
    if (box) frame = framed("look-bigframe", sheet);
    else {
      const inside = document.createElement("div");
      inside.className = "look-inframe";
      inside.append(sheet);
      frame = framed("look-bare", inside);
      way.className = "look-press look-wallkey";
      way.replaceChildren(span("look-name", way.textContent));
    }
    if (lead) lead.className = "sr-only";
    if (note) note.className = "look-tag look-smalltag";
    stay.append(row.head, ...(lead ? [lead] : []));
    go.append(frame, ...(way ? [way] : []));
    hall.append(stay, go);

    /**
     * The name's size: twice the paper's words, or what holds the name on one line in the box with room for the caret after
     * it, and never under a fifth more than those words or 16 px: iOS zooms the whole page into a box with smaller letters.
     * A longer name scrolls in the box while it is typed, and then `name`, in the same place, shows all of it, on as many
     * lines as it needs. It has that room from the start, so nothing moves then.
     */
    function fitName() {
      const { field, input, name } = box, words = parseFloat(getComputedStyle(sheet).fontSize), most = 2 * words, least = Math.max(16, 1.2 * words), across = input.clientWidth - 24, letters = document.createRange();
      field.style.setProperty("--look-name", most + "px");
      field.classList.remove("look-long");
      field.classList.add("look-oneline");
      letters.selectNodeContents(name);
      const holds = most * across / Math.max(1, letters.getBoundingClientRect().width);
      field.classList.replace("look-oneline", "look-byword");
      const word = most * across / Math.max(1, letters.getBoundingClientRect().width);   // what holds its longest word
      field.classList.remove("look-byword");
      field.style.setProperty("--look-name", Math.max(least, Math.min(most, Math.floor(holds * 10) / 10)) + "px");
      field.style.setProperty("--look-whole", Math.max(16, Math.min(least, Math.floor(word * 10) / 10)) + "px");
      field.classList.toggle("look-long", holds < least);
    }
    /** The ribbon's words get smaller before one of them is broken in two: as much as its longest word needs. */
    function fitRibbon() {
      sheet.style.setProperty("--look-ribbon", "1");
      ribbon.classList.add("look-least");
      const least = ribbon.offsetWidth, s = getComputedStyle(sheet), across = sheet.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      ribbon.classList.remove("look-least");
      if (least > across) sheet.style.setProperty("--look-ribbon", String(Math.floor(1000 * across / least) / 1000));
    }
    if (box) {
      box.input.enterKeyHint = "done";
      box.input.addEventListener("input", fitName);   // app.js has put the name in its line by then
      box.input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) box.input.blur(); });   // the keyboard's own Done
    }

    const watch = refitted(layOut);
    let unpaint = null;
    function layOut() {
      const s = wallSizes({ W: window.innerWidth, H: window.innerHeight, safe: watch.safe(), text: textSize() }), y = window.scrollY;
      for (const name of ["left", "right", "column", "between", "floor"]) put(name, s[name]);
      put("sheet", s.paper); put("words", s.font);
      let left = s.column > 0;
      if (left) { Object.assign(page.dataset, { place: "left", head: "under" }); left = rowFits(row, back, more, true); }
      page.dataset.place = left ? "left" : "over";
      if (!left) for (const head of ["beside", "under"]) { page.dataset.head = head; if (rowFits(row, back, more, head === "under")) break; }
      if (note) moveTo(left ? stay : go, note);
      if (box) { fitRibbon(); fitName(); }
      // The column is held while all of it is in the window. Leo is under it, where there is room for him.
      page.classList.toggle("look-loose", left && stay.offsetHeight > window.innerHeight);
      mat.hidden = false;
      if (left) mat.hidden = mat.firstChild.nextSibling.getBoundingClientRect().top < stay.offsetHeight;
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
    }
    return {
      nodes: [page],
      up() { unpaint = paint("look-progress", "room"); watch.start(); },
      leave() { watch.stop(); unpaint(); }
    };
  }

  /** The look of one walk. See the list at the top. */
  function walk({ scene, light, younger = false }) {
    const drawn = ART.scenes[scene];
    if (!drawn) return null;
    return Object.assign(stand({ room: STREET, goal: drawn.ground.goal, light, scene, ground: drawn.ground, younger }), {
      scene: younger ? ART.plainScene(drawn) : drawn,   // a younger walk's gate holds no name, on the street as at its end
      dogAt: DOG_AT,
      /** `right` is where the thing ends and `width` what the window shows, both in units. Leo himself always stays in view. */
      panFor(right, width) { return Math.max(0, Math.min(right + 12 - width, width * DOG_AT - 8)); },
      /**
       * Where the walk ended, for the page after it (after, above), which has it at its foot: { light, ground, picture }. The
       * picture is a drawing: hidden from screen readers, out of reach of a tap, and still.
       *   street         the street, for its light and what it is known by
       *   scene          what walkStage drew with: the place's row of SCENES, with the look's drawings over it
       *   end(scene, x)  who and what is at the end now, drawn from `x` (app.js, endMarkup)
       *   leo(svg, x)    puts Leo in the drawing, in his coat and level
       */
      arrived({ street, scene: whole, end, leo }) {
        // A younger walk's end names nothing a child must read: its gate is plain wood (task 9.2).
        const picture = drawing("look-arrived", ART.arrived(whole, street, (x) => end(whole, x), younger));
        leo(picture.querySelector("svg"), ART.ARRIVED.leo);
        picture.querySelector(".dog-leo").classList.add("happy");
        picture.append(drawing("look-grass", drawn.ground.edge));
        return { light, ground: scene, picture };
      }
    });
  }

  /** The look of one side adventure (Issue #286, plans/286-side-adventures.md). See the list at the top. */
  function spot(id) {
    const art = ART.spots[id];
    if (!art) return null;
    return Object.assign(stand({ room: ADVENTURES[id], goal: art.goal, light: LIGHT, adventure: true }), { art });
  }

  /**
   * The room a child answers questions in, at rest (Issue #286, plans/286-practice-pages.md). See the list at the top.
   *   side    "mul" or "div": the wall, the rug, the pot and the door are in its color
   *   goal    the picture at the bar's end: "bone", or "" for none
   *   dog     the child's own: { coat, level, markup } (app.js, lookDog). He sits on the rug in look-art.js's drawing, and the
   *           one app.js draws stays in the page unseen, because the face on the bar is cut from it
   */
  function inside(side, goal, dog) {
    const stage = roomStage(side, dog);
    const self = stand({ room: INSIDE, goal: goal ? ART.goals[goal] : "", light: roomLight(side), adventure: true }), { arrange, take } = self;
    return Object.assign(self, { above: [stage], arrange: (nodes) => arrange(Object.assign({ stage }, nodes)), take: (nodes) => take(Object.assign({ stage }, nodes)) });
  }
  /** The light of a side's room: its wall in look.css, and the color behind the page in the app (Backdrop.swift). */
  const roomLight = (side) => (side === "div" ? "room-div" : side === "pm" ? "room-pm" : "room");
  /** The room itself, with the dog on his rug: the wall, the floor, and the furniture. */
  function roomStage(side, dog) {
    const stage = drawing("dog-stage"), scene = drawing("dog-scene"), world = document.createElement("div");
    world.className = "dog-world";
    world.dataset.coat = dog.coat;
    world.dataset.level = dog.level;
    world.innerHTML = '<svg class="layer" width="100%" height="240"><svg x="50%" overflow="visible">' + ART.inside(side) + "</svg></svg>" + dog.markup;
    scene.append(drawing("look-boards"), world);
    stage.append(scene);
    return stage;
  }
  /** Shows the furniture that is whole, and no other. */
  function furnish(stage, sizes) {
    const whole = wholePieces(sizes);
    stage.querySelectorAll("[data-piece]").forEach((piece) => piece.classList.toggle("look-out", !whole.includes(piece.dataset.piece)));
  }

  /** Set look.css's sizes, each a custom property on the page, in px. */
  function put(values) {
    for (const name in values) BODY.style.setProperty("--look-" + name, Math.round(values[name] * 100) / 100 + "px");
  }

  /** Whether a line of the table on the board is broken in two. */
  const broken = (table) => [...table.children].some((row) => { const answer = row.querySelector(".ans"), first = row.querySelector("span:not(.sr-only)"); return answer.offsetTop > first.offsetTop + 8 || row.scrollWidth > row.clientWidth + 1; });

  /**
   * Lays out a board with no question on it, and what is under it or beside it.
   *   stage, on, keys   the room, the board, and the keys' own element
   *   group, count      one of GROUPS, and how many keys there are
   *   table             the table on the board, to be read, if there is one; two whether it starts with two columns
   */
  function layBoard({ stage, on, keys, group, count, table, two }, safe) {
    const W = window.innerWidth, H = window.innerHeight, text = textSize(), { cols, most, side, floor, bare } = GROUPS[group];
    const room = GROUPS[group].keys ? Object.assign({}, INSIDE, { keys: GROUPS[group].keys }) : INSIDE;
    let across, sizes;
    const fitted = () => {
      const [i, j] = [across.phone ? 0 : 1, across.wide ? 1 : 0], rows = Math.ceil(count / cols[j]);
      // A key is at least as tall as its words need. A key that grew past the height it was given would push the last ones off the page's foot.
      // A pair's words are as big as the number keys', or as the widest of them has room for.
      // A table's number gives way with its key, down to its size at the usual text size (look.css has the same 1.18 and 14).
      let fewest;
      if (group === "pairs") fewest = Math.max(KEY_LEAST, Math.ceil(pairFont(keys, across.keyFont) * 1.2 + 10));
      else if (group === "tables") fewest = Math.max(KEY_SMALL, Math.ceil(Math.min(across.keyFont, across.phone ? 27 : 36) * 1.15 * 1.18 + 14));
      else {
        put({ key: KEY_SMALL });
        fewest = Math.max(...[...keys.children].map((way) => Math.ceil(way.getBoundingClientRect().height)));
      }
      return boardSizes({ W, H, safe, boardH: on.offsetHeight, rows, most: (across.wide ? side : most)[i], fewest, floor, bare }, across);
    };
    steps: for (const step of sizeSteps(W, H, text)) {
      across = sizesAcross({ W, H, safe, text, lineEm: 1, room }, step);
      if (group === "pairs" && !across.wide) across.gap -= across.phone ? 2 : 4;   // ten rows of them
      put({ left: across.left, right: across.right, round: across.round, "key-gap": across.gap, "keys-w": across.keysW, "keys-x": across.keysX, "sign-x": across.signX, "sign-w": across.signW, words: across.words, tag: across.tag, "key-font": across.keyFont, "offer-font": across.offerFont, "street-w": across.streetW, "sign-h": 0 });
      BODY.classList.toggle("look-phone", across.phone);
      BODY.classList.toggle("look-wide", across.wide);
      BODY.style.setProperty("--look-cols", String(cols[across.wide ? 1 : 0] / (group === "pairs" ? 2 : 1)));   // a pair's two halves are two groups
      let whole = null;
      for (const way of table ? tableWays(two || across.wide) : [null]) {
        if (way) setTable(table, way);
        const tried = fitted();
        if (way && broken(table)) continue;
        if (tried.pageH <= H) { sizes = tried; break steps; }
        if (!whole || (text < 1.15 && way.cols === whole.cols)) whole = way;
      }
      if (whole) setTable(table, whole);
      sizes = fitted();
    }
    put({ top: sizes.top, "sign-y": sizes.signY, "keys-y": sizes.keysY, key: sizes.key, grass: sizes.grass, "page-h": sizes.pageH, "street-x": sizes.streetX });
    const streetW = sizes.streetX ? W - sizes.streetX : across.streetW;
    put({ "street-w": streetW });
    BODY.style.setProperty("--look-scale", sizes.scale.toFixed(4));
    BODY.classList.toggle("look-scrolls", sizes.pageH > H);
    BODY.classList.toggle("look-onfloor", sizes.streetX > 0);
    BODY.classList.toggle("look-no-leo", !sizes.leo);
    furnish(stage, { streetW, scale: sizes.scale, pageH: sizes.pageH, grass: sizes.grass, signEnd: sizes.clearOf });
  }
  function setTable(table, { cols, fit }) {
    BODY.style.setProperty("--look-table-cols", String(cols));
    BODY.style.setProperty("--look-table-rows", String(Math.ceil(table.children.length / cols)));
    BODY.style.setProperty("--look-table-fit", String(fit));
  }
  /** How big the words on Match's keys are: `most`, or what the widest has room for at the keys' width. Sets it, and returns it. */
  function pairFont(keys, most) {
    put({ "pair-font": most });
    const wide = Math.max(...[...keys.querySelectorAll("button")].map((b) => b.firstChild.getBoundingClientRect().width / (b.clientWidth - 12)));
    const font = Math.min(most, most / wide);
    put({ "pair-font": font });
    return font;
  }

  /**
   * A page in the room with no question on its board (Issue #286, plans/286-practice-pages.md): an empty Review (decision 12), and
   * the twelve tables to learn (decision 13).
   *   house, dog  the side and the dog, as inside has them
   *   heading     the h1, on the board; lines the paragraphs under it; back the link for the round button
   *   ways        links, for the keys. The one with the class `primary` is the yellow one
   *   tables      in their place, the element with the twelve tables' buttons in it, its name for a reader on it. A table that is
   *               learned has the class `learned`
   */
  function board({ house, dog, heading, lines, back, ways, tables: picks }) {
    const card = document.createElement("div"), head = document.createElement("div"), on = document.createElement("div"), keys = picks || document.createElement("div"), stage = roomStage(house, dog), chest = drawing("look-hedge");
    card.className = "card quiz";
    head.className = "quiz-head";
    back.classList.add("look-back");
    back.append(drawing("look-arrow", ART.back));
    head.append(back);
    on.className = "look-board look-notice";
    on.append(heading, ...lines);
    keys.className = picks ? "look-ways look-twelve" : "look-ways";
    if (picks) for (const key of keys.children) {
      key.className = "look-press look-pick num" + (key.classList.contains("learned") ? " look-learned" : "");
      if (key.classList.contains("look-learned")) key.append(drawing("look-tick", ART.tick));
    } else {
      ways.forEach((way) => { way.className = way.classList.contains("primary") ? "look-press look-next" : "look-press"; });
      keys.append(...ways);
    }
    stage.firstChild.append(chest);
    card.append(head, stage, on, keys);

    const watch = refitted(() => layBoard({ stage, on, keys, group: picks ? "tables" : "ways", count: keys.children.length }, watch.safe()));
    let unpaint = null;
    return {
      nodes: [card],
      up() { unpaint = paint("look-walk", roomLight(house)); BODY.classList.add("look-adventure", "look-inside"); watch.start(); },
      leave() { watch.stop(); clearHeld(); unpaint(); }
    };
  }

  /**
   * The room for Learn's five steps (Issue #286, plans/286-practice-pages.md, decisions 14 to 18). See the list at the top. It is one
   * room from the first step to the last, so only what is on the board and under it changes. `body` is the element app.js empties
   * at each step. It stands in the card as a card of its own, so a step's question and keys are where a room's are.
   */
  function learn(side, dog) {
    const room = inside(side, "bone", dog), name = span("", "", true);
    let at = 0, steps = 1;
    return Object.assign(room, {
      open({ card, head, body, count, names }) {
        const bar = drawing("progress"), tag = document.createElement("div");
        bar.append(document.createElement("i"));
        head.insertBefore(bar, head.children[1]);
        // The step's name is in the list of steps for a reader, which is out of sight, so on the tag it is only seen.
        tag.className = "look-steptag look-tag";
        count.replaceWith(tag);
        tag.append(name, count);
        body.classList.add("card", "quiz");
        BODY.classList.add("look-learn");
        steps = names.length;
        room.take({ card, bar, total: steps });
      },
      at(i, words) { at = i; name.textContent = words; room.progress(i / steps * 100); },
      part(done, total) { room.progress((at + done / total) / steps * 100); },
    });
  }

  /** How wide the widest question a game can ask (`fact`) is, in its own font size, measured on a copy of its line `question`. */
  function lineWidth(card, question, fact) {
    const copy = question.cloneNode(true);
    const nums = copy.querySelectorAll(".num:not(.entry)");
    nums[0].textContent = String(fact.a);
    nums[1].textContent = String(fact.b);
    copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    copy.classList.remove("held", "right", "wrong");
    const probe = drawing("look-board look-probe look-probe-line");
    probe.append(copy);
    card.append(probe);
    const wide = copy.getBoundingClientRect().width / 100;
    probe.remove();
    return wide + 0.16;   // and the ring round a number that is waiting
  }

  /**
   * The longest correction a game can show (app.js, roomSays), as feedbackLine's bad() and also() write it, in either
   * way of answering. The sign is made as tall as this copy, so the copy must break into lines exactly as the real line
   * does. The real line holds the fact and "Now type it." each in app.js's wordsNode: a span.with-words with the drawn
   * words first and their words for VoiceOver (span.sr-only) after them. That matters in WebKit: the fact never breaks
   * (white-space: nowrap), and when it is the last thing on its line WebKit leaves the space before it out of the sum
   * and keeps a fact that is over by less than that space on the first line. With the sr-only span after it, WebKit
   * moves it down, as Chromium does both ways. A bare fact here made a one-line copy of a two-line correction, and the
   * sign grew a line at the miss (iPhone, 200%: a diploma's run, Review in Division; issue 286).
   */
  function correction({ fact, lead = "", teach = "", how = "", copy = true }) {
    const span = (className, textContent) => Object.assign(document.createElement("span"), { className, textContent });
    // As app.js's wordsNode: what is drawn, then the same words for VoiceOver. Only the shape matters here, not what is said.
    const withWords = (className, text) => {
      const node = span("with-words", "");
      node.append(span(className, text), span("sr-only", text));
      return node;
    };
    const miss = document.createElement("p");
    miss.className = "feedback bad";
    miss.append(lead || "Not quite. ", withWords("num", fact));
    // Under the fact: Division's times fact, where the screen teaches it, and the way to reach the fact, where that is switched on.
    for (const [name, words] of [["teach", teach], ["how", how]]) if (words) miss.append(span(name, words));
    if (copy) miss.append(" ", withWords("", "Now type it."));   // against the clock, and in Learn, no miss is copied
    return miss;
  }

  // ---------- Balloon pop (Issue #286, plans/286-four-games.md) ----------

  /**
   * A round of Balloon pop, over Leo's street. The page is laid out when this is called, so app.js calls it before the first
   * question: the balloons start from where they are then.
   *   card, head, bar      quizFrame's card, its top row, and the bar in that
   *   count, clock, pause  what else is in the top row: the count, and the stopwatch and Pause, or null
   *   question, sky        balloonWidget's two nodes. Its balloons read their places from the page, so it does not change
   *   cap, feedback        the bar for one question's time, or null, and the line about an answer
   *   total, says          how many questions there are, and the longest the sign has to hold (app.js, roomSays)
   *   floats, house, road, leo   whether the balloons race a clock; the side's house, the walk's road, and the dog's drawing
   *   younger    null, or Plus and Minus's round (task 6.1): { under, sample, back }. The sign then holds the question and
   *              `under`, the line a missed take-away's adding fact is written in, and no line of words (`feedback`, `cap`,
   *              `count`, `clock` and `pause` are null). `sample` is the widest adding line, drawn as it is written, for
   *              the sign to be made for once; `back` is the head's link, which becomes the round arrow. `says.fact` is the
   *              level's widest question. The street is the green house's.
   * Returns { progress(pct), next(), leave() }: the bar, a question is up, and the round is over or was left.
   */
  function balloons({ card, head, bar, count, clock, pause, question, sky, cap, feedback, total, says, floats, house, road, leo, younger = null }) {
    const lead = Object.assign(document.createElement("p"), { className: "look-lead", textContent: "Tap the right answer." });
    lead.setAttribute("aria-hidden", "true");   // the page before the round says it for a reader, and each question asks "Is it 12, 14, 16 or 18?"
    const slot = document.createElement("div"), board = document.createElement("div");
    slot.className = "look-words";
    if (!younger) slot.append(lead, feedback);
    board.className = "look-board";
    board.append(question, ...(younger ? [younger.under] : [slot]), ...(cap ? [cap] : []));

    const far = drawing("look-behind"), posts = [drawing("look-post"), drawing("look-post")], street = drawing("look-homes"), grass = drawing("look-grass", ART.grassEdge);
    far.append(drawing("look-far", ART.hills(LIGHT)), drawing("look-cloud", ART.cloud), drawing("look-cloud", ART.cloud), ...posts);
    street.append(drawing("look-yards", ART.yards(house)), roadFor(road, leo, true), grass);
    head.after(far, street, board, sky);

    const face = drawing("look-face"), parts = drawing("look-parts");
    parts.append(...Array.from({ length: total }, () => document.createElement("span")));
    face.dataset.coat = leo.dataset.coat;
    face.append(faceOf(leo.querySelector("svg"), "56 4 42 40", ", .smile, .lv-crown, .lv-bandana, .lv-star"));
    // The younger bar has no parts: the face walks along it to the balloon, as Play's goes to the bone.
    bar.append(...(younger ? [] : [parts]), drawing("look-goal", ART.goals.balloon), face);
    if (younger) {
      younger.back.classList.add("look-back");
      younger.back.setAttribute("aria-label", YOUNGER_BACK.round);   // the round arrow's name on every younger screen (question 7)
      younger.back.append(drawing("look-arrow", ART.back));
    }
    if (pause) pause.classList.add("look-pause");
    // The longest the two tags can say. A round of twenty is never ten minutes long unless it is left standing, and then the tag only grows.
    const tags = { count: clock ? 2 : 1, letters: (total + " / " + total).length + (clock ? 5 : 0) };

    const fit = refitted(layOut);
    let last;   // the first of a correction's nodes once the next question is up under it, null where there was none, and undefined before the first
    let sizes = null;
    let pointed = null, tapped = false;   // the balloon the drawn hand is on (task 6.3), and whether its one tap is done

    /**
     * Where the hand goes in a balloon: the number's text box, and the tick's (the lit balloon's ::before, from its top right,
     * which the hand stays off). Null where no room inside its outline holds a hand of LEAST_HAND.
     */
    function balloonRoom(lane) {
      const b = lane.firstElementChild || lane, range = document.createRange(), cs = getComputedStyle(b), seen = getComputedStyle(b, "::before");
      range.selectNodeContents(b.firstChild);
      let tick = null;
      if (seen.content !== "none" && seen.display !== "none") {
        const r = b.getBoundingClientRect(), w = parseFloat(seen.width), h = parseFloat(seen.height), right = r.right - parseFloat(cs.borderRightWidth) - parseFloat(seen.right), top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(seen.top);
        tick = { left: right - w, right, top, bottom: top + h };
      }
      return shapedRoom(b, range.getBoundingClientRect(), [tick], "ellipse");
    }
    /** Draw the hand in the balloon it points at, or take it away where the balloon has no room (the device was turned, or the text grown). */
    function placeHand() {
      if (!pointed) return;
      const b = pointed.firstElementChild || pointed, was = b.querySelector(".look-hand"), room = balloonRoom(pointed);
      if (!room) {
        if (was) was.remove();
        // A shown question must still say which balloon, so with no room for the hand that balloon is lit instead, as Play's key is.
        if (pointed.parentElement.classList.contains("showing")) pointed.classList.add("right", "lit");
        return;
      }
      const hand = drawnHand(room);
      if (was) { was.classList.toggle("look-hand-flip", room.flip); was.style.cssText = hand.style.cssText; return; }
      if (tapped) hand.classList.add("look-hand-still");
      hand.addEventListener("animationend", () => { tapped = true; hand.classList.add("look-hand-still"); });
      b.append(hand);
    }
    const heard = new MutationObserver(() => {
      slot.classList.toggle("look-corrected", feedback.textContent !== "");
      slot.classList.toggle("look-last", Boolean(last) && feedback.firstChild === last);
    });
    if (feedback) heard.observe(feedback, { childList: true, characterData: true, subtree: true });

    /**
     * The website's question size in this window and text size, which the younger sign's may not be smaller than. Read from a
     * copy of the question as the app draws it without the look: the look's classes come off the page while it is measured,
     * and go back before it is drawn again, with the page where it was (as Play's does).
     */
    function today() {
      const own = ["look-walk", "look-adventure", "look-balloons", "look-younger", "look-phone", "look-wide", "look-scrolls", "look-front", "look-two", "look-add-beside"].filter((c) => BODY.classList.contains(c));
      const y = window.scrollY, copy = document.createElement("div"), line = question.cloneNode(true);
      copy.className = "card quiz";
      copy.style.visibility = "hidden";
      line.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
      copy.append(line);
      BODY.classList.remove(...own);
      card.parentNode.append(copy);
      const px = parseFloat(getComputedStyle(line.querySelector(".num")).fontSize);
      copy.remove();
      BODY.classList.add(...own);
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
      return px;
    }
    /** How wide the widest adding line is, in ems, measured on a copy of `sample` at 100 px. */
    function addWidth() {
      const probe = drawing("look-board look-probe look-probe-line"), line = document.createElement("p");
      line.className = younger.under.className;
      line.append(younger.sample.cloneNode(true));
      probe.append(line);
      card.append(probe);
      const wide = line.getBoundingClientRect().width / 100;
      probe.remove();
      return wide;
    }

    function layOut() {
      const W = window.innerWidth, H = window.innerHeight, safe = fit.safe(), text = textSize(), lineEm = lineWidth(card, question, says.fact);
      const onSign = (s) => {
        put({ left: s.left, right: s.right, round: s.round, top: s.top, tag: s.tag, words: s.words, question: s.question, "sign-x": s.signX, "sign-y": s.signY, "sign-w": s.signW });
        if (younger) {
          put({ add: s.addPx, "add-gap": s.gap, "add-w": s.addW });
          BODY.classList.toggle("look-add-beside", s.beside);   // the adding line beside the question, and not under it
        }
        BODY.classList.toggle("look-phone", s.phone);   // the sign's margins, which are measured here
        BODY.classList.toggle("look-wide", s.wide);
        return signTall();
      };
      sizes = younger
        ? pmBalloonSizes({ W, H, safe, text, lineEm, addEm: addWidth(), todayPx: today() }, onSign)
        : balloonSizes({ W, H, safe, text, lineEm, floats, keys: pause ? 2 : 1, tags }, onSign);
      const s = sizes;
      put({ "sign-h": s.signH, "page-h": s.pageH, grass: s.foot, "sky-x": s.skyX, "sky-y": s.signEnd, "sky-w": s.skyW, "sky-h": s.skyH, balloon: s.balloon, "balloon-font": s.font, "balloon-long": s.longFont });
      s.rests.forEach((rest, i) => put({ ["rest-" + (i + 1)]: rest }));
      BODY.style.setProperty("--look-scale", s.scale.toFixed(4));
      for (const [name, on] of [["look-scrolls", s.pageH > H], ["look-front", s.front], ["look-two", s.two]]) BODY.classList.toggle(name, on);
      posts.forEach((post, i) => {   // they stand behind the houses, as the sign's on Home do
        post.style.left = Math.round(s.signX + s.signW * (i ? 0.84 : 0.16) - (s.phone ? 5 : 7)) + "px";
        post.style.top = s.signEnd - 10 + "px";
        post.style.height = Math.max(0, Math.round(s.feet - 40 * s.scale - s.signEnd + 10)) + "px";
      });
      placeHand();   // the hand follows its balloon, or goes where there is no room for it
      if (last !== undefined) inView();   // a question is up, and the page may only now be taller than the window
    }
    /** A page taller than the window (the largest text on a small one) is brought to the sign and the balloons. Any other stays where it is. */
    function inView() {
      if (sizes.pageH <= window.innerHeight) return;
      const dy = G.padScroll(board.getBoundingClientRect().top - 8, sky.getBoundingClientRect().bottom, window.innerHeight);
      if (dy > 0) window.scrollBy({ top: dy, behavior: "instant" });
    }

    /** How tall the sign is: the question, the taller of the line and the longest correction, and the bar. Made once for the round, so it never changes size. */
    function signTall() {
      const probe = drawing("look-board look-probe"), words = drawing("look-words"), line = question.cloneNode(true);
      line.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      if (younger) {   // the question and its adding line, which keeps its room whether it shows or not
        const add = younger.under.cloneNode(false);
        add.append(younger.sample.cloneNode(true));
        probe.append(line, add);
      } else {
        words.append(lead.cloneNode(true), correction(says.miss));   // the two share one place, so it is as tall as the taller
        probe.append(line, words, ...(cap ? [cap.cloneNode(true)] : []));
      }
      card.append(probe);
      const tall = Math.ceil(probe.getBoundingClientRect().height);
      probe.remove();
      return tall;
    }

    const unpaint = paint("look-walk", LIGHT);
    BODY.classList.add("look-adventure", "look-balloons", ...(younger ? ["look-younger"] : []));
    fit.start();
    return {
      progress(pct) { bar.style.setProperty("--look-pct", pct.toFixed(1) + "%"); },
      /** A question is up. A correction that is still there is about the last one, so it goes pale. */
      next() {
        last = feedback ? feedback.firstChild : null;
        slot.classList.toggle("look-last", last !== null);
        inView();
      },
      /** Put the drawn hand on `lane`'s balloon; false, and nothing drawn, where it has no room for one (task 6.3). */
      hand(lane) {
        if (!younger || !balloonRoom(lane)) return false;
        pointed = lane;
        tapped = false;
        placeHand();
        return true;
      },
      noHand() {
        for (const x of sky.querySelectorAll(".look-hand")) x.remove();
        pointed = null;
      },
      leave() { heard.disconnect(); fit.stop(); clearHeld(); unpaint(); }
    };
  }

  // ---------- Tag Shuffle (Issue #320, plans/320-collar-shuffle.md, Step 3) ----------

  /**
   * A round of Tag Shuffle, over Leo's street (task 3.1): the sign under the top row, the street behind it, and the six gold
   * tags on the lawn, laid out by tagSizes. app.js makes every part, says every line, and keeps the six buttons where they
   * are; here they are placed, the sign is made once for the longest it has to say, and each cap is drawn (cap, below).
   *   card, head, bar, count   tagScreen's card, its top row, and that row's bar and "0 / 8"
   *   sign, fact, line         the sign, the fact on it (drawn, aria-hidden), and the line under it, which focus may wait on
   *   swapCount, actions       "Swap 1 of 3", and the row with Ready and Next swap. Both go into the sign: the count before
   *                            the line, as the drawings have it ("Swap 1 of 3. Keep your eyes on it!"), and the buttons under it
   *   lawn, buttons            the group of six and its buttons, in the order of the keys 1 to 6
   *   total                    how many facts the round has: the bar has a part for each
   *   says                     { fact, lines, button }: the widest fact the sign can show (a node, with its answer), every line
   *                            it can say, and whether this round shows Ready or Next swap
   *   house, road, leo         the side it is played on, the walk's road, and the dog's drawing
   *   younger                  null, or Plus and Minus's round (task 7.5 of plans/329-pm-look-and-games.md): { under, sample, answer, back }.
   *                            The sign then holds the fact alone, centred, with `under` (the line a missed take-away's adding fact is
   *                            written in) under it, and no line of words, no swap count, no Ready or Next swap and no "Woof!"
   *                            (`swapCount` and `actions` are null). `sample` is the widest adding line, `answer` the largest number
   *                            the "which tag" form may show, and `back` the head's link, which becomes the round arrow. `says.fact`
   *                            and `says.asked` are the level's widest fact with and without its answer. The street is the green
   *                            house's (`house` is "pm"), the bar has no parts, and the tags are drawn by `tag` (below): with a tick
   *                            when lit, in the done-with paint (by color, never by opacity) when done with, lifted while they glide.
   * The sign is before the lawn in the page, so VoiceOver meets it first, and the buttons stay in the lawn, in their order.
   * Returns { progress(pct), next(), woof(), cap(face, was), glide(p, q, ms), settle(), leave() }: the bar; a fact is up;
   * Leo's written woof on a find (task 3.4); a cap's drawing for a face (a number, or a picture's id) for app.js to put in a
   * button, turning over from `was`; the two tags at spots p and q trading places on two arcs (task 3.3); the swap is over;
   * and the round is over or was left. Under Less motion app.js rings the two tags itself, and nothing is drawn between them.
   * The younger option also has hand(spot, shown) and noHand() (task 7.7): the drawn hand on a tag, as Play's is on a key; hand is false, and
   * draws nothing, where the tag has no room for it.
   */
  function tags({ card, head, bar, count, sign, fact, line, swapCount, actions, lawn, buttons, total, says, house, road, leo, younger = null }) {
    // The sign is the look's board. Its words are read, so their holder is not a drawing (which is hidden from a reader).
    const words = document.createElement("div");
    words.className = "look-words";
    line.before(words);
    words.append(...(swapCount ? [swapCount] : []), line);
    // The younger sign has no line of words drawn: the status line stays in the page for a reader (look.css hides it from the eye
    // alone) and app.js still announces it, so a screen reader hears what the older game's sign says.
    if (younger) sign.append(younger.under);
    else sign.append(actions);
    sign.classList.add("look-board");
    fact.classList.add("look-tagfact");

    const far = drawing("look-behind"), posts = [drawing("look-post"), drawing("look-post")], street = drawing("look-homes"), grass = drawing("look-grass", ART.grassEdge);
    far.append(drawing("look-far", ART.hills(LIGHT)), ...posts);
    street.append(drawing("look-yards", ART.yards(house)), roadFor(road, leo, false), grass);
    // Leo's written woof on a find (question 11), in a bubble just before his head, as drawn (E7). Only drawn: the sign's
    // line, "You found it!", is what a reader hears, so the find is not said twice. Shown by woof(), gone at the next fact.
    // The younger side has no "Woof!" (the owner's pick, 2026-12-09): Leo takes his happy pose instead (happy, below).
    const woofs = drawing("look-woof");
    woofs.textContent = "Woof!";
    woofs.hidden = true;
    if (!younger) street.querySelector(".look-road").append(woofs);
    head.after(far, street);
    if (younger) {
      younger.back.classList.add("look-back");
      younger.back.setAttribute("aria-label", YOUNGER_BACK.round);   // the round arrow's name on every younger screen (question 7)
      younger.back.append(drawing("look-arrow", ART.back));
    }

    const face = drawing("look-face"), parts = drawing("look-parts");
    parts.append(...Array.from({ length: total }, () => document.createElement("span")));
    face.dataset.coat = leo.dataset.coat;
    face.append(faceOf(leo.querySelector("svg"), "56 4 42 40", ", .smile, .lv-crown, .lv-bandana, .lv-star"));
    // The younger bar has no parts: the face walks along it to the tag, as Balloons' goes to its balloon.
    bar.append(...(younger ? [] : [parts]), drawing("look-goal", ART.goals.tag), face);

    const fit = refitted(layOut), letters = younger ? 1 : (total + " / " + total).length;
    let sizes = null, lawnAt = { x: 0, y: 0 };
    // Nothing is drawn between two tags as they trade: a dashed loop or a joining line showed the eye where each tag went,
    // which is the game (the owner, 2026-12-05). A swap under way keeps its two spots, so a layout that moves the spots (the
    // iPad turned, or Larger Text changed) sends the two drawings to where the tags now are.
    let gliding = null, asked = false;   // asked: a fact has been up (next), so a layout brings the page back to it
    // The numbers in the sign's words are in the face the fact and the caps have (figured), whose nought has no line through
    // it, as on every other sign of the look. app.js writes each line as plain words; they are redrawn as they arrive.
    const plain = (n) => [...n.childNodes].some((c) => c.nodeType === 3 && /\d/.test(c.data));
    const heard = new MutationObserver(() => { for (const n of [line, swapCount].filter(Boolean)) if (plain(n)) figured(n, n.textContent); });
    heard.observe(words, { childList: true, characterData: true, subtree: true });

    function layOut() {
      // Measured at each layout, as Balloon pop's is: the page's own font may arrive after the first one (refitted).
      const W = window.innerWidth, H = window.innerHeight, lineEm = factWidth();
      sizes = tagSizes({ W, H, safe: fit.safe(), text: textSize(), lineEm, letters, todayPx: younger ? today() : 0, younger: Boolean(younger) }, (on) => {
        put({ left: on.left, right: on.right, round: on.round, top: on.top, tag: on.tag, words: on.words, question: on.question, "sign-x": on.signX, "sign-y": on.signY, "sign-w": on.signW });
        if (younger) put({ add: on.addPx });
        BODY.classList.toggle("look-phone", on.phone);   // the sign's margins, which are measured here
        BODY.classList.toggle("look-wide", on.wide);
        BODY.classList.toggle("look-shuffle-beside", on.beside);
        return signTall();
      });
      const s = sizes, first = s.spots[0];
      // The lawn is the box round the six buttons, and each button is placed in it: the two rows of three never move.
      const lawnX = first.x - s.hitW / 2, lawnY = first.y - s.hitUp;
      lawnAt = { x: lawnX, y: lawnY };
      put({
        "sign-h": s.signH, "page-h": s.pageH, grass: s.grass, "shuffle-leo": s.dog, "shuffle-leo-x": s.dogX,
        "shuffle-lawn-x": lawnX, "shuffle-lawn-y": lawnY, "shuffle-lawn-w": 2 * s.cell + s.hitW, "shuffle-lawn-h": s.rowH + s.hitH, "shuffle-hit-w": s.hitW, "shuffle-hit-h": s.hitH, "shuffle-cap": s.cap, "shuffle-ring": s.ring
      });
      buttons.forEach((b, i) => {
        b.style.setProperty("--look-spot-x", Math.round((s.spots[i].x - s.hitW / 2 - lawnX) * 100) / 100 + "px");
        b.style.setProperty("--look-spot-y", Math.round((s.spots[i].y - s.hitUp - lawnY) * 100) / 100 + "px");
      });
      BODY.style.setProperty("--look-scale", s.scale.toFixed(4));
      BODY.style.setProperty("--look-shuffle-k", s.k.toFixed(4));
      BODY.classList.toggle("look-scrolls", s.pageH > H);
      posts.forEach((post, i) => {   // the sign's two posts, behind the houses, where it stands over the tags
        post.hidden = s.beside;
        post.style.left = Math.round(s.signX + s.signW * (i ? 0.84 : 0.16) - (s.phone ? 5 : 7)) + "px";
        post.style.top = s.signEnd - 10 + "px";
        post.style.height = Math.max(0, Math.round(s.feet - 40 * s.scale - s.signEnd + 10)) + "px";
      });
      if (gliding) arcs(...gliding);
      if (!woofs.hidden) liftWoof();
      if (asked) inView();   // as Balloon pop's: in a turned window the page may only now be taller than it, or the tags below it
      placeHand();   // the hand follows its tag, or goes where there is no room
    }

    /**
     * How wide the widest fact is in its own font size, at 100 px on a sign as wide as it needs (look.css, look-probe-line):
     * the wider of it answered (says.fact) and asked (says.asked), since a "?" is wider than a boxed one-digit answer.
     */
    function factWidth() {
      const probe = drawing("look-board look-probe look-probe-line");
      card.append(probe);
      let w = 0;
      // The younger sign also holds the "which tag" form, so the question is sized for the widest of the three.
      for (const fact of [says.fact, says.asked, younger && whichLine()].filter(Boolean)) {
        const copy = fact.cloneNode(true);
        copy.classList.add("look-tagfact");
        probe.append(copy);
        w = Math.max(w, copy.getBoundingClientRect().width / 100);
        copy.remove();
      }
      probe.remove();
      return w;
    }

    /**
     * How tall the sign is: the widest fact, as asked ("?") and as answered, whichever stands taller; the tallest of all its
     * lines (each in the one place, as they take turns); and the button where the round has one. Made once for each size,
     * so the sign never changes height in a round.
     */
    function signTall() {
      if (younger) return youngerTall();
      const probe = drawing("look-board look-probe"), lines = drawing("look-words look-said-all");
      for (const said of says.lines) { const p = Object.assign(document.createElement("p"), { className: "tag-line" }); figured(p, said); lines.append(p); }
      probe.append(lines);
      if (says.button) {
        const row = actions.cloneNode(true), key = row.querySelector(".btn");
        row.querySelectorAll(".btn").forEach((b) => { b.hidden = b !== key; b.removeAttribute("id"); });
        probe.append(row);
      }
      card.append(probe);
      let tall = 0;
      for (const fact of [says.fact, says.asked].filter(Boolean)) {
        const copy = fact.cloneNode(true);
        copy.classList.add("look-tagfact");
        probe.prepend(copy);
        tall = Math.max(tall, Math.ceil(probe.getBoundingClientRect().height));
        copy.remove();
      }
      probe.remove();
      return tall;
    }

    /**
     * The younger sign's height: the tallest of the widest fact asked and answered with the adding line's room under it (kept whether
     * it shows or not), and the "which tag" form. Made once for each size, so the sign never changes height in a round.
     */
    function youngerTall() {
      const probe = drawing("look-board look-probe"), add = younger.under.cloneNode(false);
      add.append(younger.sample.cloneNode(true));
      card.append(probe);
      let tall = 0;
      for (const first of [says.fact, says.asked, whichLine()].filter(Boolean)) {
        const copy = first.cloneNode(true);
        copy.classList.add("look-tagfact");
        probe.replaceChildren(copy, add.cloneNode(true));
        tall = Math.max(tall, Math.ceil(probe.getBoundingClientRect().height));
      }
      probe.remove();
      return tall;
    }

    /**
     * The "which tag" form of the sign (task 7.5): the answer beside a small hung tag whose cap shows the asked "?", in the blue
     * and with the line every asked fact has. Sized in em of the sign's question, so the one drawing is measured and shown. It is
     * drawn only: the sign's words for a reader say "Which tag had 5?" (app.js).
     */
    function whichForm(answer) {
      const form = span("look-which", ""), tag = span("look-which-tag", askedHung(), true), num = span("look-which-num", String(answer));
      form.append(num, tag);
      return form;
    }
    /** A line of the sign for the "which" form of the widest answer, as the other lines are: a paragraph with the question's class. */
    function whichLine() {
      const line = document.createElement("p");
      line.className = fact.className;
      line.append(whichForm(younger.answer));
      return line;
    }

    /**
     * The website's question size in this window and text size, which the younger sign's may not be smaller than (Balloons' is
     * the one it is held to: games-today.json). Read from a copy of the question as the website's Balloons draws it, without the
     * look: the look's classes come off the page while it is measured, and go back before it is drawn again, with the page where
     * it was.
     */
    function today() {
      const own = ["look-walk", "look-adventure", "look-shuffle", "look-younger", "look-phone", "look-wide", "look-scrolls", "look-shuffle-beside"].filter((c) => BODY.classList.contains(c));
      const y = window.scrollY, copy = document.createElement("div"), line = document.createElement("div"), num = document.createElement("span");
      copy.className = "card quiz";
      copy.style.visibility = "hidden";
      line.className = "question";
      num.className = "num";
      num.textContent = "8";
      line.append(num);
      copy.append(line);
      // The class today's Balloons has while it runs, which sets its question smaller on a phone (app.css). It is on the page only
      // while the copy is measured, and is taken off in the same breath, so it is not one of the classes clearHeld has to take off.
      const running = "balloon-run";
      BODY.classList.remove(...own);
      BODY.classList.add(running);
      card.parentNode.append(copy);
      const px = parseFloat(getComputedStyle(num).fontSize);
      copy.remove();
      BODY.classList.remove(running);
      BODY.classList.add(...own);
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
      return px;
    }

    /** A page taller than the window (the largest text in a low one) is brought to the sign and the tags. Any other stays where it is. */
    function inView() {
      if (!sizes || sizes.pageH <= window.innerHeight) return;
      const dy = G.padScroll(sign.getBoundingClientRect().top - 8, lawn.getBoundingClientRect().bottom + 8, window.innerHeight);
      if (dy > 0) window.scrollBy({ top: dy, behavior: "instant" });
    }

    /**
     * Lifts Leo's woof, where it must, so its foot is 4 px over the top row of tags (a phone held sideways at the largest
     * text, where the tags start close under the road); anywhere else it hangs from his head as drawn.
     */
    function liftWoof() {
      woofs.style.removeProperty("--look-woof-up");
      const over = woofs.getBoundingClientRect().bottom + 4 - Math.min(...buttons.map((b) => b.getBoundingClientRect().top));
      if (over > 0) woofs.style.setProperty("--look-woof-up", Math.ceil(over) + "px");
    }

    /** The middle of the disc at a spot, on the lawn: where each tag's cap and rings are centred (tagSizes, spots). */
    const middle = (spot) => ({ x: sizes.spots[spot].x - lawnAt.x, y: sizes.spots[spot].y - lawnAt.y });

    /** How far each arc of a swap between spots p and q bows out from the line between them, so the two pass side by side. */
    function bow(p, q) {
      const a = middle(p), b = middle(q);
      return Math.min(Math.hypot(b.x - a.x, b.y - a.y) * 0.3, sizes.cell * 0.45);
    }

    /** Sets where the two drawings of a swap between spots p and q travel to, and how far out each arc goes, as the spots are now. */
    function arcs(p, q) {
      const a = middle(p), b = middle(q), dx = b.x - a.x, dy = b.y - a.y, long = Math.hypot(dx, dy) || 1, lift = bow(p, q);
      const nx = (-dy / long) * lift, ny = (dx / long) * lift;
      [[p, dx, dy, nx, ny], [q, -dx, -dy, -nx, -ny]].forEach(([spot, x, y, ax, ay]) => {
        const art = buttons[spot].querySelector(".look-tagart");
        if (!art) return;
        art.style.setProperty("--look-glide-x", Math.round(x) + "px");
        art.style.setProperty("--look-glide-y", Math.round(y) + "px");
        art.style.setProperty("--look-arc-x", Math.round(ax) + "px");
        art.style.setProperty("--look-arc-y", Math.round(ay) + "px");
      });
    }

    /** A cap's face: a number in the clicker's figures, sized by its digits (look.css), or a picture's key (look-art.js). */
    function capFace(shown, how) {
      const face = span("look-capface", "");
      if (typeof shown === "number") { face.textContent = String(shown); face.dataset.digits = String(Math.min(4, String(shown).length)); }
      else { face.innerHTML = how === "done" ? doneSvg(ART.cap(shown)) : ART.cap(shown); face.dataset.picture = shown; }
      return face;
    }

    // Leo's happy pose on the younger side (task 7.5): the older look only closed his eyes, too small to see on a phone. With a
    // raised tail, an open mouth and lifted ears (look.css, look-glad) it reads at his size; it is still, so Less motion keeps it.
    if (younger) {
      const mouth = document.createElementNS("http://www.w3.org/2000/svg", "g");
      mouth.setAttribute("class", "look-mouth");
      mouth.innerHTML = '<path d="M80.5 33.5q2 8.5 9 7.5q4.5-1 5.5-6.5z" fill="#7a2e2e" stroke="#3a2718" stroke-width="1.3" stroke-linejoin="round"/><path d="M84.5 38.2q2.2 3.2 5 1.6" fill="none" stroke="#e88a8a" stroke-width="2" stroke-linecap="round"/>';
      const head = leo.querySelector(".head");
      if (head) head.append(mouth);
    }
    // The drawn hand on a tag (task 7.7 of plans/329-pm-look-and-games.md, question 11), as task 5.0 drew it for Tag Shuffle: wholly
    // inside the tag's button, under, right or left of its number or picture, clear of the tick; it may cross the cap's rim, since a
    // cap is too small to hold a hand beside its number on a phone. Where no room holds a hand of LEAST_HAND it is left out (the owner's
    // pick, 2026-12-09), so a find shows it on an iPad only.
    let pointed = null, handEl = null, tapped = false, lit = false, question = false;   // the tag's button, the hand now drawn, whether its one tap is done, whether a shown question's tag is lit for want of room, and whether the hand is the question

    /**
     * Where the hand goes on a tag: the box of its face (a number's text, or a picture's own shapes: every shape but the cap's two
     * rims, which are circles of radius 120 or more in the picture's 280-unit box and are the whole cap), and the tick's where it shows.
     * The button is the target, with no edge and square corners, as the drawing measured it. Null where there is no room.
     */
    function tagRoom(b) {
      // A cap that has just turned holds the face it was and the face it is; the one shown is the back (look.css, look-capturn).
      const face = b.querySelector(".look-capback") || b.querySelector(".look-capface");
      if (!face) return null;
      let mark;
      const svg = face.querySelector("svg");
      if (svg) {
        const boxes = [...svg.querySelectorAll("path, circle, rect, ellipse, polygon, polyline, line")].filter((x) => !(x.tagName === "circle" && Number(x.getAttribute("r")) >= 120)).map((x) => x.getBoundingClientRect());
        if (!boxes.length) return null;
        mark = { left: Math.min(...boxes.map((r) => r.left)), right: Math.max(...boxes.map((r) => r.right)), top: Math.min(...boxes.map((r) => r.top)), bottom: Math.max(...boxes.map((r) => r.bottom)) };
      } else {
        const range = document.createRange();
        range.selectNodeContents(face);
        mark = range.getBoundingClientRect();
      }
      const tick = b.querySelector(".look-tagtick"), cs = tick && getComputedStyle(tick), seen = Boolean(tick) && cs.display !== "none" && cs.visibility !== "hidden";
      return handPlaceIn({ target: b.getBoundingClientRect(), mark, avoid: [seen ? tick.getBoundingClientRect() : null], shape: "rounded", edge: 0, radius: 0 });
    }
    /**
     * Draw the hand on the tag it points at, take it away where the tag has no room (the device was turned, or the text grown), or
     * leave it off a tag whose drawing was made again (the round relabels its buttons at every step, and a hand is only for the one
     * moment it was shown at). A shown question must still say which tag, so that tag is then lit instead (`lit`).
     */
    function placeHand() {
      if (!pointed) return;
      if (handEl && !handEl.isConnected) { pointed = handEl = null; return; }
      const room = tagRoom(pointed);
      if (!room) {
        if (handEl) { handEl.remove(); handEl = null; }
        if (question && !lit) { pointed.classList.add("tag-show"); lit = true; }
        return;
      }
      if (lit) { pointed.classList.remove("tag-show"); lit = false; }
      const hand = drawnHand(room);
      if (handEl) { moveHand(handEl, hand); return; }
      // It taps once, and then it is made still for good: a layout does not start the tap over. The tap counts as made once it has started,
      // not once it has ended: a page's first layouts (WebKit's come a few frames after the first) may take the hand away for a moment
      // for want of room and draw it again, and a hand drawn again must not tap a second time.
      if (tapped) hand.classList.add("look-hand-still");
      hand.addEventListener("animationstart", () => { tapped = true; });
      hand.addEventListener("animationend", () => hand.classList.add("look-hand-still"));
      pointed.append(hand);
      handEl = hand;
    }

    const unpaint = paint("look-walk", LIGHT);
    BODY.classList.add("look-adventure", "look-shuffle", ...(younger ? ["look-younger"] : []));
    fit.start();
    const api = {
      progress(pct) { bar.style.setProperty("--look-pct", pct.toFixed(1) + "%"); },
      next() { asked = true; woofs.hidden = true; if (younger) api.happy(false); inView(); },
      /** Leo woofs, in writing, while a found tag shows (task 3.4). */
      woof() { woofs.hidden = false; liftWoof(); },
      /** Leo's happy pose, on a find (task 7.5), or back to his usual one at the next fact. The younger side's alone. */
      happy(on) {
        const svg = leo.querySelector("svg");
        if (!svg) return;
        svg.classList.toggle("happy", on);
        svg.classList.toggle("look-glad", on);
      },
      /**
       * A tag drawn for a button, on the younger side (task 7.5): the cap's drawing (`cap`), and the tick that stands over the
       * ring on the right one. `how` is the tag's paint: "lit" (the right one: its loop and disc a pale green), "done" (done with:
       * every color of it a grey, by color and never by opacity), or nothing. The paint is in the drawing's own colors, so it holds
       * whatever the page's styles do; a number's face is painted by look.css (tag-done, tag-show, tag-right).
       */
      tag(shown, was, how) {
        const part = document.createDocumentFragment(), art = api.cap(shown, was, how), tick = span("look-tagtick", PM_TICK, true);
        part.append(art, tick);
        return part;
      },
      /** The sign's "which tag" form for `answer`: the number beside a small hung tag with a "?" on it (task 7.5). */
      which: whichForm,
      /**
       * Put the drawn hand on the tag at `spot`; false, and nothing drawn, where it has no room for one (task 7.7). `shown` says the
       * hand is the question (the first one): then a tag that loses its room later is lit instead, so the question still says which.
       */
      hand(spot, shown = false) {
        const b = buttons[spot];
        if (!younger || !tagRoom(b)) return false;
        api.noHand();
        pointed = b;
        question = shown;
        tapped = false;
        placeHand();
        return true;
      },
      /** Take the hand away: the tag was tapped, or the moment is over. */
      noHand() {
        for (const x of lawn.querySelectorAll(".look-hand")) x.remove();
        if (pointed && lit) pointed.classList.remove("tag-show");
        pointed = handEl = null;
        lit = question = false;
      },
      /**
       * A cap's drawing in its gold tag, for a button: `shown` is a number, or a picture's id (GamesCore.TAG_PICTURES), drawn as
       * the clicker's key. Hidden from a reader, since the button's own name says it. With `was`, a face it showed before and
       * not this one, the cap turns over from that face to this (task 3.3): Memory match's card turn on the cap alone, 0.28 s,
       * each face's back hidden. The turned state is the cap at rest, so where nothing moves (Less motion, or the system's
       * Reduce Motion, app.css) it simply shows the new face.
       */
      cap(shown, was, how) {
        const body = how === "done" ? doneSvg(ART.tag) : how === "lit" ? litSvg(ART.tag) : ART.tag, art = span("look-tagart", body, true), cap = span("look-tagcap", "");
        if (was === undefined || was === shown) cap.append(capFace(shown, how));
        else {
          const turning = span("look-capturn", ""), back = capFace(shown, how);
          back.classList.add("look-capback");
          turning.append(capFace(was, how), back);
          cap.append(turning);
        }
        art.append(cap);
        return art;
      },
      /**
       * The tags at spots p and q trade places on two arcs in `ms`, one on each side of the line between them, with nothing
       * drawn behind them. Only the drawings move: the buttons stay. app.js draws each tag in its new place when the time is
       * up (relabel), so a swap that stalled leaves nothing out of place.
       */
      glide(p, q, ms) {
        gliding = [p, q];
        arcs(p, q);
        for (const spot of [p, q]) {
          const art = buttons[spot].querySelector(".look-tagart");
          if (!art) continue;
          buttons[spot].classList.add("tag-gliding");
          art.style.setProperty("--look-glide-ms", ms + "ms");
          art.classList.add("look-gliding");
        }
      },
      /** The swap is over: no tag is left above the others. */
      settle() {
        gliding = null;
        buttons.forEach((b) => b.classList.remove("tag-gliding"));
      },
      leave() { heard.disconnect(); fit.stop(); clearHeld(); unpaint(); }
    };
    return api;
  }

  /**
   * Memory match, as a filled window: the cards on washing lines, and what to do on a sign over them (or beside them). app.js makes
   * every part, turns the cards, and says each sentence. Here they are placed, and the sign is made once, for the longest of them.
   *   card, head, bar, count   the game's card, its top row, and that row's bar and "2 / 6". The bar has a part for each pair
   *   line, left, key          what to do, the answer to "Which cards are left?", and that button's row. The answer takes the line's place until the next card is turned
   *   board, pairs             memoryBoard's two groups of cards, and how many pairs there are
   *   house, leo               the side it is played on, "mul" or "div", and the child's dog
   *   facts, digits            the facts dealt, as they are shown, and how many digits the longest answer has
   *   says                     { lines, left, end }: all the sign may have to say
   * The line is before the cards in the page as well, so VoiceOver meets it first. The cards stay in their own grids, whose
   * columns the arrow keys count (app.js, memoryBoard).
   * Returns progress(pct) for the bar; results(end), once the end's parts are in the card; and leave(), for when the child goes.
   */
  function clothesline({ card, head, bar, count, line, left, key, board, pairs, house, leo, facts, digits, says, younger }) {
    const sign = document.createElement("div"), slot = document.createElement("div"), press = younger ? null : key.querySelector(".btn");
    sign.className = "look-board" + (younger ? " look-pm-sign" : "");
    slot.className = "look-words";
    // The younger option has no line of words, no count of cards left and no key to ask (`line`, `left`, `key`, `count` and `says` are not
    // handed): its sign holds pictures only, drawn by `show` below, and its decks' names are for a screen reader alone.
    const pictures = younger ? drawing("look-pm-show") : null;
    if (younger) sign.append(pictures);
    else { slot.append(line.firstChild, left); line.remove(); sign.append(slot); }
    const far = drawing("look-behind"), posts = [0, 1, 2, 3].map(() => drawing("look-post")), basket = drawing("look-basket", ART.basket), ropes = drawing("look-ropes");
    leo.classList.add("look-leo");
    leo.setAttribute("aria-hidden", "true");
    board.before(far, sign);
    card.append(leo, basket);
    card.dataset.house = house;
    for (const h of younger ? [] : board.querySelectorAll(".deck h2")) {
      const name = span("look-name", h.firstChild.textContent);
      h.firstChild.remove();
      name.append(...h.childNodes);   // "Turn one" hangs beside the name, so the name does not move as it comes and goes
      h.append(name);
    }
    if (count) count.classList.add("sr-only");   // the bar has a part for each pair
    if (press) press.classList.add("look-press");
    // A ring of its own round each deck, shown round the one to turn next (look.css, .look-deckring). It is not the focus ring.
    const rings = younger ? [...board.querySelectorAll(".deck")].map((d) => { const ring = drawing("look-deckring"); ring.hidden = true; d.append(ring); return ring; }) : [];

    if (younger) {
      // The side's mark is the round arrow here as on every younger screen (question 7), named as Play names it.
      const back = head.querySelector(".pm-home-link");
      back.classList.add("look-back");
      back.setAttribute("aria-label", YOUNGER_BACK.round);
      back.append(drawing("look-arrow", ART.back));
    }
    const face = drawing("look-face"), parts = drawing("look-parts");
    parts.append(...Array.from({ length: pairs }, () => document.createElement("span")));
    face.dataset.coat = leo.dataset.coat;
    face.append(faceOf(leo.querySelector("svg"), "56 4 42 40", ", .smile, .lv-crown, .lv-bandana, .lv-star"));
    bar.append(parts, drawing("look-goal", ART.goals.cards), face);

    const fit = refitted(() => { layOut(); placeHand(); });
    let pointed = null, tapped = false;   // the card the drawn hand is on (task 6.3), and whether its one tap is done
    let end = null;   // the end's parts, once the last pair is found
    let seen = { kind: "start", ring: "q" };   // what the younger sign and rings show now (`show`)
    const heard = younger ? { observe() {}, disconnect() {} } : new MutationObserver(() => slot.classList.toggle("look-answered", left.textContent !== ""));   // the younger option has no words to watch
    if (!younger) heard.observe(left, { childList: true, characterData: true, subtree: true });

    /** Where the hand goes in a card: inside its rounded back, under, right or left of the sign, off the small letter. Null where no room holds one. */
    function cardRoom(button) {
      const sign = button.querySelector(".glyph"), range = document.createRange(), back = button.querySelector(".face.back");
      range.selectNodeContents(sign);
      return shapedRoom(button, range.getBoundingClientRect(), [button.querySelector(".back .letter").getBoundingClientRect()], "rounded", back);
    }
    /** Draw the hand on its card, or take it away where the card has no room (the device was turned, or the text grown). */
    function placeHand() {
      if (!pointed) return;
      const was = pointed.querySelector(".look-hand"), room = cardRoom(pointed);
      if (!room) { if (was) was.remove(); return; }
      const hand = drawnHand(room);
      if (was) { was.classList.toggle("look-hand-flip", room.flip); was.style.cssText = hand.style.cssText; return; }
      if (tapped) hand.classList.add("look-hand-still");
      hand.addEventListener("animationend", () => { tapped = true; hand.classList.add("look-hand-still"); });
      pointed.append(hand);
    }

    function layOut() {
      const W = window.innerWidth, H = window.innerHeight, safe = fit.safe();
      const sizes = younger ? pmLineSizes : lineSizes, text = textSize();
      const s = sizes({ W, H, safe, text, pairs, factEm: Math.max(...facts.map((f) => wide("look-cardfact", f))), digits, keyEm: press ? wide("look-press", press.textContent) : 0 }, (on) => {
        put({ left: on.left, right: on.right, round: on.round, top: on.top, words: on.words, "head-w": on.headW, "sign-x": on.signX, "sign-y": on.signY, "sign-w": on.signW });
        BODY.classList.toggle("look-phone", on.phone);   // the sign's margins, which are measured here
        BODY.classList.toggle("look-wide", on.wide);
        return younger ? pictureTall(pmSign(text, on.phone)) : signTall();
      });
      put({
        "sign-h": s.signH, foot: s.foot, "grid-x": s.gridX, "grid-w": s.gridW, "card-w": s.cardW, "card-h": s.cardH, "gap-x": s.gapX, "gap-y": s.gapY, tag: s.tag, key: s.keyH, "key-x": s.keyX, "key-y": s.keyY, "key-w": s.keyW, "key-font": s.keyFont,
        "questions-y": s.lines[0], "answers-y": s.lines[s.each], "over": s.over, corner: s.corner, fact: s.fact, sub: s.sub, answer: s.answer, letter: s.letter
      });
      BODY.style.setProperty("--look-cols", String(s.cols));
      BODY.classList.toggle("look-named", s.named && !younger);
      BODY.classList.toggle("look-signside", s.beside);
      if (younger) putYounger(s);

      // Where the key stood: the one key, or (the younger option) where Play again will be, so the dog stays clear of it before it comes.
      let keys = younger ? { x: s.again.x, w: s.again.w, y: s.again.y, h: s.again.h } : { x: s.keyX + (s.keyW - press.offsetWidth) / 2, w: press.offsetWidth, y: s.keyY, h: s.keyH };
      if (end) keys = endAt(s, W);
      put({ "page-h": s.pageH });
      BODY.classList.toggle("look-scrolls", s.pageH > H);
      const at = end && end.grew ? null : washersAt(s, { W, safe }, keys);   // where "Leo grew!" has his picture, he is not here twice
      leo.hidden = basket.hidden = !at;
      put(at ? { dog: at.d, "dog-x": at.x, "basket-x": at.basket, feet: at.foot } : { dog: 0, "dog-x": 0, "basket-x": 0, feet: 0 });
      hang(s, W);
      if (younger) bringIn();   // the page is its last length now
    }

    /** The park, the posts, and a line over each row of cards. The line's own posts hold the sign up where they are under it. */
    function hang(s, W) {
      const thick = s.phone ? 10 : 14, out = s.phone ? 8 : 26, l = Math.max(thick / 2 + 2, s.gridX - out), r = Math.min(W - thick / 2 - 2, s.gridX + s.gridW + out);
      const holds = !s.beside && l > s.signX + 14 && r < s.signX + s.signW - 14, from = holds ? s.signEnd - 10 : Math.max(0, s.lines[0] - 30), low = s.beside ? window.innerHeight - s.foot - 10 : s.boardEnd + (s.phone ? 12 : 26);
      const own = s.beside ? s.horizon + 14 * s.scale : s.lines[0] + 20;
      [[l, from, low], [r, from, low], [s.signX + 0.16 * s.signW, s.signEnd - 10, own], [s.signX + 0.84 * s.signW, s.signEnd - 10, own]].forEach(([x, y, to], i) => {
        Object.assign(posts[i].style, { left: Math.round(x - thick / 2) + "px", top: Math.round(y) + "px", height: Math.max(0, Math.round(to - y)) + "px" });
        posts[i].hidden = i > 1 && holds;
      });
      ropes.replaceChildren(...s.lines.map((y) => {
        const rope = drawing("look-rope", ART.line(Math.round(r - l)));
        Object.assign(rope.style, { left: Math.round(l) + "px", top: Math.round(y - 11) + "px" });
        return rope;
      }));
      far.replaceChildren(drawing("look-yard", ART.yard(W, s.pageH, s.horizon, s.scale, s.horizon + 60 * s.scale)), ...posts, ropes);
    }

    /**
     * What the younger option adds to the page's variables: the row of pictures, the backs (the sign big, the letter small), the ring's
     * measures, and where Play again stands. Then the picture on the sign and the ringed deck are drawn again at these sizes.
     */
    function putYounger(s) {
      put({ "pm-row": s.sign.inner, "pm-chip-h": s.sign.chipH, "pm-chip-w": s.sign.chipW, "pm-gap": s.sign.gap, "pm-chip-font": s.sign.glyph, "pm-arrow": s.sign.arrow, "pm-fact": s.sign.fact, "pm-tick": s.sign.tick,
        "pm-glyph": s.back.glyph, "pm-letter": s.back.letter, "ring-line": s.ring.line, "ring-pad": s.ring.pad, "ring-pad-x": s.ring.padX, "ring-pegs": s.ring.pegs, "ring-radius": s.ring.radius,
        "again-w": s.again.w, "again-h": s.again.h });
      draw();
    }

    /** The row of pictures on the sign, and the deck that is ringed, for `seen`. A sign is drawn again only when what it shows has changed. */
    function draw() {
      if (!younger) return;
      const { kind, fact, ring } = seen;
      const html = kind === "fact" ? '<span class="look-pm-fact">' + fact.a + "<b>" + fact.sign + "</b>" + fact.b + "<b>=</b><u>?</u></span>"
        : kind === "tick" ? '<span class="look-pm-tick">' + PM_TICK + "</span>"
        : '<span class="look-pm-chip look-pm-blue">+&#8202;\u2212</span>' + PM_ARROW + '<span class="look-pm-chip look-pm-yellow">=</span>';
      redraw(pictures, html);
      rings.forEach((r, i) => { r.hidden = ring !== "qa"[i]; });
      bringIn();
    }

    /**
     * What she taps next must be in the window: the ringed deck, or at the end Play again. A page taller than the window is only ever scrolled
     * down to it, the least that brings it in (G.padScroll), and never so far that the top of it is lost. It is asked again each time the page
     * is laid out, since the sizes of the first layout are not always the last.
     */
    function bringIn() {
      if (!BODY.classList.contains("look-scrolls")) return;
      const on = end ? end.keys : rings.find((r) => !r.hidden);
      if (!on) return;
      const b = on.getBoundingClientRect(), dy = G.padScroll(b.top - 8, b.bottom + 12, window.innerHeight);
      if (dy > 0) window.scrollBy({ top: dy, behavior: "instant" });
    }

    /** The end's keys, where the one key was. They and "Leo grew!" may make the page longer. Returns where they are. */
    function endAt(s, W) {
      // Younger, without "Leo grew!": Play again alone, where the key stood and as large as it is. With the card, the whole width, as the older end.
      const alone = younger && !end.grew, column = (s.beside && !end.grew) && !younger, y = column ? s.signEnd + 10 : alone ? s.again.y : s.beside ? s.pageH : s.keyY;
      put({ "end-x": column ? s.signX : alone ? s.again.x : s.left, "end-y": y, "end-w": column ? s.signW : alone ? s.again.w : W - s.left - s.right });
      const h = end.node.offsetHeight, row = [...end.keys.children].map((k) => k.getBoundingClientRect());
      s.pageH = Math.max(s.pageH, Math.ceil(y + h + s.foot));
      const x = Math.min(...row.map((k) => k.left));
      return { x, w: Math.max(...row.map((k) => k.right)) - x, y, h };
    }

    /** How wide `words` are, in their own font size, as look.css has them in `cls`. */
    function wide(cls, words) {
      const probe = drawing(cls + " look-probe look-probe-em");
      probe.textContent = words;
      card.append(probe);
      const w = probe.getBoundingClientRect().width / 100;
      probe.remove();
      return w;
    }

    /** How tall the sign is: as the tallest thing it may have to say. They all share one place, as the line and its answer do. */
    function signTall() {
      const probe = drawing("look-board look-probe"), words = drawing("look-words"), say = (cls, what) => Object.assign(document.createElement("p"), { className: cls, textContent: what });
      const done = drawing("look-found");
      done.append(...says.end.map((what, i) => say(i ? "look-aloud" : "look-all", what)));
      words.append(...says.lines.map((what) => say("feedback", what)), ...says.left.map((what) => say("memory-left-text", what)), done);
      probe.append(words);
      card.append(probe);
      const tall = Math.ceil(probe.getBoundingClientRect().height);
      probe.remove();
      return tall;
    }

    /** How tall the sign is: as tall as its row of pictures (`sg`, pmSign's), and not as the words it does not draw. The look's measuring copy holds the row alone. */
    function pictureTall(sg) {
      put({ "pm-row": sg.inner });
      const probe = drawing("look-board look-pm-sign look-probe");
      probe.append(drawing("look-pm-show"));
      card.append(probe);
      const tall = Math.ceil(probe.getBoundingClientRect().height);
      probe.remove();
      return tall;
    }

    const unpaint = paint("look-walk", LIGHT);
    BODY.classList.add("look-adventure", "look-washing");
    if (younger) BODY.classList.add("look-pm-cards");
    fit.start();
    return {
      progress(pct) { bar.style.setProperty("--look-pct", pct.toFixed(1) + "%"); },
      /**
       * The younger option: what the sign and the rings show now. `view` is { kind: "start" } for the two backs and the arrow between them, or
       * { kind: "fact", fact: { a, op, b } } for a question card that is up or a pair that waits (the fact with "?"), or { kind: "tick" } at the end;
       * and `ring`, "q" or "a", the deck to turn next, or none. The ringed deck is brought into view, as Play's answers are (G.padScroll).
       */
      show(view) {
        seen = view;
        draw();
      },
      /** Put the drawn hand on `button`'s card; false, and nothing drawn, where it has no room for one (task 6.3). */
      hand(button) {
        if (!younger || !cardRoom(button)) return false;
        pointed = button;
        tapped = false;
        placeHand();
        return true;
      },
      noHand() {
        if (pointed) for (const x of pointed.querySelectorAll(".look-hand")) x.remove();
        pointed = null;
      },
      /**
       * The last pair is found. `node` has the end's parts. Its two headings go on the sign. The facts are read and not drawn, since the
       * same ones are on the cards. "Leo grew!", where it is owed, is over the keys.
       */
      results(node) {
        if (younger) {
          // Play again is the one key, in the key's place, with the round arrow and no tag; the sign holds the tick alone. The heading is only heard.
          const grew = node.querySelector(".pm-grew"), keys = node.querySelector(".actions"), again = keys.querySelector(".pm-again");
          if (grew) for (const n of grew.querySelectorAll(".pm-grew-change, .pm-grew-place")) n.setAttribute("aria-hidden", "true");   // its words are for VoiceOver, its pictures are not
          // The side's mark is the round arrow in the head already, so the way home leaves the end: Play again is the one way on.
          for (const a of keys.querySelectorAll("a")) if (a !== again) a.remove();
          keys.className = "look-pair";
          again.className = "look-press look-key look-next look-pm-again";
          again.replaceChildren(drawing("look-pm-turn", PM_TURN));
          if (grew) grownCard(grew);
          node.append(...(grew ? [grew] : []), keys);
          end = { node, keys, grew };
          seen = { kind: "tick", ring: null };
          draw();
          layOut();
          return;
        }
        const [all, aloud] = node.querySelectorAll(":scope > h2, :scope > h3"), grew = node.querySelector(".dog-grew"), keys = node.querySelector(".actions"), chips = node.querySelector(".fact-list");
        const found = document.createElement("div");
        found.className = "look-found";
        all.classList.add("look-all");
        aloud.classList.add("look-aloud");
        found.append(all, aloud);
        chips.classList.add("sr-only");
        goKeys(keys, false);
        if (grew) grownCard(grew);
        node.append(found, chips, ...(grew ? [grew] : []), keys);
        slot.classList.add("look-done");
        end = { node, keys, grew };
        layOut();
      },
      leave() { heard.disconnect(); fit.stop(); clearHeld(); unpaint(); }
    };
  }

  // ---------- What Movie night and Wake the house share (Issue #286): the app's own words lie, unseen, over the drawn ones ----------

  /** How wide a word is in the app's own letters: `wide(word, bold)`, in parts of the letters' size, as the sums ask it. `clear` forgets them, for new letters. */
  function widths() {
    const known = new Map();
    let pen = null;
    return {
      clear: () => known.clear(),
      wide(word, bold) {
        const key = (bold ? "b" : "") + word;
        if (!known.has(key)) {
          if (!pen) pen = document.createElement("canvas").getContext("2d");
          pen.font = (bold ? "700" : "400") + " 100px " + getComputedStyle(BODY).fontFamily;
          known.set(key, pen.measureText(word).width / 100);
        }
        return known.get(key);
      }
    };
  }
  /** A weight of the letters is only fetched once something is set in it, and the sums need both from the start. `then` is called as each one is there. */
  function withLetters(then) {
    if (document.fonts) for (const weight of ["400", "700"]) document.fonts.load(weight + " 20px " + getComputedStyle(BODY).fontFamily).then(then, () => { /* the system's letters are measured then */ });
  }
  /** The words a child sees in one of the app's lines, without the ones that are only said. */
  function shownIn(node) {
    const copy = node.cloneNode(true);
    copy.querySelectorAll(".sr-only").forEach((n) => n.remove());
    return copy.textContent.replace(/\s+/g, " ").trim();
  }
  /** Puts a node at a box of the sums. `from` is the box its parent is at, for a part of something. */
  function placed(node, b, from = { x: 0, y: 0 }) {
    node.classList.add("look-at");
    for (const [what, v] of [["x", b.x - from.x], ["y", b.y - from.y], ["w", b.w], ["h", b.h]]) node.style.setProperty("--look-at-" + what, Math.round(v * 100) / 100 + "px");
  }
  /** The bar of a round: a part for each of `count`, the picture at its end, and the face of the child's dog, which runs along it. */
  function barOf(bar, count, goal, leo, coat) {
    const face = drawing("look-face"), parts = drawing("look-parts"), cut = faceOf(leo.firstChild, "56 4 42 40", ", .smile, .lv-crown, .lv-bandana, .lv-star");
    face.dataset.coat = coat;
    cut.removeAttribute("class");
    face.append(cut);
    parts.append(...Array.from({ length: count }, () => document.createElement("span")));
    bar.append(parts, drawing("look-goal", goal), face);
  }
  /** The box round some boxes. */
  function hull(list) { const x = Math.min(...list.map((b) => b.x)), y = Math.min(...list.map((b) => b.y)); return { x, y, w: Math.max(...list.map((b) => b.x + b.w)) - x, h: Math.max(...list.map((b) => b.y + b.h)) - y }; }
  /** Only what is new is drawn anew: a press changes a cushion and not the park. Says whether it was. */
  function redraw(holder, html) {
    if (holder.drawnAs === html) return false;
    holder.drawnAs = html;
    holder.innerHTML = html;
    return true;
  }
  /** A drawing as large as the page of the sums `L`. */
  const wholePage = (L, inner) => '<svg width="' + L.W + '" height="' + L.page + '" viewBox="0 0 ' + L.W + " " + L.page + '" focusable="false">' + inner + "</svg>";

  // ---------- Word problems, "Movie night" (Issue #286, plans/286-words-squares.md): the page ----------

  /**
   * The look of a round of Word problems. wordsScreen (app.js) holds it, and plays the game, says the words and keeps the record as it
   * does without it.
   *   name, coat, level, leo   the child's dog: what he is called, his coat, what he has grown into, and app.js's drawing of him
   *   digits    the most digits a number of the sentence and an answer can have in this round: { place, answer }
   *   choose    whether the answer is chosen from four
   *
   * Nothing of the card is moved in the page, no word of it is changed, and nothing is put into it but one layer at its start, which is
   * hidden from screen readers. In that layer are the picture, the cushions, and the words as they are drawn: a sentence to a row, as large as
   * the sheet allows. The app's own words lie over them, in the same place, and are not seen. So a reader finds one piece of text where
   * today there is one, and each line is said once and as the app says it. Numbers and signs on what can be pressed are the app's own,
   * and are seen.
   */
  function movie({ name, coat, level, leo, digits, choose }) {
    const layer = drawing("look-movie"), scene = drawing("look-film"), soft = drawing("look-film"), drawn = drawing("look-drawn");
    const fitted = refitted(() => { letters.clear(); draw(); }), letters = widths();
    let mine = null, tale = null, step = "build", built = "", task = "", L = null, unpaint = null, shownAt = 0, pressAt = -Infinity;
    // What the app changes by itself while a child builds and while Read it reads. It is told to nobody, so it is watched.
    const watch = new MutationObserver(() => draw());

    const page = (inner) => wholePage(L, inner);

    /** Works everything out from the window, the text size, and what the app's nodes say now, and puts it there. */
    function draw() {
      if (!tale) return;
      // A window can have no size for a moment, before it is laid out or as it closes. It is drawn for a small one then, and again when it has its size.
      const W = Math.max(280, window.innerWidth), H = Math.max(280, window.innerHeight), after = step === "right" || step === "miss", at = movieOf(tale.id), line = shownIn(mine.line);
      if (step === "build") task = shownIn(mine.instruction);   // in step two the same node says "Now solve it."
      // After a miss the app's line is "Not quite. " as a piece of its own, the fact, and the sentence. The first of them has a row of its own.
      const opens = step === "miss" ? mine.line.firstChild.textContent.trim() : "";
      L = movieSizes({
        W, H, safe: fitted.safe(), text: textSize(), step, place: at.place, digits, choose, crown: level > 3, wide: letters.wide,
        words: {
          lines: tale.lines, nouns: tale.nouns, build: task, lead: shownIn(mine.lead), early: step === "build" ? line : "", sure: tale.sure, yes: step === "build" ? tale.sure : shownIn(mine.result),
          quiet: after && (step === "miss" || built === "miss"), solve: shownIn(mine.instruction), told: after ? line.slice(opens.length).trim() : "", opens
        }
      });
      put({ "page-h": L.page, round: L.boxes.quit.w });
      BODY.classList.toggle("look-scrolls", L.page > H);
      const art = ART.movie(L, { place: at.place, step, plain: at.plain, alone: at.alone, level, name, symbols: window.DogArt.symbols });
      layer.style.background = "linear-gradient(" + art.sky[0] + ", " + art.sky[1] + " " + Math.round(art.to * 1000) / 10 + "%)";
      if (BODY.dataset.light !== art.light) { BODY.dataset.light = art.light; tellApp(art.light); }
      redraw(scene, page(art.svg));
      redraw(soft, page(cushions(art.spot)));
      words();
      top();
      pressed();
      watch.takeRecords();   // what was changed here
    }

    /** The cushions: the sentence's three places and the answer's, and the tiles. What each looks like is read from the app's own mine. */
    function cushions(spot) {
      const B = L.boxes, pad = L.pad, building = step === "build", tight = (text, b, size) => /^\d\d/.test(text) && text.length * MOVIE_DIGIT * size > b.w - (pad ? 48 : 32);
      const named = building ? shownIn(mine.line).toLowerCase() : "", good = !building && built !== "miss", right = step === "right";
      let s = places().map((node, i) => {
        const text = node.textContent.trim(), b = B.places[i];
        if (building && !text) return ART.cushion(b, { face: spot, here: named.includes(node.getAttribute("aria-label").split(",")[0].toLowerCase()), pad });
        return ART.cushion(b, { face: good ? "right" : "white", up: building ? (pad ? 4 : 3) : 0, tight: tight(text, b, L.digit), pad });
      }).join("");
      // The answer is picked, or it is not its turn: its cushion is as empty as the others were.
      s += ART.cushion(B.answer, { face: building || (choose && step === "solve") ? spot : right ? "right" : "white", pad });
      if (right) s += ART.movieTick(B.answer.x + B.answer.w - 4, B.answer.y + (pad ? 8 : 4), pad ? 19 : 12);
      if (building) s += [...mine.tray.children].map((node, i) => { const used = node.classList.contains("used"); return ART.cushion(B.tiles[i], { face: used ? "used" : "white", up: used ? 0 : pad ? 6 : 5, tight: tight(node.textContent.trim(), B.tiles[i], L.tileDigit), pad }); }).join("");
      return s;
    }
    /** The sentence's three parts, in the order they are read: what is pressed in step one, and the question's own after that. */
    const places = () => (step === "build" ? [...mine.sentence.querySelectorAll(".words-place")] : [...question().querySelectorAll(".num:not(.entry), .sign")].slice(0, 3));
    const question = () => mine.solve.querySelector(".question");

    /** The words on the sheet and on the blanket, each as movieSizes broke it, and the app's own words over them. */
    function words() {
      const B = L.boxes, S = L.story, out = [];
      // `px` has the letters' size and the row's height, and `bold`, which says it of a sentence where they differ.
      const block = (cls, b, parts, px) => {
        const n = document.createElement("div");
        n.className = cls;
        placed(n, { ...b, h: b.box === undefined ? b.h : b.box });
        n.style.fontSize = px.size + "px";
        n.style.lineHeight = px.line;
        n.append(...parts.map((t, i) => { const one = document.createElement("div"); one.textContent = glued(t, tale.nouns, fitting(px.size, b.w, px.bold ? px.bold(i) : !cls.includes("look-thin"), letters.wide)); return one; }));
        out.push(n);
        return n;
      };
      const sheet = block("look-tale", B.story, tale.lines, { size: S.size, line: S.line + "px", bold: (i) => i === tale.lines.length - 1 });
      [...sheet.children].forEach((n, i, all) => { if (i) n.style.marginTop = (i === all.length - 1 ? S.ask : S.gap) + "px"; });
      const { tell, lead, early, yes, solve, opens, told } = L.lines, quiet = step !== "build" && step !== "solve" && (step === "miss" || built === "miss");
      for (const [cls, l] of [["", tell], ["look-thin", early ? null : lead], ["", early], [quiet ? "look-thin look-quiet" : built === "miss" ? "" : "look-good", yes], ["", solve], ["", opens], ["", told]]) if (l) block("look-told-line " + cls, l, l.parts, l);
      // "=" and "?" of step one. In step two they are the question's own.
      if (step === "build") shownIn(mine.sentence.querySelector(".words-eq")).split(" ").forEach((t, i) => block("look-told-line num" + (i ? " look-empty" : ""), i ? B.answer : B.equals, [t], { size: L.digit, line: 1 }));
      drawn.replaceChildren(...out);
      // The app's own, unseen, where what they say is drawn.
      const line = (l) => ({ x: l.x, y: l.y, w: l.w, h: l.box === undefined ? l.h : l.box });
      const over = (node, l) => { placed(node, l); node.classList.add("look-unseen"); node.style.fontSize = "16px"; };
      over(mine.story, B.story);
      mine.story.style.fontSize = S.size + "px";
      mine.story.style.lineHeight = S.line + "px";
      if (step === "build") { over(mine.instruction, line(tell)); over(mine.lead, line(lead)); over(mine.line, early ? line(early) : { ...line(lead), h: 0 }); mine.line.setAttribute("role", "text"); }   // with nothing in it, it is over nothing
      else {
        mine.line.removeAttribute("role");   // after the answer a fact is in it twice, drawn and in words, and VoiceOver goes through its parts
        over(mine.result, line(yes));
        // "Now solve it." stays in the page after the answer, for a reader, and has no place on the picture any more.
        over(mine.instruction, solve ? line(solve) : { x: yes.x, y: yes.y + yes.h - 2, w: yes.w, h: 4 });
        if (told) over(mine.line, hull([opens, told].filter(Boolean).map(line)));
      }
    }

    /** Quit, the bar with its count, Read it and Stop. Held upright Stop has the bar's place, which is only taken from the eye. */
    function top() {
      const B = L.boxes, [readIt, stop] = mine.readRow.children;
      placed(mine.head.querySelector(".btn"), B.quit);
      placed(mine.bar, B.bar);
      placed(mine.count, B.count);
      mine.count.style.fontSize = L.tagSize + "px";
      placed(readIt, B.read);
      placed(stop, B.stop);
      readIt.style.fontSize = L.readSize + "px";
      stop.style.fontSize = L.stopSize + "px";
      mine.card.classList.toggle("look-onpad", L.pad);
      mine.card.classList.toggle("look-reading", !L.side && !stop.classList.contains("idle"));
      mine.bar.style.setProperty("--look-pct", (tale.n / tale.of * 100).toFixed(1) + "%");
    }

    /** What is pressed: the places, the tiles and Check, then the question's line and its keys or its four answers, then the one key on. */
    function pressed() {
      const B = L.boxes, row = hull([...B.places, B.answer]), wideKey = (node, b, px) => { placed(node, b); node.style.fontSize = px + "px"; };
      BODY.style.setProperty("--look-digit", L.digit + "px");
      if (step === "build") {
        placed(mine.sentence, row);
        places().forEach((node, i) => placed(node, B.places[i], row));
        const all = hull(B.tiles);
        placed(mine.tray, all);
        mine.tray.style.fontSize = L.tileDigit + "px";
        [...mine.tray.children].forEach((node, i) => placed(node, B.tiles[i], all));
        return wideKey(mine.check, B.check, L.checkSize);
      }
      placed(mine.solve, row);
      const line = question(), parts = [...line.querySelectorAll(".num:not(.entry), .sign")];
      placed(line, row, row);
      [...B.places, B.equals].forEach((b, i) => placed(parts[i], b, row));
      placed(line.querySelector(".entry-wrap") || line.querySelector(".entry"), B.answer, row);
      if (step !== "solve") return wideKey(mine.next, B.next, L.nextSize);
      const keys = mine.solve.querySelector(".keypad, .choices"), at = choose ? B.choose : B.pad, k = choose ? L.choose : L.key;
      placed(keys, at, row);
      for (const [what, v] of [["key-w", k.w], ["key-h", k.h], ["key-gx", choose ? k.g : k.gx], ["key-gy", choose ? k.g : k.gy], ["key-size", k.size], ["go-size", choose ? k.size : k.go]]) keys.style.setProperty("--look-" + what, Math.round(v * 100) / 100 + "px");
      keys.style.setProperty("--look-cols", k.cols);
    }

    const self = {
      /** The card's parts, once it is up and before its first story: { card, head, bar, count, story, readRow, result, instruction, lead, sentence, tray, check, solve, line, next }. */
      arrange(given) {
        mine = given;
        now = self;
        BODY.classList.remove("words-run");   // the website's way to fit a short window
        unpaint = paint("look-walk", "noon");
        BODY.classList.add("look-movies");
        layer.dataset.coat = coat;
        layer.append(scene, soft, drawn);
        mine.card.prepend(layer);
        barOf(mine.bar, given.of, ART.movieGoal, leo, coat);
        // A finger that looks for the story with VoiceOver finds it on the whole sheet, and step one's lines where they are drawn (the line of an early Check: words, above). A plain text is only
        // found where its own letters are, and they break and stand elsewhere than the drawn ones. The role is WebKit's own, so only the app has it: one
        // stop and the same words as without it. These nodes are the round's own, so it goes with them.
        for (const node of [mine.story, mine.instruction, mine.lead]) node.setAttribute("role", "text");
        mine.check.classList.add("look-press");
        mine.next.classList.add("look-press");
        // The second tap of a double tap on Next story lands where Check is now, or on a tile or a place of a page that was scrolled, as the second tap
        // on Check is let go by in step two (WORDS_SETTLE_MS, app.js). Only a press that began with a finger in the first half second of a story after the
        // first, when nobody has read it: a key and VoiceOver always count, and so do Quit and Read it.
        mine.card.addEventListener("pointerdown", () => { pressAt = performance.now(); }, true);
        mine.card.addEventListener("click", (e) => { if (e.detail !== 0 && step === "build" && tale.n > 1 && pressAt >= shownAt && pressAt - shownAt < 500 && [mine.sentence, mine.tray, mine.check].some((n) => n.contains(e.target))) { e.preventDefault(); e.stopPropagation(); } }, true);
        for (const node of [mine.line, mine.sentence, mine.tray, mine.readRow]) watch.observe(node, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["class", "aria-label"] });
        fitted.start();
        withLetters(() => { if (now === self) { letters.clear(); draw(); } });
      },
      /** A new story is up, and step one: { story, lines, sure, n, of }. `sure` is step one's line as it is when the sentence is right, which needs its room from the start. */
      story({ story, lines, sure, n, of }) {
        tale = { id: story.id, nouns: nounsOf(story), lines, sure, n, of };
        step = "build";
        built = "";
        shownAt = performance.now();
        layer.classList.remove("look-cheers");
        draw();
      },
      /** The sentence is checked (`was` is what it was) and the answer is asked for. The number sentence stays where the child looks: what a taller page moved it by is scrolled at once. */
      solve(was) {
        const before = L.boxes.places[0].y;
        step = "solve";
        built = was;
        draw();
        const keys = choose ? L.boxes.choose : L.boxes.pad;
        follow(L.boxes.places[0].y - before, L.boxes.story.y, keys.y + keys.h);
      },
      /** The answer is in. */
      answered(correct) {
        const before = L.boxes.places[0].y;
        step = correct ? "right" : "miss";
        layer.classList.toggle("look-cheers", correct);
        draw();
        const words = L.lines.opens || L.lines.told;
        follow(L.boxes.places[0].y - before, words.y, L.boxes.next.y + L.boxes.next.h);
      },
      /** In two rows of six there is no row for the help picture: step two says what to do, and the ring on Go comes as it does everywhere (decision 22). */
      keepsPictureRow: () => false,
      leave() {
        now = null;
        watch.disconnect();
        fitted.stop();
        clearHeld();
        unpaint();
      }
    };
    /** Scrolls a page taller than the window by `moved`, and then as far as it takes to see down to `foot`, but never past `head`. Any other page is whole as it is. */
    function follow(moved, head, foot) {
      if (L.page <= L.H) return;
      const y = window.scrollY + moved, low = foot + 12 - L.H, most = head - L.safe.t - 12;
      window.scrollTo({ top: Math.max(0, low > y ? Math.min(low, Math.max(y, most)) : y), behavior: "instant" });
    }
    return self;
  }

  // ---------- Secret Squares, "Wake the house" (Issue #286, plans/286-words-squares.md): the page ----------

  /**
   * The look of one puzzle of Secret Squares: a house that wakes as its windows are found. squaresScreen (app.js) holds it, and makes the
   * puzzle, hears the keys, says the words and keeps the record as it does without it.
   *   rows, cols, total        how many there are of each, and how many boxes there are to find
   *   house                    "mul" or "div", as on Home: whose colors the caps and the door have
   *   most, head               the largest square and the largest row or column number, which set one size of digit for the puzzle
   *   name, coat, level, leo   the child's dog: what he is called, his coat, what he has grown into, and app.js's drawing of him
   *
   * The board stays the app's table, so a reader has its rows and columns: look.css gives it the house's, and takes every box's own paint
   * away. The windows are drawn under it, one group of shapes for each box, from what the box itself says it is. The words of the two signs
   * and of the end are drawn in a layer that is hidden from screen readers, and the app's own lines lie over them and are not seen, as at
   * the movies (above).
   */
  function wake({ rows, cols, total, house, most, head, name, coat, level, leo }) {
    const layer = drawing("look-dawn"), behind = drawing("look-film"), wins = drawing("look-film"), front = drawing("look-film"), drawn = drawing("look-drawn");
    const letters = widths(), panes = new Map();   // the group of each window, by its place
    const fitted = refitted(() => {
      const was = S;
      letters.clear();
      draw();
      if (was && (was.W !== S.W || was.H !== S.H)) stay();   // a device that is turned keeps in view what was brought into it
    });
    let mine = null, end = null, S = null, unpaint = null, done = 0, dawn = 0;
    let said = "", good = false;   // the last answer, in the app's words. A hint is written into the same line, and the roof keeps this then
    let asked = null;              // what is on the garden sign: { kind, text }
    let ring = "";                 // the place of the box that was named last, until a digit is typed
    let offered = false;           // whether Show me is there
    let down = false;              // a finger or a mouse is down on the card
    let on = null;                 // the window the child is on or is going to, by a finger, a keyboard or a reader, or null when the last press was on a key
    let keyed = false;             // the child moves with Tab or the arrows, so where the keyboard is has an ink ring. (Safari would give every field with the focus one.)
    /** The finger or the mouse is up, which can be outside the card. What was put off until then is drawn. */
    const lifted = () => { down = false; setTimeout(() => { if (mine && !end && mine.showMe.hidden === offered) draw(); }); };
    const at = (r, c) => r + "," + c, spot = (b) => (b ? at(b.kind === "col" ? 0 : b.i + 1, b.kind === "row" ? 0 : b.j + 1) : "");
    // The app changes a box's class, puts a number in a box's place, and shows and hides Show me, and tells nobody. So they are watched.
    // It hides Show me again at every choice, hidden or not, and only a key that comes or goes is a reason to lay the screen out anew. A mouse that goes down on
    // Hint can bring it, since the box it leaves is checked: Hint stays under the mouse then until it is up, or the press would be lost. Show me has no place until
    // then, and is not to be seen or pressed (look-unplaced, in pressed()).
    const watch = new MutationObserver(() => (mine.showMe.hidden === offered && !down ? draw() : read()));

    /** What one box is, from its own cell: its state, as the art draws it, and what is written in it. */
    function stateOf(cell, secret) {
      const box = cell.querySelector(".sbox"), now = cell.classList.contains("current");
      if (box.tagName !== "INPUT") return { state: box.classList.contains("filled") ? "found" : "known", helped: box.classList.contains("helped"), now: false, text: box.firstChild.textContent };
      const state = !box.value ? (now ? "ajar" : "shut") : cell.classList.contains("wrong") ? "wrong" : "typed";
      return { state, helped: false, now, text: box.value || (secret ? "?" : "") };
    }

    /** Draws the windows that are not as they were, and what follows from them: the yellow ring, the yellow of Go, and the sizes of the digits. Gives the window a keyboard is in. */
    function read() {
      const list = ART.wake.windows(S).map((q) => { const cell = mine.table.rows[q.r].cells[q.c]; return { ...q, cell, id: at(q.r, q.c), ...stateOf(cell, q.round), keyed: keyed && cell.contains(document.activeElement) }; });
      if (list.some((q) => q.state === "typed")) ring = "";   // Go is the one yellow thing now, and the ring does not come back by itself (decision 4)
      /** A floor with nothing left to find, on which the child found something: its given windows have flowers too. At the end all have. */
      const blooms = (r) => Boolean(end) || (list.every((q) => q.r !== r || q.state === "known" || q.state === "found") && list.some((q) => q.r === r && q.state === "found"));
      for (const q of list) {
        if (!panes.has(q.id)) {
          const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
          g.dataset.win = q.id;
          panes.set(q.id, g);
          wins.firstChild.append(g);
        }
        const g = panes.get(q.id), opens = q.state === "found" && g.was && g.was !== "found";
        if (redraw(g, ART.wake.window(S, { r: q.r, c: q.c, round: q.round, x: q.x, y: q.y, w: q.w, h: q.h, state: q.state, now: q.now, keyed: q.keyed, helped: q.helped, first: ring === q.id, long: q.text.length > 2, flowers: !q.round && (q.state === "found" || blooms(q.r)) }))) g.classList.toggle("look-opens", opens);
        g.was = q.state;
        q.cell.style.setProperty("--look-num", wakeDigit(S, q.round, q.text) + "px");
      }
      // The rings are over their neighbors, and the chosen window is over the named one. Only these two are moved: a group that is moved begins its opening again.
      const last = [list.find((w) => w.id === ring), list.find((w) => w.now)].filter(Boolean).map((q) => panes.get(q.id)).filter((g, i, all) => all.lastIndexOf(g) === i);
      if (last.some((g, i) => wins.firstChild.children[list.length - last.length + i] !== g)) wins.firstChild.append(...last);
      mine.go.classList.toggle("look-can", list.some((q) => q.now && q.state === "typed"));
      return list.find((q) => q.keyed);
    }

    /** Works everything out from the window, the text size, and where the puzzle is, and puts it there. */
    function draw() {
      if (!mine) return;
      // A window can have no size for a moment, before it is laid out or as it closes. It is drawn for a small one then, and again when it has its size.
      const W = Math.max(280, window.innerWidth), H = Math.max(280, window.innerHeight), first = !S, was = dawn;
      dawn = wakeStep(done, total);
      offered = !mine.showMe.hidden;
      S = wakeSizes({ W, H, safe: fitted.safe(), text: textSize(), rows, cols, total, most, head, wide: letters.wide, ...mine.lines, now: { said, good, asked, showMe: offered, end: end && end.words } });
      put({ "page-h": S.page, round: S.quit.w });
      BODY.classList.toggle("look-scrolls", S.page > H);
      mine.card.classList.toggle("look-onpad", S.pad);
      const moment = { dawn, end: Boolean(end), side: house, level, name, grew: Boolean(end && end.words.grew), symbols: window.DogArt.symbols }, fades = !first && dawn !== was;
      stepped(behind, ART.wake.behind(S, moment), fades);
      behind.firstChild.style.background = "linear-gradient(" + ART.wake.sky(dawn).map((c, i) => c + " " + Math.round((S.g - S.skyUp) * [0, 0.4, 0.78, 1][i]) + "px").join(", ") + ")";
      stepped(front, ART.wake.front(S, moment), fades);
      for (const [what, v] of [["width", S.W], ["height", S.page], ["viewBox", "0 0 " + S.W + " " + S.page]]) wins.firstChild.setAttribute(what, v);
      board();
      read();
      drawn.replaceChildren();
      signs();
      pressed();
      watch.takeRecords();   // what the app has changed up to now is drawn
    }

    /** Draws one holder anew. Where the house has woken a step, its last drawing lies over the new one and fades (look.css), and is taken away. */
    function stepped(holder, inner, fades) {
      const was = holder.firstChild;
      if (!redraw(holder, wholePage(S, inner)) || !fades) return;
      was.classList.add("look-was");
      holder.append(was);
      setTimeout(() => was.remove(), 600);
    }

    /** The app's table over the windows, with the house's rows and columns (look.css). */
    function board() {
      const g = S.grid;
      placed(mine.wrap, g);
      put({ "grid-w": g.w, "grid-h": g.h, "grid-tower": g.tower, "grid-head": g.head, "grid-col": g.col, "grid-floor": g.floor, "win-w": S.win[0], "win-h": S.win[1], "win-round": 2 * S.head + 6, "num-up": S.lift, "head-up": S.pad ? 9 : 5, times: S.times, "times-y": S.cap[1] - 28 * S.cap[3] - S.headY });
    }

    /** One line of the sums, as it is seen: its size, its tone, and what of it is bold. */
    function written(l) {
      const n = document.createElement("div"), bold = Array.isArray(l.bold) ? l.bold : [];
      n.className = "look-spoken" + (l.tone ? " look-" + l.tone : "") + (l.bold === true ? " look-heavy" : "");
      n.style.fontSize = l.size + "px";
      let rest = l.text;
      for (const piece of bold) {
        const i = rest.indexOf(piece), b = document.createElement("b");
        if (i < 0) continue;   // a heading is a line of its own, and its list is given with every line under it
        b.textContent = piece;
        n.append(rest.slice(0, i), b);
        rest = rest.slice(i + piece.length);
      }
      n.append(rest);
      return n;
    }
    /** A block of written lines in the drawn layer: a sign, or what is written on the cloth. */
    function block(cls, b, lines, high, pad = "") {
      const n = document.createElement("div");
      n.className = cls;
      placed(n, b);
      n.style.lineHeight = high;
      n.style.padding = pad;
      n.append(...lines);
      drawn.append(n);
      return n;
    }
    /**
     * WebKit's role for one whole text: without it a finger with VoiceOver finds a line only where its own unseen letters are, and not all over its place (decision 19).
     * A line whose words change is given it anew each time. From their second change on VoiceOver passed over it otherwise, by a swipe and by a finger.
     */
    const oneText = (node) => { node.removeAttribute("role"); node.setAttribute("role", "text"); };
    /** One of the app's own lines where its words are drawn, in letters of about that size: a reader's finger finds it there, and the eye does not see it. */
    function over(node, b, size, from) {
      placed(node, b, from);
      node.classList.add("look-unseen");
      node.style.fontSize = size + "px";
    }
    /**
     * What Leo has grown into, of which the drawn rows join several lines of the app's: each of those over its own words alone, also where it begins in the
     * middle of a row. `b` is where its card is.
     */
    function grewOver(rows, b) {
      const page = layer.getBoundingClientRect(), range = document.createRange(), spotAt = (n, i) => { for (const c of n.childNodes) { const t = c.firstChild || c; if (i <= t.length) return [t, i]; i -= t.length; } };
      let row = 0, at = 0;
      [...end.grew.querySelectorAll("h3, p")].forEach((node, i) => {
        const { length } = end.words.grew[i];
        if (at + length > rows[row].textContent.length) { row++; at = 0; }
        range.setStart(...spotAt(rows[row], at));
        range.setEnd(...spotAt(rows[row], at + length));
        at += length + 1;
        const own = [...range.getClientRects()].map((r) => ({ x: r.left - page.left, y: r.top - page.top, w: r.width, h: r.height })), all = hull(own);
        placed(node, all, b);
        node.style.clipPath = 'path("' + own.map((r) => "M" + (r.x - all.x) + " " + (r.y - all.y) + "h" + r.w + "v" + r.h + "h" + -r.w + "z").join("") + '")';
        if (node.tagName === "P") oneText(node);
      });
    }
    /** Where some lines of a block are on the page. */
    const linesAt = (b, list) => { const [first] = list, last = list[list.length - 1]; return { x: b.offsetLeft + first.offsetLeft, y: b.offsetTop + first.offsetTop, w: first.offsetWidth, h: last.offsetTop + last.offsetHeight - first.offsetTop }; };

    /** The words on the two signs, as the sums broke them, and the app's own lines over them. */
    function signs() {
      const { lines, high, side: pad } = S.roof, roof = block("look-housesign", S.sign, lines.map(written), high, "0 " + pad + "px"), yard = S.garden;
      // The level's line is the one with its own name in bold. Under it, or alone, is how to find a number, and from the first answer on what was said about the last.
      const of = [...roof.children], level = Array.isArray(lines[0].bold) ? of.slice(0, 1) : [], rest = of.slice(level.length);
      // A line that is not drawn now has a low strip along the sign's foot: it stays in the page, where a reader finds it in its turn.
      const strip = (i) => ({ x: S.sign.x + 10, y: S.sign.y + S.sign.h - 6 - 5 * i, w: S.sign.w - 20, h: 4 }), spotOf = (list, i) => (list.length ? linesAt(roof, list) : strip(i)), size = lines[lines.length - 1].size;
      over(mine.top, spotOf(level, 3), lines[0].size);
      over(mine.howTo, said ? strip(2) : spotOf(rest, 2), size);
      if (yard) block("look-housesign" + (yard.left ? " look-listed" : ""), yard, yard.lines.map(written), yard.high, yard.over + "px " + yard.side + "px");
      const below = (kind, i) => (yard && asked.kind === kind ? yard : strip(i)), px = yard ? yard.size : size;
      if (mine.helped) over(mine.helped, below("helped", 1), px);
      if (end) return over(mine.line, spotOf(rest, 0), size);
      // The app's line has an answer, which is on the roof, or a hint, which is in the garden until Which squares are left? takes its place there.
      over(mine.line, mine.hinted ? below("hint", 0) : said ? spotOf(rest, 0) : strip(0), mine.hinted ? px : size);
      over(mine.leftText, below("left", 1), px);
    }

    /** Quit, the bar with its count, the small keys, and the number keys or the end in their place. */
    function pressed() {
      placed(mine.head.querySelector(".btn"), S.quit);
      placed(mine.bar, S.bar);
      placed(mine.count, S.tag);
      mine.count.style.fontSize = S.tag.size + "px";
      if (end) return breakfast();
      for (const what of ["hint", "showMe", "left"]) { const b = S.tools[what === "showMe" ? "show" : what]; if (b) placed(mine[what], b); }
      mine.showMe.classList.toggle("look-unplaced", !S.tools.show);
      mine.tools.style.fontSize = S.tools.size + "px";
      mine.tools.classList.toggle("look-two", S.tools.two);
      const k = S.keys;
      placed(mine.pad, k);
      for (const [what, v] of [["key-h", k.kh], ["key-gx", k.gx], ["key-gy", k.gy], ["key-size", k.size], ["go-size", k.go]]) mine.pad.style.setProperty("--look-" + what, v + "px");
      mine.pad.style.setProperty("--look-cols", k.cols);
    }

    /** The end: how the numbers were found on the cloth, what Leo has grown into under it or on a sign of its own, and the keys on. */
    function breakfast() {
      const T = S.table, w = T.words, [x, y, wide, h] = T.box, inset = S.pad ? 3 : 2, n = end.node, title = document.createElement("div"), list = w.list.map(written), grown = w.grown.map(written);
      title.className = "look-heading";
      title.textContent = end.title;
      title.style.fontSize = w.title + "px";
      const own = w.card && block("look-oncloth look-card", w.card, [title], 1.15);
      const cloth = { x: w.l, y: y + inset, w: w.r - w.l, h: h - (T.long ? 2 * inset + 2 : 0) };
      const stitches = document.createElement("div"), half = w.cols > 1 ? Math.ceil(list.length / 2) : list.length, columns = w.cols > 1 ? document.createElement("div") : null;
      stitches.className = "look-stitches";
      stitches.style.margin = w.gap / 2 - (S.pad ? 2 : 1.5) + "px 0";
      if (columns) {
        columns.className = "look-columns";
        columns.style.gridTemplateColumns = w.mid[0] - w.l + "px 1fr";
        for (const part of [list.slice(0, half), list.slice(half)]) { const c = document.createElement("div"); c.append(...part); columns.append(c); }
      }
      const on = block("look-oncloth", cloth, [...(w.card ? [] : [title]), ...(columns ? [columns] : list), ...(grown.length ? [stitches, ...grown] : [])], w.high);
      const card = T.beside && block("look-housesign", T.beside, T.beside.lines.map(written), T.beside.high, "0 " + T.beside.side + "px");
      // The app's block is round the cloth and the keys, but never over a window of the house, which a reader's finger would not find then.
      const all = hull([{ x, y, w: wide, h }, ...S.again.boxes]), box = all.y >= S.floors || all.x >= S.main[0] + S.main[1] ? all : { x, y, w: wide, h }, size = (w.list[0] || w.grown[0] || { size: S.again.size }).size;
      placed(n, box);
      // A heading has to stay a heading and a list's line a list's line, so they cannot have the role for one whole text. A reader's finger finds them only where
      // their own letters are, and those lie under the drawn ones: in the middle, or at the left in two columns.
      over(end.heading, linesAt(own || on, [title]), w.title, box);
      if (end.list) {
        const b = linesAt(on, columns ? [columns] : list);
        over(end.list, b, size, box);
        end.list.style.textAlign = columns ? "left" : "center";
        // Each line over its own drawn one: what is said is longer ("divided by"), and would lie over the next.
        [...end.list.children].forEach((li, i) => placed(li, linesAt(on, [list[i]]), b));
      }
      if (end.grew) {
        const b = card ? T.beside : linesAt(on, grown);
        over(end.grew, b, size, box);
        grewOver(card ? [...card.children] : grown, b);
      }
      n.classList.toggle("look-two", Boolean(S.again.two));
      end.keys.forEach((key, i) => { placed(key, S.again.boxes[i], box); key.style.fontSize = S.again.size + "px"; });
    }

    /** Scrolls a page taller than the window as little as it takes to see the first of some boxes that has room there, or the last of them, its top first. Any other page is whole as it is. */
    function see(boxes, behavior = "instant") {
      if (S.page <= S.H) return;
      const b = boxes.find((one) => one.h <= S.H - S.safe.t - S.safe.b - 24) || boxes[boxes.length - 1], y = window.scrollY, most = b.y - S.safe.t - 12, least = b.y + b.h + 12 + S.safe.b - S.H;
      window.scrollTo({ top: Math.max(0, y > most ? most : Math.min(most, Math.max(y, least))), behavior });
    }

    /** Brings into view what is on the garden sign, or the end: Leo at breakfast with the cloth and the keys, or as much of that as there is room for. What is longer than the window begins with Leo and the heading, which is read first. */
    function stay(behavior) {
      if (S.garden && asked.kind !== "helped") see([S.garden]);
      if (!end) return;
      const { box: [x, y, w, h], leo: [middle, feet, wide], words } = S.table, cloth = { x, y, w, h }, keys = S.again.boxes, all = hull([{ x: middle - wide / 2, y: feet - 0.7 * wide, w: wide, h: 0 }, cloth, ...keys]);
      see([all, hull([cloth, ...keys]), hull([words.card || { x, y, w, h: 1.5 * words.title }, ...keys]), all], behavior);
    }

    return {
      /**
       * The card's parts, once it is up: { card, head, bar, count, top, helped, howTo, wrap, table, line, tools, hint, showMe, left, leftText, pad },
       * and { says, ends }, every line the sign on the roof can have to say about an answer in this puzzle, and about the last one.
       */
      arrange(given) {
        const range = given.top.lastChild, named = given.top.firstChild.textContent;
        mine = { ...given, go: given.pad.lastChild, hinted: false, lines: { top: { level: named, range: range.nodeType === 3 ? range.textContent.trim() : "" }, how: shownIn(given.howTo), says: given.says, ends: given.ends } };
        if (mine.helped) asked = { kind: "helped", text: shownIn(mine.helped) };
        for (const node of [mine.top, mine.howTo, mine.helped, mine.line, mine.leftText]) if (node) oneText(node);
        BODY.classList.remove("squares-run");   // the website's way to fit a phone
        unpaint = paint("look-walk", "noon");   // of the lights the app knows behind the page, the nearest to every step of the morning
        BODY.classList.add("look-wake");
        layer.dataset.coat = coat;
        wins.append(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
        wins.firstChild.setAttribute("focusable", "false");
        layer.append(behind, wins, front, drawn);
        mine.card.prepend(layer);
        barOf(mine.bar, total, ART.wake.goal, leo, coat);
        // A field's ring is drawn with its window, and look.css gives a box that is found or was there from the start its own.
        const byKeys = (on) => { keyed = on; mine.card.classList.toggle("look-keyed", on); };
        // Before the app hears the key and moves the focus, so that the window it moves to has its ring at once.
        mine.card.addEventListener("keydown", (e) => { if (e.key === "Tab" || e.key.startsWith("Arrow")) byKeys(true); }, true);
        mine.card.addEventListener("pointerdown", () => { down = true; byKeys(false); });
        // Before the app hears of it: a box that is left is checked at once, while the child is already on the way to the next. And Enter is pressed in the box
        // it checks, also after a finger on Hint, which leaves the focus where it was.
        for (const what of ["pointerdown", "click", "focusin", "focusout", "keydown"]) mine.card.addEventListener(what, (e) => { const to = what === "focusout" ? e.relatedTarget : e.target; if (to) on = to.closest(".sq"); }, true);
        for (const what of ["pointerup", "pointercancel"]) window.addEventListener(what, lifted);
        // The keys type into a box and tell nobody, and neither does a keyboard, or a box that only gets the focus.
        for (const what of ["click", "input"]) mine.card.addEventListener(what, () => { if (mine && !end) read(); });
        // Safari leaves a field that a keyboard goes to half under the window's foot.
        mine.card.addEventListener("focusin", () => { const q = mine && !end && read(); if (q) see([{ x: q.x - q.w / 2, y: q.y - q.h / 2, w: q.w, h: q.h }]); });
        watch.observe(mine.table, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
        watch.observe(mine.showMe, { attributes: true, attributeFilter: ["hidden"] });
        fitted.start();
        withLetters(() => { if (mine) { letters.clear(); draw(); } });
      },
      /** How many boxes are found. It is drawn with what is said about the last of them, which comes next. */
      found(n) {
        done = n;
        mine.bar.style.setProperty("--look-pct", (n / total * 100).toFixed(1) + "%");
      },
      /** The app's line has new words, about what came of a move (`e`, the core's event): about an answer they go on the roof, and a hint goes to the garden. */
      said(e) {
        const had = S.garden, y = window.scrollY - S.keys.y, text = shownIn(mine.line);
        oneText(mine.line);
        mine.hinted = e.type === "hint";
        ring = spot(mine.hinted ? e.box : e.hint);
        asked = mine.hinted ? { kind: "hint", text } : null;
        if (!mine.hinted) { said = text; good = mine.line.classList.contains("good"); }
        if (e.done) return;   // the end comes at once, and is drawn then
        draw();
        if (S.garden) return stay();
        if (!had) return;
        // What the sign moved down is back. The keys stay where the child's finger is, and the house, with its sign where there is room, is in view with them.
        // A child who is on a window, by a finger that left the last one for it or by a keyboard, keeps that one, which has not moved, and the keys only if they have room too.
        const q = on && ART.wake.windows(S).find((one) => mine.table.rows[one.r].cells[one.c] === on), own = q && { x: q.x - q.w / 2, y: q.y - q.h / 2, w: q.w, h: q.h };
        if (!own) window.scrollTo({ top: y + S.keys.y, behavior: "instant" });
        see([hull([S.sign, S.keys]), hull([{ x: S.tower[0], y: S.headY - S.head, w: S.tower[1], h: S.floors - S.headY + S.head }, S.keys]), ...(own ? [hull([own, S.keys]), own] : [S.keys])]);
      },
      /** Which squares are left? has been answered. */
      asked() {
        asked = { kind: "left", text: shownIn(mine.leftText) };
        oneText(mine.leftText);
        draw();
        stay();
      },
      /**
       * All are found: { end, level, behavior }, the app's block for the end, in the number keys' place, what the dog is now, and how a page may scroll (smooth, or
       * at once for Less motion). The round Quit is the one way to the list of games here (decision 17).
       */
      ended(given) {
        const node = given.end, part = (q) => node.querySelector(q), grew = part(".dog-grew"), links = [...node.querySelectorAll(".actions a")], back = links.findIndex((a) => a.getAttribute("href").includes("/tables/play"));
        if (back >= 0) links.splice(back, 1)[0].remove();
        for (const key of links) key.classList.add("look-press");
        const texts = (list) => [...list].map(shownIn);
        end = { node, heading: part("h2"), title: shownIn(part("h2")), list: part(".squares-found"), grew, keys: links, words: { list: texts(node.querySelectorAll(".squares-found li")), grew: grew && texts(grew.querySelectorAll("h3, p")), keys: texts(links) } };
        level = given.level;
        asked = null;
        ring = "";
        mine.hinted = false;
        draw();
        stay(given.behavior);
      },
      leave() {
        mine = null;
        for (const what of ["pointerup", "pointercancel"]) window.removeEventListener(what, lifted);
        watch.disconnect();
        fitted.stop();
        clearHeld();
        unpaint();
      }
    };
  }

  // ---------- Leo's Dash, "The long dogs" (Issue #286, plans/286-leos-dash.md) ----------

  /**
   * The look of a puzzle of Leo's Dash: a street full of sleeping sausage dogs. trailScreen holds it, makes every part and plays the game. Here the
   * parts are put where dashWindow says, over the picture that look-art.js draws (longDogs). Everything is worked out in the drawing's own px, and `z` is how many px of the window one of them is.
   *   puzzle, errand, friend, dog   the puzzle, what Leo came for, the friend or null, and the child's dog
   *   division   whether it is the Division side: his socks are purple there
   *   found      the end's words
   *   says       the longest lines this puzzle can give, [line, whether Show me is there], for how large the longest dog is (dashSays in app.js)
   *
   * Nothing of the card is moved in the page and none of its words is changed. The street is drawn in the strip, so that VoiceOver's one picture is the picture, and the dogs are drawn in the board,
   * behind its boxes. Both drawings are hidden from screen readers and deaf to taps. The look works nothing out about the rules: which box is chosen, wrong or locked, what is typed and what is said
   * it reads from what the app has put on the page. The app tells it when something has happened (the calls below), and it listens for what nobody tells: typing.
   */
  function dash({ puzzle, errand, friend, dog, division, found, says }) {
    const drawn = G.trailDrawn(puzzle), total = puzzle.facts.length, long = Math.min(2, Math.max(0, Math.max(...Object.values(puzzle.squares).map((q) => String(q.value).length)) - 2));
    const layer = (cls) => drawing("look-dogs " + cls), street = { place: layer("look-dogs-place"), leo: layer(""), leaves: layer("") };
    const heap = { low: layer("look-dogs-low"), riser: layer(""), patches: layer("look-dogs-patches"), grass: layer(""), longest: layer("look-dogs-longest") };   // from the back to the front
    const fitted = refitted(() => { widths.clear(); sized = ""; cut(); draw(); }), widths = new Map(), bar = drawing("progress look-dash-bar"), green = document.createElement("i");
    let mine = null, cells = [], A = null, sized = "", unpaint = null, pen = null, waits = false;
    let scrolled = "";
    let done = [], up = 0;              // the finished facts as the app has them, and how many of their dogs are up already (runs)
    let locked = null, opened = [];     // the boxes with a padlock at the last draw, and those that have lost theirs since the last press
    let paused = false, ended = false, rode = false, last = null;   // `last` is what was drawn last (longDogs)
    let live = [], running = false, hidden = [];
    let told = null, text = "";         // the copy of the line for the eye, and its words

    /** How wide a text is in its letters' size, in bold: in the board's typeface, or in the words'. */
    function measured(text, board) {
      if (!pen) pen = document.createElement("canvas").getContext("2d");
      const ui = getComputedStyle(BODY);
      pen.font = "700 100px " + ((board && ui.getPropertyValue("--font-num")) || ui.fontFamily);
      return pen.measureText(text).width / 100;
    }
    /** How wide words are in their letters' size, with numbers and facts in the board's own typeface, a little smaller, as they are drawn. */
    function wide(words) {
      if (!widths.has(words)) {
        let w = 0;
        for (const part of parts(words)) w += measured(part.text, part.sum) * (part.sum ? DASH_SUM : 1);
        widths.set(words, w);
      }
      return widths.get(words);
    }
    const num = (v) => Math.round(v * 100) / 100;
    /** Puts one of the app's nodes at a place of the drawing. */
    function place(node, x, y, w, h, size) {
      node.classList.add("look-at");
      for (const [what, v] of [["x", x], ["y", y], ["w", w], ["h", h]]) node.style.setProperty("--look-at-" + what, num(v * A.z) + "px");
      if (size) node.style.fontSize = num(size * A.z) + "px";
    }
    /** Only what is new is drawn anew. Typing changes the patches and not the dogs. */
    const redraw = (holder, inner) => { if (holder.drawnAs === inner) return; holder.drawnAs = inner; holder.innerHTML = inner ? '<svg width="' + num(A.d.w * A.z) + '" height="' + num(A.d.h * A.z) + '" viewBox="0 0 ' + num(A.d.w) + " " + num(A.d.h) + '" focusable="false">' + inner + "</svg>" : ""; };

    /** What the page says now, as dashBoard asks for it. */
    function seen() {
      const found2 = new Set(), shut = new Set(), typed = {}, digits = {}; let now = null;
      for (const { square, node } of cells) {
        const box = node.querySelector("input");
        if (!box) { found2.add(square); continue; }
        if (node.querySelector(".tsq-lock")) shut.add(square);
        if (node.classList.contains("wrong")) typed[square] = box.value || "?"; else if (box.value) digits[square] = box.value;
        if (node.classList.contains("current")) now = square;
      }
      // A dog whose run is still to come stays up as he was, in yellow, until it is his turn.
      return { found: found2, locked: shut, typed, digits, now, lit: [...(now ? puzzle.squares[now].facts : []), ...done.slice(up)], done: done.slice(0, up), line: text, tool: !mine.showMe.hidden };
    }

    /** Works everything out from the window, the text size and the page, and draws it. */
    function draw() {
      waits = false;
      if (!mine) return;
      // A window can have no size for a moment, before it is laid out or as it closes. It is drawn for a small one then, and again when it has its size.
      const W = Math.max(280, window.innerWidth), H = Math.max(280, window.innerHeight), safe = fitted.safe(), scale = textSize(), as = [W, H, safe.t, safe.r, safe.b, safe.l, scale].join(), anew = as !== sized;
      if (anew) { sized = as; A = dashWindow({ W, H, safe, text: scale, long, says, wide }); }
      read();
      const { S, d } = A, like = ended ? "end" : running ? "right" : /^Not quite/.test(text) ? "miss" : up ? "short" : "start", now = seen();
      last = ART.longDogs(window.DogArt.symbols, d, S, {
        like, paused, time: mine.watchNode ? "0:00" : "", side: division ? "division" : "", errand: errand.id === "icecream" ? "cart" : errand.id, friend: friend ? friend.id : "", found,
        coat: dog.coat, level: Number(mine.strip.dataset.level) || 1, name: dog.name, opened, tilted: cells.some(({ node }) => node.classList.contains("notyet"))
      }, dashBoard(puzzle, drawn, now));
      street.place.style.background = "linear-gradient(" + last.air[0] + ", " + last.air[1] + " 48%, " + last.air[2] + " 86%) 0 0 / 100% " + num(S.pave * A.z) + "px no-repeat " + last.pave;
      redraw(street.place, last.place);
      redraw(street.leo, last.leo);
      redraw(street.leaves, last.leaves);
      street.leaves.classList.toggle("look-over", last.ahead);
      redraw(heap.low, last.bed + last.ground + last.dogs);
      redraw(heap.patches, last.patches);
      redraw(heap.grass, last.grass);
      redraw(heap.longest, last.longest);
      if (anew) lay();
      const card = mine.card.classList;
      card.toggle("look-paused", paused);
      card.toggle("look-ended", ended);
      mine.pad.classList.toggle("look-ready", Boolean(now.now && now.digits[now.now]));
      boxes(now);
      words(now);
      bar.style.setProperty("--look-pct", num(done.length / total * 100) + "%");
      mine.strip.style.setProperty("--look-at-h", ended ? num(d.h * A.z) + "px" : num(last.grid.Y(0) * A.z - last.grid.bh * A.z / 2 - street.top) + "px");
      mine.strip.style.setProperty("--look-at-y", (ended ? 0 : street.top) + "px");
      mine.strip.style.setProperty("--look-up", (ended ? 0 : -street.top) + "px");
      // Where the page is longer than the window, it is scrolled to the board with the heads over it, the words and, if there is room, the keys; and at the end to its foot, where the longest dog is.
      const to = sized + (ended ? " end" : ""), over = d.h * A.z - H, high = Math.min(last.grid.Y(0) - last.grid.bh / 2 - 14 * S.u, ...last.heads.map((h) => h.y - 24 * h.k));
      if (to !== scrolled) { scrolled = to; if (over > 0.5) window.scrollTo({ top: Math.max(0, Math.min(over, ended ? over : high * A.z - safe.t - 4)), behavior: "instant" }); }
    }
    /** Draws once for all that happens in one go: a right number is a new board, a new line and another box. */
    function soon() { if (waits) return; waits = true; queueMicrotask(() => { if (waits) draw(); }); }

    /** Puts what never moves in a window: the top row, the boxes, the keys, Show me and the patch on the blanket. */
    function lay() {
      const { S, d, z } = A, page = num(d.h * z), over = d.top + (d.pad ? 14 : 6), [barW, barY, tagX, tagW, tagH, tagSize, barX = d.x + d.round + (d.pad ? 40 : 28), tagY = barY] = S.bar, { X, Y, bw, bh } = last.grid, u = S.u, thick = d.pad ? 24 : 20;
      const top = (name, v) => BODY.style.setProperty("--look-" + name, v);
      top("page-h", page + "px"); top("z", num(z)); top("u", num(u * z)); top("round", num(d.round * z) + "px");
      BODY.classList.toggle("look-scrolls", page > window.innerHeight + 0.5);
      mine.card.classList.toggle("look-onpad", d.pad);
      place(mine.head.querySelector(".btn"), d.x, over, d.round, d.round);
      place(bar, barX, d.top + barY - thick / 2, barW, thick);
      const tag = (node, [x, y, w, h, size]) => place(node, x - w / 2, d.top + y - h / 2, w, h, size), other = (v) => (S.watch.far && !last.turned ? [d.w - v[0], ...v.slice(1)] : v);   // at the side of the street where Leo is not
      if (mine.watchNode) { tag(mine.watchNode, other(S.watch.time)); tag(mine.count, other(S.watch.count)); } else tag(mine.count, [d.w - tagX, tagY, tagW, tagH, tagSize]);
      if (mine.pauseBtn) place(mine.pauseBtn, ...(S.watch.pause ? [S.watch.pause[0], d.top + S.watch.pause[1]] : [d.w - d.x - d.round, over]), d.round, d.round);
      street.top = num((d.top + barY + thick) * z);
      place(mine.strip, 0, 0, d.w, 0);
      // The typeface has its signs a little under the middle of a line, as its digits are. Between two numbers one over the other it is the gap that has a middle, so there the sign is as much higher.
      drawn.forEach((q, i) => {
        const node = mine.grid.children[i];
        if (q.kind === "number") place(node, X(q.c) - bw / 2, Y(q.r) - bh / 2 - 3 * u, bw, bh + 6 * u, last.grid.num); else place(node, X(q.c) - 20 * u, Y(q.r) - 24 * u - (q.r % 2 ? 0.056 * last.grid.sign : 0), 40 * u, 48 * u, last.grid.sign);
      });
      const K = S.keys, rows = 12 / K.cols;
      place(mine.pad, K.x, K.y, K.cols * K.w + (K.cols - 1) * K.gap[0], rows * K.h + (rows - 1) * K.gap[1]);
      for (const [what, v] of [["key-h", K.h], ["key-gx", K.gap[0]], ["key-gy", K.gap[1]], ["key-size", K.size], ["go-size", Math.min(K.size, K.w * 0.56)], ["del-size", K.size * 1.09]]) mine.pad.style.setProperty("--look-" + what, num(v * z) + "px");
      mine.pad.style.setProperty("--look-cols", K.cols);
      const { keyX, keyY, kw, kh } = dashSweater(S, long);
      place(mine.showMe, keyX, keyY, kw, kh, S.tool.size || S.words.size);
      mine.showMe.classList.toggle("look-inset", Boolean(S.tool.inside));   // where the sweater is low its ink is inside the key
      const [pw, ph, type, goW, goH, goSize] = S.cover, cx = (X(0) + X(puzzle.cols - 1)) / 2, cy = (Y(0) + Y(puzzle.rows - 1)) / 2 + 6 * u;
      place(mine.cover, cx - pw / 2, cy - ph / 2, pw, ph);
      place(mine.cover.querySelector("p"), 0, 3 * u, pw, type * 1.7, type);
      place(mine.cover.querySelector("button"), (pw - goW) / 2, ph - goH - 19 * u, goW, goH, goSize);
    }

    /** The boxes: how large their digits are, and how far these give way to the cursor, which is drawn. */
    function boxes(now) {
      const { num: size, bw } = last.grid, pad = A.d.pad;
      for (const { square, node } of cells) {
        const value = now.typed[square] || now.digits[square] || "", most = (bw - (pad ? 10 : 8)) / (0.62 * Math.max(1, value.length));   // one with more digits than any of this board (pasted, and so wrong) is whole too
        node.style.fontSize = num(Math.min(size, most) * A.z) + "px";
        node.style.setProperty("--look-left", num(square === now.now && last.cursor && now.digits[square] ? last.cursor.left * 2 * A.z : 0) + "px");
        node.classList.toggle("look-left", Boolean(now.digits[square]) && square !== now.now);   // half typed and left
      }
    }

    /** The line's words, as the app has put them there for the eye. Their first sign, the cross of a miss, is on the box. */
    function read() {
      const copy = mine.line.querySelector('[aria-hidden="true"]');
      if (!copy || copy === told) return;
      told = copy;
      told.drawnAs = null;
      told.words = copy.textContent;
      text = told.words.replace(/^✗ /, "");
    }
    /** Puts the words on the longest dog: each row is a block, and each fact a piece that does not break. The letters stay the same, and the copy that is heard is never touched. */
    function words(now) {
      if (!told) return;
      const { S } = A, W = S.words, at = ended ? null : dashWords(S, long, text, now.tool, wide) || { x: dashSweater(S, long).a0 + 10 * S.u, w: W.x1 - W.x0 - 90 * S.u, size: S.fits[S.fits.length - 1][0], high: S.fits[S.fits.length - 1][1], up: 0, rows: [text], left: W.fat };
      const cls = mine.line.classList, e = last.says;
      cls.toggle("look-waits", ended && !rode);   // the end's words come when everybody is up
      cls.toggle("look-rows-left", Boolean(at && at.left));
      // "Leo found the ball!" is one row on a sweater that is as low as one. With a name that is a little too wide for it the letters are a little smaller.
      const letters1 = ended ? measured(text, true) : 0, one = (e ? e.w - 4 : 0) / letters1, past = ended && one >= e.size ? Math.max(0, e.x + (e.w + letters1 * e.size) / 2 - e.until) : 0;   // `past`: how far a long one would be over the thread that hangs out of his sweater
      if (ended) place(mine.line, e.x - past, e.y, e.w, e.h, one < e.size && one > e.size * 0.8 && e.h < 2 * e.size ? one : e.size); else place(mine.line, at.x, W.top - at.up, at.w, W.foot - W.top, at.size);
      mine.line.style.lineHeight = ended ? "1" : String(num(at.high / at.size * 100) / 100);
      const rows = ended ? [text] : at.rows, as = (ended ? "end:" : "") + rows.join("|");
      if (told.drawnAs === as) return;
      told.drawnAs = as;
      const lead = told.words.slice(0, told.words.length - text.length), out = [];
      if (lead) { const n = document.createElement("span"); n.className = "look-nocross"; n.textContent = lead; out.push(n); }
      rows.forEach((row, i) => {
        const n = document.createElement("span");
        n.className = "look-row";
        n.append(...parts(row).map((q) => { if (!q.sum) return document.createTextNode(q.text); const s = document.createElement("span"); s.className = "look-sum"; s.textContent = q.text; return s; }));
        if (i) out.push(document.createTextNode(" "));
        out.push(n);
      });
      told.replaceChildren(...out);
    }

    // ----- What moves. Leo and the dog who gets up are drawings of their own, and only where they are changes.
    const px = (v) => num(v * A.z) + "px";
    function cut() { const all = live; live = []; all.forEach((a) => a.cancel()); }
    /** Leo's run: from his place over the heads, out of the picture, in again at the other side, and back. Where the street is too low for that he gallops on the spot. */
    function gallop(from, ms) {
      const { S, d } = A, [x, , k] = last.leoAt, lean = 75 * k, way = last.turned ? -1 : 1;
      if (S.leo.runs) return [street.leo.animate([0, -5, 0, -5, 0].map((y) => ({ transform: "translateY(" + px(y * S.u) + ")" })), { duration: ms, easing: "ease-in-out" })];
      const start = from - x, out = way > 0 ? d.w - x + lean : -x - lean, again = way > 0 ? -x - lean : d.w - x + lean, half = Math.abs(out - start) / (Math.abs(out - start) + Math.abs(start - again)), to = (v, offset) => ({ transform: "translateX(" + px(v) + ")", offset });
      return [street.leo.animate([to(start, 0), to(out, half), to(again, half), to(start, 1)], { duration: ms })];
    }
    /** The dog of fact `i` lifts his head to where it is when he is up. */
    function wakes(i, was, ms) {
      const h = last.heads.find((v) => v.i === i), old = was.find((v) => v.i === i);
      redraw(heap.riser, last.headOf(i));
      const under = heap.low.querySelectorAll('[data-fact="' + i + '"]');
      hidden = [under[under.length - 1]];
      hidden[0].setAttribute("visibility", "hidden");
      heap.riser.style.transformOrigin = px(h.x) + " " + px(h.y);
      return heap.riser.animate([{ transform: "translate(" + px(old.x - h.x) + ", " + px(old.y - h.y) + ") scale(" + num(old.k / h.k) + ")" }, { transform: "translate(0, " + px(-5 * A.S.u) + ") scale(1.08)", offset: 0.55 }, { transform: "none" }], { duration: ms, easing: "ease-out" });
    }
    /** The last step: the keys go, and the longest dog gets up with Leo on his back. */
    function rises(ms) {
      heap.longest.style.transformOrigin = "50% " + px(A.S.end.foot);
      return [heap.longest.animate([{ transform: "translateY(" + px(14 * A.S.u) + ") scaleY(0.8)" }, { transform: "translateY(" + px(-4 * A.S.u) + ") scaleY(1.03)", offset: 0.6 }, { transform: "none" }], { duration: ms, easing: "ease-out" }),
        mine.pad.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms / 2 })];
    }

    const self = {
      /** The card's parts, once it is up: { card, head, count, pauseBtn, watchNode, strip, boardWrap, board, grid, cover, line, tools, showMe, pad }. */
      arrange(given) {
        mine = given;
        now = self;
        BODY.classList.remove("trail-run");   // the website's way to fit a phone
        unpaint = paint("look-walk", LIGHT);
        BODY.classList.add("look-dash");
        cells = drawn.map((q, i) => ({ square: q.square, node: mine.grid.children[i], open: q.kind === "number" && !q.given })).filter((q) => q.open);
        mine.strip.append(street.place, street.leaves, street.leo);
        mine.board.prepend(heap.low, heap.riser, heap.patches, heap.grass, heap.longest);
        const face = drawing("look-face"), row = drawing("look-parts"), cut2 = faceOf(mine.strip.querySelector(".trail-dog svg"), "56 2 42 42", ", .smile");
        cut2.removeAttribute("class");
        face.dataset.coat = dog.coat;
        face.dataset.level = mine.strip.dataset.level;
        face.append(cut2);
        row.append(...Array.from({ length: total }, () => document.createElement("span")));
        bar.append(green, row, drawing("look-goal", '<svg viewBox="0 0 40 40" focusable="false">' + ART.dashBadge(window.DogArt.symbols, { errand: errand.id === "icecream" ? "cart" : errand.id, friend: friend ? friend.id : "", coat: dog.coat }) + "</svg>"), face);
        mine.head.append(bar);
        // Typing tells nobody, so the page is read again once the app's own listeners have run.
        for (const type of ["click", "input", "keydown", "focusin"]) mine.card.addEventListener(type, soon);
        // An open padlock goes with the next press. It is heard before the app's own listeners, or the very press that opened it would take it away again.
        const shut = () => { if (opened.length) { opened = []; soon(); } };
        for (const type of ["keydown", "pointerdown", "click", "input"]) mine.card.addEventListener(type, shut, true);
        fitted.start();
        soon();
        // A typeface is only fetched once something is set in it, and the sums need both from the start.
        if (document.fonts) Promise.all([document.fonts.load("700 20px " + getComputedStyle(BODY).fontFamily), document.fonts.load("700 20px " + (getComputedStyle(BODY).getPropertyValue("--font-num") || "Andika"))]).then(() => { if (now === self) { widths.clear(); sized = ""; soon(); } }, () => { /* the system's letters are measured then */ });
      },
      /** A box is chosen. It is read from the page, like everything else. */
      chosen() { soon(); },
      /** The board is drawn: at the start, and after every right number. `facts` are the finished ones, in the order they were finished. */
      drawn(facts) {
        done = facts.slice();
        const shut = new Set(cells.filter(({ node }) => node.querySelector(".tsq-lock")).map(({ square }) => square));
        if (locked) opened = cells.filter(({ square, node }) => locked.has(square) && !shut.has(square) && node.querySelector("input")).map(({ square }) => square);
        locked = shut;
        soon();
      },
      /** A line was said, for this event of the rules. */
      said(event) {
        if (event.type === "notyet") heap.patches.drawnAs = null;   // the padlock shakes each time, and the same drawing would not
        soon();
      },
      /**
       * One step of the app's own clock, from stop `from` to stop `to`: the dog of the fact that was finished `to`-th gets up, and Leo runs. The step past the last fact is the end's: the keys go and
       * the longest dog gets up with Leo on his back. What is given back is always fulfilled, also when the run is cut short or the screen is left.
       */
      runs(from, to, ms) {
        const was = last ? last.heads : [], x = last && last.leoAt ? last.leoAt[0] : 0;
        cut();
        if (to > total) { up = total; ended = true; } else up = to;
        running = Boolean(ms) && !ended && !paused;
        draw();
        // Under the blanket of a pause nobody is drawn who could get up. The dog of this fact is awake when it is taken away.
        if (!ms || !mine || paused) return Promise.resolve();
        // His place in the pose he has when he is back, which he comes from and goes to.
        let all = [];
        // The app waits for this before it goes on, so a puzzle must have its end even if a drawing fails. The tools stop at what is written to the console.
        try { all = ended ? rises(ms) : [...gallop(x, ms), wakes(done[to - 1], was, ms)]; } catch (e) { console.error("Leo's run: " + e.message); }
        live = all;
        return Promise.all(all.map((a) => a.finished.catch(() => {}))).then(() => {
          if (live === all) live = [];
          running = false;
          hidden.forEach((n) => n.removeAttribute("visibility"));
          hidden = [];
          redraw(heap.riser, "");
          if (now === self) draw();
        });
      },
      /** The last number is in: no dog is the chosen one any more. */
      last() { draw(); },
      /** Everybody is up, and the line has the end's words. From here on the picture stands still. */
      rides() { rode = true; draw(); },
      /** A run that is under way is over at once: the blanket lies over all of them. */
      paused(on) { paused = on; cut(); draw(); },
      /** In two rows of six there is no row for the help picture. */
      keepsPictureRow: () => false,
      leave() {
        now = null;
        mine = null;
        cut();
        fitted.stop();
        clearHeld();
        unpaint();
      }
    };
    return self;
  }

  // ---------- Two children, two blankets (Issue #286, plans/286-four-games.md): Lightning round and Tug of war ----------

  /**
   * The look of a game two children play on one screen. duoScreen and tugScreen hold it, make every part, and play the game: here
   * the parts are put where blanketSizes says, with the park behind them. Both halves stay in the board they were made in, which
   * hears the keys, and nothing that can have the keyboard is ever moved: where a part is, is look.css's.
   *   game       "duo" (Lightning round) or "tug" (Tug of war)
   *   name, line the two lines on the Ready step's sign. They are only seen: the h1 says the first and names the tables. Tug of
   *              war has no `line`, because its own one about how to play is moved to the sign
   *   longest    asked each time: the most figures a fact has and an answer has that either child can be asked now
   *   coat, draw for Lightning round's dogs, which are Tug of war's with no rope: the child's dog's coat, and app.js's tugSceneArt
   * Returns:
   *   arrange(nodes)     before they are shown: { card, head or stage, strip, setup, board, calm, end, howto, tip }, where
   *                      `head` is Lightning round's top row, with its bar, and `stage` and `strip` are Tug of war's own
   *   step(name)         "ready", "go" ("Here it comes"), "play", or "end", as the game comes to each
   *   first(n, side)     both children are in on question `n`: `side` was right first, or null for neither (decision 16)
   *   fit()              the tables changed, so the longest fact may have
   *   leave()            the children left
   */
  function blankets({ game, name, line = "", longest, coat, draw }) {
    const duo = game === "duo", SIDES = ["blue", "yellow"], park = drawing("look-park"), fit = refitted(layOut);
    let nodes = null, sign = null, under = null, half = {}, sizes = null, at = "", unpaint = null, marks = [], ball = null, ballIs = null, drawn = "", started = false, watch = null;

    function arrange(given) {
      nodes = given;
      const { card, setup, board, calm, howto, tip } = nodes, words = document.createElement("p"), quit = (nodes.head || nodes.stage).querySelector(".btn");
      card.dataset.game = game;
      for (const c of SIDES) {
        half[c] = board.querySelector(".duo-half." + c);
        half[c].prepend(drawing("look-asks"));   // the white sign: the question and the line about an answer are on it
      }
      // What can be pressed has the ink edge underneath, which is look-press's.
      for (const key of board.querySelectorAll("button")) key.classList.add("look-press");
      quit.classList.add("look-press", "look-x");
      // The name of the game on its sign, over the dogs. Its posts are in the park's drawing, behind them.
      sign = document.createElement("div");
      sign.className = "look-sign look-game";
      words.className = "look-title";
      words.setAttribute("aria-hidden", "true");
      words.textContent = name;
      sign.append(words);
      if (line) { const p = document.createElement("p"); p.className = "look-line"; p.setAttribute("aria-hidden", "true"); p.textContent = line; sign.append(p); }
      else { howto.classList.add("look-line"); sign.append(howto); }
      tip.remove();   // nothing is gained by turning the phone (decision 19)
      // Whose answers are saved, and Less motion, are under the blankets, so a child comes to Ready first.
      choiceKeys(setup.querySelector(".switch-row"));
      for (const key of setup.querySelectorAll(".look-key")) key.dataset.side = key.textContent.toLowerCase();
      switchKey(calm);
      under = document.createElement("div");
      under.className = "look-saves";
      under.append(setup, calm, ...(line ? [howto] : []));
      board.before(sign);
      board.after(under);
      card.prepend(park);
      if (duo) {
        const strip = drawing("tug-strip look-strip"), bar = nodes.head.querySelector(".progress"), race = drawing("look-parts look-race");
        strip.dataset.coat = coat;
        marks = Array.from({ length: Number(bar.getAttribute("aria-valuemax")) }, () => span("", ""));
        race.append(...marks);
        bar.append(race);
        nodes.strip = strip;
        card.insertBefore(strip, sign);
      } else nodes.strip.classList.add("look-strip");
      // A line that is longer than its place is set smaller, and it is the game that writes it.
      watch = new MutationObserver(() => SIDES.forEach(fitLine));
      for (const c of SIDES) watch.observe(half[c].querySelector(".duo-line, .tug-line"), { childList: true });
      document.addEventListener("keydown", typed, true);
    }

    /** The letters on Lightning round's keys, and the line about them, come with the first key of a keyboard, and stay (decision 18). */
    function typed() {
      document.removeEventListener("keydown", typed, true);
      nodes.card.classList.add("look-typed");
      if (started) layOut();
    }

    /** Sets a half's line as big as it can be and still be whole. */
    function fitLine(c) {
      const p = half[c].querySelector(".duo-line, .tug-line");
      p.style.removeProperty("--look-fit");
      if (at === "ready" || !p.textContent) return;
      for (let k = 1; k > 0.6 && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1); k -= 0.05) p.style.setProperty("--look-fit", String(k));
    }

    /** Puts a box on a half as custom properties, from inside the half's ink edge. */
    function place(node, part, box, rim) {
      for (const k of ["x", "y", "w", "h"]) node.style.setProperty("--look-" + part + "-" + k, (box ? Math.round((box[k] - (k === "x" || k === "y" ? rim : 0)) * 100) / 100 : 0) + "px");
    }

    function layOut() {
      const { card, board, strip, end } = nodes, W = window.innerWidth, H = window.innerHeight, safe = fit.safe(), text = textSize();
      const s = sizes = blanketSizes({ game, W, H, safe, text, longest: longest() });
      BODY.classList.toggle("look-phone", s.phone);
      BODY.classList.toggle("look-wide", s.wide);
      card.dataset.face = at;
      card.dataset.shape = s.stacked ? "over" : s.side ? "side" : "tablet";
      card.classList.toggle("look-two", s.two);
      card.classList.toggle("look-square", s.square);
      card.classList.toggle("look-besides", s.beside);
      card.classList.toggle("look-cornered", s.corner);
      put({
        left: s.left, right: s.right, round: s.round, top: s.top, ask: s.ask, "key-font": s.key, line: s.line, tag: s.tag, "tag-h": s.tagH, pass: s.pass, gap: s.gap, passes: s.passH, foot: s.foot,
        "board-x": s.x, "board-y": s.boardY, "board-w": W - 2 * s.x, "board-h": s.sides.yellow.blanket.y + s.sides.yellow.blanket.h - s.boardY
      });
      for (const c of SIDES) {
        const b = s.sides[c], on = b.blanket;
        place(half[c], "half", { x: on.x - s.x, y: on.y - s.boardY, w: on.w, h: on.h }, 0);
        for (const part of ["sign", "keys", "pass"]) place(half[c], part, b[part], RIM);
      }
      // A step's own sizes go with it, so a window turned later has none from before.
      const OWN = { ready: ["ready-y", "half", "between", "amid", "across", "game-w", "game-font"], end: ["end-y", "end-w"] };
      for (const step in OWN) if (step !== at) for (const name of OWN[step]) BODY.style.removeProperty("--look-" + name);
      let band = s.strip, page = s.pageH, posts = [];
      if (at === "ready") {
        const wide = s.side ? (duo ? 260 : 420) : s.phone ? (duo ? 232 : 256) : duo ? 420 : 480, room = W - 2 * (Math.max(s.left, s.right) + s.round + 8), signW = Math.min(wide, room), big = Math.min(s.side ? 18 : s.phone ? 25 : 42, (signW - 18) / (name.length * 0.56));
        put({ "game-w": signW, "game-font": big });
        const signH = sign.offsetHeight;
        card.classList.remove("look-amid");   // it is measured as it is under the blankets
        const foot = Math.max(s.foot, safe.b + 2), r = readySizes(s, { W, H }, signH, under.offsetHeight + (s.phone ? 16 : 28) + foot);
        if (!r.mid) put({ foot });   // the last thing on the page is off the home line
        put({ "ready-y": r.y, half: r.half, between: r.gap, amid: r.mid });
        // The twelve tables on a blanket's panel are in whole rows: six, four or three across, each key at least 44.
        const inner = (W - 2 * s.x - (s.stacked ? 0 : r.gap)) / (s.stacked ? 1 : 2) - (s.phone ? 48 : 74), least = Math.max(44, 38 * text) + 7;
        BODY.style.setProperty("--look-across", String([6, 4, 3].find((n) => n * least - 7 <= inner) || 3));
        card.classList.toggle("look-amid", r.mid > 0);
        band = r.strip;
        posts = [0.16, 0.84].map((part) => ({ x: (W - signW) / 2 + signW * part, y: s.top + signH - 6 }));
        page = H;   // or as tall as what is on it, which is in the page's own flow
      }
      if (at === "end") {
        // The white card, and the park at the page's foot. On an iPad the dogs are in the middle of what is left.
        const y = s.wide ? s.top : s.top + s.round + (s.phone ? 14 : 20), most = s.side ? 96 : s.strip.h;
        put({ "end-y": y, "end-w": Math.min(W - (s.side ? 2 * Math.max(s.left, s.right) + 2 * s.round + 16 : 28), s.side ? 560 : s.phone ? 362 : 680) });
        const foot = y + end.offsetHeight, low = s.side ? Math.max(4, s.foot - 8) : s.phone ? Math.max(30, s.foot) : 60;
        const h = s.phone ? most : Math.max(130, Math.min(most, H - foot - low - 10));   // on an iPad the dogs are smaller before the page is longer
        page = Math.max(H, foot + h + low + (s.side ? 4 : 10));
        band = { y: s.phone ? page - h - low : Math.min(page - h - low, foot + (page - foot - h) / 2), h };
      }
      // On an iPhone's side Quit is beside the dogs, so Tug of war's two teams pull between it and as far from the other end.
      put({ "page-h": page, "strip-y": band.y, "strip-h": band.h, "strip-in": s.side && !duo ? s.left + s.round + 6 : 0 });
      const key = [W, band.h, s.wide, s.phone, JSON.stringify(posts), Math.round(band.y)].join();
      if (key !== drawn) { drawn = key; park.innerHTML = ART.park(W, band.h, s.phone ? (s.side ? 0.6 : 0.66) : s.wide ? 1.2 : 1.15, posts.map((p) => ({ x: p.x, y: p.y - band.y, w: s.phone ? 10 : 14 }))); if (duo) dogs(strip, W, band.h, s); }
      SIDES.forEach(fitLine);
    }

    /** Lightning round's dogs: Tug of war's two teams, nearer and at rest, with the ball between them in place of the rope. */
    function dogs(strip, W, h, s) {
      if (strip.dataset.size === W + " " + h) return;
      strip.dataset.size = W + " " + h;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), big = s.phone ? (s.side ? 0.72 : 0.52) : s.wide ? 0.62 : 0.54;
      const plan = G.tugScenePlan(2400, h * big / 0.6, {}, PULL), parts = draw(svg, plan), r = plan.dogH * 0.36, out = plan.dogs.blue.reduce((sum, d) => sum + d.w, 0) / 2 + r * 0.6;   // in a strip this long the dogs are as big as its height lets them be
      for (const gone of [parts.puddle, parts.ripple, parts.ribbonAt, ...parts.rope]) gone.remove();
      svg.setAttribute("class", "tug-scene");
      svg.setAttribute("focusable", "false");
      svg.setAttribute("viewBox", "0 0 " + W + " " + h);
      const at = Math.max(W * 0.24, s.side ? s.left + s.round + 4 + out : 0);   // the middle of Blue's team: on an iPhone's side it is past Quit
      for (const c of SIDES) {
        const xs = plan.dogs[c].map((d) => d.x), end = plan.dogs[c].map((d) => d.x + d.w), middle = (Math.min(...xs) + Math.max(...end)) / 2;
        for (const dog of parts.dogs[c]) dog.style.transform = "translate(" + ((c === "blue" ? at : W - at) - middle) + "px, " + (h * 0.85 - plan.ground) + "px)";
      }
      ball = document.createElementNS("http://www.w3.org/2000/svg", "g");
      ball.setAttribute("class", "look-rolls");
      ball.innerHTML = '<use href="#dg-ball" x="' + -r / 2 + '" y="' + -r + '" width="' + r + '" height="' + r + '"/>';
      svg.append(ball);
      strip.replaceChildren(svg);
      // At the front paws of whoever was first. Where the teams all but meet, it lies over the front dog's paws, so it is always well off the middle.
      ball.look = { blue: Math.min(at + out, W / 2 - r * 1.9), yellow: Math.max(W - at - out, W / 2 + r * 1.9), rest: W / 2, y: h * 0.87 };
      roll();
    }
    /** The ball where it is now: in the middle, or with whoever was first last. Getting there is look.css's. */
    function roll() { if (ball) ball.style.transform = "translate(" + ball.look[ballIs || "rest"] + "px, " + ball.look.y + "px)"; }

    return {
      scene: PULL,
      arrange,
      step(name) {
        if (name === at) return;
        at = name;
        if (name === "end") for (const key of nodes.end.querySelectorAll(".btn")) key.classList.add("look-press", ...(key.classList.contains("primary") ? ["look-next"] : []));
        if (name === "ready") { ballIs = null; for (const m of marks) { m.className = ""; m.textContent = ""; } roll(); }
        if (!started) { started = true; unpaint = paint("look-blankets", LIGHT); fit.start(); } else layOut();
        if (name !== "play") window.scrollTo(0, 0);
      },
      first(n, side) {
        const m = marks[n - 1];
        if (m) { m.className = side || "nobody"; m.textContent = side === "blue" ? "\u2605" : side === "yellow" ? "\u25cf" : ""; }
        if (side) ballIs = side;
        roll();
      },
      fit() { if (started) layOut(); },
      leave() {
        document.removeEventListener("keydown", typed, true);
        watch.disconnect();
        fit.stop();
        clearHeld();
        unpaint();
      }
    };
  }

  /** handPlace for a key on the page: its number measured as text, so the padding and the tick are not counted. */
  function handRoom(key) {
    const range = document.createRange();
    range.selectNodeContents(key.querySelector(".value"));
    const tick = key.querySelector(".pm-tick"), seen = tick && getComputedStyle(tick).display !== "none" && getComputedStyle(tick).visibility !== "hidden";
    const at = handPlace(key.getBoundingClientRect(), range.getBoundingClientRect(), seen ? tick.getBoundingClientRect() : null);
    // The hand is the key's child, so it is placed from inside the key's border.
    return at && Object.assign(at, { left: at.left - key.clientLeft, top: at.top - key.clientTop });
  }

  /**
   * handPlaceIn for a balloon or a card on the page (task 6.3): `target` is the element the hand will be a child of, `markBox`
   * its number's or sign's text box, `avoid` the boxes it stays off (the tick, the letter; null ones left out). The shape is
   * the element's own: an ellipse for a balloon, rounded corners for a card. Like handRoom, left and top are from inside
   * the target's border, since the hand is its child.
   */
  function shapedRoom(target, markBox, avoid, shape, drawn = target) {
    // `drawn` is the element whose border and corners draw the shape, where that is not the target (a card's face is inside its button).
    const cs = getComputedStyle(drawn), edge = (parseFloat(cs.borderTopWidth) || 0) + 1;
    const at = handPlaceIn({ target: target.getBoundingClientRect(), mark: markBox, avoid, shape, edge, radius: parseFloat(cs.borderTopLeftRadius) || 0 });
    return at && Object.assign(at, { left: at.left - target.clientLeft, top: at.top - target.clientTop });
  }

  /** A hand already drawn is only moved to where `fresh` is, with its side: the one tap is not started over (task 7.7). */
  function moveHand(was, fresh) {
    was.classList.toggle("look-hand-flip", fresh.classList.contains("look-hand-flip"));
    // Only when the place changed: WebKit starts a running animation over when an element's style attribute is written, even to the same
    // text, and a layout that moved nothing must not give the hand a second tap.
    if (was.style.cssText !== fresh.style.cssText) was.style.cssText = fresh.style.cssText;
  }

  /** The hand as a child of its key, at `room`. Hidden from screen readers and takes no pointer: the key is what is tapped. */
  function drawnHand(room) {
    const hand = drawing("look-hand" + (room.flip ? " look-hand-flip" : ""), '<svg viewBox="0 -8 62 82" focusable="false">' +
      '<path class="look-hand-tapping" d="M17 4l-6-4M31 0V-6M45 4l6-4"/>' +
      '<path class="look-hand-glove" d="M24 12c0-5 3-8 7-8s7 3 7 8v26l4-3c4-3 9-2 11 2 2 3 1 6-1 8l-10 12c-5 6-11 9-19 9h-3c-10 0-17-8-17-18V40c0-4 3-6 6-6s5 2 5 5V12z"/>' +
      '<path class="look-hand-folds" d="M24 38V32M14 46v-6M34 38v-4"/></svg>');
    hand.style.cssText = "left:" + room.left + "px;top:" + room.top + "px;width:" + room.height * HAND_WIDE + "px;height:" + room.height + "px";
    return hand;
  }

  /**
   * Play on the Plus and Minus side, in the green house (task 5.1 of plans/329-pm-look-and-games.md). The board holds the
   * dots, the question and the adding line, each at its size from the start, so nothing moves when one of them comes.
   * The sizes are pmPlaySizes'. `dog` is app.js's pmLookDog.
   *   arrange({ card, head, bar, dots, widget, under, facts })   once, before the first question; `facts` are the round's
   *   asked()      at each question and each miss: a page taller than the window shows the board and the keys together
   *   progress(%)  where Leo's face is on the bar
   *   leave()      on the way out
   */
  function play(dog) {
    const stage = roomStage("pm", dog);
    let n = null, board = null, hedge = null, face = null, unpaint = null;
    // After a turn of the device or a new text size the page is laid out again, and then the keys are brought back into view.
    const watch = refitted(() => { layOut(); placeHand(); inView(); });
    let pointed = null;   // the key the drawn hand is on, or null
    let tapped = false;   // this hand has made its one tap

    /**
     * Draw the hand in the key it points at, or take it away where the key has no room (the device was turned, or the
     * text grown). A shown question must still say which key, so that key is then lit instead.
     */
    function placeHand() {
      if (!pointed) return;
      const was = pointed.querySelector(".look-hand"), room = handRoom(pointed);
      if (!room) {
        if (was) was.remove();
        if (n.grid.classList.contains("showing")) pointed.classList.add("right", "lit");
        return;
      }
      const hand = drawnHand(room);
      // A hand already there is only moved.
      if (was) {
        was.classList.toggle("look-hand-flip", room.flip);
        was.style.cssText = hand.style.cssText;
        return;
      }
      // It taps once. Once that is done it is made still for good: laying the page out again takes the look's classes off
      // the page for a moment (today()), which would otherwise start the animation over, as a new element would.
      if (tapped) hand.classList.add("look-hand-still");
      hand.addEventListener("animationend", () => { tapped = true; hand.classList.add("look-hand-still"); });
      pointed.append(hand);
    }

    /** A page taller than the window shows the board and the keys together; it only ever scrolls down to them. */
    function inView() {
      if (!BODY.classList.contains("look-scrolls")) return;
      const dy = G.padScroll(board.getBoundingClientRect().top - 8, n.grid.getBoundingClientRect().bottom + 12, window.innerHeight);
      if (dy > 0) window.scrollBy({ top: dy, behavior: "instant" });
    }

    /**
     * Today's key and question size in this window, which the look's may not be smaller than. Read from a copy of the card as
     * the app draws it without the look: the look's classes come off the page while it is measured, and go back before it is
     * drawn again, with the page where it was.
     */
    function today() {
      const own = ["look-walk", "look-adventure", "look-inside", "look-younger", "look-phone", "look-wide", "look-scrolls", "dog-run"].filter((c) => BODY.classList.contains(c));
      const y = window.scrollY, copy = document.createElement("div");
      copy.className = "card quiz pm-quiz";
      copy.style.cssText = n.card.style.cssText;
      copy.style.visibility = "hidden";
      const question = n.question.cloneNode(true), grid = n.grid.cloneNode(true);
      grid.removeAttribute("style");
      for (const key of grid.querySelectorAll(".choice")) key.classList.remove("look-press");   // youngerKeys' own, which paints and sizes
      for (const v of grid.querySelectorAll(".value")) v.textContent = String(n.fact.a + n.fact.b);
      for (const x of grid.querySelectorAll(".look-hand")) x.remove();
      copy.append(n.head.cloneNode(true), n.dots.cloneNode(true), question, n.under.cloneNode(true), grid);
      copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
      copy.querySelectorAll(".look-face, .look-arrow").forEach((x) => x.remove());
      BODY.classList.remove(...own);
      n.card.parentNode.append(copy);
      const key = grid.querySelector(".choice").getBoundingClientRect(), px = parseFloat(getComputedStyle(question).fontSize);
      copy.remove();
      BODY.classList.add(...own);
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
      return { h: key.height, w: key.width, px };
    }

    /** Work every size out and hand them to look.css. */
    function layOut() {
      const W = window.innerWidth, H = window.innerHeight, safe = watch.safe(), text = textSize(), now = today();
      const lineEm = lineWidth(n.card, n.question, n.fact);
      board.dataset.widest = n.fact.a + "," + n.fact.b;   // for tools/look-younger-check.js, which measures that line itself
      const across = sizesAcross({ W, H, safe, text, lineEm: 1, room: INSIDE }, {});
      BODY.classList.toggle("look-phone", across.phone);
      BODY.classList.toggle("look-wide", across.wide);
      const count = n.grid.children.length;
      const s = pmPlaySizes({ W, H, safe, text, count, today: now, todayPx: now.px, lineEm });
      const top = safe.t + (across.phone ? (across.wide ? 10 : 4) : 12);
      put({ left: across.left, right: across.right, round: across.round, top, "sign-x": s.signX, "sign-y": s.signY, "sign-w": s.boardW, "sign-h": s.boardH, question: s.px, "keys-x": s.areaX, "keys-y": s.top, "keys-w": s.areaW, key: s.keyH, "key-gap": s.gap, "key-w": s.keyW, grass: s.grass, "page-h": s.pageH, "street-w": s.streetW, "pm-cell": s.cell, "key-font": across.keyFont });
      BODY.style.setProperty("--look-pm-rows", String(count === 4 ? 4.4 : count === 11 ? 2 : 1));
      BODY.style.setProperty("--look-scale", s.scale.toFixed(4));
      BODY.classList.toggle("look-scrolls", s.pageH > H);
      youngerKeys(n.grid, s);
      furnish(stage, { streetW: s.streetW, scale: s.scale, pageH: s.pageH, grass: s.grass, signEnd: s.signEnd });
    }

    /** Leo's face for the progress bar, from the drawing in the room, so it has his coat. */
    function drawFace() {
      const world = stage.querySelector(".dog-world"), leo = world && world.querySelector(".dog-leo");
      if (!leo) return;
      face.dataset.coat = world.dataset.coat;
      const copy = faceOf(leo, "56 4 42 40", ", .smile, .lv-crown, .lv-bandana, .lv-star");
      copy.removeAttribute("class");
      face.replaceChildren(copy);
    }

    return {
      arrange({ card, head, bar, dots, widget, under, facts }) {
        const [question, grid] = widget.nodes;
        // The widest question of the round, so the question's size is worked out once for all of them.
        const digits = (f) => String(f.a).length + String(f.b).length, fact = facts.reduce((a, b) => (digits(b) > digits(a) ? b : a));
        n = { card, head, bar, dots, question, under, grid, fact };
        unpaint = paint("look-walk", roomLight("pm"));
        BODY.classList.add("look-adventure", "look-inside", "look-younger", "dog-run");   // dog-run: the room places the page, so app.js does not scroll to the keys
        const back = head.querySelector(".pm-home-link");
        back.classList.add("look-back");
        back.setAttribute("aria-label", YOUNGER_BACK.round);   // the round arrow's name on every younger screen (question 7)
        back.append(drawing("look-arrow", ART.back));
        face = drawing("look-face");
        bar.append(drawing("look-goal", ART.goals.bone), face);
        board = document.createElement("div");
        board.className = "look-board look-pm-board";
        card.insertBefore(board, dots);
        board.append(dots, question, under);
        hedge = drawing("look-hedge");
        stage.firstChild.append(hedge);
        card.prepend(stage);
        watch.start();
        requestAnimationFrame(drawFace);
        window.scrollTo({ top: 0, behavior: "instant" });
      },
      progress(pct) { n.bar.style.setProperty("--look-pct", pct.toFixed(1) + "%"); },
      asked: inView,
      /** Put the drawn hand on `key`; false, and nothing drawn, where the key has no room for one (task 5.4). */
      hand(key) {
        if (!handRoom(key)) return false;
        pointed = key;
        tapped = false;
        placeHand();
        return true;
      },
      noHand() {
        for (const x of n.grid.querySelectorAll(".look-hand")) x.remove();
        pointed = null;
      },
      leave() {
        watch.stop();
        BODY.classList.remove("dog-run");
        unpaint();
        clearHeld();
      }
    };
  }

  /** Takes off the page what a game that fills the window, or a page in the room, put on it to lay itself out. */
  function clearHeld() {
    BODY.classList.remove("look-walk", "look-adventure", "look-inside", "look-phone", "look-wide", "look-scrolls", "look-flowers", "look-picture", "look-no-picture", "look-keys-clear", "look-timed", "look-tags-below", "look-learn", "look-onfloor", "look-no-leo", "look-balloons", "look-front", "look-two", "look-shuffle", "look-shuffle-beside", "look-washing", "look-named", "look-signside", "look-movies", "look-wake", "look-dash", "look-younger", "look-pm-cards", "look-add-beside", "look-pm-walk", "look-pm-signed", "look-pull");
    for (const name of Array.from(BODY.style)) if (name.startsWith("--look-")) BODY.style.removeProperty(name);
  }

  /**
   * A game that fills the window: the sign with the question over the place, the bar with the dog's face, and the keys.
   * The walk is made of it, and so is every place that stands as a street does, so their sizes cannot drift apart.
   *   room     what the place needs (STREET, one of ADVENTURES, or INSIDE)
   *   goal     the picture at the bar's end, one of look-art.js's own strings
   *   light    the sky's light, as paint takes it
   *   scene, ground   a street's place, as look.css knows it, and what its keys stand on, from look-art.js. A side
   *            adventure has neither: its own place runs to the window's foot
   *   adventure  whether this is a place of its own (a side adventure, or the room), not a walk. Its own ground runs to the window's foot, so no grass is
   *            laid over it, and its bar has a part for each right answer (nodes.total; none without it)
   *   younger  a walk on the Plus and Minus side (task 9.1 of plans/329-pm-look-and-games.md, as task 9.0 drew it and the owner picked
   *            on 2026-12-09). Its nodes are pmWalkScreen's: no status line and no offer; `feedback` is the line a missed take-away's
   *            adding fact is written in (empty otherwise), `back` the head's link to the younger home, which becomes the round
   *            arrow with no tag (question 7 A), and `notches` where each stop ends on the bar (GamesCore.pmWalkBar, question 14 C).
   *            `says` is { fact, sample }: the walk's widest question and its widest adding line, for the sign to be made once.
   *            The question is never smaller than today's, and the keys are pmWalkKeys'. signed(row) puts the walk's end sign, the
   *            place's paw prints, on the sign in place of the question and the keys. The drawn hand (task 9.3) is
   *            Play's hand(key) and noHand(), on the walk's keys
   * Where the room has a frame the place is indoors: the sign has no posts, and the keys no hedge behind them. Nothing is
   * offered there and there is no status line, so `nodes` may have no choice and no status.
   * Returns what the list at the top says of a walk, but for the parts that are a street's own.
   */
  function stand({ room, goal, light, scene = "", ground = null, adventure = false, younger = false }) {
    let nodes = null, board = null, slot = null, hedge = null, posts = [], face = null, says = null, sizes = null;
    const indoors = Boolean(room.frame);
    let parts = [];   // the bar's, one for each right answer of a side adventure
    let safeProbe = null, safeWatch = null, textWatch = null, wordWatch = null, queued = 0;
    let last = null;   // the first of a correction's nodes, once the next question is up under it
    let held = null;   // what stays for as long as the room does: the card, the bar, the stage
    let plain = null;  // a board with no question on it, while one is up (still)
    let walkKeys = null;   // a younger walk's keys, as pmWalkKeys laid them out last
    let pointed = null;    // a younger walk's key the drawn hand is on (task 9.3), or null
    let tapped = false;    // that hand has made its one tap

    /** Moves the card's parts to their places. The order in the page is the order they are read in: the top row, the sign (its words, then the question), the offer, the keys. */
    function arrange(given) {
      take(given);
      step(given);
    }

    /** What is done once: the place, the bar, and what watches the window. Learn calls it when it opens, and then step or still for each of its steps. */
    function take(given) {
      held = nodes = given;
      now = self;
      BODY.classList.add("look-walk");
      BODY.classList.toggle("look-adventure", adventure);
      BODY.classList.toggle("look-inside", indoors);
      BODY.dataset.light = light;
      if (ground) BODY.dataset.ground = scene;   // look.css has its color
      ROOT.style.overscrollBehavior = "none";   // a screen that fills the window does not bounce
      // Everything drawn is inside the scene, so a tap on it is a tap on the scene (it ends a pause), and Leo runs in
      // front of the sign's posts.
      const strip = nodes.stage.firstChild;
      posts = indoors ? [] : [drawing("look-post"), drawing("look-post")];
      hedge = drawing("look-hedge");
      strip.prepend(...posts);
      if (ground) {
        const grass = drawing("look-grass", ground.edge);
        grass.append(...["l", "r"].map((side) => drawing("look-tuft look-tuft-" + side, ground.tuft)), ...["l", "r"].map((side) => drawing("look-bush look-bush-" + side, ground.bush)));
        strip.append(grass);
      }
      strip.append(hedge);
      face = drawing("look-face");
      nodes.bar.append(...(goal ? [drawing("look-goal", goal)] : []), face);
      if (younger) youngerTop();
      BODY.classList.toggle("look-timed", Boolean(nodes.clock));
      if (nodes.clock) clockUp();
      if (nodes.total) {
        const row = drawing("look-parts");
        parts = Array.from({ length: nodes.total }, () => document.createElement("span"));
        row.append(...parts);
        face.before(row);
      }
      safeProbe = drawing("look-safe");
      BODY.append(safeProbe);
      // The window turning, the parts of it the device covers (at the app's first start those are 0 until after the first
      // layout, and no event tells of it), the text size (a font size on <html>, which no media query and no event tells of), and the
      // letters arriving all change what fits.
      window.addEventListener("resize", again);
      safeWatch = new ResizeObserver(again);
      safeWatch.observe(safeProbe, { box: "border-box" });
      textWatch = new MutationObserver(again);
      textWatch.observe(ROOT, { attributes: true, attributeFilter: ["style"] });
      // A weight of the letters is only fetched once something is set in it, and the first to be may be a copy that is measured below. So
      // it is not asked whether they are here now: each time some arrive, the sizes are worked out again.
      if (document.fonts) document.fonts.addEventListener("loadingdone", again);
      wordWatch = new MutationObserver(fitWords);
      requestAnimationFrame(drawFace);
    }

    /**
     * A younger walk's top row (task 9.1): the head's link to the younger home is the round arrow, untagged as every round's is
     * (question 7 A), and heard as "Back to Plus and Minus"; the map stays the walk's round map button. The bar has a notch at the
     * end of each stop (question 14 C), under Leo's face, each a drawing in ink with a white edge so it reads on the green fill.
     */
    function youngerTop() {
      BODY.classList.add("look-younger", "look-pm-walk");
      nodes.back.classList.add("look-back");
      nodes.back.setAttribute("aria-label", YOUNGER_BACK.round);
      nodes.back.append(drawing("look-arrow", ART.back));
      const row = drawing("look-notches");
      for (const at of nodes.notches) {
        const notch = drawing("look-notch", NOTCH);
        notch.style.setProperty("--look-at", (at * 100).toFixed(3) + "%");
        row.append(notch);
      }
      face.before(row);
    }

    /**
     * Today's younger walk in this window and text size, which the look's may not be smaller than: { w, h } of a key and px, the
     * question's size. Read from a copy of the card's question and keys as the website draws them: the look's classes come off
     * the page while it is measured, and go back before it is drawn again, with the page where it was (as Play's does).
     */
    function youngerToday() {
      const own = [...BODY.classList].filter((c) => c.startsWith("look-"));
      const y = window.scrollY, copy = document.createElement("div");
      const [question, grid] = nodes.widget.nodes.map((n) => n.cloneNode(true));
      copy.className = nodes.card.className;
      copy.style.visibility = "hidden";
      grid.removeAttribute("style");
      copy.append(question, grid);
      copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
      for (const x of grid.querySelectorAll(".look-hand")) x.remove();   // the drawn hand is the look's, not today's
      // Before the first question the keys hold no number yet, and a key's height comes from its number's line: each is given one.
      grid.querySelectorAll(".choice").forEach((k) => { if (!k.textContent.trim()) k.textContent = "8"; });
      BODY.classList.remove(...own);
      nodes.card.parentNode.append(copy);
      // A key or a number not drawn yet measures as nothing, which floors nothing: the next layout, with a question up, measures it.
      const k = grid.querySelector(".choice"), key = k ? k.getBoundingClientRect() : { width: 0, height: 0 }, num = question.querySelector(".num");
      const px = num ? parseFloat(getComputedStyle(num).fontSize) : 0;
      copy.remove();
      BODY.classList.add(...own);
      if (window.scrollY !== y) window.scrollTo({ top: y, behavior: "instant" });
      return { w: key.width, h: key.height, px };
    }

    /** A question's own parts, on a board made for the longest it can say. `nodes.opening` is a line that is there while nothing is said about an answer. */
    function step(given) {
      nodes = Object.assign({}, held, given);
      says = given.says;
      plain = last = null;
      const [question, pad] = nodes.widget.nodes;
      board = document.createElement("div");
      board.className = "look-board";
      slot = document.createElement("div");
      slot.className = "look-words";
      if (nodes.status) slot.append(nodes.status);
      if (nodes.opening) { nodes.opening.classList.add("look-lead"); slot.append(nodes.opening); }
      slot.append(nodes.feedback);
      board.append(slot, ...(nodes.note ? [nodes.note] : []), question, ...(nodes.cap ? [nodes.cap] : []));
      if (nodes.note) nodes.note.classList.add("look-lost");
      nodes.card.insertBefore(board, pad);
      if (nodes.choice) nodes.card.insertBefore(nodes.choice, pad);
      shown();
    }

    /**
     * A board with no question on it, in the same room.
     *   card      the element its parts are in
     *   on        what is on the board, in the order it is read in; table the one of them that is a table to read, if one is, and
     *             two whether that starts in two columns (Division's)
     *   opening, feedback, longest   in place of `on`: a line, what is said about a pair, and the longest of that, which the board has room for from the start
     *   keys      the element the keys are in, and group which of GROUPS they are
     */
    function still(given) {
      nodes = held;
      plain = Object.assign({}, given, { stage: held.stage, count: given.keys.querySelectorAll("button").length });
      last = null;
      board = document.createElement("div");
      board.className = "look-board look-notice";
      slot = null;
      if (given.feedback) {
        slot = document.createElement("div");
        slot.className = "look-words";
        const room = drawing("look-longest");
        room.textContent = given.longest;
        given.opening.classList.add("look-lead");
        slot.append(given.opening, given.feedback, room);
        board.append(slot);
      } else board.append(...given.on);
      given.keys.classList.add("look-ways", "look-" + given.group);
      given.keys.querySelectorAll("button").forEach((b) => { b.classList.remove("btn", "primary", "big", "match-item"); b.classList.add("look-press", ...(given.group === "next" ? ["look-next"] : ["look-match"])); });
      given.card.insertBefore(board, given.keys);
      plain.on = board;
      shown();
    }

    /** A new board is up: its sizes, from the top of the page, and its words watched. */
    function shown() {
      layOut();
      if (indoors) {   // out on a street the first words do this, and nothing has been scrolled yet
        fitWords();
        if (window.scrollY) window.scrollTo({ top: 0, behavior: "instant" });
      }
      wordWatch.disconnect();
      wordWatch.observe(board, { childList: true, characterData: true, subtree: true });
    }

    /**
     * A timed run's top row: its clock in a pill of its own at the end, and its tags under the bar. `nodes.clock` is { node,
     * most }, the clock and the longest it can say, and `nodes.tags` the tags, each { node, most, after }: `after` is a word
     * that is only seen.
     */
    function clockUp() {
      const pill = document.createElement("div"), tags = document.createElement("div");
      pill.className = "look-clock";
      nodes.clock.node.replaceWith(pill);
      pill.append(drawing("look-clockface", ART.clock), nodes.clock.node);
      tags.className = "look-tags";
      for (const tag of nodes.tags) {
        tag.node.classList.add("look-tag");
        if (tag.after) tag.node.append(span("", tag.after, true));
        tags.append(tag.node);
      }
      pill.after(tags);
    }

    /**
     * How wide the clock is at its longest, which is how wide it always is, and whether the tags at their longest fit between
     * the round button and it. If not they have a row of their own, and there, if it takes that, smaller letters.
     */
    function clockSizes(across, W) {
      const probe = nodes.card.querySelector(".quiz-head").cloneNode(true), pill = probe.querySelector(".look-clock"), tags = probe.querySelector(".look-tags");
      probe.classList.add("look-probe");
      probe.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      pill.querySelector(".clock").textContent = nodes.clock.most;
      [...tags.children].forEach((n, i) => { n.textContent = nodes.tags[i].most; });
      put({ "clock-w": 0 });
      nodes.card.append(probe);
      const clock = Math.ceil(pill.getBoundingClientRect().width), wide = tags.getBoundingClientRect().width, whole = W - across.left - across.right;
      probe.remove();
      const below = wide > whole - across.round - clock - across.round * 0.45 - 20;
      const tag = Math.min(across.tag, across.tag * whole / wide);
      put({ "clock-w": clock, tag });
      BODY.classList.toggle("look-tags-below", below);
      return { below, tag };
    }

    /** Whether an offer's buttons are up, in the keys' place. */
    const offered = () => Boolean(nodes.choice && !nodes.choice.hidden);

    /** Lay out again, once, at the next frame. */
    function again() {
      cancelAnimationFrame(queued);
      queued = requestAnimationFrame(() => {
        if (now !== self) return;
        layOut();
        fitWords();
        // Something to answer is up, and the page may only now be taller than the window: keep Go in view.
        if (!plain && (!board.classList.contains("look-whole") || offered())) self.asked();
      });
    }

    /** Work every size out from the window, the device, and the text size, and hand them to look.css. */
    function layOut() {
      if (!board) return;
      const W = window.innerWidth, H = window.innerHeight, safe = safeAreas(safeProbe);
      if (plain) { sizes = null; return layBoard(plain, safe); }
      BODY.classList.remove("look-onfloor", "look-no-leo");
      const text = parseFloat(getComputedStyle(ROOT).fontSize) / 16, lineEm = lineWidth(nodes.card, nodes.widget.nodes[0], says.fact);
      const today = younger ? youngerToday() : null;
      let across, signH;
      // Each step is measured on the sign itself, and the first that needs no scrolling is kept, or else the last.
      for (const step of sizeSteps(W, H, text)) {
        across = sizesAcross({ W, H, safe, text, lineEm, room, least: today ? today.px : 0 }, step);
        put({ left: across.left, right: across.right, round: across.round, "key-gap": across.gap, "keys-w": across.keysW, "keys-x": across.keysX, "sign-x": across.signX, "sign-w": across.signW, question: across.question, words: across.words, tag: across.tag, "tag-out": room.tag, "key-font": across.keyFont, "offer-font": across.offerFont, "street-w": across.streetW });
        BODY.classList.toggle("look-phone", across.phone);   // the sign's margins, which signHeight measures with
        BODY.classList.toggle("look-wide", across.wide);
        let below = false;
        if (nodes.clock) { const c = clockSizes(across, W); below = c.below; across.tag = c.tag; }
        signH = signHeight();
        // The help picture's row, only where an answer waits for Go (a picked answer has nothing to show), and where the picture
        // is no wider than the keys: it is 8.3 rem and its margins, and the keys of a small window do not grow with the text.
        const pictureH = nodes.widget.waits && 133 * text + 14 <= across.keysW ? Math.ceil(2.2 * 16 * text) : 0;
        sizes = sizesDown({ W, H, safe, signH, pictureH, room, below, ...(today ? { keyLeast: today.h } : {}) }, across);
        if (younger) {
          walkKeys = pmWalkKeys({ W, safe, count: nodes.widget.nodes[1].children.length, today }, across, sizes, { right: across.signX + across.signW, bottom: sizes.signEnd });
          sizes.pageH = walkKeys.pageH;
        }
        if (sizes.pageH <= H) break;
      }
      put({ top: sizes.top, "sign-y": sizes.signY, "sign-h": signH, "keys-y": sizes.keysY, key: sizes.key, grass: sizes.grass, "page-h": sizes.pageH });
      BODY.style.setProperty("--look-scale", sizes.scale.toFixed(4));
      BODY.classList.toggle("look-scrolls", sizes.pageH > H);
      // A side adventure opens with a line and no question, and the picture comes with the first question. Its row is kept from the start, so the keys do not move then. Indoors the picture goes after the first answers, and the row stays.
      BODY.classList.toggle("look-picture", adventure && sizes.picture);
      // Where there is no row for the help picture, it is not drawn (look.css). This is what keepsPictureRow tells app.js, and
      // it holds from this layout on, before app.js has checked again (it checks only when the keys change size).
      BODY.classList.toggle("look-no-picture", !sizes.picture);
      BODY.classList.toggle("look-keys-clear", keysClear(across, sizes.scale, room));
      // Beside the keys there is room for flowers on a tablet held upright, and nowhere else.
      BODY.classList.toggle("look-flowers", !across.wide && across.keysX >= 150);
      if (younger) youngerKeysAt(walkKeys, across, signH, text, today, lineEm);
      if (indoors) {
        furnish(nodes.stage, { streetW: across.streetW, scale: sizes.scale, pageH: sizes.pageH, grass: sizes.grass, signEnd: sizes.signEnd });
        return;   // the rest is a street's: the sign's posts, the sign at its end, and the hedge
      }
      const road = sizes.pageH - sizes.grass - 64 * sizes.scale;   // the posts stand on the sidewalk, behind the road
      posts.forEach((post, i) => {
        post.style.left = Math.round(across.signX + across.signW * (i ? 0.85 : 0.13)) + "px";
        post.style.top = sizes.signEnd - 10 + "px";
        post.style.height = Math.max(0, Math.round(road - sizes.signEnd + 14)) + "px";
      });
      const sign = nodes.stage.querySelector(".dog-banner");
      if (sign) signUp(sign);   // the window turned while it was up
      // On an iPhone the hedge starts lower over the keys, clear of the Map button above it.
      hedge.innerHTML = across.wide ? ART.hedge(W - across.streetW, sizes.pageH - sizes.keysY + (across.phone ? 24 : 34), across.phone ? 43 : 56, (ground || {}).hedge) : "";
    }

    /**
     * A younger walk's keys where pmWalkKeys put them, and the end sign's paw prints at their size: as large as six of them across
     * the sign hold, one size at every place (the design review of task 9.0), and never more than the sign's height allows.
     */
    function youngerKeysAt(k, across, signH, text, today, lineEm) {
      const grid = nodes.widget.nodes[1];
      youngerKeys(grid, k);
      // For tools/look-pm-walk-check.js: today's key and question as measured here, and the most the sign's width lets the widest
      // question be (sizesAcross), which alone may take the question under today's.
      grid.dataset.today = [today.w, today.h, today.px].map((v) => Math.round(v * 10) / 10).join(",");
      grid.dataset.fit = String(Math.floor((across.signW - 2 * (across.phone ? 10 : 16) - 8) / lineEm));
      for (const [name, value] of [["--look-keys-x", k.x], ["--look-keys-y", k.y], ["--look-keys-w", k.rowW]]) grid.style.setProperty(name, value + "px");
      const phone = across.phone;
      put({ paw: Math.max(20, Math.min((phone ? 44 : 64) * Math.min(text, 1.5), (signH - (phone ? 30 : 44)) * 0.7, (across.signW - 60) / 6 / 1.45)) });
      placeHand();   // the keys may have changed size: the hand follows its key, or goes where there is no room
    }

    /**
     * Draw the drawn hand in the younger walk's key it points at, or take it away where the key has no room (the device was
     * turned, or the text grown), as Play's does: a shown question must still say which key, so that key is then lit instead.
     */
    function placeHand() {
      if (!pointed) return;
      const grid = nodes.widget.nodes[1], was = pointed.querySelector(".look-hand"), room = handRoom(pointed);
      if (!room) {
        if (was) was.remove();
        if (grid.classList.contains("showing")) pointed.classList.add("right", "lit");
        return;
      }
      const hand = drawnHand(room);
      // A hand already there is only moved.
      if (was) {
        was.classList.toggle("look-hand-flip", room.flip);
        was.style.cssText = hand.style.cssText;
        return;
      }
      // It taps once, and once that is done it is made still for good: youngerToday takes the look's classes off the page for a
      // moment at each layout, which would otherwise start the animation over, as a new element would.
      if (tapped) hand.classList.add("look-hand-still");
      hand.addEventListener("animationend", () => { tapped = true; hand.classList.add("look-hand-still"); });
      pointed.append(hand);
    }

    /**
     * Show the sign after the street whole. It covers the question's sign and is as tall as its words, which at the
     * largest text can be more than a sideways iPhone. There is nothing to press any more, so it may take the top row's
     * place, then the keys' beside it; and if it is taller than the page still, the page grows, and starts at its top.
     */
    function signUp(sign) {
      const safe = safeAreas(safeProbe), end = sizes.pageH - safe.b - 8;
      sign.style.width = sign.style.left = "";
      if (BODY.classList.contains("look-wide") && safe.t + 8 + sign.offsetHeight > end) {
        const side = Math.max(safe.l, safe.r, 14);
        sign.style.left = side + "px";   // the question's sign starts a little further in, which would put this one's end under a notch
        sign.style.width = window.innerWidth - 2 * side + "px";
      }
      const tall = sign.offsetHeight, top = Math.max(safe.t + 8, Math.min(sizes.signY, end - tall));
      sign.style.top = top + "px";
      if (top + tall > end) {
        put({ "page-h": top + tall + safe.b + 8 });
        BODY.classList.add("look-scrolls");
      }
      if (BODY.classList.contains("look-scrolls")) window.scrollTo({ top: Math.max(0, top - safe.t - 8), behavior: "instant" });
    }

    /**
     * How tall the sign is: the question and the tallest words this walk can show with it (app.js, signSays), or the
     * tallest offer, which has the whole sign. Measured on a copy at the sizes just set, so the sign is made once and
     * never moves during a walk.
     */
    function signHeight() {
      const probe = drawing("look-board look-probe"), words = drawing("look-words");
      probe.append(words);
      nodes.card.append(probe);
      const tallest = (made) => {
        let most = 0;
        for (const node of made) { words.replaceChildren(node); most = Math.max(most, node.getBoundingClientRect().height); }
        return most;
      };
      const line = ([text, dots]) => {
        const p = document.createElement("p"), row = document.createElement("span"), said = document.createElement("span");
        p.className = "dog-status";
        said.className = "words";
        said.textContent = text;
        row.className = "paws";
        for (let i = 0; i < dots; i++) row.append(Object.assign(document.createElement("span"), { className: "paw" }));
        p.append(said, row);
        return p;
      };
      // A younger walk's sign holds the question and one adding line's room, kept at every question, so it never grows with a miss.
      const adding = () => { const n = nodes.feedback.cloneNode(false); n.append(says.sample.cloneNode(true)); return n; };
      const wordsH = younger ? tallest([adding()]) : tallest([...says.lines.map(line), correction(says.miss), ...(nodes.opening ? [nodes.opening.cloneNode(true)] : [])]);
      // The line about a lost try, and the bar for one question's time, have their room from the start.
      let extra = 0;
      for (const node of [nodes.note, nodes.cap]) if (node) {
        const copy = node.cloneNode(true), s = getComputedStyle(node);
        copy.hidden = false;
        probe.append(copy);
        extra += copy.getBoundingClientRect().height + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
        copy.remove();
      }
      probe.classList.add("look-whole");
      const offerH = younger ? 0 : tallest(says.offers.map((text) => line([text, 0])));
      const frame = probe.offsetHeight - probe.clientHeight + parseFloat(getComputedStyle(probe).paddingTop) + parseFloat(getComputedStyle(probe).paddingBottom);
      probe.remove();
      const question = parseFloat(BODY.style.getPropertyValue("--look-question")) * 1.35;
      return Math.ceil(Math.max(question + wordsH + extra, offerH) + frame);
    }

    /**
     * Keep what the sign shows inside it. The sign has the question and its words, or the whole of it is words while no
     * question is up (setting off, an offer, the park). The sizes above hold every line a child reads with a question
     * or an offer up, so this changes nothing then. The long lines at the park (every friend by name) are drawn smaller,
     * a step at a time, and at the largest text the sign grows over the street, where nothing is asked any more.
     * The feedback line and Leo's line share one place, so while there is feedback only it shows.
     */
    function fitWords() {
      if (plain) { if (slot) slot.classList.toggle("look-corrected", plain.feedback.textContent !== ""); return; }
      const question = nodes.widget.nodes[0];
      slot.classList.toggle("look-corrected", nodes.feedback.textContent !== "");
      slot.classList.toggle("look-last", last !== null && nodes.feedback.firstChild === last);
      board.classList.toggle("look-whole", !question.querySelector(".num:not(.entry)").textContent);
      for (const step of [1, 0.9, 0.8, 0.7]) {
        board.style.setProperty("--look-fit", String(step));
        if (board.scrollHeight <= board.clientHeight + 1) return;
      }
    }

    /** Leo's face for the progress bar, from the drawing on the street, so it has his coat. */
    function drawFace() {
      const world = nodes.stage.querySelector(".dog-world"), leo = world && world.querySelector(".dog-leo");
      if (!leo) return;
      face.dataset.coat = world.dataset.coat;
      const copy = faceOf(leo, "56 4 42 40", ", .smile, .lv-crown, .lv-bandana, .lv-star");
      copy.removeAttribute("class");   // the class is where he stands and how he moves on the street
      face.replaceChildren(copy);
    }

    const self = {
      arrange, take, step, still,
      /** A question is up. A correction that is still there is about the last one (a timed run's stays until the next answer), so it goes pale. */
      next() {
        last = nodes.feedback.firstChild;
        slot.classList.toggle("look-last", last !== null);
      },
      progress(pct) { nodes.bar.style.setProperty("--look-pct", pct.toFixed(1) + "%"); },
      /** A side adventure's bar: `done` parts are full, and `marked(i)` says which of them have a dot (a flip at the Picnic). */
      moved(done, marked) {
        self.progress(done / parts.length * 100);
        parts.forEach((part, i) => part.classList.toggle("look-marked", i < done && marked(i)));
      },
      /** A page taller than the window (the largest text on a small one) is brought to the sign and the keys together; anywhere else nothing moves. */
      asked() {
        if (!sizes || plain || !BODY.classList.contains("look-scrolls")) return;
        const below = offered() ? nodes.choice : nodes.widget.nodes[1];
        const dy = G.padScroll(board.getBoundingClientRect().top - 8, below.getBoundingClientRect().bottom + 12, window.innerHeight);
        if (dy > 0) window.scrollBy({ top: dy, behavior: "instant" });
      },
      /**
       * While an offer's buttons are up nothing can be typed, and the answer box is not seen, so it is out of reach of the
       * keyboard and VoiceOver too. It is only taken away once the first button has the focus, and it is back before the
       * buttons go, because it is where the focus goes next.
       */
      offering(up) { board.classList.toggle("look-offer", up); },
      signUp,
      /**
       * A younger walk's end sign (task 9.1): the place's paw prints, `row` (app.js, pmPawRow), in the middle of the question's sign,
       * which keeps its size; the question and the keys are gone. No words: its sentence is said through the status line.
       */
      /** Put the drawn hand on a younger walk's `key`; false, and nothing drawn, where the key has no room for one (task 9.3). */
      hand(key) {
        if (!younger || !handRoom(key)) return false;
        pointed = key;
        tapped = false;
        placeHand();
        return true;
      },
      noHand() {
        if (nodes) for (const x of nodes.widget.nodes[1].querySelectorAll(".look-hand")) x.remove();
        pointed = null;
      },
      signed(row) {
        board.classList.add("look-pm-signed");
        BODY.classList.add("look-pm-signed");
        board.append(row);
      },
      keepsPictureRow: (pad) => (nodes && nodes.widget && pad === nodes.widget.nodes[1] ? Boolean(sizes && sizes.picture) : null),
      leave() {
        now = null;
        cancelAnimationFrame(queued);
        window.removeEventListener("resize", again);
        if (document.fonts) document.fonts.removeEventListener("loadingdone", again);
        if (safeWatch) safeWatch.disconnect();
        if (safeProbe) safeProbe.remove();
        if (textWatch) textWatch.disconnect();
        if (wordWatch) wordWatch.disconnect();
        clearHeld();
        delete BODY.dataset.light;
        delete BODY.dataset.ground;
        ROOT.style.removeProperty("overscroll-behavior");
        tellApp("");
      }
    };
    tellApp(light);
    return self;
  }

  // ---------- Plus and Minus (Issue #329, plans/329-pm-look-and-games.md) ----------
  //
  // The younger side's pages, each a thin wrapper over a page of the look above. app.js makes every link, name and
  // drawing, as for the older pages, and says where each goes; here they are put on the street. Every younger page carries
  // look-younger on the body while it is up, so the younger rules in look.css reach it and nothing else.

  /**
   * A younger page of tables(): the badge before the heading's words, the round arrow, the green house in the middle of
   * the yards, and no gear. `place(page, tight)` is what the page itself moves where it is laid out (the home's Walk and
   * Games), or null: called first as the window asks, then with `tight` where the page is still taller than the window,
   * once the houses have given way. The houses give way to 85%, 70% and 60% of their size, until the page is in the
   * window; never further, since the green house is this side's place (question 5 A), and the page scrolls where that is
   * not enough (task 4.0's drawings, as the owner picked them on 2026-12-08). Returns tables()'s page, with look-younger put on and taken off.
   */
  function youngerPage(parts, place) {
    parts.heading.prepend(span("look-pm-badge", ART.pmBadge, true));
    for (const group of parts.groups) for (const key of group.keys) if (key.shows) key.picture = youngerPictures(key.shows);
    const page = tables(Object.assign({ house: "pm", settings: null, leo: null, line: "" }, parts, { fit(node) {
      const long = () => node.offsetHeight > window.innerHeight + 1;
      const houses = () => {
        node.style.removeProperty("--h");
        const base = getComputedStyle(node).getPropertyValue("--h").trim();
        for (const k of HOUSES_GIVE) {
          if (!base || !long()) break;
          node.style.setProperty("--h", "calc(" + base + " * " + k + ")");
        }
      };
      if (place) place(node, false);
      houses();
      if (place && long() && place(node, true)) houses();   // one row fewer: the houses may be bigger again
    } }));
    const { up, leave } = page;
    return Object.assign(page, {
      up() { BODY.classList.add("look-younger"); up(); },
      leave() { leave(); BODY.classList.remove("look-younger"); }
    });
  }
  /**
   * The pictures of younger games, side by side, for a key whose `shows` names them: Balloons' balloons, and Cards' two
   * cards, the look's own drawings of the older games (task 4.0's drawings), Tags' swing cap (task 7.2), and Pull together's rope
   * with the team's marks (task 10.2, as round 1 drew it). Hidden from readers: the key's name says it.
   */
  function youngerPictures(ids) {
    const art = { balloons: ART.balloons[0], cards: ART.goals.cards, tags: ART.cap("swing"), pull: ART.pull };
    return span("look-pm-pics", ids.map((id) => art[id]).join(""), true);
  }
  const HOUSES_GIVE = [0.85, 0.7, 0.6];   // the houses' sizes, in the order they give way; never under 0.6 (task 4.0)

  /**
   * The younger home (task 4.1; the owner's picks of 2026-12-08: question 13 B, upright the levels first). Top to bottom,
   * which is the order it is read and tabbed in: the round arrow to Home, the sign, Play on the road, the three levels,
   * Walk and the Games key, and Grown-ups, small, at the foot of the grass. In a window on its side Walk and the Games key
   * stand on the road beside Play, and are read after it.
   *   heading   the h1, the side's name
   *   back      the link to Leo home; its words are its tag ("Home", YOUNGER_BACK.home)
   *   road      the walk's own road
   *   play      Play's key, as for tables (the page's one yellow key, with its arrow)
   *   levels    app.js's radio group of the three levels: each keeps its own drawing, number and bar (choiceKeys keep)
   *   games     Walk's key and the Games key, or null for a child with no game open at any level, who has no place for them
   *   grownups  the link to Grown-ups, in the gear's place
   * Returns the page, and `games(shown)`: Walk and the Games key shown or hidden where they stand, so a level tap moves
   * nothing (the review of task 4.0: the look lays its grass at the window's foot, so a row taken away moved every key).
   */
  function youngerHome({ heading, back, road, play, levels, games, grownups }) {
    back.textContent = YOUNGER_BACK.home;   // the round arrow's tag (question 7): it goes to Home
    const row = document.createElement("div");
    row.className = "look-pm-levels";
    row.append(levels);
    choiceKeys(row, { keep: true });
    grownups.className = "look-press look-key look-pm-grownups";
    const page = youngerPage({ page: "pm-home", heading, back, road, groups: [{ road: true, keys: [play] }].concat(games ? [{ id: "look-pm-games", keys: games }] : []), body: [row], foot: [grownups] }, place);
    /**
     * On its side, where the three fit across, Walk and the Games key go up onto the road after Play; upright, under the
     * levels, unless the page is still too tall (`tight`) and the road is wide enough (an upright iPad at 200%), as drawn.
     */
    function place(node, tight) {
      const list = node.querySelector("#look-pm-games");
      if (!list) return false;
      const lane = node.querySelector(".look-lane"), onRoad = window.innerWidth >= ROAD_LEAST && (tight || window.innerWidth > window.innerHeight);
      if (tight && node.dataset.road === "three") return false;
      const before = list.parentNode, had = list.contains(document.activeElement) ? document.activeElement : null;
      const put = (road) => {
        node.dataset.road = road ? "three" : "one";
        if (road) { if (list.parentNode !== lane) lane.append(list); }
        else if (list.previousElementSibling !== row) row.after(list);
      };
      put(onRoad);
      // A window that holds the words at 100% may not at 200% (half a big iPad; a phone on its side whose text size was
      // raised with the page up), so every layout asks, whether or not the games moved. Where a word does not fit, the
      // games go back under the levels, where each key has room.
      if (onRoad && [...lane.querySelectorAll(".look-key")].some(cramped)) put(false);
      if (had && document.activeElement !== had) had.focus({ preventScroll: true });   // a key moved in the page loses the keyboard; it is given back
      return list.parentNode !== before;
    }
    /** Whether a key's word is wider than the key, less its ink edges (2 px each side). */
    function cramped(key) {
      const name = key.querySelector(".look-name");
      if (!name) return false;
      const letters = document.createRange();
      letters.selectNodeContents(name);
      return letters.getBoundingClientRect().width > key.getBoundingClientRect().width - 4;
    }
    page.games = (shown) => {
      const list = page.nodes[0].querySelector("#look-pm-games");
      if (!list) return;
      list.classList.toggle("look-unshown", !shown);
      list.inert = !shown;
    };
    return page;
  }
  const ROAD_LEAST = 560;   // the narrowest window whose road holds Play, Walk and the Games key side by side

  /**
   * The Games key's own page (question 13 B): the games open at the level on show, each the look's key with its picture
   * and its one word, under the sign with the badge and "Games". The round arrow goes back to the younger home.
   *   heading, back, road   as for the home
   *   keys      the games' keys, as for tables
   */
  function youngerGames({ heading, back, road, keys }) {
    return youngerPage({ page: "pm-games", heading, back, road, groups: [{ keys }] }, null);
  }

  /**
   * Plus and Minus's Grown-ups (task 4.3, question 7, row 10 of the plan's screens table): the look's titled page, with
   * the badge beside "Grown-ups" on the sign. The word never breaks at its hyphen. Where the badge and the word do not
   * fit on one line the badge is left off; where the word alone does not fit beside the round arrow the sign goes under
   * it, the row's whole width; and where it still does not fit (an iPad third at 200%) its letters get smaller, never
   * under the page's own text size, since it is a grown-up's heading. `calm` is the Less motion switch's row, made one
   * key as the look's other switches are. Reached through titled(heading, back, { younger: { calm } }). Returns titled()'s
   * head, up, and leave.
   */
  function youngerTitled(heading, back, { calm }) {
    const word = heading.textContent.replace("-", "\u2011"), badge = span("look-pm-badge", ART.pmBadge, true);
    heading.textContent = word;
    heading.prepend(badge);
    if (calm) switchKey(calm);
    const page = titled(heading, back), head = page.head;
    /** On how many lines the word is: its own text, measured as a range. */
    function lines() {
      const letters = document.createRange();
      letters.selectNodeContents(heading.lastChild);
      return new Set([...letters.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4))).size;
    }
    /** Whether the badge is on the word's line, and not on a line of its own over it. */
    function beside() {
      const letters = document.createRange();
      letters.selectNodeContents(heading.lastChild);
      const word = letters.getClientRects()[0], b = badge.getBoundingClientRect();
      return !word || (b.top + b.bottom) / 2 > word.top && (b.top + b.bottom) / 2 < word.bottom;
    }
    let width = -1;
    function fit() {
      const now = head.clientWidth + "/" + getComputedStyle(document.documentElement).fontSize;
      if (now === width) return;   // only a new width or text size lays it out again, not its own change of height
      width = now;
      badge.hidden = false;
      head.classList.remove("look-under");
      heading.style.removeProperty("font-size");
      if (heading.scrollWidth > heading.clientWidth + 2 || lines() > 1 || !beside()) badge.hidden = true;
      if (lines() > 1) head.classList.add("look-under");
      const least = parseFloat(getComputedStyle(document.documentElement).fontSize);
      for (let px = parseFloat(getComputedStyle(heading).fontSize); lines() > 1 && px * 0.94 >= least; ) { px *= 0.94; heading.style.setProperty("font-size", px + "px"); }
    }
    let watch = null;
    // The page's font may arrive after up(): the width and text size are then the same, so fit() is told to ask again.
    const again = () => { width = -1; fit(); };
    return {
      head,
      up() {
        page.up();
        fit();
        watch = new ResizeObserver(fit);
        watch.observe(head);
        if (document.fonts) document.fonts.addEventListener("loadingdone", again);
      },
      leave() { if (document.fonts) document.fonts.removeEventListener("loadingdone", again); watch.disconnect(); page.leave(); }
    };
  }

  /**
   * The level-up card's beach, drawn deeper (the owner, 2026-12-08: its white wave on pale sand read as white words, hard
   * to make out): each part of app.js's drawing, [attribute, as drawn, here]. Only in this card; the app's other place cards
   * keep their art, and a place with no sand is left as it is.
   */
  const DEEPER_BEACH = Object.freeze([["fill", "#f1dcc0", "#e6bf8a"], ["fill", "#8fc8ee", "#5aa9e3"], ["fill", "#5fa8d8", "#2f7fc4"], ["stroke-width", "4", "5"], ["stroke", "#ffffff", "#1f4f8f"]]);

  /**
   * The level-up card on a younger end (a round's or a walk's): its pictures are not read, the card's hidden lines say the
   * same, and Shell Beach is drawn deeper there (the owner, 2026-12-08), DEEPER_BEACH's colors in place of the website's.
   */
  function youngerGrew(grew) {
    for (const n of grew.querySelectorAll(".pm-grew-change, .pm-grew-place")) n.setAttribute("aria-hidden", "true");
    const beach = grew.querySelector(".pm-grew-place svg");
    if (beach && beach.querySelector('[fill="' + DEEPER_BEACH[0][1] + '"]')) {
      const wave = beach.querySelector('[stroke="#ffffff"][stroke-width="4"]');
      for (const [attr, was, is] of DEEPER_BEACH) for (const n of attr.startsWith("stroke") ? (wave ? [wave] : []) : beach.querySelectorAll("[" + attr + '="' + was + '"]')) n.setAttribute(attr, is);
    }
  }

  /**
   * The end of a round on the Plus and Minus side (task 5.3 of plans/329-pm-look-and-games.md): after()'s page with the
   * score and the missed facts on one white card, picture keys under them with one yellow (the next level when it is
   * earned, else Play again), the round arrow in the corner, and the level-up card over it all, pictures only.
   *   heading   the h1, only heard
   *   grew      app.js's level-up card, or null. Its words are for VoiceOver, so its pictures are hidden from it
   *   card      app.js's card, with the row of ways on (.pm-ways) in it and the next level's key (.pm-up) when earned
   * app.js's nodes keep their names, drawings and listeners; the side's mark becomes the round arrow, last in the order
   * read, as on the website. The page keeps the class pm-end, which the checks know the end by.
   */
  function youngerAfter({ heading, grew, card, leo, road }) {
    const row = card.querySelector(".pm-ways"), back = row.querySelector(".pm-home-link");
    const up = card.querySelector(".pm-up"), again = row.querySelector(".pm-again");
    const today = card.cloneNode(true);   // the card as the website draws it, before anything here changes it
    if (up) row.prepend(up);
    for (const [key, name] of [[up, "pm-up"], [again, "pm-again"]]) if (key) key.className = "look-press look-key " + name + (key === (up || again) ? " look-next" : "");
    row.className = "look-pair pm-ways";
    back.className = "look-corner pm-home-link";
    back.setAttribute("aria-label", YOUNGER_BACK.round);
    back.prepend(span("look-round", ART.back, true));   // its mark and the side's name stay in it, not shown (look.css)
    if (grew) youngerGrew(grew);
    const page = after({ heading, grew, lead: null, card, more: null, house: "pm", road, leo, end: null, pictures: true });
    const node = page.nodes[0];
    node.classList.add("pm-end");
    node.insertBefore(back, node.querySelector(".look-foot"));
    /**
     * The ways on are never shorter than today's, which at a large text are taller than their 5rem: today's row is as tall
     * as the side's name wraps under its mark. Read from the copy, drawn unseen at the website's width, at each new window
     * or text size.
     */
    const watch = refitted(() => {
      today.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;box-sizing:border-box;width:" + (Math.min(window.innerWidth, 760) - 32) + "px";
      BODY.append(today);
      const tall = Math.max(...[...today.querySelectorAll(".pm-up, .pm-again")].map((n) => n.getBoundingClientRect().height));
      today.remove();
      row.style.setProperty("--look-pm-way", tall + "px");
    });
    return {
      nodes: page.nodes,
      up() { BODY.classList.add("look-younger"); page.up(); watch.start(); },
      leave() { watch.stop(); page.leave(); BODY.classList.remove("look-younger"); }
    };
  }

  /**
   * The end of a younger walk (task 9.2 of plans/329-pm-look-and-games.md, as task 9.0 drew it and the owner picked on 2026-12-09):
   * the look's page after a round, with the place's end at its foot (`end`, what walk().arrived gave with the younger option, so
   * its gate's board is plain wood with no name). On the card, the place's paw prints in one row, then the two ways on, one under
   * the other: walk again, the one yellow key (Leo and the arrow), and the map. The round arrow home stands top left, and is read
   * after the card, so walk again and the map are heard first. No stars, no count, no time; no word a child must read.
   *   heading   the h1, only heard (pmEndHeading), which takes focus on arrival
   *   grew      the level-up card's node, or null; drawn over the card, as at the end of a round
   *   card      app.js's card (pmWalkEnd): the hidden sentence, the paw row (no picture: the end is at the page's foot), and
   *             the ways on (.pm-walk-ways: walk again, the map, the side's mark)
   *   end       { picture, light, ground } from walk().arrived
   * The paw row stays hidden from a reader, as on the website: the hidden sentence before it says the same ("You walked Oak
   * Street! 3 of 6 streets walked."), so the end reads as the website's, word for word. Each way on is never shorter than
   * today's, read from a copy of the card as the website draws it.
   */
  function youngerWalkEnd({ heading, grew, card, end }) {
    const today = card.cloneNode(true);   // the card as the website draws it, before anything here changes it
    const row = card.querySelector(".pm-walk-ways"), back = row.querySelector(".pm-home-link");
    const again = row.querySelector(".pm-again-walk"), toMap = row.querySelector(".pm-map-link");
    const paws = card.querySelector(".pm-end-paws");
    if (paws) paws.style.setProperty("--look-paws", String(paws.children.length));   // look.css sizes each print to keep one row
    again.className = "look-press look-key look-next pm-again-walk";
    toMap.className = "look-press look-key pm-map-key";
    row.className = "look-pair pm-ways pm-walk-ways";
    back.className = "look-corner pm-home-link";
    back.setAttribute("aria-label", YOUNGER_BACK.round);
    back.prepend(span("look-round", ART.back, true));   // its mark and the side's name stay in it, not shown (look.css)
    back.remove();
    if (grew) youngerGrew(grew);
    const page = after({ heading, grew, lead: null, card, more: null, house: "pm", road: null, leo: null, end, pictures: true });
    const node = page.nodes[0];
    node.classList.add("pm-end", "pm-walk-end");
    node.insertBefore(back, end.picture);   // after the card in the order it is read, as at the end of a round
    // Each way on at least as tall as today's taller one, which grows with the text size (the side's name wraps under its mark).
    // The copy is measured with the look's class off the body for that moment, so only the website's rules reach it (with the
    // look's on, its keys came out 2 to 4 points short of the website's own); nothing is painted in between.
    const watch = refitted(() => {
      today.style.cssText = "position:absolute;left:0;top:0;visibility:hidden;box-sizing:border-box;width:" + (Math.min(window.innerWidth, 760) - 32) + "px";
      BODY.append(today);
      const classes = BODY.className;   // put back exactly as it was, since this class is the look's and stays while it is on
      BODY.classList.remove("app-look");
      const tall = Math.max(...[...today.querySelectorAll(".pm-walk-ways > a")].map((n) => n.getBoundingClientRect().height));
      BODY.className = classes;
      today.remove();
      row.style.setProperty("--look-pm-way", tall + "px");
    });
    return {
      nodes: page.nodes,
      up() { BODY.classList.add("look-younger"); page.up(); watch.start(); },
      leave() { watch.stop(); page.leave(); BODY.classList.remove("look-younger"); }
    };
  }

  // ---------- Pull together, on the younger side (task 10.4 of plans/329-pm-look-and-games.md) ----------

  /**
   * Where everything is in a round of Pull together, for a window W by H px (task 10.4, as round 2 of task 10.0 drew it and the
   * owner picked on 2026-12-10). One white sign holds the question and the adding line; the park's strip stands right under it,
   * with the dogs, at most three dog heights tall; the keys are raised to just under the park. There are no blankets. The Team
   * tag stands on the sign's bottom left corner, nearest the children's team. `lineEm` is how wide the widest question is in its
   * own font size (lineWidth), `count` the keys (6, 11 or 4). The strip gives way first, to the least that keeps every dog
   * as tall as the window leaves room for, and the dogs 0.54 of it so they stay whole when they lean back at the last pull; then the page is longer than the window and scrolls, with the keys whole.
   * Returns { phone, wide, left, right, round, top, sign { x, y, w, h }, question, under, tag, strip { y, h }, keys { x, y, w, h, across, rows, key, gap, font }, pageH }.
   */
  function pullSizes({ W, H, safe, text, lineEm, count }) {
    const phone = Math.min(W, H) < 600, wide = W > H, t = Math.min(text, phone ? 1.5 : 1.25);
    const round = phone ? 46 : 58, edge = phone ? 14 : 28, left = Math.max(edge, safe.l + 4), right = Math.max(edge, safe.r + 4);
    const top = safe.t + (phone ? (wide ? 10 : 4) : 12), gap = phone ? 8 : 12, lift = 5;
    const tag = phone ? 48 : 56;
    // The sign: as wide as the window less the round arrow's corner on a window that is wide, else the window's width.
    const signW = Math.min(W - left - right, phone ? 480 : 640), signX = Math.round((W - signW) / 2);
    const pad = phone ? 10 : 16, inner = signW - 2 * pad - 8;
    const question = Math.floor(Math.max(24, Math.min((phone ? (wide ? 40 : 50) : Math.min(72, H * 0.09)) * Math.min(1, 0.7 + 0.3 * t), inner / lineEm)));
    const under = Math.round(question * 0.6), signY = top + round + gap + (phone ? 0 : 4);
    const signH = Math.ceil(question * 1.15 + under + 2 * pad + tag * 0.5);
    // The strip's own room: the dogs are as tall as the width lets them be, and the strip three of them at most.
    const dogs = G.pmPullPlan(W, 9999).dogH, stripY = signY + signH + 4;
    // The keys: Play's own count and shape. 4 choices are 2 by 2; 6 or 11 number tiles are six across where each is at least 52 wide, else three.
    const areaW = Math.min(W - left - right, phone ? 460 : 560);
    const across = count === 4 ? 2 : (areaW - 5 * gap) / 6 >= 52 ? 6 : phone && count === 11 ? 4 : 3;
    const rows = Math.ceil(count / across), keyW = (areaW - gap * (across - 1)) / across;
    const key = Math.max(KEY_LEAST + 8, Math.min(phone ? 64 : 84, keyW)) * (text > 1.4 ? 1.1 : 1);
    const keysH = rows * (key + lift) + (rows - 1) * gap, foot = Math.max(safe.b, phone ? 10 : 16) + 6;
    const most = dogs / G.PM_PULL_SCENE.tallest, least = (phone ? 28 : 56) / G.PM_PULL_SCENE.tallest, room = H - stripY - gap - keysH - foot;
    const stripH = Math.round(Math.max(least, Math.min(most, room)));   // the dogs shrink with a low window, to 28 (phone) or 56 (iPad) points tall
    const keysY = stripY + stripH + gap, pageH = Math.max(H, Math.ceil(keysY + keysH + foot));
    return {
      phone, wide, left, right, round, top, question, under, tag, pageH,
      sign: { x: signX, y: signY, w: signW, h: signH }, strip: { y: stripY, h: stripH },
      keys: { x: Math.round((W - areaW) / 2), y: keysY, w: areaW, h: keysH, across, rows, key, keyW, gap, font: Math.min(phone ? 28 * Math.min(t, 1.25) : 38, key * 0.6) }
    };
  }

  /**
   * Pull together's page: the park behind the strip the dogs stand in, with no blankets, the one sign over it holding the
   * question, the Team tag on its corner, and Play's own keys under the park (youngerKeys). app.js makes every part and plays the
   * game (pmPullRound); this puts them where pullSizes says, as Play's look does for Play. The keys are never moved in the page's
   * order, so focus and the reader's order stay as app.js made them.
   *   arrange({ card, head, sign, strip, widget, facts })   once, before the first question; `sign` holds the Team tag, the
   *                question and the adding line, `strip` is the scene's place, and `facts` the most any turn can ask
   *   leave()   on the way out
   * Returns also `strip` sizes through `look-strip`'s custom properties, which tugScene redraws to.
   */
  function pull(dog) {
    let n = null, park = null, unpaint = null, drawn = "";
    let pointed = null, tapped = false;   // the key the drawn hand is on (task 10.6), and whether its one tap is done
    const watch = refitted(layOut);

    /** Draw the hand in the key it points at, or take it away where the key has no room (the device was turned, or the text grown); a shown turn's key is then lit instead. */
    function placeHand() {
      if (!pointed) return;
      const was = pointed.querySelector(".look-hand"), room = handRoom(pointed);
      if (!room) {
        if (was) was.remove();
        if (n.grid.classList.contains("showing")) pointed.classList.add("right", "lit");
        return;
      }
      const hand = drawnHand(room);
      if (was) { moveHand(was, hand); return; }
      if (tapped) hand.classList.add("look-hand-still");
      hand.addEventListener("animationend", () => { tapped = true; hand.classList.add("look-hand-still"); });
      pointed.append(hand);
    }

    function layOut() {
      const W = window.innerWidth, H = window.innerHeight, safe = watch.safe(), text = textSize();
      const fact = n.facts.reduce((a, b) => (String(b.a).length + String(b.b).length > String(a.a).length + String(a.b).length ? b : a));
      const s = pullSizes({ W, H, safe, text, lineEm: lineWidth(n.card, n.question, fact), count: n.grid.children.length });
      BODY.classList.toggle("look-phone", s.phone);
      BODY.classList.toggle("look-wide", s.wide);
      BODY.classList.toggle("look-scrolls", s.pageH > H);
      put({
        left: s.left, right: s.right, round: s.round, top: s.top, question: s.question, tag: s.tag, "page-h": s.pageH,
        "sign-x": s.sign.x, "sign-y": s.sign.y, "sign-w": s.sign.w, "sign-h": s.sign.h, "strip-y": s.strip.y, "strip-h": s.strip.h, "strip-in": 0,
        "keys-x": s.keys.x, "keys-y": s.keys.y, "keys-w": s.keys.w, "keys-h": s.keys.h, "key-font": s.keys.font
      });
      youngerKeys(n.grid, { across: s.keys.across, keyW: s.keys.keyW, keyH: s.keys.key, gap: s.keys.gap });
      const key = [W, s.strip.h, s.phone, s.wide].join();
      if (key !== drawn) { drawn = key; park.innerHTML = ART.park(W, s.strip.h, s.phone ? 0.66 : s.wide ? 1.2 : 1.15, []); }
      placeHand();   // the hand follows its key, or goes where there is no room
    }

    return {
      arrange({ card, head, sign, strip, widget, facts }) {
        const [question, grid] = widget.nodes;
        n = { card, head, sign, strip, question, grid, facts };
        unpaint = paint("look-blankets", LIGHT);
        BODY.classList.add("look-pull", "look-younger");
        const back = head.querySelector(".pm-home-link");
        back.classList.add("look-back");
        back.setAttribute("aria-label", YOUNGER_BACK.round);
        back.append(drawing("look-arrow", ART.back));
        sign.classList.add("look-sign", "look-pull-sign");
        sign.querySelector(".pm-team").classList.add("look-team");
        strip.classList.add("look-strip");
        park = drawing("look-park");
        card.prepend(park);
        for (const key of grid.querySelectorAll("button")) key.classList.add("look-press");
        watch.start();
        window.scrollTo({ top: 0, behavior: "instant" });
      },
      /** Put the drawn hand on `key`; false, and nothing drawn, where the key has no room for one (task 10.6). */
      hand(key) {
        if (!n || !handRoom(key)) return false;
        pointed = key;
        tapped = false;
        placeHand();
        return true;
      },
      noHand() {
        if (pointed) for (const x of pointed.querySelectorAll(".look-hand")) x.remove();
        pointed = null;
      },
      leave() {
        watch.stop();
        BODY.classList.remove("look-pull", "look-younger", "look-phone", "look-wide", "look-scrolls");
        for (const name of Array.from(BODY.style)) if (name.startsWith("--look-")) BODY.style.removeProperty(name);
        unpaint();
        clearHeld();
      },
      sizes: pullSizes
    };
  }

  const younger = Object.freeze({ home: youngerHome, games: youngerGames, play, after: youngerAfter, walkEnd: youngerWalkEnd });

  /** A Fractions game's sticker for its key on the house's page (Issue #358): a drawing only, hidden from readers. */
  function fracSticker(id) {
    return span("home-sticker fr-sticker", ART.fracGames[id], true);
  }

  window.TTG_LOOK = Object.freeze({ fracSticker, walk, spot, room: inside, learn, board, balloons, tags, clothesline, unbroken, home, titled, map, tables, younger, before, after, chart, wall, paper, movie, wake, dash, blankets, pull, keepsPictureRow: (pad) => (now ? now.keepsPictureRow(pad) : null) });
})();
