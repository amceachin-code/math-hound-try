/*
 * The drawings of the app's own look (Issue #284, plans/284-app-look.md, steps 1.7, 2, and 3.1): the four places behind
 * Walk with Leo, for a scene that fills the window (the neighborhood, Shell Beach, Snowy Hill, and Up and Away); the
 * neighborhood's street seen close up, for Home; the whole neighborhood from above it, for Leo's map; and the ground of
 * the five side adventures (Issue #286, plans/286-side-adventures.md). look.js hands the first to walkStage (app.js), which
 * draws its layers with them, and the last to the five screens. It builds the others itself. All use the same house, tree,
 * hills, and colors, so the houses on Home and the map are the ones Leo walks past.
 *
 * The units are the walk's own: the strip is 240 tall, the ground is at 226, and the sidewalk starts at 172. Here the
 * far layer also reaches 200 above the strip, since the hills stand against a sky several times as tall as the
 * website's. The sky itself is look.css. Shapes are flat with a dark edge on anything built, as on the app's home
 * screen. Obstacles, friends, finales, and the park's pieces are today's art (art/dog/), drawn by app.js as ever.
 */
"use strict";
(() => {
  const INK = "#17202b";
  const TREE = "#2f8a4c", TRUNK = "#8b5e3c", GRASS = "#9fd196", HEDGE = "#5fa657", WOOD = "#a9784f";
  const PLANK = "#c99a6b";   // a nameless gate's board: WOOD made lighter, as task 9.0 drew it
  /** What a sign with a place's name on it is painted. On a map yellow is the one next thing; the gate at a walk's end has it too. */
  const YELLOW = "#f5c13e";
  const GOLD = "#f5c13e";              // a prize. Nothing gold is pressed
  // Each side's roof, as look.css has it on Home; pm's is --look-pm (plans/329-pm-look-and-games.md, task 3.2).
  const SIDE = { mul: "#2c5ba6", div: "#6a4fa3", pm: "#16733d", frac: "#b4471d" };   // frac: the Fractions house (Issue #358)
  /** A seal's sixteen points, round a middle of 50, 50: the certificate's own. */
  const BURST = Array.from({ length: 32 }, (_, i) => { const a = Math.PI * i / 16 - Math.PI / 2, r = i % 2 ? 41 : 49; return (i ? "L" : "M") + (50 + r * Math.cos(a)).toFixed(1) + " " + (50 + r * Math.sin(a)).toFixed(1); }).join("") + "Z";
  /**
   * A diploma seen from across the room: its tiled edge, its ribbon with its word, the name's line, and the day it was
   * earned. 200 wide and `high` tall, 132 at least. The words are app.js's own, and go in as text (look.js).
   */
  function smallDiploma(high) {
    const tints = ["#fdf0c9", "#e1ecfb", "#e1f4e8", "#fbe3e3"], y = (high - 88) / 2;
    const spots = (long) => { const n = Math.floor((long - 8) / 16.5); return Array.from({ length: n }, (_, i) => 4 + i * (long - 22) / (n - 1)); };
    const across = spots(200), down = spots(high).slice(1, -1), at = [...across.flatMap((x) => [[x, 4], [x, high - 18]]), ...down.flatMap((d) => [[4, d], [182, d]])];
    return '<svg viewBox="0 0 200 ' + high + '" focusable="false"><rect width="200" height="' + high + '" fill="#ffffff"/>' +
      at.map(([x, t], i) => '<rect x="' + x.toFixed(1) + '" y="' + t.toFixed(1) + '" width="14" height="14" rx="3.5" fill="' + tints[i % 4] + '" stroke="#17202b" stroke-width="1.3"/>').join("") +
      '<path d="M34 ' + y + 'h132l-9 15 9 15h-132l9-15z" fill="' + GOLD + '" stroke="#17202b" stroke-width="2" stroke-linejoin="round"/><path d="M56 ' + (y + 54) + 'h88" stroke="#17202b" stroke-width="2"/>' +
      '<g fill="#17202b" text-anchor="middle"><text x="100" y="' + (y + 22) + '" font-size="20" font-weight="700"></text><text x="100" y="' + (y + 78) + '" font-size="16"></text></g></svg>';
  }
  /**
   * Leo sitting and looking up, his feet at `y`, `k` times the size he stands in a walk's strip. His shapes are dogMarkup's own
   * (app.js), with the same classes, so his coat is the child's and he wears what he has grown into (look.css shows which).
   */
  const sitting = (x, y, k) => '<g class="look-sits" transform="translate(' + x + " " + y + ") scale(" + k + ') translate(-50 -80)">' +
    '<path class="coat-s" d="M22 72Q4 74 5 57" fill="none" stroke-width="6" stroke-linecap="round"/><rect class="coat-d" x="50" y="44" width="9" height="36" rx="4"/>' +
    '<ellipse class="coat" cx="45" cy="50" rx="17" ry="27" transform="rotate(24 45 50)"/><ellipse class="coat" cx="33" cy="63" rx="18" ry="16"/><rect class="coat-d" x="28" y="72" width="25" height="8" rx="4"/>' +
    '<ellipse class="coat-l" cx="57" cy="49" rx="8" ry="15" transform="rotate(10 57 49)"/><rect class="coat" x="58" y="46" width="9" height="34" rx="4"/>' +
    '<g transform="translate(-9 -5) rotate(-9 68 40)"><rect x="60" y="33" width="16" height="6" rx="3" class="f-acc"/><circle cx="68" cy="41" r="2.6" class="f-blue"/>' +
    '<circle class="coat" cx="76" cy="25" r="15"/><ellipse class="coat-l" cx="86" cy="31" rx="9" ry="6"/><circle cx="92" cy="29" r="3" fill="#3a2718"/><circle cx="79" cy="21" r="2.6" fill="#3a2718"/><path class="coat-d" d="M68 12q-13 4-9 24q7 1 11-6z"/>' +
    '<path class="lv-bandana f-blue s-text" d="M58 35L79 35L68 53Z" stroke-width="1"/>' +
    '<path class="lv-star f-acc s-text" d="M68 37.5l1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5z" stroke-width="1" stroke-linejoin="round"/>' +
    '<path class="lv-crown f-acc s-text" d="M66 11l-1-13 6 6 5-9 5 9 6-6-1 13z" stroke-width="1.2" stroke-linejoin="round"/></g></g>';
  /** How far above the strip the far layer is drawn, and the height of a pattern that starts there. */
  const ABOVE = 200, TALL = ABOVE + 240;
  /** The two lines of hills in each light, back then front: greens by day, warmer and greyer as the day ends. */
  const HILLS = { morning: ["#b8dfae", "#9fd196"], noon: ["#b8dfae", "#9fd196"], evening: ["#dccf95", "#bdc57f"], dusk: ["#a9b6cf", "#93b09c"] };

  /** One house: its left edge `x`, the ground `g`, its width and height, its colors, whether its windows are lit, and how heavy its edges are. */
  function house(x, g, w, h, wall, roof, lit, line = 2) {
    const top = g - h, rise = w * 0.36, eave = w * 0.07, doorW = w * 0.2, doorH = doorW * 1.55, pane = w * 0.17;
    const edge = ' stroke="' + INK + '" stroke-width="' + line + '"';
    const win = (wx, wy) => '<rect x="' + wx + '" y="' + wy + '" width="' + pane + '" height="' + pane + '" rx="2" fill="' + (lit ? "#f8d36a" : "#cfe8f8") + '" stroke="' + INK + '" stroke-width="' + line * 0.75 + '"/>' +
      '<path d="M' + (wx + pane / 2) + " " + wy + "v" + pane + "M" + wx + " " + (wy + pane / 2) + "h" + pane + '" stroke="' + INK + '" stroke-width="' + line / 2 + '"/>';
    return '<g stroke-linejoin="round">' +
      '<rect x="' + (x + w * 0.72) + '" y="' + (top - rise * 0.9) + '" width="' + w * 0.1 + '" height="' + rise * 0.7 + '" fill="#b5654a"' + edge + "/>" +
      '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="' + wall + '"' + edge + "/>" +
      '<path d="M' + (x - eave) + " " + top + "L" + (x + w / 2) + " " + (top - rise) + "L" + (x + w + eave) + " " + top + 'Z" fill="' + roof + '"' + edge + "/>" +
      '<path d="M' + (x + w / 2 - doorW / 2) + " " + g + "v" + -doorH * 0.66 + "a" + doorW / 2 + " " + doorW / 2 + " 0 01" + doorW + " 0v" + doorH * 0.66 + 'z" fill="' + roof + '"' + edge + "/>" +
      win(x + w * 0.1, g - doorH * 0.92) + win(x + w * 0.73, g - doorH * 0.92) + "</g>";
  }

  /** A round tree standing at `x` on the ground `g`, `k` times 122 tall. */
  function tree(x, g, k) {
    return '<g transform="translate(' + x + " " + g + ") scale(" + k + ')"><rect x="-7" y="-50" width="14" height="50" fill="' + TRUNK + '"/>' +
      '<circle cy="-76" r="36" fill="' + TREE + '"/><circle cx="-12" cy="-86" r="14" fill="#fff" opacity=".13"/></g>';
  }

  /** A white picket fence of `n` boards from `x`, standing on `g`. */
  function fence(x, g, n, k) {
    let boards = "";
    for (let i = 0; i < n; i++) boards += '<path d="M' + i * 18 + ' 0v-32l6-7 6 7v32z" fill="#fff" stroke="#8f98a5" stroke-width="1.5"/>';
    return '<g transform="translate(' + x + " " + g + ") scale(" + k + ')"><rect x="-4" y="-26" width="' + (n * 18 + 4) + '" height="6" fill="#fff" stroke="#8f98a5"/>' + boards + "</g>";
  }

  /**
   * The gate a walk ends under, with the place's name on a board `w` wide, as big as `size`, and `up` higher than the park's. Leo stops between its posts.
   * With no name (`name` empty: a younger walk's end, task 9.2 of plans/329-pm-look-and-games.md) the board is plain wood, the posts' own
   * color made lighter, and holds no text: with its name gone a yellow board would read as the one yellow key, standing in the scene.
   */
  function gate(name, w, size = 25, up = 0) {
    const edge = ' stroke="' + INK + '" stroke-width="2"', post = (x) => '<rect x="' + x + '" y="' + (72 - up) + '" width="12" height="' + (154 + up) + '" fill="' + WOOD + '"' + edge + "/>";
    return post(84) + post(48 + w) + '<rect x="72" y="' + (44 - up) + '" width="' + w + '" height="40" rx="8" fill="' + (name ? YELLOW : PLANK) + '"' + edge + "/>" +
      (name ? '<text x="' + (72 + w / 2) + '" y="' + (72 - up) + '" fill="' + INK + '" font-size="' + size + '" font-weight="700" text-anchor="middle">' + name + "</text>" : "");
  }

  /**
   * The park at the street's end, 1200 wide, under the pieces and the dogs app.js stands on it: a hedge along the back,
   * a lawn with a sand path at the ground line, and a gate with its name that Leo stops under. The website's drawing
   * (dg-park-base) keeps a pale strip where the sidewalk was, which a street this tall shows up.
   */
  function park(plain = false) {
    let hedge = "M0 178V156";
    for (let x = 0; x < 1200; x += 40) hedge += "a20 18 0 0 1 40 0";
    const edge = ' stroke="' + INK + '" stroke-width="2"';
    const flowers = [[420, 196], [448, 190], [716, 194], [742, 200], [988, 192], [1014, 198]].map(([x, y], i) =>
      '<path d="M' + x + " " + y + 'v9" stroke="' + TREE + '" stroke-width="2"/><circle cx="' + x + '" cy="' + y + '" r="4" fill="' + ["#f5c13e", "#ffffff", "#f29ab5"][i % 3] + '" stroke="' + INK + '" stroke-width="1"/>').join("");
    return '<symbol id="look-park" viewBox="0 0 1200 240" overflow="visible">' +
      '<path d="' + hedge + 'V178Z" fill="' + HEDGE + '"' + edge + "/>" +
      '<rect y="174" width="1200" height="66" fill="' + GRASS + '"/><rect y="173" width="1200" height="2" fill="' + INK + '"/>' +
      '<rect y="212" width="1200" height="16" fill="#f3e3b8"/><path d="M0 212H1200M0 228H1200" stroke="#cdb57c" stroke-width="1.5"/>' +
      flowers + tree(268, 208, 1) + tree(1154, 208, 1.05) +
      gate(plain ? "" : "Park", 166, 26) + "</symbol>";
  }

  /**
   * The neighborhood's patterns and its park, for the street's light. Two patterns, each one tile: the hills, which
   * reach 200 above the strip, and the yards (three kinds of house, a tree, a fence, a bush). Their ids are this look's
   * own, so they can never be taken for the website's.
   */
  // `pm` is true only from yards("pm"); a scene's own call passes its street here, which is never true. `plain`: the gate
  // has no name (a younger walk's end, ART.arrived).
  function defs(light, pm, plain = false) {
    const lit = light === "evening" || light === "dusk";   // the windows glow once the day is ending, as on the website
    const [back, front] = HILLS[light] || HILLS.morning;
    const g = ABOVE + 174, box = (id, w) => '<pattern id="' + id + '" x="0" y="' + -ABOVE + '" width="' + w + '" height="' + TALL + '" patternUnits="userSpaceOnUse">';
    // One tile of yards, with `first` as its first house: the blue one, or for Plus and Minus the green one.
    const yards = (id, first) => box(id, 540) +
      first + fence(130, g + 6, 3, 0.8) + house(196, g, 104, 64, "#fdf1c7", "#c8483c", lit) +
      tree(336, g + 4, 0.8) + house(384, g, 104, 64, "#fff", "#6a4fa3", lit) +
      '<path d="M496 ' + (g + 6) + 'a9 9 0 014-18 13 13 0 0122-4 11 11 0 0110 22z" fill="' + TREE + '"/>' +
      '<rect y="' + (g - 1) + '" width="540" height="' + (TALL - g + 1) + '" fill="' + front + '"/></pattern>';
    return "<defs>" +
      box("look-hills", 640) + '<path d="M0 350Q80 270 160 330T320 320T480 330T640 350V440H0Z" fill="' + back + '"/><path d="M0 366Q110 318 220 360T430 356T640 366V440H0Z" fill="' + front + '"/></pattern>' +
      yards("look-yards", house(14, g, 104, 64, "#fff", "#2c5ba6", lit)) +
      // Plus and Minus's own yards are a second pattern, so the older sides' yards stay as they are (task 3.2): the green
      // house where the blue one stands, with the side's badge on its gable, as round 1 and 2 drew it. Its wall is
      // --look-pm-wall; tests/look-home.test.js holds the two together.
      (pm === true ? yards("look-yards-pm", house(14, g, 104, 64, "#eaf6ee", SIDE.pm, lit) + badgeOnGable(14, g, 104, 64)) : "") +
      // The Fractions house's pages (Issue #358): its own orange-brown house where the blue one stands.
      (pm === "frac" ? yards("look-yards-frac", house(14, g, 104, 64, "#fdf1ea", SIDE.frac, lit)) : "") +
      park(plain) + "</defs>";
  }

  /** The Plus and Minus badge, 64 by 34: a white pill with an ink edge, and a green + and − in it. Never a button. */
  const PM_BADGE = '<rect x="1.5" y="1.5" width="61" height="31" rx="15.5" fill="#fff" stroke="' + INK + '" stroke-width="3"/><path d="M18 9v16M10 17h16M38 17h16" stroke="' + SIDE.pm + '" stroke-width="6" stroke-linecap="round"/>';

  /** The badge on the gable of a house at `x` on the ground `g`, `w` by `h`, so it says its side without a word. */
  function badgeOnGable(x, g, w, h) {
    return '<g transform="translate(' + (x + w / 2 - 13) + " " + (g - h - w * 0.36 * 0.62) + ') scale(0.42)">' + PM_BADGE + "</g>";
  }

  /**
   * The parts of a house on Home, each its own small svg, since a house there is a link as tall as its words need. The
   * shapes are house()'s: the same roof, chimney, window, and door. A part is stretched to its box with its line kept
   * at one width (vector-effect), so every edge on the street is as heavy as the next.
   */
  const part = (box, inner) => '<svg viewBox="' + box + '" preserveAspectRatio="none" focusable="false"><g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round">' + inner.replace(/\/>/g, ' vector-effect="non-scaling-stroke"/>') + "</g></svg>";
  const HOME_PARTS = Object.freeze({
    roof: part("0 0 100 32", '<rect x="69" y="3" width="9" height="20" fill="#b5654a"/><path class="look-roof-fill" d="M1 31L50 1 99 31Z"/>'),
    window: part("0 0 17 17", '<rect x="1" y="1" width="15" height="15" rx="1.6" fill="#cfe8f8"/><path d="M8.5 1v15M1 8.5h15" fill="none" stroke-width="2"/>'),
    door: part("0 0 20 31", '<path class="look-roof-fill" d="M1 30V10.5a9 9 0 0118 0V30Z"/><circle cx="15" cy="19" r="1.2" fill="#f5c13e" stroke="none"/>')
  });

  // ---------- Leo's map (Issue #286, plans/286-leos-map.md) ----------
  // The same houses, seen from further off, with what is earned and what is still closed. Each piece is a small svg of
  // its own in a box look.css sizes. The spots, the friends, and the ribbon are the website's drawings (art/dog/), used by
  // their ids; nothing here has an id of its own, so a piece can be on the page as often as it is needed.

  const use = (id, x, y, w, h) => '<use href="#' + id + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>';
  const svg = (box, inner) => '<svg viewBox="' + box + '" focusable="false">' + inner + "</svg>";
  /** Roof and wall of each house on the road, in order: no two that stand side by side share a roof. A longer road starts again. */
  const ROOFS = ["#2c5ba6", "#c8483c", "#6a4fa3", "#16733d", "#c8483c", "#2c5ba6"], WALLS = ["#ffffff", "#fdf1c7"];
  /** Where in each spot's wide picture (its symbol's width, then the left of a square of it) the thing it is known by is. */
  const SPOTS = { meadow: [400, 140], pond: [240, 112], doghouse: [224, 52], picnic: [276, 78], hill: [284, 150] };
  /** The places over the hills, each 120 by 70, its foot behind its name: a beach with a sail, a mountain, a balloon. */
  const FAR = Object.freeze({
    beach: svg("0 0 120 70", '<path d="M0 70Q2 37 26 37H96Q118 37 120 70Z" fill="#5fa8d9"/><path d="M1 64Q2 50 8 50H112Q119 50 120 70H0Z" fill="#8fc8ee"/><path d="M0 70Q22 50 52 58T120 62V70Z" fill="#f1dcb3"/>' +
      '<g stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"><path d="M84 41V20l17 21z" fill="#ffffff"/><path d="M81 41V25L70 41z" fill="#e8743b"/><path d="M66 44h40l-6 8H72z" fill="#a9784f"/><path d="M32 60V34" stroke-width="2.4"/><path d="M12 38a20 17 0 0140 0z" fill="#e8483c"/><path d="M25 38a7.5 17 0 0114 0z" fill="#ffffff"/></g>'),
    snow: svg("0 0 120 70", '<path d="M0 70Q18 40 38 34T66 8Q84 18 92 42T120 70Z" fill="#ffffff" stroke="#8fa3b8" stroke-width="2.4"/><path d="M66 9Q74 34 60 46T66 70" fill="none" stroke="#c5d4e3" stroke-width="5" stroke-linecap="round"/>' + use("dg-place-pines", 14, 34, 28, 36) + use("dg-place-pines", 86, 40, 24, 31)),
    sky: svg("0 0 120 70", '<g transform="translate(60 1) scale(.62)"><g stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"><path d="M-13 66L-9 84M13 66L9 84"/><path d="M0 0C38 0 42 44 14 68H-14C-42 44 -38 0 0 0Z" fill="#e8743b"/><path d="M0 0C14 2 16 44 6 68H-6C-16 44 -14 2 0 0Z" fill="#f8d36a"/><rect x="-12" y="84" width="24" height="17" rx="3" fill="#a9784f"/></g></g>' +
      '<g fill="#ffffff"><path d="M2 40a8 8 0 018-9 11 11 0 0120 2 7 7 0 012 14H8a7 7 0 01-6-7z"/><path d="M90 24a7 7 0 017-7 9 9 0 0116 2 6 6 0 011 12H94a6 6 0 01-4-7z"/></g>')
  });
  /**
   * A road, for look.js's plan of it (roadPlan): an ink line, a kerb, and a broken line down its middle, in these three
   * colors, with `beside` drawn here and there on wide land. One that stops on the land has round ends.
   */
  const roadOf = ([kerbed, paved, dash], beside, ends = ' stroke-linecap="round"') => ({ d, thick, trees }, kerb) => {
    const line = (w, color, more = "") => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '"' + ends + more + "/>";
    return trees.map(beside).join("") + line(thick + 2 * kerb, INK) + line(thick + 2 * kerb - 5, kerbed) + line(thick, paved) + line(3, dash, ' stroke-dasharray="16 14"');
  };
  const MAP = Object.freeze({
    /** House number `i` on the road, counted from 0. */
    house: (i) => svg("-10 -108 124 110", house(0, 0, 104, 66, WALLS[i % WALLS.length], ROOFS[i % ROOFS.length], false, 2.6)),
    /** A star won, or one still to win: the second is told apart by being empty, not by its color alone. */
    star: (won) => svg("0 0 24 24", '<path d="M12 1.8l3.1 6.6 7.1.9-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-.9z" fill="' + (won ? "#f5c13e" : "#ffffff") + '" stroke="' + (won ? INK : "#6d7886") + '" stroke-width="2" stroke-linejoin="round"/>'),
    /** A padlock for what is still closed. It is pale: yellow on this map means one thing, the street that is next. */
    lock: svg("0 0 40 50", '<g stroke="' + INK + '" stroke-linejoin="round"><path d="M11 24V15a9 9 0 0118 0v9" fill="none" stroke-width="9"/><path d="M11 24V15a9 9 0 0118 0v9" fill="none" stroke="#dfe5ec" stroke-width="4"/><rect x="4" y="22" width="32" height="25" rx="5" fill="#c9d2dd" stroke-width="3"/><path d="M20 31v7" stroke-width="5" stroke-linecap="round"/></g>'),
    /** Goes with the yellow of the one next thing, so that is never told by its color alone. */
    arrow: svg("0 0 24 24", '<path d="M3 12h16M13 5l7 7-7 7" fill="none" stroke="' + INK + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>'),
    ribbon: svg("0 0 24 36", use("dg-paw-ribbon", 0, 0, 24, 36)),
    /** A square of the website's picture `pic` of a spot, for its round button. */
    spot: (id, pic) => svg(SPOTS[id][1] + " 0 120 120", use("dg-paw-" + pic, 0, 0, SPOTS[id][0], 120)),
    far: FAR,
    /**
     * The neighborhood's small picture for the younger side's level row (task 8.1 of plans/329-pm-look-and-games.md), in place of
     * the website's flat blue house (app.js PM_HOOD_PICTURE, which stays for the website): the look's sky, its two hills, the green
     * house with the side's badge (a plus and a minus) on its gable, a red-roofed house, a tree, and the look's road with its ink
     * kerb and white dashes. 380 by 120, as the website's, so the row keeps its shape. It draws no word, and its gradient has an id
     * of its own, since the page holds this picture once.
     */
    hood: '<svg viewBox="0 0 380 120" aria-hidden="true" focusable="false"><defs><linearGradient id="look-hood-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcf7"/><stop offset="1" stop-color="#e9f6fd"/></linearGradient></defs>' +
      '<rect width="380" height="120" fill="url(#look-hood-sky)"/><path d="M0 70Q60 40 130 62T260 58T380 66V120H0Z" fill="#b8dfae"/><path d="M0 80Q80 60 170 78T380 76V120H0Z" fill="#9fd196"/>' +
      house(52, 84, 92, 52, "#eaf6ee", "#16733d") +
      '<g transform="translate(86 38) scale(0.38)"><rect x="1.5" y="1.5" width="61" height="31" rx="15.5" fill="#fff" stroke="' + INK + '" stroke-width="3"/><path d="M18 9v16M10 17h16M38 17h16" stroke="#16733d" stroke-width="6" stroke-linecap="round"/></g>' +
      '<g transform="translate(196 84) scale(0.62)"><rect x="-7" y="-50" width="14" height="50" fill="#8b5e3c"/><circle cy="-76" r="36" fill="#2f8a4c"/></g>' +
      house(238, 84, 86, 48, "#fdf1c7", "#c8483c") +
      '<rect y="86" width="380" height="34" fill="#8f98a5"/><path d="M0 86H380M0 119H380" stroke="' + INK + '" stroke-width="2.5"/><path d="M6 103H380" stroke="#fff" stroke-width="3.5" stroke-dasharray="22 16"/></svg>',
    /** The park at the top of the road, with everyone who waits there: `dogs` are art ids, up to eight, four to a row. */
    park(dogs) {
      const two = dogs.length > 4;
      let hedge = "M0 74V62a12 12 0 0120-9";
      for (let i = 0; i < 6; i++) hedge += "a13 13 0 0122 0";
      return svg("0 0 170 104", '<path d="' + hedge + 'a12 12 0 0118 9V74Z" fill="' + HEDGE + '"/>' + tree(24, 78, 0.62) + '<rect y="72" width="170" height="32" rx="10" fill="#7dbd72"/>' +
        dogs.slice(0, 8).map((id, i) => use(id, 6 + (i % 4) * 41 + (i > 3 ? 8 : 0), two ? (i > 3 ? 70 : 44) : 62, 38, 34)).join(""));
    },
    road: roadOf(["#f7f8fb", "#8f98a5", "#ffffff"], ({ x, y, k }) => tree(x, y, k), "")
  });

  // ---------- The three later places (step 2 of plans/284-app-look.md; the drawings the owner picked are in plans/284-later-places/) ----------
  // Each is drawn as the neighborhood is. What is built has an ink edge, what grows or lies there has none, and every piece
  // is drawn once and made bigger or smaller evenly. The layer behind the path (a `tile` named as `mid`) is only drawn from
  // the top of the strip down, so whatever is higher than that goes in the far one.

  const PAPER = "#ffffff", RED = "#c8483c", BLUE = "#2c5ba6", GREEN = "#16733d", PURPLE = "#6a4fa3", ORANGE = "#e8743b";   // the houses' roofs, and Leo's balloon
  const LIT = "#f8d36a", GLASS = "#cfe8f8";   // a window with its lamp on, and off
  const EDGE = ' stroke="' + INK + '" stroke-width="2"', JOINED = EDGE + ' stroke-linejoin="round"';
  const isLit = (light) => light === "evening" || light === "dusk";
  const ell = (cx, cy, rx, ry, fill) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"/>';
  /** A piece drawn round 0, 0, put at `x`, `y` and made `k` times as big. */
  const at = (x, y, k, inner) => '<g transform="translate(' + x + " " + y + ") scale(" + k + ')">' + inner + "</g>";
  /** A layer's pattern, `w` wide, drawn in the walk's own units. It reaches as far above the strip as the far layer does. */
  const tile = (id, w, inner) => '<pattern id="' + id + '" x="0" y="' + -ABOVE + '" width="' + w + '" height="' + TALL + '" patternUnits="userSpaceOnUse"><g transform="translate(0 ' + ABOVE + ')">' + inner + "</g></pattern>";
  /** The far layer of `w` units of street: its pattern from 2 units down, for the hair of color the neighborhood's hills explain (scenes, below). */
  const farOf = (id) => (w) => '<rect y="' + (2 - ABOVE) + '" width="' + w + '" height="' + (TALL - 2) + '" fill="url(#' + id + ')"/>';
  /** What a walk ends at, under the friends app.js stands there: 1200 units from where Leo's path meets it. */
  const end = (id, ground, inner) => '<symbol id="' + id + '" viewBox="0 0 1200 240" overflow="visible"><path d="M-60 240Q-20 236 0 206T56 173H1200V240Z" fill="' + ground + '"/>' + inner + "</symbol>";

  /** A cloud 100 wide standing on `y`, in one tone, or in two: the second is its shaded foot. */
  const cloud = (x, y, k, top = PAPER, foot = "") => at(x, y, k, '<path d="M10 0a14 14 0 01-2 -27a20 20 0 0130 -15a25 25 0 0143 9a17 17 0 017 33z" fill="' + top + '"/>' +
    (foot ? '<path d="M10 0a14 14 0 01-9 -10q20 6 42 3t55 -3a17 17 0 01-10 10z" fill="' + foot + '"/>' : ""));

  // ----- Shell Beach: the sea behind, huts on the sand, and a path of packed sand -----

  /** A beach hut on its short legs, half as wide as a house, with a striped wall and one door. */
  function hut(x, g, stripe, roof, lit, k = 1) {
    const w = 62, h = 52, top = -h - 8;
    const stripes = [0, 1, 2, 3].map((i) => '<rect x="' + i * 17.2 + '" y="' + top + '" width="10.4" height="' + h + '" fill="' + stripe + '" stroke="none"/>').join("");
    return '<g transform="translate(' + x + " " + g + ") scale(" + k + ')" stroke="' + INK + '" stroke-width="' + 2 / k + '" stroke-linejoin="round">' +
      '<path d="M6 0v-10M' + (w - 6) + ' 0v-10" stroke-width="5"/><rect y="' + top + '" width="' + w + '" height="' + h + '" fill="' + PAPER + '" stroke="none"/>' + stripes +
      '<rect y="' + top + '" width="' + w + '" height="' + h + '" fill="none"/><path d="M-6 ' + top + "L" + w / 2 + " " + (top - 25) + "L" + (w + 6) + " " + top + 'Z" fill="' + roof + '"/>' +
      '<path d="M19 -8v-26a12 12 0 0124 0v26z" fill="' + (lit ? LIT : roof) + '"/><path d="M-5 -8h' + (w + 10) + '" stroke-width="4"/></g>';
  }
  const umbrella = (x, g, k, color) => at(x, g, k, "<g" + JOINED + '><path d="M0 0V-66" stroke-width="4"/><path d="M-40 -50Q0 -98 40 -50Z" fill="' + color + '"/><path d="M-14 -50Q0 -98 14 -50Z" fill="' + PAPER + '"/></g>');
  const boat = (x, y, k, sail) => at(x, y, k, "<g" + JOINED + '><path d="M0 0V-38L28 -4z" fill="' + PAPER + '"/><path d="M-4 0V-30L-22 -4z" fill="' + sail + '"/><path d="M-27 0H33L24 12H-18Z" fill="' + WOOD + '"/></g>');
  const lighthouse = (x, g, k, lit) => at(x, g, k, "<g" + JOINED + '><path d="M-12 0L-8 -56H8L12 0Z" fill="' + PAPER + '"/><path d="M-11 -14L-10 -30H10L11 -14Z" fill="' + RED + '"/><rect x="-11" y="-60" width="22" height="5" fill="' + INK + '"/><rect x="-6" y="-72" width="12" height="12" fill="' + (lit ? LIT : GLASS) + '"/><path d="M-9 -72L0 -82L9 -72Z" fill="' + RED + '"/></g>');
  /** The pier on Pier Walk, `w` long: a deck on posts that runs out over the sea, with lamps on it and a hall at its end. */
  function pier(w, lit) {
    let posts = "", lamps = "";
    for (let x = 12; x < w; x += 42) posts += "M" + x + " 0v42";
    for (let x = 54; x < w - 120; x += 126) lamps += '<path d="M' + x + ' -8v-30" stroke-width="3"/><circle cx="' + x + '" cy="-42" r="5.5" fill="' + (lit ? LIT : PAPER) + '"/>';
    return "<g" + JOINED + '><path d="' + posts + '" stroke="' + TRUNK + '" stroke-width="6"/>' + lamps + '<rect y="-8" width="' + w + '" height="9" fill="' + WOOD + '"/>' +
      '<rect x="' + (w - 104) + '" y="-42" width="86" height="34" fill="#fdf1c7"/><path d="M' + (w - 112) + " -42L" + (w - 61) + " -70L" + (w - 10) + ' -42Z" fill="' + RED + '"/>' +
      [0, 1, 2].map((i) => '<path d="M' + (w - 94 + i * 26) + ' -10v-14a8 8 0 0116 0v14z" fill="' + (lit ? LIT : GLASS) + '"/>').join("") + "</g>";
  }
  const rocks = (x, g, k) => at(x, g, k, '<path d="M0 0q-2 -22 14 -30q8 -30 34 -28q22 2 26 22q22 2 24 36z" fill="#9aa5b1"/><path d="M20 -30q6 -18 24 -18M78 -26q10 2 13 14" stroke="#c9d2dd" stroke-width="4" fill="none" stroke-linecap="round"/>');
  const tidePool = (x, y, rx) => ell(x, y, rx, rx * 0.2, "#5fa8d8") + ell(x, y + 1, rx - 4, rx * 0.15, "#a9daf0") + '<path d="M' + (x - rx * 0.4) + " " + y + "h" + rx * 0.4 + '" stroke="' + PAPER + '" stroke-width="2" stroke-linecap="round"/>';
  const reeds = (x, g, k) => at(x, g, k, '<path d="M0 0q-4 -20 -14 -26M3 0q-2 -24 -4 -34M6 0q2 -22 10 -30M9 0q6 -14 16 -18" stroke="#7f9a5a" stroke-width="3.4" fill="none" stroke-linecap="round"/>');

  /** In each light: the horizon's band, the sea, the shallows, the land across the water, and the dry sand. */
  const SEA = {
    morning: ["#4f9fd3", "#74bce4", "#a6dcf1", "#a9cfa6", "#f3dfb6"], noon: ["#3f94cd", "#62b3e0", "#9bd8f0", "#97c795", "#f3dfb6"],
    evening: ["#5f93ba", "#86b3cb", "#bcd9de", "#b9b47c", "#f1d6a6"], dusk: ["#6f7fbd", "#8f9fd0", "#bcc5e2", "#8f9bb0", "#e3cdb4"]
  };
  /** What each street of the beach is known by: what is across the water, the boats, and what stands on the sand (`g`, the ground it stands on). */
  const SHORES = {
    "sandy-cove": {
      across: (land) => '<path d="M0 92Q10 52 92 50Q170 50 214 92ZM700 92Q740 40 822 36Q910 40 952 92Z" fill="' + land + '"/>',
      boats: boat(560, 106, 0.62, RED) + boat(640, 100, 0.42, BLUE),
      beside: (g, lit) => hut(20, g, RED, BLUE, lit) + hut(104, g, BLUE, RED, lit) + reeds(206, g, 1) + umbrella(290, g, 0.9, RED) + hut(388, g, GREEN, PURPLE, lit) + hut(472, g, PURPLE, GREEN, lit) + reeds(566, g, 1.1) + umbrella(646, g, 0.9, BLUE)
    },
    "crab-rocks": {
      across: () => '<path d="M96 92q6 -22 26 -24q10 -16 26 -6q20 2 22 30zM190 92q4 -16 18 -16q14 2 16 16zM700 92q4 -26 24 -28q18 -14 34 4q22 4 22 24z" fill="#8796a6"/>',
      boats: boat(330, 100, 0.44, GREEN) + boat(860, 108, 0.6, BLUE),
      beside: (g, lit) => rocks(16, g + 2, 1.15) + reeds(150, g, 1) + hut(214, g, BLUE, RED, lit) + rocks(350, g + 2, 0.85) + rocks(430, g + 2, 1.3) + umbrella(628, g, 0.9, GREEN)
    },
    "pier-walk": {
      across: (land) => '<path d="M0 92Q70 66 180 92Z" fill="' + land + '"/>',
      boats: boat(830, 104, 0.5, PURPLE),
      behind: (lit) => at(40, 118, 1, pier(440, lit)),
      beside: (g, lit) => hut(596, g, RED, BLUE, lit) + reeds(554, g, 0.9) + reeds(700, g, 0.8)
    },
    "tide-pool-path": {
      across: (land, lit) => '<path d="M560 92Q600 58 680 56Q760 58 800 92Z" fill="' + land + '"/>' + lighthouse(684, 58, 0.72, lit),
      boats: boat(330, 102, 0.46, RED),
      beside: (g, lit) => hut(30, g, PURPLE, BLUE, lit) + tidePool(176, g - 6, 44) + rocks(236, g + 1, 0.7) + tidePool(364, g - 4, 56) + reeds(440, g, 1.1) + hut(486, g, RED, GREEN, lit) + rocks(588, g + 1, 0.9)
    }
  };
  function beachDefs(light, street, plain = false) {
    const [deep, sea, low, land, sand] = SEA[light], lit = isLit(light), shore = SHORES[street.id], W = 960, g = 174;
    const wave = (x, y) => '<path d="M' + x + " " + y + 'q9 -7 18 0q9 7 18 0q9 -7 18 0" fill="none" stroke="' + PAPER + '" stroke-width="2.4" stroke-linecap="round" opacity=".75"/>';
    const foam = (y, n, fill) => '<path d="M0 ' + y + ("q" + W / n / 2 + " -9 " + W / n + " 0").repeat(n) + "V" + (y + 120) + 'H0Z" fill="' + fill + '"/>';
    return "<defs>" +
      tile("look-sea", W, shore.across(land, lit) + '<rect y="90" width="' + W + '" height="150" fill="' + deep + '"/><rect y="101" width="' + W + '" height="140" fill="' + sea + '"/>' + foam(128, 16, low) +
        wave(60, 116) + wave(300, 124) + wave(520, 114) + wave(770, 122) + shore.boats + foam(146, 12, PAPER) + foam(151, 12, sand)) +
      tile("look-shore", 720, (shore.behind ? shore.behind(lit) : "") + '<rect y="' + (g - 14) + '" width="720" height="90" fill="' + sand + '"/>' + shore.beside(g, lit)) + beachEnd(plain) + "</defs>";
  }
  /** Packed sand, darker than the beach on both sides of it, and no darker than that: the beach chair and the lifeguard's tower are brown. Not boards: the Big Rocks and the Tide Pool are drawn with water and sand of their own. */
  const beachPath = (w) => '<rect y="172" width="' + w + '" height="68" fill="#e3c48e"/><rect y="172" width="' + w + '" height="10" fill="#f9edcf"/><rect y="181" width="' + w + '" height="2.5" fill="#8f6b3a"/>' +
    '<path d="M0 212h' + w + '" stroke="#fff4d8" stroke-width="4" stroke-dasharray="26 22" stroke-linecap="round" opacity=".95"/>';
  function beachEnd(plain = false) {
    const stripe = (a, b) => "M" + (322 + a * 250) + " 192H" + (322 + b * 250) + "L" + (300 + b * 294) + " 232H" + (300 + a * 294) + "Z";
    return end("look-blanket", "#f3dfb6", gate(plain ? "" : "Beach Blanket", 216) +
      "<g" + JOINED + '><path d="' + stripe(0, 1) + '" fill="' + PAPER + '"/><path d="' + stripe(0, 0.2) + stripe(0.4, 0.6) + stripe(0.8, 1) + '" fill="' + BLUE + '"/></g>' +
      umbrella(366, 200, 1.5, RED) + umbrella(690, 214, 1.5, GREEN) + use("dg-sandcastle", 770, 162, 78, 62) + use("dg-bucket", 860, 186, 36, 40) + reeds(980, 210, 1.3));
  }

  // ---------- The website's obstacles, seen on these paths ----------

  /**
   * An obstacle that is nearly the color of what it stands on gets a darker edge in the app, and the same shape (the owner,
   * 2026-12-03). By its id in dog-art.js: its edges' colors there, each with the one here. tools/look-clear-check.js measures them all.
   */
  const SNOWY = { "#9fb0c2": "#4f6b8a" }, ICY = { "#5fa8d8": "#2f6f9f" }, BANKS = { "#c9d2dd": "#4f6b8a" }, CLOUDY = { "#9fb4c8": "#4f6b8a" };
  const CLEARER = Object.freeze({
    "dg-sandcastle": { "#a37b3c": "#6e4a2a" }, "dg-lifeguard-tower": { "#b98552": "#8b5e3c" },
    "dg-snowbank": SNOWY, "dg-snow-fort": { ...SNOWY, ...ICY }, "dg-big-sled-run": SNOWY, "dg-ice": ICY, "dg-ice-pond": { ...ICY, ...BANKS }, "dg-log-bridge": { ...ICY, ...BANKS },
    "dg-puff": CLOUDY, "dg-big-cloud": CLOUDY, "dg-tall-cloud": CLOUDY, "dg-cloud-steps": CLOUDY, "dg-rooftops": CLOUDY, "dg-rainbow": CLOUDY, "dg-rain-cloud": { "#8f98a5": "#4f6b8a", ...ICY }, "dg-gust": ICY
  });
  /**
   * dog-art.js's drawings with those edges. look.js swaps them in before any is on the page: a rule in look.css would reach
   * the drawing and not its copies on the street, since a browser matches a copy's rules inside the copy alone.
   */
  const clearer = (symbols) => Object.entries(CLEARER).reduce((all, [id, edges]) => {
    const from = all.indexOf('<symbol id="' + id + '"'), to = all.indexOf("</symbol>", from);
    return from < 0 ? all : all.slice(0, from) + Object.entries(edges).reduce((one, [was, now]) => one.split('stroke="' + was + '"').join('stroke="' + now + '"'), all.slice(from, to)) + all.slice(to);
  }, symbols);

  // ----- Snowy Hill: mountains behind, cabins and pines in the snow, and a path of pressed snow -----

  /** A cabin: the neighborhood's house in logs, with snow on its roof and its window sills. `line` is how heavy its edges are. */
  function cabin(x, g, roof, lit, w = 104, h = 60, line = 2) {
    const top = g - h, rise = w * 0.36, eave = w * 0.08, doorW = w * 0.2, doorH = doorW * 1.55, pane = w * 0.17, mid = x + w / 2;
    const edge = ' stroke="' + INK + '" stroke-width="' + line + '"';
    let logs = "";
    for (let y = top + 12; y < g - 4; y += 12) logs += "M" + x + " " + y + "h" + w;
    const win = (wx, wy) => '<rect x="' + wx + '" y="' + wy + '" width="' + pane + '" height="' + pane + '" rx="2" fill="' + (lit ? LIT : GLASS) + '" stroke="' + INK + '" stroke-width="' + line * 0.75 + '"/>' +
      '<path d="M' + (wx + pane / 2) + " " + wy + "v" + pane + "M" + wx + " " + (wy + pane / 2) + "h" + pane + '" stroke="' + INK + '" stroke-width="' + line / 2 + '"/><path d="M' + (wx - 2) + " " + (wy - 1) + "h" + (pane + 4) + '" stroke="' + PAPER + '" stroke-width="4" stroke-linecap="round"/>';
    // The snow lies thick along the ridge, and its lower edge comes down in four soft steps on each side.
    const snow = "M" + (x - eave) + " " + (top + 3) + "L" + mid + " " + (top - rise - 3) + "L" + (mid + eave + w / 2) + " " + (top + 3) + "q-7 5 -12 -4q-8 2 -11 -7q-8 2 -11 -7q-8 1 -11 -7L" + mid + " " + (top - rise + 11) +
      "L" + (mid - 11) + " " + (top - rise + 19) + "q-3 8 -11 7q-3 9 -11 7q-3 9 -11 7q-5 9 -12 4Z";
    return '<g stroke-linejoin="round"><rect x="' + (x + w * 0.7) + '" y="' + (top - rise) + '" width="' + w * 0.12 + '" height="' + rise * 0.8 + '" fill="#8a939d"' + edge + '/><path d="M' + (x + w * 0.69) + " " + (top - rise) + "h" + w * 0.14 + '" stroke="' + PAPER + '" stroke-width="6" stroke-linecap="round"/>' +
      '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="#b98a5c"' + edge + '/><path d="' + logs + '" stroke="' + TRUNK + '" stroke-width="1.5"/>' +
      '<path d="M' + (x - eave) + " " + top + "L" + mid + " " + (top - rise) + "L" + (x + w + eave) + " " + top + 'Z" fill="' + roof + '"' + edge + '/><path d="' + snow + '" fill="' + PAPER + '" stroke="' + INK + '" stroke-width="' + line * 0.8 + '"/>' +
      '<path d="M' + (mid - doorW / 2) + " " + g + "v" + -doorH * 0.66 + "a" + doorW / 2 + " " + doorW / 2 + " 0 01" + doorW + " 0v" + doorH * 0.66 + 'z" fill="' + roof + '"' + edge + "/>" +
      win(x + w * 0.1, g - doorH * 0.92) + win(x + w * 0.73, g - doorH * 0.92) + "</g>";
  }
  const PINE = "#2f7a52";
  function pine(x, g, k, needles = PINE) {
    const cap = "M0 -120l13 14.95q-4.68 -2.6 -8.58 0q-4.42 4.42 -8.84 0q-3.9 -2.6 -8.58 0z";
    return at(x, g, k, '<rect x="-6" y="-18" width="12" height="18" fill="' + TRUNK + '"/><path d="M0 -84L34 -14H-34ZM0 -104L27 -48H-27ZM0 -120L20 -80H-20Z" fill="' + needles + '"/><path d="' + cap + '" fill="' + PAPER + '"/>' +
      '<path d="M-22 -52q8 5 14 0M10 -52q6 5 12 0M-28 -18q9 6 16 0M6 -18q8 6 18 0" fill="none" stroke="' + PAPER + '" stroke-width="5" stroke-linecap="round"/>');
  }
  /** A snowman in somebody's yard, always behind a fence or far from the path: the one Leo climbs is the website's drawing. */
  const snowman = (x, g, k, scarf = RED) => at(x, g, k, "<g" + EDGE + '><circle cy="-16" r="18" fill="' + PAPER + '"/><circle cy="-44" r="13" fill="' + PAPER + '"/><path d="M-12 -35q12 7 24 0" stroke="' + scarf + '" stroke-width="5" fill="none"/><circle cx="-4" cy="-47" r="1.4" fill="' + INK + '"/><circle cx="5" cy="-47" r="1.4" fill="' + INK + '"/><path d="M1 -43l11 2-11 2z" fill="' + ORANGE + '" stroke-width="1"/><path d="M-12 -55h24M-8 -56v-12h16v12z" fill="' + INK + '"/></g>');
  const flag = (x, g, color) => '<path d="M' + x + " " + g + 'v-46" stroke="' + INK + '" stroke-width="3"/><path d="M' + x + " " + (g - 46) + 'l22 8-22 8z" fill="' + color + '"' + JOINED + "/>";
  const lantern = (x, g, lit) => '<path d="M' + x + " " + g + 'v-52h16v8" fill="none" stroke="' + INK + '" stroke-width="3"/><rect x="' + (x + 10) + '" y="' + (g - 44) + '" width="12" height="15" rx="2" fill="' + (lit ? LIT : GLASS) + '"' + EDGE + "/>";
  /** `n` boards of the neighborhood's fence with snow along the top. */
  const snowyFence = (x, g, n) => fence(x, g + 4, n, 0.8) + '<path d="M' + x + " " + (g - 24) + "h" + n * 14.4 + '" stroke="' + PAPER + '" stroke-width="5" stroke-linecap="round"/>';
  /** A mountain with its top at `x`, `y`: half as wide as `w`, its right side in shade, and snow on it. */
  const mountain = (x, y, w, h, [face, shade]) => '<path d="M' + (x - w) + " " + (y + h) + "L" + x + " " + y + "L" + (x + w) + " " + (y + h) + 'Z" fill="' + face + '"/><path d="M' + x + " " + y + "L" + (x + w) + " " + (y + h) + "H" + (x + w * 0.2) + "L" + (x + w * 0.12) + " " + (y + h * 0.5) + 'Z" fill="' + shade + '"/>' +
    '<path d="M' + x + " " + y + "l" + w * 0.3 + " " + h * 0.3 + "l" + -w * 0.12 + " " + -h * 0.02 + "l" + -w * 0.13 + " " + h * 0.1 + "l" + -w * 0.12 + " " + -h * 0.1 + "l" + -w * 0.23 + " " + h * 0.02 + 'z" fill="' + PAPER + '"/>';

  /** In each light: the mountains, their shaded side, the far hill, and the near one, which the yards stand on. */
  const SNOW = {
    morning: ["#c3d8ec", "#a9c5df", "#dbe8f5", "#f4f9fd"], noon: ["#b7d0e8", "#9bbcdb", "#d5e5f4", "#f6fafe"],
    evening: ["#c7b1c8", "#a893b4", "#e3cdd6", "#fbeeea"], dusk: ["#9ba4cd", "#8089b8", "#bfc5e2", "#e1e4f3"]
  };
  /** The far side's pines, greyer as the day ends. */
  const farPine = (lit) => (lit ? "#45677a" : "#5f9b85");
  /** The mountain of Big Hill with its lift, from a post at its foot to a small station on its very top, and the sled run down its side. */
  function bigHill(colors) {
    const cable = (x) => 122 - (x - 60) * 0.25;
    const lift = "<g" + JOINED + '><path d="M60 122L508 10" fill="none" stroke-width="1.6"/>' + [[150, 146], [290, 150], [410, 74]].map(([x, foot]) => '<path d="M' + x + " " + (cable(x) - 3) + "V" + foot + "M" + (x - 7) + " " + cable(x) + 'h14" stroke-width="3.2"/>').join("") +
      [196, 244, 340, 372, 456].map((x) => '<path d="M' + x + " " + cable(x) + 'v11h-8v9h16v-9h-8" fill="' + RED + '"/>').join("") + '<rect x="508" y="-5" width="22" height="13" fill="' + WOOD + '"/><path d="M503 -5L519 -16L535 -5Z" fill="' + RED + '"/><path d="M503 -6L519 -17L535 -6" fill="none" stroke="' + PAPER + '" stroke-width="3"/></g>';
    // A trough in the snow with flags down its side: a broken line down its middle made it a road.
    const way = "M540 18Q512 58 566 92T560 170", line = (color, w) => '<path d="' + way + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round"/>';
    return mountain(520, 4, 300, 190, colors) + line(colors[1], 17) + line("#e9eefa", 12) + [[553, 26], [522, 70], [596, 96], [558, 132]].map(([x, y]) => '<path d="M' + x + " " + y + 'v-15l11 4-11 4" fill="' + RED + '" stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"/>').join("") + lift;
  }
  /** What each street of the hill is known by: its yards, on the ground `g`. Pine Run has a wood behind it too, and Big Hill the mountain. */
  const YARDS = {
    "bunny-hill": (g, lit) => cabin(16, g, RED, lit) + snowyFence(140, g, 3) + pine(226, g + 2, 0.8) + flag(276, g, BLUE) + flag(322, g, RED) + cabin(374, g, BLUE, lit) + pine(520, g + 2, 0.95) + flag(576, g, GREEN) + cabin(606, g, GREEN, lit),
    "pine-run": (g, lit) => pine(40, g + 3, 1.15) + pine(100, g + 3, 0.85) + pine(158, g + 3, 1.05) + cabin(214, g, GREEN, lit) + pine(366, g + 3, 1.2) + pine(426, g + 3, 0.8) + pine(482, g + 3, 1) + pine(546, g + 3, 1.15) + pine(612, g + 3, 0.85) + pine(670, g + 3, 1.05),
    "snowman-hill": (g, lit) => cabin(16, g, BLUE, lit) + snowman(164, g - 8, 0.8, BLUE) + snowman(194, g - 6, 0.56, GREEN) + snowman(226, g - 8, 0.84, PURPLE) + fence(140, g + 4, 8, 0.55) + pine(282, g + 2, 1) + cabin(316, g, RED, lit) + lantern(448, g, lit) +
      snowman(514, g - 8, 0.82, GREEN) + snowman(544, g - 6, 0.58) + fence(490, g + 4, 6, 0.55) + pine(594, g + 2, 0.9) + lantern(638, g, lit) + pine(690, g + 2, 1.05),
    "big-hill": (g, lit) => cabin(16, g, PURPLE, lit) + lantern(146, g, lit) + pine(214, g + 2, 1.05) + pine(268, g + 2, 0.8) + lantern(326, g, lit) + cabin(378, g, RED, lit) + pine(528, g + 2, 1.1) + lantern(590, g, lit) + pine(660, g + 2, 0.9)
  };
  function snowDefs(light, street, plain = false) {
    const colors = SNOW[light], [, , hill, near] = colors, lit = isLit(light), W = 960, g = 174;
    const peaks = street.id === "big-hill" ? bigHill(colors) : mountain(170, 62, 130, 120, colors) + mountain(300, 84, 110, 100, colors) + mountain(720, 48, 160, 130, colors) + mountain(880, 92, 90, 90, colors);
    const wood = street.id === "pine-run" ? [30, 74, 110, 204, 250, 290, 420, 466, 520, 610, 660, 700, 810, 860, 910] : [60, 96, 330, 620, 660, 850];
    return "<defs>" +
      tile("look-mountains", W, peaks + '<path d="M0 140Q120 92 240 126T480 122T720 130T960 140V240H0Z" fill="' + hill + '"/>' + wood.map((x, i) => pine(x, 142 - (i % 3) * 5, 0.3 + (i % 2) * 0.08, farPine(lit))).join("") +
        '<path d="M0 160Q160 122 330 152T660 150T960 160V240H0Z" fill="' + near + '"/>') +
      tile("look-cabins", 720, '<path d="M0 ' + g + "Q60 158 130 170T300 168T470 170T620 166T720 " + g + 'Z" fill="' + near + '"/>' + YARDS[street.id](g, lit) + '<rect y="' + (g - 1) + '" width="720" height="67" fill="' + near + '"/>') + snowEnd(plain) + "</defs>";
  }
  /** Snow pressed flat, with a sled's two tracks: bluer than the snow beside it, so that white things on it (a snowball, a snowman) are seen. */
  const snowPath = (w) => '<rect y="172" width="' + w + '" height="68" fill="#b4cae1"/><rect y="172" width="' + w + '" height="11" fill="' + PAPER + '"/><rect y="182" width="' + w + '" height="2" fill="#6d88a6"/>' +
    '<path d="M0 206h' + w + "M0 220h" + w + '" stroke="#8eabc9" stroke-width="3"/><path d="M0 208.5h' + w + "M0 222.5h" + w + '" stroke="#dbe8f5" stroke-width="2"/>';
  function snowEnd(plain = false) {
    const smoke = [[436, 36, 8], [450, 18, 11], [470, -4, 15]].map(([x, y, r]) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#eef3f8"/>').join("");
    return end("look-cabin", "#f4f9fd", gate(plain ? "" : "Warm Cabin", 190) + '<path d="M78 42h178" stroke="' + PAPER + '" stroke-width="7" stroke-linecap="round"/>' + smoke +
      cabin(304, 212, RED, true, 180, 100) + pine(560, 206, 1.25) + pine(630, 212, 0.95) + snowman(700, 222, 1.1) + pine(780, 206, 1.2));
  }

  // ----- Up and Away: clouds, and a long way down the place the ride flies over -----

  /** In each light: the air over the far land, a cloud, and its shaded foot. */
  const AIR = { morning: ["#cfe6f5", "#ffffff", "#dcebf7"], noon: ["#c3e0f4", "#ffffff", "#d6e8f6"], evening: ["#f6dcc0", "#fffaf3", "#efc3ab"], dusk: ["#d3bfe0", "#fdf6fb", "#e4cfe4"] };
  const LAND = 480;   // how wide a place is, seen from a balloon
  /** A place from above, LAND wide, with its horizon near 92: the same houses, huts, and cabins, small. */
  const BELOW = {
    neighborhood(light, lit) {
      const [back, front] = HILLS[light], far = (x, y, roof) => at(x, y, 0.24, house(0, 0, 104, 64, PAPER, roof, lit, 4)), bush = (x, y, r) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + TREE + '"/>';
      const road = (color, w) => '<path d="M-60 152Q0 168 60 152T180 152T300 152T420 152T540 152" fill="none" stroke="' + color + '" stroke-width="' + w + '"/>';
      return '<path d="M0 108Q60 84 130 102T270 98T400 100T480 108V240H0Z" fill="' + back + '"/><path d="M0 120Q100 102 200 116T360 112T480 120V240H0Z" fill="' + front + '"/><path d="M60 128L130 122L180 140L80 146ZM270 122L360 120L400 138L290 144Z" fill="' + back + '"/>' +
        road(PAPER, 11) + road("#8f98a5", 7) + far(34, 134, BLUE) + far(84, 128, RED) + far(150, 136, PURPLE) + far(214, 142, GREEN) + far(262, 133, RED) + far(330, 124, BLUE) + far(400, 132, PURPLE) +
        bush(70, 131, 5) + bush(128, 136, 6) + bush(196, 140, 5) + bush(306, 128, 6) + bush(378, 128, 5) + bush(440, 138, 7);
    },
    "shell-beach"(light, lit) {
      const [deep, sea, low, land, sand] = SEA[light], shore = (a, b, c, d, e, fill) => '<path d="M0 ' + a + "Q80 " + b + " 170 " + c + "T340 " + d + "T480 " + e + 'V240H0Z" fill="' + fill + '"/>';
      return '<path d="M40 98Q90 76 150 98Z" fill="' + land + '"/><rect y="96" width="480" height="140" fill="' + deep + '"/><rect y="103" width="480" height="140" fill="' + sea + '"/>' +
        shore(130, 112, 134, 140, 130, low) + shore(138, 120, 142, 148, 138, PAPER) + shore(142, 124, 146, 152, 142, sand) + boat(250, 112, 0.42, RED) + boat(360, 120, 0.5, BLUE) + boat(430, 108, 0.32, GREEN) + lighthouse(98, 84, 0.36, lit) +
        hut(40, 146, RED, BLUE, lit, 0.32) + hut(66, 147, BLUE, RED, lit, 0.32) + umbrella(120, 152, 0.28, RED) + umbrella(390, 158, 0.28, BLUE) + hut(420, 158, GREEN, PURPLE, lit, 0.32);
    },
    "snowy-hill"(light, lit) {
      const colors = SNOW[light], far = (x, y, roof) => at(x, y, 0.25, cabin(0, 0, roof, lit, 104, 60, 3));
      return mountain(90, 62, 80, 70, colors) + mountain(170, 80, 70, 54, colors) + mountain(330, 54, 96, 78, colors) + mountain(430, 84, 50, 46, colors) +
        '<path d="M0 122Q100 102 200 118T360 114T480 122V240H0Z" fill="' + colors[2] + '"/><path d="M0 142Q120 120 240 138T480 142V240H0Z" fill="' + colors[3] + '"/>' +
        [20, 44, 130, 210, 236, 300, 390, 452].map((x, i) => pine(x, 134 + (i % 3) * 5, 0.2, farPine(lit))).join("") + far(70, 144, RED) + far(266, 142, BLUE) + far(344, 138, GREEN);
    }
  };
  /** What the far land's own color is below its drawing, where the clouds in front leave a gap. */
  const FLOOR = { neighborhood: (light) => HILLS[light][1], "shell-beach": (light) => SEA[light][1], "snowy-hill": (light) => SNOW[light][2] };
  const gulls = (x, y) => '<path d="M' + x + " " + y + 'q6-6 12 0q6-6 12 0" fill="none" stroke="#586473" stroke-width="2.4" stroke-linecap="round"/>';
  function skyDefs(light, street, plain = false) {
    const [haze, top, foot] = AIR[light], lit = isLit(light), [back, front] = HILLS[light], all = street.below === "all";
    // One place is drawn twice across its tile, so that what is in the sky over it comes round half as often.
    const lands = all ? Object.keys(BELOW) : [street.below, street.below], W = LAND * lands.length;
    // Long Ride flies over all three: hills and clouds stand where one land ends and the next begins.
    const join = (x) => '<path d="M' + (x - 120) + " 150Q" + (x - 70) + " 84 " + x + " 82Q" + (x + 70) + " 84 " + (x + 120) + " 150V240H" + (x - 120) + 'Z" fill="' + back + '"/>' +
      '<path d="M' + (x - 150) + " 170Q" + (x - 60) + " 112 " + x + " 112Q" + (x + 60) + " 112 " + (x + 150) + " 170V240H" + (x - 150) + 'Z" fill="' + front + '"/>' + cloud(x - 96, 172, 1.15, top, foot) + cloud(x - 10, 170, 1, top, foot);
    const land = lands.map((id, i) => '<svg x="' + i * LAND + '" y="-100" width="' + LAND + '" height="340" viewBox="0 -100 ' + LAND + ' 340">' + BELOW[id](light, lit) + "</svg>").join("") + (all ? [...lands, ""].map((id, i) => join(i * LAND)).join("") : "");
    // High clouds go with the far land: the layer in front of it stops at the top of the strip and would cut them flat.
    const high = cloud(60, 14, 0.8, top, foot) + cloud(330, 22, 0.7, top, foot) + gulls(214, 8) + gulls(246, -4) + cloud(560, 20, 0.7, top, foot) + gulls(730, -30) + cloud(800, 12, 1, top, foot) + (all ? cloud(1120, 16, 0.8, top, foot) + gulls(1290, 6) : "");
    const bank = (y, r, fill) => '<path d="M0 ' + y + ("a" + r + " " + r * 0.8 + " 0 01" + 2 * r + " 0").repeat(360 / r) + 'V240H0Z" fill="' + fill + '"/>';
    return "<defs>" + tile("look-below", W, '<rect y="106" width="' + W + '" height="134" fill="' + (all ? haze : FLOOR[street.below](light)) + '"/>' + land + high) +
      tile("look-clouds", 720, cloud(96, 112, 0.62, top, foot) + cloud(470, 128, 0.8, top, foot) + bank(172, 36, foot) + bank(180, 24, top)) + skyEnd(plain) + "</defs>";
  }
  /** The bank of cloud Leo floats along: bluer than a cloud, so that the clouds he hops are seen on it, with a line of wind down its middle. */
  const skyPath = (w) => [[184, PAPER], [190, "#b5d2ec"]].map(([y, fill]) => '<path d="M0 ' + y + "a20 13 0 0140 0".repeat(Math.ceil(w / 40)) + 'V240H0Z" fill="' + fill + '"/>').join("") +
    '<path d="M0 214h' + w + '" stroke="' + PAPER + '" stroke-width="4" stroke-dasharray="3 16" stroke-linecap="round"/>';
  function skyEnd(plain = false) {
    // The gate is a little higher than the others', so that Leo lands with his whole balloon under it. The wind sock is the field's.
    return end("look-field", GRASS, '<path d="M-40 228H1200V214H0Q-20 226 -40 228Z" fill="#f3e3b8"/><path d="M-70 240a22 20 0 0116-34a24 22 0 0142 4a18 18 0 0122 30z" fill="' + PAPER + '"/>' + gate(plain ? "" : "Landing Field", 212, 25, 13) +
      "<g" + JOINED + '><path d="M352 206V96" stroke-width="4.5"/><path d="M354 98L414 105L411 121L354 119Z" fill="' + ORANGE + '"/><path d="M370 100.4v18.4M390 102.8v17" stroke="' + PAPER + '" stroke-width="6"/></g>' + tree(470, 196, 0.8) + fence(520, 188, 6, 0.9) + tree(680, 200, 0.95));
  }

  // ---------- The results: where the walk ended, under the card ----------

  /**
   * In the walk's units: where the place's end starts, how much of it is left out before the gate (the road runs out there),
   * where Leo stands, under the gate, and the box: as wide as the rest of the end, and as tall as fills the sky over it.
   */
  const ARRIVED = Object.freeze({ x: 300, cut: 30, leo: 408, w: 1170, h: 300 });
  /**
   * A place's art for a younger walk (task 9.2 of plans/329-pm-look-and-games.md: no words a child must read): `scene` with
   * its drawings' gate left plain wood. The street a walk scrolls along asks its art only for a light and a street, so the
   * choice has to be made here; asked for by the arrival picture alone, the gate still showed its name as Leo walked up.
   */
  const plainScene = (scene) => Object.assign({}, scene, { defs: (light, street) => scene.defs(light, street, true) });

  /**
   * The end of a walk on a page: the layers walkStage draws, held still, with what `end` draws there. It fills its box from
   * the ground up and from the left, so a low box loses sky, and a narrow one the dogs who are furthest from Leo. look.css
   * keeps it tall enough for the sign on the gate. `plain`: the gate's board holds no name (a younger walk's end, task 9.2 of
   * plans/329-pm-look-and-games.md), for every place, as each scene's defs draws it.
   */
  const arrived = (scene, street, end, plain = false) => {
    const w = ARRIVED.x + 1200;
    return '<svg viewBox="' + (ARRIVED.x + ARRIVED.cut) + " " + (240 - ARRIVED.h) + " " + ARRIVED.w + " " + ARRIVED.h + '" preserveAspectRatio="xMinYMax slice" focusable="false">' + scene.defs(street.light, street, plain) + scene.far(w) +
      '<rect y="1" width="' + w + '" height="239" fill="url(#' + scene.mid + ')"/>' + scene.path(ARRIVED.x) + end(ARRIVED.x) + "</svg>";
  };

  // ---------- What is under the keys, and beside them ----------
  // Each place's own: the neighborhood has grass. `color` is also in look.css, by the place's name, for the ground itself.

  /** The ground's top edge, over the foot of the path: one `bump` of it, `w` wide and `h` tall, again and again in a strip that can be any width. */
  const edge = (id, color, bump, w, h) => '<svg preserveAspectRatio="none"><defs><pattern id="' + id + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse"><path d="' + bump + '" fill="' + color + '"/></pattern></defs><rect width="100%" height="' + h + '" fill="url(#' + id + ')"/></svg>';
  const GRASS_GROUND = Object.freeze({
    color: "#7dbd72",
    /** Scallops. */
    edge: edge("look-scallop", "#7dbd72", "M0 12q14-18 28 0z", 28, 12),
    /** A tuft of flowers and a bush for beside the keys, where a tablet held upright has room. */
    tuft: '<svg viewBox="0 0 98 34"><g stroke="' + INK + '" stroke-width="1.6">' + [[8, 16, YELLOW], [34, 10, "#fff"], [60, 20, "#f29ab5"], [86, 12, YELLOW]].map(([x, y, c]) => '<path d="M' + x + " " + y + 'v14" stroke="' + TREE + '" stroke-width="3"/><circle cx="' + x + '" cy="' + y + '" r="7" fill="' + c + '"/>').join("") + "</g></svg>",
    bush: '<svg viewBox="0 0 128 64"><path d="M14 64a18 18 0 01-2-30 30 30 0 0146-22 26 26 0 0144 12 20 20 0 0110 40z" fill="' + HEDGE + '"/></svg>',
    /** What stands at the end of the progress bar, where the walk is going: a tree, for the park. */
    goal: '<svg viewBox="0 0 34 50"><rect x="14" y="24" width="6" height="26" fill="' + TRUNK + '"/><circle cx="17" cy="15" r="14" fill="' + TREE + '"/></svg>',
    /** The hedge behind the keys, for a window wider than tall: darker than the grass, as the bushes are. */
    hedge: HEDGE
  });
  const small = (inner) => '<svg viewBox="0 0 98 34">' + inner + "</svg>", low = (inner) => '<svg viewBox="0 0 128 64">' + inner + "</svg>", goalOf = (inner) => '<svg viewBox="0 0 34 50">' + inner + "</svg>";
  /** Sand: two shells, some beach grass, and an umbrella where the Beach Blanket is. */
  const SAND_GROUND = Object.freeze({
    color: "#f0d7a2", hedge: "#f0d7a2",
    edge: edge("look-edge-sand", "#f0d7a2", "M0 12q14-13 28 0z", 28, 12),
    tuft: small('<g stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round">' + [[4, 26, "#f4c6cf", 0.9], [42, 18, PAPER, 1.1], [78, 28, "#f4c6cf", 0.8]].map(([x, y, c, k]) => at(x, y, k, '<path d="M0 0a10 11 0 0120 0q-5 4-10 4t-10-4z" fill="' + c + '"/><path d="M10 3V-10M10 3L4 -7M10 3L16 -7" fill="none" stroke-width="1.2"/>')).join("") + "</g>"),
    bush: low(reeds(22, 62, 1.5) + reeds(72, 64, 1.1)),
    goal: goalOf(umbrella(17, 50, 0.6, RED))
  });
  /** Snow: a dog's paw prints, two small pines, and the Warm Cabin. */
  const SNOW_GROUND = Object.freeze({
    color: "#cfe0f1", hedge: "#cfe0f1",
    edge: edge("look-edge-snow", "#cfe0f1", "M0 12Q18 -8 56 12z", 56, 12),
    tuft: small([[8, 20], [34, 12], [58, 22], [84, 14]].map(([x, y]) => ell(x, y, 5, 4, "#8fa9c4") + [[-5, -6], [0, -8], [5, -6]].map(([dx, dy]) => ell(x + dx, y + dy, 1.9, 1.9, "#8fa9c4")).join("")).join("")),
    bush: low(pine(26, 64, 0.5) + pine(64, 64, 0.36)),
    goal: goalOf(at(-1, 50, 0.34, cabin(0, 0, RED, true, 104, 60, 5)))
  });
  /** Cloud, with no grass anywhere: gulls, a small cloud, and the Landing Field's wind sock. Its edge is twice as tall as the others'. */
  const CLOUD_GROUND = Object.freeze({
    color: "#dcebf8", hedge: "#dcebf8",
    edge: edge("look-edge-cloud", "#dcebf8", "M0 20a20 18 0 0140 0z", 40, 20),
    tuft: small('<path d="M6 16q8-9 16 0q8-9 16 0M56 26q7-7 14 0q7-7 14 0" fill="none" stroke="#586473" stroke-width="3" stroke-linecap="round"/>'),
    bush: low(cloud(8, 62, 1.15)),
    goal: goalOf('<g stroke="' + INK + '" stroke-width="2.4" stroke-linejoin="round"><path d="M10 50V6" stroke-width="3.4"/><path d="M11 6L32 10L31 19L11 18Z" fill="' + ORANGE + '"/></g>')
  });

  // ---------- The later places' own maps (Issue #286; part B of step 2 of plans/284-app-look.md) ----------
  // One road with four stops and an end, for ios/look/look.js's map. They are the walks' own pieces in the middle of the day, in
  // the box a house on the neighborhood's map has. A stop, an end, and what is beside the road have no id, so each can be
  // on the page as often as it is needed. The horizon and the land below a ride are there once, and have a pattern.

  const STOP = "-10 -108 124 110", FOUR = [RED, BLUE, GREEN, PURPLE], PAIRED = [BLUE, RED, PURPLE, GREEN];
  /** Up to four friends in front of an end, as small as they are in the neighborhood's park. */
  const waiting = (friends) => friends.slice(0, 4).map((id, i) => use(id, -8 + i * 31, -46, 38, 34)).join("");
  /** A horizon, or what is under the sky: `w` of it again and again in a strip that can be any width. It starts 1 unit down, for the hair of color the hills explain (scenes, below). */
  const strip = (id, w, box, how, inner) => '<svg viewBox="' + box + '" preserveAspectRatio="' + how + ' slice" focusable="false"><defs><pattern id="' + id + '" width="' + w + '" height="240" patternUnits="userSpaceOnUse">' + inner + '</pattern></defs><rect y="1" width="2560" height="239" fill="url(#' + id + ')"/></svg>';
  const horizon = (id, inner) => strip(id, 640, "0 0 2560 180", "xMidYMax", inner);
  /** Each ride's balloon is in two colors of its own, and tied to a small cloud. The orange one is Leo's, with Leo in it. */
  const SAILS = [[BLUE, "#a9d4f5"], [RED, "#fdf1c7"], [PURPLE, "#e4d9f5"], [GREEN, "#cfe8b8"]];
  const moored = ([sail, stripe]) => cloud(2, 0, 1, PAPER, "#cfe0f0") + '<g class="look-moored"' + JOINED + ' transform="translate(52 -106)"><path d="M-11 60L-8 72M11 60L8 72" fill="none"/><path d="M0 0C34 0 38 40 13 62H-13C-38 40 -34 0 0 0Z" fill="' + sail + '"/>' +
    '<path d="M0 0C13 2 15 40 6 62H-6C-15 40 -13 2 0 0Z" fill="' + stripe + '"/><rect x="-11" y="72" width="22" height="15" rx="3" fill="' + WOOD + '"/><path d="M11 84L30 98"/></g>';
  /** Cloud has no kerb: the way through the sky is puffs, as a ride's is, and its edge is darker than the sky it crosses. */
  const puffs = (d, w, color, gap) => '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="0.1 ' + gap + '"/>';
  const [, SEA_NOW, SHALLOWS, ACROSS, DRY] = SEA.noon, PACKED = "#eaf2fa";   // the land of Snowy Hill: the cabins' and the road's own snow shows on it
  const LANDS = Object.freeze({
    beach: Object.freeze({
      stop: (i) => svg(STOP, hut(13, 0, FOUR[i % 4], PAIRED[i % 4], false, 1.24)),
      /** The blanket with its umbrella, and whoever was met there. With nobody yet, there is a sand castle. */
      end: (friends) => svg(STOP, umbrella(82, -18, 0.98, RED) + "<g" + JOINED + '><path d="M-2 -24H106L114 0H-10Z" fill="' + PAPER + '"/><path d="M19 -24H41L38 0H14ZM62 -24H84L87 0H63Z" fill="' + BLUE + '"/></g>' + (friends.length ? waiting(friends) : use("dg-sandcastle", 6, -58, 46, 36))),
      far: () => horizon("look-far-beach", '<path d="M40 70Q90 34 170 42T268 70ZM430 70Q476 48 520 50T590 70Z" fill="' + ACROSS + '"/><rect y="69" width="640" height="112" fill="' + SEA.noon[0] + '"/><rect y="80" width="640" height="100" fill="' + SEA_NOW + '"/>' +
        '<path d="M0 122' + "q20 -8 40 0".repeat(16) + 'V181H0Z" fill="' + SHALLOWS + '"/><path d="M0 144' + "q26.67 -9 53.33 0".repeat(12) + 'V181H0Z" fill="' + PAPER + '"/><path d="M0 150' + "q26.67 -9 53.33 0".repeat(12) + 'V181H0Z" fill="' + DRY + '"/>' +
        boat(330, 92, 0.8, RED) + boat(110, 100, 0.56, BLUE) + boat(560, 104, 0.7, GREEN)),
      road: roadOf(["#f9edcf", "#d9b67c", "#fff4d8"], ({ x, y }, i) => (i % 2 ? reeds(x - 8, y, 1.2) : umbrella(x, y, 0.8, [BLUE, GREEN][(i >> 1) % 2])))
    }),
    snow: Object.freeze({
      stop: (i) => svg(STOP, cabin(0, 0, FOUR[i % 4], false)),
      /** The one cabin with its lamps on and smoke from its chimney: it is the warm one. Its box is taller, for the smoke. */
      end: (friends) => svg("-10 -130 124 132", '<circle cx="80" cy="-122" r="5" fill="' + PAPER + '"/><circle cx="89" cy="-133" r="7" fill="' + PAPER + '"/><path d="M-12 2Q-14 -26 20 -28H84Q118 -26 116 2Z" fill="' + PAPER + '"/>' + cabin(2, -24, RED, true, 100, 60) + waiting(friends)),
      far: () => horizon("look-far-snow", [[90, 62, 100], [230, 24, 150], [390, 70, 90], [540, 40, 130]].map(([x, y, w]) => mountain(x, y, w, 150 - y, SNOW.noon)).join("") +
        '<path d="M0 138Q80 112 170 130T340 128T500 130T640 138V181H0Z" fill="' + SNOW.noon[2] + '"/><path d="M0 154Q160 132 320 150T640 154V181H0Z" fill="' + PACKED + '"/>' + [40, 70, 190, 300, 330, 452, 590].map((x, i) => pine(x, 150 - (i % 3) * 5, 0.36, farPine(false))).join("")),
      road: roadOf([PAPER, "#b4cae1", PAPER], ({ x, y }) => pine(x, y, 0.86))
    }),
    sky: Object.freeze({
      stop: (i) => svg(STOP, moored(SAILS[i % 4])),
      end: (friends) => svg(STOP, "<g" + JOINED + '><path d="M-10 -4Q-8 -30 24 -32H84Q112 -30 114 -4Q110 2 100 2H2Q-8 2 -10 -4Z" fill="' + GRASS + '"/><path d="M34 -24V-98" stroke-width="4"/><path d="M36 -97L92 -90L89 -75L36 -77Z" fill="' + ORANGE + '"/><path d="M52 -93v16M70 -91v15" stroke="' + PAPER + '" stroke-width="6"/></g>' + waiting(friends)),
      far: () => horizon("look-far-sky", [[30, 150, 1.1], [250, 118, 0.8], [420, 160, 1.3]].map(([x, y, k]) => cloud(x, y, k, PAPER, "#dcebf7")).join("") + gulls(196, 70) + gulls(226, 58)),
      /** Home, a long way down: that is where every ride sets off from. */
      below: () => strip("look-home-below", LAND, "0 84 1920 116", "xMidYMin", BELOW.neighborhood("noon", false)),
      road: ({ d, thick, trees }, kerb) => trees.map(({ x, y }) => cloud(x - 44, y, 0.88, PAPER, "#dcebf7")).join("") + puffs(d, thick + 2 * kerb + 10, "#8fb2d3", 24) + puffs(d, thick + 2 * kerb + 5, PAPER, 24) +
        '<path d="' + d + '" fill="none" stroke="#b5d2ec" stroke-width="' + (thick - 4) + '" stroke-linecap="round"/>' + puffs(d, 5, PAPER, 18)
    })
  });

  // ---------- The five side adventures (Issue #286, plans/286-side-adventures.md) ----------
  // What is behind and under each game, which app.js still draws itself: every dog, bone, treat, rock, and piece of the
  // house. The units are the walk's, with 0 in the middle of the strip. A place is drawn far past the strip on each side and
  // under it, since it fills a window of any shape, and the pond also slides along as the dogs swim.

  const LEFT = -1600, RIGHT = 2880, DOWN = 1800;
  const PETALS = ["#f5c13e", "#ffffff", "#f29ab5", "#e8743b"];

  /** A flower on its stem, its middle at `y`. Number `i` is its color, in turn. */
  const flower = (x, y, i) => '<path d="M' + x + " " + y + 'v9" stroke="' + TREE + '" stroke-width="2"/><circle cx="' + x + '" cy="' + y + '" r="4" fill="' + PETALS[i % PETALS.length] + '" stroke="' + INK + '" stroke-width="1"/>';
  /** Flowers at these [x, y] points, their colors in turn. */
  const flowers = (points) => points.map(([x, y], i) => flower(x, y, i)).join("");
  /** Three blades of grass growing from each [x, y]. */
  const tufts = (points, color) => '<path d="' + points.map(([x, y]) => "M" + x + " " + y + "q-1-7-5-10M" + x + " " + y + "v-12M" + x + " " + y + "q1-7 5-10").join("") + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round"/>';
  /** A round bush standing at `x` on `y`. */
  const roundBush = (x, y, k) => '<path transform="translate(' + x + " " + y + ") scale(" + k + ')" d="M-32 0a13 13 0 01-1-22 21 21 0 0132-15 18 18 0 0131 8 14 14 0 018 29z" fill="' + HEDGE + '"/>';
  /** A run of the same few units, drawn from `x` = LEFT to past RIGHT. `tile(x)` is the path of one, `w` wide. */
  const run = (w, tile) => { let d = ""; for (let x = LEFT; x < RIGHT; x += w) d += tile(x); return d; };
  /** Flat ground from `y` down to the window's foot, with an ink line along its top. */
  const ground = (y, color) => '<rect x="' + LEFT + '" y="' + y + '" width="' + (RIGHT - LEFT) + '" height="' + (DOWN - y) + '" fill="' + color + '"/><rect x="' + LEFT + '" y="' + (y - 1) + '" width="' + (RIGHT - LEFT) + '" height="2" fill="' + INK + '"/>';
  /** Ground whose top is the wavy line `top`, which is drawn from x = -1600 on and ends at 1600. It runs on level from there. */
  const field = (y, top, color, edge = "") => '<path d="M' + LEFT + " " + y + top + "H" + RIGHT + "V" + DOWN + "H" + LEFT + 'Z" fill="' + color + '"' + edge + "/>";
  /** The street's two lines of hills (defs, above) at noon, `up` higher than on a street, for a place whose ground is. */
  function hillsBehind(up) {
    const [back, front] = HILLS.noon, foot = 400;
    const far = "M" + LEFT + " " + foot + "V150" + run(640, (x) => "Q" + (x + 80) + " 70 " + (x + 160) + " 130T" + (x + 320) + " 120T" + (x + 480) + " 130T" + (x + 640) + " 150");
    const near = "M" + LEFT + " " + foot + "V166" + run(640, (x) => "Q" + (x + 110) + " 118 " + (x + 220) + " 160T" + (x + 430) + " 156T" + (x + 640) + " 166");
    return '<g transform="translate(0 ' + -up + ')"><path d="' + far + "V" + foot + 'Z" fill="' + back + '"/><path d="' + near + "V" + foot + 'Z" fill="' + front + '"/></g>';
  }
  /** A white picket fence along the whole place, standing on `y`. */
  const longFence = (y) => '<rect x="' + LEFT + '" y="' + (y - 26) + '" width="' + (RIGHT - LEFT) + '" height="6" fill="#fff" stroke="#8f98a5"/>' +
    '<path d="' + run(22, (x) => "M" + x + " " + y + "v-32l6-7 6 7v32z") + '" fill="#fff" stroke="#8f98a5" stroke-width="1.5"/>';
  /** A clipped hedge along the whole place, its foot hidden by the ground at `y`. */
  const longHedge = (y) => '<path d="M' + LEFT + " " + (y + 4) + "V" + (y - 16) + run(40, () => "a20 18 0 0 1 40 0") + "V" + (y + 4) + 'Z" fill="' + HEDGE + '"' + JOINED + "/>";
  /** A lily pad with its middle at [x, y], with or without a flower. */
  const lily = (x, y, k, inFlower) => '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><path d="M0 0L22-5A24 10 0 1 0 22 6Z" fill="#4f9d52" stroke="' + INK + '" stroke-width="1.8" stroke-linejoin="round"/>' +
    (inFlower ? '<path d="M-10-4q2-11 8-12 6 1 8 12-8 5-16 0z" fill="#f29ab5" stroke="' + INK + '" stroke-width="1.5"/>' : "") + "</g>";
  /** Small waves at these points, each `w` wide. */
  const waves = (points, w) => '<path d="' + points.map(([x, y]) => "M" + x + " " + y + "q" + w / 4 + "-6 " + w / 2 + " 0t" + w / 2 + " 0").join("") + '" fill="none" stroke="#d3ebfa" stroke-width="3" stroke-linecap="round"/>';
  /**
   * What grows or floats beside the keys where it is clear of them (look.js, keysClear: all of it is further than the
   * place's `beside` from the middle), which is a tablet held upright. It is left out everywhere else. Nothing is
   * ever drawn under the keys but the ground itself, so that the numbers are easy to find. At the pond it is all gone once
   * the picture starts to slide (app.js, stroke).
   */
  const beside = (inner) => '<g class="look-beside">' + inner + "</g>";
  /** The picture at the bar's end: what the adventure is for, on a round badge. */
  // Tag Shuffle's tag (Issue #320, plans/320-collar-shuffle.md): the Collar Tag clicker's honey (its light and the disc's
  // deeper ring, as Leo's blonde coat). A number cap's tan rim, cream face and dark chocolate figures are look.css's.
  const TAG_HONEY = { light: "#e8c87a", deep: "#c9a456" };
  const TAG_BODY = '<circle cx="0" cy="-84" r="22" fill="' + TAG_HONEY.light + '" stroke="' + INK + '" stroke-width="4"/><circle cx="0" cy="-88" r="9" fill="#ffffff" stroke="' + TAG_HONEY.deep + '" stroke-width="3"/>' +
    '<circle r="74" fill="' + TAG_HONEY.light + '" stroke="' + INK + '" stroke-width="4"/><circle r="67" fill="' + TAG_HONEY.deep + '" opacity="0.5"/>';
  // Tag Shuffle's picture caps (task 3.2): the Collar Tag clicker's own round keys, each in a 280 by 280 box with its middle at
  // (140, 140): its tan rim, its cream face and its picture, in the clicker's inks. Made by plans/320-collar-shuffle/source/caps.cjs
  // from docs/clicker/out/last-stones-mockup.svg (outings.py draws the printed keys), and the hot air balloon the owner picked
  // (question 4). Drawn again, they would no longer be the caps a child holds: change outings.py and make them again.
  const TAG_PICTURES = Object.freeze({
    slide: '<circle cx="140" cy="140" r="136.4" fill="#cdbe96"/><circle cx="140" cy="140" r="127.6" fill="#f9ecc9"/><path d="M209 197.2l.8-.1 .8-.1 .7-.2 .8-.2 .7-.3 .8-.3 .7-.4 .6-.4 .7-.5 .6-.5 .6-.5 .5-.6 .5-.6 .5-.7 .4-.7 .4-.6 .3-.8 .3-.7 .2-.8 .2-.7 .1-.8 .1-.8 0-.8 0-.8-.1-.8-.1-.8-.2-.7-.2-.8-.3-.7-.3-.7-.4-.7-.4-.7-.5-.7-.5-.6-.5-.6-.6-.5-.6-.5-.7-.5-.6-.4-.7-.3-.8-.4-.7-.3-.8-.2-.7-.2-.8-.1-7.5-.9-4.8-1.8-4.3-3-4.2-4.4-4-5.7-3.8-6.9-3.6-7.8-3.6-8.3-3.6-8.6-3.7-8.4-.3-.7-3.9-7.8-.4-.7-.4-.7-4.4-7-.4-.6-.5-.6-5-5.9-.5-.6-.6-.6-.6-.5-5.7-4.5-.6-.5-.7-.4-.7-.4-.7-.3-6.6-2.9-.7-.3-.8-.2-.8-.2-.8-.2-7.6-1-.8-.1-.8 0-8.8 0-.8 0-.8 .1-.8 .1-.7 .2-.8 .2-.7 .3-.7 .4-.7 .3-.7 .4-.7 .5-.6 .5-.6 .5-.5 .6-.5 .6-.5 .7-.4 .7-.3 .7-.4 .7-.3 .7-.2 .8-.2 .7-.1 .8-.1 .8 0 .8 0 .8 .1 .8 .1 .8 .2 .7 .2 .8 .3 .7 .4 .8 .3 .7 .4 .6 .5 .7 .5 .6 .5 .6 .6 .5 .6 .5 .7 .5 .7 .4 .7 .4 .7 .3 .7 .3 .8 .2 .7 .2 .8 .1 .8 .1 .8 0 8 0 5.1 .7 3.6 1.6 3.5 2.8 3.6 4.4 3.6 5.7 3.6 7.2 3.5 7.7 3.6 8.6 3.6 8.7 .4 .7 3.9 8.3 .3 .7 4.4 7.8 .4 .7 4.9 7 .4 .6 .5 .6 .6 .6 5.6 5.9 .6 .6 .6 .5 .6 .4 6.6 4.6 .6 .4 .7 .4 .8 .3 7.6 2.9 .7 .3 .8 .3 .7 .1 .8 .2 8.8 1 .8 .1 .8 0z" fill="#e8c87a"/><path d="M107.5 212l.4 0 .5-.1 .5-.1 .4-.1 .4-.2 .5-.2 .4-.2 .4-.2 .4-.3 .3-.3 .4-.3 .3-.4 .3-.3 .3-.4 .2-.4 .2-.4 .2-.5 .2-.4 .1-.4 .1-.5 .1-.5 0-.4 .1-.5 0-88 6.6 0 2.6 .4 .5 .2 1.4 1.1 2.3 2.8 2.8 4.5 3.3 6.5 3.2 7.1 3.6 8.7 3.6 8.6 .7 1.4 3.9 8.4 .8 1.4 4.3 7.8 .8 1.3 4.9 7 .9 1.3 1 1.2 1.1 1.2 5.7 5.9 1.1 1.1 1.2 1 1.3 .9 6.6 4.6 1.3 .8 1.4 .7 1.4 .7 7.6 2.9 1.5 .6 1.5 .4 1.6 .4 1.5 .3 8.8 1 1.6 .2 1.6 0 1.6 0 1.6-.2 1.5-.3 1.6-.3 1.5-.5 1.5-.5 1.4-.7 1.4-.7 1.3-.9 1.3-.9 1.3-1 1.1-1.1 1.1-1.1 1-1.3 .9-1.3 .9-1.3 .7-1.4 .7-1.4 .5-1.5 .5-1.5 .3-1.6 .3-1.5 .2-1.6 0-1.6 0-1.6-.2-1.6-.3-1.5-.3-1.6-.5-1.5-.5-1.5-.7-1.4-.7-1.4-.9-1.3-.9-1.3-1-1.3-1.1-1.1-1.1-1.1-1.3-1-1.3-.9-1.3-.9-1.4-.7-1.4-.7-1.5-.5-1.5-.5-1.6-.3-1.5-.3-6.2-.7-1.9-.8-2.2-1.5-2.7-2.8-3.1-4.4-3.3-6.1-3.4-7.1-3.4-8.1-3.6-8.6-3.7-8.3-.6-1.5-4-7.8-.7-1.4-.9-1.3-4.3-7-.9-1.3-1-1.2-5-5.9-1.1-1.2-1.1-1.1-1.2-1-5.7-4.5-1.3-.9-1.4-.9-1.3-.7-1.5-.7-6.6-2.9-1.5-.6-1.5-.4-1.5-.4-1.6-.3-7.6-1-1.6-.1-1.6-.1-8.4 0-.3-2.6 0-.4-.1-.5-.1-.4-.1-.5-1.2-3.7-.1-.4-.2-.5-.2-.4-2-3.8-.2-.4-.3-.4-.2-.4-.3-.3-2.5-3-.3-.4-.3-.3-.3-.3-.4-.3-3.3-2.8-.4-.2-.4-.3-.4-.2-3.4-1.8-.4-.2-.4-.2-.5-.2-.4-.1-3.9-1.2-.3-.1-.4-.1-.5-.1-.4 0-4.3-.4-.5 0-.5 0-4.3 .4-.4 0-.5 .1-.4 .1-.3 .1-3.9 1.2-.4 .1-.5 .2-.4 .2-.4 .2-3.4 1.8-.4 .2-.4 .3-.4 .2-.3 .3-3 2.5-.4 .3-.3 .3-.3 .3-.3 .4-2.5 3-.3 .3-.2 .4-.3 .4-.2 .4-2 3.8-.2 .4-.2 .5-.1 .4-1.1 3.7-.2 .5-.1 .4-.1 .5 0 .4-.4 3.9 0 .4 0 .5 0 134.2 0 .5 0 .4 .1 .5 .1 .5 .1 .4 .2 .4 .2 .5 .2 .4 .3 .4 .2 .4 .3 .3 .3 .4 .4 .3 .4 .3 .3 .3 .4 .2 .4 .2 .5 .2 .4 .2 .5 .1 .4 .1 .5 .1 .4 0 .5 .1 .5-.1 .4 0 .5-.1 .5-.1 .4-.1 .4-.2 .5-.2 .4-.2 .4-.2 .4-.3 .3-.3 .4-.3 .3-.4 .3-.3 .3-.4 .2-.4 .2-.4 .2-.5 .2-.4 .1-.4 .1-.5 .1-.5 0-.4 .1-.5 0-52.2 29.7 0 0 52.2 0 .5 0 .4 .1 .5 .1 .5 .1 .4 .2 .4 .2 .5 .2 .4 .3 .4 .2 .4 .3 .3 .3 .4 .4 .3 .4 .3 .3 .3 .4 .2 .4 .2 .5 .2 .4 .2 .5 .1 .4 .1 .5 .1 .4 0 .5 .1zM70.2 71l.3-3.2 .8-2.8 1.4-2.5 1.8-2.3 2.3-1.8 2.5-1.4 2.8-.8 2.9-.3 2.9 .3 2.8 .8 2.5 1.4 2.3 1.8 1.8 2.3 1.4 2.5 .8 2.8 .4 3.2 0 1.8-1 .7-1.3 1-1.1 1.1-1.1 1.1-1 1.3-.9 1.3-.9 1.3-.7 1.4-.7 1.4-.5 1.5-.5 1.5-.3 1.6-.3 1.5-.2 1.6 0 1.6 0 1.6 .2 1.6 .3 1.5 .3 1.6 .5 1.5 .5 1.5 .6 1.2-21.6 0zM207.4 197.2l-.8-.1-8.8-1-.8-.2-.7-.1-.8-.3-.7-.3-7.6-2.9-.8-.3-.7-.4-.6-.4-6.6-4.6-.6-.4-.6-.5-.6-.6-5.6-5.9-.6-.6-.5-.6-.4-.6-4.9-7-.4-.7-4.4-7.8-.3-.7-3.9-8.3-.4-.7-3.6-8.7-3.6-8.6-3.5-7.7-3.6-7.2-3.6-5.7-3.6-4.4-3.5-2.8-3.6-1.6-5.1-.7-8 0-.8 0-.8-.1-.8-.1-.7-.2-.8-.2-.7-.3-.7-.3-.7-.4-.7-.4-.7-.5-.6-.5-.6-.5-.5-.6-.5-.6-.5-.7-.4-.6-.3-.7-.4-.8-.3-.7-.2-.8-.2-.7-.1-.8-.1-.8 0-.8 0-.8 .1-.8 .1-.8 .2-.7 .2-.8 .3-.7 .4-.7 .3-.7 .4-.7 .5-.7 .5-.6 .5-.6 .6-.5 .6-.5 .7-.5 .7-.4 .7-.3 .7-.4 .7-.3 .8-.2 .7-.2 .8-.1 .8-.1 .8 0 8.8 0 .8 0 .8 .1 7.6 1 .8 .2 .8 .2 .8 .2 .7 .3 6.6 2.9 .7 .3 .7 .4 .7 .4 .6 .5 5.7 4.5 .6 .5 .6 .6 .5 .6 5 5.9 .5 .6 .4 .6 4.4 7 .4 .7 .4 .7 3.9 7.8 .3 .7 3.7 8.4 3.6 8.6 3.6 8.3 3.6 7.8 3.8 6.9 4 5.7 4.2 4.4 4.3 3 4.8 1.8 7.5 .9 .8 .1 .7 .2 .8 .2 .7 .3 .8 .4 .7 .3 .6 .4 .7 .5 .6 .5 .6 .5 .5 .6 .5 .6 .5 .7 .4 .7 .4 .7 .3 .7 .3 .7 .2 .8 .2 .7 .1 .8 .1 .8 0 .8 0 .8-.1 .8-.1 .8-.2 .7-.2 .8-.3 .7-.3 .8-.4 .6-.4 .7-.5 .7-.5 .6-.5 .6-.6 .5-.6 .5-.7 .5-.6 .4-.7 .4-.8 .3-.7 .3-.8 .2-.7 .2-.8 .1-.8 .1-.8 0zM70.2 117.5l29.7 0 0 20.9-29.7 0z" fill="#3a2718"/><path d="M147.8 260.8l.2-.1 7.7-.7 .2-.1 7.6-1.2 .2 0 7.5-1.8 .2-.1 7.4-2.2 .2-.1 7.2-2.7 .2-.1 7-3.1 .2-.1 6.8-3.6 .2-.2 6.5-4 .2-.2 6.3-4.4 .2-.2 5.9-4.8 .2-.2 5.6-5.2 .2-.2 5.2-5.6 .2-.2 4.8-5.9 .2-.2 4.4-6.3 .2-.2 3.1-5.1-.3-4.5-5.6-6.6-5.4-.4-1.2 1.8-.2 .5 0 .1-.5 1.5-.7 1.4-.7 1.4-.9 1.3-.4 .7-.5 .6-1 1.3-1.1 1.1-1.1 1.1-1.3 1-1.3 .9-1.3 .9-.1 0-1.2 .7-.1 0-1.4 .7-1.5 .5-1.5 .5-1.6 .3-1.5 .3-1.6 .2-1.5 0-.1 0-.1 0-1.5 0-1.6-.2-8.8-1-1.5-.3-1.6-.4-1.5-.4-1.5-.6-5.6-2.1-1.9-.8-.1 0-1.4-.7-.1 0-1.2-.7-.1 0-.1 0-.6-.5-.6-.3-6.6-4.6-.9-.7-5.4 .9-.3 .5-2.1 4.2-1.1 .4-7.4-23.2-4.8-2.5-2.1 1.6-14.5 23.4-1.7 .3-10.6-12.4-5.4-.5-1.3 2.9 0 13.3-.1 .4 0 .1 0 .4 0 .1-.1 .3 0 .1-.1 .5-.1 .3 0 .1-.1 .1-.1 .3 0 .1-.2 .3 0 .1-.2 .4-.1 .2-.1 .1 0 .1-.3 .4-.3 .3-.3 .4-.4 .3-.3 .3-.4 .3-.4 .2-.4 .2-.1 0-.3 .2-.1 0-.4 .2-.4 .1-.5 .1-.5 .1-.4 0-.4 .1-.1 0-.1 0-.4-.1-.4 0-.5-.1-.4-.1-.5-.1-.4-.2-.5-.2-.4-.2-.4-.2-.3-.3-.4-.3-.4-.3-.3-.4-.3-.3-.2-.4-.3-.4-.2-.4-.2-.5-.2-.4-.1-.4-.1-.5-.1-.5 0-.4 0-.5 0-4.1-.2-1.2-6.7-20.8-4.8-2.5-2.1 1.6-15.4 24.7-.5 2.1 0 .2-.1 .4 0 .1 0 .4 0 .1-.1 .3 0 .1-.1 .5-.1 .3 0 .1-.1 .1-.1 .3 0 .1-.2 .3 0 .1-.2 .4-.1 .2-.1 .1 0 .1-.3 .4-.3 .3-.3 .4-.4 .3-.3 .3-.4 .3-.4 .2-.4 .2-.1 0-.3 .2-.1 0-.4 .2-.4 .1-.5 .1-.5 .1-.4 0-.4 .1-.1 0-.1 0-.4-.1-.4 0-.5-.1-.4-.1-.5-.1-.4-.2-.5-.2-.4-.2-.4-.2-.3-.3-.4-.3-.4-.3-.3-.4-.3-.3-.2-.4-.3-.4-.2-.4-.2-.5-.2-.4-.1-.4-.1-.5-.1-.5 0-.4 0-.5 0-4.2-1-2.5-10.1-11.9-5.5-.5-.9 1.2-4.1 8.3 0 3.5 .9 1.6 .1 .2 4 6.5 .2 .2 4.4 6.3 .2 .2 4.9 5.9 .1 .2 5.3 5.6 .1 .2 5.6 5.2 .2 .2 5.9 4.8 .2 .2 6.3 4.4 .2 .2 6.5 4 .2 .2 6.8 3.6 .2 .1 7 3.1 .2 .1 7.2 2.7 .2 .1 7.4 2.2 .2 .1 7.5 1.8 .2 0 7.6 1.2 .2 .1 7.7 .7 .2 .1 7.7 .2 .2 0z" fill="#61c680"/>',
    tennis: '<circle cx="140" cy="140" r="136.4" fill="#cdbe96"/><circle cx="140" cy="140" r="127.6" fill="#f9ecc9"/><path d="M147.2 250.3l7.2-.7 7.2-1.2 7-1.6 6.9-2.1 6.8-2.6 6.6-2.9 6.4-3.5 6.1-3.8 5.9-4.2 5.6-4.6 5.3-4.9 4.9-5.3 4.6-5.6 4.2-5.9 3.8-6.1 3.5-6.4 2.9-6.6 2.6-6.8 2.1-6.9 1.6-7 1.2-7.2 .7-7.2 .2-7.2-.2-7.2-.7-7.2-1.2-7.2-1.6-7-2.1-6.9-2.6-6.8-2.9-6.6-3.5-6.4-3.8-6.1-4.2-5.9-4.6-5.6-4.9-5.3-5.3-4.9-5.6-4.6-5.9-4.2-6.1-3.8-6.4-3.5-6.6-2.9-6.8-2.6-6.9-2.1-7-1.6-7.2-1.2-7.2-.7-7.2-.2-7.2 .2-7.2 .7-7.2 1.2-7 1.6-6.9 2.1-6.8 2.6-6.6 2.9-6.4 3.5-6.1 3.8-5.9 4.2-5.6 4.6-5.3 4.9-4.9 5.3-4.6 5.6-4.2 5.9-3.8 6.1-3.4 6.4-3 6.6-2.6 6.8-2.1 6.9-1.6 7-1.2 7.2-.7 7.2-.3 7.2 .3 7.2 .7 7.2 1.2 7.2 1.6 7 2.1 6.9 2.6 6.8 3 6.6 3.4 6.4 3.8 6.1 4.2 5.9 4.6 5.6 4.9 5.3 5.3 4.9 5.6 4.6 5.9 4.2 6.1 3.8 6.4 3.5 6.6 2.9 6.8 2.6 6.9 2.1 7 1.6 7.2 1.2 7.2 .7 7.2 .3zM133.6 238.2l-6.5-.6-6.3-1-6.3-1.5-6.1-1.9-6.1-2.2-5.8-2.7-5.7-3-5.5-3.4-5.2-3.8-5-4.1-4.7-4.4-4.4-4.7-4.1-5-3.8-5.2-3.4-5.5-3-5.7-2.7-5.8-2.2-6.1-1.9-6.1-1.5-6.3-1-6.3-.6-6.5-.2-6.4 .2-6.4 .6-6.4 1-6.4 1.5-6.3 1.9-6.1 2.2-6.1 2.7-5.8 3-5.7 3.4-5.5 3.8-5.2 4.1-5 4.4-4.7 4.7-4.4 5-4.1 5.2-3.8 5.5-3.4 5.7-3 5.8-2.7 6.1-2.2 6.1-1.9 6.3-1.5 6.3-1 6.5-.6 6.4-.2 6.4 .2 6.5 .6 6.3 1 6.3 1.5 6.1 1.9 6.1 2.2 5.8 2.7 5.7 3 5.5 3.4 5.2 3.8 5 4.1 4.7 4.4 4.4 4.7 4.1 5 3.8 5.2 3.4 5.5 3 5.7 2.7 5.8 2.2 6.1 1.9 6.1 1.5 6.3 1 6.4 .6 6.4 .3 6.4-.3 6.4-.6 6.5-1 6.3-1.5 6.3-1.9 6.1-2.2 6.1-2.7 5.8-3 5.7-3.4 5.5-3.8 5.2-4.1 5-4.4 4.7-4.7 4.4-5 4.1-5.2 3.8-5.5 3.4-5.7 3-5.8 2.7-6.1 2.2-6.1 1.9-6.3 1.5-6.3 1-6.5 .6-6.4 .3z" fill="#3a2718"/><path d="M201.6 216.8l4.9-4.2 4.6-4.5 4.3-4.8 4-5.1 3.6-5.3 3.3-5.5 2.9-5.8 2.6-5.9 2.1-6.1 1.7-6.2 .1-.5-.6 0-6-.4-6-.9-5.9-1.2-5.9-1.7-5.7-2-5.5-2.4-5.4-2.7-5.2-3.1-5-3.4-4.8-3.7-4.5-4.1-4.2-4.3-3.9-4.6-3.7-4.8-3.3-5.1-2.9-5.2-2.7-5.5-2.2-5.6-1.9-5.8-1.5-5.8-1.1-5.9-.7-6-.4-6.1 .1-6 .5-6.1 .8-5.9 1.3-6 1.6-5.8 .2-.6-.5-.1-6.4-.5-6.4 0-6.5 .3-6.4 .8-6.3 1.2-6.2 1.6-6.2 2-5.9 2.4-5.9 2.8-5.6 3.1-5.4 3.6-5.1 3.8-4.9 4.2-4.6 4.5-4.3 4.8-4 5.1-3.6 5.3-3.3 5.6-2.9 5.7-2.6 5.9-2.1 6.1-1.7 6.2-.1 .5 .6 0 6 .5 6 .8 5.9 1.3 5.9 1.6 5.7 2 5.5 2.4 5.4 2.7 5.2 3.1 5 3.4 4.8 3.7 4.5 4.1 4.2 4.3 3.9 4.6 3.7 4.8 3.3 5.1 2.9 5.2 2.7 5.5 2.2 5.6 1.9 5.8 1.5 5.8 1.1 6 .7 6 .4 6-.1 6-.5 6.1-.8 6-1.3 5.9-1.6 5.8-.2 .6 .5 .1 6.4 .5 6.4 0 6.5-.3 6.4-.8 6.3-1.2 6.2-1.6 6.2-2 5.9-2.4 5.9-2.8 5.6-3.1 5.4-3.5zM110.1 231.2l1.3-4.5 1-4.7 .7-4.7 .3-4.7 .1-4.8-.3-4.7-.6-4.7-.8-4.7-1.2-4.6-1.5-4.5-1.8-4.4-2-4.3-2.3-4.2-2.6-3.9-2.9-3.8-3.1-3.6-3.3-3.4-3.5-3.2-3.8-2.9-3.9-2.7-4.1-2.4-4.2-2.2-4.4-1.9-4.5-1.5-4.6-1.3-4.6-1-4.7-.7-4.7-.3-2.5 0 0 5.3 .3 6.4 .8 6.4 1.2 6.3 1.6 6.3 2 6.1 2.4 5.9 2.8 5.9 3.1 5.6 3.6 5.4 3.8 5.1 4.2 4.9 4.5 4.6 4.8 4.3 5.1 4 5.3 3.6 5.5 3.3 5.8 2.9 5.9 2.6 5 1.7zM238.4 137.9l-.3-6.5-.8-6.4-1.2-6.3-1.6-6.2-2-6.2-2.4-5.9-2.8-5.9-3.1-5.6-3.5-5.4-3.9-5.1-4.2-4.9-4.5-4.6-4.8-4.3-5.1-4-5.3-3.6-5.5-3.3-5.8-2.9-5.9-2.6-5-1.7-.8 2.3-1.3 4.5-1 4.7-.6 4.7-.4 4.7-.1 4.8 .3 4.7 .6 4.7 .8 4.7 1.2 4.6 1.5 4.5 1.8 4.4 2 4.3 2.3 4.2 2.6 3.9 2.9 3.8 3.1 3.7 3.3 3.3 3.6 3.2 3.7 3 3.9 2.6 4.1 2.5 4.2 2.1 4.4 1.9 4.5 1.5 4.6 1.3 4.6 1 4.7 .7 4.8 .3 2.4 .1z" fill="#61c680"/>',
    soccer: '<circle cx="140" cy="140" r="136.4" fill="#cdbe96"/><circle cx="140" cy="140" r="127.6" fill="#f9ecc9"/><path d="M147.2 250.3l7.2-.7 7.2-1.2 7-1.6 6.9-2.1 6.8-2.6 6.6-2.9 6.4-3.5 6.1-3.8 5.9-4.2 5.6-4.6 5.3-4.9 4.9-5.3 4.6-5.6 4.2-5.9 3.8-6.1 3.5-6.4 2.9-6.6 2.6-6.8 2.1-6.9 1.6-7 1.2-7.2 .7-7.2 .2-7.2-.2-7.2-.7-7.2-1.2-7.2-1.6-7-2.1-6.9-2.6-6.8-2.9-6.6-3.5-6.4-3.8-6.1-4.2-5.9-4.6-5.6-4.9-5.3-5.3-4.9-5.6-4.6-5.9-4.2-6.1-3.8-6.4-3.5-6.6-2.9-6.8-2.6-6.9-2.1-7-1.6-7.2-1.2-7.2-.7-7.2-.2-7.2 .2-7.2 .7-7.2 1.2-7 1.6-6.9 2.1-6.8 2.6-6.6 2.9-6.4 3.5-6.1 3.8-5.9 4.2-5.6 4.6-5.3 4.9-4.9 5.3-4.6 5.6-4.2 5.9-3.8 6.1-3.4 6.4-3 6.6-2.6 6.8-2.1 6.9-1.6 7-1.2 7.2-.7 7.2-.2 7.2 .2 7.2 .7 7.2 1.2 7.2 1.6 7 2.1 6.9 2.6 6.8 3 6.6 3.4 6.4 3.8 6.1 4.2 5.9 4.6 5.6 4.9 5.3 5.3 4.9 5.6 4.6 5.9 4.2 6.1 3.8 6.4 3.5 6.6 2.9 6.8 2.6 6.9 2.1 7 1.6 7.2 1.2 7.2 .7 7.2 .3zM109.2 123.7l-.4-.2-.3-.1-33.6-10.9 4-29.5-13.1-7.6 .2-.3 4.4-4.7 4.7-4.4 5-4.1 5.2-3.8 5.5-3.4 5.7-3 5-2.3 3.2 14.8 29.3 5.4 0 35.2 0 .4 0 .4 0 .2-24.7 18zM146 105.8l0-.2 0-.4 0-.4 0-35.2 29.3-5.4 3.2-14.8 5 2.3 5.7 3 5.5 3.4 5.2 3.8 5 4.1 4.7 4.4 4.4 4.7 .2 .3-13.1 7.6 4 29.5-33.6 10.9-.3 .1-.4 .2-.1 .1zM165.5 164.8l-.3-.3-.2-.3-.1-.1 9.4-29 .4 0 .3-.1 .4-.1 33.4-10.9 14.2 26.2 15-1.5-.4 4.2-1 6.3-1.5 6.3-1.9 6.1-2.2 6.1-2.7 5.8-3 5.7-.9 1.4-11.3-10.1-26.8 12.9zM66.9 180.5l-11.3 10.1-.9-1.4-3-5.7-2.7-5.8-2.2-6.1-1.9-6.1-1.5-6.3-1-6.3-.4-4.2 15 1.5 14.2-26.2 33.4 10.9 .4 .1 .3 .1 .4 0 9.4 29-.1 .1-.2 .3-.3 .3-20.8 28.6zM133.6 238.2l-6.5-.6-6.3-1-2.9-.7 6.1-13.8-20.5-21.6 20.6-28.3 .2-.4 .2-.3 .2-.4 30.6 0 .2 .4 .2 .3 .2 .4 20.6 28.3-20.5 21.6 6.1 13.8-2.9 .7-6.3 1-6.5 .6-6.4 .3z" fill="#3a2718"/>',
    swing: '<circle cx="140" cy="140" r="136.4" fill="#cdbe96"/><circle cx="140" cy="140" r="127.6" fill="#f9ecc9"/><path d="M104.8 143.3l0 .7 .1 .7 .1 .8 .2 .7 .2 .6 .2 .7 .3 .7 .4 .6 .4 .6 .4 .6 .4 .6 .5 .5 .5 .5 .6 .4 .6 .5 .6 .3 .6 .4 .7 .3 .7 .2 .7 .2 .7 .2 .7 .1 .7 .1 .7 0 48.4 0 .7 0 .7-.1 .7-.1 .7-.2 .7-.2 .7-.2 .7-.3 .6-.4 .6-.3 .6-.5 .6-.4 .5-.5 .5-.5 .4-.6 .4-.6 .4-.6 .4-.6 .3-.7 .2-.7 .2-.6 .2-.7 .1-.8 .1-.7 0-.7 0-.7-.1-.7-.1-.7-.2-.7-.2-.7-.2-.7-.3-.7-.4-.6-.4-.6-.4-.6-.4-.5-.5-.6-.5-.5-.6-.4-.6-.4-.6-.4-.6-.4-.7-.3-.7-.2-.7-.2-.7-.2-.7-.1-.7-.1-.7 0-48.4 0-.7 0-.7 .1-.7 .1-.7 .2-.7 .2-.7 .2-.7 .3-.6 .4-.6 .4-.6 .4-.6 .4-.5 .5-.5 .6-.4 .5-.4 .6-.4 .6-.4 .6-.3 .7-.2 .7-.2 .7-.2 .7-.1 .7-.1 .7z" fill="#e8c87a"/><path d="M211 215.9l.5-.1 .6-.1 .6-.1 .5-.2 .6-.2 .5-.2 .5-.3 .5-.3 .5-.3 .4-.4 .4-.4 .4-.4 .4-.4 .3-.5 .3-.5 .3-.5 .2-.5 .2-.6 .2-.5 .1-.6 .1-.5 .1-.6 0-.6 0-.6-12.4-140.2 3.6 0 .6 0 .5-.1 .6-.1 .6-.1 .5-.2 .6-.2 .5-.2 .5-.3 .5-.3 .5-.3 .4-.4 .4-.4 .4-.4 .4-.4 .3-.5 .3-.5 .3-.5 .2-.5 .2-.6 .2-.5 .1-.6 .1-.5 .1-.6 0-.6 0-.6-.1-.5-.1-.6-.1-.6-.2-.5-.2-.6-.2-.5-.3-.5-.3-.5-.3-.5-.4-.4-.4-.4-.4-.4-.4-.4-.5-.3-.5-.3-.5-.3-.5-.2-.6-.2-.5-.2-.6-.1-.6-.1-.5-.1-.6 0-13.2 0-114.4 0-13.2 0-.6 0-.5 .1-.6 .1-.6 .1-.5 .2-.6 .2-.5 .2-.5 .3-.5 .3-.5 .3-.4 .4-.4 .4-.4 .4-.4 .4-.3 .5-.3 .5-.3 .5-.2 .5-.2 .6-.2 .5-.1 .6-.1 .6-.1 .5 0 .6 0 .6 .1 .6 .1 .5 .1 .6 .2 .5 .2 .6 .2 .5 .3 .5 .3 .5 .3 .5 .4 .4 .4 .4 .4 .4 .4 .4 .5 .3 .5 .3 .5 .3 .5 .2 .6 .2 .5 .2 .6 .1 .6 .1 .5 .1 .6 0 3.6 0-12.4 140.2 0 .6 0 .6 .1 .6 .1 .5 .1 .6 .2 .5 .2 .6 .2 .5 .3 .5 .3 .5 .3 .5 .4 .4 .4 .4 .4 .4 .4 .4 .5 .3 .5 .3 .5 .3 .5 .2 .6 .2 .5 .2 .6 .1 .6 .1 .5 .1 .6 0 .6 0 .6-.1 .5-.1 .6-.1 .5-.2 .6-.2 .5-.2 .5-.3 .5-.3 .5-.3 .4-.4 .4-.4 .4-.4 .4-.4 .3-.5 .3-.5 .3-.5 .2-.5 .2-.6 .2-.5 .1-.6 .1-.5 .1-.6 12.5-141.4 15 0 0 56.1-.3 .2-1.3 .7-1.3 .8-1.3 .9-1.1 .9-1.1 1.1-1.1 1.1-.9 1.1-.9 1.3-.8 1.3-.7 1.3-.6 1.4-.6 1.4-.4 1.4-.4 1.5-.2 1.5-.1 1.5-.1 1.5 .1 1.5 .1 1.5 .2 1.5 .4 1.5 .4 1.4 .6 1.4 .6 1.4 .7 1.4 .8 1.2 .9 1.3 .9 1.1 1.1 1.1 1.1 1.1 1.1 .9 1.3 .9 1.3 .8 1.3 .7 1.4 .6 1.4 .6 1.4 .4 1.5 .4 1.5 .2 1.5 .2 1.5 0 48.4 0 1.5 0 1.5-.2 1.5-.2 1.5-.4 1.4-.4 1.4-.6 1.4-.6 1.4-.7 1.2-.8 1.3-.9 1.1-.9 1.1-1.1 1.1-1.1 .9-1.1 .9-1.3 .8-1.2 .7-1.4 .6-1.4 .6-1.4 .4-1.4 .4-1.5 .2-1.5 .2-1.5 0-1.5 0-1.5-.2-1.5-.2-1.5-.4-1.5-.4-1.4-.6-1.4-.6-1.4-.7-1.3-.8-1.3-.9-1.3-.9-1.1-1.1-1.1-1.1-1.1-1.1-.9-1.3-.9-1.2-.8-1.4-.7-.3-.2 0-56.1 15 0 12.5 141.4 .1 .6 .1 .5 .1 .6 .2 .5 .2 .6 .2 .5 .3 .5 .3 .5 .3 .5 .4 .4 .4 .4 .4 .4 .4 .4 .5 .3 .5 .3 .5 .3 .5 .2 .6 .2 .5 .2 .6 .1 .6 .1 .5 .1 .6 0zM119.1 66.3l41.8 0 0 53.9-41.8 0zM115.8 154.3l-.7 0-.7-.1-.7-.1-.7-.2-.7-.2-.7-.2-.7-.3-.6-.4-.6-.3-.6-.5-.6-.4-.5-.5-.5-.5-.4-.6-.4-.6-.4-.6-.4-.6-.3-.7-.2-.7-.2-.6-.2-.7-.1-.8-.1-.7 0-.7 0-.7 .1-.7 .1-.7 .2-.7 .2-.7 .2-.7 .3-.7 .4-.6 .4-.6 .4-.6 .4-.5 .5-.6 .5-.5 .6-.4 .6-.4 .6-.4 .6-.4 .7-.3 .7-.2 .7-.2 .7-.2 .7-.1 .7-.1 .7 0 48.4 0 .7 0 .7 .1 .7 .1 .7 .2 .7 .2 .7 .2 .7 .3 .6 .4 .6 .4 .6 .4 .6 .4 .5 .5 .5 .6 .4 .5 .4 .6 .4 .6 .4 .6 .3 .7 .2 .7 .2 .7 .2 .7 .1 .7 .1 .7 0 .7 0 .7-.1 .7-.1 .8-.2 .7-.2 .6-.2 .7-.3 .7-.4 .6-.4 .6-.4 .6-.4 .6-.5 .5-.5 .5-.6 .4-.6 .5-.6 .3-.6 .4-.7 .3-.7 .2-.7 .2-.7 .2-.7 .1-.7 .1-.7 0z" fill="#3a2718"/><path d="M147.8 260.8l.2-.1 7.7-.7 .2-.1 7.6-1.2 .2 0 7.5-1.8 .2-.1 7.4-2.2 .2-.1 7.2-2.7 .2-.1 7-3.1 .2-.1 6.8-3.6 .2-.2 6.5-4 .2-.2 6.3-4.4 .2-.2 5.9-4.8 .2-.2 5.6-5.2 .2-.2 5.2-5.6 .1-.2 4.9-5.9 .2-.2 4.4-6.3 .2-.2 2.2-3.6-.3-4.5-10.8-12.7-5.5-.5-.9 1.2-6.3 12.5-.3 2.1 0 .1 .2 2.9 .2 1.9 0 .6 0 .6-.1 .6-.1 .5-.1 .6-.2 .5-.2 .6-.2 .5-.3 .5-.3 .5-.3 .5-.4 .4 0 .1-.1 0-.3 .3-.4 .4-.4 .4-.5 .3-.1 .1-.4 .2-.5 .3-.5 .2-.6 .2-.5 .2-.6 .1-.6 .1-.5 .1-.5 0-.1 0-.1 0-.5 0-.5-.1-.1 0-.4 0-.1-.1-.6-.1-.5-.2-.6-.2-.5-.2-.5-.3-.3-.1-.2-.2-.5-.3 0-.1-.1 0-.3-.3-.4-.4-.4-.4-.4-.4 0-.1-.3-.4-.1-.1-.2-.3 0-.1 0-.1-.1-.1-.2-.3-.2-.5 0-.1-.2-.4 0-.1-.2-.5 0-.1-.1-.4 0-.1-.1-.5 0-.1-.1-.5-1.9-22.4-4.2-3.5-3 1.8-10.9 17.7-1.7 .3-13-15.3-5.4-.5-1 1.2-5.3 10.6-1.1 .4-6.1-19.2-4.8-2.5-2.1 1.6-14.5 23.4-1.7 .3-13-15.3-5.4-.5-1 1.2-5.3 10.6-1.1 .4-6.1-19.2-4.8-2.5-2.1 1.6-5.4 8.7-.6 1.8-1.7 19.3-.1 .5 0 .1-.1 .5 0 .1-.1 .4 0 .1-.2 .5 0 .1-.1 .4-.1 .1-.2 .5-.2 .3 0 .1-.1 .1 0 .1-.2 .3-.1 .1-.3 .4 0 .1-.4 .4-.4 .4-.4 .4-.3 .3-.1 0 0 .1-.5 .3-.2 .2-.3 .1-.5 .3-.5 .2-.6 .2-.5 .2-.6 .1-.1 .1-.4 0-.6 .1-.5 0-.1 0-.1 0-.5 0-.5-.1-.6-.1-.6-.1-.5-.2-.6-.2-.5-.2-.5-.3-.4-.2-.1-.1-.5-.3-.4-.4-.4-.4-.3-.3-.1 0 0-.1-.4-.4-.3-.5-.3-.5-.3-.5-.2-.5-.2-.6-.2-.5-.1-.6-.1-.5-.1-.6 0-.6 0-.6 .2-1.9-.9-2.9-13.1-15.4-5.5-.5-.9 1.2-5.2 10.4 .2 3.7 3.7 6 .2 .2 4.4 6.3 .2 .2 4.9 5.9 .1 .2 5.2 5.6 .2 .2 5.6 5.2 .2 .2 5.9 4.8 .2 .2 6.3 4.4 .2 .2 6.5 4 .2 .2 6.8 3.6 .2 .1 7 3.1 .2 .1 7.2 2.7 .2 .1 7.4 2.2 .2 .1 7.5 1.8 .2 0 7.6 1.2 .2 .1 7.7 .7 .2 .1 7.7 .2 .2 0z" fill="#61c680"/>',
    leo: '<circle cx="140" cy="140" r="136.4" fill="#cdbe96"/><circle cx="140" cy="140" r="127.6" fill="#f9ecc9"/><path d="M144.9 214.1l4.8-.5 4.8-.8 4.7-1.1 4.7-1.4 4.5-1.7 4.4-2 4.3-2.3 4.2-2.6 3.9-2.8 3.8-3.1 3.5-3.3 3.3-3.5 3.1-3.8 2.8-3.9 2.6-4.2 2.3-4.3 2-4.4 1.7-4.5 1.4-4.7 1.1-4.7 .8-4.8 .5-4.8 .2-4.9-.2-4.9-.5-4.8-.8-4.8-1.1-4.7-1.4-4.7-1.7-4.5-2-4.4-2.3-4.3-2.6-4.1-2.8-4-3.1-3.8-3.3-3.5-3.5-3.3-3.8-3.1-3.9-2.8-4.2-2.6-4.3-2.3-4.4-2-4.5-1.7-4.7-1.4-4.7-1.1-4.8-.8-4.8-.5-4.9-.1-4.9 .1-4.8 .5-4.8 .8-4.7 1.1-4.7 1.4-4.5 1.7-4.4 2-4.3 2.3-4.1 2.6-4 2.8-3.8 3.1-3.5 3.3-3.3 3.5-3.1 3.8-2.8 4-2.6 4.1-2.3 4.3-2 4.4-1.7 4.5-1.4 4.7-1.1 4.7-.8 4.8-.5 4.8-.1 4.9 .1 4.9 .5 4.8 .8 4.8 1.1 4.7 1.4 4.7 1.7 4.5 2 4.4 2.3 4.3 2.6 4.2 2.8 3.9 3.1 3.8 3.3 3.5 3.5 3.3 3.8 3.1 4 2.8 4.1 2.6 4.3 2.3 4.4 2 4.5 1.7 4.7 1.4 4.7 1.1 4.8 .8 4.8 .5 4.9 .2zM56.9 189.4l1.9-.4 2-.6 2-.9 2.1-1 1.7-1.1-1.2-1.9-.4-.7-2.3-4.3-.3-.7-2-4.4-.3-.7-1.7-4.6-.3-.7-1.4-4.7-.2-.7-1.1-4.8-.2-.7-.7-4.8-.2-.8-.4-4.9-.1-.7-.1-4.9 0-.8 .1-4.8 .1-.8 .4-4.9 .2-.8 .7-4.8 .2-.7 1.1-4.8 .2-.7 1.4-4.7 .3-.7 1.7-4.6 .3-.7 2-4.4 .3-.7 2.3-4.3 .4-.7 2.6-4.1 .4-.7 1.6-2.2-.5 .3-2.1 1.5-2 1.6-2.1 1.9-2 2-2 2.2-2 2.4-1.9 2.5-1.9 2.6-1.8 2.8-1.7 3-1.7 3-1.5 3.1-1.5 3.2-1.4 3.3-1.3 3.3-1.1 3.4-1.1 3.4-.9 3.4-.8 3.4-.7 3.4-.5 3.3-.5 3.3-.2 3.2-.2 3.2 0 3.1 .1 3 .3 2.8 .4 2.8 .5 2.6 .6 2.4 .8 2.3 .9 2.1 1 1.9 1.2 1.8 1.2 1.5 1.4 1.4 1.4 1.1 1.6 1 1.6 .7 1.7 .5 1.8 .3 1.9 0zM226.9 189.5l1.8-.3 1.7-.5 1.6-.7 1.6-1 1.4-1.1 1.4-1.4 1.2-1.5 1.2-1.8 1-1.9 .9-2.1 .8-2.3 .6-2.4 .5-2.6 .4-2.8 .3-2.8 .1-3 0-3.1-.2-3.2-.2-3.2-.5-3.3-.5-3.3-.7-3.4-.8-3.4-.9-3.4-1.1-3.4-1.1-3.4-1.3-3.3-1.4-3.3-1.5-3.2-1.5-3.1-1.7-3-1.7-3-1.8-2.8-1.9-2.6-1.9-2.5-2-2.4-2-2.2-2-2-2.1-1.9-2-1.6-2.1-1.5-.5-.3 1.6 2.2 .4 .7 2.6 4.1 .4 .7 2.3 4.3 .3 .7 2 4.4 .3 .7 1.7 4.6 .3 .7 1.4 4.7 .2 .7 1.1 4.8 .2 .7 .7 4.8 .2 .8 .4 4.9 .1 .8 .1 4.8 0 .8-.1 4.9-.1 .7-.4 4.9-.2 .8-.7 4.8-.2 .7-1.1 4.8-.2 .7-1.4 4.7-.3 .7-1.7 4.6-.3 .7-2 4.4-.3 .7-2.3 4.3-.4 .7-1.2 1.9 1.7 1.1 2.1 1 2 .9 2 .6 1.9 .4 1.9 .1zM110.9 135.5l-.7 0-.7-.1-.7-.2-.6-.2-.6-.2-.7-.3-.6-.3-.5-.4-.6-.4-.5-.4-.5-.5-.5-.5-.4-.5-.4-.6-.4-.5-.3-.6-.3-.7-.2-.6-.2-.7-.2-.6-.1-.7 0-.7-.1-.6 .1-.7 0-.7 .1-.7 .2-.6 .2-.7 .2-.6 .3-.6 .3-.6 .4-.6 .4-.6 .4-.5 .5-.5 .5-.5 .5-.4 .6-.4 .5-.3 .6-.4 .7-.2 .6-.3 .6-.2 .7-.1 .7-.2 .7 0 .6 0 .7 0 .7 0 .7 .2 .6 .1 .7 .2 .6 .3 .6 .2 .6 .4 .6 .3 .6 .4 .5 .4 .5 .5 .4 .5 .5 .5 .4 .6 .3 .6 .4 .6 .2 .6 .3 .6 .2 .7 .1 .6 .1 .7 .1 .7 0 .7 0 .6-.1 .7-.1 .7-.1 .6-.2 .7-.3 .6-.2 .7-.4 .6-.3 .5-.4 .6-.5 .5-.4 .5-.5 .5-.5 .4-.6 .4-.6 .4-.6 .3-.6 .3-.6 .2-.7 .2-.6 .2-.7 .1-.7 0-.7 0zM167.8 135.5l-.7 0-.7-.1-.6-.2-.7-.2-.6-.2-.6-.3-.6-.3-.6-.4-.6-.4-.5-.4-.5-.5-.4-.5-.5-.5-.4-.6-.3-.5-.4-.6-.2-.7-.3-.6-.2-.7-.1-.6-.1-.7-.1-.7 0-.6 0-.7 .1-.7 .1-.7 .1-.6 .2-.7 .3-.6 .2-.6 .4-.6 .3-.6 .4-.6 .5-.5 .4-.5 .5-.5 .5-.4 .6-.4 .6-.3 .6-.4 .6-.2 .6-.3 .7-.2 .6-.1 .7-.2 .7 0 .7 0 .6 0 .7 0 .7 .2 .7 .1 .6 .2 .6 .3 .7 .2 .6 .4 .5 .3 .6 .4 .5 .4 .5 .5 .5 .5 .4 .5 .4 .6 .4 .6 .3 .6 .3 .6 .2 .6 .2 .7 .2 .6 .1 .7 0 .7 .1 .7-.1 .6 0 .7-.1 .7-.2 .6-.2 .7-.2 .6-.3 .7-.3 .6-.4 .5-.4 .6-.4 .5-.5 .5-.5 .5-.5 .4-.6 .4-.5 .4-.6 .3-.7 .3-.6 .2-.6 .2-.7 .2-.7 .1-.7 0-.6 0zM137.3 203.1l-2.8-.2-2.7-.4-2.7-.4-2.6-.6-2.6-.7-2.5-.9-2.4-.9-2.4-1.1-2.2-1.2-2.1-1.3-2-1.3-1.9-1.5-1.8-1.6-1.6-1.6-1.4-1.8-1.3-1.7-1.2-1.9-.9-1.9-.8-1.9-.7-2-.4-2-.3-2-.1-2 .1-2.1 .3-2 .4-2 .7-1.9 .8-2 .9-1.9 1.2-1.8 1.3-1.8 1.4-1.7 1.6-1.7 1.8-1.5 1.9-1.5 2-1.4 2.1-1.3 2.2-1.1 2.4-1.1 2.4-1 2.5-.8 2.6-.7 2.6-.6 2.7-.5 2.7-.3 2.8-.2 2.7-.1 2.8 .1 2.7 .2 2.7 .3 2.7 .5 2.6 .6 2.6 .7 2.5 .8 2.4 1 2.4 1.1 2.2 1.1 2.1 1.3 2.1 1.4 1.8 1.5 1.8 1.5 1.6 1.7 1.4 1.7 1.3 1.8 1.2 1.8 .9 1.9 .8 2 .7 1.9 .4 2 .3 2 .1 2.1-.1 2-.3 2-.4 2-.7 2-.8 1.9-.9 1.9-1.2 1.9-1.3 1.7-1.4 1.8-1.6 1.6-1.8 1.6-1.8 1.5-2.1 1.3-2.1 1.3-2.2 1.2-2.4 1.1-2.4 .9-2.5 .9-2.6 .7-2.6 .6-2.7 .4-2.7 .4-2.7 .2-2.8 0z" fill="#e8c87a"/><path d="M145.3 226.2l.7-.1 4.9-.4 .8-.1 4.8-.8 .7-.2 4.8-1.1 .7-.2 4.7-1.4 .7-.3 4.6-1.7 .7-.3 4.4-2 .7-.3 4.3-2.3 .7-.4 4.1-2.6 .7-.4 4-2.9 .6-.4 3.7-3.1 .6-.5 3.6-3.4 .5-.5 3.4-3.6 .5-.6 1.1-1.3 .5 .3 2 1.2 .7 .4 .1 .1 2.1 1 .7 .4 .2 0 2 .9 .8 .2 .3 .1 2 .6 .7 .3 .4 0 2 .4 .8 .2 .5 0 1.9 .2 .8 0 .6 0 1.9 0 .7-.1 .8-.1 1.7-.3 .8-.1 .8-.2 1.7-.5 .7-.2 .8-.3 1.6-.7 .7-.4 .7-.4 1.5-.9 .7-.4 .6-.5 1.4-1.1 .6-.5 .5-.4 1.3-1.4 .6-.6 .3-.4 1.3-1.5 .4-.7 .3-.3 1.1-1.8 .4-.7 .2-.2 1-2 .3-.7 .1-.2 .9-2.1 .3-.7 .1-.1 .7-2.3 .3-.8 .6-2.4 .2-.8 .5-2.6 .1-.6 .4-2.8 .1-.6 .2-2.9 .1-.5 .1-3 0-.6 0-3 0-.6-.2-3.1 0-.5-.3-3.3 0-.4-.5-3.3 0-.5-.6-3.3-.1-.4-.6-3.4-.1-.4-.8-3.4-.1-.4-1-3.4-.1-.4-1-3.4-.1-.4-1.2-3.3-.1-.4-1.3-3.3-.2-.4-1.3-3.3-.2-.3-1.5-3.2-.2-.4-1.5-3.1-.2-.4-1.7-3-.2-.4-1.7-2.9-.2-.4-1.8-2.8-.3-.4-1.9-2.7-.2-.3-2-2.6-.3-.4-2-2.3-.3-.5-2-2.2-.4-.4-2.1-2-.4-.4-2.1-1.9-.5-.4-2.1-1.7-.6-.4-2-1.5-.7-.4-2.1-1.3-.7-.4-.1 0-2-1.1-.7-.3-.2-.1-2.1-.8-.7-.3-.3-.1-2-.6-.8-.2-.4-.1-1.9-.4-.8-.1-.5-.1-1.9-.1-.8-.1-.7 0-1.8 .1-.8 0-.4 .1-2.2-1.9-.6-.4-4-2.9-.7-.4-4.1-2.6-.7-.4-4.3-2.3-.7-.3-4.4-2-.7-.3-4.6-1.7-.7-.3-4.7-1.4-.7-.2-4.8-1.1-.7-.2-4.8-.8-.8-.1-4.9-.4-.7-.1-4.9-.1-.8 0-4.8 .1-.8 .1-4.9 .4-.8 .1-4.8 .8-.7 .2-4.8 1.1-.7 .2-4.7 1.4-.7 .3-4.6 1.7-.7 .3-4.4 2-.7 .3-4.3 2.3-.7 .4-4.1 2.6-.7 .4-3.9 2.9-.7 .4-2.2 1.9-.5-.1-.7 0-1.8-.1-.8 0-.7 .1-1.9 .1-.7 .1-.6 .1-1.9 .4-.8 .2-.4 .1-2 .6-.7 .3-.3 .1-2.1 .8-.7 .3-.2 .1-2 1.1-.7 .4-.1 0-2.1 1.3-.6 .4-.1 0-2 1.5-.6 .4-2.1 1.7-.5 .4-2.1 1.9-.4 .4-2.1 2-.4 .4-2 2.2-.3 .5-2 2.3-.3 .4-1.9 2.6-.3 .3-1.9 2.7-.3 .4-1.8 2.8-.2 .4-1.7 2.9-.2 .4-1.7 3-.2 .4-1.5 3.1-.2 .4-1.5 3.2-.2 .3-1.3 3.3-.2 .4-1.3 3.3-.1 .4-1.2 3.3-.1 .4-1 3.4-.1 .4-1 3.4-.1 .4-.8 3.4-.1 .4-.6 3.4-.1 .4-.6 3.3 0 .5-.5 3.3 0 .4-.3 3.3 0 .5-.2 3.1 0 .6 0 3 0 .6 .1 3 .1 .5 .2 2.9 .1 .6 .4 2.8 .1 .6 .5 2.6 .2 .8 .6 2.4 .3 .8 .7 2.3 .3 .7 .1 .1 .9 2.1 .3 .8 .1 .1 1 2 .4 .7 .2 .2 1.1 1.8 .5 .6 .2 .4 1.3 1.5 .5 .6 .4 .4 1.3 1.4 .6 .5 .5 .4 1.4 1.1 .7 .5 .6 .4 1.5 .9 .7 .4 .7 .4 1.6 .7 .8 .3 .7 .2 1.7 .5 .8 .2 .8 .1 1.7 .3 .8 .1 .7 .1 1.9 0 .8 0 .6 0 1.9-.2 .8-.1 .5-.1 2-.4 .7-.1 .4-.2 2-.6 .8-.2 .3-.1 2-.9 .7-.3 .2-.1 2.1-1 .7-.4 .1-.1 2-1.2 .5-.3 1.1 1.3 .5 .6 3.4 3.6 .5 .5 3.6 3.4 .6 .5 3.7 3.1 .7 .4 3.9 2.9 .7 .4 4.1 2.6 .7 .4 4.3 2.3 .7 .3 4.4 2 .7 .3 4.6 1.7 .7 .3 4.7 1.4 .7 .2 4.8 1.1 .7 .2 4.8 .8 .8 .1 4.9 .4 .8 .1 4.8 .1 .8 0zM135.1 214.1l-4.8-.5-4.8-.8-4.7-1.1-4.7-1.4-4.5-1.7-4.4-2-4.3-2.3-4.1-2.6-4-2.8-3.8-3.1-3.5-3.3-3.3-3.5-3.1-3.8-2.8-3.9-2.6-4.2-2.3-4.3-2-4.4-1.7-4.5-1.4-4.7-1.1-4.7-.8-4.8-.5-4.8-.1-4.9 .1-4.9 .5-4.8 .8-4.8 1.1-4.7 1.4-4.7 1.7-4.5 2-4.4 2.3-4.3 2.6-4.1 2.8-4 3.1-3.8 3.3-3.5 3.5-3.3 3.8-3.1 4-2.8 4.1-2.6 4.3-2.3 4.4-2 4.5-1.7 4.7-1.4 4.7-1.1 4.8-.8 4.8-.5 4.9-.1 4.9 .1 4.8 .5 4.8 .8 4.7 1.1 4.7 1.4 4.5 1.7 4.4 2 4.3 2.3 4.2 2.6 3.9 2.8 3.8 3.1 3.5 3.3 3.3 3.5 3.1 3.8 2.8 4 2.6 4.1 2.3 4.3 2 4.4 1.7 4.5 1.4 4.7 1.1 4.7 .8 4.8 .5 4.8 .2 4.9-.2 4.9-.5 4.8-.8 4.8-1.1 4.7-1.4 4.7-1.7 4.5-2 4.4-2.3 4.3-2.6 4.2-2.8 3.9-3.1 3.8-3.3 3.5-3.5 3.3-3.8 3.1-3.9 2.8-4.2 2.6-4.3 2.3-4.4 2-4.5 1.7-4.7 1.4-4.7 1.1-4.8 .8-4.8 .5-4.9 .2zM53.1 189.5l-1.8-.3-1.7-.5-1.6-.7-1.6-1-1.4-1.1-1.4-1.4-1.2-1.5-1.2-1.8-1-1.9-.9-2.1-.8-2.3-.6-2.4-.5-2.6-.4-2.8-.3-2.8-.1-3 0-3.1 .2-3.2 .2-3.2 .5-3.3 .5-3.3 .7-3.4 .8-3.4 .9-3.4 1.1-3.4 1.1-3.4 1.3-3.3 1.4-3.3 1.5-3.2 1.5-3.1 1.7-3 1.7-3 1.8-2.8 1.9-2.6 1.9-2.5 2-2.4 2-2.2 2-2 2.1-1.9 2-1.6 2.1-1.5 .5-.3-1.6 2.2-.4 .7-2.6 4.1-.4 .7-2.3 4.3-.3 .7-2 4.4-.3 .7-1.7 4.6-.3 .7-1.4 4.7-.2 .7-1.1 4.8-.2 .7-.7 4.8-.2 .8-.4 4.9-.1 .8-.1 4.8 0 .8 .1 4.9 .1 .7 .4 4.9 .2 .8 .7 4.8 .2 .7 1.1 4.8 .2 .7 1.4 4.7 .3 .7 1.7 4.6 .3 .7 2 4.4 .3 .7 2.3 4.3 .4 .7 1.2 1.9-1.7 1.1-2.1 1-2 .9-2 .6-1.9 .4-1.9 .1zM223.1 189.4l-1.9-.4-2-.6-2-.9-2.1-1-1.7-1.1 1.2-1.9 .4-.7 2.3-4.3 .3-.7 2-4.4 .3-.7 1.7-4.6 .3-.7 1.4-4.7 .2-.7 1.1-4.8 .2-.7 .7-4.8 .2-.8 .4-4.9 .1-.7 .1-4.9 0-.8-.1-4.8-.1-.8-.4-4.9-.2-.8-.7-4.8-.2-.7-1.1-4.8-.2-.7-1.4-4.7-.3-.7-1.7-4.6-.3-.7-2-4.4-.3-.7-2.3-4.3-.4-.7-2.6-4.1-.4-.7-1.6-2.2 .5 .3 2.1 1.5 2 1.6 2.1 1.9 2 2 2 2.2 2 2.4 1.9 2.5 1.9 2.6 1.8 2.8 1.7 3 1.7 3 1.5 3.1 1.5 3.2 1.4 3.3 1.3 3.3 1.1 3.4 1.1 3.4 .9 3.4 .8 3.4 .7 3.4 .5 3.3 .5 3.3 .2 3.2 .2 3.2 0 3.1-.1 3-.3 2.8-.4 2.8-.5 2.6-.6 2.4-.8 2.3-.9 2.1-1 1.9-1.2 1.8-1.2 1.5-1.4 1.4-1.4 1.1-1.6 1-1.6 .7-1.7 .5-1.8 .3-1.9 0zM112.2 135.5l.7 0 .7-.1 .6-.2 .7-.2 .6-.2 .6-.3 .6-.3 .6-.4 .6-.4 .5-.4 .5-.5 .4-.5 .5-.5 .4-.6 .3-.5 .4-.6 .2-.7 .3-.6 .2-.7 .1-.6 .1-.7 .1-.7 0-.6 0-.7-.1-.7-.1-.7-.1-.6-.2-.7-.3-.6-.2-.6-.4-.6-.3-.6-.4-.6-.5-.5-.4-.5-.5-.5-.5-.4-.6-.4-.6-.3-.6-.4-.6-.2-.6-.3-.7-.2-.6-.1-.7-.2-.7 0-.7 0-.6 0-.7 0-.7 .2-.7 .1-.6 .2-.6 .3-.7 .2-.6 .4-.5 .3-.6 .4-.5 .4-.5 .5-.5 .5-.4 .5-.4 .6-.4 .6-.3 .6-.3 .6-.2 .6-.2 .7-.2 .6-.1 .7 0 .7-.1 .7 .1 .6 0 .7 .1 .7 .2 .6 .2 .7 .2 .6 .3 .7 .3 .6 .4 .5 .4 .6 .4 .5 .5 .5 .5 .5 .5 .4 .6 .4 .5 .4 .6 .3 .7 .3 .6 .2 .6 .2 .7 .2 .7 .1 .7 0 .6 0zM169.1 135.5l.7 0 .7-.1 .7-.2 .6-.2 .6-.2 .7-.3 .6-.3 .5-.4 .6-.4 .5-.4 .5-.5 .5-.5 .4-.5 .4-.6 .4-.5 .3-.6 .3-.7 .2-.6 .2-.7 .2-.6 .1-.7 0-.7 .1-.6-.1-.7 0-.7-.1-.7-.2-.6-.2-.7-.2-.6-.3-.6-.3-.6-.4-.6-.4-.6-.4-.5-.5-.5-.5-.5-.5-.4-.6-.4-.5-.3-.6-.4-.7-.2-.6-.3-.6-.2-.7-.1-.7-.2-.7 0-.6 0-.7 0-.7 0-.7 .2-.6 .1-.7 .2-.6 .3-.6 .2-.6 .4-.6 .3-.6 .4-.5 .4-.5 .5-.4 .5-.5 .5-.4 .6-.3 .6-.4 .6-.2 .6-.3 .6-.2 .7-.1 .6-.1 .7-.1 .7 0 .7 0 .6 .1 .7 .1 .7 .1 .6 .2 .7 .3 .6 .2 .7 .4 .6 .3 .5 .4 .6 .5 .5 .4 .5 .5 .5 .5 .4 .6 .4 .6 .4 .6 .3 .6 .3 .6 .2 .7 .2 .6 .2 .7 .1 .7 0 .7 0zM140.3 180.8l.4 0 .3-.1 .3 0 .3-.1 .3-.1 .3-.2 .3-.1 .3-.2 .2-.2 .3-.2 .2-.2 .2-.3 .2-.2 .2-.3 .2-.2 .1-.3 .2-.3 .1-.3 .1-.3 0-.3 .1-.4 0-.3 .1-.3 0-9.8 .2 0 1-.3 .9-.3 .9-.4 .9-.4 .9-.4 .8-.5 .8-.5 .7-.6 .7-.6 .6-.6 .5-.7 .5-.7 .5-.7 .3-.7 .3-.8 .3-.7 .2-.8 0-.8 .1-.7-.1-.8 0-.8-.2-.8-.3-.7-.3-.8-.3-.7-.5-.7-.5-.7-.5-.6-.6-.7-.7-.6-.7-.5-.8-.6-.8-.5-.9-.4-.9-.4-.9-.4-.9-.3-1-.3-1-.2-1.1-.2-1-.1-1.1-.1-1 0-1 0-1.1 .1-1 .1-1.1 .2-1 .2-1 .3-.9 .3-.9 .4-.9 .4-.9 .4-.8 .5-.8 .6-.7 .5-.7 .6-.6 .7-.5 .6-.5 .7-.5 .7-.3 .7-.3 .8-.3 .7-.2 .8 0 .8-.1 .8 .1 .7 0 .8 .2 .8 .3 .7 .3 .8 .3 .7 .5 .7 .5 .7 .5 .7 .6 .6 .7 .6 .7 .6 .8 .5 .8 .5 .9 .4 .9 .4 .9 .4 .9 .3 1 .3 .2 0 0 9.8 .1 .3 0 .3 .1 .4 0 .3 .1 .3 .1 .3 .2 .3 .1 .3 .2 .2 .2 .3 .2 .2 .2 .3 .2 .2 .3 .2 .3 .2 .2 .2 .3 .1 .3 .2 .3 .1 .3 .1 .3 0 .3 .1 .4 0 .3 0zM140.8 192.6l.3 0 1.6-.1 .4-.1 1.6-.2 .3 0 1.6-.3 .3-.1 1.6-.4 .3-.1 1.7-.5 .3-.1 1.6-.7 1.6-.7 .3-.1 1.6-.8 .3-.2 1.6-.9 .3-.2 1.6-1 1.6-1.1 .3-.2 .2-.2 .3-.3 .2-.2 .2-.2 .2-.3 .1-.3 .2-.3 .1-.3 .2-.3 0-.3 .1-.3 .1-.3 0-.3 0-.4 0-.3 0-.3-.1-.3-.1-.3 0-.3-.2-.4-.1-.3-.2-.2-.1-.3-.2-.3-.2-.2-.2-.3-.3-.2-.2-.2-.3-.2-.3-.1-.2-.2-.3-.1-.3-.2-.4 0-.3-.1-.3-.1-.3 0-.3 0-.4 0-.3 0-.3 .1-.3 .1-.3 0-.3 .2-.3 .1-.3 .2-.3 .1-1.6 1.2-1.4 .9-1.5 .8-1.3 .7-1.4 .6-1.3 .5-1.4 .4-1.3 .4-1.3 .2-1.3 .2-1.3 .1-1.4 0-1.3-.1-1.3-.2-1.3-.2-1.3-.4-1.4-.4-1.3-.5-1.4-.6-1.3-.7-1.5-.8-1.4-.9-1.6-1.2-.3-.1-.3-.2-.3-.1-.3-.2-.3 0-.3-.1-.3-.1-.3 0-.4 0-.3 0-.3 0-.3 .1-.3 .1-.4 0-.3 .2-.2 .1-.3 .2-.3 .1-.3 .2-.2 .2-.3 .2-.2 .3-.2 .2-.2 .3-.1 .3-.2 .2-.1 .3-.1 .4-.1 .3-.1 .3-.1 .3 0 .3 0 .3 0 .4 0 .3 .1 .3 .1 .3 .1 .3 .1 .3 .1 .3 .2 .3 .1 .3 .2 .3 .2 .2 .2 .2 .3 .3 .2 .2 .3 .2 1.6 1.1 1.6 1 .3 .2 1.6 .9 .3 .2 1.6 .8 .3 .1 1.6 .7 1.6 .7 .3 .1 1.7 .5 .3 .1 1.6 .4 .3 .1 1.6 .3 .3 0 1.6 .2 .4 .1 1.6 .1 .3 0z" fill="#3a2718"/>',
    balloon: '<circle cx="140" cy="140" r="136" fill="#cdbe96"/><circle cx="140" cy="140" r="127.6" fill="#f9ecc9"/><path d="M140 40c-48 0-80 34-80 76 0 34 26 58 50 84h60c24-26 50-50 50-84 0-42-32-76-80-76z" fill="#f99963"/><path d="M140 40c-20 4-34 40-34 76 0 34 10 58 18 84h32c8-26 18-50 18-84 0-36-14-72-34-76z" fill="#f9ecc9"/><path d="M140 40c-6 6-10 40-10 76 0 34 3 58 4 84h12c1-26 4-50 4-84 0-36-4-70-10-76z" fill="#f99963"/><path d="M140 40c-48 0-80 34-80 76 0 34 26 58 50 84h60c24-26 50-50 50-84 0-42-32-76-80-76z" fill="none" stroke="#3a2718" stroke-width="13" stroke-linejoin="round"/><path d="M114 204l6 22M166 204l-6 22" stroke="#3a2718" stroke-width="9" stroke-linecap="round"/><rect x="112" y="222" width="56" height="30" rx="7" fill="#e8c87a" stroke="#3a2718" stroke-width="10" stroke-linejoin="round"/>'
  });
  const badge = (color, inner) => svg("0 0 46 40", '<circle cx="23" cy="20" r="18" fill="' + color + '"' + JOINED + "/>" + inner);

  const ADVENTURES = Object.freeze({
    /** Bone Meadow: a sunny field with flowers. */
    meadow: Object.freeze({
      goal: badge("#fff", use("dg-bone", 6, 12, 34, 16)),
      back: hillsBehind(10) + tree(-262, 170, 1) + tree(268, 172, 1.1) + tree(-420, 168, 0.9) + tree(440, 168, 0.95) + roundBush(-190, 168, 0.8) + roundBush(330, 170, 1) + roundBush(170, 168, 0.7) +
        ground(168, "#b9dd82") + field(208, "Q-900 196 -300 205T420 202T1600 208", "#a9d271") +
        flowers([-236, -186, -154, -96, -64, -8, 24, 84, 118, 186, 232, 300, -300, 380, -380].map((x, i) => [x, 178 + (i * 7) % 16])) + tufts([-210, -122, -34, 56, 156, 210, -330, 340].map((x, i) => [x, 200 - (i * 5) % 12]), "#6fae55") +
        flowers([[-168, 244], [160, 242]]) + tufts([[-196, 256], [190, 256]], "#7fb04c") +
        beside(flowers([[-152, 300], [176, 286], [-188, 372], [150, 396]]) + tufts([[-180, 330], [168, 346], [-156, 420], [188, 440]], "#7fb04c")),
      /** The wooden tray the found bones hang on, with room for `n`: each has 50, from the middle out. Its ropes go up behind the sign. */
      tray(n) {
        const half = n * 25;
        return '<path d="M' + (14 - half) + " 4V-100M" + (half - 14) + ' 4V-100" stroke="' + INK + '" stroke-width="2"/><rect x="' + (-half - 6) + '" y="4" width="' + (2 * half + 12) + '" height="42" rx="12" fill="#a9784f" stroke="' + INK + '" stroke-width="2.5"/>';
      },
      /** The left edge of each found bone's place on that tray. */
      slotX: (i, n) => 4 - n * 25 + i * 50
    }),

    /** Splash Pond. `shore` is where the far bank begins (POND_SHORE in app.js), where the water ends. */
    pond: Object.freeze({
      goal: badge("#8fd0f5", use("dg-piece-duck", 10, 10, 26, 22)),
      back: hillsBehind(16) + tree(-330, 160, 1) + tree(-236, 158, 0.8) + tree(60, 158, 0.75) + tree(330, 160, 1) + tree(760, 160, 1) + tree(1150, 160, 1.1) + roundBush(-150, 160, 0.8) + roundBush(160, 160, 0.9) + roundBush(420, 160, 1) + roundBush(920, 162, 1) +
        '<rect x="' + LEFT + '" y="156" width="' + (RIGHT - LEFT) + '" height="12" fill="' + GRASS + '"/><rect x="' + LEFT + '" y="163" width="' + (RIGHT - LEFT) + '" height="2" fill="' + INK + '"/>',
      /** The far bank, sand from its edge down to the window's foot. */
      bank: (shore) => '<path d="M' + shore + " " + DOWN + "V196Q" + (shore + 10) + " 182 " + (shore + 40) + " 180H" + RIGHT + "V" + DOWN + 'Z" class="pond-shore"/>',
      /** The water under the strip, in front of every swimmer: they are far behind the keys. The lilies slide by on each stroke. */
      front: (shore) => '<rect x="' + LEFT + '" y="238" width="' + (shore - LEFT) + '" height="' + (DOWN - 238) + '" class="pond-water"/>' +
        waves([[-120, 250], [60, 248], [300, 254], [430, 246]], 46) + lily(-208, 256, 0.9, true) + lily(178, 250, 0.6) + lily(214, 260, 0.9) + lily(360, 262, 0.9, true) + lily(520, 254, 0.7) +
        beside(lily(-206, 330, 1.1) + lily(206, 356, 1.1, true) + lily(-200, 424, 0.9, true) + lily(212, 444, 0.9) + waves([[-236, 384], [184, 300], [186, 500], [-232, 490]], 46))
    }),

    /** The empty doghouse: a yard of sand with a fence behind it. */
    doghouse: Object.freeze({
      goal: badge("#cfe8b8", '<path d="M14 20v10h18V20" fill="#f6d365"' + JOINED + '/><path d="M10 21L23 9l13 12z" fill="#c8483c"' + JOINED + '/><path d="M20 30v-5a3 3 0 016 0v5z" fill="' + INK + '"/>'),
      back: hillsBehind(16) + tree(-300, 178, 1.1) + tree(290, 178, 1.15) + tree(-460, 176, 1) + tree(470, 176, 1) + ground(172, GRASS) + longFence(184) +
        flowers([-230, -206, 196, 222, 300, -330].map((x, i) => [x, 188 + (i % 3) * 3])) +
        field(216, "Q-400 214 -170 208Q0 200 165 208Q400 214 1600 216", "#ecd6a8", ' stroke="#b99a5f" stroke-width="2.5"') +
        stones([[-176, 250], [172, 246], [-196, 260]]) + beside(stones([[-180, 300], [176, 320], [-162, 350], [158, 384], [-186, 410], [190, 440]]))
    }),

    /** The Picnic: the lawn by the park's hedge, and a blanket as big as the window. */
    picnic: Object.freeze({
      goal: badge("#fff", use("dg-picnic-watermelon", 9, 11, 28, 18)),
      back: hillsBehind(14) + tree(-292, 176, 1.15) + tree(292, 176, 1.2) + tree(-440, 172, 1) + tree(450, 172, 1) + longHedge(170) + ground(172, GRASS) +
        flowers([-230, -204, 206, 232, 330, -340].map((x, i) => [x, 186 + (i % 3) * 8])),
      blanket: blanket()
    }),

    /** Kite Hill. The climb is steeper than the website's, where the strip has no room over it: 9 a step, not 8. */
    hill: Object.freeze({
      goal: badge("#bfe3f8", use("dg-piece-kite", 14, 6, 18, 27)),
      stepY: 9,
      back: hillsBehind(30) + tree(-260, 206, 0.7) + tree(-420, 206, 0.8) + roundBush(-206, 206, 0.6) + field(206, "Q-900 198 -300 204T420 204T1600 206", GRASS),
      /** The hill itself: `steps` is the climb, from the ground at y = `foot` up to the flat top at y = `top`, and the far side rolls down from there. */
      slope: (steps, foot, top) => "M" + LEFT + " " + DOWN + "V" + foot + steps + "C300 " + (top + 10) + " 330 " + foot + " 520 " + foot + "H" + RIGHT + "V" + DOWN + "Z",
      /** The kite on its pole, beside the place at the top where the dog ends, and flowers on the slope. The kite sways about its own foot, so it is in a group of its own. */
      kite: (top) => '<rect x="193" y="40" width="5" height="' + (top - 40) + '" fill="' + TRUNK + '" stroke="' + INK + '" stroke-width="1.5"/>' +
        flowers([[0, 214], [80, 210], [160, 206]]) + tufts([[-30, 226], [50, 208], [130, 190]], "#4f9d52") +
        '<g transform="translate(176 4)"><use href="#dg-piece-kite" class="kite" width="36" height="54"/></g>'
    })
  });

  /** Small stones in the sand at these points. */
  function stones(points) {
    return points.map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#cdae74"/><circle cx="' + (x + 9) + '" cy="' + (y + 4) + '" r="1.8" fill="#cdae74"/>').join("");
  }

  /** The checked blanket, from behind the basket to the window's foot: its sides and its lines run apart as it comes nearer. */
  function blanket() {
    const back = 192, foot = back + 1000, half = 130, mid = 34, spread = 1.9;
    let lines = "";
    for (let y = back + 16, step = 18; y < 900; y += step, step += 6) { const w = half + (y - back) * spread; lines += "M" + (mid - w) + " " + y + "H" + (mid + w); }
    for (let i = 1; i < 8; i++) { const x = mid - half + i * half / 4; lines += "M" + x + " " + back + "L" + (x + (x - mid) * 14.6) + " " + foot; }
    const end = half + 1000 * spread;
    return '<path d="M' + (mid - half) + " " + back + "H" + (mid + half) + "L" + (mid + end) + " " + foot + "H" + (mid - end) + 'Z" class="picnic-blanket"/><path d="' + lines + '" class="picnic-check"/>';
  }

  // ---------- Word problems, "Movie night" (Issue #286, plans/286-words-squares.md) ----------
  /**
   * A bed sheet hangs outdoors at the end of the day with the story on it, as at a movie in the park. Leo and his friends sit in front of
   * it on one big blanket, and the child sits right behind them: the near half of the same blanket is where the number sentence is laid,
   * out of cushions. It is the drawing the owner picked (plans/286-three-games/round2/boards/words-b.cjs), with its names for things.
   *
   * Four places. A story has its own, always the same one (look.js), and in each the movie is a little different:
   *
   *                what holds the sheet      the blanket   Pickle eats out of, and   on Leo's head     after a right answer
   *                                                        then has on his head
   *   park         two trees                 purple        the striped tub           a popcorn         the whole gang comes running
   *   garden       the gutter of a house     peach         a flower pot              a straw hat       Leo rides in the wheelbarrow
   *   school yard  two giant pencils         pale blue     a backpack                a paper plane     Leo rides the spring dinosaur
   *   beach        two surfboards            sea green     a pail                    a gull            the wind takes the umbrella, with Leo
   *
   * While a child works there are Leo and two friends, and they sit still. When the sentence is built he looks back over his shoulder.
   * After a miss he comes and sits with the child. Nothing is in a picture that a story of that place counts (DRAWN, below).
   *
   * Nothing here has a style or an id. Leo's shapes have dogMarkup's classes (app.js), so his coat is the child's: the holder has
   * data-coat. What he has grown into is drawn, or not.
   */
  const MOVIE = (() => {
    const n = (v) => (typeof v === "number" ? String(Math.round(v * 100) / 100) : v);
    const GREEN = "#16733d", BLUE = "#2c5ba6", COAT = "coat", COAT_D = "coat-d", COAT_L = "coat-l";
    /** A fill, or the class that has the child's dog's own color. */
    const filled = (c) => (c.startsWith("coat") ? ' class="' + c + '"' : ' fill="' + c + '"');
    const INKED = (w) => ' stroke="' + INK + '" stroke-width="' + n(w) + '" stroke-linejoin="round"';
    // In a small window with large text a strip of the picture can have no room at all. Then it has no height, and not one under nothing.
    const rect = (x, y, w, h, fill, more = "") => '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(Math.max(0, w)) + '" height="' + n(Math.max(0, h)) + '"' + filled(fill) + more + "/>";
    const circle = (x, y, r, fill, more = "") => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '"' + filled(fill) + more + "/>";
    const p = (d, fill, more = "") => '<path d="' + d + '"' + filled(fill) + more + "/>";
    const line = (path, color, w) => '<path d="' + path + '" fill="none"' + (color === COAT ? ' class="coat-s"' : ' stroke="' + color + '"') + ' stroke-width="' + n(w) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    const at = (x, y, k, inner, turn = 0) => '<g transform="translate(' + n(x) + " " + n(y) + ")" + (turn ? " rotate(" + turn + ")" : "") + " scale(" + n(k) + ')">' + inner + "</g>";
    const oval = (x, y, rx, ry, fill, more = "") => '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '"' + filled(fill) + more + "/>";
    /** The same random numbers each time: const r = rngOf(7); r() is from 0 to 1. */
    const rngOf = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    /** The look's two lines of hills, their foot on `foot`, `k` times their size (1 is 140 tall). */
    const hillsOf = (W, foot, k, far, near, dx = 0) => {
      let a = "M0 140V90", b = "M0 140V106";
      for (let x = 0; x < (W + dx) / k + 640; x += 640) {
        a += "Q" + (x + 80) + " 10 " + (x + 160) + " 70T" + (x + 320) + " 60T" + (x + 480) + " 70T" + (x + 640) + " 90";
        b += "Q" + (x + 110) + " 58 " + (x + 220) + " 100T" + (x + 430) + " 96T" + (x + 640) + " 106";
      }
      return '<g transform="translate(' + n(-dx) + " " + n(foot - 140 * k) + ") scale(" + n(k) + ')">' + p(a + "V140Z", far) + p(b + "V140Z", near) + "</g>";
    };
    /** The grass's round edge over what is above it. */
    const scallops = (W, y, s, color) => p("M0 " + n(y + s) + ("q" + n(s / 2) + " " + n(-s * 0.95) + " " + n(s) + " 0").repeat(Math.ceil(W / s)) + "Z", color) + rect(0, y + s - 0.5, W, 4, color);
    const bladesOf = (points, color, k) => line(points.map(([x, y]) => "M" + n(x) + " " + n(y) + "q" + n(-k) + " " + n(-7 * k) + " " + n(-5 * k) + " " + n(-10 * k) + "M" + n(x) + " " + n(y) + "v" + n(-12 * k) + "M" + n(x) + " " + n(y) + "q" + n(k) + " " + n(-7 * k) + " " + n(5 * k) + " " + n(-10 * k)).join(""), color, 2.2 * k);
    const blossoms = (points, k) => points.map(([x, y], i) => line("M" + n(x) + " " + n(y) + "v" + n(9 * k), TREE, 2 * k) + circle(x, y, 4 * k, [YELLOW, "#ffffff", "#f29ab5", "#e8743b"][i % 4], INKED(k))).join("");

    // ---------- The dogs ----------
    /** A friend of Leo's as the app draws him (`symbols` is dog-art.js's), his feet's middle at [0, 0], `w` wide. He looks to the left. */
    const friendOf = (symbols, who, w) => {
      const drawn = new RegExp('<symbol id="dg-friend-' + who + '" viewBox="([^"]+)"[^>]*>([\\s\\S]*?)</symbol>').exec(symbols);
      return '<svg x="' + n(-w / 2) + '" y="' + n(-w * 0.9) + '" width="' + n(w) + '" height="' + n(w * 0.9) + '" viewBox="' + drawn[1] + '" overflow="visible">' + drawn[2] + "</svg>";
    };
    /** Where a friend's head is in that drawing, for the one who has something on it. */
    const HEADS = { pickle: [11.2, 17.2], mabel: [13.6, 11.2], juniper: [12.8, 13.2] };
    /** Who comes in another's place where the child's own dog has that one's name: somebody this place has not got yet. */
    const INSTEAD = { park: "mabel", garden: "juniper", yard: "juniper", beach: "juniper" };
    /** The one at the popcorn: his coat, its darker parts, and his nose. */
    const FUR = { pickle: ["#8a5a36", "#5a3a24", "#b07a4a"], mabel: ["#f1e3c4", "#8a5a33", "#fffaf0"], juniper: ["#c8622e", "#a24e22", "#f3d2b0"] };
    /** What Leo has grown into, from behind: the bandana hangs down his back, with its star. All in units of a Leo 80 wide, his feet at [0, 0]. */
    const star = (x, y, k) => at(x, y, k, p("M0 -6l1.900 4 4.400 .500 -3.300 3 .900 4.300 -3.900 -2.200 -3.900 2.200 .900 -4.300 -3.300 -3 4.400 -.500z", YELLOW, INKED(1)));
    const onHisBack = (level) => (level > 1 ? p("M-17 -46H17L0 -20Z", BLUE, INKED(1.2)) : "") + (level > 2 ? star(0, -36, 1.15) : "");
    const crownOn = (level, x, y, worn = 0) => (level > 3 ? at(x, y + worn * 4, 1.27 - worn * 0.35, p("M-10 -14l-1 -13 6 6 5 -9 5 9 6 -6 -1 13z", YELLOW, INKED(1.2))) : "");
    /**
     * Leo from his side, as dogMarkup draws him (app.js): his feet's middle at [x, foot], `w` wide. o.smile shuts his eye and he smiles.
     * o.head turns his head by that many degrees (minus is up), o.legs is four angles for a hop, o.sit sits him down, o.tail lifts his tail.
     */
    const leoOf = (level) => (x, foot, w, o = {}) => {
      const k = w / 100, legs = o.legs || [0, 0, 0, 0], leg = (lx, ly, h, fill, deg) => rect(lx, ly, 9, h, fill, ' rx="4"' + (deg ? ' transform="rotate(' + deg + " " + (lx + 4.5) + " " + (ly + 3) + ')"' : ""));
      const head = '<g transform="rotate(' + (o.head || 0) + ' 66 34)">' + rect(60, 33, 16, 6, YELLOW, ' rx="3"') + circle(68, 41, 2.6, BLUE) + circle(76, 25, 15, COAT) + oval(86, 31, 9, 6, COAT_L) + circle(92, 29, 3, "#3a2718") +
        (o.smile ? line("M75 22q4-5 8 0", "#3a2718", 2) : circle(79, 21, 2.6, "#3a2718")) + p("M68 12q-13 4-9 24q7 1 11-6z", COAT_D) +
        (level > 1 ? p("M58 35L79 35L68 53Z", BLUE, INKED(1)) : "") + (level > 2 ? star(68, 43.5, 1) : "") + (level > 3 ? p("M66 11l-1-13 6 6 5-9 5 9 6-6-1 13z", YELLOW, INKED(1.2)) : "") + "</g>";
      const body = o.sit
        ? line("M20 62Q2 62 4 48", COAT, 6) + leg(58, 44, 24, COAT_D, 0) + oval(36, 52, 19, 16, COAT) + oval(50, 42, 20, 15, COAT, ' transform="rotate(-38 50 42)"') + oval(59, 46, 8, 12, COAT_L, ' transform="rotate(-14 59 46)"') + leg(64, 44, 24, COAT, 0) + rect(28, 60, 26, 8, COAT_D, ' rx="4"')
        : line(o.tail ? "M22 34Q4 24 12 6" : "M22 32Q6 28 8 13", COAT, 6) + leg(28, 46, 22, COAT_D, legs[0]) + leg(58, 46, 22, COAT_D, legs[1]) + oval(48, 40, 27, 15, COAT) + oval(50, 46, 16, 7, COAT_L) + leg(37, 48, 20, COAT, legs[2]) + leg(67, 48, 20, COAT, legs[3]);
      return '<g transform="translate(' + n(x) + " " + n(foot) + ") scale(" + n(k) + ') translate(-50 -68)">' + body + head + "</g>";
    };

    /**
     * The light of each place. `cloth` is the blanket under the words. It is pale enough for the green words to be read on it (over 4.5 to
     * 1), and `band` is its border. `spot` is an empty place on it. `shade` is what a dog throws on the cloth and `turf` what it throws on
     * the ground. `blade` is the near edge of the ground, and `lawn` what the place has under the blanket: grass, the court, or sand. A used
     * tile's dashes are 3 to 1 or more on all four. `light` is the nearest to the top of its sky of the four lights the app has behind the page.
     */
    const PLACES = Object.freeze({
      park: { light: "dusk", sky: ["#c9b4f0", "#ffd3ab"], far: "#ecc6bb", near: "#bccd90", lawn: "#93c275", turf: "#7fb262", blade: "#6ba35a", hedge: "#6aa35e", cloth: "#eee5fb", band: "#bb9fe6", thin: "#d3c0f0", shade: "#d0bdec", spot: "#dccdf3" },
      garden: { light: "noon", sky: ["#93a9e6", "#fbd0b4"], far: "#b9b4d8", near: "#93b79c", lawn: "#8dbb76", turf: "#78a963", blade: "#659a57", hedge: "#5f9a62", cloth: "#fde6d7", band: "#f2a78a", thin: "#f6c3ab", shade: "#f0c3ab", spot: "#f8cfb9" },
      yard: { light: "noon", sky: ["#86b1ef", "#f0d3ea"], far: "#c9cfa0", near: "#a9c487", lawn: "#dcab90", turf: "#c99377", blade: "#8cb56c", hedge: "#7dac66", cloth: "#e3edfc", band: "#8fb2e8", thin: "#bdd3f5", shade: "#c2d5f2", spot: "#cfe0f8" },
      beach: { light: "evening", sky: ["#f2a0a6", "#ffe0ad"], far: "#c9a9bd", near: "#83bccb", lawn: "#f1dba9", turf: "#dfc289", blade: "#dfc189", hedge: "#bcc77f", cloth: "#dcf3ee", band: "#72c0b7", thin: "#a8dcd4", shade: "#b1dbd4", spot: "#c3e7e0" }
    });

    /**
     * What there is to see in each place, so that no story gets a picture with a thing it counts (tests/look-words.test.js holds the two
     * lists against each other). `always` is in every form of the place, and the other names are the forms `plain` can take away. Leo is
     * never counted, and neither is the star on his bandana, which is how far he has grown. Draw something new, and write it here.
     */
    const DRAWN = Object.freeze({
      all: { always: ["blanket", "sheet", "peg", "light", "popcorn", "stripe"], friends: ["dog", "fox"] },
      park: { always: ["tub", "hill", "flower"], trees: ["tree"] },
      garden: { always: ["house", "roof", "tile", "chimney", "moon", "cat", "hedge", "pot", "wheelbarrow", "wheel", "hat"], flowers: ["flower", "rose"] },
      yard: { always: ["pencil", "tree", "dinosaur", "spring", "backpack", "bag", "plane", "sun", "square"], crayons: ["crayon"], tower: ["tower", "clock"] },
      beach: { always: ["surfboard", "board", "lighthouse", "lamp", "cliff", "sea", "wave", "gull", "bird", "umbrella", "ring", "pail", "castle", "flag", "paw"] }
    });

    /**
     * One picture. `L` is movieSizes' (look.js).
     *   place, step   as there
     *   plain    "" or which plain form of the place it is, for a story that counts what the place is made of: "flowers" (a garden that is
     *            only green), "crayons" (a hedge for the yard's fence of pencils), "tower" (no tower over the yard), "trees" (a park with two posts)
     *   alone    whether Leo is alone, for a story with a number of dogs in it
     *   level    what he has grown into, 1 to 4, and `name`, his own
     *   symbols  dog-art.js's drawings, for the friends
     * Returns { svg, sky, to, light, spot }: the drawing in the page's own px, the sky's two colors and how far down the second is, the light, and an empty place's color.
     */
    function movie(L, { place, step, plain = "", alone = false, level = 1, name = "", symbols }) {
      const pad = L.pad, e = pad ? 3 : 2, u = L.u, G = L.trees, side = L.side, M = L.M, T = PLACES[place], d = { top: L.sky }, page = { h: L.page }, right = step === "right", wideStage = side && !pad, leoStands = leoOf(level);
      const called = name.toLowerCase(), as = (who) => (who === called ? INSTEAD[place] : who), fur = FUR[as("pickle")];
      // ---------- The bed sheet ----------
      // Cloth, not a sign: it hangs from five pegs and sags between them, its sides blow a little, its foot is a wave, and an
      // old blue stripe runs along its hem. The folds are only at the sides and under the pegs, where there are no words.
      const sw = L.x1 - L.x0, sh = L.foot - L.top;
      const ropeY = (t) => L.top + 4 * t * (1 - t) * 6 * u;
      const pegs = [0.015, 0.26, 0.51, 0.75, 0.985].map((t) => [L.x0 + sw * t, ropeY(t)]);
      const wave = (up, inset = 0) => { // The sheet's foot, from right to left, `up` px over its edge.
        const a = L.x0 + inset, b = L.x1 - inset, w = b - a, y = L.foot - up;
        return [b, y - 4 * u, "C" + [b - w * 0.1, y + 9 * u, b - w * 0.17, y + 9 * u, b - w * 0.26, y].map(n).join(" ") + "S" + [b - w * 0.43, y - 8 * u, b - w * 0.52, y + 1 * u].map(n).join(" ") + "S" + [b - w * 0.7, y + 10 * u, b - w * 0.78, y + 1 * u].map(n).join(" ") + "S" + [a + w * 0.07, y - 6 * u, a, y + 5 * u].map(n).join(" ")];
      };
      const sheet = () => {
        let top = "M" + n(pegs[0][0] - 4 * u) + " " + n(pegs[0][1] - 1);
        pegs.slice(1).forEach(([x, y], i) => { const [px, py] = pegs[i], sag = (10 + (i % 2) * 2) * u; top += "Q" + n((px + x) / 2) + " " + n((py + y) / 2 + sag * 1.7) + " " + n(x + (i === 3 ? 4 * u : 0)) + " " + n(y - 1); });
        const [fx, fy, foot] = wave(0), hem = wave(7 * u, 3), s1 = wave(12.5 * u, 3), s2 = wave(16.5 * u, 3);
        const body = top + "C" + [L.x1 - 5 * u, L.top + sh * 0.3, L.x1 + 5 * u, L.top + sh * 0.66, fx, fy].map(n).join(" ") + foot + "C" + [L.x0 - 6 * u, L.top + sh * 0.6, L.x0 + 6 * u, L.top + sh * 0.34, pegs[0][0] - 4 * u, pegs[0][1] - 1].map(n).join(" ") + "Z";
        const fold = (x, y, dx, h, w) => p("M" + n(x) + " " + n(y) + "q" + [dx * 0.3 + w, h * 0.5, dx + w * 0.4, h].map(n).join(" ") + "q" + [-w * 0.9 - dx * 0.2, -h * 0.4, -dx - w * 0.4, -h].map(n).join(" ") + "Z", "#efe6d3");
        const folds = fold(L.x0 + 3 * u, L.top + 8 * u, 5 * u, sh * 0.6, 6 * u) + fold(L.x1 - 4 * u, L.top + 10 * u, -5 * u, sh * 0.62, -6 * u) +
          pegs.slice(1, 4).map(([x, y], i) => fold(x - 1, y + 3, [-7, 5, 8][i] * u, [17, 15, 18][i] * u, [-4, 4, 4][i] * u)).join("");
        return p(body, "#fffaf0", INKED(e + 0.5)) + folds + line("M" + n(hem[0]) + " " + n(hem[1]) + hem[2], "#ddd2bd", 1.2 * u) + line("M" + n(s1[0]) + " " + n(s1[1]) + s1[2], "#a9c0ea", 2 * u) + line("M" + n(s2[0]) + " " + n(s2[1]) + s2[2], "#a9c0ea", 1 * u);
      };
      const rope = (xa, ya, xb, yb) => line("M" + n(xa) + " " + n(ya) + "L" + n(pegs[0][0]) + " " + n(pegs[0][1]) + "Q" + n((L.x0 + L.x1) / 2) + " " + n(L.top + 12 * u) + " " + n(pegs[4][0]) + " " + n(pegs[4][1]) + "L" + n(xb) + " " + n(yb), INK, 1.6 * u);
      const pins = () => pegs.map(([x, y], i) => at(x, y, u, rect(-3, -8, 6, 17, "#e2b27a", ' rx="2"' + INKED(1.4)) + line("M-3 -1H3", INK, 1.2), [-7, 4, -3, 6, 8][i])).join("");

      // ---------- The friends who sit with their backs to us, in the same simple shapes as Leo. Each stands on [0, 0] and is about 80 wide ----------
      const feet = (c, x = 18) => rect(-x - 9, -9, 18, 9, c, ' rx="4.5"') + rect(x - 9, -9, 18, 9, c, ' rx="4.5"');
      const collar = (c, y, w = 28) => rect(-w / 2, y, w, 7, c, ' rx="3.5"');
      const BEHIND = {
        // Juniper: orange, pointed ears, cream cheeks, and a great tail that stands up at her side.
        juniper: () => p("M-21 0Q-27 0 -27 -6Q-30 -30 -15 -46H15Q30 -30 27 -6Q27 0 21 0Z", "#c8622e") + feet("#a24e22", 16) + p("M-12 -49Q-25 -47 -23 -56Q-29 -58 -20 -70H20Q29 -58 23 -56Q25 -47 12 -49Z", "#f3d2b0") +
          p("M-19 -66Q-23 -92 -18 -98Q-6 -92 -2 -78Z", "#c8622e") + p("M19 -66Q23 -92 18 -98Q6 -92 2 -78Z", "#c8622e") + p("M-17 -74Q-19 -88 -16.500 -91Q-11 -88 -9 -81Z", "#a24e22") + p("M17 -74Q19 -88 16.500 -91Q11 -88 9 -81Z", "#a24e22") + circle(0, -64, 18.5, "#c8622e") + collar(GREEN, -49, 28) +
          p("M4 -3Q34 4 40 -20Q43 -38 29 -47Q30 -36 20 -28Q6 -20 4 -3Z", "#dd7a42") + p("M29 -47Q43 -38 40 -20Q33 -22 27.500 -33Q30 -39 29 -47Z", "#f3d2b0"),
        // Pepper: white with black spots, small, one black ear up and one that tips over.
        pepper: () => line("M18 -8Q36 -12 34 -28", "#ece6d9", 7) + p("M-23 0Q-29 -27 -14 -42H14Q29 -27 23 0Z", "#ece6d9") + circle(10, -26, 8, "#2b2520") + oval(-13, -13, 6, 5, "#2b2520") + feet("#d4ccbc", 15) + collar(BLUE, -47, 26) +
          p("M-17 -68Q-22 -88 -14 -93Q-4 -87 -2 -76Z", "#ece6d9") + p("M17 -68Q22 -86 18 -95Q6 -90 3 -76Z", "#2b2520") + p("M-17.500 -86Q-14 -93 -14 -93Q-7 -90 -4 -82Q-10 -80 -17.500 -86Z", "#d4ccbc") + circle(0, -62, 18, "#ece6d9") + p("M2 -80Q18 -78 18 -62Q8 -60 4 -68Z", "#2b2520"),
        // Biscuit: all curls, with a puff on his head, at his ears and at the end of his tail.
        biscuit: () => line("M17 -10Q32 -12 33 -24", "#d9a763", 6) + circle(34, -29, 8.5, "#ecc78f") + [[-17, -12, 12], [17, -12, 12], [-15, -30, 12], [15, -30, 12], [0, -40, 12]].map(([x, y, r]) => circle(x, y, r, "#d9a763")).join("") + rect(-18, -38, 36, 36, "#d9a763", ' rx="12"') + feet("#c48f4f", 15) + collar(GREEN, -50, 28) +
          circle(-18, -60, 9.5, "#c48f4f") + circle(18, -60, 9.5, "#c48f4f") + circle(0, -64, 17.5, "#d9a763") + circle(-9, -78, 8.5, "#d9a763") + circle(9, -78, 8.5, "#d9a763") + circle(0, -82, 9, "#d9a763"),
        // Mabel: cream, long brown ears, and a tail of curls with a brown end.
        mabel: () => [[24, -12, 9], [32, -20, 8], [33, -31, 6.5]].map(([x, y, r]) => circle(x, y, r, "#f1e3c4")).join("") + circle(33, -37, 4.5, "#8a5a33") + p("M-24 0Q-30 -28 -15 -44H15Q30 -28 24 0Z", "#f1e3c4") + feet("#d9c9a4", 16) + collar("#b42318", -49, 28) +
          circle(0, -64, 18.5, "#f1e3c4") + p("M-11 -80Q-30 -78 -26 -50Q-17 -47 -13 -57Q-14 -70 -11 -80Z", "#8a5a33") + p("M11 -80Q30 -78 26 -50Q17 -47 13 -57Q14 -70 11 -80Z", "#8a5a33")
      };
      const behind = (who, x, foot, w, turn = 0) => at(x, foot, w / 80, BEHIND[as(who)](), turn);

      // ---------- Popcorn, and Pickle, who is here for the popcorn ----------
      /** A piece of popcorn, about 2 r across: puffs of different sizes in one ink edge, with a crease where two of them meet. */
      const corn = (x, y, r, turn = 0) => {
        const puffs = [[-4.2, -1.2, 4.4], [0.6, -5, 4.7], [5.2, -0.8, 4], [2.4, 4.2, 4.1], [-3, 4.4, 3.2]], all = (fill, more) => puffs.map(([a, b, c]) => circle(a, b, c, fill, more)).join("");
        return at(x, y, r / 8.5, all("#fff7dd", INKED(2.8)) + all("#fff7dd", "") + line("M-2.800 -4.200L-1.200 -1.600M4.600 2.200L2 1.200M-1.400 5.200L-1 3", "#e2b872", 1.6), turn);
      };
      /** A striped paper tub, open side up, its foot's middle on [0, 0]: 44 wide at the top, 50 tall. */
      const tub = () => p("M-16 0L-22 -50H22L16 0Q0 4 -16 0Z", "#fff") + p("M-16 0L-22 -50H-13.500L-9.800 1.600ZM-3.500 2L-4.800 -50H4.800L3.500 2ZM9.800 1.600L13.500 -50H22L16 0Z", "#e0705a") + p("M-16 0L-22 -50H22L16 0Q0 4 -16 0Z", "none", INKED(2));
      /** A flower pot of clay, as large as the tub, for the garden. */
      const pot = () => p("M-15 0L-20 -38H20L15 0Q0 4 -15 0Z", "#cf7a52", INKED(2)) + p("M-23 -50H23L21.500 -37H-21.500Z", "#dd8a60", INKED(2));
      /** A school backpack for the yard, its lid up. It is the size of the tub too, with a loose strap. */
      const backpack = () => line("M18 -42Q33 -38 29 -20Q27 -8 19 -8", "#8f3f33", 4.5) + p("M-19 -44Q-21 -66 0 -67Q21 -66 19 -44Z", "#b94f3f", INKED(2)) + p("M-18 0Q-24 -6 -23 -24Q-24 -42 -20 -50H20Q24 -42 23 -24Q24 -6 18 0Q0 4 -18 0Z", "#dd6a55", INKED(2)) +
        p("M-14.500 -4Q-16 -14 -14 -25H14Q16 -14 14.500 -4Q0 -1 -14.500 -4Z", "#f0a08d", INKED(1.6)) + line("M-14 -18Q0 -15 14 -18", "#8f3f33", 1.6) + line("M4 -17V-12", INK, 2.4);
      /** A pail for the beach, with its handle down at its side. */
      const pail = () => line("M-20 -44Q-31 -20 -8 -14Q14 -12 20 -44", "#e9edf2", 5.4) + line("M-20 -44Q-31 -20 -8 -14Q14 -12 20 -44", "#8f98a5", 2) + p("M-15 0L-20 -42H20L15 0Q0 4 -15 0Z", "#4d86c9", INKED(2)) + p("M-18.200 -27L-17 -17Q0 -13 17 -17L18.200 -27Q0 -23 -18.200 -27Z", "#8db6e6") + p("M-15 0L-20 -42H20L15 0Q0 4 -15 0Z", "none", INKED(2)) + rect(-22.5, -50, 45, 9, "#f7f8fb", ' rx="3"' + INKED(2));
      /** What the popcorn is in, and what Pickle then runs about under. */
      const VESSEL = { park: tub, garden: pot, yard: backpack, beach: pail }[place];
      /**
       * Pickle stands up at the tub and has his nose in it. His eye is shut, since it tastes so good: while Leo watches the
       * story, his is the face in the picture. [0, 0] is the ground under his back feet, and the tub is at his right.
       */
      const pickleInTub = (vessel = tub) => oval(28, 0, 48, 4.5, T.shade) + line("M-7 -20Q-21 -27 -18 -42", fur[0], 5.5) +
        line("M24 -42L40 -42", fur[1], 7) + line("M8 -14L15 -4H18", fur[1], 7.5) + line("M2 -16L27 -49", fur[0], 20) + line("M1 -14L2 -4.200H7", fur[0], 8.4) + line("M22 -52L34 -44", BLUE, 6.5) +
        at(61, 1, 1.06, vessel()) + circle(36, -62, 13, fur[0]) + oval(49, -56, 8.5, 6.5, fur[2]) + circle(54, -59.5, 3.4, "#1f140c") + line("M38 -66q3.500 -4.500 7.500 -0.500", "#1f140c", 2.2) +
        p("M30 -74Q17 -71 20 -47Q29 -42 34 -52Q37 -64 30 -74Z", fur[1]) + line("M25 -35L42 -35", fur[0], 8) +
        [[47, -50], [75, -50], [66, -54], [57, -49]].map(([x, y], i) => corn(x, y, 7, i * 70)).join("");

      // ---------- Leo looks round ----------
      /**
       * Leo from behind with his head turned, to see how the child gets on: the same seat as leoSits, so that only his head
       * moves from one step to the next, and the head the app gives him, as large as the one it takes the place of. `top` is
       * what is on his head, and it is still there. SEAT is the kit's seat with round corners at its
       * foot, so that nothing square looks out from under his paws.
       */
      const SEAT = "M-20 0Q-27 0 -27.500 -8Q-30 -32 -16 -46H16Q30 -32 27.500 -8Q27 0 20 0Z";
      const seat3 = line("M22 -8Q44 -8 42 -26", COAT, 7) + p(SEAT, COAT) + rect(-27, -9, 18, 9, COAT_D, ' rx="4.5"') + rect(9, -9, 18, 9, COAT_D, ' rx="4.5"') + onHisBack(level) + rect(-15, -50, 30, 7, YELLOW, ' rx="3.5"');
      const leoLooks = (x, foot, w, top) => at(x, foot, w / 80, seat3 + '<g transform="translate(1 -64) rotate(10)">' + circle(0, 0, 19, COAT) + oval(11.5, 8, 11.4, 7.8, COAT_L) + circle(18.5, 5, 3.8, "#3a2718") + circle(4, -5, 3.3, "#3a2718") + p("M-9 -17Q-27 -11 -22 15Q-12 16 -7 6Z", COAT_D) + crownOn(level, 0, 0, L.worn) + "</g>" + top);
      /** Leo from behind, as he watches the story. */
      const leoSits = (x, foot, w) => at(x, foot, w / 80, seat3 + circle(0, -64, 19, COAT) + p("M-12 -79Q-31 -78 -27 -50Q-17 -47 -13 -58Q-14 -70 -12 -79Z", COAT_D) + p("M12 -79Q31 -78 27 -50Q17 -47 13 -58Q14 -70 12 -79Z", COAT_D) + crownOn(level, 0, -64, L.worn));

      // ---------- The dogs as the app draws them, for when they turn round: the kit's friends, with legs that hop ----------
      const hop = (who, x, foot, w, flip, legs, turn = 0, vessel = tub) => {
        let i = 0; const k = w / 40, wears = who === "pickle", name = as(who);
        // Their eyes shut when they are glad, as Leo's does. Mabel's is light, on her dark patch, where she is in front (at the beach).
        const svg = friendOf(symbols, name, w).replace(place !== "beach" ? /^$/ : /<circle[^>]*r="1\.76" fill="#fffaf0"\/>\s*<circle[^>]*r="1\.04"[^>]*>/, '<path d="M8.700 10.900q2.100 -2.900 4.200 0" fill="none" stroke="#fffaf0" stroke-width="1.200" stroke-linecap="round"/>')
          .replace(/<circle cx="([\d.]+)" cy="([\d.]+)" r="1\.[23]\d*" fill="#3a2718"\/>/, (_, a, b) => '<path d="M' + n(a - 1.9) + " " + n(Number(b) + 0.7) + 'q1.9 -2.600 3.800 0" fill="none" stroke="#3a2718" stroke-width="1.100" stroke-linecap="round"/>')
          .replace(name === "pickle" && wears ? /<path d="M12\.8 12\.4L14\.4[^>]*>/ : /^$/, "").replace(/<rect class="leg"( x="([\d.]+)" y="([\d.]+)" width="4"[^>]*)\/>/g, (_, a, lx, ly) => "<rect" + a + ' transform="rotate(' + legs[i++ % 4] + " " + n(Number(lx) + 2) + " " + n(Number(ly) + 3) + ')"/>');
        const [hx, hy] = HEADS[name] || HEADS.pickle, dx = (hx - HEADS.pickle[0]) * k, dy = (hy - HEADS.pickle[1]) * k;
        return '<g transform="translate(' + n(x) + " " + n(foot) + ") rotate(" + turn + ") scale(" + (flip ? -1 : 1) + ' 1)">' + svg + (wears ? '<g transform="translate(' + n(dx) + " " + n(dy) + ')">' + p("M" + [-8.5 * k, -17 * k].map(n).join(" ") + "Q" + [-2 * k, -18 * k, -3.4 * k, -8.6 * k].map(n).join(" ") + "Q" + [-6.5 * k, -6.4 * k, -8.6 * k, -11 * k].map(n).join(" ") + "Z", fur[1]) + at(-7.6 * k, -12.8 * k, 0.41 * k, '<g transform="rotate(167) translate(0 50)">' + vessel() + "</g>") + "</g>" : "") + "</g>";
      };
      // ---------- What holds the sheet in each place ----------
      /** A trunk with its foot on the lawn. On a tall page it is longer, so that it still reaches its crown. */
      const trunk = (x, foot, w, flip) => '<g transform="translate(' + n(x) + " " + n(foot) + ") scale(" + n(flip ? -w / 30 : w / 30) + " " + n(w / 30) + ')">' + p("M-26 4Q-13 -2 -13 -40Q-16 -120 -12 " + n(-Math.max(420, (foot - d.top - 14) * 30 / w)) + "H14Q11 -160 15 -50Q16 -6 30 3Q16 7 2 5.500Q-12 7 -26 4Z", "#8b5e3c") + line("M-4 -60Q-7 -110 -3 -150M6 -190Q3 -220 6 -250M5 -36Q3 -60 6 -84", "#734a2c", 2.4) + oval(3, -168, 4.5, 8, "#734a2c") + "</g>";
      /** The park without a tree has two posts for the rope, each with a round top that looks over the buttons. */
      const post = (x, foot, w) => { const pw = w * 0.62, top = Math.max(side && !pad ? 4 : 10, d.top - 30), cx = x + (x < M / 2 ? 1 : -1) * w * 0.2; return rect(cx - pw / 2, top + pw * 0.5, pw, foot - top - pw * 0.5, WOOD, INKED(e)) + circle(cx, top + pw * 0.5, pw * 0.72, "#c08c5f", INKED(e)) + line("M" + n(cx + pw * 0.2) + " " + n(top + pw * 1.8) + "V" + n(foot - 6 * u), "#8b5e3c", 1.6 * u); };
      const GLOW = ["#ffc9a0", "#ffe3ad", "#f9b3b0"];
      const WHOLE = "M-64 6Q-94 -12 -78 -44Q-88 -82 -46 -90Q-6 -122 36 -92Q78 -86 74 -46Q94 -14 62 6Q46 30 20 17Q-2 36 -24 19Q-48 30 -64 6Z", LEAVES = "M-70 -100Q10 -120 40 -84Q74 -74 70 -42Q88 -14 60 4Q50 26 22 16Q4 34 -18 18Q-44 28 -70 10Z";
      /** A crown at the window's edge is cut straight on its outer side, where nobody sees it. `whole` is the outline for a tree that stands further in. */
      const crown = (x, y, k, flip, whole, [leaf, lit] = ["#4f9459", "#67aa68"]) => '<g transform="translate(' + n(x) + " " + n(y) + ") scale(" + n(flip ? -k : k) + " " + n(k) + ')">' + p(whole ? WHOLE : LEAVES, leaf) + p("M-20 -86Q22 -96 34 -66Q10 -62 4 -44Q-20 -44 -20 -86Z", lit) + "</g>";
      const park = () => {
        const hy = L.horizon;
        return hillsOf(M, hy, pad ? 1.9 : 1.25, T.far, T.near, pad ? 120 : 60) + p("M0 " + (hy + 4) + "V" + n(hy - 36 * u) + Array.from({ length: Math.ceil(M / (30 * u)) + 1 }, (_, i) => "q" + n(15 * u) + " " + n((i % 2 ? -17 : -13) * u) + " " + n(30 * u) + " " + n((i % 2 ? 3 : -3) * u)).join("") + "V" + (hy + 4) + "Z", T.hedge) +
          rect(0, hy, M, page.h - hy, T.lawn) + p("M0 " + hy + "H" + M + "V" + n(hy + 15 * u) + "Q" + n(M * 0.8) + " " + n(hy + 30 * u) + " " + n(M * 0.55) + " " + n(hy + 21 * u) + "T0 " + n(hy + 25 * u) + "Z", "#a9d488") + (plain ? post(G.x[0], hy + 14 * u, G.w[0]) + post(M - G.x[1], hy + 18 * u, G.w[1]) : trunk(G.x[0], hy + 16 * u, G.w[0]) + trunk(M - G.x[1], hy + 20 * u, G.w[1], true));
      };

      /** The back of a house in a garden: boards, climbing roses, a bed of flowers. The sheet hangs from the gutter, and the roof is behind the buttons. */
      const house = () => {
        const hy = L.horizon, eave = L.top - (pad ? 6 : 4), a = -8, b = L.W - a, ridge = !pad && d.top > 40, top = ridge ? 42 : -30, foot = hy + 14 * u, moon = L.W - 112; // A window that has no room over its buttons shows no ridge, and so no cat on it.
        let tiles = "", boards = ""; // The roof's tiles: rows of shallow scallops, only a little darker than the roof, so that the bar stays easy to read on them.
        const roof = "M" + n(a - 14 * u) + " " + eave + "L" + n(a + 26 * u) + " " + top + "H" + n(b - 26 * u) + "L" + n(b + 14 * u) + " " + eave + "Z", ts = pad ? 44 : 24, th = pad ? 32 : 18;
        // A row has only the tiles that are whole between the roof's two slopes.
        for (let y = top + th, i = 0; y < eave; y += th, i++) {
          const in1 = a + 26 * u - 40 * u * (y - top) / (eave - top) + 4, in2 = b - 26 * u + 40 * u * (y - top) / (eave - top) - 4, from = -ts * (i % 2 ? 1 : 0.5), skip = Math.max(0, Math.ceil((in1 - from) / ts)), many = Math.floor((in2 - from) / ts) - skip;
          if (many > 0) tiles += "M" + n(from + skip * ts) + " " + n(y) + ("q" + n(ts / 2) + " " + n(ts * 0.42) + " " + n(ts) + " 0").repeat(many);
        }
        for (let y = eave + 13 * u; y < foot - 8 * u; y += 12 * u) boards += "M" + a + " " + n(y) + "H" + b;
        // One low hedge along the wall's foot, with flowers over it.
        const mounds = p("M-6 " + n(foot + 8 * u) + "V" + n(foot - 1 * u) + Array.from({ length: Math.ceil(L.W / (32 * u)) + 1 }, (_, i) => "q" + n(16 * u) + " " + n((i % 2 ? -19 : -14) * u) + " " + n(32 * u) + " 0").join("") + "V" + n(foot + 8 * u) + "Z", "#6ba86a");
        // Blossoms sit in the hedge, pink and white, a few here and there. None is over its edge, and none looks out from behind Leo's head or Pepper's.
        const r = rngOf(5), many = Math.round(L.W / (pad ? 37.3 : 19.5)), blooms = Array.from({ length: many }, (_, i) => { const bx = (i + 0.2 + r() * 0.6) * L.W / many, up = Math.sin(Math.PI * (((bx + 6) / (32 * u)) % 1)); return [bx, foot + (3.5 - r() * 6 * up) * u]; }).filter(([bx], i) => i % 5 !== 3 && Math.abs(bx - leoX) > 0.5 * L.leo && Math.abs(bx - inCrowd(pad ? 626 : 316, 1)) > 0.27 * L.leo).map(([bx, by], i) => circle(bx, by, (i % 3 ? 2.1 : 2.6) * u, i % 2 ? "#fff6f0" : "#f29ab5") + circle(bx, by, 0.8 * u, "#f5c13e")).join("");
        return hillsOf(L.W, hy, pad ? 1.9 : 1.25, T.far, T.near, 200) + (ridge ? circle(moon, 25, 15, "#fff6dc") : "") +
          rect(L.W * 0.2, top - (pad ? 0 : 26), pad ? 56 : 30, 60, "#b5654a", INKED(e)) + rect(L.W * 0.2 - 3 * u, top - (pad ? 0 : 30), (pad ? 56 : 30) + 6 * u, 7 * u, "#c9785c", INKED(e)) +
          rect(0, hy, L.W, page.h - hy, T.lawn) + rect(a, eave, b - a, foot - eave, "#fdeec4", INKED(e)) + line(boards, "#ecd9a4", 1.2 * u) + rect(a + 1, eave, b - a - 2, 8 * u, "#ecd49a") +
          p(roof, "#6f93c6") + line(tiles, "#5f84b9", 1.5 * u) + p(roof, "none", INKED(e)) + rect(-4, eave - 3 * u, L.W + 8, 6 * u, "#e9edf2", INKED(e * 0.8)) +
          (ridge ? cat(moon, 42, 1) : "") + mounds + (plain ? "" : blooms);
      };
      /** A cat who watches too, from behind, on the ridge in front of the moon. An iPad shows no ridge, so she is not there. */
      const cat = (x, y, k) => at(x, y, k, line("M6 -2Q16 -2 14 -10", "#4b5068", 3) + p("M-8 0Q-9 -13 -4 -16H4Q9 -13 8 0Z", "#4b5068") + p("M-7 -17L-7.500 -28L-3 -24H3L7.500 -28L7 -17Q5 -12 0 -12Q-5 -12 -7 -17Z", "#4b5068"));
      // ---------- The school yard ----------
      /** Where the court begins, behind the blanket: the fence stands on the grass over this line, and who jumps for joy behind the blanket has his shadow under it. */
      const courtY = () => Math.min(L.horizon + 30 * u, L.far - (pad ? 18 : 7));
      /**
       * The low fence round the yard is made of colored pencils, their points up. Its points are always just under the sheet, and it is
       * as tall as the room down to the court allows. In the one story of the yard that counts crayons (`plain`) there is a hedge in
       * its place, since a row of pencils this small could be taken for them.
       */
      const pencils = () => {
        const top = L.foot + 7 * u, base = courtY() + 3 * u, h = base - top, w = Math.max(8.5, Math.min(h * 0.33, 11 * u)), r = rngOf(4), COLORS = ["#e0705a", "#5b8fd6", "#74b06a", "#a58ad8", "#f0a35e", "#58b3ac"];
        if (plain === "crayons") return p("M-6 " + n(base) + "V" + n(top + 8 * u) + Array.from({ length: Math.ceil(M / (30 * u)) + 1 }, (_, i) => "q" + n(15 * u) + " " + n((i % 2 ? -17 : -13) * u) + " " + n(30 * u) + " " + n((i % 2 ? 3 : -3) * u)).join("") + "V" + n(base) + "Z", T.hedge);
        let s = rect(-4, base - h * 0.3, M + 8, h * 0.13, "#b98a5f");
        for (let x = -w * 0.4, i = 0; x < M + w; x += w * 1.28, i++) { const c = COLORS[(i * 5 + Math.floor(i / 6)) % 6], t = top + r() * 3 * u, tip = t + w * 0.95; s += p("M" + n(x) + " " + n(base) + "V" + n(tip) + "L" + n(x + w / 2) + " " + n(t) + "L" + n(x + w) + " " + n(tip) + "V" + n(base) + "Z", c) + p("M" + n(x) + " " + n(tip) + "L" + n(x + w / 2) + " " + n(t) + "L" + n(x + w) + " " + n(tip) + "Q" + n(x + w * 0.75) + " " + n(tip + w * 0.3) + " " + n(x + w / 2) + " " + n(tip) + "Q" + n(x + w * 0.25) + " " + n(tip + w * 0.3) + " " + n(x) + " " + n(tip) + "Z", "#f3dcb4") + p("M" + n(x + w * 0.32) + " " + n(t + w * 0.34) + "L" + n(x + w / 2) + " " + n(t) + "L" + n(x + w * 0.68) + " " + n(t + w * 0.34) + "Z", c) + rect(x + w * 0.62, tip + w * 0.3, w * 0.22, Math.max(0, base - tip - w * 0.3), INK, ' opacity=".13"'); }
        return s;
      };
      /**
       * Two pencils as tall as trees hold the sheet. Each stands on its eraser, and its point looks over the buttons. Three flat sides,
       * the lit one at the left, as on a real one. They are there in every window, so the yard is the yard where there is no room for its fence.
       */
      const bigPencil = (x, foot, w, [light, body, dark]) => {
        const top = Math.max(side && !pad ? 3 : 7, d.top - 36), r = w / 2, cone = top + w * 1.2, rub = foot - w * 0.3, tin = rub - w * 0.3, X = [x - r, x - r * 0.36, x + r * 0.36, x + r];
        const strip = (i, c) => p("M" + n(X[i]) + " " + n(tin) + "V" + n(cone) + "Q" + n((X[i] + X[i + 1]) / 2) + " " + n(cone - w * 0.2) + " " + n(X[i + 1]) + " " + n(cone) + "V" + n(tin) + "Z", c), tip = w * 0.42;
        return p("M" + n(X[0]) + " " + n(cone) + "L" + n(x) + " " + n(top) + "L" + n(X[3]) + " " + n(cone) + "Z", "#f3dcb4") + strip(0, light) + strip(1, body) + strip(2, dark) + p("M" + n(x - r * tip / (w * 1.2)) + " " + n(top + tip) + "L" + n(x) + " " + n(top) + "L" + n(x + r * tip / (w * 1.2)) + " " + n(top + tip) + "Q" + n(x) + " " + n(top + tip + w * 0.12) + " " + n(x - r * tip / (w * 1.2)) + " " + n(top + tip) + "Z", dark) +
          rect(X[0], tin, w, rub - tin, "#c9d2dd") + line("M" + n(X[0]) + " " + n((tin + rub) / 2) + "H" + n(X[3]), "#8f98a5", 1.4 * u) + p("M" + n(X[0]) + " " + n(rub) + "H" + n(X[3]) + "V" + n(foot - w * 0.1) + "Q" + n(x) + " " + n(foot + w * 0.1) + " " + n(X[0]) + " " + n(foot - w * 0.1) + "Z", "#f29ab5") +
          p("M" + n(X[0]) + " " + n(cone) + "L" + n(x) + " " + n(top) + "L" + n(X[3]) + " " + n(cone) + "V" + n(foot - w * 0.1) + "Q" + n(x) + " " + n(foot + w * 0.1) + " " + n(X[0]) + " " + n(foot - w * 0.1) + "Z", "none", INKED(e));
      };
      /** It is fall, the start of the school year. One tree behind each pencil, where the park has its two, so that the sky behind the bar is clear. */
      const FALL = [["#dd955c", "#eab27c"], ["#cf7d55", "#de9c72"]];
      /** Over the buttons of an iPhone the school's own little tower, with a clock that has no numbers. It stands where the cat sits in the garden. */
      const tower = () => plain === "tower" ? "" : at(L.W - 390, 0, 1, p("M266 60V24H300V60Z", "#fdf1c7", INKED(e)) + p("M261 25L283 1L305 25Z", "#b5654a", INKED(e)) + circle(283, 38, 9.5, "#fffaf0", INKED(1.6)) + line("M283 38V32M283 38L287 40", INK, 1.8));
      /** The court, with a white line along its far edge. The fence stands on the grass behind it. */
      const yard = () => {
        const hy = L.horizon, edge = courtY(), foot = Math.min(edge + 12 * u, L.far + 3 * u), [a, b] = [side ? G.x[0] + 2 * u : pad ? 23 : 8.5, side ? G.x[1] + 2 * u : pad ? 23 : 8.5], w = G.w[0] * (pad ? 1 : side ? 0.9 : 0.9);
        return hillsOf(M, hy, pad ? 1.9 : 1.25, T.far, T.near, pad ? 260 : 130) + [[0, FALL[0]], [1, FALL[1]]].map(([i, c]) => { const [cx, cy, ck] = G.crown[i]; return rect((i ? M - b : a) - 3 * u, d.top + cy, 6 * u, hy - d.top - cy, "#9c6b4a") + crown(i ? M - cx : cx, d.top + cy, ck, !!i, !!i && !!side, c); }).join("") + (!pad && d.top > 40 ? tower() : "") +
          rect(0, hy - 8 * u, M, page.h - hy, "#a3cb84") + pencils() + rect(0, edge, M, page.h - edge, T.lawn) + rect(0, edge + 3 * u, M, 2 * u, "#fbeee4") + bigPencil(a, foot, w, ["#f7d57c", "#f0bd4f", "#d99e35"]) + bigPencil(M - b, foot, w, ["#8fb6ea", "#5f90d4", "#4474b8"]);
      };

      // ---------- The beach ----------
      /** A surfboard that stands in the sand and holds the rope's end. It is as tall as the place, so that its nose looks over the buttons. */
      const board = (x, foot, w, hand) => {
        const top = Math.max(side ? -6 : 5, d.top - 36), h = foot - top, c = hand > 0 ? ["#fdf6e6", "#ee8168"] : ["#8fd0c8", "#fdf6e6"], body = (r) => "M" + n(x) + " " + n(top) + "C" + [x + r * 0.7, top, x + r, top + h * 0.12, x + r, top + h * 0.36].map(n).join(" ") + "C" + [x + r, top + h * 0.7, x + r * 0.8, foot - h * 0.08, x + r * 0.66, foot].map(n).join(" ") + "H" + n(x - r * 0.66) + "C" + [x - r * 0.8, foot - h * 0.08, x - r, top + h * 0.7, x - r, top + h * 0.36].map(n).join(" ") + "C" + [x - r, top + h * 0.12, x - r * 0.7, top, x, top].map(n).join(" ") + "Z", rim = body(w / 2);
        return p(rim, c[0]) + p(body(w * 0.2), c[1]) + p(body(w * 0.045), c[0]) + p(rim, "none", INKED(e)) + p("M" + n(x - w * 1.05) + " " + n(foot + 5 * u) + "Q" + n(x - w * 0.6) + " " + n(foot - 9 * u) + " " + n(x) + " " + n(foot - 7 * u) + "T" + n(x + w * 1.05) + " " + n(foot + 5 * u) + "Z", T.lawn);
      };
      /** On an iPhone a lighthouse on a far cliff looks over the buttons, and its lamp is lit. */
      const lighthouse = () => at(L.W - 390, 0, 1, circle(283, 27, 17, "#fff1c4", ' opacity=".55"') + p("M273 114L276 40H290L293 114Z", "#fffaf0", INKED(e)) + p("M275.300 60L276 40H290L290.700 60Z", "#dd6a55") + p("M273 114L276 40H290L293 114Z", "none", INKED(e)) + rect(277, 22, 12, 13, "#f8d36a", INKED(1.6)) + p("M274.500 22.500L283 11L291.500 22.500Z", "#dd6a55", INKED(1.6)) + rect(272, 34, 22, 6, "#44505f", ' rx="1.5"') +
        p("M228 130Q244 110 268 109Q300 103 330 108T392 102V" + n(L.horizon) + "H368V130Z", T.far));
      /** The sea behind the sheet, its foam on the sand, and the sand down to the foot of the window. */
      const beach = () => {
        const hy = L.horizon, sea = L.foot - 58 * u, foam = (y, color) => p("M0 " + n(y - 14 * u) + "H" + M + "V" + n(y) + Array.from({ length: Math.ceil(M / (34 * u)) + 1 }, (_, i) => "q" + n(-17 * u) + " " + n((i % 2 ? 9 : 5) * u) + " " + n(-34 * u) + " 0").join("") + "Z", color);
        return (!pad && d.top > 40 ? lighthouse() : "") + p("M0 " + n(sea) + "V" + n(sea - 22 * u) + "Q" + n(26 * u) + " " + n(sea - 30 * u) + " " + n(60 * u) + " " + n(sea) + "Z", T.far) + rect(0, sea, M, hy - sea + 4, T.near) + line("M0 " + n(sea + 14 * u) + "H" + n(12 * u) + "M" + n(M - 11 * u) + " " + n(sea + 24 * u) + "H" + M, "#b7dbe3", 2 * u) + rect(0, hy - 4 * u, M, page.h - hy + 4 * u, T.lawn) + foam(hy + 2.5 * u, "#e3c68f") + foam(hy - 1 * u, "#fdf8ea") + foam(hy - 5 * u, T.near) +
          board(side || pad ? G.x[0] + 4.5 * u : 13, hy + 14 * u, G.w[0] * (pad ? 1.35 : side ? 1.45 : 1.3), 1) + board(M - (side || pad ? G.x[1] + 4.5 * u : 13), hy + 18 * u, G.w[1] * (pad ? 1.35 : side ? 1.45 : 1.4), -1);
      };
      /** Roses that climb the wall at both sides of the sheet, and reach over its edge a little. Their flowers are not in rows, so that nobody counts them. */
      const vines = () => [1, -1].map((hand) => {
        const x = (v) => (hand > 0 ? v : M - v), y0 = L.top + 14 * u, y1 = L.horizon + 12 * u, cx = (hand > 0 ? L.x0 : M - L.x1) - (pad ? 17 : 7), k = pad ? 1.9 : 1, step = 13 * k; let stem = "M" + x(cx) + " " + n(y1), leaves = "", roses = "";
        for (let y = y1, i = 0; y > y0; y -= step, i++) {
          const s = i % 2 ? 1 : -1; stem += "q" + n(s * 5 * k) + " " + n(-step / 2) + " 0 " + n(-step);
          leaves += '<g transform="translate(' + n(x(cx)) + " " + n(y - step / 2) + ") rotate(" + (s * hand * 62 + (i % 3) * 8) + ") scale(" + n(k) + ')">' + p("M0 0Q-6 -7 0 -14Q6 -7 0 0Z", i % 3 ? "#5a9e5c" : "#74b36c") + "</g>";
          if (!plain && s > 0 && [5, 7, 13, 17, 19].includes(i + (hand > 0 ? 0 : 2))) roses += circle(x(cx + s * 4 * k), y - 2 * k, 5 * k, i % 2 ? "#f29ab5" : "#f7c3d0", INKED(0.9 * k)) + line("M" + n(x(cx + s * 4 * k) - 2 * k) + " " + n(y - 2 * k) + "q" + n(2 * k) + " " + n(-3 * k) + " " + n(3.500 * k) + " " + n(0.5 * k), "#c9607f", 1 * k);
        }
        return line(stem, "#4c8a50", 2 * k) + leaves + roses;
      }).join("");
      /** A wheelbarrow from its side, for a dog to sit in: what is behind the dog, and what is in front of it. [0, 0] is the ground under its wheel. `ink` is its edge, thinner when it is drawn large. */
      const barrowFront = (ink = 2.2) => {
        const legs = "M-44 -24L-49 -2.500H-57M-24 -24L-49 -2.500";
        return line("M-46 -32L-77 -40", INK, 4 + 2 * ink) + line("M-46 -32L-77 -40", WOOD, 4) + line(legs, INK, 2.6 + 2 * ink) + line(legs, "#8fa3a8", 2.6) + circle(0, -12, 12, "#44505f", INKED(ink)) + circle(0, -12, 4.5, "#c9d2dd", INKED(ink * 0.7)) + p("M-62 -50Q-20 -44 18 -52L4 -22Q-20 -14 -44 -20Z", "#4f9d8c", INKED(ink)) + line("M-52 -42Q-20 -37 10 -43", "#79bdae", 2.4);
      };
      /** A straw hat seen from behind, on a head whose middle is [0, 0] and whose radius is 19. */
      const hat = () => p("M-31 -5Q-36 3 -22 3Q0 9 22 3Q36 3 31 -5Q0 -13 -31 -5Z", "#efd59a", INKED(1.4)) + p("M-17 -4Q-20 -27 0 -28Q20 -27 17 -4Q0 1 -17 -4Z", "#f5e0ad", INKED(1.4)) + p("M-17.600 -10Q0 -5 17.600 -10L17 -3.500Q0 1.500 -17 -3.500Z", "#d9748a") + line("M-8 -20q8 4 16 0M-24 -1q6 2 10 2M14 1q6 0 10 -2", "#d3b36c", 1.2);

      /** A dinosaur on a spring, from the school yard, for a dog to ride. [0, 0] is the ground under its spring, and its back is 46 high. `ink` is its edge. The spring bends by `lean` where it holds the dinosaur, 24 over the ground. */
      const spring = (lean = 0, ink = 2.2) => { const coil = [[-9, -6], [10, -10], [-9, -14], [10, -18], [-9, -22], [9, -27]].map(([x, y]) => [x + lean * ((-6 - y) / 21) ** 1.6, y]), path = "M" + coil.map((q) => q.map(n).join(" ")).join("L"); return rect(-19, -5, 38, 6, "#8f98a5", ' rx="3"' + INKED(ink)) + line(path, INK, 4 + 1.6 * ink) + line(path, "#c9d2dd", 4); };
      const dinoBody = (ink = 2.2) => p("M-66 -50Q-58 -46 -46 -49Q-30 -51 -24 -47H16Q34 -50 40 -36Q38 -22 14 -22H-20Q-44 -22 -52 -36Q-62 -42 -66 -50Z", "#6fb06a", INKED(ink)) + p("M-40 -30Q-20 -24 10 -26Q26 -27 32 -32Q26 -23 12 -23.500H-20Q-34 -24 -40 -30Z", "#a9d29a") + rect(-22, -50, 34, 7, "#e0705a", ' rx="3.5"' + INKED(ink * 0.8)) +
        p("M28 -24Q14 -34 17 -50Q20 -66 34 -66Q42 -62 46 -48L44 -26Z", "#f0b46e", INKED(ink)) + [[22, -42], [26, -55], [35, -59]].map(([x, y]) => circle(x, y, 2.6, "#d98a4a")).join("") +
        p("M42 -47Q50 -60 62 -64Q58 -54 52 -45Z", "#fffaf0", INKED(ink * 0.8)) + p("M30 -48Q46 -54 60 -44Q68 -38 72 -28Q66 -23 56 -26Q42 -20 32 -26Q26 -38 30 -48Z", "#6fb06a", INKED(ink)) + p("M62 -43Q64 -50 70 -53Q71 -45 67 -38Z", "#fffaf0", INKED(ink * 0.8)) + circle(47, -40, 2.6, INK) + line("M50 -30Q58 -29 63 -33", INK, 1.8);
      const dino = (ink = 2.2) => spring(0, ink) + dinoBody(ink);
      /** A folded paper plane, its nose at [0, 0], pointing right. */
      const plane = () => p("M0 0L-31 -13L-24 0Z", "#fffaf0", INKED(1.8)) + p("M0 0L-24 0L-27 9Z", "#cfdcec", INKED(1.8));
      /** The same, as it has landed on Leo's head, its fold in his fur. It is for a Leo of the size 80, whose feet are at [0, 0], and `x` is the middle of his head. */
      const landed = (x, left = 11) => at(x + 15, -90, 1, plane(), -12) + p("M" + (x - left) + " -73Q" + (x - left + 1) + " -79 " + (x - 11) + " -80Q" + (x - 9) + " -84 " + (x - 4) + " -81.500Q" + (x - 1) + " -85 " + (x + 3) + " -81.500Q" + (x + 8) + " -82 " + (x + 10) + " -76Z", COAT);
      /** A gull that stands on [0, 0] and looks at the popcorn. */
      const gull = () => line("M-1 0V-4M4 0V-4", "#e08a3c", 1.8) + p("M14 -5L3 -13Q-10 -14 -9 -7Q-5 -2 3 -2.500Q9 -3 14 -5Z", "#fffaf0", INKED(1.6)) + p("M15 -6L4 -13Q-2 -12 -1 -8Q5 -4 15 -6Z", "#aab6c6", INKED(1.2)) + circle(-7, -14.5, 5, "#fffaf0", INKED(1.6)) + p("M-11.500 -15.500L-18 -13.200L-11 -12.200Z", "#f0a04a", INKED(1.2)) + circle(-8.200, -15.400, 1.200, INK);
      /** The same gull in the air, to the right, its middle at [0, 0], with what it came for in its beak. */
      const gullUp = () => p("M-15 2L-3 -5Q9 -7 13 -2Q8 6 -3 5Q-9 5 -15 2Z", "#fffaf0", INKED(1.6)) + circle(13, -5, 5, "#fffaf0", INKED(1.6)) + p("M17 -6.500L24 -4L17 -2.500Z", "#f0a04a", INKED(1.2)) + circle(14.400, -6, 1.200, INK) + p("M4 -3Q0 -22 -18 -25Q-12 -10 -7 -3Z", "#aab6c6", INKED(1.6)) + corn(28, -2, 5.5, 30);
      /** A beach umbrella, the foot of its pole at [0, 0], 112 tall and 108 wide. */
      const parasol = (ink = 2.2) => {
        const X5 = [-54, -34, -12, 12, 34, 54], gore = (i) => "M" + X5[i] + " -78Q" + n(X5[i] * 0.92) + " -104 0 -109Q" + n(X5[i + 1] * 0.92) + " -104 " + X5[i + 1] + " -78Q" + n((X5[i] + X5[i + 1]) / 2) + " -87 " + X5[i] + " -78Z", all = "M-54 -78Q-50 -106 0 -109Q50 -106 54 -78" + [34, 12, -12, -34, -54].map((x, i) => "Q" + n((x + [54, 34, 12, -12, -34][i]) / 2) + " -87 " + x + " -78").join("") + "Z";
        return line("M0 0V-84", INK, 3.4 + 2 * ink) + line("M0 0V-84", "#e2b27a", 3.4) + [0, 1, 2, 3, 4].map((i) => p(gore(i), i % 2 ? "#fff6e4" : "#ee8168")).join("") + p(all, "none", INKED(ink)) + circle(0, -110, 3, "#fff6e4", INKED(ink * 0.7));
      };
      /** A swimming ring of coral and cream. On the ground it is seen a little from above: [0, 0] is its middle, and it is 80 wide. First what is behind the dog who sits in it, then what is in front. */
      const ringBack = (ink = 2) => oval(0, 0, 40, 15, "#ee8168", INKED(ink)) + oval(0, -4, 23, 6, T.shade, INKED(ink * 0.8));
      const ringFront = (ink = 2) => { const front = "M-40 0A40 15 0 0 0 40 0L23 -4A23 6 0 0 1 -23 -4Z"; return p(front, "#ee8168") + p("M-33 8.500L-19 0.200L-12 1.400L-19 13.200ZM-7 14.800L-4 2L4 2L7 14.800ZM33 8.500L19 0.200L12 1.400L19 13.200Z", "#fff6e4") + line("M-23 -4A23 6 0 0 0 23 -4", INK, ink * 0.8) + line("M-40 0A40 15 0 0 0 40 0", INK, ink); };
      /** The same round the middle of a dog who runs: its edge, \`h\` tall. */
      const ringWorn = (h, ink = 2) => [-1, 0, 1].map((i) => rect(-7, i * h * 0.3 - h * 0.15, 14, h * 0.3, i ? "#ee8168" : "#fff6e4")).join("") + rect(-7, -h * 0.62, 14, h * 0.2, "#fff6e4", ' rx="5"') + rect(-7, h * 0.42, 14, h * 0.2, "#fff6e4", ' rx="5"') + rect(-7, -h * 0.62, 14, h * 1.24, "none", ' rx="7"' + INKED(ink));
      /** Leo has nobody to share with: a tub as tall as he is, with a heap on it. [0, 0] is its foot's middle. */
      const heap = (list) => list.map(([x, y, r], i) => corn(x, y, r || 7, i * 70)).join("");
      const bigTub = () => heap([[-17, -54], [17, -54], [-6, -60, 7.5], [8, -60, 7.5]]) + tub() + heap([[-19, -51], [-8, -52], [3, -50], [13, -52], [21, -50, 6]]);

      // ---------- The blanket ----------
      /**
       * A blanket on the ground, seen from in front: from `far` to `near`, and from x0 to x1 but for how far each of its ends
       * stays inside them. `v` is how large its border is drawn. One calm color with a border at each end, and nothing woven
       * into it where the words are. The fringe has no ink, so that the only inked things down here are the cushions and the keys.
       */
      const quilt = ({ x0, x1, far, near, farIn, nearIn, v = u }) => {
        const edge = (y) => farIn + (nearIn - farIn) * (y - far) / (near - far), mid = (x0 + x1) / 2;
        const strip = (ya, yb) => "M" + n(x0 + edge(ya)) + " " + n(ya) + "Q" + n(mid) + " " + n(ya + 5 * v) + " " + n(x1 - edge(ya)) + " " + n(ya) + "L" + n(x1 - edge(yb)) + " " + n(yb) + "Q" + n(mid) + " " + n(yb + 5 * v) + " " + n(x0 + edge(yb)) + " " + n(yb) + "Z";
        const band = (ya, yb, color) => p(strip(ya, yb), color);
        let fringe = ""; for (let x = nearIn + 5 * v, w = x1 - x0; x < w - nearIn - 2; x += 9 * v) { const t = (x - nearIn) / (w - 2 * nearIn); fringe += "M" + n(x0 + x) + " " + n(near + 4 * t * (1 - t) * 2.5 * v) + "l" + n(Math.sin(x) * 1.2 * v) + " " + n(6 * v); }
        return line(fringe, T.cloth, 3 * v) + band(far, near, T.cloth) + band(far, far + 8 * v, T.band) + band(far + 11 * v, far + 13 * v, T.thin) + band(near - 8 * v, near, T.band) + band(near - 13 * v, near - 11 * v, T.thin) + p(strip(far, near), "none", INKED(e));
      };
      // The dogs' own. It is wider than the window at its near end, and held sideways it goes on behind the hedge.
      const blanket = () => quilt({ x0: 0, x1: side ? L.M + 60 : L.W, far: L.far, near: L.near, farIn: L.blanket.farIn, nearIn: L.blanket.nearIn });

      // ---------- Held sideways: the child's side ----------
      /**
       * A hedge with a round top, and the near lawn behind it, where the tiles and the keys lie. On the lawn's far end is a
       * blanket of the same cloth as the dogs', and the lines are on it, so they have the same calm ground as when the device is
       * upright. It is longer after the answer, when the keys have gone, as the dogs' blanket is upright. The lawn's near edge is
       * darker and closes the picture, 10 px of it on an iPhone and 14 on an iPad, under the last key.
       */
      const childsSide = () => {
        const { x, y, rim, bump } = L.hedge, cloth = L.cloth, H = page.h + 4;
        // The hedge's bumps go along its top and down its left side, where it keeps the two blankets apart.
        let round = "M" + x + " " + H; for (let q = H; q > y + bump; q -= bump) round += "q" + n(-bump * 0.3) + " " + n(-bump / 2) + " 0 " + n(-Math.min(bump, q - y - bump * 0.5));
        for (let q = x; q < L.W; q += bump) round += "q" + n(bump / 2) + " " + n(-bump * 0.95) + " " + bump + " 0";
        const a = x + rim, b = y + rim * 1.4, r = bump * 0.6;
        return p(round + "V" + H + "Z", T.hedge) + p("M" + a + " " + H + "V" + n(b + r) + "Q" + a + " " + n(b) + " " + n(a + r) + " " + n(b) + "H" + (L.W + 2) + "V" + H + "Z", T.lawn) +
          '<g transform="translate(' + a + ' 0)">' + (L.safeFoot < L.H ? scallops(L.W - a, page.h - (pad ? 35 : 23), pad ? 41 : 26, T.blade) : "") + "</g>" +
          quilt({ x0: cloth.x0, x1: cloth.x1, far: cloth.far, near: cloth.near, farIn: pad ? 6 : 4, nearIn: 0, v: cloth.v });
      };
      /** After the answer somebody comes over the hedge to the child's blanket: Leo, to sit there after a miss, or Pickle, who runs about with his head in the tub. Where Leo is alone it is the tub itself, which has rolled there. Nobody comes where the words leave no room. */
      const guest = () => {
        if (!L.guest) return "";
        const { x, y, miss, right: w } = L.guest, k = w / 112;
        if ((right ? w : miss) < (pad ? 110 : 44)) return "";
        if (right && alone) return oval(x, y + 1, w * 0.62, w * 0.05, T.shade) + at(x, y, w / 112, spilled());
        return right ? floor(x, y + 1, w * 0.8) + hop("pickle", x, y - 2, w, true, [26, -30, 30, -26], -4, VESSEL) + (place === "garden" ? "" : corn(x, y - 86 * k, 5.6 * k, 40) + corn(x - 84 * k, y - 6 * k, 5 * k, 160)) : at(x, y, 1, '<g transform="scale(-1 1)">' + beside(0, 0, miss) + "</g>");
      };

      // ---------- The crowd ----------
      // Each family has its crowd drawn once, at an iPhone's and at an iPad's size: Leo in the middle at X with his feet on F. In
      // another window the whole of it is as much smaller or larger as Leo is, and stands on that window's line. Where a window
      // is wide for its height the two friends sit further away from him (`spread`), and the air is shared out.
      const F = pad ? 716 : 484, X = pad ? 404 : 194, LEO = pad ? 200 : 108, size = Math.max(0.01, L.leo / LEO), mid = L.mid;
      const leoX = mid + (X - (pad ? 410 : 195)) * size, apart = L.spread / size, inCrowd = (x, hand) => leoX + (x + hand * apart - X) * size;
      const inPlace = (inner) => (size === 1 && leoX === X && L.feet === F ? inner : at(leoX - X * size, L.feet - F * size, size, inner));
      const aside = (hand, inner) => (apart ? at(hand * apart, 0, 1, inner) : inner);
      /**
       * Leo's place is in the middle and a friend sits at each side of him. They stay while a child thinks, and after a miss. Each
       * place has its own two, and one of them is always Pickle at the popcorn:
       *   park    Juniper, and Pickle at a striped tub
       *   garden  Pickle at a flower pot, and Pepper in the wheelbarrow
       *   yard    Biscuit on a dinosaur with a spring, and Pickle at a backpack
       *   beach   Pickle at a pail, and Mabel in a swimming ring, under the umbrella
       * Where Leo is alone he sits a little to the left, and the tub is beside him.
       */
      const seated = () => inPlace(alone ? (pad ? oval(530, F + 1, 84, 9, T.shade) + at(530, F + 1, 3.5, bigTub()) : oval(262, F + 1, 45, 5, T.shade) + at(262, F + 1, 1.9, bigTub())) : {
        park: () => (pad ? aside(-1, oval(167, F - 6, 76, 8, T.shade) + behind("juniper", 167, F - 6, 150)) + aside(1, at(598, F, 1.75, pickleInTub()))
          : aside(-1, oval(79, F - 4, 38, 4.5, T.shade) + behind("juniper", 79, F - 4, 76)) + aside(1, at(286, F, 0.9, pickleInTub()))),
        garden: () => (pad ? aside(-1, at(204, F + 2, 1, '<g transform="scale(-1.750 1.750)">' + pickleInTub(pot) + "</g>")) + aside(1, oval(640, F + 2, 98, 9, T.shade) + behind("pepper", 626, F - 49, 136) + at(672, F + 2, 1.82, barrowFront(1.7)))
          : aside(-1, at(98, F + 1, 1, '<g transform="scale(-0.900 0.900)">' + pickleInTub(pot) + "</g>")) + aside(1, oval(320, F + 1, 46, 4.5, T.shade) + behind("pepper", 316, F - 23, 66) + at(338, F, 0.88, barrowFront(2.3)))),
        yard: () => (pad ? aside(-1, at(side ? 14 : 0, 0, 1, oval(160, F, 70, 8, T.shade) + behind("biscuit", 156, F - 74, 112) + at(160, F, 1.72, dino(1.6)))) + aside(1, at(598, F, 1.75, pickleInTub(backpack)))
          : aside(-1, oval(74, F, 36, 4.5, T.shade) + behind("biscuit", 71, F - 35, 56) + at(74, F, 0.84, dino(2.2))) + aside(1, at(286, F, 0.9, pickleInTub(backpack)))),
        beach: () => (pad ? aside(-1, at(204, F + 2, 1, '<g transform="scale(-1.750 1.750)">' + pickleInTub(pail) + "</g>")) + aside(1, at(side ? -10 : 0, 0, 1, oval(640, F + 2, 84, 10, T.shade) + at(660, F - 10, 1.8, parasol(1.6), 6) + at(636, F - 16, 1.85, ringBack(1.5)) + behind("mabel", 636, F - 14, 122) + at(636, F - 16, 1.85, ringFront(1.5))))
          : aside(-1, at(98, F + 1, 1, '<g transform="scale(-0.900 0.900)">' + pickleInTub(pail) + "</g>")) + aside(1, oval(318, F + 1, 42, 5, T.shade) + at(328, F - 5, 0.92, parasol(2.2), 6) + at(316, F - 8, 0.96, ringBack(2.1)) + behind("mabel", 316, F - 7, 62) + at(316, F - 8, 0.96, ringFront(2.1))))
      }[place]());
      // Something has landed on Leo's head, and he has not noticed: a piece of popcorn, his own straw hat in the garden, a paper plane
      // in the school yard, a gull at the beach. The last two are taller, and in a story that comes down to his head they are not there
      // (`L.hat`: on an iPhone held sideways two stories of the school yard and one of the beach, and on the smallest iPhone one of the yard). `sat` is what lies where he sat when he has gone over to the child's blanket.
      // A Top Dog has his crown there, and nothing else.
      const k = LEO / 80, seat = alone ? X - (pad ? 84 : 46) : X, crowned = level > 3, onHead = crowned ? () => "" : {
        park: () => corn(seat + 6 * k, F - (82 - L.sunk) * k, 5.5 * k, 20), garden: () => at(seat, F - (65 - 4 * L.worn) * k, k * (1 - 0.12 * L.worn), hat(), -4),
        yard: () => (L.hat ? at(seat, F, k, landed(1)) : ""), beach: () => (L.hat ? at(seat + 3 * k, F - 79 * k, 0.9 * k, gull()) : "")
      }[place], onHeadTurned = crowned ? () => "" : { park: () => corn(5, -84 + L.sunk, 5.5, 30), garden: () => at(0, 4 * L.worn - 65, 1 - 0.12 * L.worn, hat(), 6), yard: () => (L.hat ? landed(7) : ""), beach: () => (L.hat ? at(1, -80, 0.9, gull()) : "") }[place],
        sat = crowned && place === "garden" ? () => "" : { park: () => corn(seat + 8, F - 10, pad ? 13 : 7.5, 20), garden: () => at(X, F - 8, k, hat(), -6), yard: () => at(X + 24, F - 8, k, plane(), 4), beach: () => at(X, F, 1.2 * k, gull()) }[place];
      const crowd = () => {
        if (!L.leo && !right) return step === "miss" && !side ? sits() : "";   // the smallest iPhone on its side has no room for anybody while a child thinks
        if (right) return alone ? leap() : { park: party, garden: ride, yard: rodeo, beach: flight }[place]();
        // Held sideways he goes over to the child's blanket.
        if (step === "miss") return seated() + (side ? inPlace(sat()) : sits());
        const shade = oval(seat + 4 * k, F, 37 * k, pad ? 9 : 5, T.shade);
        if (step === "solve") return seated() + inPlace(shade + leoLooks(seat, F, LEO, onHeadTurned()));
        return seated() + inPlace(shade + leoSits(seat, F, LEO) + onHead());
      };
      /** A miss: Leo leaves his place, comes to sit with the child, and looks down at the answer. Held sideways that is on the child's own blanket, by the words. He is not sad, and the others go on with the movie. The two shapes behind him fill the corners that the kit's sitting Leo has at his tail and under his chest when he is this large. */
      const sits = () => (side ? "" : beside(L.sits.x, L.sits.y, L.sits.w));
      const beside = (x, y, w) => { const k = w / 100; return oval(x, y, 47 * k, pad ? 11 : 6, T.shade) + at(x, y, k, p("M-33 -16C-33 -6 -29 0 -20 0H-2V-20Z", COAT) + oval(4, -15, 9, 10, COAT)) + leoStands(x, y, w, { sit: true, head: 15 }); };
      /** A dog in the air leans back a little: Leo, large, glad, in front of everyone. */
      const glad = (x, foot, w, turn, more = {}) => '<g transform="rotate(' + turn + " " + x + " " + foot + ')">' + leoStands(x, foot, w, { smile: true, tail: true, legs: [36, -34, 44, -28], head: -6, ...more }) + "</g>";
      /** Both happy scenes are drawn once, at an iPhone's size (390 wide, its middle at 195, the front dogs' feet at 540), and each window has its size for them (`L.k`). They stand in the middle of the movie, a little over step one's line. */
      const stage = (inner) => at(mid - 195 * L.k, L.front - 540 * L.k, L.k, inner);
      const floor = (x, y, w, color = T.shade) => oval(x, y, w / 2, Math.min(5.5, w * 0.06), color), HOP = [34, -30, 34, -30];
      /**
       * Right, in the park: the friends come running, and Leo leaps at a piece of popcorn. Pickle has the tub on his head, and the
       * rest of it flies out behind him. Where the movie is wide and low (an iPhone held sideways) the friends run beside Leo and
       * not over him, and they are larger, so that the scene fills its width and no head is in the story.
       */
      const party = () => {
        const r = rngOf(11), pop = (list) => list.map(([x, y, s]) => corn(x, y, s, r() * 360)).join("");
        if (wideStage) return stage(floor(-84, 520, 78, T.shade) + floor(36, 484, 70, T.shade) + floor(392, 480, 76, T.shade) +
          hop("juniper", -84, 510, 108, true, HOP, -8) + hop("biscuit", 36, 472, 104, true, HOP, -8) + hop("olive", 392, 470, 108, false, HOP, 8) +
          floor(206, 540, 140) + glad(203, 530, 232, -7) + pop([[318, 402, 9], [336, 486, 8], [486, 516, 8], [98, 520, 8]]));
        return stage(floor(45, 444, 48, T.turf) + floor(130, 444, 48, T.turf) + floor(336, 444, 56, T.turf) +
          hop("juniper", 45, 435, 70, true, HOP, -8) + hop("biscuit", 128, 432, 74, true, HOP, -8) + hop("olive", 336, 434, 80, false, HOP, 8) +
          floor(190, 540, 140) + glad(187, 530, 232, -7) + (side ? "" : floor(332, 541, 70) + hop("pickle", 332, 539, 90, false, [26, -30, 30, -26], 4)) +
          pop([[293, 405, 8.5], [302, 451, 6.5], [370, 468, 6.5], [276, 527, 6.5], [90, 526, 6.5]]));
      };
      /** Right, in the garden: the wheelbarrow goes for a ride. Leo stands in it with his front paws on its rim, his tail has caught his hat, Olive has the handle in her mouth and pushes, and Pickle runs ahead under the flower pot. */
      const ride = () => {
        const w = wideStage, back = w ? [[-100, 524, 92, T.shade], [398, 478, 96, T.shade]] : [[42, 445, 66, T.turf], [336, 445, 74, T.turf]];
        return stage(floor(back[0][0], back[0][1], w ? 66 : 44, back[0][3]) + floor(back[1][0], back[1][1], w ? 70 : 52, back[1][3]) + hop("pepper", back[0][0], back[0][1] - 8, back[0][2], true, HOP, -8) + hop("mabel", back[1][0], back[1][1] - 9, back[1][2], false, HOP, 8) +
          floor(196, 541, 170) + floor(56, 541, 76) + (side ? "" : floor(338, 541, 62)) +
          '<g transform="rotate(-4 250 540)">' + rect(246, 431, 27, 12, COAT_D, ' rx="6" transform="rotate(4 259 437)"') + glad(200, 483, 182, -4, { legs: [0, 0, 0, 0] }) + at(250, 540, 1.95, barrowFront(pad ? 0.9 : 1.2)) +
          rect(226, 438, 34, 14, COAT, ' rx="7" transform="rotate(4 243 445)"') + "</g>" +
          hop("olive", 58, 540, 108, true, [24, -22, -26, 22], 0) + (side ? "" : hop("pickle", 338, 540, 78, true, HOP, 0, pot)) + (level > 3 ? "" : at(114, 406, 1.16, hat(), -24)));
      };

      /** In the school yard and at the beach the ground behind the blanket is narrow: there is a fence, or the sea. A friend who runs there has his shadow on the ground, and jumps the higher. This is its y on the happy scene. */
      const shore = () => Math.max(446, 540 + (Math.min(place === "yard" ? courtY() + (pad ? 11 : 5) * 1.2 : L.horizon + 16 * u, L.far - 1 * u) - L.front) / L.k);
      /** Right, in the school yard: Leo rides the dinosaur. It is far too small for him, its spring bends, and he loves it. Biscuit, who sat there before, and Pepper jump for joy, and Pickle has the backpack on his head. */
      const rodeo = () => {
        const w = wideStage, y = shore(), back = w ? [[-96, 522, 100, 514], [398, 486, 100, 478]] : [[pad && !side ? 18 : 30, y, 62, Math.max(y - 26, 431)], [345, y, 76, Math.max(y - 24, 437)]], gold = COAT;
        return stage(floor(back[0][0] + (w || pad ? 0 : 8), back[0][1], w ? 70 : pad ? 46 : 34, w ? T.shade : T.turf) + floor(back[1][0], back[1][1], w ? 70 : 54, w ? T.shade : T.turf) + hop("biscuit", back[0][0], back[0][3], back[0][2], true, HOP, -8) + hop("pepper", back[1][0], back[1][3], back[1][2], false, HOP, 8) +
          floor(186, 540, 150) + (side ? "" : floor(338, 541, 64)) + line("M122 500Q112 511 117 524M233 510Q243 520 240 534", T.band, 3) + at(186, 540, 1.5, spring(-7, pad ? 1.1 : 1.5)) +
          '<g transform="translate(-9 0) rotate(-11 186 505)">' + rect(226, 452, 36, 14, COAT_D, ' rx="7" transform="rotate(-41 244 459)"') + leoStands(170, 506, 200, { smile: true, tail: true, legs: [0, 0, 0, 0], head: -8 }) + at(186, 540, 1.5, dinoBody(pad ? 1.1 : 1.5)) + oval(152, 474, 15, 16, gold) + line("M148 478Q140 494 120 499", gold, 16) + line("M212 470L243 447", gold, 16) + "</g>" +
          (side ? "" : hop("pickle", 338, 540, 84, false, [26, -30, 30, -26], 4, VESSEL)) + at(120, 402, 1.15, plane(), -18));
      };
      /** Right, at the beach: the wind has taken the umbrella, and Leo holds on. The gull has got its popcorn, Mabel runs in her ring, and Pickle has the pail on his head. */
      const flight = () => {
        const w = wideStage, y = shore(), m = w ? [-96, 524, 104, 514] : [46, y, 74, y - 12];
        return stage(floor(m[0], m[1], w ? 70 : 48, w ? T.shade : T.turf) + hop("mabel", m[0], m[3], m[2], true, HOP, -8) + at(m[0], m[3], 1, at(-3, -m[2] * 0.355, m[2] / 74, ringWorn(34, pad ? 1.1 : 1.6)), -8) +
          floor(190, 541, 120) + (side ? "" : floor(62, 541, 64) + hop("pickle", 62, 539, 84, true, [26, -30, 30, -26], -4, VESSEL)) +
          glad(170, 512, 200, -8, { legs: [64, -76, 76, -90] }) + at(222, 493, 1.24, parasol(pad ? 1 : 1.5), 62) + line("M205 478L238 484", COAT, 17) + at(112, 396, 1.05, gullUp(), -8));
      };
      /** Right, where Leo is alone: the great tub has gone over, and he leaps through all of it. Held sideways the tub has rolled on, to the child's blanket (`guest`), and what it lost on its way lies behind him. */
      const spilled = () => at(-58, -36, 1.2, tub(), 86) + heap([[14, -9, 8], [30, -8, 7.5], [20, -22, 7], [47, -7, 7], [38, -19, 6.5]]);
      const leap = () => stage(floor(212, 541, 150) + (side ? heap([[18, 533, 7], [58, 529, 8], [84, 536, 6.5]]) : floor(70, 541, 104) + at(17, 507, 1.9, tub(), 86)) + heap([[126, 531, 8.5], [142, 533, 8], [131, 515, 8], [158, 534, 7.5], [147, 518, 7], [124, 498, 7]]) + glad(222, 528, 236, -7) + heap([[349, 400, 9], [366, 440, 7], [343, 466, 7.5], [376, 496, 7], [322, 527, 7.5], [356, 532, 6.5], [86, 418, 7.5], [60, 392, 6.5], [98, 452, 6.5]]));
      const gy = L.top;
      /** Small lights between the pegs, on the sheet's own rope. One rope holds both, so there is one line over the story and not two. */
      const bulbs = () => { let s = ""; const r = pad ? 8.5 : 4.8; pegs.slice(1).forEach(([x, y], i) => { const [px, py] = pegs[i]; [0.33, 0.67].forEach((t, j) => { const bx = px + (x - px) * t, by = py + (y - py) * t; s += rect(bx - r * 0.45, by - r * 0.2, r * 0.9, r, INK) + oval(bx, by + r * 1.7, r * 0.85, r, GLOW[(i * 2 + j) % 3], INKED(u * 0.6 + 0.5)); }); }); return s; };
      const trees = crown(G.crown[0][0], d.top + G.crown[0][1], G.crown[0][2]) + crown(M - G.crown[1][0], d.top + G.crown[1][1], G.crown[1][2], true, !!side);
      /** The rope's ends, twice round each trunk. */
      const knots = [G.knots[0], G.knots[1].map((x) => M - x)].map(([a, b]) => line("M" + a + " " + n(gy - 4) + "Q" + n((a + b) / 2) + " " + n(gy + 2 * u) + " " + b + " " + n(gy - 3) + "M" + a + " " + n(gy - 4 + 4 * u) + "Q" + n((a + b) / 2) + " " + n(gy + 6 * u) + " " + b + " " + n(gy - 3 + 3 * u), INK, 1.6 * u)).join("");
      const tied = rope(G.tie, gy - 3, M - G.tie, gy - 3), scenery = {
        park: () => park() + knots + tied + sheet() + bulbs() + (plain ? "" : trees) + pins(), garden: () => house() + rope(0, gy - 2, L.W, gy - 2) + sheet() + bulbs() + pins() + vines(),
        yard: () => yard() + knots + tied + sheet() + bulbs() + pins(), beach: () => beach() + knots + tied + sheet() + bulbs() + pins()
      }[place]();
      // The near edge of the lawn, darker. It closes the picture at the bottom, in the system's part of the screen. An iPad has
      // room at both sides of its keys for a few flowers and blades of grass. An iPhone has none, so nothing is there but keys.
      // Its ground is as free: the school yard has chalk on it, and the beach has a castle of sand and the prints of paws. No flowers,
      // no shells and nothing else that a story of that place counts. All of it is under the blanket, which comes further down after the answer.
      const low = page.h - 1180, out = L.W - 820, free = pad && !side && (L.W - L.boxes.pad.w) / 2 > 88, spots = (list) => list.map(([x, y]) => [x > 410 ? x + out : x, y + low]).filter(([, y]) => y > L.near + 40);
      const sun = (x, y) => "M" + x + " " + (y - 15) + "a15 15 0 1 0 .1 0" + [[0, -25, 0, -36], [0, 25, 0, 36], [-25, 0, -36, 0], [25, 0, 36, 0], [-18, -18, -26, -26], [18, -18, 26, -26], [-18, 18, -26, 26], [18, 18, 26, 26]].map(([a, b, c, f]) => "M" + (x + a) + " " + (y + b) + "L" + (x + c) + " " + (y + f)).join("");
      const chalked = () => line([[52, 1126], [35, 1092], [69, 1092], [52, 1058], [35, 1024], [69, 1024], [52, 990]].map(([x, y]) => "M" + (x - 17) + " " + (y + low - 17) + "h34v34h-34z").join("") + sun(768 + out, 1100 + low), "#fbeadf", 3.4);
      const paws = (x, y, k, turn) => at(x, y, k, oval(0, 3, 6, 5, T.turf) + oval(-7, -4, 2.4, 3.2, T.turf) + oval(-2.6, -7, 2.4, 3.2, T.turf) + oval(2.6, -7, 2.4, 3.2, T.turf) + oval(7, -4, 2.4, 3.2, T.turf), turn);
      const castle = (x, y) => at(x, y, 0.92, p("M-40 0Q-38 -22 -30 -26V-50H-24V-45H-18V-50H-12V-30H12V-50H18V-45H24V-50H30V-26Q38 -22 40 0Z", "#e3c283", INKED(e)) + p("M-11 -30V-62H-5V-57H5V-62H11V-30Z", "#ebcf96", INKED(e)) + p("M-7 0V-13Q0 -22 7 -13V0Z", "#b98f52") + line("M0 -59V-82", INK, 2.4) + p("M1 -82L20 -76L1 -70Z", "#ee8168", INKED(2)));
      const blades = () => bladesOf(spots([[60, 1010], [76, 1092], [748, 1098], [768, 1024]]), T.blade, 1.6);
      const tufts = !free ? "" : { park: blades, garden: blades, yard: chalked, beach: () => [[44, 982], [66, 1012], [42, 1042], [64, 1073], [40, 1103], [62, 1133]].map(([x, y], i) => paws(x, y + low, 1.15, i % 2 ? 14 : -4)).join("") + castle(768 + out, 1140 + low) }[place]();
      const nearEdge = side || L.safeFoot === L.H ? "" : scallops(L.W, page.h - (pad ? 46 : 30), pad ? 41 : 26, T.blade) + rect(0, page.h - (pad ? 14 : 5), L.W, 16, T.blade) + (free && !plain && (place === "park" || place === "garden") ? blossoms([[26, 1132], [54, 1146], [82, 1136], [740, 1142], [768, 1131], [796, 1146]].map(([x, y]) => [x > 410 ? x + out : x, y + low]), 1.7) : "");
      return { sky: T.sky, to: (place === "garden" ? 0.4 : 0.24) * L.H / page.h, light: T.light, spot: T.spot, svg: scenery + tufts + nearEdge + blanket() + '<g class="look-crowd">' + crowd() + "</g>" + (side ? childsSide() + '<g class="look-crowd">' + guest() + "</g>" : "") };
    }
    // ---------- Cushions: the number sentence and the tiles ----------
    // A cushion is a key of the look with its corners pulled out and its sides a little full. It keeps the ink edge, and while it can be
    // pressed the hard ink edge under it. What is only read lies flat.
    const puff = (x, y, w, h) => {
      const c = 9, i = Math.min(9, h * 0.12), a = 1.5, W = w - a, H = h - a, at = (...l) => l.map((v, k) => n(v + (k % 2 ? y : x))).join(" ");
      return "M" + at(a, a + c * 0.5) + "Q" + at(a, a, a + c * 0.5, a) + "Q" + at(w / 2, a + i, W - c * 0.5, a) + "Q" + at(W, a, W, a + c * 0.5) + "Q" + at(W - i, h / 2, W, H - c * 0.5) + "Q" + at(W, H, W - c * 0.5, H) + "Q" + at(w / 2, H - i, a + c * 0.5, H) + "Q" + at(a, H, a, H - c * 0.5) + "Q" + at(a + i, h / 2, a, a + c * 0.5) + "Z";
    };
    /** The small creases at its corners, which say that it is soft. They are shorter where a number comes near them (`tight`). */
    const creases = (x, y, w, h, tight, pad) => {
      const [a, b, c, q] = tight ? (pad ? [11, 11, 5, 4] : [7, 7.5, 2.5, 2.5]) : pad ? [13, 14, 9, 7] : [9, 11, 5, 4];
      return [[a, b, c, q], [w - a, b, -c, q], [a, h - b, c, -q], [w - a, h - b, -c, -q]].map(([dx, dy, ex, ey]) => "M" + n(x + dx) + " " + n(y + dy) + "l" + ex + " " + ey).join("");
    };
    /** The good green of a cushion that is right, and what else a cushion can look like: its face, its edge, and its creases. */
    const FACES = Object.freeze({ white: ["#ffffff", INK, "#c3cbd8"], right: ["#e0f3e6", GREEN, "#8fc3a2"], used: ["#eef1f5", "#4d5966", ""] });
    /**
     * One cushion, at `b` (x, y, w, h) in the page's px.
     *   face    "white", "right", "used" (dashed: its number is in the sentence now), or an empty place's own color
     *   up      how thick the ink edge under it is, for one that can be pressed
     *   here    whether a line names it now: it has an edge in the blue of the answer's line, and a thicker one
     *   tight   whether its number is so wide that the creases give way; pad whether it is an iPad's
     */
    const cushion = (b, { face = "white", up = 0, here = false, tight = false, pad = false }) => {
      const [fill, edge, seam] = FACES[face] || [face, INK, ""], d = puff(b.x, b.y, b.w, b.h);
      return (up ? p(d, INK, ' transform="translate(0 ' + up + ')"' + INKED(3)) : "") + p(d, fill, ' stroke="' + (here ? BLUE : edge) + '" stroke-width="' + (here ? (pad ? 6.5 : 5) : 3) + '" stroke-linejoin="round"' + (face === "used" ? ' stroke-dasharray="7 5"' : "")) + (seam ? line(creases(b.x, b.y, b.w, b.h, tight, pad), seam, 2) : "");
    };
    /** The tick on a right answer. */
    const tick = (x, y, r) => circle(x, y, r, GREEN, INKED(r * 0.16)) + p("M" + n(x - r * 0.45) + " " + n(y) + "l" + n(r * 0.32) + " " + n(r * 0.34) + "l" + n(r * 0.6) + " " + n(-r * 0.66), "none", ' stroke="#ffffff" stroke-width="' + n(r * 0.26) + '" stroke-linecap="round" stroke-linejoin="round"');
    /** The picture at the bar's end: a small sheet on its rope, since the round ends when the last story has been on it. */
    const goal = '<svg viewBox="0 0 40 40" focusable="false">' + circle(20, 20, 18.5, "#e6ddf7", INKED(3)) + p("M8 12Q20 15 32 12L31 28Q26 31 20 28T9 28Z", "#fffaf0", INKED(2)) + line("M13 19H27M13 23H22", INK, 1.6) + "</svg>";

    // `kit` is the small pieces that the house of Secret Squares is drawn with too (HOUSE, below).
    return { movie, PLACES, DRAWN, cushion, tick, goal, kit: { n, INKED, rect, circle, p, line, at, oval, rngOf, hillsOf, bladesOf, friendOf, star, leoOf, COAT, COAT_D, COAT_L } };
  })();

  // ---------- Secret Squares, "Wake the house" (Issue #286, plans/286-words-squares.md) ----------
  /**
   * The sun is not up yet, and a tall house is asleep in a nightcap, with Leo asleep before it in one like it. The house is the puzzle:
   * the row numbers are round windows in the tower, the column numbers are in the fronts of the roof, and every square is a window under
   * its column and beside its row. A number that is found throws its shutters open. The more are found, the lighter the morning and the
   * straighter the cap, and at the end everybody is at breakfast. It is the drawing the owner picked
   * (plans/286-three-games/round2/boards/squares-b.cjs), with its names for things.
   *
   * `S` is wakeSizes' (look.js): every place, in the page's own px. The drawing knows nothing of windows and text sizes but what is there.
   * A moment is { dawn, end, side, level, name, symbols }: how far the house is awake (0 to 3), whether it is breakfast, "mul" or "div",
   * what the child's dog has grown into (1 to 4) and his name, and dog-art.js's drawings. What a window says is in none of it, so the
   * drawing behind the windows and the one before them change only with the morning.
   *
   *   dawn   sky                  the cap                  the curtains   at the long window    Leo
   *   0      night, moon, stars   hangs over               closed         nobody                asleep
   *   1      the sun comes up     lifts its end            a little open  a friend              his head up
   *   2      over the trees       nearly up                half open      the same friend       sits
   *   3      day                  up, its tassel on top    open           two friends           at breakfast
   *
   * Nothing here has a style, an id or a clip. What the drawing cut off at an edge is a shape that ends there: the stripes of the four
   * caps were worked out once, and the roof's tiles and the quilt are worked out below. No digit and no word is here. Those are the page's.
   */
  const HOUSE = (() => {
    const { n, INKED, rect, circle, p, line, at, oval, rngOf, hillsOf, bladesOf, friendOf, star, leoOf, COAT, COAT_D, COAT_L } = MOVIE.kit;
    /** The shutters are one pale green, shut or open, so that a child sees the same shutters open. SLIT is the light behind them and GLOW a room with its lamp on. */
    const SHUT = "#7cc6b9", SHUT_DARK = "#2f857d", SLIT = "#fff1b8", GLOW = "#ffe394", GOOD = "#16733d", MISSED = "#eef1f5", STONE = "#fffaf0", TASSEL = "#fbe3a2", EYE = "#1f140c";
    /** A side's color, as on Home. The nightcaps have it with a paler stripe, and so do the front door and one flag in three. */
    const SIDES = Object.freeze({ mul: { cap: BLUE, stripe: "#a9c6ef", flag: "#7fb1e3" }, div: { cap: PURPLE, stripe: "#cdbcee", flag: "#a98fdc" } });
    const BLOOM = ["#f29ab5", PAPER, "#f5a04a", "#f29ab5", PAPER];
    /**
     * The four steps of the morning. `sky` is its colors from the top down, `blue` how much of the night is on everything outside, `open` how
     * far the curtains are back, and `hedge`, `tree` and `puff` are the green at the wall's foot, the one in the pot, and the clouds.
     */
    const DAWNS = Object.freeze([
      { sky: ["#6590d6", "#a3aee2", "#e6bcd6", "#ffd2b4"], wall: "#cdd0e8", tower: "#dcdef0", blue: 0.24, open: 0, hedge: "#4f8f72", tree: "#37845f", puff: "#f3d3e0" },
      { sky: ["#78ade4", "#b6c8ec", "#f5c8ca", "#ffdfb2"], wall: "#e9dde2", tower: "#f2e9ea", blue: 0.1, open: 0.42, hedge: "#59a06a", tree: "#318851", puff: "#fdebe3" },
      { sky: ["#86c6ef", "#c6e4f5", "#fbdfcf", "#feebbd"], wall: "#faecd0", tower: "#fcf5e8", blue: 0, open: 0.66, hedge: HEDGE, tree: TREE, puff: "#fff6ee" },
      { sky: ["#8fcdf2", "#c9e8fa", "#e9f3f3", "#fff2cc"], wall: "#fdf1c7", tower: STONE, blue: 0, open: 0.84, hedge: HEDGE, tree: TREE, puff: PAPER }
    ]);
    /** The colors of the sky at one step of the morning, which is the page's to paint. */
    const sky = (dawn) => DAWNS[dawn].sky;
    /** The colors a test holds against each other: what is behind a number in each state of its window, and what stands on the wall. */
    const colors = Object.freeze({ ink: INK, good: GOOD, known: GLASS, found: GLOW, typed: PAPER, wrong: MISSED, ajar: "#fffbe9", slit: SLIT, shutter: SHUT, now: BLUE, first: YELLOW, walls: DAWNS.map((d) => [d.wall, d.tower]) });

    // ---------- Small pieces ----------
    /** A crescent, on the shutters and over the house. */
    const moon = (x, y, r, fill) => p("M" + n(x + r * 0.35) + " " + n(y - r) + "a" + n(r) + " " + n(r) + " 0 1 0 " + n(r * 0.5) + " " + n(r * 1.75) + "a" + n(r * 1.05) + " " + n(r * 1.05) + " 0 0 1 " + n(-r * 0.5) + " " + n(-r * 1.75) + "z", fill);
    /** A wooden post, `w` wide, its middle at x. */
    const post = (x, y, foot, w, ink) => rect(x - w / 2, y, w, foot - y, WOOD, INKED(ink));
    /** A nightcap's tassel: a knot and a few threads. `turn` is in degrees: 0 hangs down and 180 stands up. */
    const tassel = (x, y, k, turn, ink) => at(x, y, k, p("M-2.500 4C-5 8 -6.800 13 -7.400 18Q-5 20.800 -2.500 18.400Q0 21 2.500 18.400Q5 20.800 7.400 18C6.800 13 5 8 2.500 4Z", TASSEL, INKED(ink / k)) + line("M-1.500 10L-2.500 17M1.500 10L2.500 17", INK, ink * 0.6 / k) + circle(0, 2, 4.2, TASSEL, INKED(ink / k)), turn);
    /** The crown of a Top Dog where he has put it down, its foot's middle at [x, y], `k` px a unit of Leo: the one he wears. */
    const crown = (x, y, k) => at(x, y, k, p("M-10 0l-1 -13 6 6 5 -9 5 9 6 -6 -1 13z", YELLOW, INKED(1.2)));

    // ---------- The windows ----------
    /** Where every window is, in the order of the app's table: the column numbers, then each floor with its row's own number first. x and y are its middle. */
    const windows = (S) => [0, ...S.rows].flatMap((top, r) => [0, ...S.cols].map((x, c) => ({ r, c, round: !r || !c, x: c ? x : S.tower[0] + S.tower[1] / 2, y: r ? top + S.win[1] / 2 : S.headY, w: r && c ? S.win[0] : 2 * S.head, h: r && c ? S.win[1] : 2 * S.head }))).slice(1);
    /**
     * One window. `q` is its place with what it is now:
     *   state     "known" (given), "found", "shut" (to be found), "ajar" (the chosen one), "typed" (a number not checked yet), or "wrong"
     *   now       whether it is the chosen one, which has a blue ring with white in it
     *   keyed     whether the keyboard is in it too, and a child moves with that. Its ring is ink then, as every focus ring of the app is
     *   first     whether it was named last, by a hint or after a miss. That is the one yellow ring, between two ink lines. The chosen one's is thin beside it
     *   helped    whether its number was shown to get started, which has a blue line inside its frame
     *   long      whether three digits are typed in it, flowers whether it has them
     * In a window that was just found the leaves, the light and the flowers are groups with a class, since look.css moves them once.
     */
    function windowOf(S, q) {
      const { pad } = S, L = q.x - q.w / 2, R = q.x + q.w / 2, T = q.y - q.h / 2, B = q.y + q.h / 2, ink = INKED(S.line), thin = INKED(S.line * 0.85), glass = pad ? 8 : 4.5, ajar = pad ? 3 : 1.6;
      const shape = (grow, fill, more = "") => (q.round ? circle(q.x, q.y, q.w / 2 + grow, fill, more) : rect(L - grow, T - grow, q.w + 2 * grow, q.h + 2 * grow, fill, ' rx="' + n((pad ? 9 : 6) + grow * 0.8) + '"' + more));
      const part = (name, inner) => (q.state === "found" ? '<g class="look-' + name + '">' + inner + "</g>" : inner);
      /** A leaf of the shutters from its hinge out (`dir`) by `wide` px. Its free edge is nearer to us, so it is taller by `up` at each end. */
      const leaf = (hinge, dir, wide, up) => {
        const t = q.round ? q.h * 0.17 : 1, out = hinge + dir * wide;
        const slats = [1, 2, 3, 4].map((i) => { const y = T + t + (B - T - 2 * t) * i / 5; return "M" + n(hinge + dir * 2.6) + " " + n(y) + "L" + n(out - dir * 2.6) + " " + n(y + (i - 2.5) * up * 0.35); }).join("");
        return p("M" + n(hinge) + " " + n(T + t) + "L" + n(out) + " " + n(T + t - up) + "V" + n(B - t + up) + "L" + n(hinge) + " " + n(B - t) + "Z", SHUT, thin) + (wide > 6 ? line(slats, SHUT_DARK, S.line * 0.7) : "");
      };
      /** The two leaves of a round window, each `w` wide, with light between them. A "?" stands in that light. */
      const halves = (w) => { const r = q.w / 2, high = Math.sqrt(r * r - (r - w) * (r - w)); return [-1, 1].map((dir) => p("M" + n(q.x + dir * (r - w)) + " " + n(q.y - high) + "A" + n(r) + " " + n(r) + " 0 0 " + (dir > 0 ? 1 : 0) + " " + n(q.x + dir * (r - w)) + " " + n(q.y + high) + "Z", SHUT, thin)).join(""); };
      const leaves = (wide) => leaf(L, 1, wide, ajar) + leaf(R, -1, wide, ajar);
      /** What is under a square: its flowers, or a stone sill. The chosen one has its ring there. */
      const sill = q.round ? "" : q.flowers ? part("blooms", flowersOn(S, q)) : q.now ? "" : rect(L - (pad ? 8 : 4), B - 0.5, q.w + (pad ? 16 : 8), pad ? 9 : 5.5, STONE, INKED(S.line * 0.8) + ' rx="2"');
      const FACES = {
        known: () => shape(0, PAPER, ink) + shape(-glass, GLASS, INKED(S.line * 0.5)) + (q.helped ? shape(-glass, "none", ' stroke="' + BLUE + '" stroke-width="' + (pad ? 5 : 3.2) + '"') : ""),
        found: () => { const i = q.round ? (pad ? 5 : 3) : 0, wide = S.leaf[q.round ? 1 : 0] + i, up = pad ? 6 : 3.5; return part("leaf-l", leaf(L + i, -1, wide, up)) + part("leaf-r", leaf(R - i, 1, wide, up)) + shape(0, PAPER, ink) + part("lit", shape(-glass, GLOW, INKED(S.line * 0.5))); },
        // Nothing is typed yet: its leaves are half back. A square has a line to write on.
        ajar: () => shape(0, colors.ajar, ink) + (q.round ? halves(q.w * 0.19) : rect(q.x - q.w * 0.17, B - q.h * 0.27, q.w * 0.34, pad ? 5 : 3, INK, ' rx="1.5"') + leaves(q.w * 0.2)),
        // With a number in it the leaves are pushed back to the sides, so that two digits have room, and three a little more.
        typed: () => shape(0, PAPER, ink) + (q.round ? "" : leaves(q.w * (q.long ? 0.07 : 0.1))),
        // The cross is in a white disc on the window's edge, and over its sill. Beside the digits and alone it read as a times sign: "10 x".
        wrong: () => {
          const u = S.mark, far = q.round ? q.w / 2 * Math.SQRT1_2 : 0, x = q.round ? q.x + far : R - u * 0.7, y = q.round ? q.y + far : B - u * 0.7;
          return shape(0, MISSED, ' stroke="' + INK + '" stroke-width="' + n(S.line) + '" stroke-dasharray="' + (pad ? "9 6" : "6 4") + '"') + sill + circle(x, y, u * 2.15, PAPER, INKED(S.line * 0.8)) + line("M" + n(x - u) + " " + n(y - u) + "l" + n(2 * u) + " " + n(2 * u) + "M" + n(x + u) + " " + n(y - u) + "l" + n(-2 * u) + " " + n(2 * u), INK, S.line * 0.9);
        },
        // A place still to fill. Its shutters stand a little open and there is light behind them, so that it does not look closed to a child.
        shut: () => {
          if (q.round) return shape(0, SLIT, ink) + halves(q.w * 0.28);
          const gap = pad ? 5.5 : 3.4, rx = pad ? 9 : 6, g = pad ? 10 : 6, wide = q.w / 2 - gap, panel = wide - 2 * g + (pad ? 3 : 2);
          return shape(0, SLIT, ink) + [-1, 1].map((dir) => {
            const out = q.x + dir * q.w / 2, mid = q.x + dir * (gap + wide / 2);
            return p("M" + n(q.x + dir * gap) + " " + n(T) + "H" + n(out - dir * rx) + "Q" + n(out) + " " + n(T) + " " + n(out) + " " + n(T + rx) + "V" + n(B - rx) + "Q" + n(out) + " " + n(B) + " " + n(out - dir * rx) + " " + n(B) + "H" + n(q.x + dir * gap) + "Z", SHUT, thin) +
              rect(mid - panel / 2, T + g, panel, q.h - 2 * g, "none", ' rx="2" stroke="' + SHUT_DARK + '" stroke-width="' + n(S.line * 0.6) + '"') + moon(mid, T + q.h * 0.4, pad ? 7.5 : 4.2, SLIT);
          }).join("");
        }
      };
      // A hint chooses the box it is about. So that one has both rings: the yellow one outside and a thin blue one inside it.
      const yellow = () => shape(S.first[0], INK) + shape(S.first[1], YELLOW);
      const mine = q.keyed ? INK : BLUE, ring = q.now && q.first ? yellow() + shape(S.first[1] * 0.55, mine) + shape(S.first[1] * 0.24, PAPER) : q.now ? shape(S.ring[0], mine) + shape(S.ring[q.state === "wrong" ? 2 : 1], PAPER) : q.first ? yellow() : "";
      return ring + FACES[q.state]() + (q.state === "wrong" ? "" : sill);
    }
    /** The box of flowers on a window's sill. Which flower is how tall comes from the window's place, so it is the same each time. */
    function flowersOn(S, q) {
      const [lift, k, rise, more, deep] = S.bloom, w = q.w + (S.pad ? 16 : 8), L = q.x - w / 2, top = q.y + q.h / 2 - lift, r = rngOf(Math.round(q.x * 3 + q.y)), u = w / 6; let heads = "", leaves = "";
      for (let i = 0; i < 6; i++) {
        const x = L + u * (i + 0.5), up = rise + r() * more;
        leaves += "M" + n(x - u / 2) + " " + n(top + 2) + "q" + n(u / 2) + " " + n(-up * 2.6) + " " + n(u) + " 0z";
        heads += circle(x, top - up * 0.5, k * (0.9 + r() * 0.2), BLOOM[(i + Math.round(q.x / 7 + q.y / 5)) % 5], INKED(S.pad ? 1.4 : 1)) + circle(x, top - up * 0.5, k * 0.32, YELLOW);
      }
      return p(leaves, "#3f9a55") + heads + rect(L, top, w, deep, WOOD, INKED(S.line * 0.8) + ' rx="2"');
    }

    // ---------- The sky and the garden ----------
    /** The moon and the last stars, or the sun, and the clouds. The sky's own colors are the page's. */
    function heavens(S, { dawn }) {
      const { pad, sign } = S, { x, w } = sign;
      // A lower house has its sign lower, and more sky over it. Where that is room enough there are three stars more. None is behind the sign.
      const all = S.down && sign.y > S.safe.t + (pad ? 120 : 100) ? S.stars.concat([[0.16, 42], [0.55, 24], [0.9, 50]].map(([a, b]) => [x + w * a, sign.y - b * (pad ? 1.5 : 1)])) : S.stars;
      const stars = () => all.filter(([a, b]) => !(a > x - 8 && a < x + w + 8 && b > sign.y - 8 && b < sign.y + sign.h + 8)).map(([a, b], i) => {
        const r = (pad ? 8 : 5) * (i % 2 ? 0.7 : 1), [s, l] = [n(r * 0.15), n(r * 0.85)], [s0, l0] = [n(-r * 0.15), n(-r * 0.85)], R = n(r), R0 = n(-r);
        return p("M" + n(a) + " " + n(b - r) + "q" + [s, l, R, R].join(" ") + "q" + [l0, s, R0, R].join(" ") + "q" + [s0, l0, R0, R0].join(" ") + "q" + [l, s0, R, R0].join(" ") + "z", PAPER, ' opacity=".9"');
      }).join("");
      const cloud = ([cx, cy, k]) => p("M" + n(cx) + " " + n(cy) + [[-16, 0, -14, -12], [3, -11, 16, -9], [6, -17, 24, -13], [12, 3, 13, 12], [18, -3, 18, 11], [-1, 11, -14, 11]].map((q) => "q" + q.map((v) => n(v * k)).join(" ")).join("") + "z", DAWNS[dawn].puff);
      const [sunX, sunY] = S.sun[dawn];
      return (dawn ? circle(sunX, sunY, S.sunR * 1.4, "#fff3cf", ' opacity=".65"') + circle(sunX, sunY, S.sunR, "#ffd56e") : stars() + moon(S.moon[0], S.moon[1], S.moon[2], "#fff3cf")) + S.clouds.map(cloud).join("");
    }
    /** Before the sun is up everything outside is a little blue: each color of `svg` is mixed with it. */
    const outside = (svg, dawn) => { const much = DAWNS[dawn].blue; return much ? svg.replace(/#([0-9a-f]{6})\b/gi, (_, c) => "#" + [51, 80, 156].map((night, i) => Math.round(parseInt(c.slice(2 * i, 2 * i + 2), 16) * (1 - much) + night * much).toString(16).padStart(2, "0")).join("")) : svg; };
    /** The hills, the sand path that runs past the house, and the lawn, whose round edge is before the path. So the keys have plain grass behind them. */
    function garden(S, { dawn, end }) {
      const { W, pad } = S, [w0, w1] = S.walk, bump = pad ? 27.34 : 19.5, bush = ([x, w]) => GRASS_GROUND.bush.replace("<svg", '<svg x="' + n(x - w / 2) + '" y="' + n(w0 + 4 - w / 2) + '" width="' + n(w) + '" height="' + n(w / 2) + '" overflow="visible"');
      // What grows on the lawn is not drawn where the garden sign stands, or half a flower would look out at its side.
      const clear = ([, y]) => !S.garden || y < S.garden.y - 20 || y > S.garden.y + S.garden.h + 20, tufts = (end ? S.tuftsEnd : S.tufts).filter(clear), grown = end ? [] : S.flowers.filter(clear);
      return outside(hillsOf(W, w0 + 4, S.hills[0], "#b8dfae", GRASS, S.hills[1]) + S.trees.map(([x, dy, h]) => tree(n(x), n(w0 + dy), Math.round(h / 0.122) / 1000)).join("") + S.bushes.map(bush).join("") +
        rect(0, w0, W, w1 - w0 + 4, "#f3e3b8") + p("M0 " + n(w1) + ("q" + n(bump / 2) + " " + n(-bump / 2) + " " + n(bump) + " 0").repeat(Math.ceil(W / bump)) + "V" + n(w1 + 2) + "H0Z", GRASS_GROUND.color) + rect(0, w1, W, S.page - w1, GRASS_GROUND.color) +
        (tufts.length ? bladesOf(tufts, "#4f9d52", 1.5) : "") + grown.map(([x, y], i) => at(x, y, 1.9, flower(0, 0, i))).join(""), dawn);
    }

    // ---------- The house ----------
    /** Whether a sign stands before the ground floor: the garden sign, or on an iPad held sideways the one at breakfast. Nothing of it is drawn then, or slivers of the long window and of the door would look out over the sign. */
    const covered = (S) => !!(S.garden || (S.table && S.table.beside && S.side && S.pad));
    /** The wall of the squares, with a ledge over the ground floor. A sign before that has its top at the ledge, so then there is none: only its end would be seen, at the sign's round corner. */
    function wall(S, { dawn }) {
      const { pad } = S, [x, w] = S.main;
      return rect(x, S.eave - 8, w, S.g - S.eave + 8, DAWNS[dawn].wall, INKED(S.line)) + (covered(S) ? "" : rect(x - (pad ? 6 : 3), S.floors + S.band, w + (pad ? 12 : 6), pad ? 13 : 8, STONE, INKED(S.line * 0.9) + ' rx="2"'));
    }
    /**
     * The roof's tiles: rows of scallops, each half a tile on from the row over it. A row begins and ends where it meets the roof's side, and the
     * lowest is left out where it would hang under the eave. `side(t)` is a point of the left side, from its foot (0) to the ridge (1), and
     * `mid` the roof's middle, which the right side is as far from.
     */
    function tiles(S, side, mid) {
      const u = S.pad ? 24 : 15, v = S.pad ? 20 : 13; let d = "";
      for (let y = S.ridge + v * 0.8, k = 0; y < S.eave; y += v, k++) {
        const from = S.main[0] - u * (k % 2 ? 0.5 : 1), along = (x) => (((x - from) / u) % 1 + 1) % 1;
        // A side is steeper than any tile, so the two meet once.
        const meets = (over) => { let a = 0, b = 1; for (let i = 0; i < 20; i++) { const t = (a + b) / 2, [x, sideY] = side(t), f = along(over(x)); if (sideY > y + u * f * (1 - f)) a = t; else b = t; } return over(side(a)[0]); };
        const x0 = meets((x) => x), x1 = meets((x) => 2 * mid - x), low = (S.eave - y) / u, cut = low < 0.25 ? (1 - Math.sqrt(1 - 4 * low)) / 2 : 0.5;
        let last = -1;
        for (let i = Math.floor((x0 - from) / u); from + i * u < x1; i++) for (const [a, b] of [[0, cut], [1 - cut, 1]]) {
          const x = from + i * u, s = Math.max(a, (x0 - x) / u), e = Math.min(b, (x1 - x) / u), w = u * (e - s);
          if (w <= 0) continue;
          // A tile's arc from s to e of it. It goes on from the last one where there is nothing between them.
          d += (Math.abs(x + s * u - last) < 0.01 ? "" : "M" + n(x + s * u) + " " + n(y + u * s * (1 - s))) + "q" + n(w / 2) + " " + n(w * (0.5 - s)) + " " + n(w) + " " + n(w * (1 - s - e));
          last = x + e * u;
        }
      }
      return p(d, "none", ' stroke="#a93a30" stroke-width="' + n(S.line * 0.7) + '"');
    }
    /** One wide roof with a flat ridge, so that the sign has something to stand on, and a round-topped front in it for each column's number. */
    function roof(S, { dawn }) {
      const { pad, ridge: R, eave: E } = S, [x, w] = S.main, r = x + w, o = pad ? 18 : 9, i = pad ? 38 : 20, dy = E - R, curl = pad ? 12 : 7, ink = INKED(S.line), wallColor = DAWNS[dawn].wall, foot = E + (pad ? 7 : 4);
      const left = [[x - o, E + curl * 0.3], [x + i * 0.3, E - dy * 0.2], [x + i * 0.7, R + dy * 0.45], [x + i, R]], right = [...left].reverse().map(([a, b]) => [x + r - a, b]), curve = (q) => "C" + q.slice(1).map((v) => v.map(n).join(" ")).join(" ");
      const outline = "M" + left[0].map(n).join(" ") + curve(left) + "H" + n(r - i) + curve(right) + "Q" + n(r) + " " + n(E + curl) + " " + n(r - o) + " " + n(E) + "H" + n(x + o) + "Q" + n(x) + " " + n(E + curl) + " " + n(x - o) + " " + n(E + curl * 0.3) + "Z";
      const side = (t) => [0, 1].map((j) => (1 - t) ** 3 * left[0][j] + 3 * t * (1 - t) ** 2 * left[1][j] + 3 * t * t * (1 - t) * left[2][j] + t ** 3 * left[3][j]);
      const a = S.arch[0], b = a + S.arch[1], front = (cx) => {
        const arch = (q) => "M" + n(cx - q) + " " + n(foot) + "V" + n(S.headY) + "A" + n(q) + " " + n(q) + " 0 0 1 " + n(cx + q) + " " + n(S.headY) + "V" + n(foot) + "Z";
        return p(arch(b), STONE, ink) + p(arch(a), wallColor, INKED(S.line * 0.6)) + rect(cx - a + S.line * 0.4, E - 1, 2 * a - S.line * 0.8, pad ? 12 : 8, wallColor);
      };
      // Where the first front is under 8 px from the tower there is no room for the eave between them, so the wall goes up behind the tower's cuff there.
      return p(outline, RED) + tiles(S, side, x + w / 2) + p(outline, "none", ink) + (S.cols[0] - b - x < 8 ? rect(x, E - 16, S.cols[0] - a - x, 23, wallColor) : "") + S.cols.map(front).join("") + rect(x + i - (pad ? 14 : 8), R - (pad ? 10 : 6), w - 2 * i + (pad ? 28 : 16), pad ? 12 : 8, STONE, ink + ' rx="3"');
    }
    /** The sign stands on the ridge, on two wooden feet. On an iPhone held sideways it stands in the garden on two posts, and they go behind Leo. */
    const feet = (S) => { const { pad } = S, top = S.sign.y + S.sign.h - 4, R = S.ridge; return S.feet.map((x) => (S.stands === "garden" ? post(x, top, S.walk[0] + 4, 11, S.line) : post(x, top, R - (pad ? 9 : 5), pad ? 18 : 11, S.line) + rect(x - (pad ? 18 : 11), R - (pad ? 17 : 10.5), pad ? 36 : 22, pad ? 9 : 6, WOOD, INKED(S.line * 0.9) + ' rx="2"'))).join(""); };
    /**
     * The house's nightcap as it wakes: hanging over, lifting its end, nearly up, up. Its cuff is from -45 to 45 and y goes up from it. It is
     * a nightcap and no Santa's hat: it has pale stripes round it, a thin cuff of its own blue and a soft yellow tassel. The lowest part is
     * plain, since the × is there. `stripes` end at its outline, `fold` is the crease, and `tip` where the tassel is and how it is turned.
     */
    const CAPS = [
      { d: "M-39 0C-36 -28 -27 -62 -10 -86C-22 -88 -29 -76 -30 -48L-46 -48C-49 -92 -32 -122 0 -124C30 -124 41 -56 43 0Z", fold: "M-10 -86C-5 -94 2 -98 11 -98", tip: [-39.5, -49, 5], stripes: "M-23.2 -62.1Q4.7 -69.6 36.6 -63L38.1 -54.2Q4 -62.2 -24.8 -53L-26.6 -53.7ZM-12.3 -82.6Q8.1 -88.8 31.5 -84.6L33.9 -75.8Q7.2 -81.7 -14.5 -73.1L-17.1 -74.6ZM27.8 -95.8L-3.7 -91.5L-4.3 -94.5L25 -102.2ZM10.1 -121.2L11.9 -119.9L13.7 -118.5L-7.1 -88.5L-8.9 -89.5L7.7 -122.4ZM-10.1 -122.3L-11 -87.1L-13 -86.9L-17.2 -119.6L-13.7 -121.1ZM-29.8 -110.2L-16 -85.7L-18.3 -84.7L-34.3 -104.6L-32.2 -107.5ZM-41.7 -89.5L-24 -78.4L-25.8 -74.6L-43.6 -82.7ZM-46.3 -59.6L-46 -66.4L-28.6 -63.2L-29.4 -57.2Z" },
      { d: "M-41 0C-38 -34 -30 -70 -16 -98C-25 -100 -30 -96 -32 -86L-45 -92C-41 -125 -20 -142 4 -137C30 -128 40 -60 43 0Z", fold: "M-16 -98C-11 -106 -5 -109 4 -109", tip: [-38.5, -90, 4], stripes: "M-29.5 -62.7Q3.7 -69.4 36.9 -62.8L38.2 -54.1Q3.1 -61.9 -32 -53.7ZM-22.2 -84.2Q5.3 -89.9 32.9 -84.4L34.7 -75.6Q4.5 -82.6 -25.7 -74.9ZM29.7 -96.8L-17.4 -95.1L-16 -98L-19 -98.5L-19.2 -101L27.4 -104.4ZM18.2 -124.3L20 -121.5L21.7 -118.3L-9.5 -102.1L-10.5 -103.9ZM6.7 -135.8L-14.1 -98.6L-15.9 -99.4L-0.6 -137.7L4 -137ZM-16.3 -135.8L-19.7 -98.5L-22.3 -98.3L-23.7 -132L-20.1 -134.1ZM-38 -115.8L-28.3 -96L-31.7 -94L-41.3 -108L-39.8 -112Z" },
      { d: "M-43 0C-39 -48 -30 -92 -20 -122C-23 -132 -27 -137 -33 -140L-30 -149C-12 -158 4 -148 12 -128C28 -92 39 -46 43 0Z", fold: "", tip: [-32, -145, 12], stripes: "M-34.7 -62.7Q0.4 -69.2 33.1 -63.2L35 -54.4Q0.9 -61.6 -36.2 -54ZM-30.7 -82.5Q-0.9 -89 27.8 -83.6L30.3 -74.7Q-0.4 -81.7 -32.6 -73.6ZM-25.7 -103Q-2.1 -108.6 21.5 -103.9L24.5 -94.8Q-1.8 -101.5 -28 -93.9ZM-20.2 -122.5Q-2.7 -126.9 13.9 -123.6L17.2 -115.4Q-1.9 -121 -22.4 -114.4L-20 -122ZM2.7 -143.1L-21.9 -129.3L-24.1 -132.7L-2.3 -147.6L0.3 -145.5ZM-14.4 -152.2L-26.4 -136.8L-29.6 -139.2L-21.5 -151.9L-18 -152.3Z" },
      { d: "M-43 0C-34 -50 -14 -104 -4 -160L4 -160C14 -104 34 -50 43 0Z", fold: "", tip: [0, -160, 180], stripes: "M-27.7 -63.8Q0 -68.4 27.7 -63.8L30.1 -55Q0 -60.8 -30.1 -55ZM-22.3 -83.5Q0 -87.7 22.3 -83.5L24.8 -74.6Q0 -80.3 -24.8 -74.6ZM-17.3 -101.9Q0 -104.8 17.3 -101.9L19.5 -93.6Q0 -97.8 -19.5 -93.6ZM-12.9 -118.8Q0 -120.8 12.9 -118.8L14.7 -111.7Q0 -114.6 -14.7 -111.7ZM-9.1 -135Q0 -136.6 9.1 -135L10.5 -129Q0 -131.4 -10.5 -129ZM-5.9 -150Q0 -150.6 5.9 -150L6.9 -145.2Q0 -146.2 -6.9 -145.2Z" }
    ];
    /** The tower of the row numbers, a little wider at its foot, in its nightcap. */
    function tower(S, { dawn, side }) {
      const [l, w] = S.tower, r = l + w, { g } = S, [x, y, kx, ky] = S.cap, { cap, stripe } = SIDES[side], now = CAPS[dawn], top = y + 2, f = S.pad ? 10 : 5, ink = INKED(S.line);
      /** A path of the cap at its place. It is not as many px a unit up as across, and its lines are as thick as the house's. */
      const put = (path) => { let i = 0; return path.replace(/-?\d+(\.\d+)?/g, (v) => (i++ % 2 ? n(y + v * ky) : n(x + v * kx) + " ")).replace(/ +/g, " "); };
      return p("M" + n(l + f) + " " + n(top) + "C" + n(l + f * 0.6) + " " + n(g - (g - top) * 0.45) + " " + n(l + f * 0.5) + " " + n(g - (g - top) * 0.2) + " " + n(l - f) + " " + n(g) + "H" + n(r) + "V" + n(top) + "Z", DAWNS[dawn].tower, ink) +
        tassel(x + now.tip[0] * kx, y + now.tip[1] * ky, S.tassel, now.tip[2], S.line * 0.9) + p(put(now.d), cap) + p(put(now.stripes), stripe) + p(put(now.d), "none", ink) + (now.fold ? line(put(now.fold), INK, S.line * 0.8) : "") + p(put("M-43 -5Q0 3 43 -5Q48 -1 44 5Q0 13 -44 5Q-48 -1 -43 -5Z"), cap, ink);
    }
    /**
     * The front door. At the end it stands open toward us, so it is the same arched door seen at an angle: narrow, its free edge nearer and
     * so a little taller, its round window an oval. The doorway is lit and there is nothing in it.
     */
    function door(S, { end, side }) {
      const { pad, g } = S, [x, w, h] = S.door, l = x - w / 2, t = g - h, { cap } = SIDES[side], ink = INKED(S.line), pane = INKED(S.line * 0.8), knob = INKED(S.line * 0.5);
      const arch = "M" + n(l) + " " + n(g) + "V" + n(t + w / 2) + "a" + n(w / 2) + " " + n(w / 2) + " 0 0 1 " + n(w) + " 0V" + n(g) + "Z", step = rect(x - w * 0.72, g - (pad ? 5 : 3), w * 1.44, pad ? 14 : 8, STONE, INKED(S.line * 0.9) + ' rx="3"');
      if (!end) return p(arch, cap, ink) + circle(x, t + w * 0.52, w * 0.18, GLASS, pane) + circle(l + w * 0.82, g - h * 0.4, pad ? 4.5 : 2.8, YELLOW, knob) + step;
      // Where the cloth stands before most of the doorway there is only its light. Of the open door no more than a blue tip would be seen, beside the blue nightcap.
      const [cx, cy] = S.table.box, a = w * 0.4, o = l - a, up = h * 0.05, sp = t + w / 2;
      return p(arch, GLOW, ink) + step + (cx < x && cy < g - h * 0.55 ? "" : p("M" + n(l) + " " + n(g) + "V" + n(sp) + "C" + n(l) + " " + n(t + w * 0.16) + " " + n(l - a * 0.22) + " " + n(t - up * 0.4) + " " + n(l - a * 0.5) + " " + n(t - up * 0.6) + "C" + n(l - a * 0.8) + " " + n(t - up) + " " + n(o) + " " + n(t + w * 0.14 - up) + " " + n(o) + " " + n(sp - up) + "V" + n(g + up * 1.6) + "Z", cap, ink) +
        oval(l - a * 0.5, t + w * 0.5, w * 0.18 * 0.46, w * 0.19, GLASS, pane) + circle(l - a * 0.78, g - h * 0.39, pad ? 4.2 : 2.6, YELLOW, knob));
    }
    /** Leo's friends at the long window: the color of each one's paws, and how far down they sit. Who has the name of the child's own dog is not there, and Olive looks out in that place: her gray paws can be seen on the pale sill. */
    const FRIENDS = { juniper: { paw: "#c8622e", foot: 1.88 }, biscuit: { paw: "#d9a763", foot: 1.82 }, olive: { paw: "#9a9aa3", foot: 1.88 } };
    /** The long window downstairs. It is no part of the table: it is wider than a square, stands off the columns and has curtains. Leo's friends wake behind it. */
    function bay(S, { dawn, end, name, symbols }) {
      const { pad } = S, [x, y, w, h] = S.bay, { open } = DAWNS[dawn], rx = pad ? 8 : 5, round = ' rx="' + rx + '"', cloth = end && S.table.box;
      // Each friend looks over the sill with the chin on it and two paws beside it. `part` is where the head is, in parts of the window. Where the cloth stands
      // before the window's foot they look over its edge, and are as much smaller as the window is lower then (`v`), so that nobody's face is cut. In a
      // window that is tall for its width they are no larger (`s`) than leaves room for two heads beside each other.
      const shown = cloth && cloth[0] < x + w / 2 && cloth[0] + cloth[2] > x + w / 2 ? Math.min(h, cloth[1] - y) : h, v = Math.max(h * 0.4, shown), s = Math.min(v, w / 2.15), u = s * 1.9 / 40;
      const pup = (friend, part, right) => {
        const who = friend === name.toLowerCase() ? "olive" : friend, { paw, foot } = FRIENDS[who], head = w * part;
        return { dog: '<g transform="translate(' + n(head + (right ? -6.4 : 6.4) * u) + " " + n(v + s * (foot - 1)) + ") scale(" + (right ? -1 : 1) + ' 1)">' + friendOf(symbols, who, s * 1.9) + "</g>", paws: v < h ? "" : [1.5, 7.5].map((q) => rect(x + head + (right ? -q : q) * u - 2.5 * u, y + h - 2.6 * u, 5 * u, 4.4 * u, paw, ' rx="' + n(2.2 * u) + '"')).join("") };
      };
      const pups = dawn === 0 || shown < h * 0.35 ? [] : dawn < 3 ? [pup("juniper", dawn === 1 ? 0.51 : 0.45, false)] : [pup("juniper", 0.28, true), pup("biscuit", 0.74, false)];
      /** One curtain, from the window's side `a` inwards (`dir`), with the window's own round corners. */
      const curtain = (a, dir) => {
        const half = w / 2 * (1 - open), i = a + dir * half, low = i - dir * open * half * 0.35, c = Math.min(rx, Math.abs(low - a)), folds = [1, 2, 3].map((k) => "M" + n(a + dir * half * k / 4) + " 2q" + n(dir * 2) + " " + n(h * 0.5) + " 0 " + n(h - 4)).join(""), corner = "A" + n(c) + " " + n(c) + " 0 0 " + (dir > 0 ? 1 : 0) + " ";
        return p("M" + n(a) + " " + n(c) + corner + n(a + dir * c) + " 0H" + n(i) + "Q" + n(i + dir * 2) + " " + n(h * 0.6) + " " + n(low) + " " + n(h) + "H" + n(a + dir * c) + corner + n(a) + " " + n(h - c) + "Z", "#f2a6a0", INKED(S.line * 0.6)) + p(folds, "none", ' stroke="#d9827c" stroke-width="' + n(S.line * 0.7) + '"');
      };
      // What is in the window has an svg of its own, which ends at its box.
      return rect(x, y, w, h, GLOW, round) + '<svg x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '">' + pups.map((q) => q.dog).join("") + curtain(0, 1) + curtain(w, -1) + "</svg>" +
        rect(x, y, w, h, "none", INKED(S.line) + round) + rect(x - (pad ? 10 : 6), y + h - 1, w + (pad ? 20 : 12), pad ? 11 : 7, STONE, INKED(S.line * 0.8) + ' rx="2"') + pups.map((q) => q.paws).join("");
    }
    /** A low hedge along the foot of the wall, so that the house grows out of its garden. It is in flower when most is found. Where a Top Dog has put his crown before it, it has fewer round tops, so that no flower is behind the crown. */
    function hedge(S, { dawn, end, level }) {
      const { pad, g } = S, x0 = S.main[0] + (pad ? 14 : 8), x1 = S.bay[0] + S.bay[2] + (pad ? 2 : 0), m = pad ? 6 : 5, u = (x1 - x0) / m, h = pad ? 22 : 13, r = rngOf(5);
      // The cloth is before all of it.
      if (end && S.table.box[0] < S.bay[0] && S.table.box[0] + S.table.box[2] > S.bay[0] + S.bay[2] && S.table.box[1] < g) return "";
      const [cx, cy, ck] = !end && level > 3 ? crownBy(S) : [0, 0, 0], behind = cy - 17.2 * ck < g + 4 && ck > 0, left = cx < (x0 + x1) / 2, from = behind && left ? Math.max(0, Math.ceil((cx + 11.6 * ck + 2 - x0) / u + 0.2)) : 0, to = behind && !left ? Math.min(m, Math.floor((cx - 11.6 * ck - 2 - x0) / u - 0.2)) : m, start = x0 + from * u;
      if (to <= from) return "";
      let top = "M" + n(start - u * 0.2) + " " + n(g + 3) + "Q" + n(start - u * 0.2) + " " + n(g - h * 0.7) + " " + n(start + u * 0.1) + " " + n(g - h * 0.7), blooms = "";
      for (let i = from; i < to; i++) {
        top += "q" + n(u / 2) + " " + n(-h * (i % 2 ? 0.75 : 0.95)) + " " + n(u * (i === to - 1 ? 0.9 : 1)) + " 0";
        for (const j of [0, 1]) blooms += circle(x0 + u * (i + (j ? 0.72 : 0.28)) + (r() - 0.5) * 4, g - h * (0.35 + r() * 0.5), pad ? 5 : 3.2, BLOOM[(i * 2 + j) % 5], INKED(pad ? 1.3 : 0.9));
      }
      const stop = x0 + to * u + u * 0.2;
      return p(top + "Q" + n(stop) + " " + n(g - h * 0.7) + " " + n(stop) + " " + n(g + 3) + "Z", DAWNS[dawn].hedge) + (dawn > 1 ? blooms : "");
    }
    /** Where Leo does not lie before the house, a small round tree in a pot stands there, so that the wall is not bare. */
    function pot(S, { dawn }) {
      const x = S.pot, y = S.g + 3, r = 13, ink = INKED(S.line * 0.8);
      return !x ? "" : rect(x - 2, y - 26, 4, 16, TRUNK) + circle(x, y - 32, r, DAWNS[dawn].tree) + circle(x - 4, y - 36, r * 0.5, PAPER, ' opacity=".12"') + p("M" + n(x - 9) + " " + n(y - 13) + "h18l-2.500 13h-13z", "#b5654a", ink) + rect(x - 11, y - 16, 22, 5, "#b5654a", ink + ' rx="1.5"');
    }
    /**
     * At the end small flags hang along the ground floor, over Leo, or where that is too narrow along the hedge, over the three keys. They never go
     * behind his head: where there is less room over it they are smaller and hang nearly straight, and with no room there are none. A crown is before
     * the string, and a flag that would look out from behind it is left out.
     */
    function flags(S, { level, side }) {
      const { pad } = S, { x, foot, w, crown: c } = atTable(S, level), ledge = S.floors + S.band + (pad ? 13 : 8), full = pad ? 56 : 32, space = S.flags || S.side ? full : foot - 0.58 * w - ledge - (pad ? 6 : 4);
      if (space < full * 0.3 || S.table.front) return "";
      const long = Math.min(pad ? 28 : 17, space * 0.78), [x0, x1, y, sag] = S.flags || [S.bay[0] + S.bay[2] + (pad ? 26 : 13), S.main[0] + S.main[1] - (pad ? 8 : 4), ledge, Math.min(pad ? 28 : 15, space - long)], m = S.flags ? 9 : Math.round((pad ? 7 : 6) * Math.min(1.5, (pad ? 28 : 17) / long)), on = (t) => [x0 + (x1 - x0) * t, y + sag * 4 * t * (1 - t)], thin = INKED(S.line * 0.7);
      const mid = x + S.table.face * 0.26 * w, wide = 0.116 * c * w + 3, top = foot - tall(c) * w - 3;
      return p("M" + n(x0) + " " + n(y) + "Q" + n((x0 + x1) / 2) + " " + n(y + sag * 2) + " " + n(x1) + " " + n(y), "none", thin) + Array.from({ length: m }, (_, i) => {
        const [a, b] = on((i + 0.12) / m), [c, d] = on((i + 0.88) / m);
        return level > 3 && a < mid + wide && c > mid - wide && Math.max(b, d) + long > top ? "" : p("M" + n(a) + " " + n(b) + "L" + n(c) + " " + n(d) + "L" + n((a + c) / 2) + " " + n((b + d) / 2 + long) + "Z", [BLOOM[0], SHUT, SIDES[side].flag][i % 3], thin);
      }).join("");
    }

    // ---------- On the roof of a lower house ----------
    /** The upper edge of the white board along the ridge, where somebody can lie. */
    const ridgeTop = (S) => S.ridge - (S.pad ? 10 : 6);
    /** Two floors: the cat Leo tiptoes round on his walks has found the sign. Where that stands high over the ridge she is under it. She sleeps through all of it, and she is still asleep when everybody else is at breakfast. */
    function cat(S, { symbols }) {
      const [, box, drawn] = /<symbol id="dg-cat" viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/symbol>/.exec(symbols), w = S.pad ? 128 : 74, h = w * 28 / 60, onSign = S.stands === "roof" && ridgeTop(S) - S.sign.y - S.sign.h < h + 8;
      const [x, foot] = onSign ? [S.sign.x + S.sign.w * 0.6, S.sign.y + 1] : [S.main[0] + S.main[1] * 0.42, ridgeTop(S)];
      return '<svg x="' + n(x) + '" y="' + n(foot - h) + '" width="' + n(w) + '" height="' + n(h) + '" viewBox="' + box + '" overflow="visible">' + drawn + "</svg>";
    }
    /**
     * One floor: Pickle the dachshund, in the app's own shapes and colors, but as long as the house. He sleeps along the ridge in a nightcap of
     * his own, with his chin on his paws. He lifts his head, then stands up, and his middle sags a little. At the end his cap is off and his tail
     * is up. Where the child's own dog is called Pickle it is another dachshund, a red one.
     */
    function pickle(S, { dawn, side, name }) {
      const { pad } = S, open = S.stands === "roof", x0 = open ? S.feet[0] + (pad ? 22 : 13) : S.main[0] + S.main[1] * 0.12, x1 = open ? S.feet[1] - (pad ? 22 : 13) : S.main[0] + S.main[1] * 0.9, k = S.low.dog;
      const [fur, dark, pale] = name.toLowerCase() === "pickle" ? ["#c4713a", "#93502a", "#e8b98c"] : ["#8a5a36", "#5a3a24", "#b07a4a"], { cap, stripe } = SIDES[side], lies = dawn < 2, sag = lies ? 0 : 2.2, rump = (x1 - x0) / k + 0.2, drop = lies ? 6 : 0, half = (12.8 + rump) / 2, thin = INKED(S.line * 0.75 / k);
      const leg = (x, fill) => rect(x, 25.2, 4, 10.8, fill, ' rx="1.8"'), paw = (x, w, fill) => rect(x, 32.4, w, 3.6, fill, ' rx="1.8"');
      const tail = dawn === 3 ? "M" + n(rump - 3) + " 24q5 -4 3 -13" : lies ? "M" + n(rump - 3) + " " + n(24 + drop) + "q5 0 6.500 4" : "M" + n(rump - 3) + " 25.200q4 -3.200 1.600 -7.200";
      const legs = lies ? paw(6.5, 11, dark) + paw(rump - 9, 10, dark) : leg(14.4, dark) + leg(rump - 7.2, dark) + leg(10.6, fur) + leg(rump - 11.2, fur);
      const body = p("M12.800 " + n(20.4 + drop) + "Q" + n(half) + " " + n(20.4 + drop + sag) + " " + n(rump - 5) + " " + n(20.4 + drop) + "a4.800 4.800 0 0 1 0 9.600Q" + n(half) + " " + n(30 + drop + sag) + " 12.800 " + n(30 + drop) + "a4.800 4.800 0 0 1 0 -9.600z", fur) + (lies ? oval(rump - 8, 30.6, 7, 5.4, fur) + paw(rump - 14, 11, fur) : "");
      /** His patchwork quilt lies over his middle. When he stands he still has it on, and at breakfast it is off. The patches at its two ends are cut as it is. */
      const quilt = () => {
        const long = rump - 17.8, a = 12.8 + long * 0.36, b = 12.8 + long * 0.76, m = Math.round((b - a) / 5.4), back = (x) => { const t = (x - 12.8) / long; return 20.4 + drop + 2 * t * (1 - t) * sag - 1.1; }, [end0, end1] = [back(a), back(b)], top = back((a + b) / 2), up = top - (lies ? 1.6 : 0), foot = lies ? 35.8 : top + 13.4, mid = (top + foot) / 2;
        const edge = (x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return (1 - t) ** 2 * end0 + 2 * t * (1 - t) * up + t * t * end1; };
        /** Seam `i` at the height y. The first and the last are the quilt's own sides, which are 1.2 further out at its foot. */
        const seam = (i, y) => (i < 0 ? a - 1.2 * (y - end0) / (foot - end0) : i > m ? b + 1.2 * (y - end1) / (foot - end1) : a + i * (b - a) / m), patches = ["", "", "", ""];
        for (let i = -1; i <= m; i++) for (const low of [0, 1]) {
          const [l, r] = [i, i + 1].map((j) => (low ? [seam(j, mid), mid] : [seam(j, edge(seam(j, end0))), edge(seam(j, end0))])), y = low ? foot : mid;
          patches[(i + 1 + low * 2) % 4] += "M" + l.map(n).join(" ") + "L" + r.map(n).join(" ") + "L" + n(seam(i + 1, y)) + " " + n(y) + "H" + n(seam(i, y)) + "Z";
        }
        return patches.map((d, i) => p(d, ["#f29ab5", "#fff6ee", "#9ad5cb", "#ffd56e"][i])).join("") + p("M" + n(a) + " " + n(end0) + "Q" + n((a + b) / 2) + " " + n(up) + " " + n(b) + " " + n(end1) + "L" + n(b + 1.2) + " " + n(foot) + "H" + n(a - 1.2) + "Z", "none", thin);
      };
      // His collar goes round his neck: level under his head when he stands or has lifted it, and upright behind his ear where his neck lies on the ridge.
      const collar = dawn === 0 ? rect(14.6, 26.6, 2.8, 8.4, BLUE, ' rx="1.4" transform="rotate(-9 16 31)"') : lies ? rect(7.4, 27, 10.4, 2.8, BLUE, ' rx="1.4" transform="rotate(5 12 28)"') : rect(14.4, 20.4, 8, 3.2, BLUE, ' rx="1.4"');
      const eye = dawn === 0 || dawn === 3 ? line("M7.400 " + (dawn ? "17q1.700 -2 3.400 0" : "15.800q1.700 1.800 3.400 0"), EYE, 1) : circle(9.2, 16.24, 1.6, "#f6f1e8") + circle(8.8, 16.24, 0.88, EYE), capD = "M5.600 12.600C6.500 6 12 2.600 17.500 4.200C23 5.800 25.400 10.500 25.200 16L21.600 16.200C21.400 12.800 19.800 10.800 17 10.600Z";
      const nightcap = () => tassel(23.4, 15.4, 0.3, 4, S.line * 0.6 / k) + p(capD, cap) + p("M12.4 8.4L11.6 8.6L10.1 5.1L11.3 4.5ZM14.8 8.7L14.2 8.5L14.6 3.8L16 3.9ZM17.2 9.4L16.8 9L19.4 4.9L20.6 5.7ZM19.2 11.3L18.8 10.3L23.2 8.2L24 9.6Z", stripe) + p(capD, "none", thin) + p("M4.900 13.600Q10 8.600 17.600 9.600Q19 10.400 18 12Q11.500 11.400 6 15Q4.600 14.800 4.900 13.600Z", cap, thin);
      const head = '<g transform="translate(0 ' + (dawn === 0 ? 9.6 : lies ? 4.6 : 0) + ')">' + (dawn < 3 ? "" : p("M12.200 13C11.900 9.500 12.800 6.600 14.500 5.600Q15.400 5.200 16 6.200Q17.800 9.600 17.800 13Z", fur)) + circle(11.2, 17.2, 6, fur) + p("M13.600 12.400q4.800 0.800 3.200 6.400q-2.400 1.600 -4 -1.600z", dark) + circle(7.2, 19.6, 2.64, pale) + (dawn < 3 ? "" : circle(8.8, 14, 1.12, pale)) + eye + circle(5.6, 17.6, 1.6, EYE) + (dawn < 3 ? nightcap() : "") + "</g>";
      return at(x0 - 4.2 * k, ridgeTop(S) - 36 * k, k, line(tail, fur, 2.4) + legs + body + (dawn < 3 ? quilt() : "") + collar + (lies ? paw(2.5, 13, fur) : "") + head);
    }

    // ---------- Leo ----------
    /**
     * His body, his head and his bandana with its star, in the units of his drawing (100 wide, his feet on 68), since he lies and his head is where it is
     * wanted. Where his chin is down (`low`), on his paws or at the table's edge, the bandana lies there short and wide, so that all of the star is seen.
     * His crown is apart, since it is off under a nightcap.
     */
    const leoParts = (level, o, low) => {
      const whole = leoOf(Math.min(level, 3))(0, 0, 100, o), head = whole.indexOf('<g transform="rotate('), worn = level > 1 ? whole.indexOf('<path d="M58 35') : whole.length - 8;
      return [whole.slice(whole.indexOf(">") + 1, head), whole.slice(head, worn) + "</g>", low && level > 1 ? p("M57 35H80L68.500 46.500Z", BLUE, INKED(1)) + (level > 2 ? star(68.5, 40.1, 0.74) : "") : whole.slice(worn, -8)];
    };
    /** What is in those units at its place: his middle on x and his feet on `foot`. `kx` is px a unit across, under 0 where he looks to the left, and `ky` up. */
    const leoAt = (x, foot, kx, ky, inner) => '<g transform="translate(' + n(x) + " " + n(foot) + ") scale(" + n(kx) + " " + n(ky) + ') translate(-50 -68)">' + inner + "</g>";
    /** Leo's nightcap, the house's own, in the units of his drawing: its cuff is over his forehead, and its end hangs behind his ear. `ink` is the house's line in those units. */
    const nightcap = ({ cap, stripe }, ink) => {
      const d = "M58 18C56.500 12 54.500 8.500 51.500 7.500C46.500 9 45 16 45 25L37.500 25C36 6 45 -6 61 -7.500C77 -9 87 -2 88 10Z";
      return tassel(41.2, 24, 0.62, 4, ink * 0.8) + p(d, cap) + p("M87 5.2L56.5 13.3L55.1 10.6L85.6 1.9ZM76.5 -5.7L53.8 7.5L53.2 6.5L71.8 -7.1L74.3 -6.5ZM61.2 -7.5L52.4 7.2L51.6 6.8L57.2 -6.9ZM47.6 -2.7L50.5 7.3L49.5 7.7L45.3 -0.8ZM40.7 5.4L47 10.3L46 11.7L39.5 8ZM37.7 15.7L45.3 17.5L44.7 20.5L37.4 18.9Z", stripe) + p(d, "none", INKED(ink * 0.9)) + line("M51.500 7.500C53.500 3.500 57 1 61.500 1", INK, ink * 0.75) + p("M57 14.500Q72 5 87 8Q90.500 9.500 89.500 14Q74 10.500 60 20Q56.500 19 57 14.500Z", cap, INKED(ink * 0.9));
    };
    /**
     * His bed before the house: its middle and its foot, and how wide he is asleep, with his head up and sitting. In a low window held sideways the foot of
     * the page would cut the cushion. So there it is higher, and where a sign is over him he is smaller if he would touch that.
     */
    function bed(S) {
      const [x, foot, w] = S.leo, y = Math.min(foot, S.page - 0.02 * w - S.line / 2 - 2), room = S.stands === "garden" ? y - S.sign.y - S.sign.h - 14 : Infinity;
      return { x, foot: y, wide: [Math.min(w, room / 0.55), Math.min(S.up, room / 0.68), Math.min(S.sit, room / 0.77)] };
    }
    /** His cushion, on the path before the house. */
    function cushion(S) {
      const { x, foot, wide } = bed(S), k = wide[0] / 100, q = (a, b) => n(x + a * k) + " " + n(foot + b * k);
      return p("M" + q(-45, -9) + "Q" + q(0, -6) + " " + q(45, -9) + "Q" + q(51, -8) + " " + q(49, -3.5) + "Q" + q(51, 1.5) + " " + q(45, 2) + "H" + n(x - 45 * k) + "Q" + q(-51, 1.5) + " " + q(-49, -3.5) + "Q" + q(-51, -8) + " " + q(-45, -9) + "Z", "#f08c7a", INKED(S.line * 0.85)) +
        p("M" + q(-39.1, -2.6) + "H" + n(x + 39.1 * k), "none", ' stroke="' + PAPER + '" stroke-opacity=".75" stroke-width="' + n(1.5 * k) + '" stroke-linecap="round" stroke-dasharray="' + n(4 * k) + " " + n(4.25 * k) + '"');
    }
    /**
     * Where a Top Dog has put his crown for the night, its foot's middle and its px a unit: on the path beside his cushion, behind his back. It keeps off the
     * door and the keys' hedge, and off a window's round corner held sideways. It is a little smaller than on his head, so that it is before the path and not
     * before the hedge, and smaller still where what stands there leaves it less room. Where that would be under half its size, as in a low window held sideways, it stands
     * beyond the front door, under the sill of the long window.
     */
    function crownBy(S) {
      const { x, foot, wide: [w] } = bed(S), own = [x - w * 0.52, x + w * 0.52], [dx, dw] = S.door, edge = S.safe.l ? 24 : 4;
      const stands = [[-S.W, edge], own, [dx - dw * 0.75, dx + dw * 0.75], S.hedge ? [S.hedge[0], S.W] : [S.W - edge, S.W]].sort((a, b) => a[0] - b[0]), i = stands.indexOf(own);
      const y = Math.min(foot + 0.015 * w, S.page - 4), most = Math.min(w / 100, Math.max(0.007 * w, (y - S.g - 4) / 17.2)), size = (q) => Math.min(most, (stands[q + 1][0] - stands[q][1] - 4) / 25), back = size(i - 1);
      if (back >= w / 200 || i + 2 === stands.length) return [own[0] - 13 * back, y, back];
      const k = Math.min(size(i + 1), (y - S.bay[1] - S.bay[3] - 8) / 17.2);
      return [stands[i + 1][1] + 13 * k, y, k];
    }
    /**
     * Asleep at the start, his head up after the first find, and sitting up when most is found. On an iPhone held sideways he lifts himself when the garden sign is
     * there, and has his chin on its upper edge in all three. His muzzle's underside is at 59, 42 or 37 of his units then, and his nightcap's top 46 over it.
     */
    function leoNow(S, { dawn, side, level }) {
      const { x, foot, wide } = bed(S), sits = dawn === 2, up = dawn === 1, over = S.garden && S.garden.y, w = over ? Math.min(wide[dawn], (over - S.sign.y - S.sign.h - 4) / 0.465) : wide[dawn], k = w / 100, [body, head, scarf] = leoParts(level, { smile: dawn === 0, sit: sits }, dawn === 0), worn = head + scarf + nightcap(SIDES[side], S.line / k);
      const paw = (a, b, long, fill) => rect(a, b, long, 7.5, fill, ' rx="3.75"');
      const lying = () => line("M14 62Q-1 62 3 50", COAT, 6) + paw(66, 60, 26, COAT_D) + oval(42, 54, 31, 14, COAT) + rect(16, 57, 52, 11.4, COAT, ' rx="5.7"') + oval(55, 61.4, 13, 7, COAT_L) + (up ? oval(61, 51, 11, 14, COAT) + oval(66, 55, 6, 8, COAT_L) : "") + paw(16, 60.5, 25, COAT_D) + oval(22, 57, 14, 9, COAT) + paw(58, 61, 29, COAT);
      return leoAt(x, over ? over + (68 - [59, 42, 37][dawn]) * k : foot - (S.pad ? 14 : 8.5), k, k, sits ? body + worn : lying() + '<g transform="translate(' + (up ? "0 " + (over ? 5 : S.nod) : "3 22") + ')">' + worn + "</g>");
    }

    // ---------- Breakfast ----------
    /** How tall he sits with a crown on, in parts of his width, where the crown is `size` times the one he is drawn with. His head alone is 0.58. */
    const tall = (size) => 0.565 + 0.171 * size;
    /**
     * Where he sits at the table: his middle, his foot, his width, and how large his crown is on his head. The sums have the first three for a dog without one.
     * Beside the card of the long table he has all of his face. A crown stays off the windows with a number, the sign and the keys that are over him. For that he sits lower
     * behind the cloth, down to his chin, and then the crown is a little smaller, and then he is. Where he would be much smaller than without it, it goes up between two
     * windows and he sits under that gap, or it goes up before a box of flowers, whichever leaves him larger. His head is under the sills in both.
     */
    function atTable(S, level) {
      const T = S.table, { card } = T.words, [x0, foot, w0] = T.leo, y = T.front ? foot : T.box[1], own = (foot - y) / w0, left = Math.max(4, T.box[0] - 4), w = card ? Math.min(w0, (card.x - 2 - left) / 0.92) : w0, x = card ? Math.min(x0, card.x - 2 - 0.46 * w) : x0;
      if (level < 4) return { x, foot: y + own * w, w, crown: 1 };
      const boxes = S.pad ? 10 : 6, over = [[S.main[0], S.main[1], S.floors + boxes], [S.sign.x, S.sign.w, S.sign.y + S.sign.h], ...S.again.boxes.map((b) => [b.x, b.w, b.y + b.h + 5])].filter(([a, b, low]) => low < y && a < x + w / 2 && a + b > x - w / 2).map((q) => q[2]);
      const room = y - Math.max(S.safe.t, ...over) - 4, deep = T.front ? 0 : Math.max(own, Math.min(0.26, tall(1) - room / w)), fit = (high) => { const crown = Math.max(0.85, Math.min(1, (high / w + deep - tall(0)) / 0.171)), wide = Math.min(w, high / (tall(crown) - deep)); return { x, foot: y + deep * wide, w: wide, crown }; }, usual = fit(room);
      if (!T.risen || usual.w >= 0.85 * w) return usual;
      const before = fit(room + boxes + 2), free = (S.step[0] - S.win[0] - 2) / 0.232, wide = Math.min(w, free / 0.8), gaps = S.cols.slice(1).map((c, i) => (c + S.cols[i]) / 2 - T.face * 0.26 * wide).filter((v) => v + 0.46 * wide < S.W - 2 && v - 0.46 * wide > T.cap[0] + 28 * T.cap[1] + 72 * T.k + 9);
      return gaps.length && wide > before.w ? { x: gaps[gaps.length - 1], foot: y + 0.26 * wide, w: wide, crown: Math.min(1, free / wide) } : before;
    }
    /**
     * The middle and the size of his folded nightcap. Its tail hangs before the cloth, so it is as much farther out as keeps the tassel off the words, and may hang beside
     * the cloth. The words are the page's, so how wide they are is only nearly known: "How you found them" is 9.7 times its size, "What next?" 5.4 times, and a letter of the list 0.46.
     */
    function capAt(S) {
      const { cap: [x, k], words: { title, list, cols, l, r, high } } = S.table, size = list.length ? list[0].size : 0, half = (wide) => Math.min(r - l, wide) / 2;
      // The heading is the first row, and where the cap is large its tassel reaches the second.
      const second = size && 27 * k + 4 > 3 + title * high + (high / 2 - 0.36) * size, first = cols > 1 ? l : (l + r) / 2 - Math.max(half(title * (size ? 9.7 : 5.4)), second ? half(list[0].text.length * 0.46 * size) : 0);
      return [Math.max(34 * k + 1, Math.min(x, first - 7 + 21.9 * k)), k];
    }
    /** The pancakes are in the middle of the cloth, Leo is at the table with his paws on its edge, and his nightcap lies folded on the corner. How the numbers were found is on the front of the cloth. */
    function breakfast(S, { level, side }) {
      const T = S.table, { pad } = S, [x, y, w, h] = T.box, k = T.k, { x: lx, foot, w: lw, crown: size } = atTable(S, level), px = T.risen ? Math.min(T.cakes, lx - 0.46 * lw - 36 * k - 3) : T.cakes, ink = INKED(S.line), { cap, stripe } = SIDES[side], K = (...list) => list.map((v) => n(v * k)).join(" ");
      const cake = (i) => { const r = i === T.count - 1 ? 23 : [27, 25, 26, 25, 26][i]; return rect(px + ([0, 1, -1, 0.5, 1][i] - r) * k, y - (14.5 + i * 7.5) * k, 2 * r * k, 7.5 * k, i % 2 ? "#e9b568" : "#dfa356", ink + ' rx="' + n(3.7 * k) + '"'); }, top = y - (7 + 7.5 * T.count) * k;
      const syrup = "M" + n(px - 19 * k) + " " + n(top) + "q" + K(19, -4, 38, 0) + "q" + K(2, 5, -2, 5) + "q" + K(-4, 0, -5, -1) + "v" + K(8) + "a" + K(3, 3) + " 0 0 1 " + K(-6, 0) + "v" + K(-6) + "q" + K(-5, 1, -8, 0) + "v" + K(3) + "a" + K(2.6, 2.6) + " 0 0 1 " + K(-5.2, 0) + "v" + K(-4) + "q" + K(-11, 1, -11.8, -5) + "z";
      const stack = !T.count ? "" : p("M" + n(px - 36 * k) + " " + n(y - 7 * k) + "h" + K(72) + "q" + K(-6, 7, -18, 7) + "h" + K(-36) + "q" + K(-12, 0, -18, -7) + "z", GLASS, ink) + Array.from({ length: T.count }, (_, i) => cake(i)).join("") + p(syrup, "#9c5a2b", INKED(S.line * 0.75)) + rect(px - 6 * k, top - 6 * k, 12 * k, 6 * k, LIT, INKED(S.line * 0.8) + ' rx="1"');
      /** The nightcap he slept in, put down on the corner of the table. It has sunk in, and its end is folded over the edge and hangs before the cloth. */
      const [cx, ck] = capAt(S), thin = INKED(S.line * 0.95 / ck), laid = "M-17 -5C-17.500 -9 -18.500 -12 -20 -14C-22.500 -13 -23 -10 -23 -6V11H-32.500V-7C-32.500 -20 -23 -26.500 -8 -26.500C11 -26.500 22 -18 23.500 -5Z";
      const folded = at(cx, y, ck, tassel(-27.7, 10, 0.78, 0, S.line * 0.85 / ck) + p(laid, cap) + p("M22.1 -10.8L-18 -10.3L-18 -12.7L20 -14.9L21.2 -12.8ZM11.7 -22.3L-16.8 -14.9L-17.2 -16.1L6.2 -24.5L9 -23.5ZM-4.1 -26.4L-18.7 -14.6L-19.3 -15.4L-9.2 -26.5ZM-19.9 -24.7L-20.4 -14L-21.6 -14L-23.2 -23.3ZM-31.7 -13.1L-31.1 -14.9L-30.3 -16.5L-21.7 -12.7L-22.1 -11.9L-22.6 -10.4ZM-32.5 -2.3L-32.5 -6.3L-23 -5.1L-23 -1.1ZM-32.5 8L-32.5 4.2L-23 4.6L-23 8.4Z", stripe) + p(laid, "none", thin) + line("M-20 -14C-18.500 -17 -15.500 -18.500 -12 -18.500", INK, S.line * 0.75 / ck) + p("M-18 -6.500Q3 -3.500 24 -6.500Q28 -3.500 25 0H-19Q-22 -3.500 -18 -6.500Z", cap, thin));
      const m = Math.round(T.scallops * w / T.was), cloth = oval(x + w / 2, y + h + T.drop * 0.3, w * 0.515, pad ? 16 : 9, "#67a95f"), front = p("M" + n(x + 5) + " " + n(y) + "H" + n(x + w - 5) + "L" + n(x + w) + " " + n(y + h) + ("q" + n(-w / m / 2) + " " + n(T.drop) + " " + n(-w / m) + " 0").repeat(m) + "Z", PAPER, INKED(S.line * 1.2));
      // He sits as at the last step before it, with his tail up where it is seen. His paws are drawn over the table's edge, and so is his bandana where it hangs that low.
      const lk = lw / 100, edge = 68 - (foot - y) / lk, [body, head, scarf] = leoParts(level, { sit: true, smile: true }, !T.front && edge < 53), put = (inner) => leoAt(lx, foot, T.face * lk, lk, inner), paw = (a, b, long, fill) => rect(a, b, long, 7.6, fill, ' rx="3.8"');
      const sitting = body.replace("M20 62Q2 62 4 48", T.front ? "M22 58Q2 56 8 36" : T.risen ? "M24 46Q10 40 14 20" : "M22 56Q4 48 13 26") + head + (level > 3 ? crown(76, 11.5 - 0.5 * size, size) : "");
      // A dog who has grown has no napkin on, so that his bandana is seen.
      const napkin = level > 1 ? "" : p("M57 35Q66 41 78 36L79 40Q76 54 66 56Q58 50 57 35Z", PAPER, INKED(S.line * 0.8 / lk)) + [[62, 42], [69, 43], [75, 41], [65, 49], [71, 50]].map(([a, b]) => circle(a, b, 1.5, "#f08c8c")).join("");
      return T.front ? cloth + front + stack + folded + put(sitting + scarf) : cloth + put(sitting + napkin) + front + stack + folded + put(paw(72, edge - 5.4, 17, COAT_D) + paw(64, edge - 4.6, 19, COAT) + scarf);
    }

    // ---------- The two drawings ----------
    /** All that is behind the windows. */
    const behind = (S, m) => heavens(S, m) + garden(S, m) + wall(S, m) + roof(S, m) + feet(S) + pot(S, m) + tower(S, m) + (covered(S) ? "" : bay(S, m) + hedge(S, m) + (m.end && !S.flags ? flags(S, m) : "") + door(S, m)) + (!S.down ? "" : S.low ? pickle(S, m) : cat(S, m));
    /** Sideways the keys are on a clipped hedge with round tops, as on the walk, from its left edge to the window's side and down to its foot. At the end only three keys are on it, so it ends at the path, which goes on before it. */
    function keysHedge(S, { dawn, end }) {
      const [x, y, bump] = S.hedge, foot = end ? S.walk[0] + 3 : S.page + 6, m = Math.round((S.W + 12 - x) / bump), u = (S.W + 12 - x) / m;
      return p("M" + n(x) + " " + n(foot) + "V" + n(y + u * 0.45) + ("a" + n(u / 2) + " " + n(u * 0.45) + " 0 0 1 " + n(u) + " 0").repeat(m) + "V" + n(foot) + "Z", outside(HEDGE, dawn), INKED(3));
    }
    /** All that is before them: the keys' hedge, Leo on his cushion or at breakfast, and the posts of the sign that stands in the garden. A garden sign is before Leo, so he is not there then, but on an iPhone held sideways, where he looks over it. */
    function front(S, m) {
      const T = m.end ? S.table : null, sign = S.garden || (T && T.beside), phone = S.side && !S.pad;
      const posts = !sign || (phone && m.end) ? "" : [0.17, 0.83].map((t) => post(sign.x + sign.w * t, sign.y + sign.h - 6, sign.posts || Math.max(sign.y + sign.h + 20, S.walk[1] + 6), S.pad ? 18 : 11, S.line)).join("");
      const leo = m.end ? (T.stays && !T.beside ? cushion(S) : "") + breakfast(S, m) : !S.garden ? cushion(S) + (m.level > 3 ? crown(...crownBy(S)) : "") + leoNow(S, m) : S.stands === "garden" ? leoNow(S, m) : "";
      return (S.hedge ? keysHedge(S, m) : "") + (m.end && S.flags && !T.beside ? flags(S, m) : "") + leo + posts;
    }
    /** The picture at the bar's end: a window with its lamp on. */
    const goal = '<svg viewBox="0 0 40 40" focusable="false">' + circle(20, 20, 18.5, GLOW, INKED(3)) + rect(12, 11, 16, 18, PAPER, INKED(2)) + p("M20 11v18M12 20h16", "none", INKED(2)) + "</svg>";

    return Object.freeze({ behind, front, window: windowOf, windows, sky, colors, SIDES, goal });
  })();

  // ---------- Leo's Dash: the long dogs ----------

  /**
   * The app's look of Leo's Dash (owner, 2026-12-04, plans/286-leos-dash.md): a street full of sleeping sausage dogs. A fact is a dog, his sweater holds its
   * numbers, and the longest one of them lies across the foot and has the words on his sweater. A dog whose box is chosen wakes up, and one whose fact is finished is glad.
   *
   * longDogs(symbols, d, SIZE, scene, B) draws it all in layers, and look.js puts them one over the other: place, leaves and leo (or leo first: `ahead`), bed, ground, dogs, patches, grass, longest. `d` and `SIZE` are a window's sizes (dashWindow in look.js), so this is
   * drawn in the drawing's own px. `scene` is what happens: `like` is "start", "right", "miss", "short" (Leo is back) or "end", and it says if it is paused, has the stopwatch, is on the Division side, which box has
   * just opened, if its padlock was shaken (`tilted`), the errand, and the child's own dog. `B` is the board: its cells, its facts and the line. Nothing here knows an answer that is not on the board: a box that is open or locked has its
   * number only to say how wide all the boxes are.
   *
   * Nothing here has a style or an id. So the sky's colors are given back, for the style sheet to paint, and what would be cut by a clipPath is drawn in its cut shape.
   */
  const LONG_DOGS = (() => {
    const n = (v) => (typeof v === "number" ? String(Math.round(v * 100) / 100) : v);
    const C = { ink: INK, muted: "#44505f", white: "#ffffff", yellow: "#f5c13e", blue: "#2c5ba6", blueSoft: "#e3ecfa", purple: "#6a4fa3", good: "#16733d", goodSoft: "#e0f3e6", miss: "#eef1f5", pane: "#cfe8f8" };
    const INKED = (w) => ' stroke="' + C.ink + '" stroke-width="' + n(w) + '" stroke-linejoin="round"';
    const rect = (x, y, w, h, fill, more = "") => '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(Math.max(0, w)) + '" height="' + n(Math.max(0, h)) + '" fill="' + fill + '"' + more + "/>";
    const circle = (x, y, r, fill, more = "") => '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '" fill="' + fill + '"' + more + "/>";
    const p = (d, fill, more = "") => '<path d="' + d + '" fill="' + fill + '"' + more + "/>";
    /**
     * The app's own drawings by their ids (dog-art.js), with the light page's colors for the classes they have. They are taken apart here and drawn in other colors, which a `use` can't do.
     * `symbols` is dog-art.js's text, as longDogs got it.
     */
    let symbols = "";
    const FILLS = { "f-sur": "#ffffff", "f-sur2": "#f6f8fb", "f-line": "#c9d2dd", "f-muted": "#586473", "f-text": C.ink, "f-acc": C.yellow, "f-blue": C.blue, "f-bsoft": C.blueSoft, "f-good": C.good, "f-gsoft": "#e1f4e8", "f-bad": "#b42318", "f-paint": "#f6d365", "f-roof": "#c8483c" };
    const STROKES = { "s-line": "#c9d2dd", "s-blue": C.blue, "s-sur": "#ffffff", "s-text": C.ink, "s-muted": "#586473" };
    const painted = (inner) => inner.replace(/ ?class="([^"]*)"/g, (_, names) => " " + names.split(" ").map((c) => (FILLS[c] ? 'fill="' + FILLS[c] + '"' : STROKES[c] ? 'stroke="' + STROKES[c] + '"' : "")).filter(Boolean).join(" "));
    function sym(id, x, y, w, h, flip = false) {
      const m = new RegExp('<symbol id="' + id + '" viewBox="([^"]+)"[^>]*>([\\s\\S]*?)</symbol>').exec(symbols);
      const s = '<svg x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '" viewBox="' + m[1] + '" overflow="visible">' + painted(m[2]) + "</svg>";
      return flip ? '<g transform="translate(' + n(2 * x + w) + ' 0) scale(-1 1)">' + s + "</g>" : s;
    }
    /** A friend of Leo's, his feet at [x, foot], `w` wide. He looks to the left, or with `flip` to the right. */
    const friend = (who, x, foot, w, flip = false) => sym((["scout", "daisy"].includes(who) ? "dg-park-dog-" : "dg-friend-") + who, x - w / 2, foot - w * 0.9, w, w * 0.9, flip);
    /** The look's two lines of hills, their foot on `foot`, `k` times their size (1 is 140 tall). */
    const hills = (W, foot, k, far, near, dx = 0) => {
      let a = "M0 140V90", b = "M0 140V106";
      for (let x = 0; x < (W + dx) / k + 640; x += 640) {
        a += "Q" + (x + 80) + " 10 " + (x + 160) + " 70T" + (x + 320) + " 60T" + (x + 480) + " 70T" + (x + 640) + " 90";
        b += "Q" + (x + 110) + " 58 " + (x + 220) + " 100T" + (x + 430) + " 96T" + (x + 640) + " 106";
      }
      return '<g transform="translate(' + n(-dx) + " " + n(foot - 140 * k) + ") scale(" + n(k) + ')">' + p(a + "V140Z", far) + p(b + "V140Z", near) + "</g>";
    };
    /** The grass's round edge over what is above it. */
    const scallops = (W, y, s, color) => p("M0 " + n(y + s) + ("q" + n(s / 2) + " " + n(-s * 0.95) + " " + n(s) + " 0").repeat(Math.ceil(W / s)) + "Z", color) + rect(0, y + s - 0.5, W, 4, color);
    const tufts = (points, color, k) => p(points.map(([x, y]) => "M" + n(x) + " " + n(y) + "q" + n(-k) + " " + n(-7 * k) + " " + n(-5 * k) + " " + n(-10 * k) + "M" + n(x) + " " + n(y) + "v" + n(-12 * k) + "M" + n(x) + " " + n(y) + "q" + n(k) + " " + n(-7 * k) + " " + n(5 * k) + " " + n(-10 * k)).join(""), "none", ' stroke="' + color + '" stroke-width="' + n(2.2 * k) + '" stroke-linecap="round"');
    /** The map's own padlock, its middle at [x, y] and `h` tall. */
    const lock = (x, y, h) => MAP.lock.replace("<svg", '<svg x="' + n(x - h * 0.4) + '" y="' + n(y - h / 2) + '" width="' + n(h * 0.8) + '" height="' + n(h) + '" overflow="visible"');
    const oval = (x, y, rx, ry, fill, more = "") => '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + fill + '"' + more + "/>";
    const line = (d, color, w, more = "") => p(d, "none", ' stroke="' + color + '" stroke-width="' + n(w) + '" stroke-linecap="round" stroke-linejoin="round"' + more);
    /** The same with flat ends, for the stripes of a sock and for a collar. */
    const band = (d, color, w, more = "") => p(d, "none", ' stroke="' + color + '" stroke-width="' + n(w) + '"' + more);
    /** A drawing with its [0, 0] at [x, y], `k` px a unit, turned by `turn` degrees. `flip` makes it look to the left. */
    const put = (x, y, k, inner, turn = 0, flip = false) => '<g transform="translate(' + n(x) + " " + n(y) + ")" + (turn ? " rotate(" + n(turn) + ")" : "") + " scale(" + n(flip ? -k : k) + " " + n(k) + ')">' + inner + "</g>";
    /** A color `t` of the way from one to the other. */
    const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");

    // ---------- Leo ----------
    // The app's own dog: the circle of his head, his muzzle, ear, collar and coat are dogMarkup's (app.js), in its units (he is 100 wide and
    // the ground is at 68), and his body is one round shape, as there. His legs are longer than there and bend, so that he can
    // gallop. He is dressed to run, in four striped knee socks.

    const COAT = "#e8c87a", SHADE = "#c9a45a", CREAM = "#f9ecc9", DARK = "#3a2718", SOCK = "#d8506a", SOCK2 = "#fff6ee", PINK = "#ee8a94";
    /** A sock on a leg of his far side is a little darker, as that leg is, so two legs never run into one. */
    const FAR = { [SOCK]: "#b9415a", [SOCK2]: "#eed9d0" };
    /** How far Leo puts his head to one side at a miss. Only he and the chosen dog do, so that a child who is not right is not stared at by a crowd. */
    const TILT = -17;
    /**
     * A leg: from the hip (`hip` is the path's start) to the top of the sock, along a curve to the ankle, and to the toe. `s` is
     * the sock: [top x, y, the curve's middle x, y, ankle x, y]. The stripes are dashes along the curve, so they bend with the leg.
     */
    function leg(hip, s, toe, w, coat, dressed = true) {
      const [x0, y0, cx, cy, x1, y1] = s, curve = "Q" + [cx, cy, x1, y1].map(n).join(" "), sock = "M" + n(x0) + " " + n(y0) + curve, foot = "M" + n(x1) + " " + n(y1) + "L" + toe.map(n).join(" ");
      const bare = line(hip + "L" + n(x0) + " " + n(y0) + curve + "L" + toe.map(n).join(" "), coat, w), dye = (c) => (coat === SHADE ? FAR[c] : c);
      if (!dressed) return bare;
      const l = Math.hypot(cx - x0, cy - y0), ux = (cx - x0) / l, uy = (cy - y0) / l, r = w / 2 - 0.5;
      return bare + band(sock, dye(SOCK2), w + 1) + line(foot, dye(SOCK2), w + 1) + band(sock, dye(SOCK), w + 1, ' stroke-dasharray="2.6 2.6" stroke-dashoffset="-2.8"') + line(foot, dye(SOCK), w + 1) + line("M" + n(x0 - uy * r) + " " + n(y0 + ux * r) + "L" + n(x0 + uy * r) + " " + n(y0 - ux * r), dye(SOCK), 3);
    }
    /** The paw without a sock: round, with two lines between its toes, turned by `turn`. */
    const paw = (x, y, turn = 0) => put(x, y, 1, oval(0, 0, 6.8, 5.6, COAT) + line("M3 -2.4V1.2M0 -2V1.6", SHADE, 1.2), turn);
    /** His head from the side, its middle at [0, 0]. `flies` throws both ears back in the wind, and `pants` lets his tongue fly with them. */
    const EAR = p("M-8 -13q-13 4 -9 24q7 1 11 -6z", SHADE), EAR_FLIES = p("M-3 -11.5C-12 -16 -25 -14 -35 -7.5C-37 -4 -33 -0.5 -27 -0.5C-17 0.5 -6 -1 -2 -6Z", SHADE), EAR_FAR = p("M-3 -12Q-12 -21 -25 -23Q-32 -22 -31 -16Q-23 -9 -9 -8Z", "#b8934c");
    /** The far ear in the wind where the bar is right over him: it lies flatter, so its tip is clear of the bar. */
    const EAR_FLAT = p("M-3 -12Q-12 -17.4 -25 -17.6Q-32 -16.8 -31 -11.6Q-23 -6.4 -9 -7Z", "#b8934c");
    const face = (o = {}) => (o.collar ? rect(-16, 8, 16, 6, C.yellow, ' rx="3"') + circle(-8, 16, 2.6, C.blue) : "") + (o.flies ? (o.flat ? EAR_FLAT : EAR_FAR) : "") + (o.licks ? line("M13 9Q18 11.5 22 5.5", PINK, 4.6) : "") + (o.pants ? p("M14 10C12 16 6 21.5 -2 21C-7 18.5 -3 13 4 10.5Z", PINK) : "") + circle(0, 0, 15, COAT) + oval(10, 6, 9, 6, CREAM) + circle(16, 4, 3, DARK) + (o.smile ? line("M-1 -3q4 -5 8 0", DARK, 2) : circle(3, -4, 2.6, DARK)) + (o.flies ? EAR_FLIES : EAR) + crown(o.level, o.slips);
    /** His neck, from the body to the head. The collar lies round it: a curve that hangs a little on the body's side. `at` is how far up it sits. From `level` 2 he has his bandana there. */
    function neck(x0, y0, x1, y1, w, at, level) {
      const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l, uy = (y1 - y0) / l, cx = x0 + (x1 - x0) * at, cy = y0 + (y1 - y0) * at, r = w / 2 + 0.2;
      return line("M" + n(x0) + " " + n(y0) + "L" + n(x1) + " " + n(y1), COAT, w) + band("M" + n(cx + uy * r) + " " + n(cy - ux * r) + "Q" + n(cx - ux * 6) + " " + n(cy - uy * 6) + " " + n(cx - uy * r) + " " + n(cy + ux * r), C.yellow, 4.6) + (level > 1 ? "" : circle(cx - uy * r * 0.72 - ux * 3.6, cy + ux * r * 0.72 - uy * 3.6, 2.8, C.blue)) + bandana(level, cx, cy, ux, uy, r);
    }
    /** His body along a curve, 29 thick. The cream of his belly is the same shape under it, moved down, so that it is always a rim along the belly and never a spot on his side. */
    const trunk = (d, dx, dy, w = 29) => line(d, CREAM, w) + '<g transform="translate(' + dx + " " + dy + ')">' + line(d, COAT, w) + "</g>";
    /** The start. He asks them to play: elbows and forelegs flat on the ground, back end up, tail up. The ground is at y 68. Where the bar is right over him (`low`) his tail is bent back more, so that its tip ends under the bar and not at it. */
    const leoBows = (level, low) => line(low ? "M17 26C9 24 1.5 16 3.5 4" : "M17 26C5 19 3 6 12 -4", COAT, 6.5) + leg("M33 40L31 46", [31, 48, 30.5, 55, 33, 60.5], [38, 62], 8.6, SHADE) + leg("M60 52L74 58.6", [98, 59.2, 104, 59.4, 109, 59.4], [113.5, 59.4], 8.6, SHADE) +
      trunk("M27 31C37 34 46 41 55 49", 1.4, -3.2) + circle(57, 48, 14.4, COAT) + oval(25.5, 31, 14, 13.5, COAT) + p("M11.6 30C10 37 9.4 42 9.4 48H19.4C21 45 29 44 34 37L30 28Z", COAT) + leg("M14.4 44L14.4 47", [14.2, 49, 13.6, 55.5, 16, 61], [21.5, 62.5], 9.8, COAT) +
      leg("M54 52L62 61.5", [75, 62.6, 82, 62.6, 88, 62.5], [92.5, 62.5], 9.8, COAT) + neck(55, 42, 77, 30, 19, 0.46, level) + put(82, 25, 1, face({ level }), -8);
    /** Right. Full gallop: all four legs stretched, his ears and tail in the wind, one back paw bare. His middle is at [0, 0], and he is about 135 wide. */
    const leoGallops = (level, low) => line("M-28 -5C-39 -9 -38 -25 -53 -33", COAT, 6.2) + leg("M-14 4L-25 12", [-30, 15.5, -38, 20.5, -47, 22], [-52.5, 21.5], 8.6, SHADE) + leg("M16 5L27 12", [32, 15.5, 41, 20.5, 49, 20.5], [54.5, 19.5], 8.6, SHADE) +
      trunk("M-17 2C-6 -5 6 -7 18 -4", 0.4, -3.2) + circle(19, -5.8, 14, COAT) + oval(-22, 2.5, 12.5, 11.5, COAT, ' transform="rotate(24 -22 4)"') + line("M-22 4L-32 8", COAT, 14) +
      leg("M-22 3L-36 8.5", [-40, 10, -49, 12, -58, 8], [-61, 6], 9.8, COAT, false) + paw(-61.5, 6, 205) + leg("M20 1L36 4.5", [41, 5.6, 50, 7, 57.5, 3.5], [62, 1], 9.8, COAT) + neck(20, -8, 36, -23, 18, 0.3, level) + put(41, -28, 1, face({ smile: true, flies: true, flat: low, level, slips: -34 }), -5);
    /**
     * He has run and is back: he sits and is glad, with one bare foot. This is how a child sees him while they work out the next
     * fact, when nothing may move. He sits on [0, 0] and looks to the right.
     */
    const leoSits = (level) => line("M-24 -9C-38 -9 -47 -18 -44 -33", COAT, 6.5) + leg("M18 -38L24 -26", [25.5, -23.5, 26, -14, 25.5, -8.5], [31, -5.7], 8.6, SHADE) +
      trunk("M-9 -18C-5 -27 1 -35 9 -41", -2.8, -1.2, 28) + oval(-11, -16, 17.5, 16, COAT) + leg("M11 -38L14.5 -26", [15, -23, 15.5, -14, 15, -8], [20.5, -5.5], 9.8, COAT) +
      line("M-14 -5.4L4 -5.4", COAT, 10.8) + paw(4.5, -5.7) + line("M-19 -21C-9 -27 2 -21 3 -11", SHADE, 1.6) + neck(9, -42, 14, -57, 19, 0.46, level) + put(19, -64, 1, face({ smile: true, level }), 4);
    /**
     * A miss. He sits with his face to us and his head to one side, as dogs do when they did not catch a word. He is made of the
     * shapes of leoBehind, in the drawing,: the same seat and the same ears, seen from the other side. He sits on [0, 0].
     */
    function leoTilts(level) {
      const front = (x) => leg("M" + x + " -32V-24", [x, -22, x, -14, x, -8], [x, -4.6], 10, COAT);
      return line("M22 -8Q42 -8 44 -24", COAT, 7) + p("M-18 0Q-28 0 -28.5 -9Q-30 -32 -16 -46H16Q30 -32 28.5 -9Q28 0 18 0Z", COAT) + p("M-9 -46H9Q13 -30 7 -6H-7Q-13 -30 -9 -46Z", CREAM) +
        line("M-29 -5H-22", SHADE, 10) + line("M29 -5H25", SOCK, 10.4) + band("M25.4 -5H19.4", SOCK2, 10.4) + band("M23.4 -5H21.4", SOCK, 10.4) + front(-8) + front(8) + rect(-15, -51, 30, 7, C.yellow, ' rx="3.5"') + circle(0, -43, 3.2, C.blue) + bandana(level, 0, -48, 0, -1, 14) +
        '<g transform="translate(0 -50) rotate(' + TILT + ') translate(0 -15)">' + circle(0, 0, 19.5, COAT) + p("M-12 -15Q-32 -13 -29 14Q-26 20 -19 17Q-13 10 -13.5 -2Z", SHADE) + p("M12 -15Q32 -13 29 14Q26 20 19 17Q13 10 13.5 -2Z", SHADE) + oval(0, 7.5, 11, 8.6, CREAM) + oval(0, 3.6, 4, 3.1, DARK) + line("M0 6.5V9.5M0 9.5Q-3 12.5 -5.5 10.5M0 9.5Q3 12.5 5.5 10.5", DARK, 1.3) + circle(-7.6, -4.4, 2.9, DARK) + circle(7.6, -4.4, 2.9, DARK) + put(0, 0, 1.3, crown(level)) + "</g>";
    }
    /**
     * A pause. He lies flat in the street with his chin on his paws and sleeps, as the whole heap does. He is made of the shapes of leoSits: the same seat, the same
     * thigh, the same head. He lies on [0, 0] and looks to the right.
     */
    const leoSleeps = (level) => line("M-36 -9C-50 -14 -58 -9 -60 -3.4C-57 -3 -50 -3.2 -44 -3.4", COAT, 6.5) + leg("M8 -10L18 -5.6", [24, -5.4, 34, -5.6, 46, -5.5], [51, -5.5], 8.6, SHADE) +
      trunk("M-24 -15.4C-14 -20 0 -19.4 12 -15.6", -0.4, -1.4, 27) + oval(-25, -16, 18.5, 16, COAT) + line("M-28 -5.4L-14 -5.4", COAT, 10.8) + paw(-13.5, -5.7) + line("M-33 -20C-23 -27 -11 -22 -10.5 -11.5", SHADE, 1.6) +
      leg("M8 -8L14 -5.4", [20, -5.2, 28, -5.4, 40, -5.2], [45, -5.2], 9.8, COAT) + neck(6, -18, 25, -20, 19, 0.3, level) + put(32, -20.4, 1, face({ smile: true, level }).replace("M-1 -3q4 -5 8 0", "M-1 -4q4 4.4 8 0"), 8);
    /**
     * He loses the sock of his near hind foot in his first run (it lands on the longest dog's nose). As long as no fact is finished he still has it on, so the poses
     * that show a bare foot there get this over it: a first miss before anything is right, a pause, and the start where he sits.
     */
    const SOCK_LIES = band("M-24 -5.4H-15", SOCK2, 11.8) + band("M-24 -5.4H-21.4M-18.8 -5.4H-16.2", SOCK, 11.8) + line("M-13.4 -5.4H-12", SOCK, 11.8);
    const SOCK_ON = {
      miss: line("M-29 -5H-25", SOCK, 10.4) + band("M-25.4 -5H-19.4", SOCK2, 10.4) + band("M-23.4 -5H-21.4", SOCK, 10.4),
      sleeps: SOCK_LIES, short: put(18, 0, 1, SOCK_LIES)
    };
    const BALL = () => sym("dg-ball", 0, 0, 20, 20).replace(/<ellipse[^>]*opacity="0.12"\/>/, "");
    /** His head with the ball in his mouth: the ball is behind his muzzle's upper half, so that he holds it. */
    const faceBall = (level) => face({ smile: true, flies: true, level, slips: -34 }) + put(7.5, 3, 0.95, BALL()) + p("M1.5 5Q7 -0.5 15 0Q20 1.5 19 5.5Q14 9.5 2.5 9.5Z", CREAM) + circle(16.6, 2.6, 3, DARK);
    /** A scoop of the app's ice cream, 18 across, its middle at [0, 0]: the pink one on the side of its cart, with berry sauce, so that it can be seen on a pink street in the morning too. (The sauce is not quite the red of the socks: on the Division side those are dyed by their color, and the sauce stays.) */
    const SCOOP = circle(0, 0, 9, "#f3a6c0") + p("M-8.8 3.4Q-8.6 7.6 -5.6 6.8Q-3.4 9.6 -0.7 7.2Q1.8 9.6 3.8 6.8Q8 7.8 8.8 3.4Z", "#f3a6c0") + p("M-8.9 -1.2A9 9 0 018.9 -1.2Q8.6 2.4 6.2 1.4Q4.6 0.2 3.6 2.2Q2.2 5.6 0.2 2.8Q-0.9 1 -2.6 1.8Q-4.4 4.2 -5.6 1.6Q-8 2.2 -8.9 -1.2Z", "#d64f6b");
    /** One in its wafer, which stands on its tip at [0, 0]. It is 33 tall with the scoop. */
    const CONE = p("M-7.6 -19H7.6L0.8 0H-0.8Z", "#e39b3a") + put(0, -24, 1, SCOOP);
    /** The same one with a wafer's lines, for where it is so small and so half hidden that its shape alone doesn't say wafer. */
    const WAFER = line("M-5.6 -17L-1.6 -8M-1 -17L2.6 -8M5.6 -17L1.6 -8M1 -17L-2.6 -8", "#c0741f", 0.9);
    /** The end. He rides on the longest dog: he sits astride, one leg hangs down on our side, and his front paws hold on to the dog's head. With the cone, the paw of his far side is round the wafer, and the wafer's tip looks out under it. The back he sits on is at y 0. */
    const leoRides = (level, holds = "ball") => (holds ? line("M-9 -13C-20 -12 -27 -24 -40 -22", COAT, 6.5) : "") + (holds === "cone" ? put(62, -33, 1, CONE, 4) + leg("M26 -33L40 -27", [45, -26.5, 52, -29, 58.5, -36], [65, -41.5], 8.6, SHADE) : leg("M28 -31L42 -31", [47, -31, 53, -30.5, 58, -29], [62, -27.5], 8.6, SHADE)) +
      trunk("M3 -15C8 -22 14 -28 21 -33", -2, -2.4, 27) + circle(21.8, -33.6, 13.6, COAT) + oval(-1, -13, 14, 12.5, COAT) + line("M0 -9L11 -1", COAT, 15) + leg("M12 0L13 4", [13, 6, 12.5, 10, 10.5, 13], [10, 15], 9.8, COAT, false) + paw(13, 16.5, 12) +
      leg("M20 -30L34 -27", [41, -25.6, 46, -24.6, 51, -25], [55.5, -25.6], 9.8, COAT) + neck(22, -37, 33, -52, 18, 0.4, level) + put(38, -59, 1, holds === "ball" ? faceBall(level) : face({ smile: true, flies: true, level, slips: -34, licks: holds === "cone" }), 2);

    // ---------- Leo's coat, and what he has earned ----------
    // Leo is the child's own dog, so he has the coat they picked, and he wears what he has earned (dogMarkup in app.js, and the coats
    // and levels in app.css). 1 is the plain collar, 2 a blue bandana, 3 a star on it, 4 a crown too. All of his poses take all of them.

    /** A drawing of Leo in another coat. He is drawn in the blonde one, and each of its four colors has its own in the others. In the app they are the classes coat, coat-d and coat-l, and one more for the ear on his far side. */
    const COATS = { brown: { [COAT]: "#c58b55", [SHADE]: "#a46f3f", [CREAM]: "#f1dcc0", "#b8934c": "#8f5d33" }, grey: { [COAT]: "#9aa3ad", [SHADE]: "#717b86", [CREAM]: "#dfe4ea", "#b8934c": "#616a74" } };
    const coated = (svg, coat) => (COATS[coat] ? svg.replace(/#(e8c87a|c9a45a|f9ecc9|b8934c)/g, (c) => COATS[coat][c]) : svg);
    /**
     * The app's bandana, with its own size, on any neck: its long side is where the collar is ([cx, cy], across the neck, whose way to the
     * head is [ux, uy] and which is `r` wide to each side), and its point hangs half way between straight down and away from his head.
     * So it points down when he sits and also when he bows or runs. The star is the app's own, too.
     */
    function bandana(level = 1, cx, cy, ux, uy, r) {
      if (level < 2) return "";
      const a = r + 1.4, l = Math.hypot(ux, 0.8 - uy), long = 1.9 * r, A = [cx + uy * a, cy - ux * a], B = [cx - uy * a, cy + ux * a], T = [cx - (ux / l) * long, cy + ((0.8 - uy) / l) * long], way = (v) => v.map(n).join(" "), x = (A[0] + B[0] + T[0]) / 3, y = (A[1] + B[1] + T[1]) / 3;
      return p("M" + way(A) + "Q" + way([cx - ux * 3, cy - uy * 3]) + " " + way(B) + "L" + way(T) + "Z", C.blue, INKED(1)) + (level > 2 ? put(x, y, r / 11, p("M0 -5.5l1.9 4 4.4.5-3.3 3 .9 4.3-3.9-2.2-3.9 2.2.9-4.3-3.3-3 4.4-.5z", C.yellow, INKED(1))) : "");
    }
    /** A crown takes room over his head. At a gallop he is right under the bar, so there he is a little smaller with it, a little lower, and a little to the left, where no corner of the count is over its highest point: it never touches the bar or the count, and he is still more than 200 px wide on an iPhone. */
    const crowned = ([x, y, k, ...rest], has, u) => (has ? [x - 4 * u, y + 5.5 * u, k * 0.97, ...rest] : [x, y, k, ...rest]);
    /** The app's crown, on a head of 15 whose middle is at [0, 0]. `slips` moves it along his skull: at a gallop it slips to the back, so it also takes no more room over him. */
    const crown = (level = 1, slips = 0) => (level > 3 ? put(0, 0, 1, p("M-10 -13.6l-1 -13 6 6 5 -9 5 9 6 -6 -1 13z", C.yellow, INKED(1.2)), slips) : "");

    // ---------- The errands ----------
    // The app takes turns with three things Leo wants: the lost ball, a friend, and the ice cream cart. All three have been in the
    // longest dog's sweater the whole time, and a bit of each looks out at his back, always at the same place and about as large: a bit of
    // green, the ears of somebody who sleeps in there, or a scoop of ice cream. So a child can guess what it is, and gets the same joke
    // again, only sillier. (The scoop stands in its wafer, as the cone on the cart's roof does.) At the end he is up, and what was in his sweater comes along on its own feet, or its own wheels: for the friend and the cart
    // his sweater has a second collar. What Leo wanted is what a child sees second, after Leo's face: it is in his mouth, or right behind him and nearly as large as he is.
    // Nothing here says how many facts there are or what a number is.

    /** What a scene says about the errand and about Leo: `errand` is "ball", "friend" or "cart", `friend` is which one, `coat` is "blonde", "brown" or "grey", `level` is 1 to 4, `name` is what the child calls the dog, and `found` is the end's line. */
    const errandOf = ({ errand = "ball", friend = "pepper", coat = "blonde", level = 1, name = "Leo", found = "" }) => ({ is: errand, who: errand === "friend" ? friend : "", coat, level, name, found });
    /**
     * Nobody is in a picture twice. The friends behind the hedge, in the leaves and on the longest dog's back are always the same five
     * (Juniper, Pepper, Olive, Mabel, Biscuit). If one of them is the errand's friend, or the child's own dog has that name, Pickle
     * stands there instead, then Scout, then Daisy. So it is the same one through the whole puzzle.
     */
    function standIns(Q) {
      const away = [Q.who, Q.name.toLowerCase()], free = ["pickle", "scout", "daisy"].filter((v) => !away.includes(v)), map = {};
      for (const v of ["juniper", "pepper", "olive", "mabel", "biscuit"]) map[v] = away.includes(v) ? free.shift() : v;
      return (v) => map[v] || v;
    }
    /**
     * A friend's shut eye, in the place of the eye in the app's drawing: a smile, as Leo's is when he is glad, or with `sleeps` a curve that
     * hangs, as the sleeping dogs' on the board. Mabel and Pickle have a white eye with a dot in it.
     */
    function shutEye(svg, sleeps) {
      const arc = (ink) => (_, x, y) => '<path d="M' + n(x - 1.9) + " " + n(Number(y) + (sleeps ? -0.6 : 0.7)) + "q1.9 " + (sleeps ? 2.6 : -2.6) + ' 3.8 0" fill="none" stroke="' + ink + '" stroke-width="1.1" stroke-linecap="round"/>';
      return svg.replace(/<circle cx="[\d.]+" cy="[\d.]+" r="1\.76" fill="#fffaf0"\/>\s*<circle cx="([\d.]+)" cy="([\d.]+)" r="1\.04" fill="#3a2718"\/>/, arc("#fffaf0"))
        .replace(/<circle cx="[\d.]+" cy="[\d.]+" r="1\.6" fill="#f6f1e8"\/>\s*<circle cx="([\d.]+)" cy="([\d.]+)" r="0\.88" fill="#1f140c"\/>/, arc("#1f140c"))
        .replace(/<circle cx="([\d.]+)" cy="([\d.]+)" r="1\.[23]\d*" fill="#3a2718"\/>/, arc("#3a2718"));
    }
    /**
     * The app's own drawing of a friend, taken apart, so that only his head can look out of something. He is 40 by 36 and looks to the
     * left: four legs, then his tail and his body (so many shapes as BODY says), then his head with the collar at the end.
     */
    const BODY = { pepper: 4, olive: 3, biscuit: 6, pickle: 2, mabel: 5, juniper: 4, scout: 3, daisy: 5 };
    function partsOf(who, mood = "glad") {
      const plain = friend(who, 20, 36, 40), all = (mood === "awake" ? plain : shutEye(plain, mood === "asleep")).match(/<(rect|path|circle|ellipse)\b[^>]*\/>/g), fill = (v) => /fill="(#\w+)"/.exec(v)[1];
      const top = all.slice(4 + BODY[who]), skull = top.find((q) => /^<circle.*r="(6|6\.4|6\.8|7\.2|7\.6)"/.test(q)), num = (a) => Number(new RegExp(" " + a + '="([\\d.]+)"').exec(skull)[1]);
      return { head: top.slice(0, -1).join(""), collar: fill(top[top.length - 1]), far: fill(all[0]), near: fill(all[2]), coat: fill(skull), at: [num("cx"), num("cy")], r: num("r") };
    }
    /**
     * How a friend's own head sits in the second collar while he sleeps, in the units of the app's drawing (40 by 36). The collar covers him
     * from the line `cut`, and `mid` is the middle of what is seen. His shut eye is always over the collar, so that he is somebody who sleeps and not two ears or some curls. `ear` is the one that hangs: it falls over the collar's edge, `fall` degrees out from where it is when he stands, and not so far that it lies on the feet of a dog over it.
     * `k` makes a head smaller, so that nobody is higher over the sweater than 1.52 times the lump's half width. That is what is free under the board's last row when a dog there is chosen: a
     * head that is higher lies on his thick outline. Curls and ears that stand up are high for a head, so most of them have a `k`.
     */
    const PEEK = {
      pepper: { cut: 14.4, mid: 13.2, k: 0.74 }, juniper: { cut: 12.2, mid: 14, k: 0.78 }, scout: { cut: 13.5, mid: 13.4, k: 0.74 }, pickle: { cut: 19.7, mid: 12.4, ear: /M13\.6 12\.4/, k: 0.63 },
      olive: { cut: 13.4, mid: 14, ear: /M16 6\.4/, fall: 34 }, mabel: { cut: 13.4, mid: 14, ear: /M18\.4 4\.8/, fall: 16 }, biscuit: { cut: 16.4, mid: 12.6, k: 0.69 }, daisy: { cut: 15.5, mid: 12, k: 0.81 }
    };
    /**
     * The bit of the errand at his back while he lies. The lump's middle is at x, half its width is `ball`, and the others keep to that
     * place and height: `other` is their size, which on an iPad and at the largest text is a little less, so that no ear touches the board's last row. `way` is how the edge of his sweater goes over it, from left to right, `under` is drawn before the
     * sweater and `over` after its edge. `collar(x, foot, wide, high)` draws a blue knitted one, as at his neck: his sweater has a second one.
     */
    function lump(Q, [x, ball, other], y, KNIT, SEAM, collar) {
      const r = Q.is === "ball" ? ball : other;
      const at = (...v) => v.map(n).join(" ");
      if (Q.is === "friend") {
        const v = partsOf(Q.who, "asleep"), { cut, mid, ear, fall = 42, k: small = 1 } = PEEK[Q.who], k = r * 0.145 * small, top = y - r * 0.12, his = (inner) => put(x, top, k, put(mid, -cut, 1, inner, 0, true));
        const one = ear ? v.head.match(/<path[^>]*\/>/g).find((q) => ear.test(q)) : "", hang = one && '<g transform="rotate(' + -fall + " " + /M([\d.]+ [\d.]+)/.exec(one)[1] + ')">' + one + "</g>";
        return { way: "H" + n(x + r), under: his(v.head.replace(one, "")), over: collar(x, y + r * 0.1, Math.max(2 * v.r * k + r * 0.3, r * 2), r * 0.42) + his(hang) };
      }
      if (Q.is === "cart") {
        // The cone that stands on the cart's roof: the cart itself is still in the sweater, and at the end it comes out with the very same cone on it. It has to be a
        // whole scoop over a bit of wafer, since a scoop on the knitted collar is a cupcake. It leans a little, and its highest point is as high over the sweater as a friend's ears are at the most: 1.5 times the lump's half width.
        // Its tip is inside the sweater, so it is drawn before that.
        const k = r * 0.056;
        return { way: "H" + n(x + r), under: put(x - 2 * k, y + r * 0.35, k, CONE + WAFER, 7), over: collar(x, y + r * 0.1, r * 1.4, r * 0.42) };
      }
      const way = "H" + n(x - r * 1.3) + "Q" + at(x - r * 0.98, y, x - r * 0.95, y - r * 0.3) + "A" + at(r, r, 0, 0, 1, x + r * 0.95, y - r * 0.3) + "Q" + at(x + r * 0.98, y, x + r * 1.3, y);
      return { way, under: "", on: put(x, y, r / 16, p("M-1 -14.6C5 -16.5 13 -12 13.6 -5.5C13.5 -1 8 0.5 4.5 -2C1 -4.5 -5 -12 -1 -14.6Z", "#c8dc3a", ' stroke="' + SEAM + '" stroke-width="1.7" stroke-linejoin="round"') + line("M8.4 -12.4C5.6 -9 6.6 -4 11 -1.8", "#fff", 2) + line("M1.5 -13.8L4.2 -3.4", KNIT, 1.5)), over: "" };
    }
    /**
     * What was in his sweater, when he is up and runs: for the friend and for the cart it is still in there. It looks out of the second
     * collar, right behind Leo, and its own feet (two legs, or the wheels) run along under his belly. `E` are the sizes of the end. Returns
     * what is drawn before his sweater, on it, and over Leo, and `from`, its left edge: whoever rides behind Leo has to be at the left of that.
     */
    function along(Q, E, u, seam, collar) {
      const at = (...v) => v.map(n).join(" "), { top: y, h, foot: f, leo: [lx, lk] } = E;
      if (Q.is === "friend") {
        // He stands on two legs in there and holds on to Leo from behind, as one does on the back seat of a motorbike. His head is the app's own.
        const v = partsOf(Q.who), k = lk * 2.25, x = lx - 40 * lk, hx = x + 12 * lk, hy = y - 50 * lk, w = 11 * k;
        const leg = (dx, sway, c) => line("M" + at(x + dx, y + h - 6 * u) + "L" + at(x + dx + sway, f - 2.2 * k), c, 4.4 * k) + line("M" + at(x + dx + sway, f - 2.2 * k) + "h" + n(2 * k), c, 4.4 * k);
        return { from: x - w, under: leg(-3 * k, -5 * k, v.far) + leg(3 * k, 5 * k, v.near),
          on: p("M" + at(x - w / 2, y + 2 * u) + "C" + at(x - w / 2 + 1 * k, y - 18 * lk, hx - 6.4 * k, hy + 24 * lk, hx - 4.4 * k, hy + 6 * lk) + "L" + at(hx + 3.8 * k, hy + 6 * lk) + "C" + at(hx + 4.6 * k, hy + 20 * lk, x + w * 0.62, y - 14 * lk, x + w / 2, y + 2 * u) + "Z", v.coat) + collar(x, y + 5 * u, w + 8 * u, 13 * u) +
            band("M" + at(hx - 5.2 * k, hy + 13 * lk) + "Q" + at(hx - k, hy + 19 * lk, hx + 4.2 * k, hy + 13.5 * lk), v.collar, 2.9 * k) + put(hx, hy, k, put(v.at[0], -v.at[1], 1, v.head, 0, true)),
          // His arm is round Leo's belly. It gets thinner to the paw, and that is as large as Leo's own.
          over: put(x, y, lk, circle(6.8, -24, 5.4, v.near) + p("M6.8 -29.4Q26 -19 45 -25.6V-17.6Q26 -9 4.8 -19Z", v.near) + put(47.4, -21.4, 1, oval(0, 0, 6.8, 5.6, v.near) + line("M3 -2.4V1.2M0 -2V1.6", v.far, 1.2), -12)) };
      }
      if (Q.is === "cart" && !E.park) {
        // Its upper half stands out of the collar, with its handle to the back, and its wheels are on the grass. What is between them is in the sweater, so nobody can say how tall it is.
        // 1.12 is the size at which the cone on its roof is clear of the feet of a dog who sits over it, on every board (10 px or more on an iPhone, 11 or more on an iPad).
        const k = E.cart ? E.cart[1] : lk * 1.12, x = E.cart ? E.cart[0] : lx - 43 * lk - 72 * k, w = 8.6 * k, hub = f - w, wheel = (v) => circle(x + v * k, hub, w, C.ink) + circle(x + v * k, hub, 3.2 * k, "#586473");
        return { from: x - 6 * k, under: rect(x - 0.2 * k, y + h - 8 * u, 68 * k, hub - y - h + 9 * u, C.blueSoft, ' rx="' + n(4 * k) + '"') + wheel(12.4) + wheel(55.2) + sym("dg-ice-cream-cart", x - 4 * k, y - 46 * k, 76 * k, 64 * k, true) + put(x + 30 * k, y - 41 * k, k * 0.64, CONE + WAFER), on: collar(x + 33.8 * k, y + 5 * u, 72 * k, 13 * u), over: "", rolls: true };
      }
      // The ball has left a hole. So has the cart where there is no room beside the board for it to roll along (an iPad held sideways): it is out already and stands on the lawn, where the keys were.
      // A thread of the sweater hangs out of the hole. Over the grass its own cream color is enough. Sideways (`thread`) there is the pale street behind it, where nobody would see cream, so there it is one thin line in the color of the sweater's edge, only darker: along his back, or down over the sweater itself where that is tall enough.
      return { from: Infinity, under: "", on: put(E.hole, y + 1.5 * u, u, oval(0, 1.5, 13, 5, "#8a5a3a", seam) + line({ flat: "M-12 0C-20 -4 -26 1 -33 -2S-44 -3 -48 -5", hangs: "M-12 1.5C-18 0 -18 7 -21.5 8S-25.5 14.5 -30 13" }[E.thread] || "M-12 0C-20 -8 -26 2 -33 -5S-44 -8 -48 -13", E.thread ? "#b98f62" : "#efdcb8", E.thread ? 2 : 2.4)), over: "" };
    }
    /** The errand on the badge at the bar's end, in a box of 40 by 40. */
    function badge(Q) {
      const plate = circle(20, 20, 18.5, Q.is === "friend" ? C.pane : "#fff6e2", INKED(3));
      if (Q.is === "ball") return plate + put(5, 5, 1.5, BALL());
      if (Q.is === "cart") return plate + sym("dg-ice-cream-cart", 6.6, 9.2, 26.6, 22.4);
      const v = partsOf(Q.who, "awake");
      return plate + put(20.5, 22, 1.5, put(-v.at[0], -v.at[1], 1, v.head));
    }

    // ---------- The long dogs ----------
    // Flat browns and no ink, as the app's other dogs. A face is about 20 units across, and a head with its ears 33. Four coats, so that the heap is not
    // all one color: the coat, its darker ear, its tan. The fourth is a red one.

    const BROWNS = [["#9a6340", "#6f4329", "#cf9f70"], ["#6b4733", "#4a2f22", "#b2855f"], ["#bd7d47", "#92582d", "#e3b582"], ["#a4532f", "#77371f", "#dc9f75"]];
    /**
     * Whose coat is whose goes by the place of a fact on the board (`r` and `c` are the row and the column of his first number, and they count
     * the numbers only), so a dog keeps his coat through the whole puzzle. Facts that cross are always one who lies and one who sits. The ones who lie
     * are brown or red and the ones who sit light or dark, so two who cross never have the same coat, on any board.
     */
    const coatOf = (f) => (f.across ? (f.r === 0 || f.r === 3 ? BROWNS[0] : BROWNS[3]) : BROWNS[f.c % 2 ? 1 : 2]), EYE = "#1f140c", QUIET = "#6179a6", MOUTH = "#8c2f39";
    /** The eye of a dog who is bored and not asleep: half shut under a heavy lid that hangs down a little on its outer side (`s` is 1 for the right). `at` moves his pupil. */
    const boredEye = (x, c, s = 1, at = 0) => { const y = (v) => n(-1.2 + s * v * 0.16); return circle(x, -1.4, 3.1, "#fff") + circle(x + at, -0.2, 1.8, EYE) + p("M" + n(x - 3.8) + " " + y(-3.8) + "V-6.5H" + n(x + 3.8) + "V" + y(3.8) + "Z", c[0]) + line("M" + n(x - 2.8) + " " + y(-2.8) + "L" + n(x + 2.8) + " " + y(2.8), c[1], 1.1); };
    /**
     * One eye, half open, of somebody who is not getting up yet: the lid hangs in a soft curve, and the brow over it is up. The dogs of a box with a padlock have it, and the other
     * eye stays shut. `at` moves the pupil to where the box is.
     */
    const halfEye = (x, c, at = 0) => circle(x, -2, 3.4, "#fff") + circle(x + at, -1.2, 2.1, EYE) + p("M" + n(x - 4) + " -2.6Q" + n(x) + " -0.6 " + n(x + 4) + " -2.6V-7H" + n(x - 4) + "Z", c[0]) + line("M" + n(x - 3.2) + " -2.3Q" + n(x) + " -0.9 " + n(x + 3.2) + " -2.3", c[1], 1.2) + line("M" + n(x - 2.8) + " -8.2q2.8 -2.2 5.6 -0.2", c[1], 1.6);
    /** The longest dog's eye while the line begins with "Not quite": open and round under a light lid, and it looks at the child. A bored look from over those words would be a verdict. He has no brow then, since that is the chosen dog's. */
    const softEye = (x, c) => circle(x, -2, 3.4, "#fff") + circle(x - 0.2, -1.5, 2.2, EYE) + p("M" + n(x - 4) + " -2.6Q" + n(x) + " -5.6 " + n(x + 4) + " -2.6V-7H" + n(x - 4) + "Z", c[0]) + line("M" + n(x - 3.2) + " -2.9Q" + n(x) + " -5.2 " + n(x + 3.2) + " -2.9", c[1], 1.1);
    /**
     * A long dog's head from the side: a long snout, as a sausage dog has. `mood` is sleep (one closed eye, for all who wait on the
     * board), bored (the longest dog), soft (he, while the line says "Not quite"), look (the chosen one: his eye is open and his brow is up), glad, or kind: that is a finished
     * dog at a miss, who does not laugh then. `runs` throws the ear straight back, and `sees` turns his eye: a bored one to his own nose, and the chosen dog's to his box.
     * `tight` is for one who sleeps between two facts: his ear lies closer to his cheek, so that it does not reach his own number.
     */
    function sideHead(c, mood, runs = false, sees = false, tight = false) {
      const [a, b, t] = c, glad = mood === "glad";
      const ear = runs ? p("M0 -8.5C-6 -14 -16 -16 -24 -12.5C-27 -8.5 -22 -3 -14 -1.5C-7 -0.5 -1 -1.5 1 -5Z", b) : glad ? p("M2 -8.5C-3 -15 -12 -15 -14.5 -8.5C-16 -3 -13.5 2 -10 2C-6.5 1.5 -7 -2.5 -2 -3.5Z", b) : tight ? p("M1.5 -9.5C-5.5 -11 -9.4 -3 -9.4 5C-9.4 12.5 -3 13 -0.8 8.5C1 4 4 -3 1.5 -9.5Z", b) : p("M1 -9.5C-7.5 -11 -12.5 -2 -12.5 6C-12.5 13 -5 13.5 -2.5 8.5C-0.5 4 3.5 -3 1 -9.5Z", b);
      const eye = { half: halfEye(5.2, c, -0.9), soft: softEye(5.6, c), wakes: circle(5.4, -2.6, 4, "#fff") + circle(6, -3.1, 2.4, EYE) + line("M2 -9.2q3.4 -2.6 6.8 -0.2", b, 1.8), bored: boredEye(5.6, c, 0, sees ? 1.2 : 0), sleep: line("M2.8 -2q2.8 2.7 5.6 0", EYE, 1.5), look: circle(5.2, -3, 3.5, "#fff") + circle(sees ? 4 : 5.5, sees ? -1.9 : -2.6, 2.1, EYE) + line("M1.8 -8.7q3.2 -2.6 6.4 -0.4", b, 1.7) }[mood] || line("M3 -2.4q2.8 -3.8 5.8 0", EYE, 1.7);
      return (glad ? p("M5 7L16 5.5Q16.5 12 11 14Q5 14.5 3 9Z", MOUTH) + p("M7.5 11Q11 8.5 14.5 9.5Q13.5 13 10.5 13.6Q8.5 13.6 7.5 11Z", PINK) : "") +
        p("M-9.5 0C-9.5 -8 -4 -11.5 1.5 -11.5C7 -11.5 9.6 -8.6 11.6 -6C15.6 -6.4 20.4 -4.6 20.8 1C21 6 17 9 11.5 9.6C6 10.6 -1 11 -4 9.4C-8 7.5 -9.5 4 -9.5 0Z", a) + p("M11 1C13.5 -1.8 17.5 -2 20.7 0C21.2 6 17 9 11.5 9.6L8.5 10C7.2 6.5 8.4 3.2 11 1Z", t) +
        (mood === "kind" || mood === "look" ? line("M10.5 5.2q3.6 2 7.2 -0.8", EYE, 1.1) : "") + circle(19.6, -2.6, 2.9, EYE) + eye + ear;
    }
    /**
     * The head of a dog who sits up, with his face to us. `mood` is bored, sleep, look (the chosen one, with one eyebrow up), wind
     * (he looks up at Leo, who leaps over him, and his ears blow up), glad, whose ears bounce, or kind. `low` is for one who sits right under another dog: his
     * ears bounce to the sides and not up. `snub` is for a chosen one whose chin is behind the ring, where the rows are close together: his nose and his mouth are a little
     * higher, so that both are seen and the ring covers only his chin.
     */
    function frontHead(c, mood, low = false, snub = 0) {
      const [a, b, t] = c, glad = mood === "glad", wind = mood === "wind", kind = mood === "kind";
      const ears = wind ? p("M-9.5 -4C-14 -10 -13 -18.5 -7 -23C-3 -25 1.5 -23.5 1 -19.5C-1.5 -16 -2 -12.5 -3 -9Z", b) + p("M3.5 -10C5 -16 11 -22 17.5 -21.5C21.5 -20 21.5 -15 18.5 -12C14.5 -9.5 12 -6.5 9.5 -2.5Z", b)
        : [-1, 1].map((s) => '<g transform="scale(' + s + ' 1)">' + p(glad && low ? "M6 -9C10 -12 17 -12.2 19 -7.5C20.2 -3.5 18.5 1.5 15.6 2.4C12.6 2 12.6 -2.6 8 -3.6Z" : glad ? "M4.5 -10.5C8 -17.5 16 -17.5 18.5 -11C20.5 -6 20 0 17 2.5C13 2.5 13.5 -3.5 8 -4.8Z" : "M5 -10.5C14 -12 18 0 16.5 9C15.5 14 9 13 8.5 7C8 1 7 -4 5 -10.5Z", b) + "</g>").join("");
      const eye = (x) => (mood === "bored" ? boredEye(x, c, Math.sign(x)) : mood === "half" && x > 0 ? halfEye(x, c) : mood === "sleep" || mood === "half" || kind ? line("M" + n(x * 0.85 - 2.3) + (kind ? " -1.6q2.3 -3.4 4.6 0" : " -2q2.3 2.6 4.6 0"), EYE, 1.5) : glad ? line("M" + n(x - 2.6) + " -1.8q2.6 -3.6 5.2 0", EYE, 1.7) : circle(x, -2.4, 3.2, "#fff") + circle(x, wind ? -3.8 : -2, 2, EYE) + (mood === "look" && x < 0 ? p("M" + n(x - 3.6) + " -3.4H" + n(x + 3.6) + "V-6.6H" + n(x - 3.6) + "Z", a) + line("M" + n(x - 2.7) + " -3.3H" + n(x + 2.7), b, 1) : ""));
      const mouth = glad || wind ? p("M-4 7.2H4Q3.4 13 0 13Q-3.4 13 -4 7.2Z", MOUTH) + p("M-2.4 10.6Q0 9 2.4 10.6Q1.7 12.8 0 12.8Q-1.7 12.8 -2.4 10.6Z", PINK) : line(mood === "look" ? "M-2.4 9.4Q0.5 10.8 3 8.8" : kind ? "M-3.4 8.4Q0 11.8 3.4 8.4" : "M-2 9.6H2", EYE, kind ? 1.2 : 1);
      return (glad ? ears : "") + p("M0 -12C8 -12 11 -6 10.5 0C10 4 8.5 6 8 8C7 12 4 13 0 13C-4 13 -7 12 -8 8C-8.5 6 -10 4 -10.5 0C-11 -6 -8 -12 0 -12Z", a) + (snub ? '<g transform="translate(0 ' + n(-snub) + ')">' : "") + oval(0, 7, 6.6, 5.6, t) + mouth + oval(0, 4, 3, 2.3, EYE) + (snub ? "</g>" : "") + eye(-4.7) + eye(4.7) +
        (mood === "look" ? line("M2 -9.4q3 -2.6 6 0.2", b, 1.7) : "") + (glad ? "" : ears);
    }
    /**
     * Leo's sock on the longest dog's nose, in the units of sideHead. It is pulled right over his snout, nose and all: the cuff is
     * round the snout just before his eye, and the toe is far too long for him. When he lies it rests on the ground (`lies`), and
     * when he runs it hangs down before him.
     */
    const onNose = (lies) => {
      const d = lies ? "M11 -7.8C16 -8.8 22.5 -7.5 25.4 -3.5C27.2 -1 27.2 2.5 28.5 4.6C29.5 6 31.5 5.6 33 6.2C36.6 7.6 36.2 13.2 32 13.2H25C20.5 13.2 20.5 9.8 17.5 10C15 10.2 13.5 11 12 11.2Z" : "M11 -7.8C16 -8.8 23 -8 26 -3.5C28.6 0.5 29 7 29.6 12C30.2 18 22 19.5 20.5 14C19.6 11 19.2 10 17.4 10C15 10.2 13.5 11 12 11.2Z";
      // Its stripes and its toe, cut along its edge: a clipPath needs an id, and no drawing has one.
      const stripes = lies ? "M15.5 -8L16 -3.6 16.2 .9 16.1 5.4 15.6 10 18.1 10 18.6 5.2 18.7 .9 18.6 -3.4 18.1 -7.6ZM20.1 -7L20.3 -2.7 20.1 1.6 19.5 5.9 18.8 9.9 20.9 11.6 21.9 7.1 22.5 3 22.7 -1.5 22.7 -5.7ZM24.1 -4.6L23.6 -.8 22.7 3 21.4 6.8 19.8 10.6 21.8 12.3 23.4 8.6 24.6 5.2 25.6 1.8 26.3 -1.6Z"
        : "M15.5 -8L16 -3.6 16.2 .9 16.1 5.4 15.6 10 18.1 10 18.6 5.2 18.7 .9 18.6 -3.4 18.1 -7.6ZM20 -7.3L20.2 -3 20.1 1.6 19.5 5.9 18.7 10.2 20.7 12.3 21.8 7.5 22.5 3 22.7 -1.9 22.6 -6.4ZM24.2 -5.2L23.7 -1.1 22.7 3 21.3 7 19.5 11.1 21.6 12.6 23.4 8.6 24.7 4.9 25.7 1.2 26.4 -2.5Z";
      const toe = lies ? "M28.1 3.9L28.7 4.8 29.4 5.4 30.3 5.7 32.5 6 33.7 6.6 34.5 7.3 35.1 8.1 35.3 8.8 35.4 9.7 35.3 10.7 35.1 11.4 34.7 12 34.3 12.5 33.6 12.9 32.9 13.1 32 13.2 24.4 13.2 23 12.9 21.7 12.3 25.5 4.5Z" : "M29.1 7.5L29.6 12.4 29.6 13.3 29.3 14.4 28.8 15.3 27.9 16.3 27.1 16.9 25.8 17.3 24.5 17.4 23.6 17.2 22.6 16.9 21.8 16.3 21.1 15.4 20.8 14.8 19.9 12.3 19.5 11.2 18.8 10.4 17.9 10 18 9.5Z";
      return p(d, SOCK2) + p(stripes, SOCK) + p(toe, SOCK) + line("M11.3 -8Q13.2 1.5 12 11", SOCK, 3.2);
    };
    /** A path as points. An arc is only the lump in the longest dog's back, where nothing is ever cut, so it is a straight line here. */
    function points(d) {
      const t = d.match(/[A-Z]|-?[\d.]+/g), out = []; let i = 0, way = "", at = [0, 0];
      const two = () => [Number(t[i++]), Number(t[i++])];
      while (i < t.length) {
        if (/[A-Z]/.test(t[i])) way = t[i++];
        if (way === "Z") break;
        if (way === "H") at = [Number(t[i++]), at[1]];
        else if (way === "V") at = [at[0], Number(t[i++])];
        else if (way === "A") { i += 5; at = two(); }
        else if (way === "Q" || way === "C") {
          const all = [at, ...(way === "Q" ? [two(), two()] : [two(), two(), two()])];
          for (let k = 1; k < 12; k++) { let q = all; while (q.length > 1) q = q.slice(1).map((v, j) => v.map((z, l) => q[j][l] + (z - q[j][l]) * k / 12)); out.push(q[0]); }
          at = all[all.length - 1];
        } else at = two();
        out.push(at);
      }
      return out;
    }
    /** What of `shape` is inside the path `d`, in a color. `shape` is points clockwise, and it has no dent. So a stripe ends at the edge of a sweater without a clipPath. */
    function cut(d, shape, color) {
      let all = points(d);
      shape.forEach((a, i) => {
        const b = shape[(i + 1) % shape.length], side = (v) => (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0]);
        all = all.flatMap((v, k) => { const w = all[(k + 1) % all.length], x = side(v), y = side(w), t = x / (x - y); return [...(x >= 0 ? [v] : []), ...(x * y < 0 ? [[v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]] : [])]; });
      });
      return all.length > 2 ? p("M" + all.map((v) => v.map(n).join(" ")).join("L") + "Z", color) : "";
    }
    /** The points of a box, clockwise. */
    const boxed = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

    // ---------- Where things are on a board ----------

    /**
     * The board's squares in px. `r` and `c` count signs too, as in the puzzle's rows, so a number is at an even one. `long` is 0 for a board whose longest number has
     * one or two digits, 1 for three and 2 for four. `big` is how much taller a patch is than on a board of 7 rows. `number` says if there is a number at a square: facts
     * begin, end and cross on numbers only, so that is enough to know who is next to whom.
     */
    function gridOf(S, B) {
      const G = S.grids[B.rows + " by " + B.cols], long = Math.max(0, ...B.cells.map((q) => (q.kind === "sign" ? 0 : String(q.v).length - 2))), of = (v) => (Array.isArray(v) ? v[long] : v);
      return {
        X: (c) => of(G.x) + (c - (B.cols - 1) / 2) * of(G.across) / 2, Y: (r) => G.y + r * G.down / 2, gx: of(G.across), gy: G.down, bw: G.w[long], bh: G.h, big: G.h / S.grids["7 by 7"].h,
        num: G.num[long], long, sign: of(G.sign), number: (r, c) => B.cells.some((q) => q.r === r && q.c === c)
      };
    }
    /**
     * Where the ball's lump is in the longest dog's back. If a dog who sits right over its place has his feet there (up-and-over, and an iPad's down-the-steps)
     * it is half a step further to the right, in the middle between two columns. It is in one place through the whole puzzle.
     */
    function lumpOf(S, B, { X, Y, gx, bh }) {
      const [x, r, ...more] = S.ball, over = B.facts.find((f) => !f.across && Math.abs(X(f.box[3]) - x) < 23 * S.u + 1.1 * r + S.air && Y(f.box[2]) + bh / 2 + (4 + 11 * S.feet) * S.u + S.air > S.words.top - 1.4 * r);
      return [over ? X(over.box[3]) + gx / 2 : x, r, ...more];
    }
    /**
     * Where Leo is in his street, and with him his friends behind the hedge and the leaves. Dogs who sit in the top row have their heads up in the street,
     * and they are somewhere else on every board. His face and, when he bows, his front paws are never behind a head. So his front is in the widest free
     * stretch of the street, and he looks to the heads:
     *  - The stretch is at the window's left: he is there and looks to the right (zigzag-down, step-back).
     *  - It is at the window's right: he is there and looks to the left (around-the-block, down-the-steps, spiral). The friends and the leaves change sides with him.
     *  - It is between two heads (up-and-over): he looks to the right, and when he bows his back end is behind the head at his left.
     * He is at his `home`, from the window's edge, and gives way only as far as he has to. If he bows and the stretch is too short he is smaller, but never
     * less than 110 px tall on an iPhone. Where a dog who lies in the top row starts further in, that dog lifts his head into the street when he is up, so Leo
     * stands further back through the whole puzzle and the head is under him and not on him. In the air Leo is over all heads, at one place.
     */
    function inStreet(d, S, B, grid, moment, roof, hat) {
      const { X, Y, bw, bh, number } = grid, ball = lumpOf(S, B, grid);
      if (moment === "end") return { ball };
      if (S.stage) return onStage(S, moment, ball);
      const L = S.leo, half = (moment === "short" ? 20.5 : 17) * S.street, free = [0, 0], heads = B.facts.filter((f) => !f.across && !f.box[0]).map((f) => X(f.box[1])).sort((a, b) => a - b); // glad ears stand out further than hanging ones
      let from = 0;
      for (const x of [...heads, d.w + half]) { if (x - half - from > free[1] - free[0]) { free[0] = from; free[1] = x - half; } from = x + half; }
      if (S.high) { free[0] = 0; free[1] = d.w; }
      const turned = free[0] > 0 && free[1] === d.w, lo = turned ? 0 : free[0], hi = turned ? d.w - free[0] : free[1], lifted = B.facts.filter((f) => f.across && !f.box[0] && number(0, f.box[1] - 2)), back = lifted.length ? L.back : 0, forward = lifted.length && !L.back && !S.high; // `forward`: no room to stand further back, so he is as near to the next head as he can, and what is behind the lifted head is his seat
      /** Between `a` and `b` if he can, and as near to his home as that lets him. In less room than he needs he is in its middle. */
      const near = (home, a, b) => (a > b ? (a + b) / 2 : forward ? b : Math.min(Math.max(home, a), b));
      /** `tall` is how high he is in this pose, from the ground, in his own units: where he is further back he would have his head in the stopwatch's tags, so there he is as large as fits under `roof`. `long` is how long he is in a pose in which he lies in the
       * air or on the ground: between the next head and the window's edge he is as large as fits, so that no back paw is out of the window (the spiral, and the boards of 5 rows whose first dog who sits is in the second column). */
      const place = ({ k, least, y, home, shade }, x, tall = 0, long = 0) => { const z = least ? Math.max(least, Math.min(k, (hi - 3 * S.air) / 120)) : tall ? Math.min(k, (y - back - roof) / (tall + hat)) : long ? Math.min(k, (hi - 4 * S.air) / long) : k, top = y + (least ? 68 * (k - z) : 0) - back, at = x(z, home), s = [at + shade[0] * z / k, shade[1] - back, shade[2] * z / k]; return turned ? [d.w - at, top, z, 0, d.w - s[0], s[1], s[2], 1] : [at, top, z, 0, ...s]; };
      const leo = {
        start: () => place(L.bows, (k, home) => Math.min(Math.max(home, lo && lo + S.air - 62 * k), hi - 3 * S.air - 118.5 * k)), // his front paws go from 62 to 118.5 units, and may be behind nobody. His back end may
        short: () => place(L.sits, (k, home) => near(home, lo + 8 * k, hi - 38 * k), 79.5), // from his chest to his paws
        miss: () => place(L.tilts, (k, home) => near(home, lo + 34 * k, hi - 34 * k), 85), // all of him but his tail
        sleeps: () => place(L.sleeps, (k, home) => Math.min(home, hi - 2 * S.air - 56 * k), 0, 119), // 56 is from his middle to his paws, and 63 to his back foot. Between two heads his back may be behind one
        right: () => (L.runs ? place(L.runs, (k, home) => Math.min(home, hi - 2 * S.air - 68 * k), 0, 136) : L.gallops) // a low street has no room over the heads, so there he is beside them, as large as fits, and his back end may be behind one
      }[moment](), other = turned && (moment !== "right" || !!L.runs);
      // A leaf that would be half behind a head, or behind Leo's, is left out. All the heads there can be are asked, awake as they are tallest, so the leaves are the same in every state.
      const top = Y(0) - bh / 2, up = [...heads.map((x) => [x, top - S.rim - 9 * S.u - 12 * S.street, 25 * S.street]), ...lifted.map((f) => [X(f.box[1]) - bw / 2 + 9 * S.lift, top - S.ring[1] - S.air - 13.5 * S.lift, 22 * S.lift])];
      const his = { start: [82, 25, 22], short: [19, -64, 22], miss: [0, -66, 34], right: L.runs && [30, -10, 46] }[moment];
      if (his) up.push([leo[0] + (turned ? -1 : 1) * his[0] * leo[2], leo[1] + his[1] * leo[2], his[2] * leo[2]]);
      const clear = ([x, y, k, turn]) => { const a = turn * Math.PI / 180, r = k * S.u; return up.every(([hx, hy, hr]) => Math.hypot(x + 9.5 * r * Math.sin(a) - hx, y - 9.5 * r * Math.cos(a) - hy) > 14.5 * r + hr); };
      return {
        ball, turned, leo: { [moment]: leo },
        fans: { [moment]: S.fans[moment].map(([who, x, foot, wide, flip, glad]) => (turned ? [who, d.w - x, foot, wide, flip ? 0 : 1, glad] : [who, x, foot, wide, flip, glad])) },
        leaves: { [moment]: S.leaves[moment].map(([x, y, k, turn, color]) => (other ? [d.w - x, y, k, -turn, color] : [x, y, k, turn, color])).filter(clear) }
      };
    }

    /**
     * An iPhone held sideways is too low for a street over the board. There the street comes down a bank at the board's left, and Leo has its foot for himself: his stage, which is as
     * wide as `stage` says on every board, from the window's edge to the noses of the dogs who lie at the left. So he is at one place on all six boards, and larger than on an iPhone held upright.
     * Where the stage is too short for his bow (an iPhone SE) he sits at the start, with all four socks on.
     */
    function onStage(S, moment, ball) {
      const { k, x, y, shade } = { start: S.leo.bows || S.leo.sits, short: S.leo.sits, miss: S.leo.tilts, sleeps: S.leo.sleeps, right: S.leo.runs }[moment], leo = [x, y, k, 0, ...shade];
      return { ball, turned: false, sits: !S.leo.bows, leo: { [moment]: leo }, fans: { [moment]: S.fans[moment] }, leaves: { [moment]: S.leaves[moment] } };
    }

    function longDogs(drawn, d, SIZE, scene, B) {
      symbols = drawn;
      const paused = !!scene.paused, moment = paused ? "sleeps" : scene.like, grid = gridOf(SIZE, B), { X, Y, gx, gy, bw, bh, big, number } = grid;
      const S = { ...SIZE, ...inStreet(d, SIZE, B, grid, moment, scene.time && !SIZE.watch.far && !SIZE.watch.aside ? d.top + SIZE.watch.time[1] + SIZE.watch.time[3] / 2 + 3 : d.top + SIZE.bar[1] + (d.pad ? 26 : 21), scene.level > 3 ? 16 : 0) }, u = S.u, P = B.cells, done = B.done, total = B.total, right = moment === "right", miss = moment === "miss", end = moment === "end", short = moment === "short", tool = B.tool;
      if (scene.time && S.watch.far && !end) S.fans = { [moment]: [] }; // the time and the count hang where the fox would be
      /**
       * What is chosen says how the yellow dogs look, and the line says what Leo and the finished ones do: these are two things, as a child can leave a box that is wrong, and
       * the app comes back to it with praise for another. `chosen` is the box. `half`: it has a padlock, so its dogs open one eye half and stay where they are. `puzzled`: it
       * has a wrong number, so they put their heads to one side. `digits` are numbers that are half typed, by box (they are not in a puzzle's states, since the rules know nothing of them).
       */
      const chosen = P.find((q) => q.now), half = !!chosen && chosen.kind === "locked", puzzled = !!chosen && !!chosen.typed, digits = (q) => q.digits || "";
      /** The light: how much is done, so it works for three facts and for seven. L gives a color between the morning's and the end's, by way of `m` if there is one. */
      const t = done / total, L = (a, b, m) => (!m ? mix(a, b, t) : t < 0.5 ? mix(a, m, t * 2) : mix(m, b, t * 2 - 1));
      /** An edge's width: an iPad's are a little thicker, but not by as much as its drawings are larger. */
      const w = (v) => v * (d.pad ? 1.35 : 1);
      /** The errand, with Leo's coat and level, and who stands in for whom, so that nobody is in the picture twice. */
      const Q = errandOf(scene), who = standIns(Q);

      // ---------- The place ----------
      // A windy fall morning. All that is behind Leo is cool and calm (sky, blue hills, one hedge), so that a golden dog stands out
      // from it. The warm colors are round it: the crowns of two trees in the upper corners, where the leaves come from, and a
      // pavement of one flat rose, with nothing on it where the numbers are.
      const T = { rust: L("#c8604a", "#f4742f"), orange: L("#e8a064", "#ffac38"), rose: L("#cf7d84", "#ff8d63"), pave: L("#f9cfc4", "#ffe2a8"), lawn: L("#7fae8d", "#a9cb62") };
      const ONPAVE = L("#e9b0a4", "#f0c67c"), shadow = end ? "#8fb84e" : ONPAVE, shade = (x, y, wide) => oval(x, y, wide / 2, 5.5 * u, shadow); // at the end they are all on the grass but the heap of leaves and the cat
      /** One of Leo's friends, from the app's own drawing. `glad` shuts the eye, as Leo's does when he is glad. In a pause it is shut as a sleeper's is. */
      const cast = Q.who ? [Q.who] : [], fan = ([id, x, foot, wide, flip, glad]) => { cast.push(who(id)); const g = friend(who(id), x, foot, wide, !!flip); return glad || paused ? shutEye(g, paused) : g; };
      const air = [L("#5fabd6", "#74cdef"), L("#b4d8e8", "#fff0c0", "#dcf0ee"), L("#ffc4b4", "#ffcf6c", "#ffdcb2")];   // the sky's colors, from the top: look.css paints it, since a drawing has no id for a gradient
      const [sx, sy, sr] = S.sun, sky =
        (end ? circle(sx, sy - 8 * u, sr * 2, "#ffe9a4") : "") + circle(sx, sy - 8 * u * t, sr * (1 + 0.4 * t), L("#fff3e2", "#ffd44f")) + S.clouds.map(([x, y, l]) => rect(x - l / 2, y, l, 7 * u, "#fff", ' rx="' + n(3.5 * u) + '" opacity=".6"') + rect(x - l * 0.2, y - 5 * u, l * 0.5, 7 * u, "#fff", ' rx="' + n(3.5 * u) + '" opacity=".6"')).join("");
      /** A row of a round hedge. There are two, and the one in front is darker. */
      const bushes = (y, s, color, foot) => { let q = "M" + n(-s * 0.4) + " " + n(foot) + "V" + n(y + s * 0.4); for (let x = -s * 0.4; x < d.w; x += s) q += "a" + n(s * 0.52) + " " + n(s * 0.46) + " 0 01" + n(s) + " 0"; return p(q + "V" + n(foot) + "Z", color); };
      const HEDGE = [L("#7ba99c", "#9cc458"), L("#6a9a90", "#86b24a")], KERB = L("#eeb5a8", "#f1ca85");
      const flat = () => bushes(S.hedge, S.bump, HEDGE[0], S.pave) + bushes(S.hedge + (S.pave - S.hedge) * 0.52, S.bump * 0.8, HEDGE[1], S.pave) + rect(0, S.pave, d.w, d.h, T.pave) + rect(0, S.pave, d.w, 4 * u, KERB);
      /**
       * The street that comes down a bank (an iPhone held sideways): from `x0` to `x1` its back edge goes up from `pave` to `up`, so that Leo has the sky and the hills behind
       * him at the left and the whole board is on the one flat rose at the right. The same two rows of hedge go along the edge.
       */
      const bank = () => {
        const [x0, x1, up] = S.bank, edge = (x) => { const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))), e = t * t * (3 - 2 * t); return S.pave + (up - S.pave) * e; }, tall = S.pave - S.hedge;
        const way = []; for (let x = -S.bump; x <= d.w + S.bump; x += 2) way.push([x, edge(x)]);
        const along = (dx, dy, more) => way.map(([x, y]) => "L" + n(x + dx) + " " + n(y + dy)).join("").replace("L", "M") + more, shut = "V" + d.h + "H-60Z";
        /** Round tops along the edge, `s` apart as the dog walks and not as the crow flies, moved up and to the left by the hedge's height. */
        const tops = (s, dx, dy, color) => { let walked = s / 2, q = ""; for (let i = 1; i < way.length; i++) { walked += Math.hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]); if (walked >= s) { walked -= s; q += circle(way[i][0] + dx, way[i][1] + dy, s * 0.58, color); } } return p(along(dx, dy, shut), color) + q; };
        return tops(S.bump, -tall * 0.36, -tall * 0.62, HEDGE[0]) + tops(S.bump * 0.8, -tall * 0.1, -tall * 0.2, HEDGE[1]) + p(along(0, 0, shut), T.pave) + line(along(0, 2 * u, ""), KERB, 4 * u);
      };
      const hedge = S.bank ? bank() : flat();
      /** A tree at the window's edge: a trunk down its side, and a crown in the corner over the keys of the bar. */
      const tree = ([x, y, k], i) => { const a = i ? T.orange : T.rust, b = mix(a, "#ffe0a8", 0.28); return rect(i ? d.w - S.trunk : -20, y, S.trunk + 20, S.pave - y + 3 * u, L("#8a6258", "#94643c")) + put(x, y, Math.abs(k), p("M-30 64C-10 78 12 76 24 62C46 70 66 54 64 34C86 24 88 -6 70 -18C74 -40 60 -60 40 -62H-40V60Z", a) + p("M-30 22C-14 32 6 28 12 14C30 14 42 0 38 -16C50 -26 50 -44 42 -62H-40Z", b), 0, k < 0); };
      const place = sky + hills(d.w, S.hedge + 14 * u, S.hills[0], L("#a3c4dd", "#d6e19a"), L("#7fadb6", "#a9c765"), S.hills[1]) + S.crowns.map(tree).join("") + S.fans[moment].map((v) => fan(who(v[0]) === "pickle" ? [v[0], v[1], v[2] - v[3] * 0.11, ...v.slice(3)] : v)).join("") + hedge; // Pickle has such short legs that only his head would be over the hedge, so he stands on something
      /** A leaf, flat and large, its stem's top at [0, 0]. Leaves fly where Leo runs and never over the board, and there are never as many as the answer of a fact. */
      const leaf = ([x, y, k, turn, color]) => put(x, y, k * u, p("M0 0C-9 -3 -10 -14 0 -24C10 -14 9 -3 0 0Z", T[color]) + line("M0 5V-15", L("#a0524a", "#c0632c"), 1.5), turn), leaves = S.leaves[moment].map(leaf).join("");
      const sits = moment === "start" && S.sits, leoNow = () => { if (end) return ""; const [x, y, k, turn, hx, hy, hw, flip] = crowned(S.leo[moment], right && Q.level > 3, u); return shade(hx, hy, hw) + coated(put(x, y, k, { start: sits ? leoSits : leoBows, right: leoGallops, miss: leoTilts, short: leoSits, sleeps: leoSleeps }[moment](Q.level, S.low && !S.stage) + (done ? "" : SOCK_ON[sits ? "short" : moment] || ""), turn, !!flip), Q.coat); };
      /** On an iPad there is room for a heap of leaves, and for Pepper in it. She comes out of it as the facts are finished, and in a pause she sleeps deep in it. Only two of its leaves are whole, with a stem: the others are patches in nearly its own color, so that it is a heap and not some leaves that can be counted. */
      const pile = (x0, y0) => { // it stands at the lower right of the board's last square, whose middle is [x0, y0]
        const x = x0 + S.pile[0], y = y0 + S.pile[1], small = S.pile[2] || 1, up = paused ? -1.5 : end ? 19 : done ? 16 : 7, bump = (cx2, cy2, r2, c) => circle(x + cx2, y - cy2, r2, c), rust = mix(T.rust, T.orange, 0.35);
        const mound = [[-50, 20, 20], [-28, 32, 24], [0, 36, 26], [28, 32, 24], [50, 20, 20]].map((v) => bump(...v, rust)).join("") + rect(x - 70, y - 22, 140, 22, rust, ' rx="11"');
        const all = oval(x, y, 82, 8, ONPAVE) + fan(["pepper", x + 6, y - 2 - up, 128, 0, done && !miss ? 1 : 0]) + mound +
          [[-20, 12, 0.95, -14, "rose"], [8, 20, 0.95, 64, "orange"], [46, 14, 0.9, 70, "rose"]].map(([a, b, k, turn, c]) => put(x + a, y - b, k * u, p("M0 0C-9 -3 -10 -14 0 -24C10 -14 9 -3 0 0Z", mix(rust, T[c], 0.4)), turn)).join("") + [[-46, 12, 0.8, -70, "orange"], [32, 38, 0.9, 34, "orange"]].map(([a, b, k, turn, c]) => leaf([x + a, y - b, k, turn, c])).join("");
        return small === 1 ? all : '<g transform="translate(' + n(x * (1 - small)) + " " + n(y * (1 - small)) + ") scale(" + small + ')">' + all + "</g>";
      };

      // ---------- The dogs on the board ----------
      const streetEnd = S.lawnAt ? S.lawnAt[0] : d.w; // where the street ends at the right: at the window's edge, or at the lawn with the keys when it is held sideways
      const at = (...v) => v.map(n).join(" "), under = tool && !S.tool.on && !S.words.fat; // `under`: on an iPhone the longest dog has his chin on the Show me key
      const facts = B.facts.map((f) => {
        const [r1, c1, r2, c2] = f.box, g = { ...f, r1, c1, r2, c2, x1: X(c1), y1: Y(r1), x2: X(c2), y2: Y(r2), coat: coatOf({ across: f.across, r: r1 / 2, c: c1 / 2 }), state: paused ? "wait" : f.now ? "now" : f.done ? "done" : "wait" };
        // `street`: he sits with his head in Leo's street. `margin`: he lies and nobody is at his left, so there is room for a large head. `feet`: his feet are seen. Only where somebody's small head is right under him, or the longest dog's, is there no room for them. `shared`: one who sits has his first number too.
        return { ...g, street: !f.across && r1 === 0, margin: f.across && !number(r1, c1 - 2), shared: f.across && number(r1 - 1, c1), feet: !f.across && !B.facts.some((g2) => g2.box[0] === r2 + 2 && g2.box[1] === c2 && (!g2.across || number(r2 + 2, c2 - 2))) && !(under && r2 === B.rows - 1 && c2 === B.cols - 1) };
      });
      const KNIT = "#fff6e2";
      /** A sweater's color, its edge, the darker ribs at its ends, and the thin lines in those. The edge of one who waits is thin and holds 3 to 1 on the ground, on him and on a locked box. */
      const WOOL = { wait: ["#dbe6f8", QUIET, "#bccdec", "#9db2d8"], now: ["#fde08a", C.ink, C.yellow, "#d9a21f"], done: ["#a6dcc0", C.good, "#7cc39d", C.good] }, EDGE = { wait: 1.5, now: 4, done: 3 };
      const edge = (f, v) => ' stroke="' + WOOL[f.state][1] + '" stroke-width="' + n(w(v)) + '"';
      /** A knitted rib, as at a sweater's neck: a band with thin lines along it. `across` is how the dog lies. */
      const rib = (f, x, y, wide, high, across) => { const c = WOOL[f.state], k = [0.18, 0.34, 0.5, 0.66, 0.82]; return rect(x, y, wide, high, c[2], ' rx="' + n(4 * u) + '"' + edge(f, { wait: EDGE.wait, now: 3, done: 1.8 }[f.state])) + line(k.map((v) => (across ? "M" + n(x + 3 * u) + " " + n(y + high * v) + "H" + n(x + wide - 3 * u) : "M" + n(x + wide * v) + " " + n(y + 3 * u) + "V" + n(y + high - 3 * u))).join(""), c[3], 1.1 * u, ' stroke-opacity=".7"'); };
      /** The whole of a chosen or finished dog, which goes `m` px out past his patches on all sides. */
      const whole = (f, m, more = "") => rect(f.x1 - bw / 2 - m, f.y1 - bh / 2 - m, f.x2 - f.x1 + bw + 2 * m, f.y2 - f.y1 + bh + 2 * m, WOOL[f.state][0], ' rx="' + n(S.round + m) + '"' + more);
      /** A waiting dog's sweater is narrower than his patches, with a rib at each end. A chosen or finished dog has filled his: it goes all round the fact. */
      const sweater = (f) => {
        const h = S.thin * big / 2, hs = Math.min(h, bw / 2 - 2 * u), out = 8 * u, inn = 6 * u; // `hs`: one who sits is always narrower than his patches, also where they are narrow
        if (f.state !== "wait") return whole(f, S.rim, edge(f, EDGE[f.state]));
        return f.across ? rect(f.x1, f.y1 - h, f.x2 - f.x1, 2 * h, WOOL.wait[0], edge(f, EDGE.wait)) + [f.x1 - bw / 2 - out, f.x2 + bw / 2 - inn].map((x) => rib(f, x, f.y1 - h + 1, out + inn, 2 * h - 2, true)).join("")
          : rect(f.x1 - hs, f.y1, 2 * hs, f.y2 - f.y1, WOOL.wait[0], edge(f, EDGE.wait)) + [[f.y1 - bh / 2 - out, out], [f.y2 + bh / 2 - inn, S.hem * u]].map(([y, o]) => rib(f, f.x1 - hs + 1, y, 2 * hs - 2, o + inn, false)).join("");
      };
      /** A chosen box can be on two dogs. Then both are yellow with one outline round them together: what is inside both outlines is painted once more without them. */
      const both = (two) => (two.length < 2 ? "" : two.map((f) => whole(f, S.rim - w(EDGE.now) / 2)).join(""));

      // Where the heads are. Every lying dog looks to the left, and a sitting dog's head is on top. There are three kinds:
      //  - In Leo's street: the largest, over a neck in a collar. One who sits in the top row has his head there always. One who lies in the top row, with a number at his
      //    left, sleeps on his row and lifts his head into the street when he is up.
      //  - At the left (he lies and no number is at his left): large too, as wide as the room between the window's edge and his own first number.
      //  - Between two facts: small. A sitting one is as tall as the gap over his first number. A lying one sleeps with his chin on his paws, down at his sweater's lower
      //    edge, and when he is up his head is in the free row above, over the line of the numbers, where no child can take it for a sign.
      // Each is as large as fits when its neighbor is chosen and has the ring, since that is the most a neighbor ever takes. So a head has one size and one place for each
      // state of its own dog, and who wakes up beside him never moves him. A small sitting one is whole on his own first number while he sleeps and when he is finished, and as long as he is chosen he is
      // on the ring's upper edge, whether the ring is on that number or not (`perch`).
      // Where a window has its rows close together (`peek`) a chosen one would be a dot if all of him had to fit over the ring. There his chin is behind it, and his eyes, his nose and his mouth are free.
      // Where a box with a padlock is chosen, nobody gets up. One who lies at the left keeps his chin on his paws, and one who sits keeps his head down (`stays`). Between two
      // facts a lying one is where he is when he is chosen, as the ring takes the place of his sleeping head. There only his eye says that he is not getting up yet.
      const wait = (f) => f.state === "wait", stays = (f) => wait(f) || (half && f.state === "now" && (!f.across || f.margin)), out = (f) => (wait(f) ? 8 * u : S.rim);
      /** How far a dog, with the ring on his box, can go out past his patches, and what is free between two of them: across and down. */
      const reach = S.ring[1], between = gx - bw - reach - S.air, above = gy - bh - reach - S.air;
      /** The coat of one who sleeps on the board is paler, and it gets its color when he wakes. */
      const coat = (f) => (wait(f) && !f.street ? f.coat.map((c) => mix(c, "#f3cdb8", 0.2)) : f.coat);
      /** Does he lie in the top row with a number at his left, and is he up? */
      const lifts = (f) => f.across && !f.margin && f.r1 === 0 && !wait(f);
      /** Where a lying dog's head is: its middle, its px a unit and its turn. The numbers are how far his nose, his ear and his chin are from the middle of sideHead. */
      const lying = (f) => {
        const own = f.x1 - bw / 2, top = f.y1 - bh / 2, ground = f.y1 + S.thin * big / 2 + 1.5 * u, now = f.state === "now";
        if (f.margin) { // at the left. A chosen one has the ring on his first number at times, and then his ear is clear of it
          const free = f.c1 ? Infinity : own - S.air * 3, most = S.side * (B.cols === 5 ? 1.1 : 1);
          if (now && half) { const k = Math.min(most, (free - reach) / 36); return { k, x: own - S.air - reach - 13 * k, y: ground - 13.6 * k, turn: 0 }; } // asleep, and clear of the ring
          const k = Math.min(most, free / (wait(f) ? 36 : 38.6), now ? (free - reach) / 34.4 : Infinity);
          return wait(f) ? { k, x: own - S.air - 13 * k, y: ground - 13.6 * k, turn: 0 } : { k, x: own - S.air - Math.max(15.6 * k, now ? reach + 12 * k : 0), y: f.y1 - 8 * k, turn: 6 };
        }
        if (wait(f)) { const k = Math.min(S.small * 0.92, (between - S.air) / (S.peek ? 23 : 32.4)), x = own - S.air - 9.8 * k; return { k, x: S.peek ? Math.max(x, own - between + 22.6 * k) : x, y: ground - 13.6 * k, turn: 0 }; }
        if (lifts(f)) return { k: S.lift, x: own + 9 * S.lift, y: top - reach - S.air - 13.5 * S.lift, turn: 4 };
        // Over the corner of his own first number, between the column at his left and the ring he can have. Upward it is the sweater over him that he is clear of, or the ring there. Where the rows are near (`peek`) the ring may have his chin.
        const gap = gy - bh, k = Math.min(S.small, (gx - bw - S.nook) / 27.2, now ? (S.peek ? (gap - S.rim - w(1.5) - S.air) / 22 : (gap - S.rim - w(1.5) - 2 * S.air - reach) / 15.6) : (gap - reach - S.air) / 22.3);
        return { k, x: own - Math.min(11.5 * k, gx - bw - 24.86 * k), y: top - Math.max(9.5 * k, now && !S.peek ? reach + S.air + 3.6 * k : 0), turn: 4 };
      };
      /**
       * A small sitting head: its px a unit, its middle's y, and how far his nose is up (`snub`). Asleep or finished, all of it is between what is over him and his own number, with its chin
       * on that. A chosen one can have the ring on his first number, so his whole head is on the ring's upper edge, wherever the ring is and whatever is typed: he has one size and one place until his
       * fact is finished. The edge of a finished dog is the most there is over him then, as the ring is down here. Where the rows are so close together (`peek`) that this would be a dot, his chin is behind the ring.
       */
      const perch = (f) => {
        const own = f.y1 - bh / 2, [up, down] = [12.2, 13.2];
        if (f.state !== "now") { const k = Math.min(S.small, (above - (S.peek ? 1 : S.air)) / (up + down)); return { k, y: own - (S.peek ? 0.5 : S.air) - down * k, snub: 0 }; }
        const room2 = gy - bh - reach - S.rim - w(EDGE.done) / 2 - S.air * 0.8, all = Math.min(S.small, room2 / (up + down)), hides = S.peek && all < S.small * 0.9, k = hides ? Math.min(S.small, room2 / (up + 9.8)) : all;
        return { k, y: own - reach - (hides ? 9.8 : down) * k, snub: hides ? 1.6 : 0 };
      };
      /** How long the collar is that a head in the street stands on. When a dog who lies on the same number is yellow, a band of the collar is seen over his edge still. */
      const rise = (f) => (!f.street ? 0 : Math.max((puzzled && f.now ? 12 : stays(f) ? 9.5 : 9) * u * S.neck, stays(f) ? S.rim + w(EDGE.now) / 2 + 2.5 * u : 0));
      /**
       * What is behind the sweaters: a lying dog's neck, his two front paws, and at the other end his rump with a hind foot and his
       * tail, which hangs while he waits and goes up when he is glad. A sitting dog has a neck in a collar and his feet. All of it is
       * behind his own sweater, so it never lies on a number. A tail is as large as the room to the next column, or to the window's edge, lets it be.
       */
      const back = (f) => {
        const c = coat(f), [a, b] = c, m = wait(f) ? 0 : S.rim;
        if (f.across) {
          const h = lying(f), ex = f.x1 - bw / 2 - out(f), k = h.k, foot = f.y1 + S.thin * big / 2 + 1.5 * u, last = f.c2 === 6, rx = f.x2 + bw / 2 + (last ? 2 * u : out(f)), r = last ? Math.min(u * Math.sqrt(big) * 0.86, (streetEnd - 1 - rx) / 17.5) : Math.min(u * Math.sqrt(big), (gx - bw - reach - S.air - out(f)) / 16.4);
          const rump = put(rx, f.y1, r, line(stays(f) ? "M3 -5C11 -8 15 -3 14 9" : "M3 -3C11 -4 15 -11 12.5 -21", a, 4.4) + rect(-14, -15, 21, 29, a, ' rx="9"') + rect(-9, 8.5, 20, 9.5, b, ' rx="4.7"'));
          const paws = stays(f) ? rect(h.x - 19.8 * k, foot - 5 * k, 24 * k, 5 * k, mix(a, b, 0.4), ' rx="' + n(2.5 * k) + '"') + rect(h.x - 13.3 * k, foot - 5 * k, 24 * k, 5 * k, b, ' rx="' + n(2.5 * k) + '"') : f.margin ? rect(ex - 5.5 * k, f.y1 - 2 * k, 14 * k, bh / 2 + m + 1 * k, a, ' rx="' + n(5.5 * k) + '"') + rect(ex - 10 * k, f.y1 + bh / 2 + m - 7 * k, 17 * k, 6 * k, b, ' rx="' + n(3 * k) + '"') : "";
          if (lifts(f)) return rump + line("M" + at(h.x + 8 * k, f.y1) + "L" + at(h.x + 3 * k, h.y + 1 * k), a, 13 * k) + rib(f, h.x - 1.5 * k, f.y1 - bh / 2 - m - 4 * k, 14 * k, 8 * k, false);
          // Where one who sits has the same first number, his sweater would hide the neck of one who lies there. So this neck comes out further to the left.
          const root = f.shared && !f.margin && !wait(f) ? ex - 2 * k : ex + 6 * u;
          return rump + paws + line("M" + at(root, stays(f) ? f.y1 + 2 * u : f.y1 - (f.margin ? 0 : bh * 0.2)) + "L" + at(h.x + 2 * k, h.y + 1 * k), a, (stays(f) ? 12 : 13) * k);
        }
        const top = f.y1 - bh / 2 - m, k = f.street ? S.street : perch(f).k, nw = 14 * k, neckUp = rise(f) ? rib(f, f.x1 - nw / 2, top - rise(f) - 4 * k, nw, rise(f) + 9 * k, false) : "", tip = Math.min(35 + (bw - S.grids["7 by 7"].w[0]) / 2 / u, (streetEnd - f.x2) / u - 3.6); // `tip`: how far his tail goes out, with the wider patches of long numbers too
        // In a pause the blanket would leave a dark sliver of that tail, so there it is under the blanket with the rest of him.
        return neckUp + (f.feet ? (f.c2 === 6 && !paused ? put(f.x2, f.y2 + bh / 2 + 4 * u, u, line("M16 -4Q" + at(tip, 0, tip, -18), a, 5)) : "") + put(f.x2, f.y2 + bh / 2 + 4 * u, u * S.feet, rect(-23, -4, 20, 15, b, ' rx="7"') + rect(3, -4, 20, 15, b, ' rx="7"')) : "");
      };
      /** Where a dog's head is, for head and for who asks: its middle, its px a unit, how far its nose is up (perch) and the mood. */
      const headAt = (f) => {
        const now = f.state === "now", mood = now ? (half ? "half" : "look") : wait(f) ? (f.street && !paused ? "bored" : "sleep") : miss ? "kind" : "glad";
        if (f.across) return { ...lying(f), mood, snub: 0 };
        return { x: f.x1, mood, ...(f.street ? { k: S.street, y: f.y1 - bh / 2 - (wait(f) ? 0 : S.rim) - rise(f) - 12 * S.street, snub: 0 } : perch(f)) };
      };
      const head = (f) => {
        const h = headAt(f), tilt = puzzled && f.state === "now" ? TILT : 0;
        if (f.across) return put(h.x, h.y, h.k, sideHead(coat(f), h.mood, false, puzzled, !f.margin && !lifts(f)), h.turn - tilt * (lifts(f) ? 0.6 : 1), true);
        return put(h.x, h.y, h.k, frontHead(coat(f), right && f.street && !S.low && h.mood === "glad" ? "wind" : h.mood, !f.street, h.snub), f.street ? tilt : tilt * 0.6);
      };
      const order = ["wait", "done", "now"].flatMap((state) => facts.filter((f) => f.state === state)); // the chosen dog lies on top

      /** The small cross at the corner of a number that is not right. It is ink, and never red. */
      const cross = (x, y) => put(x, y, u, circle(0, 0, 8, C.miss, INKED(2)) + line("M-3 -3L3 3M3 -3L-3 3", C.ink, 2.2));
      /**
       * The padlock of a chosen box, small in a white disc at its corner, so that the digits have the middle. It is at the same corner as the cross, and further out, since it is larger.
       * After "Not yet." it is `tilted`: look.css shakes it for half a second, or with Less motion tilts it until the next press.
       */
      const padlock = (x, y, tilted) => put(x, y, u, circle(0, 0, 10.5, "#fff", INKED(2)) + put(0, 0.2, 1, (tilted ? '<g class="look-notyet">' : "") + rect(-5, -1.4, 10, 7.4, "#6d7886", ' rx="1.6"') + line("M-3 -1.8V-4Q-3 -6.8 0 -6.8Q3 -6.8 3 -4V-1.8", "#6d7886", 2) + (tilted ? "</g>" : "")));
      /**
       * The cursor. It is in the middle of an empty box and after what is typed, thinner there and with 4 px of white before it, so that it is no 1. What is typed stands in the middle as a whole number does, so no
       * box tells how long its number is. Only where digits fill the box (the longest number of its board) is there less white, and the digits are as much further to the left as the cursor needs (`left`).
       */
      const cursor = (q) => {
        const l = digits(q).length; if (!l) return { left: 0, from: -1.5 * u, wide: 3 * u };
        const ink = (l * 0.605 - 0.08) * grid.num / 2, inner = bw / 2 - w(4), air = Math.max(1.5 * u, Math.min(4 * u, inner - ink - 2 * u - 1.5 * u)), left = Math.min((air + 2 * u) / 2, Math.max(0, ink + air + 2 * u - (inner - 1.5 * u)));
        return { left, from: ink + air - left, wide: 2 * u };
      };
      const caret = (q) => { const { from, wide: cw } = cursor(q); return rect(X(q.c) + from, Y(q.r) - bh * 0.28, cw, bh * 0.56, C.blue, ' rx="' + n(cw / 2) + '"'); };
      /**
       * A number's patch. Only one that can be filled has an ink edge, and only the chosen one has the blue ring of the app, with white between it and the ink. A
       * wrong number stays in its box when another box is chosen, and then it has no ring.
       */
      const patch = (q) => {
        if (q.kind === "sign") return "";
        const x = X(q.c) - bw / 2, y = Y(q.r) - bh / 2, e = w(q.now ? 4 : 2.2), shape = (i, fill, more = "") => rect(x + i, y + i, bw - 2 * i, bh - 2 * i, fill, ' rx="' + n(Math.max(S.round - Math.min(0, i), 0)) + '"' + more);
        const ring = q.now ? shape(-S.ring[1], C.blue) + shape(-S.ring[0], "#fff") : "";
        if (q.typed) return ring + shape(e / 2, C.miss, ' stroke="' + C.ink + '" stroke-width="' + n(w(3)) + '" stroke-dasharray="' + (d.pad ? "11 7" : "7 4.6") + '"') + cross(x + bw - 4 * u, y + 4 * u);
        if (q.now) return ring + shape(e / 2, "#fff", INKED(e)) + caret(q) + (q.kind === "locked" ? padlock(x + bw - 0.5 * u, y + 0.5 * u, scene.tilted) : "");
        // A locked box that is half typed and left has its small padlock still, at the same corner as while it is chosen: its digits are not the reason why it says nothing.
        if (q.kind === "open" || digits(q)) return shape(e / 2, "#fff", INKED(e)) + (q.kind === "locked" ? padlock(x + bw - 0.5 * u, y + 0.5 * u, false) : "");
        if (q.kind === "locked") return shape(0.8, "#e3e7ed", ' stroke="' + QUIET + '" stroke-width="' + n(w(1.5)) + '"') + lock(X(q.c), Y(q.r), 25.5 * u);
        const yellow = facts.some((f) => f.state === "now" && f.at.some(([a, b]) => a === q.r && b === q.c)), green = q.done || q.kind === "found";
        return shape(0.8, green ? C.goodSoft : "#fffaf0", ' stroke="' + (yellow ? "#e3b84a" : green ? "#86c8a2" : "#b4c5e4") + '" stroke-width="' + n(w(1.6)) + '"');
      };

      // ---------- What is on the free ground ----------
      /** The squares that are taken: numbers and signs, and where a head, a tail or feet are, asleep or awake. The rest of the board is free, whatever its state. */
      const taken = new Set(P.map((q) => q.r + "," + q.c));
      facts.forEach((f) => (f.across ? [[f.r1, f.c1 - 1], [f.r1, f.c2 + 1], ...(f.margin ? [[f.r1, f.c1 - 2]] : [[f.r1 - 1, f.c1 - 1]])] : [[f.r1 - 1, f.c1], [f.r2 + 1, f.c2]]).forEach(([r, c]) => taken.add(r + "," + c)));
      const free = (r, c) => !taken.has(r + "," + c);
      /**
       * A box that has just opened has its padlock beside it, open, small and quiet: right under it if nothing is there, else at its right, its left or over
       * it. Where two dogs cross in their middles there is a sign on all four sides, and it hangs at the lower right corner (the lower left one, where the window or the bushes of the lawn are too near at the right). It is clear of the ring. `zx` and `zy` make it
       * smaller where two numbers are too near to each other for it (and under 0.7 of its size, when it would be less than 7 px wide, it is left out: it would be a speck, and the box itself says that it is open), and under the last row it is only if the longest dog leaves it room.
       */
      const opened = (scene.opened || []).map((key) => {
        const [r, c] = key.split(",").map(Number), zx = Math.min(1, (gx - bw - reach - S.rim - 2 * S.air) / (16 * u)), zy = Math.min(1, (gy - bh - reach - 2 * S.air) / (18.5 * u)), dx = bw / 2 + reach + 9.5 * u * zx, dy = bh / 2 + reach + 10.5 * u * zy;
        const roomy = r < B.rows - 1 || Y(r) + dy + 11 * u + S.air < S.words.top - (Math.abs(X(c) - S.ball[0]) < 1.6 * S.ball[1] + 10 * u ? 1.4 * S.ball[1] : 0);
        const [a, b] = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([i, j]) => free(r + j, c + i) && c + i >= 0 && c + i < B.cols && (j < 1 || roomy)) || [X(c) + dx + 6 * u * zx > streetEnd - (S.lawnAt ? 0.4 * S.lawnAt[2] : 0) ? -1 : 1, roomy ? 1 : -1], z = a && b ? Math.min(zx, zy) : a ? zx : zy;
        return z < 0.7 ? "" : put(X(c) + a * dx, Y(r) + b * dy + u, 0.56 * u * z, rect(-9, -3, 18, 14, "#d5dbe4", ' rx="3" stroke="#6d7886" stroke-width="2.4"') + line("M-5.5 -4V-9Q-5.5 -14.5 0 -14.5Q5 -14.5 5.8 -10.5", "#6d7886", 3) + circle(0, 3, 1.8, "#6d7886") + line("M0 3V6", "#6d7886", 1.8), 10);
      }).join("");
      /** The largest free piece of the board for something `wide` times as wide as it is tall: [middle x, middle y, how wide that can be]. A dog takes as much of the squares beside him as he does at the most. */
      const room = (wide) => {
        let best = [0, 0, 0];
        for (let r1 = 0; r1 < B.rows; r1++) for (let r2 = r1 + 1; r2 < B.rows; r2++) for (let c1 = 0; c1 < B.cols; c1++) for (let c2 = c1 + 1; c2 < B.cols; c2++) {
          let ok = true; for (let r = r1; ok && r <= r2; r++) for (let c = c1; ok && c <= c2; c++) ok = free(r, c);
          if (!ok) continue;
          const l = c1 ? X(c1 - 1) + bw / 2 + reach : X(0) - bw / 2, r = c2 < B.cols - 1 ? X(c2 + 1) - bw / 2 - reach : X(c2) + bw / 2, t = r1 ? Y(r1 - 1) + bh / 2 + reach : Y(0) - bh / 2, b = r2 < B.rows - 1 ? Y(r2 + 1) - bh / 2 - reach : Y(r2) + bh / 2, size = Math.min(r - l, (b - t) * wide);
          if (size > best[2]) best = [(l + r) / 2, (t + b) / 2, size];
        }
        return best;
      };
      /**
       * On the free ground there is one large quiet thing, or nothing, and never anything that can be counted. Where a board has a free middle the cat of Leo's walks
       * sleeps there, through all of it. She is the app's own drawing, without her stripes and in the ground's own colors. A board of seven facts has no such place. There the
       * iPad's heap of leaves stands in the lower right corner, if no number is there.
       */
      const [catX, catY, most] = room(60 / 28), catWide = Math.min(S.cat[0], most * 0.74), heaped = !!S.pile && catWide < S.cat[1] && !number(B.rows - 1, B.cols - 1), heap = () => (heaped ? pile(X(B.cols - 1), Y(B.rows - 1)) : "");
      const ground = () => {
        const x = catX, y = catY, size = catWide;
        if (size < S.cat[1]) return heap();
        const tone = { "#e59b4a": 0.5, "#c77c2f": 0.5, "#fbe6c4": 0.3, "#d98a8a": 0.2, "#3a2718": 0.4 };
        return oval(x, y + size * 0.215, size * 0.49, 5.5 * u, ONPAVE) + sym("dg-cat", x - size / 2, y - size * 0.24, size, size * 28 / 60).replace(/<path d="M14 13q2[^>]*>/, "").replace(/<path d="M52 16l6[^>]*>/, "").replace(/#[0-9a-f]{6}/g, (c) => (tone[c] === undefined ? c : mix(c, T.pave, tone[c])));
      };
      const nows = order.filter((f) => f.state === "now");
      /**
       * A pause. A blanket is drawn up over the whole heap, so that nobody can use a pause to work out a box: no number and no sign is seen, and none is in the page either. It is
       * made of the wool of the sleepers' sweaters, and they are all asleep under it, whatever they were before. It goes from a little outside the first number to a little
       * outside the last one, so each head, rump and foot that is outside the numbers looks out of it, on every board: the heads in the street lie on its turned-down top with
       * a paw at each side, the ones at the left have their noses out, the tails of those who lie look out at the right and the feet of those who sit at the bottom. Who is between two facts is all under it, and so is the tail of one who sits.
       * It is lumpy from what is under it. Each dog is a soft ridge, and where he looks out the ridge goes on to the edge, and the edge bulges over him.
       * Pale paw prints are knitted in, in even rows over everything, so that they say nothing of what is below. They are left out around the patch with the words, and where the heap of leaves is, since half a print behind a sleeper is a blot.
       */
      const blanket = () => {
        const x0 = X(0) - bw / 2 - 4 * u, x1 = X(B.cols - 1) + bw / 2 + 4 * u, y0 = Y(0) - bh / 2 - 8 * u, y1 = Y(B.rows - 1) + bh / 2 + 4 * u, r = 17 * u, hem = 17 * u, h = S.thin * big / 2 + 5 * u, out2 = 3.4 * u;
        const lying = facts.filter((f) => f.across), sitting = facts.filter((f) => !f.across), left = lying.filter((f) => f.margin && !f.c1), rightOut = lying.filter((f) => f.c2 === B.cols - 1), down = sitting.filter((f) => f.r2 === B.rows - 1);
        /** One side of the blanket, from one corner to the next: it bulges `out2` px at each of the places given, which are along it. `to` makes a point from [along, out]. */
        const side = (places, way, to) => places.slice().sort((m, o) => way * (m - o)).map((m) => "L" + to(m - way * h * 1.25, 0) + "C" + to(m - way * h * 0.6, 0) + " " + to(m - way * h * 0.7, out2) + " " + to(m, out2) + "C" + to(m + way * h * 0.7, out2) + " " + to(m + way * h * 0.6, 0) + " " + to(m + way * h * 1.25, 0)).join("");
        const low2 = Math.max(Y(0) + h * 1.3, y0 + hem), body = "M" + at(x0 + r, y0) + "H" + n(x1 - r) + "Q" + at(x1, y0, x1, y0 + r) + side(rightOut.map((f) => Math.max(f.y1, low2)).filter((y) => y + h * 1.25 < y1 - r), 1, (m, o) => at(x1 + o, m)) + "L" + at(x1, y1 - r) + "Q" + at(x1, y1, x1 - r, y1) +
          side(down.map((f) => f.x1).filter((x) => x - h * 1.25 > x0 + r && x + h * 1.25 < x1 - r), -1, (m, o) => at(m, y1 + o * 0.6)) + "L" + at(x0 + r, y1) + "Q" + at(x0, y1, x0, y1 - r) + side(left.map((f) => Math.max(f.y1, low2)).filter((y) => y + h * 1.25 < y1 - r), -1, (m, o) => at(x0 - o, m)) + "L" + at(x0, y0 + r) + "Q" + at(x0, y0, x0 + r, y0) + "Z";
        const far2 = 2 * h, capped = (x, y, r, from) => Array.from({ length: 13 }, (_, i) => [x + r * Math.cos((from + i * 15) * Math.PI / 180), y + r * Math.sin((from + i * 15) * Math.PI / 180)]);
        /** A dog under it: round at his ends, and where he looks out the ridge goes on and the blanket's edge cuts it. */
        const ridge = (f, dy, color) => cut(body, f.across ? [...capped(f.x1 - (left.includes(f) ? far2 : 0), f.y1 + dy, h, 90), ...capped(f.x2 + (rightOut.includes(f) ? far2 : 0), f.y1 + dy, h, 270)] : [...capped(f.x1, f.y1 - (f.street ? far2 : 0), 0.85 * h, 180), ...capped(f.x1, f.y2 + (down.includes(f) ? far2 : 0), 0.85 * h, 0)], color);
        const paws = (f) => [-1, 1].map((v) => rect(f.x1 + v * 13.5 * S.street - 5.6 * S.street, y0 - 2 * u, 11.2 * S.street, 6.6 * S.street, f.coat[1], ' rx="' + n(3.3 * S.street) + '"')).join(""), strip = (y, high, color) => cut(body, boxed(x0 - 2 * out2, y, x1 - x0 + 4 * out2, high), color);
        const [cw, ch] = S.cover, cx = (X(0) + X(B.cols - 1)) / 2, cy = (Y(0) + Y(B.rows - 1)) / 2 + 6 * u, print = (x, y, turn) => put(x, y, 1.25 * u, oval(0, 2.4, 3.7, 3.1, "#e8effd") + [[-4.8, -1.2], [-1.75, -4], [1.75, -4], [4.8, -1.2]].map(([a, b]) => oval(a, b, 1.4, 1.9, "#e8effd")).join(""), turn);
        // The prints stand in rows about 54 by 40 u apart, every other row moved by half a step, and the steps are such that the rows fill the blanket.
        const prints = [], stepX = (x1 - x0 - 44 * u) / Math.round((x1 - x0 - 44 * u) / (54 * u)), stepY = (y1 - y0 - hem - 40 * u) / Math.round((y1 - y0 - hem - 40 * u) / (40 * u));
        for (let y = y0 + hem + 22 * u, i = 0; y < y1 - 12 * u; y += stepY, i++) for (let x = x0 + 22 * u + (i % 2 ? stepX / 2 : 0); x < x1 - 16 * u; x += stepX) if ((Math.abs(x - cx) > cw / 2 + 11.5 * u || Math.abs(y - cy) > ch / 2 + 11.5 * u) && !(heaped && x > X(B.cols - 1) + S.pile[0] - 92 * (S.pile[2] || 1) && y > Y(B.rows - 1) + S.pile[1] - 130 * (S.pile[2] || 1))) prints.push(print(x, y, i % 2 ? 16 : -16));
        return p(body, "#c3d2f1") + sitting.map((f) => ridge(f, 0, "#cad8f4")).join("") + lying.map((f) => ridge(f, 3.5 * u, "#b5c6ec") + ridge(f, 0, "#d1ddf6")).join("") + prints.join("") +
          strip(y0 + hem, 4 * u, "#b1c3ea") + strip(y0 - 2, hem + 2, KNIT) + strip(y0 + hem - 5 * u, 2 * u, "#9db2d8") + p(body, "none", ' stroke="' + QUIET + '" stroke-width="' + n(w(2)) + '" stroke-linejoin="round"') +
          rect(cx - cw / 2, cy - ch / 2, cw, ch, "#fffaf0", ' rx="' + n(S.round * 1.6) + '" stroke="#9db2d8" stroke-width="' + n(w(1.6)) + '"') + facts.filter((f) => f.street).map((f) => head(f) + paws(f)).join("");
      };
      /** One layer of all dogs: each fact has a group with its number, sleepers first, then the finished, then the chosen. */
      const layer = (draw) => order.map((f) => '<g data-fact="' + f.i + '">' + draw(f) + "</g>").join("");
      const dogs = paused ? facts.map(back).join("") + facts.filter((f) => f.margin && !f.c1).map(head).join("") + blanket() + heap() : layer(back) + layer(sweater) + both(nows) + layer(head);
      /** The patches, one for each number, and the padlocks that have just opened. Typing changes only these. */
      const patches = paused ? "" : P.map(patch).join("") + opened;

      // ---------- The longest dog ----------
      const W = S.words, atEnd = Q.is === "ball" && Q.found.length < 21 ? S.end : { ...S.end, ...S.end.two, long: true };
      // At the end Leo rides under the board's right half, and his ears or a friend's are as high as the feet of one who sits there in the last row (the spiral). On that board he and the longest dog run `sink` px lower, with the words.
      const sunk = S.end.sink && B.rows === 7 && facts.some((f) => !f.across && f.r2 === 6 && f.c2 > 3) ? S.end.sink : 0, E = { ...atEnd, top: atEnd.top + sunk, foot: atEnd.foot + sunk }, LONG = BROWNS[0], TRIM = L("#6fa3c0", "#5aa6b4"), TRIM2 = L("#5787a6", "#428a9a"), SEAM = "#cfa97f", seam = ' stroke="' + SEAM + '" stroke-width="' + n(w(2)) + '"';
      /** His sweater's blue rib, `wide` by `high` px, its middle at [x, y]. */
      const cuff = (x, y, wide, high, turn = 0) => put(x, y, 1, rect(-wide / 2, -high / 2, wide, high, TRIM, ' rx="' + n(wide * 0.36) + '"') + line([-0.32, -0.16, 0, 0.16, 0.32].map((v) => "M" + at(-wide * 0.28, v * high) + "H" + n(wide * 0.28)).join(""), TRIM2, 1.5 * u), turn);
      /** A collar that stands up on his back, knitted as the one at his neck: its middle is at x and its foot at `foot`. */
      const collar = (x, foot, wide, high) => { const k = Math.max(5, Math.round(wide / (7 * u))); return rect(x - wide / 2, foot - high, wide, high, TRIM, ' rx="' + n(high * 0.36) + '"') + line(Array.from({ length: k }, (_, i) => "M" + at(x + wide * ((i + 0.5) / k - 0.5) * 0.94, foot - high * 0.74) + "V" + n(foot - high * 0.26)).join(""), TRIM2, 1.5 * u); };
      /**
       * He lies across the foot of the street with his chin on his paws, and his sweater is where the words are: one flat cream,
       * with a blue stripe and a rib only at its ends, where there are no letters. The tight round lump in his back is the ball: the
       * knit is stretched over it, and a bit of green is seen where a stitch has come loose. He stays where he is all the time. On an
       * iPad there is room for Show me on his sweater. On an iPhone it stands where his head was, and he lays his chin on it (`under`). `a0` and `b0` are the ends of his sweater.
       */
      const a0 = W.x0 + 27 * u, b0 = W.x1 - 49 * W.head, slim = S.tool.slim[grid.long], keyX = S.tool.key[0] + slim, kw = S.tool.key[1] - slim, kh = S.tool.key[2], keyY = S.tool.inside ? (W.top + W.foot - kh) / 2 : S.tool.on ? (W.top + W.foot - kh - 5) / 2 : W.foot - kh - 5;
      /**
       * Where his chin is (`ky`): on the key. Where a number is right over the key, in the board's lower right corner, there is no room for his whole head. Then he is
       * `low` px lower and looks over the key from behind it, and a little further in (`kx`), so that the sock's toe is all behind the key.
       */
      const low = under && number(B.rows - 1, B.cols - 1) ? Math.max(0, Y(B.rows - 1) + bh / 2 + 9 * u + S.air - (keyY - 24.1 * W.head)) : 0, kx = keyX - low * 0.45, ky = keyY + low;
      const mood = paused ? "sleep" : !chosen ? "wakes" : /^(✗ )?Not quite/.test(B.line) ? "soft" : "bored";
      const lies = () => {
        const y = W.top, f = W.foot, k = W.head, r = 18 * u, q = 9 * u, socked = done > 0, hid = lump(Q, S.ball, y, KNIT, SEAM, collar); // Leo loses the sock in his first run, so it is there as soon as a fact is finished, whatever he does now
        const body = "M" + at(a0, y + r) + "Q" + at(a0, y, a0 + r, y) + hid.way + "H" + n(b0 - q) + "Q" + at(b0, y, b0, y + q) + "V" + n(f - q) + "Q" + at(b0, f, b0 - q, f) + "H" + n(a0 + r * 0.8) + "Q" + at(a0, f, a0, f - r * 0.8) + "Z";
        const face = sideHead(LONG, mood, false, socked) + (socked ? onNose(true) : ""), paws = (x, foot) => rect(x - 13 * k, foot - 6.6 * k, 29 * k, 6.6 * k, LONG[1], ' rx="' + n(3.3 * k) + '"'), hx = under ? kx + kw - 35.5 * k : b0 + 13 * k, tuck = Math.max(0, keyX + 16.5 * k - hx); // `tuck`: his neck is all behind the key, also where that is narrow
        return line("M" + at(a0 + 4 * u, y + 26 * u) + "Q" + at(a0 - 28 * u, y + 22 * u, a0 - 25 * u, f - 5 * u), LONG[0], 7.5 * u) + rect(a0 - 12 * u, y + 7 * u, 40 * u, f - y - 8 * u, LONG[0], ' rx="' + n(20 * u) + '"') + rect(a0 - 15 * u, f - 12 * u, 40 * u, 12.5 * u, LONG[1], ' rx="' + n(6 * u) + '"') + (under ? "" : paws(hx, f)) +
          hid.under + p(body, KNIT) + (hid.on || "") + cut(body, boxed(a0, y - 4, 8 * u, f - y + 8), TRIM) + (under ? "" : cut(body, boxed(b0 - 13 * u, y - 4, 5 * u, f - y + 8), TRIM)) + p(body, "none", seam) + hid.over +
          (under ? line("M" + at(hx - 6 * k + tuck, y + 14 * k) + "L" + at(hx, ky - 9 * k), LONG[0], 17 * k) + cuff(hx - 10.5 * k + tuck, y + 3 * u, 13 * u, 24 * k, 52) + paws(hx + 5 * k, ky + 1) + put(hx, ky - 12.6 * k, k, face) : cuff(b0 + u, (y + f) / 2, 14 * u, f - y - 7 * u) + put(hx, f - 13.2 * k, k, face));
      };
      /**
       * Where the words need four lines he is fat (`fat`): the largest text, and a third of an iPad. He lies as he always does, with the same tail, the same head and the same stripes, only his back goes up like a
       * loaf, as round over his tail as over his head, and his rump is as high as the straight of that end. With Show me there he lifts his head and lays his chin on the key, so the words
       * are at the left of both.
       */
      const fatHead = () => { const k = W.head, up = !!tool; return { k, up, x: up ? keyX + kw - 35.5 * k : b0 + 13 * k, foot: up ? keyY : W.foot }; };
      const sprawls = () => {
        const y = W.top, f = W.foot, r = Math.min(44 * u, 0.34 * (f - y)), q = 9 * u, socked = done > 0, hid = lump(Q, S.ball, y, KNIT, SEAM, collar), { k, x, foot, up } = fatHead();
        const body = "M" + at(a0, y + r) + "Q" + at(a0, y, a0 + r, y) + hid.way + "H" + n(b0 - r) + "Q" + at(b0, y, b0, y + r) + "V" + n(f - q) + "Q" + at(b0, f, b0 - q, f) + "H" + n(a0 + q * 1.6) + "Q" + at(a0, f, a0, f - q * 1.6) + "Z";
        const face = sideHead(LONG, mood, false, socked) + (socked ? onNose(true) : ""), paws = rect(x + (up ? 5 : 0) * k - 13 * k, foot + (up ? 1 : 0) - 6.6 * k, 29 * k, 6.6 * k, LONG[1], ' rx="' + n(3.3 * k) + '"');
        return line("M" + at(a0 + 4 * u, f - 34 * u) + "Q" + at(a0 - 28 * u, f - 38 * u, a0 - 25 * u, f - 5 * u), LONG[0], 7.5 * u) + rect(a0 - 12 * u, y + r * 0.8, 40 * u, f - y - r * 0.8 - u, LONG[0], ' rx="' + n(20 * u) + '"') + rect(a0 - 15 * u, f - 12 * u, 40 * u, 12.5 * u, LONG[1], ' rx="' + n(6 * u) + '"') + paws + (up ? line("M" + at(b0 - 8 * k, foot - 8 * k) + "L" + at(x, foot - 9 * k), LONG[0], 17 * k) : "") +
          hid.under + p(body, KNIT) + (hid.on || "") + cut(body, boxed(a0, y - 4, 8 * u, f - y + 8), TRIM) + cut(body, boxed(b0 - 13 * u, y - 4, 5 * u, f - y + 8), TRIM) + p(body, "none", seam) + hid.over + cuff(b0 + u, foot - 13.5 * k, 14 * u, 25 * k) + put(x, foot - (up ? 12.6 : 13.2) * k, k, face);
      };
      /**
       * At the end he is up and runs on his short legs, so long that his back end is off the screen. The sock is still on his nose.
       * They all sit astride on him, one behind the other, each with a leg over the sweater on our side, and Leo is in front with the
       * ball. Where it was, the sweater has a hole, and its thread flies behind.
       */
      const runs = () => {
        const { top: y, h, foot: f, b, head: k } = E, thick = 8.5 * k, q = 12 * k, [lx, lk] = E.leo;
        const stub = (x, dx, up, color) => line("M" + at(x, y + h - thick) + "L" + at(x + dx * 0.75, f - up - thick * 0.82) + "L" + at(x + dx, f - up - thick / 2) + "h" + n(thick * 0.5), color, thick);
        const body = "M-40 " + n(y + 4 * u) + "Q" + at(b * 0.5, y - 3 * u, b - q, y) + "Q" + at(b, y + u, b, y + q) + "V" + n(y + h - q) + "Q" + at(b, y + h, b - q, y + h) + "Q" + at(b * 0.5, y + h - 5 * u, -40, y + h + 3 * u) + "Z";
        /** A friend astride: the app's own drawing, so low that his legs are behind the sweater, and the two legs of our side in front of it. `g` is a px of his 40 wide box. */
        const rider = ([id, x, wide]) => { const g = wide / 40, coat = partsOf(who(id)).near; return { behind: fan([id, x, y + 10 * g, wide, 1, 1]), front: [-5, 5].map((v) => line("M" + at(x + (v - 1) * g, y - 2.5 * g) + "L" + at(x + (v + 1.2) * g, y + 3.4 * g), coat, 4.4 * g) + line("M" + at(x + (v + 1.2) * g, y + 3.8 * g) + "h" + n(1.4 * g), coat, 4.4 * g)).join("") }; }, his = along(Q, E, u, seam, collar), riders = E.riders.filter(([, x, wide]) => x + wide / 2 < his.from).map(rider);
        return oval(d.w * 0.48, f + 1, d.w * 0.44, 6 * u, shadow) + (his.rolls ? "" : stub(30 * k, -10 * k, 1.5 * k, LONG[1])) + stub(b - 22 * k, 15 * k, 1.5 * k, LONG[1]) + (his.rolls ? "" : stub(17 * k, -13 * k, 0, LONG[0])) + stub(b - 11 * k, 17 * k, 0, LONG[0]) + E.wake.map(leaf).join("") + his.under +
          line("M" + at(b - 12 * k, y + 14 * k) + "L" + at(b + 14 * k, y - k), LONG[0], 20 * k) + riders.map((v) => v.behind).join("") + p(body, KNIT) + cut(body, boxed(b - 17 * u, y - 8 * u, 5 * u, h + 16 * u), TRIM) + p(body, "none", seam) + his.on + riders.map((v) => v.front).join("") +
          cuff(b, y + 12 * k, 8 * k, 25 * k, -18) + put(b + 14.5 * k, y - 5 * k, k, sideHead(LONG, "glad") + onNose(false), -8) + coated(put(lx, y, lk, leoRides(Q.level, { ball: "ball", cart: "cone" }[Q.is] || "")), Q.coat) + his.over;
      };
      /** Who stands on the lawn at the end, where the keys were (an iPad held sideways): the friends, or the ice cream cart with the one who is waiting for it. */
      const onLawn = () => {
        const [x, foot, k] = (Q.is === "cart" && S.end.park) || [-Infinity, 0, 0], parked = k ? shade(x + 38 * k, foot - 2 * k, 72 * k) + sym("dg-ice-cream-cart", x, foot - 64 * k, 76 * k, 64 * k, true) + put(x + 34 * k, foot - 59 * k, k * 0.64, CONE + WAFER) : "";
        return parked + (S.end.friends || []).filter((v) => !k || v[1] - v[3] / 2 > x + 76 * k).map((v) => shade(v[1], v[2] - u, v[3] * 0.8) + fan(v)).join("");
      };
      /** The piece of lawn with the keys, when the window is held sideways: the hedge's round edge goes up its left side and along its top, as on the app's other pages (ios/look). */
      const bed = () => {
        const [x, y, s0] = S.lawnAt, down = Math.round((d.h + s0 - y) / s0), over = Math.ceil((d.w - x) / s0), bump = (dx, dy) => "a" + n(s0 * 0.52) + " " + n(s0 * 0.52) + " 0 01" + n(dx) + " " + n(dy);
        return p("M" + n(x) + " " + n(y + down * s0) + bump(0, -s0).repeat(down - 1) + bump(s0, -s0) + bump(s0, 0).repeat(over) + "V" + n(y + down * s0) + "Z", T.lawn);
      };
      const top = end ? E.lawn : S.lawn, lawn = scallops(d.w, top, S.tuft, T.lawn) + rect(0, top + S.tuft - 1, d.w, d.h, T.lawn) + (S.foot ? scallops(d.w, d.h - S.foot, 26 * u, L("#6f9f80", "#8fb84e")) : "");
      /** An iPad's keys do not fill its width, so there is grass at both sides of them, with leaves that came down. */
      const sides = S.sides && !end ? tufts(S.sides.tufts, L("#5f9273", "#79a544"), 1.5) + S.sides.leaves.map(leaf).join("") : "";
      /** On the Division side the socks are purple, and the longest dog's blue ribs are lilac. Nothing else is, since the sweaters' colors say the state. (In the app these are colors that the side sets.) */
      const DYES = scene.side === "division" ? { [SOCK]: C.purple, [FAR[SOCK]]: "#56408a", [FAR[SOCK2]]: "#e2d9ee", [TRIM]: L("#a592cf", "#a48fd2"), [TRIM2]: L("#8470b4", "#806ab6") } : {}, dyed = (svg) => Object.entries(DYES).reduce((v, [a, b]) => v.split(a).join(b), svg);
      const longest = (end ? onLawn() + runs() : W.fat ? sprawls() : lies()), pen = leoNow();
      return {
        air, pave: T.pave, lawn: T.lawn, turned: !!S.turned, place: dyed(place), leo: dyed(pen), leaves, ahead: right || short, bed: S.lawnAt ? bed() : "", ground: paused ? "" : ground(), dogs: dyed(dogs), patches, grass: dyed(lawn + sides), longest: dyed(longest),
        headOf: (i) => dyed(head(facts.find((f) => f.i === i))),   // the dog who gets up in a run: a drawing of his own over the others
        // For look.js, which puts the app's own boxes over the patches, and for the tests.
        heads: facts.map((f) => ({ i: f.i, across: f.across, margin: f.margin, street: f.street, state: f.state, ...headAt(f) })), leoAt: end ? null : S.leo[moment], cast,
        grid, cursor: chosen ? cursor(chosen) : null, says: end ? { x: (E.say || [4, E.leo[0] - 6 * u])[0], y: E.top - ((E.say || [])[2] || 0) + (E.long ? 1 : 7) * u, w: (E.say || [4, E.leo[0] - 6 * u])[1], h: E.h + (E.long ? 1 : -7) * u, size: E.size, until: E.thread === "hangs" ? E.hole - 36 * u : Infinity } : null
      };
    }

    return Object.freeze({ longDogs, badge: (drawn, errand) => { symbols = drawn; return badge(errandOf(errand)); } });
  })();

  window.TTG_LOOK_ART = Object.freeze({
    /** Secret Squares' house, piece by piece: wake.behind(S, moment), wake.window(S, q) and the rest (HOUSE, above). */
    wake: HOUSE,
    longDogs: LONG_DOGS.longDogs, dashBadge: LONG_DOGS.badge,
    movie: MOVIE.movie, moviePlaces: MOVIE.PLACES, movieDrawn: MOVIE.DRAWN, cushion: MOVIE.cushion, movieTick: MOVIE.tick, movieGoal: MOVIE.goal,
    clearer, CLEARER, arrived, ARRIVED, plainScene,
    spots: ADVENTURES,
    home: HOME_PARTS,
    map: MAP,
    /** The later places' maps, by the place's scene: a stop, the end with the friends met there, the horizon, and the road. */
    lands: LANDS,
    /** One tree and a run of fence for the gaps between the houses on Home, in the walk's units. */
    tree: '<svg viewBox="-36 -122 72 122" focusable="false">' + tree(0, 0, 1) + "</svg>",
    fence: '<svg viewBox="-5 -40 98 41" focusable="false">' + fence(0, 0, 5, 1) + "</svg>",
    /** The hills in one light, as a strip that can be any width: 200 of sky over them, and the yards' green at the foot. */
    hills(light) {
      const [back, front] = HILLS[light] || HILLS.morning;
      return '<svg viewBox="0 0 2560 180" preserveAspectRatio="xMidYMax slice" focusable="false"><defs><pattern id="look-home-hills" width="640" height="180" patternUnits="userSpaceOnUse">' +
        '<path d="M0 90Q80 10 160 70T320 60T480 70T640 90V180H0Z" fill="' + back + '"/><path d="M0 106Q110 58 220 100T430 96T640 106V180H0Z" fill="' + front + '"/></pattern></defs><rect y="2" width="2560" height="178" fill="url(#look-home-hills)"/></svg>';
    },
    /** What is on the round buttons: the way back, and Home's two. Quit's and Map's are look.css's, in the same line. */
    tick: '<svg viewBox="0 0 24 24" focusable="false"><path d="M5 13l5 5 9-11" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" focusable="false"><path d="M14 4l-8 8 8 8M6 12h15" fill="none" stroke="#17202b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    medal: '<svg viewBox="0 0 24 24" focusable="false"><g stroke="#17202b" stroke-width="1.6" stroke-linejoin="round"><path d="M8.5 13l-2 9 5.5-3 5.5 3-2-9z" fill="#2c5ba6"/><circle cx="12" cy="8.5" r="6.5" fill="#f5c13e"/></g></svg>',
    gear: '<svg viewBox="0 0 24 24" focusable="false"><g fill="#17202b">' + [0, 45, 90, 135].map((turn) => '<rect x="9.9" y="1.2" width="4.2" height="21.6" rx="1.6" transform="rotate(' + turn + ' 12 12)"/>').join("") + '<circle cx="12" cy="12" r="7.4"/></g><circle cx="12" cy="12" r="3.1" fill="#ffffff"/></svg>',
    grid: '<svg viewBox="0 0 24 24" focusable="false"><rect x="2" y="2" width="20" height="20" rx="3" fill="#ffffff"/><path d="M2 5a3 3 0 013-3h3.7v6.7H2z" fill="#a9d4f5"/><path d="M8.7 8.7h6.6v6.6H8.7z" fill="#f5c13e"/><path d="M8.7 2v20M15.3 2v20M2 8.7h20M2 15.3h20" stroke="#17202b" stroke-width="1.6"/><rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="#17202b" stroke-width="2"/></svg>',
    /** For the wall (Issue #286): the nail a frame hangs from, the rug, and the seal on an earned diploma. */
    nail: '<svg viewBox="0 0 60 16" focusable="false"><path d="M4 16L30 4 56 16" fill="none" stroke="#6b4a2f" stroke-width="2.5"/><circle cx="30" cy="4" r="3" fill="#8f98a5" stroke="#17202b" stroke-width="1.5"/></svg>',
    rug: '<svg viewBox="0 0 300 60" focusable="false"><ellipse cx="150" cy="30" rx="146" ry="27" fill="#c8483c" stroke="#17202b" stroke-width="3"/><ellipse cx="150" cy="30" rx="122" ry="20" fill="none" stroke="#fdf1c7" stroke-width="5"/></svg>',
    seal: '<svg viewBox="0 0 100 100" focusable="false"><path d="' + BURST + '" fill="' + GOLD + '" stroke="#17202b" stroke-width="4" stroke-linejoin="round"/><path d="M28 52l15 15 29-33" fill="none" stroke="#17202b" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    /**
     * Inside the side's own house (plans/286-practice-pages.md): all that stands in the room a child answers questions in. The
     * wall, the skirting and the floor are look.css's, the same as behind the diplomas. x = 0 is the middle, the wall meets the
     * floor at 194, and the boxes of what has a data-piece are look.js's PIECES. Ids start with look-room-.
     */
    inside(side) {
      const E = (w = 2.2) => ' stroke="' + INK + '" stroke-width="' + w + '" stroke-linejoin="round" stroke-linecap="round"', color = SIDE[side];
      const pane = (x, y, w, h, id) => '<clipPath id="look-room-' + id + '"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/></clipPath><g clip-path="url(#look-room-' + id + ')"><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#a9dcf7"/>' +
        [[0.75, 0.3, 24, "#b8dfae"], [0.88, 0.4, 12, GRASS]].map(([low, bend, rise, hill]) => '<path d="M' + (x - 10) + " " + (y + h * low) + "q" + w * bend + "-" + rise + " " + w * bend * 2 + " 0t" + w * 0.7 + " 0V" + (y + h + 5) + "H" + (x - 10) + 'Z" fill="' + hill + '"/>').join("") + "</g>" +
        '<path d="M' + x + " " + y + "h" + w + "v" + h + "h" + -w + 'z" fill="none" stroke="#ffffff" stroke-width="6"/><path d="M' + (x + w / 2) + " " + y + "v" + h + "M" + x + " " + (y + h / 2) + "h" + w + '" stroke="#ffffff" stroke-width="4"/>' +
        '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="' + (w + 8) + '" height="' + (h + 8) + '" rx="2" fill="none"' + E() + '/><rect x="' + (x + 3) + '" y="' + (y + 3) + '" width="' + (w - 6) + '" height="' + (h - 6) + '" fill="none"' + E(1.2) + "/>" +
        '<rect x="' + (x - 10) + '" y="' + (y + h + 4) + '" width="' + (w + 20) + '" height="7" rx="2" fill="#ffffff"' + E() + "/>";
      // Two rows of books in six colors, and a ball on the upper one.
      const shelf = (x, top, w, foot) => {
        const colors = ["#c8483c", "#f5c13e", SIDE.mul, TREE, SIDE.div, "#f29ab5", "#ffffff"], row = (foot - top - 10) / 2;
        let s = '<rect x="' + x + '" y="' + top + '" width="' + w + '" height="' + (foot - top) + '" rx="3" fill="#a9784f"' + E() + "/>", n = 0;
        for (const r of [0, 1]) {
          const y = top + 5 + r * row, stop = x + w - (r ? 18 : 30);
          s += '<rect x="' + (x + 5) + '" y="' + y + '" width="' + (w - 10) + '" height="' + (row - 5) + '" fill="#7d5433"' + E(1.6) + "/>";
          for (let at = x + 7; at < stop; n++) {
            const wide = 6 + (n * 5) % 4, tall = row - 12 - (n * 7) % 6;
            s += '<rect x="' + at + '" y="' + (y + row - 5 - tall) + '" width="' + wide + '" height="' + tall + '" rx="1.5" fill="' + colors[n % colors.length] + '"' + E(1.6) + "/>";
            at += wide;
          }
        }
        return s + use("dg-ball", x + w - 23, top + row - 15, 15, 15);
      };
      const piece = (name, drawn) => '<g data-piece="' + name + '">' + drawn + "</g>";
      return piece("door", '<rect x="-300" y="60" width="74" height="136" fill="' + color + '"' + E() + '/><rect x="-290" y="72" width="54" height="44" rx="2" fill="none"' + E(1.6) + '/><circle cx="-238" cy="132" r="4" fill="#f5c13e"' + E(1.4) + "/>") +
        piece("window", pane(0, 80, 64, 70, "sky")) + piece("window2", pane(206, 80, 64, 70, "sky2")) + piece("shelf", shelf(88, 106, 66, 200)) +
        piece("plant", '<path d="M-150 150q-14-30-4-44q10 14 6 44M-146 150q-4-40 12-56q8 20-6 56M-142 150q8-30 24-34q0 22-18 34" fill="' + TREE + '"' + E(1.6) + '/><path d="M-160 148h32l-5 30q0 20-11 20t-11-20z" fill="' + color + '"' + E() + "/>") +
        '<ellipse cx="-28" cy="226" rx="112" ry="15" fill="' + color + '"' + E() + '/><ellipse cx="-28" cy="225" rx="92" ry="10.5" fill="none" stroke="#ffffff" stroke-width="3"/>' + sitting(-56, 229, 1.1);
    },
    /**
     * The park behind two children's blankets, for the strip the dogs stand in, `w` by `h` px: the Picnic's own hills, trees and
     * hedge at the scale `k`, then the path, and the grass from there down to the page's foot. The ground is 0.85 of the way down the
     * strip, which is where Tug of war's scene has it (G.tugScenePlan), and that scene's own ground is not drawn (look.css).
     * `posts` are a sign's, { x, y, w }: each from there down to the hedge's foot, behind the dogs.
     */
    park(w, h, k, posts = []) {
      const ground = h * 0.85, foot = ground - h * 0.2, path = ground - h * 0.08, thick = Math.max(16, h * 0.13), n = (x) => Math.round(x * 10) / 10;
      return '<svg width="' + w + '" height="' + n(h) + '" viewBox="0 0 ' + w + " " + n(h) + '" focusable="false"><g transform="translate(' + w / 2 + " " + n(foot - 172 * k) + ") scale(" + k + ')">' + ADVENTURES.picnic.back + "</g>" +
        posts.map((p) => '<rect x="' + n(p.x - p.w / 2) + '" y="' + n(p.y) + '" width="' + p.w + '" height="' + n(foot + 3 - p.y) + '" fill="' + WOOD + '" stroke="' + INK + '" stroke-width="2"/>').join("") +
        '<rect x="-10" y="' + n(path) + '" width="' + (w + 20) + '" height="' + n(thick) + '" fill="#f3e3b8" stroke="#cdb57c" stroke-width="1.5"/><rect x="-10" y="' + n(path + thick) + '" width="' + (w + 20) + '" height="4000" fill="#7dbd72"/></svg>';
    },
    /** The small clock beside a timed run's time. Its hands stand still. */
    clock: '<svg viewBox="0 0 24 24" focusable="false"><circle cx="12" cy="13.5" r="8.5" fill="#ffffff" stroke="#17202b" stroke-width="2.6"/><path d="M12 13.5V8.6M12 13.5l3.2 2M9.5 1.8h5M12 1.8v3" fill="none" stroke="#17202b" stroke-width="2.6" stroke-linecap="round"/></svg>',
    /**
     * Tag Shuffle's gold tag without its cap (Issue #320): the Collar Tag clicker's honey disc and the loop it hangs by. Its
     * units are look.js's (TAG): the disc's middle is at 0, it is 148 across, and the loop reaches 106 up. The cap is the app's
     * own node, set in the disc by look.css, so its number can be read by the page's own font and sized in em of the cap.
     */
    tag: svg("-74 -106 148 180", TAG_BODY),
    /** A picture cap for a tag, by its id in GamesCore.TAG_PICTURES ("slide", "tennis", "swing", "leo", "balloon", "soccer"), or "" for any other. */
    cap: (id) => (Object.prototype.hasOwnProperty.call(TAG_PICTURES, id) ? svg("0 0 280 280", TAG_PICTURES[id]) : ""),
    /**
     * A gold tag hung by the road on Tag Shuffle's page before, as the drawings have it, with `face` on its cap: a picture's id
     * (its key, as above), or a number on the cream number side, its figures sized by their digits as in the round (look.css).
     * The tan rim reaches the ink edge, as on the round's caps, so no honey shows between them.
     */
    hung: (face) => svg("-74 -106 148 180", TAG_BODY + (typeof face === "number"
      ? '<circle r="62" fill="#cdbe96"/><circle r="56.5" fill="#f9ecc9"/><text class="look-capnum" text-anchor="middle" dominant-baseline="central" font-size="' + [73, 61, 48, 37][Math.min(4, String(face).length) - 1] + '">' + face + "</text>"
      : '<circle r="62" fill="#cdbe96"/><svg x="-62" y="-62" width="124" height="124" viewBox="0 0 280 280">' + (Object.prototype.hasOwnProperty.call(TAG_PICTURES, face) ? TAG_PICTURES[face] : "") + "</svg>") +
      '<circle r="62.9" fill="none" stroke="' + INK + '" stroke-width="1.75"/>'),
    /**
     * Pull together's picture on its key on the younger Games page (task 10.2 of plans/329-pm-look-and-games.md), as round 1
     * drew it (p9-key): the rope with its red middle mark, and the team's two marks on sticks, ★ on blue and ● on yellow.
     * Wider than it is tall, so it carries its own class and the look draws it 1.3 times as wide as the other pictures.
     */
    pull: '<svg class="look-pm-pull" viewBox="0 0 120 80" focusable="false"><path d="M8 52Q60 62 112 52" fill="none" stroke="' + INK + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M8 52Q60 62 112 52" fill="none" stroke="#e6c690" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="58" r="7" fill="#c8483c" stroke="' + INK + '" stroke-width="2"/>' +
      '<g transform="translate(14 14)"><circle r="13" fill="#7cc4ef" stroke="' + INK + '" stroke-width="2"/><path d="M0-7l2 5h5l-4 3 2 6-5-4-5 4 2-6-4-3h5z" fill="#fff" stroke="' + INK + '" stroke-width="1"/></g>' +
      '<g transform="translate(40 14)"><circle r="13" fill="' + YELLOW + '" stroke="' + INK + '" stroke-width="2"/><circle r="5" fill="' + INK + '"/></g><path d="M14 30v18M40 30v20" stroke="' + INK + '" stroke-width="3"/></svg>',
    /** The pictures at the end of a bar, by name: a room's bone, Balloon pop's balloon, Memory match's cards, and Tag Shuffle's tag. */
    goals: Object.freeze({
      // Tag Shuffle's: a gold tag with the Leo cap, as the drawings have it (the round's own dog is on the bar's other end).
      tag: badge("#ffffff", '<g transform="translate(23 22.4) scale(0.17)">' + TAG_BODY + '<svg x="-62" y="-62" width="124" height="124" viewBox="0 0 280 280">' + TAG_PICTURES.leo + '</svg><circle r="62" fill="none" stroke="' + INK + '" stroke-width="7"/></g>'),
      bone: badge("#ffffff", use("dg-bone", 6, 12, 34, 16)),
      balloon: badge("#ffffff", '<path d="M23 28q-2 3 1 7" fill="none"' + JOINED + '/><ellipse cx="23" cy="17" rx="8" ry="9.6" fill="' + YELLOW + '"' + JOINED + '/><path d="M23 26l-2.6 3.4h5.2z" fill="' + YELLOW + '"' + JOINED + "/>"),
      cards: badge("#ffffff", '<rect x="12" y="12" width="13" height="16" rx="2.5" fill="' + SIDE.mul + '"' + JOINED + '/><rect x="21" y="14" width="13" height="16" rx="2.5" fill="' + YELLOW + '" transform="rotate(8 27 22)"' + JOINED + "/>")
    }),
    /** A cloud in the sky the balloons rise through, shaded at its foot. */
    cloud: svg("0 -48 104 50", cloud(4, 0, 1, PAPER, "#dcebf7")),
    /** A washing line `w` long and 18 tall, hanging a little in its middle. It is drawn at its own length, so it is as thick on every device. */
    line: (w) => '<svg width="' + w + '" height="18" focusable="false">' + [[INK, 4], ["#e6c690", 1.6]].map(([color, thick]) => '<path d="M0 2Q' + w / 2 + " 16 " + w + ' 2" fill="none" stroke="' + color + '" stroke-width="' + thick + '"/>').join("") + "</svg>",
    /** The basket the washing came in. */
    basket: svg("-37 -50 74 52", '<path d="M-28 -30q6 -14 18 -8q10 -12 20 -2q12 -6 18 10z" fill="#ffffff"' + JOINED + '/><path d="M-34 -30h68l-7 30h-54z" fill="#c99c5e"' + JOINED + '/><path d="M-31 -18h62M-28 -8h56M-18 -30l4 30M0 -30v30M18 -30l-4 30" fill="none" stroke="' + TRUNK + '" stroke-width="2"/>'),
    /** The park behind a washing line, `w` by `h`: the Picnic's own hills, trees, hedge and lawn, `k` times their size, with the lawn's edge at `y`, and nearer grass from `near` down. */
    yard: (w, h, y, k, near) => '<svg width="' + w + '" height="' + h + '" focusable="false"><g transform="translate(' + w / 2 + " " + (y - 172 * k) + ") scale(" + k + ')">' + ADVENTURES.picnic.back + '</g><rect y="' + near + '" width="' + w + '" height="' + Math.max(0, h - near) + '" fill="#7dbd72"/></svg>',
    again: '<svg viewBox="0 0 24 24" focusable="false"><path d="M19.5 12a7.5 7.5 0 11-2.6-5.7" fill="none" stroke="#17202b" stroke-width="3.6" stroke-linecap="round"/><path d="M13.8 7.6h6.2V1.6z" fill="#17202b" stroke="#17202b" stroke-linejoin="round"/></svg>',
    smallDiploma,
    /** A side's own little house, for the round button that opens its chart: blue for Times tables and purple for Division, as on Home. */
    house: (side) => '<svg viewBox="0 0 24 24" focusable="false"><g stroke="#17202b" stroke-width="1.6" stroke-linejoin="round"><path d="M4.5 11.5V21h15v-9.5" fill="#ffffff"/><path d="M2 12L12 3.5 22 12z" fill="' + SIDE[side] + '"/><path d="M10 21v-4.5a2 2 0 014 0V21z" fill="' + SIDE[side] + '"/></g></svg>',
    /** For Times tables and Division: a picked table's check, the check on Review with no number, and the ball on the road. */
    picked: '<svg viewBox="0 0 20 20" focusable="false"><circle cx="10" cy="10" r="9" fill="#ffffff" stroke="#17202b" stroke-width="2"/><path d="M5.5 10.4l3 3 6-6.6" fill="none" stroke="#17202b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" focusable="false"><path d="M4.5 12.5l5 5 10-11" fill="none" stroke="#17202b" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ball: svg("-2 -2 28 28", use("dg-ball", 0, 0, 24, 24)),
    /** Two balloons tied at the side of the road, for the left and for the right: the page before a round of Balloon pop. */
    balloons: [[[30, 66, "#f5c13e"], [62, 31, "#7cc4ef"]], [[40, 31, "#f7a9bf"], [72, 66, "#c9b3e6"]]].map((two) => svg("0 0 102 142", two.map(([x, y, color]) =>
      '<path d="M' + x + " " + (y + 29) + "q6 20 " + (51 - x) + " " + (108 - y) + '" fill="none" stroke="' + INK + '" stroke-width="1.6"/><ellipse cx="' + x + '" cy="' + y + '" rx="24" ry="29" fill="' + color + '" stroke="' + INK + '" stroke-width="2.2"/>' +
      '<ellipse cx="' + (x - 10) + '" cy="' + (y - 13) + '" rx="5" ry="4" fill="#ffffff"/>').join(""))),
    /**
     * The yards across the road, 2600 units of them, for the pages of each side: the walk's own pattern, with the house
     * tapped on Home in the middle, the blue one for times tables and the purple one for division. Plus and Minus has a
     * pattern of its own, with the green house where the blue one is (plans/329-pm-look-and-games.md, task 3.2).
     */
    yards: (house) => svg((house === "div" ? 436 : 66) - 1300 + " 60 2600 116", defs("noon", house === "pm" || (house === "frac" && "frac")) + '<rect x="-2000" y="-200" width="5000" height="440" fill="url(#look-yards' + (house === "pm" ? "-pm" : house === "frac" ? "-frac" : "") + ')"/>'),
    /** The four Fractions games' stickers on the house's page (Issue #358), as the owner picked them in round 1 of the drawings. */
    fracGames: Object.freeze({
      share: '<svg viewBox="0 0 60 40"><rect x="4" y="12" width="52" height="18" rx="6" fill="#fff" stroke="#17202b" stroke-width="2.5"/><rect x="4" y="12" width="13" height="18" rx="5" fill="#d9772b"/><path d="M17 12v18M30 12v18M43 12v18" stroke="#17202b" stroke-width="2.5"/><rect x="4" y="12" width="52" height="18" rx="6" fill="none" stroke="#17202b" stroke-width="2.5"/></svg>',
      street: '<svg viewBox="0 0 60 40"><rect x="4" y="20" width="52" height="9" rx="3" fill="#8f98a3" stroke="#17202b" stroke-width="2"/><path d="M4 16v17M17 18v13M30 18v13M43 18v13M56 16v17" stroke="#17202b" stroke-width="2.5"/><circle cx="43" cy="11" r="5" fill="#d9772b" stroke="#17202b" stroke-width="2"/></svg>',
      lineup: '<svg viewBox="0 0 60 40"><g font-family="Andika, sans-serif" font-weight="700" font-size="11" text-anchor="middle" fill="#17202b"><rect x="3" y="6" width="16" height="28" rx="4" fill="#fff" stroke="#17202b" stroke-width="2"/><text x="11" y="18">1</text><path d="M6 21h10" stroke="#17202b" stroke-width="1.6"/><text x="11" y="31">8</text><rect x="22" y="6" width="16" height="28" rx="4" fill="#fff" stroke="#17202b" stroke-width="2"/><text x="30" y="18">1</text><path d="M25 21h10" stroke="#17202b" stroke-width="1.6"/><text x="30" y="31">4</text><rect x="41" y="6" width="16" height="28" rx="4" fill="#fff" stroke="#17202b" stroke-width="2"/><text x="49" y="18">1</text><path d="M44 21h10" stroke="#17202b" stroke-width="1.6"/><text x="49" y="31">2</text></g></svg>',
      same: '<svg viewBox="0 0 60 40"><rect x="4" y="8" width="52" height="7" rx="3" fill="#8f98a3" stroke="#17202b" stroke-width="2"/><rect x="4" y="26" width="52" height="7" rx="3" fill="#8f98a3" stroke="#17202b" stroke-width="2"/><path d="M30 4v34" stroke="#d9772b" stroke-width="3" stroke-dasharray="4 3"/><path d="M4 5v13M30 5v13M56 5v13M4 23v13M17 24v11M30 23v13M43 24v11M56 23v13" stroke="#17202b" stroke-width="2"/></svg>',
      // Grade 4 (Step 7c, as drawn): a street with the half's flag, and a treat being built with a cut mark.
      half: '<svg viewBox="0 0 60 40"><rect x="4" y="22" width="52" height="9" rx="3" fill="#8f98a3" stroke="#17202b" stroke-width="2"/><path d="M4 18v17M56 18v17" stroke="#17202b" stroke-width="2.5"/><path d="M30 33V6" stroke="#17202b" stroke-width="2.5" stroke-linecap="round"/><path d="M31 7h14l-4 5 4 5H31z" fill="#e9b949" stroke="#17202b" stroke-width="2" stroke-linejoin="round"/></svg>',
      together: '<svg viewBox="0 0 60 40"><rect x="4" y="12" width="52" height="18" rx="6" fill="#fff" stroke="#17202b" stroke-width="2.5"/><rect x="4" y="12" width="39" height="18" rx="5" fill="#d9772b"/><path d="M17 12v18M30 12v18M43 12v18" stroke="#17202b" stroke-width="2.5"/><rect x="4" y="12" width="52" height="18" rx="6" fill="none" stroke="#17202b" stroke-width="2.5"/><path d="M45 4l4 4M49 4l-4 4" stroke="#17202b" stroke-width="2" stroke-linecap="round"/></svg>',
    }),
    /** The Plus and Minus badge on its own, for the sign of a younger page (task 3.4): look.css's .look-pm-badge sizes it. */
    pmBadge: svg("0 0 64 34", PM_BADGE),
    /** Each place's parts of its SCENES row (app.js), by the place's scene, and its ground. A place not here keeps today's screen. */
    scenes: Object.freeze({
      // The hills start 2 units into their pattern: at its very top the pattern's last row of green bleeds in, and draws a
      // hair across the sky.
      street: Object.freeze({ defs, far: farOf("look-hills"), mid: "look-yards", base: "look-park", ground: GRASS_GROUND }),
      beach: Object.freeze({ defs: beachDefs, far: farOf("look-sea"), mid: "look-shore", path: beachPath, base: "look-blanket", ground: SAND_GROUND }),
      snow: Object.freeze({ defs: snowDefs, far: farOf("look-mountains"), mid: "look-cabins", path: snowPath, base: "look-cabin", ground: SNOW_GROUND }),
      sky: Object.freeze({ defs: skyDefs, far: farOf("look-below"), mid: "look-clouds", path: skyPath, base: "look-field", ground: CLOUD_GROUND })
    }),
    /** The neighborhood's ground in pieces, for Home and the map, which are always there. */
    grassEdge: GRASS_GROUND.edge, flowers: GRASS_GROUND.tuft, bush: GRASS_GROUND.bush,
    /** The hedge behind the keys, for a window wider than tall: `w` by `h`, with round tops that fill the width evenly, in the ground's own `fill`, or the park's green. */
    hedge(w, h, bump, fill = GRASS_GROUND.hedge) {
      const n = Math.max(2, Math.round(w / bump)), s = (w + 20) / n;
      return '<svg width="' + w + '" height="' + h + '"><path d="M0 ' + (h + 4) + "V24" + ("a" + s / 2 + " " + s / 2.2 + " 0 0 1 " + s + " 0").repeat(n) + "V" + (h + 4) + 'Z" fill="' + fill + '" stroke="' + INK + '" stroke-width="3"/></svg>';
    }
  });
})();
