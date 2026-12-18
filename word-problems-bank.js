/*
 * Word problems' words (Issue #103, plans/103-word-problems.md): the
 * stories, the 16 names, and every fixed line the screen shows or says.
 * Every word a child reads in this activity is in this one file, so a
 * Spanish copy later (#20) is one file, and the language gate's tests
 * (tests/word-problems.test.js) can read all of it.
 *
 * In the browser it attaches to window.WordProblemsBank; in Node it is
 * module.exports.
 *
 * A story is data (see "What a story is" in the plan):
 *   id        unique and stable; the tests and the review list use it
 *   op, kind  "mul" with "groups" or "array"; "div" with "share" or "group"
 *   fits      the numbers it fits, as [min, max] ranges on any of groups,
 *             size, and total (groups is how many groups, size how many in
 *             each, total the product); a story fits a fact when every range
 *             it gives holds
 *   unit      [singular, plural] of the noun the question asks about
 *   totalUnit division only: [singular, plural] of the total's noun, which
 *             the how line starts with ("24 stickers in all"); the same as
 *             unit in a sharing story, and the things put in the groups in a
 *             grouping story, whose unit is the groups (shells in jars)
 *   groupWord times only: the swapped note's "We write the number of bags first"
 *   lines     the sentences, the question last; {groups|bag|bags} gives
 *             "1 bag" or "6 bags", and {dog}, {friend}, {name} are filled in
 *   equal     sharing only: the equal-shares sentence, put just before the
 *             question (language gate rule 12)
 *   how       the structure, for both steps' feedback; a bare {size} is
 *             allowed only here
 *   answer    step two's answer line, in the story's words
 *
 * These are the six starter stories of step 1 (one of each kind, a spider
 * story whose size is always 8, and one that names the second number
 * first). Step 2 writes the full bank of about 48. Each one reads right at
 * its smallest numbers: where 1 in a group is not something a child would
 * say (a bag of 1 tennis ball, a row of 1 chair), its size starts at 2, and
 * no line says "of tennis balls" or "of chairs" next to a count that could
 * be 1.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.WordProblemsBank = api;
  // `window` when one is in scope, else `this`: the same root as word-problems.js, for the same reason (the tests'
  // new Function("window", src) loader passes the window as a parameter, not always as `this`).
})(typeof window !== "undefined" ? window : this, function () {
  "use strict";

  /** Freeze a value all the way down, so nothing that reads the bank can change it for the next reader. */
  function deepFreeze(o) {
    if (o && typeof o === "object" && !Object.isFrozen(o)) {
      Object.freeze(o);
      for (const v of Object.values(o)) deepFreeze(v);
    }
    return o;
  }

  const STORIES = [
    {
      // Equal groups, from the plan's own example. "They" is the two dogs, not a named child (rule 10 is about {name}).
      // The bags are counted on their own ("They carry 1 bag."), so the balls are named only with their number, and
      // a bag holds at least 2 (a bag of 1 tennis ball is not how anyone carries them).
      id: "park-balls",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [2, 12] },
      unit: ["tennis ball", "tennis balls"],
      groupWord: "bags",
      lines: [
        "{dog} and {friend} are dogs at the park.",
        "They carry {groups|bag|bags}.",
        "Each bag holds {size|tennis ball|tennis balls}.",
        "How many tennis balls do the dogs have?"
      ],
      how: "{groups|bag|bags}, {size} in each bag",
      answer: "The dogs have {total|tennis ball|tennis balls}."
    },
    {
      // An array: rows of carrots, rows first. A row holds at least 2, so "plants carrots" never stands for 1 carrot.
      id: "garden-carrots",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 12], size: [2, 12] },
      unit: ["carrot", "carrots"],
      groupWord: "rows",
      lines: [
        "{name} plants carrots in the garden.",
        "{name} plants {groups|row|rows}.",
        "Each row has {size|carrot|carrots}.",
        "How many carrots does {name} plant?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} plants {total|carrot|carrots}."
    },
    {
      // Sharing: the number of friends is known, the share is not. "Gives" rather than "shares with", since a child
      // who shares with 6 friends may keep some too, which would make 7 shares (the research's note on "share").
      id: "sticker-friends",
      op: "div",
      kind: "share",
      fits: { total: [2, 144], groups: [2, 12] },
      unit: ["sticker", "stickers"],
      totalUnit: ["sticker", "stickers"],
      lines: [
        "{name} gives {total|sticker|stickers} to {groups|friend|friends}.",
        "How many stickers does each friend get?"
      ],
      equal: "Each friend gets the same number.",
      how: "{total|sticker|stickers} in all. {groups|friend|friends} get the same number",
      answer: "Each friend gets {size|sticker|stickers}."
    },
    {
      // Grouping: the size of each group is known, the number of groups is not. The question counts jars, so the
      // unit is the jar (rules 4 and 7); the shells are the total, its totalUnit. A jar holds at least 2 shells: "Each
      // jar holds 1 shell" is not a jar anyone fills. The 1s in division (size 1) need stories where 1 in each group
      // is natural; step 2 writes those.
      id: "beach-shells",
      op: "div",
      kind: "group",
      fits: { total: [2, 144], size: [2, 12] },
      unit: ["jar", "jars"],
      totalUnit: ["shell", "shells"],
      lines: [
        "{name} picks up {total|shell|shells} at the beach.",
        "Each jar holds {size|shell|shells}.",
        "How many jars does {name} fill?"
      ],
      how: "{total|shell|shells} in all, {size} in each jar",
      answer: "{name} fills {groups|jar|jars}."
    },
    {
      // A true number set by nature: a spider has 8 legs, so the story fits a size of 8 only.
      id: "garden-spiders",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [8, 8] },
      unit: ["leg", "legs"],
      groupWord: "spiders",
      lines: [
        "{name} sees {groups|spider|spiders} in the garden.",
        "Each spider has {size|leg|legs}.",
        "How many legs does {name} count?"
      ],
      how: "{groups|spider|spiders}, {size} legs on each spider",
      answer: "{name} counts {total|leg|legs}."
    },
    {
      // Names the second number first (the chairs in a row before the rows), so the order of mention is no more a
      // cue than the tray's order. The first line sets the scene with no number, so "Each row" has something to
      // stand on, and the rows are counted on their own ("1 row", never "1 row of chairs"). A row holds at least 2.
      id: "show-chairs",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 12], size: [2, 12] },
      unit: ["chair", "chairs"],
      groupWord: "rows",
      lines: [
        "{name} puts out chairs for a show.",
        "Each row has {size|chair|chairs}.",
        "{name} puts out {groups|row|rows}.",
        "How many chairs does {name} put out?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} puts out {total|chair|chairs}."
    },

    // ---------- Step 2: the full bank, by theme ----------
    // Each comment says why the ranges are what they are. A size starts at 1 only where 1 in a group is something a
    // child would say ("Each nest has 1 egg."); sharing starts at 2 groups; a grouping story whose groups could be 1
    // never says "the dogs" or "the boxes" before the count.

    // The dog and the park.
    {
      // Names the size before the groups; "in all" in a times story. 1 splash a puddle reads naturally. One dog, so
      // no child reads "the dogs make 6 splashes" as 6 for each dog and multiplies by 2 as well.
      id: "dogs-park-puddles",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["splash", "splashes"],
      groupWord: "puddles",
      lines: [
        "{dog} is a dog who likes to jump in puddles.",
        "{dog} makes {size|splash|splashes} in each puddle.",
        "Today {dog} finds {groups|puddle|puddles}.",
        "How many splashes does {dog} make in all?"
      ],
      how: "{groups|puddle|puddles}, {size} in each puddle",
      answer: "{dog} makes {total|splash|splashes}."
    },
    {
      // Names the size before the groups. The first line has no number, so "Each bench" has something to stand on.
      id: "dogs-park-bench-ducks",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 8] },
      unit: ["duck", "ducks"],
      groupWord: "benches",
      lines: [
        "Ducks like to sit on the benches by the pond.",
        "Each bench has {size|duck|ducks} on it.",
        "{name} sees {groups|bench|benches} with ducks.",
        "How many ducks does {name} see?"
      ],
      how: "{groups|bench|benches}, {size} on each bench",
      answer: "{name} sees {total|duck|ducks}."
    },
    {
      // A row of 1 dog is not a row, so size starts at 2. The dogs only sit, a dog thing.
      id: "dogs-park-picture",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 8], size: [2, 10] },
      unit: ["dog", "dogs"],
      groupWord: "rows",
      lines: [
        "{name} takes a picture of the dogs at the park.",
        "The dogs sit in {groups|row|rows}.",
        "Each row has {size|dog|dogs}.",
        "How many dogs are in the picture?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "The picture has {total|dog|dogs}."
    },
    {
      // Names the size before the groups. Dogs digging tidy rows of holes is the joke; a row holds at least 2.
      id: "dogs-park-holes",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 10], size: [2, 10] },
      unit: ["hole", "holes"],
      groupWord: "rows",
      lines: [
        "{dog} and {friend} are dogs who dig holes in rows.",
        "Each row has {size|hole|holes}.",
        "The dogs dig {groups|row|rows}.",
        "How many holes do the dogs dig?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "The dogs dig {total|hole|holes}."
    },
    {
      // "Gives", not "shares", as in sticker-friends, so the child keeps no share.
      id: "dogs-park-balls-share",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 10] },
      unit: ["ball", "balls"],
      totalUnit: ["ball", "balls"],
      lines: [
        "{name} brings {total|ball|balls} to the park.",
        "{name} gives the balls to {groups|dog|dogs}.",
        "How many balls does each dog get?"
      ],
      equal: "Each dog gets the same number.",
      how: "{total|ball|balls} in all. {groups|dog|dogs} get the same number",
      answer: "Each dog gets {size|ball|balls}."
    },
    {
      // Names the divisor (the dogs) before the total; "in all" in a division story. Toys, not treats, so food is
      // never a reward.
      id: "dogs-park-pond-toys",
      op: "div",
      kind: "share",
      fits: { groups: [2, 8], size: [1, 8] },
      unit: ["toy", "toys"],
      totalUnit: ["toy", "toys"],
      lines: [
        "{name} takes {groups|dog|dogs} to the pond.",
        "{name} has {total|toy|toys} in all for the dogs.",
        "How many toys does each dog get?"
      ],
      equal: "Each dog gets the same number.",
      how: "{total|toy|toys} in all. {groups|dog|dogs} get the same number",
      answer: "Each dog gets {size|toy|toys}."
    },
    {
      // Grouping where 1 a group is natural (one stick a dog), for the 1s in division. Groups start at 2, so "The
      // dogs" is never 1 dog.
      id: "dogs-park-sticks",
      op: "div",
      kind: "group",
      fits: { groups: [2, 12], size: [1, 5] },
      unit: ["dog", "dogs"],
      totalUnit: ["stick", "sticks"],
      lines: [
        "The dogs at the park find {total|stick|sticks}.",
        "Each dog brings {size|stick|sticks} to {name}.",
        "How many dogs bring sticks to {name}?"
      ],
      how: "{total|stick|sticks} in all, {size} for each dog",
      answer: "{name} gets sticks from {groups|dog|dogs}."
    },
    {
      // Names the size before the total. 1 kite a bag is natural, for the 1s in division; groups start at 2.
      id: "dogs-park-kites",
      op: "div",
      kind: "group",
      fits: { groups: [2, 10], size: [1, 5] },
      unit: ["bag", "bags"],
      totalUnit: ["kite", "kites"],
      lines: [
        "{name} puts kites in bags for a day at the park.",
        "Each bag holds {size|kite|kites}.",
        "{name} has {total|kite|kites} in all.",
        "How many bags does {name} fill?"
      ],
      how: "{total|kite|kites} in all, {size} in each bag",
      answer: "{name} fills {groups|bag|bags}."
    },

    // Animals and bugs, the garden, the farm.
    {
      // A true number: an ant has 6 legs. Names the size first; "in all" in a times story.
      id: "garden-animals-ant-legs",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 20], size: [6, 6] },
      unit: ["leg", "legs"],
      groupWord: "ants",
      lines: [
        "An ant has {size|leg|legs}.",
        "{name} sees {groups|ant|ants} in the grass.",
        "How many legs does {name} see in all?"
      ],
      how: "{groups|ant|ants}, {size} legs on each ant",
      answer: "{name} sees {total|leg|legs}."
    },
    {
      // "Each nest has 1 egg." reads naturally, so size starts at 1. The child helps and finds eggs; nothing is eaten.
      id: "garden-animals-nest-eggs",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["egg", "eggs"],
      groupWord: "nests",
      lines: [
        "{name} helps out with the chickens on the farm.",
        "{name} looks in {groups|nest|nests}.",
        "Each nest has {size|egg|eggs}.",
        "How many eggs does {name} find?"
      ],
      how: "{groups|nest|nests}, {size} in each nest",
      answer: "{name} finds {total|egg|eggs}."
    },
    {
      // Ducks walking to the water in neat rows, counted by {name}. The rows are named in the same sentence as the
      // ducks, and {name} does the counting, so no count is ever the subject of a verb. A row holds at least 2.
      id: "garden-animals-duck-rows",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 10], size: [2, 10] },
      unit: ["duck", "ducks"],
      groupWord: "rows",
      lines: [
        "{name} watches the ducks on the farm.",
        "The ducks walk to the water in {groups|row|rows}.",
        "Each row has {size|duck|ducks}.",
        "How many ducks does {name} count?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} counts {total|duck|ducks}."
    },
    {
      // Sharing with 2 to 10 rabbits, each share at most 10 carrots. Nothing suggests hunger or not enough.
      id: "garden-animals-rabbit-carrots",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 10] },
      unit: ["carrot", "carrots"],
      totalUnit: ["carrot", "carrots"],
      lines: [
        "{name} has {total|carrot|carrots} for {groups|rabbit|rabbits}.",
        "The rabbits run over to {name}.",
        "How many carrots does each rabbit get?"
      ],
      equal: "Each rabbit gets the same number.",
      how: "{total|carrot|carrots} in all. {groups|rabbit|rabbits} get the same number",
      answer: "Each rabbit gets {size|carrot|carrots}."
    },
    {
      // Names the groups (the rows) before the total. The draft said garden "beds", a word with two meanings, so the
      // groups are rows.
      id: "garden-animals-seed-rows",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 12] },
      unit: ["seed", "seeds"],
      totalUnit: ["seed", "seeds"],
      lines: [
        "The school garden has {groups|row|rows}.",
        "{name} has {total|seed|seeds} to plant.",
        "How many seeds does each row get?"
      ],
      equal: "Each row gets the same number.",
      how: "{total|seed|seeds} in all. {groups|row|rows} get the same number",
      answer: "Each row gets {size|seed|seeds}."
    },
    {
      // The division partner of garden-spiders: 8 legs a spider. "looks for spiders" reads right at 1 spider.
      id: "garden-animals-spider-legs",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [8, 8] },
      unit: ["spider", "spiders"],
      totalUnit: ["leg", "legs"],
      lines: [
        "{name} looks for spiders in the garden.",
        "A spider has {size|leg|legs}.",
        "{name} counts {total|leg|legs} in all.",
        "How many spiders does {name} find?"
      ],
      how: "{total|leg|legs} in all, {size} legs on each spider",
      answer: "{name} finds {groups|spider|spiders}."
    },
    {
      // Grouping with the size per group given. The draft filled jars, as beach-shells does, so these are bunches. A
      // bunch has at least 2 flowers.
      id: "garden-animals-flower-bunches",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [2, 12] },
      unit: ["bunch", "bunches"],
      totalUnit: ["flower", "flowers"],
      lines: [
        "{name} picks {total|flower|flowers} in the garden.",
        "Each bunch has {size|flower|flowers}.",
        "How many bunches does {name} make?"
      ],
      how: "{total|flower|flowers} in all, {size} in each bunch",
      answer: "{name} makes {groups|bunch|bunches}."
    },

    // Building and stacking, art supplies, the class.
    {
      // Gentle silliness, a robot jumping for joy, and no {name}. A tower of 1 block is not a tower.
      id: "build-art-class-robot-towers",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [2, 20] },
      unit: ["block", "blocks"],
      groupWord: "towers",
      lines: [
        "A robot builds {groups|tower|towers} out of blocks.",
        "Each tower has {size|block|blocks}.",
        "The robot jumps up and down.",
        "How many blocks does the robot use in all?"
      ],
      how: "{groups|tower|towers}, {size} in each tower",
      answer: "The robot uses {total|block|blocks}."
    },
    {
      // Names the size first; "altogether" in a times story.
      id: "build-art-class-crayon-boxes",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [2, 24] },
      unit: ["crayon", "crayons"],
      groupWord: "boxes",
      lines: [
        "{name} gets out crayons to draw a big picture.",
        "Each box holds {size|crayon|crayons}.",
        "{name} opens {groups|box|boxes}.",
        "How many crayons does {name} have altogether?"
      ],
      how: "{groups|box|boxes}, {size} in each box",
      answer: "{name} has {total|crayon|crayons}."
    },
    {
      // Kept small (up to 36 desks) so a classroom stays believable.
      id: "build-art-class-desk-rows",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 6], size: [2, 6] },
      unit: ["desk", "desks"],
      groupWord: "rows",
      lines: [
        "{name} helps the class put the desks in rows.",
        "{name} makes {groups|row|rows}.",
        "Each row has {size|desk|desks}.",
        "How many desks does {name} put out?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} puts out {total|desk|desks}."
    },
    {
      // Sharing after a gentle mishap (nothing is broken or lost). Groups start at 2.
      id: "build-art-class-block-boxes",
      op: "div",
      kind: "share",
      fits: { groups: [2, 12], size: [1, 20] },
      unit: ["block", "blocks"],
      totalUnit: ["block", "blocks"],
      lines: [
        "The block towers fall all over the floor.",
        "{name} puts {total|block|blocks} back into {groups|box|boxes}.",
        "How many blocks go in each box?"
      ],
      equal: "Each box gets the same number.",
      how: "{total|block|blocks} in all. {groups|box|boxes} get the same number",
      answer: "Each box gets {size|block|blocks}."
    },
    {
      // The class library, groups (the shelves) first. "shelves" is on the word list by itself.
      id: "build-art-class-book-shelves",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 30] },
      unit: ["book", "books"],
      totalUnit: ["book", "books"],
      lines: [
        "The class has {groups|shelf|shelves} for new books.",
        "{name} puts {total|book|books} on the shelves.",
        "How many books go on each shelf?"
      ],
      equal: "Each shelf gets the same number.",
      how: "{total|book|books} in all. {groups|shelf|shelves} get the same number",
      answer: "Each shelf gets {size|book|books}."
    },
    {
      // Grouping where 1 a desk is natural, for the 1s in division. Names the size first; "in all" in division.
      // The dogs are only what the class paints, not {dog} or {friend}. Desks, not tables: in this app "tables"
      // means times tables. The answer names both counts, so it reads right at 1 ("Ava puts 1 paint jar on 1 desk.").
      id: "build-art-class-paint-desks",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["desk", "desks"],
      totalUnit: ["paint jar", "paint jars"],
      lines: [
        "Today the class paints pictures of dogs.",
        "Each desk gets {size|paint jar|paint jars}.",
        "{name} puts out {total|paint jar|paint jars} in all.",
        "How many desks get paint jars?"
      ],
      how: "{total|paint jar|paint jars} in all, {size} on each desk",
      answer: "{name} puts {total|paint jar|paint jars} on {groups|desk|desks}."
    },
    {
      // A wide grouping story for big numbers. Names the size first; "altogether" in a division story. A page that
      // holds 1 sticker reads oddly, so size starts at 2.
      id: "build-art-class-sticker-pages",
      op: "div",
      kind: "group",
      fits: { groups: [1, 50], size: [2, 20] },
      unit: ["page", "pages"],
      totalUnit: ["sticker", "stickers"],
      lines: [
        "Each page of the sticker book holds {size|sticker|stickers}.",
        "{name} has {total|sticker|stickers} altogether.",
        "The book looks very pretty.",
        "How many pages does {name} fill?"
      ],
      how: "{total|sticker|stickers} in all, {size} on each page",
      answer: "{name} fills {groups|page|pages}."
    },

    // Space, the sea, music.
    {
      // The plan's own gentle silliness; the pancakes are a meal, never a reward. "Each plate gets 1 pancake." reads
      // naturally, so size starts at 1 (the 1s need times stories that do). The question asks what the robot makes,
      // so it reads right at 1 plate too.
      id: "space-sea-music-robot-pancakes",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["pancake", "pancakes"],
      groupWord: "plates",
      lines: [
        "{name} has a funny robot at home.",
        "The robot puts pancakes on {groups|plate|plates}.",
        "Each plate gets {size|pancake|pancakes}.",
        "How many pancakes does the robot make in all?"
      ],
      how: "{groups|plate|plates}, {size} on each plate",
      answer: "The robot makes {total|pancake|pancakes}."
    },
    {
      // fish/fish is allowed: fish is on rule 6's same-plural list. A tank with 1 fish reads naturally.
      id: "space-sea-music-fish-tanks",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 10], size: [1, 12] },
      unit: ["fish", "fish"],
      groupWord: "tanks",
      lines: [
        "{name} looks at the fish at school.",
        "The school has {groups|fish tank|fish tanks}.",
        "Each tank has {size|fish|fish}.",
        "How many fish does {name} see in all?"
      ],
      how: "{groups|tank|tanks}, {size} in each tank",
      answer: "{name} sees {total|fish|fish}."
    },
    {
      // Names the size first. The rows are counted on their own ("The picture has 1 row."), and the first line does
      // not say "rows", so it reads right at 1 row. A row has at least 2 stars.
      id: "space-sea-music-star-picture",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 12], size: [2, 12] },
      unit: ["star", "stars"],
      groupWord: "rows",
      lines: [
        "{name} draws stars on a picture of a rocket.",
        "Each row has {size|star|stars}.",
        "The picture has {groups|row|rows}.",
        "How many stars does {name} draw?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} draws {total|star|stars}."
    },
    {
      // {name} watches, so no reader wonders whether {name} is one of the singers counted. Size starts at 2, so the
      // singular "child" never appears here.
      id: "space-sea-music-singers",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 10], size: [2, 12] },
      unit: ["child", "children"],
      groupWord: "rows",
      lines: [
        "{name} watches a show at school.",
        "The children sing in {groups|row|rows}.",
        "Each row has {size|child|children}.",
        "How many children sing in all?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} counts {total|child|children}."
    },
    {
      // Sharing into boats, with the approved "holds" equal line. Names the groups (the boats) first; "in all" in
      // division. At size 1 the answer says "1 child", so "child" is on the story words list.
      id: "space-sea-music-boats",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 10] },
      unit: ["child", "children"],
      totalUnit: ["child", "children"],
      lines: [
        "The school takes {groups|boat|boats} out on the water.",
        "The boats carry {total|child|children} in all.",
        "How many children does each boat hold?"
      ],
      equal: "Each boat holds the same number.",
      how: "{total|child|children} in all. {groups|boat|boats} hold the same number",
      answer: "Each boat holds {size|child|children}."
    },
    {
      // Gentle silliness: a robot with 1 eye or 10 is funny and still makes sense. The eyes go on the robots, so no
      // line could read as the child's own eyes.
      id: "space-sea-music-robot-eyes",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 10] },
      unit: ["eye", "eyes"],
      totalUnit: ["eye", "eyes"],
      lines: [
        "{name} builds {groups|robot|robots} at home.",
        "{name} puts {total|eye|eyes} on the robots.",
        "How many eyes does each robot get?"
      ],
      equal: "Each robot gets the same number.",
      how: "{total|eye|eyes} in all. {groups|robot|robots} get the same number",
      answer: "Each robot gets {size|eye|eyes}."
    },
    {
      // Grouping with the size per group stated. A song with 1 verse reads naturally; the cap of 8 keeps it sensible.
      // The first line says no plural "songs", so it reads right at 1 song.
      id: "space-sea-music-song-verses",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 8] },
      unit: ["song", "songs"],
      totalUnit: ["verse", "verses"],
      lines: [
        "{name} sings to the birds.",
        "Each song has {size|verse|verses}.",
        "{name} sings {total|verse|verses} in all.",
        "How many songs does {name} sing?"
      ],
      how: "{total|verse|verses} in all, {size} in each song",
      answer: "{name} sings {groups|song|songs}."
    },
    {
      // Grouping: the total counts toy bears and the question counts rockets. The draft had toy robots, which made a
      // fourth robot story; bears keep the robots to three. Groups go to 12 so the 11s and 12s of the 1s in division
      // have enough stories.
      id: "space-sea-music-toy-rockets",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["rocket", "rockets"],
      totalUnit: ["toy bear", "toy bears"],
      lines: [
        "{name} plays with toy rockets.",
        "{name} has {total|toy bear|toy bears} for the rockets.",
        "Each rocket holds {size|toy bear|toy bears}.",
        "How many rockets does {name} fill?"
      ],
      how: "{total|toy bear|toy bears} in all, {size} in each rocket",
      answer: "{name} fills {groups|rocket|rockets}."
    },

    // Sports practice and the outdoors.
    {
      // A true number: a wagon has 4 wheels. The cat is the joke and adds no number.
      id: "sports-outdoors-wagon-wheels",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 25], size: [4, 4] },
      unit: ["wheel", "wheels"],
      groupWord: "wagons",
      lines: [
        "{name} sees {groups|wagon|wagons} at the park.",
        "Each wagon has {size|wheel|wheels}.",
        "A cat rides in a wagon and looks around.",
        "How many wheels does {name} see?"
      ],
      how: "{groups|wagon|wagons}, {size} wheels on each wagon",
      answer: "{name} sees {total|wheel|wheels}."
    },
    {
      // Names the size first; "in all" in a times story. A box of 1 jump rope is odd, so size starts at 2.
      id: "sports-outdoors-rope-boxes",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [2, 20] },
      unit: ["jump rope", "jump ropes"],
      groupWord: "boxes",
      lines: [
        "After practice, {name} puts the jump ropes away.",
        "Each box holds {size|jump rope|jump ropes}.",
        "{name} fills {groups|box|boxes}.",
        "How many jump ropes does {name} put away in all?"
      ],
      how: "{groups|box|boxes}, {size} in each box",
      answer: "{name} puts away {total|jump rope|jump ropes}."
    },
    {
      // Names the groups first. "are in" comes before the count, never "are 1", so agreement holds at 1 row.
      // {name} walks, so no reader wonders whether {name}'s own bike is one of the bikes counted, and the story never
      // assumes a child owns a bike. "after practice" keeps "practice" from reading as a verb.
      id: "sports-outdoors-bike-rows",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 10], size: [2, 20] },
      unit: ["bike", "bikes"],
      groupWord: "rows",
      lines: [
        "{name} walks to the park after practice.",
        "At the park, the bikes are in {groups|row|rows}.",
        "Each row has {size|bike|bikes}.",
        "How many bikes does {name} count?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} counts {total|bike|bikes}."
    },
    {
      // Teams in equal groups, with no contest. "Gives", as in sticker-friends.
      id: "sports-outdoors-rope-teams",
      op: "div",
      kind: "share",
      fits: { groups: [2, 10], size: [1, 10] },
      unit: ["jump rope", "jump ropes"],
      totalUnit: ["jump rope", "jump ropes"],
      lines: [
        "{name} helps at jump rope practice.",
        "{name} gives {total|jump rope|jump ropes} to {groups|team|teams}.",
        "How many jump ropes does each team get?"
      ],
      equal: "Each team gets the same number.",
      how: "{total|jump rope|jump ropes} in all. {groups|team|teams} get the same number",
      answer: "Each team gets {size|jump rope|jump ropes}."
    },
    {
      // Days stop at 7, one week. Names the groups (the days) before the total; "in all" in a division story.
      id: "sports-outdoors-park-laps",
      op: "div",
      kind: "share",
      fits: { groups: [2, 7], size: [1, 10] },
      unit: ["lap", "laps"],
      totalUnit: ["lap", "laps"],
      lines: [
        "{name} runs laps around the park on {groups|day|days}.",
        "{name} runs {total|lap|laps} in all.",
        "How many laps does {name} run each day?"
      ],
      equal: "Each day has the same number of laps.",
      how: "{total|lap|laps} in all. {groups|day|days} have the same number",
      answer: "{name} runs {size|lap|laps} each day."
    },
    {
      // A true number: a bike has 2 wheels. "watches for bikes" reads right at 1 bike.
      id: "sports-outdoors-bike-wheels",
      op: "div",
      kind: "group",
      fits: { groups: [1, 40], size: [2, 2] },
      unit: ["bike", "bikes"],
      totalUnit: ["wheel", "wheels"],
      lines: [
        "{name} sits under a tree and watches for bikes.",
        "{name} counts {total|wheel|wheels}.",
        "Each bike has {size|wheel|wheels}.",
        "How many bikes does {name} see?"
      ],
      how: "{total|wheel|wheels} in all, {size} on each bike",
      answer: "{name} sees {groups|bike|bikes}."
    },
    {
      // The dogs are called dogs and only carry. Names the size first. The first line says what the dogs do, so a
      // listener knows the boxes are for the balls. It never says "boxes", which would read wrong at 1 box, and the
      // total stands on its own ("There are" before a count would break agreement at 1). A box of 1 ball is odd, so
      // size starts at 2.
      id: "sports-outdoors-dog-boxes",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [2, 12] },
      unit: ["box", "boxes"],
      totalUnit: ["ball", "balls"],
      lines: [
        "After practice, the dogs {dog} and {friend} put away the balls.",
        "Each box holds {size|ball|balls}.",
        "The dogs have {total|ball|balls} in all.",
        "How many boxes do the dogs fill?"
      ],
      how: "{total|ball|balls} in all, {size} in each box",
      answer: "The dogs fill {groups|box|boxes}."
    },

    // Big numbers: wide stories so every fact Mixed order and 1 to 99 can deal has a story.
    {
      // Every times fact up to 99 groups of 20, size 1 included. {name} picks the apples, so the story makes sense at
      // 1 tree and 1 apple ("Ava picks 1 apple from each tree.") and the farm never owns the count.
      id: "big-numbers-apple-farm",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 99], size: [1, 20] },
      unit: ["apple", "apples"],
      groupWord: "trees",
      lines: [
        "{name} helps pick apples on a farm.",
        "{name} goes to {groups|tree|trees}.",
        "{name} picks {size|apple|apples} from each tree.",
        "How many apples does {name} pick in all?"
      ],
      how: "{groups|tree|trees}, {size} from each tree",
      answer: "{name} picks {total|apple|apples}."
    },
    {
      // Size starts at 10: a book of 2 pages is not a real book. Sizes 1 to 9 are big-numbers-apple-farm's.
      id: "big-numbers-book-pages",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 20], size: [10, 99] },
      unit: ["page", "pages"],
      groupWord: "books",
      lines: [
        "{name} reads {groups|book|books} about dogs.",
        "Each book has {size|page|pages}.",
        "How many pages does {name} read in all?"
      ],
      how: "{groups|book|books}, {size} pages in each book",
      answer: "{name} reads {total|page|pages}."
    },
    {
      // Merged with the art class draft of the same drawing. The total stops at 1980, the largest product the app
      // asks. A tall tower can have many rows of windows, so even 99 rows makes sense in a drawing. The first line
      // does not say "rows", so it reads right at 1 row, and a row of 1 window is a fine drawing.
      id: "big-numbers-tower-windows",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 99], size: [1, 99], total: [1, 1980] },
      unit: ["window", "windows"],
      groupWord: "rows",
      lines: [
        "{name} draws a big tower on paper.",
        "The tower has {groups|row|rows}.",
        "Each row has {size|window|windows}.",
        "How many windows does {name} draw?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} draws {total|window|windows}."
    },
    {
      // Names the size first. A row of 1 shell is not a row, so size starts at 2. Shells, not tiles: the screen's
      // own tray is called Tiles, so a question about tiles could be read as one about the answer tiles.
      id: "big-numbers-shell-picture",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 99], size: [2, 99], total: [2, 1980] },
      unit: ["shell", "shells"],
      groupWord: "rows",
      lines: [
        "{name} makes a picture with shells.",
        "Each row has {size|shell|shells}.",
        "The picture has {groups|row|rows}.",
        "How many shells does {name} use in all?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "{name} uses {total|shell|shells}."
    },
    {
      // Names the groups (the pages) before the total. 1 sticker on a page reads naturally.
      id: "big-numbers-sticker-book",
      op: "div",
      kind: "share",
      fits: { groups: [2, 20], size: [1, 99] },
      unit: ["sticker", "stickers"],
      totalUnit: ["sticker", "stickers"],
      lines: [
        "{name} has a sticker book with {groups|page|pages}.",
        "{name} puts {total|sticker|stickers} in the book.",
        "How many stickers go on each page?"
      ],
      equal: "Each page gets the same number.",
      how: "{total|sticker|stickers} in all. {groups|page|pages} get the same number",
      answer: "Each page gets {size|sticker|stickers}."
    },
    {
      // A huge flock is real and a little funny. 1 bird in each tree reads naturally.
      id: "big-numbers-park-birds",
      op: "div",
      kind: "share",
      fits: { groups: [2, 20], size: [1, 99] },
      unit: ["bird", "birds"],
      totalUnit: ["bird", "birds"],
      lines: [
        "{name} sees {total|bird|birds} in {groups|tree|trees} at the park.",
        "How many birds are in each tree?"
      ],
      equal: "Each tree has the same number.",
      how: "{total|bird|birds} in all. {groups|tree|trees} have the same number",
      answer: "Each tree has {size|bird|birds}."
    },
    {
      // Every grouping fact the app asks (size up to 20, answer up to 99), size 1 included: 1 seed a pot is natural.
      id: "big-numbers-seed-pots",
      op: "div",
      kind: "group",
      fits: { groups: [1, 99], size: [1, 20] },
      unit: ["pot", "pots"],
      totalUnit: ["seed", "seeds"],
      lines: [
        "{name} has {total|seed|seeds} to plant at school.",
        "Each pot gets {size|seed|seeds}.",
        "How many pots does {name} fill?"
      ],
      how: "{total|seed|seeds} in all, {size} in each pot",
      answer: "{name} fills {groups|pot|pots}."
    },
    {
      // Names the size first; natural at 1 picture a letter, for the 1s in division. "writes letters to friends far
      // away" settles which "letter" it is.
      id: "big-numbers-letter-pictures",
      op: "div",
      kind: "group",
      fits: { groups: [1, 30], size: [1, 10] },
      unit: ["letter", "letters"],
      totalUnit: ["picture", "pictures"],
      lines: [
        "{name} writes letters to friends far away.",
        "Each letter gets {size|picture|pictures}.",
        "{name} has {total|picture|pictures} in all.",
        "How many letters does {name} write?"
      ],
      how: "{total|picture|pictures} in all, {size} in each letter",
      answer: "{name} writes {groups|letter|letters}."
    },

    // Written after the drafts, for coverage: the 1s need times stories and grouping stories where 1 in a group is
    // natural (test 5 asks 9 stories a fact), and arrays needed a twelfth.
    {
      // "Each planet has 1 moon." is true of the Earth, so size starts at 1; a planet with 10 moons is real too.
      id: "space-sea-music-planet-moons",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["moon", "moons"],
      groupWord: "planets",
      lines: [
        "{name} draws {groups|planet|planets} in space.",
        "Each planet has {size|moon|moons}.",
        "How many moons does {name} draw?"
      ],
      how: "{groups|planet|planets}, {size} for each planet",
      answer: "{name} draws {total|moon|moons}."
    },
    {
      // The dogs are called dogs and only dig, a dog thing. 1 shell in a hole is natural, so size starts at 1.
      id: "dogs-park-beach-holes",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["shell", "shells"],
      groupWord: "holes",
      lines: [
        "{dog} and {friend} are dogs who dig at the beach.",
        "The dogs dig {groups|hole|holes}.",
        "Each hole has {size|shell|shells}.",
        "How many shells do the dogs find?"
      ],
      how: "{groups|hole|holes}, {size} in each hole",
      answer: "The dogs find {total|shell|shells}."
    },
    {
      // Names the size first. 1 bee on a flower is natural; 6 on one flower is the silly end.
      id: "garden-animals-flower-bees",
      op: "mul",
      kind: "groups",
      fits: { groups: [1, 12], size: [1, 6] },
      unit: ["bee", "bees"],
      groupWord: "flowers",
      lines: [
        "Bees like the flowers in the school garden.",
        "Each flower has {size|bee|bees} on it.",
        "{name} looks at {groups|flower|flowers}.",
        "How many bees does {name} see?"
      ],
      how: "{groups|flower|flowers}, {size} on each flower",
      answer: "{name} sees {total|bee|bees}."
    },
    {
      // The division partner of space-sea-music-planet-moons: grouping, natural at 1 moon a planet and at 1 planet.
      id: "space-sea-music-moon-planets",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 10] },
      unit: ["planet", "planets"],
      totalUnit: ["moon", "moons"],
      lines: [
        "{name} draws {total|moon|moons} in a picture of space.",
        "Each planet has {size|moon|moons}.",
        "How many planets are in the picture?"
      ],
      how: "{total|moon|moons} in all, {size} for each planet",
      answer: "The picture has {groups|planet|planets}."
    },
    {
      // Grouping into people: the size each friend gets is known, the number of friends is not. "Each friend gets 1
      // flower." is natural. {name} "gives away" every flower, so the child keeps none and the number of friends has
      // one answer. The answer names both counts, so it reads right at 1 ("Ava gives 1 flower to 1 friend.").
      id: "garden-animals-flower-friends",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 6] },
      unit: ["friend", "friends"],
      totalUnit: ["flower", "flowers"],
      lines: [
        "{name} gives away {total|flower|flowers} from the garden.",
        "Each friend gets {size|flower|flowers}.",
        "How many friends get flowers?"
      ],
      how: "{total|flower|flowers} in all, {size} for each friend",
      answer: "{name} gives {total|flower|flowers} to {groups|friend|friends}."
    },
    {
      // Grouping at practice, natural at 1 ball a team. Teams in groups, with no contest. The answer names both counts
      // and keeps the first line's verb, so it reads right at 1 ("Ava hands out 1 ball to 1 team.").
      id: "sports-outdoors-team-balls",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 5] },
      unit: ["team", "teams"],
      totalUnit: ["ball", "balls"],
      lines: [
        "{name} hands out {total|ball|balls} at practice.",
        "Each team gets {size|ball|balls}.",
        "How many teams get balls?"
      ],
      how: "{total|ball|balls} in all, {size} for each team",
      answer: "{name} hands out {total|ball|balls} to {groups|team|teams}."
    },
    {
      // Hand bells in music class, natural at 1 bell a child. Size stops at 4: two bells for each hand is the most.
      // The answer names both counts, so it reads right at 1 ("Ava gives 1 bell to 1 child.").
      id: "space-sea-music-class-bells",
      op: "div",
      kind: "group",
      fits: { groups: [1, 12], size: [1, 4] },
      unit: ["child", "children"],
      totalUnit: ["bell", "bells"],
      lines: [
        "The music class plays bells today.",
        "{name} has {total|bell|bells} for the class.",
        "Each child gets {size|bell|bells}.",
        "How many children get bells?"
      ],
      how: "{total|bell|bells} in all, {size} for each child",
      answer: "{name} gives {total|bell|bells} to {groups|child|children}."
    },
    {
      // An array with no {name}. The draft read word for word like show-chairs, so the team puts the cones out here.
      // A row of 1 cone is not a row, so size starts at 2.
      id: "sports-outdoors-cone-rows",
      op: "mul",
      kind: "array",
      fits: { groups: [1, 10], size: [2, 20] },
      unit: ["cone", "cones"],
      groupWord: "rows",
      lines: [
        "A bird watches the team at practice.",
        "The team puts the cones in {groups|row|rows}.",
        "Each row has {size|cone|cones}.",
        "How many cones does the team put out?"
      ],
      how: "{groups|row|rows}, {size} in each row",
      answer: "The team puts out {total|cone|cones}."
    }
  ];

  // The 16 names for {name}: eight girls, then eight boys, from many places. Each is 6 letters or fewer and one or
  // two syllables, spelled the way it sounds, not a common English word or a Dolch word, and shares no name with
  // DOG_NAMES, DOG_FRIENDS, or PARK_REGULARS (all tested in tests/word-problems.test.js).
  const NAMES = [
    "Ava", "Lin", "Priya", "Zara", "Hana", "Rosa", "Ingrid", "Nora",
    "Omar", "Ravi", "Kenji", "Carlos", "Jamal", "Kofi", "Ivan", "Liam"
  ];

  // The screen's fixed lines (language gate rule 14). A {key} is filled in by the screen or by WordProblems.
  // The three places in the sentence are "First number", "Sign", and "Second number" everywhere: never "box" or "slot".
  const LINES = {
    home: {
      title: "Word problems",
      blurb: "Short stories with your tables in them. Build the number sentence, then solve it. No clock."
    },
    instruction: "Tap the tiles to build the number sentence.",
    lead: "Tap two numbers and a sign. Tap one in the sentence to take it back.",
    solve: "Now solve it.",
    // The handover on the status line, before the fact in words: "Yes! 6 bags, 4 in each bag. Now solve it: 6 times 4."
    solveSaid: "Now solve it:",
    tiles: "Tiles",
    check: "Check",
    readIt: "Read it",
    stop: "Stop",
    next: "Next story",
    seeHow: "See how I did",
    // The places' names for readers: "First number, 6", "Sign, empty".
    places: { first: "First number", sign: "Sign", second: "Second number" },
    placeName: "{place}, {value}",
    empty: "empty",
    signs: { mul: "times", div: "divided by" },
    // A used tile's name: "6, used", "times, used".
    used: "{tile}, used",
    // The status line as the sentence changes: "6, first number." "Times, the sign." "First number is empty."
    status: {
      number: "{n}, {place}.",
      sign: "{sign}, the sign.",
      emptied: "{place} is empty.",
      emptyNumber: "{place} is empty. Tap a number tile.",
      emptySign: "Sign is empty. Tap times or divided by."
    },
    // Check pressed early: what is missing, in order. "The sign is empty." "The first number and the sign are empty."
    early: {
      one: "{places} is empty.",
      many: "{places} are empty.",
      and: "and",
      places: { first: "the first number", sign: "the sign", second: "the second number" }
    },
    yes: "Yes!",
    notQuite: "Not quite.",
    // A times sentence built in the other order (decision 2), naming the story's own groups. "The number of" keeps it
    // from reading as if the class writes puddles or trees: "We write the number of bags first: 6 × 4."
    swapped: "That works too. We write the number of {groupWord} first: {sentence}.",
    // A pool left empty once the facts with a 0 are removed. In division the home screen calls the range "Answers from".
    emptyPool: {
      mul: "Word problems need numbers bigger than 0. Pick a Multiply by range that goes past 0.",
      div: "Word problems need answers bigger than 0. Pick an Answers from range that goes past 0."
    },
    // Shown if facts remain but no story in the bank fits any of them (WP.wordsRun's { empty: "nostory" }).
    // The coverage tests keep it from showing today; it is here so the language gate reads it.
    noStory: "We have no word problems for these tables. Pick new tables.",
    results: {
      title: "Word problems done",
      built: "Number sentences right: {built} of {asked}.",
      allBuilt: "All {asked} number sentences right.",
      // The app's own Practice results say "Every one right." too; this round says it only when every answer and
      // every sentence was right (WP.resultLead).
      everyOne: "Every one right.",
      everyAnswer: "Every answer right."
    }
  };

  return deepFreeze({ STORIES, NAMES, LINES });
});
