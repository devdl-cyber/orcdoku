// Orcdoku-generator: maakt van een "recept" (spec) automatisch een uniek oplosbare zaak.
//
// Gebruik:
//   node tools/generate.mjs puzzles/specs/zaak-004.json              (schrijft puzzles/zaak-004.json)
//   node tools/generate.mjs puzzles/specs/zaak-004.json --seed 42    (zelfde seed = zelfde puzzel)
//   node tools/generate.mjs puzzles/specs/zaak-004.json --dry        (alleen tonen, niets wegschrijven)
//   ... --spoil   toont ook de oplossing en de moordenaar
//
// Wat de generator doet:
//   1. plattegrond: uit het recept, of zelf aaneengesloten kamers laten groeien
//   2. oplossing:   willekeurige plaatsing waarbij het slachtoffer met precies 1 verdachte in een kamer is
//   3. voorwerpen:  verspreid, elke soort over meerdere kamers
//   4. aanwijzingen: iedereen begint met 1 vage regel; zolang er meerdere oplossingen zijn, wordt precies
//                   die regel of dat feit toegevoegd dat het alternatief uitsluit (liefst feiten/kruisregels)
//   5. inkorten:    alles wat niet nodig is voor een unieke oplossing wordt geschrapt (= moeilijker)
//   6. controle:    ontwerpregels + moeilijkheid; lukt het niet, dan opnieuw met een andere start
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { solve, makeBoard, findKiller, raceOf, RUGS, unaryOk, ruleOk, factOk, candidateCount, loadTheme, objectsOf, kindsOf } from "../js/solver.js";
import { clueText, factText } from "../js/clues.js";

// ---------- instellingen ----------
const args = process.argv.slice(2);
const specFile = args.find(a => !a.startsWith("--"));
const flag = (name) => args.includes(`--${name}`);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
if (!specFile) {
  console.log("Gebruik: node tools/generate.mjs puzzles/specs/zaak-XXX.json [--seed N] [--dry] [--spoil] [--tries N]");
  process.exit(1);
}
const spec = JSON.parse(readFileSync(specFile, "utf8"));
const startSeed = Number(opt("seed", spec.seed ?? Math.floor(Math.random() * 1e9)));
const TRIES = Number(opt("tries", 300));
// los thema (spec.theme, bv. "school"): eigen voorwerpen, vloeren en groepen (man/vrouw i.p.v. orc/human)
const THEME = spec.theme ?? null;
await loadTheme(spec);
const OBJECTS = objectsOf(spec);
// spec.kindClues = false: geen aanwijzingen over soorten (bv. alleen "leerling": geen man/vrouw-hints)
const KINDS = spec.kindClues === false ? [] : kindsOf(spec);
// dief-variant (spec.thief = { room }): geen slachtoffer, de dief is de enige in die kamer
const THIEF = spec.thief?.room ?? null;
const ASSETS = THEME ? `assets/${THEME}` : "assets";
const OUTDIR = THEME ? `puzzles/${THEME}` : "puzzles";

// moeilijkheid -> toegelaten aantal "startpunten" (personen met maar 1 mogelijke plek uit eigen aanwijzing)
// maxCross = hoeveel "ergens hoger/lager/links/rechts/zelfde kamer"-regels er in totaal mogen zijn
// maxNeg = hoeveel "niet ..."-regels er in totaal mogen zijn (positieve aanwijzingen puzzelen prettiger)
// unsolved = hoeveel personen de spelersimulatie hoogstens NIET met gewone redeneringen mag vinden
// (de rest moet logisch te plaatsen zijn; anders wordt het gokken, en dat is niet leuk)
const LEVELS = {
  // voor jonge kinderen (schoolpromo): veel startpunten, alleen positieve aanwijzingen, niets vergelijkends
  kinderen:  { minStarts: 3, maxStarts: 4, factBias: 0, crossBias: 0, maxCross: 0, maxNeg: 0, unsolved: 0 },
  makkelijk: { minStarts: 2, maxStarts: 4, factBias: 0.2, crossBias: 0.1, maxCross: 1, maxNeg: 1, unsolved: 1 },
  gemiddeld: { minStarts: 1, maxStarts: 2, factBias: 0.35, crossBias: 0.3, maxCross: 3, maxNeg: 2, unsolved: 2 },
  moeilijk:  { minStarts: 0, maxStarts: 1, factBias: 0.45, crossBias: 0.45, maxCross: 5, maxNeg: 3, unsolved: 3 },
};
const level = LEVELS[spec.difficulty ?? "gemiddeld"];
if (!level) fail(`onbekende moeilijkheid "${spec.difficulty}" (kinderen, makkelijk, gemiddeld, moeilijk)`);
const MAX_RULES = spec.maxRulesPerPerson ?? 3;
// Lange aanwijzingen zijn vermoeiend ("naast A of B, ergens hoger dan X en in de 6e of onderste rij" = 5 delen).
// Elke regel telt 1 deel, een "of"-regel (rowIn, colIn, nextToAny) 2. Per persoon hooguit MAX_PARTS delen.
const MAX_PARTS = spec.maxPartsPerPerson ?? 3;
const OR_RULES = new Set(["rowIn", "colIn", "nextToAny"]);
const partsOf = (rules) => rules.reduce((s, r) => s + (OR_RULES.has(r.type) ? 2 : 1), 0);
const fits = (p, r) => p.rules.length < MAX_RULES && partsOf(p.rules) + partsOf([r]) <= MAX_PARTS;

function fail(msg) { console.error(`FOUT: ${msg}`); process.exit(1); }

// ---------- recept controleren ----------
(function validate() {
  const n = spec.size;
  if (spec.cols !== undefined && (spec.cols < n || spec.cols > 30)) fail(`cols (${spec.cols}) moet tussen size (${n}) en 30 liggen`);
  if (spec.people?.length !== n) fail(`aantal personen (${spec.people?.length}) moet gelijk zijn aan size (${n})`);
  if (THIEF) { if (!spec.rooms[THIEF]) fail(`thief.room "${THIEF}" staat niet in rooms`);
    if (spec.people.some(p => p.kind === "victim")) fail("dief-variant: geen slachtoffer (kind \"victim\")"); }
  else if (spec.people.filter(p => p.kind === "victim").length !== 1) fail("precies één persoon met kind \"victim\"");
  const letters = spec.people.map(p => p.name[0].toUpperCase());
  const dubbel = letters.filter((l, i) => letters.indexOf(l) !== i);
  if (dubbel.length) fail(`zelfde beginletter: ${[...new Set(dubbel)].join(", ")}`);
  const types = Object.keys(spec.objects ?? {});
  if (types.length > 8) fail(`${types.length} soorten voorwerpen (max 8)`);
  for (const t of types) if (!OBJECTS[t]) fail(`onbekend voorwerp "${t}"`);
  for (const t of types) if (!existsSync(`${ASSETS}/objects/${t}.png`)) fail(`geen afbeelding voor "${t}"`);
  for (const [id, room] of Object.entries(spec.rooms)) {
    if (room.floor && !existsSync(`${ASSETS}/floors/${room.floor}.png`) && !existsSync(`assets/floors/${room.floor}.png`)
      && !(room.floor.startsWith("zacht/") && existsSync(`assets/floors-zacht/${room.floor.slice(6)}.png`))) fail(`kamer ${id}: vloer "${room.floor}" bestaat niet`);
  }
  for (const g of spec.rugs ?? []) if (!RUGS[g.type]) fail(`onbekend tapijt "${g.type}"`);
  if (spec.layout) {
    const nc = spec.cols ?? n;
    if (spec.layout.length !== n || spec.layout.some(row => row.length !== nc)) fail(`layout moet ${n} rijen x ${nc} kolommen zijn`);
    for (const row of spec.layout) for (const ch of row) if (!spec.rooms[ch]) fail(`layout gebruikt kamer "${ch}" die niet in rooms staat`);
  }
})();

// ---------- toeval met seed (zelfde seed = zelfde resultaat) ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
let rand = rng(startSeed);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const key = (r, c) => `${r},${c}`;

// ---------- 1. plattegrond ----------
function makeLayout(n, nc, roomIds) {
  // kamers laten groeien vanuit willekeurige zaadjes; steeds de kleinste kamer groeit -> evenwichtig
  // (n rijen x nc kolommen; breed bord: nc > n)
  const grid = Array.from({ length: n }, () => Array(nc).fill(null));
  const cells = shuffle([...Array(n * nc).keys()]).map(i => [Math.floor(i / nc), i % nc]);
  const size = {};
  roomIds.forEach((id, i) => { const [r, c] = cells[i]; grid[r][c] = id; size[id] = 1; });
  const nb = (r, c) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < nc);
  let left = n * nc - roomIds.length;
  while (left > 0) {
    const order = shuffle(roomIds).sort((a, b) => size[a] - size[b]);
    for (const id of order) {
      const options = [];
      for (let r = 0; r < n; r++) for (let c = 0; c < nc; c++)
        if (grid[r][c] === id) for (const [a, b] of nb(r, c)) if (!grid[a][b]) options.push([a, b]);
      if (!options.length) continue;
      // compact groeien: liefst een vakje dat al veel buren van deze kamer heeft (geen slangvormen)
      const score = ([a, b]) => nb(a, b).filter(([x, y]) => grid[x][y] === id).length + rand() * 0.9;
      const [a, b] = options.reduce((best, o) => score(o) > score(best) ? o : best);
      grid[a][b] = id; size[id]++; left--;
      break;
    }
  }
  return grid.map(row => row.join(""));
}

// ---------- 2. oplossing ----------
function makeSolution(puzzle, B) {
  const n = puzzle.size;
  for (let t = 0; t < 500; t++) {
    const cols = shuffle([...Array(puzzle.cols ?? n).keys()]).slice(0, n);   // breed bord: niet elke kolom gebruikt
    const people = shuffle(puzzle.people);
    const pos = {};
    people.forEach((p, r) => { pos[p.id] = [r, cols[r]]; });
    if (findKiller(puzzle, pos, B)) return pos;
  }
  return null;
}

// ---------- 3. voorwerpen ----------
function placeObjects(puzzle, pos) {
  const n = puzzle.size;
  const solCells = new Set(Object.values(pos).map(([r, c]) => key(r, c)));
  const roomCells = {};
  for (let r = 0; r < n; r++) for (let c = 0; c < (puzzle.cols ?? n); c++) (roomCells[puzzle.layout[r][c]] ??= []).push([r, c]);
  const used = new Set();
  // tapijt-/padvakjes: geen blokkerende voorwerpen erop (betreedbare zoals een troon mogen wel)
  const rugCells = new Set();
  for (const g of puzzle.rugs ?? []) for (let r = g.r; r < g.r + g.h; r++) for (let c = g.c; c < g.c + g.w; c++) rugCells.add(key(r, c));
  const objects = [];
  // "roeiboot": 2  of  "roeiboot": { "count": 2, "rooms": ["M", "O"] }  (alleen in die kamers - liefst 2+)
  for (const [type, v] of Object.entries(spec.objects)) {
    const count = typeof v === "number" ? v : v.count;
    const walk = OBJECTS[type].walkable;
    // rondgang langs de kamers = verspreiden; een kamer die vaker in "rooms" staat krijgt er meer ("O","O","O","K" = 3 op 4)
    const rooms = typeof v === "number" || !v.rooms ? shuffle(Object.keys(roomCells)) : shuffle(v.rooms.filter(k => roomCells[k]));
    for (let i = 0; i < count; i++) {
      let placed = false;
      for (let k = 0; k < rooms.length && !placed; k++) {
        const room = rooms[(i + k) % rooms.length];
        // niet-betreedbaar nooit op een oplossingsvakje; betreedbaar mag (geeft "stond op een ..."-regels)
        const free = roomCells[room].filter(([r, c]) => !used.has(key(r, c)) && (walk || (!solCells.has(key(r, c)) && !rugCells.has(key(r, c)))));
        if (!free.length) continue;
        // betreedbare voorwerpen liefst op een oplossingsvakje (anders zijn ze alleen decor)
        const pref = walk ? free.filter(([r, c]) => solCells.has(key(r, c))) : [];
        const [r, c] = pref.length && rand() < 0.5 ? pick(pref) : pick(free);
        used.add(key(r, c)); objects.push({ type, r, c }); placed = true;
      }
    }
  }
  return objects;
}

function placeRugs(puzzle) {
  const out = [];
  for (const g of spec.rugs ?? []) {
    if (g.r !== undefined) { out.push({ type: g.type, r: g.r, c: g.c, w: g.w, h: g.h }); continue; }
    // {type, room, w, h}: zoek een plek volledig binnen die kamer
    const spots = [];
    for (let r = 0; r + g.h <= puzzle.size; r++) for (let c = 0; c + g.w <= (puzzle.cols ?? puzzle.size); c++) {
      let ok = true;
      for (let a = r; a < r + g.h && ok; a++) for (let b = c; b < c + g.w && ok; b++) {
        if (puzzle.layout[a][b] !== g.room) ok = false;
        if (out.some(o => a >= o.r && a < o.r + o.h && b >= o.c && b < o.c + o.w)) ok = false;
      }
      if (ok) spots.push([r, c]);
    }
    if (spots.length) { const [r, c] = pick(spots); out.push({ type: g.type, r, c, w: g.w, h: g.h }); }
  }
  return out;
}

// ---------- 4. aanwijzingen ----------
// Alle regels die waar zijn voor persoon p in de oplossing.
function rulePool(puzzle, B, pos, p) {
  const [r, c] = pos[p.id];
  const types = [...new Set(puzzle.objects.map(o => o.type))];
  const near = new Set(B.neighbours(r, c).map(([a, b]) => B.obj(a, b)).filter(Boolean));
  const room = B.room(r, c);
  const pool = [{ type: "inRoom", room }];
  for (const other of Object.keys(puzzle.rooms)) if (other !== room) pool.push({ type: "notInRoom", room: other });
  for (const t of types) pool.push(near.has(t) ? { type: "nextTo", object: t } : { type: "notNextTo", object: t });
  if (B.obj(r, c)) pool.push({ type: "on", object: B.obj(r, c) });
  if (B.rug(r, c)) pool.push({ type: "onRug", rug: B.rug(r, c) });
  if (spec.allowRowCol !== false) {
    pool.push({ type: "row", row: r }, { type: "col", col: c });
    // of/of: eigen rij/kolom samen met een willekeurige andere (vaak: eerste of laatste)
    // (beide randen als partner: zo is er meer kans op een "of" waarvan beide takken kunnen - zie deadOr)
    const edges = (k, n) => [0, n - 1].filter(e => e !== k);
    for (const e of edges(c, B.cols)) pool.push({ type: "colIn", cols: [c, e].sort((a, b) => a - b) });
    for (const e of edges(r, B.rows)) pool.push({ type: "rowIn", rows: [r, e].sort((a, b) => a - b) });
  }
  // naast A of B: een voorwerp waar hij naast staat + een ander soort
  const types2 = shuffle(types);
  for (const t of near) { const other = types2.find(u => u !== t); if (other) pool.push({ type: "nextToAny", objects: [t, other].sort() }); }
  if (unaryOk({ type: "corner" }, r, c, B)) pool.push({ type: "corner" });
  for (const kind of KINDS) {
    const has = puzzle.people.some(q => q.id !== p.id && q.race === kind && B.room(...pos[q.id]) === room);
    if (kind === p.race && !has) pool.push({ type: "onlyKind" });         // "de enige orc in de kamer"
    else pool.push({ type: has ? "withKind" : "notWithKind", kind });
  }
  // "de enige orc op een stoel" / "de enige op een plas" (op het hele bord)
  const op = B.obj(r, c);
  if (op && p.kind !== "victim") {
    const others = puzzle.people.filter(q => q.id !== p.id && B.obj(...pos[q.id]) === op);
    if (!others.length) pool.push({ type: "onlyOn", object: op });
    else if (KINDS.includes(p.race) && !others.some(q => q.race === p.race)) pool.push({ type: "onlyOn", object: op, kind: p.race });
  }
  for (const q of puzzle.people) {
    if (q.id === p.id) continue;
    const [qr, qc] = pos[q.id];
    pool.push({ type: r < qr ? "above" : "below", other: q.id });
    pool.push({ type: c < qc ? "leftOf" : "rightOf", other: q.id });
    pool.push({ type: B.room(qr, qc) === room ? "sameRoom" : "notSameRoom", other: q.id });
    // precieze afstand, alleen als die klein is (1-2): anders is het rekenwerk i.p.v. puzzelen
    if (Math.abs(c - qc) <= 2) pool.push({ type: "colOffset", other: q.id, d: c - qc });
    if (Math.abs(r - qr) <= 2) pool.push({ type: "rowOffset", other: q.id, d: r - qr });
  }
  // dief-variant: "X was in het Archief" verraadt meteen de dief - nooit als aanwijzing
  // ...en ook niet "naast/op X" als X enkel in die kamer staat (bv. "naast Pablo" = in het Archief)
  if (!THIEF) return pool;
  const only = new Set(puzzle.objects.map(o => o.type).filter(t =>
    puzzle.objects.every(o => o.type !== t || B.room(o.r, o.c) === THIEF)));
  const tells = (r) => (r.type === "inRoom" && r.room === THIEF) || only.has(r.object) || (r.objects ?? []).some(t => only.has(t));
  return pool.filter(r => !tells(r));
}

function factPool(puzzle, B, pos) {
  const pool = [];
  for (const room of Object.keys(puzzle.rooms)) {
    if (room === THIEF) continue;   // over de dief-kamer is al alles gezegd: daar was precies 1 persoon
    const inside = puzzle.people.filter(p => B.room(...pos[p.id]) === room);
    if (inside.length === 0) pool.push({ type: "roomEmpty", room });
    else pool.push({ type: "roomCount", room, count: inside.length });
    for (const kind of KINDS) if (inside.length && !inside.some(p => p.race === kind)) pool.push({ type: "noKindInRoom", room, kind });
  }
  const empty = Object.keys(puzzle.rooms).filter(room => !puzzle.people.some(p => B.room(...pos[p.id]) === room)).length;
  pool.push({ type: "emptyRooms", count: empty });
  // breed bord: "in de 3e kolom stond niemand"
  for (let c = 0; c < B.cols && B.cols > B.rows; c++)
    if (!puzzle.people.some(p => pos[p.id][1] === c)) pool.push({ type: "colEmpty", col: c });
  // orcs en humans op zitplaatsen/plassen: "precies 1 orc stond op een plas", "geen enkele human ..."
  const walk = [...new Set(puzzle.objects.map(o => o.type))].filter(t => OBJECTS[t].walkable);
  for (const t of walk) for (const kind of KINDS) {
    const count = puzzle.people.filter(p => p.race === kind && B.obj(...pos[p.id]) === t).length;
    pool.push({ type: "kindOn", kind, object: t, count });
  }
  const mixed = Object.keys(puzzle.rooms).some(room => {
    const ks = puzzle.people.filter(p => B.room(...pos[p.id]) === room).map(p => p.race);
    return new Set(ks).size > 1;
  });
  if (!mixed && KINDS.length >= 2) pool.push({ type: "kindsApart" });
  return pool;
}

// "kruisregel" = hangt af van andere personen (geen concrete plek-aanwijzing)
const CROSS_TYPES = new Set(["withKind", "notWithKind", "onlyKind"]);
const isCross = (rule) => "other" in rule || CROSS_TYPES.has(rule.type);
const isNeg = (rule) => rule.type.startsWith("not");
const POSITIVE = new Set(["inRoom", "nextTo", "on", "onRug", "nextToAny", "corner", "onlyOn"]);
// Orc/human-aanwijzingen ("de enige orc op een stoel", "geen orc bij een human") passen bij het thema:
// die krijgen voorrang. Ze tellen niet mee voor de limiet op kruisregels. spec.themeBias (standaard 3) = gewicht.
const THEMED = new Set(["onlyOn", "onlyKind", "withKind", "notWithKind", "kindOn", "kindsApart"]);
const THEME_BIAS = spec.themeBias ?? 3;
// slachtoffer zonder eigen aanwijzing (enkel "alleen met de moordenaar") - zoals in de beste voorbeelden
const VICTIM_NO_CLUE = spec.victimNoClue ?? true;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// slachtoffer liefst als laatste (of bijna laatste) te plaatsen: dat zijn de leukste puzzels
const VICTIM_LATE = spec.victimLate ?? true;

// Simuleert een speler: in welke volgorde kan je personen vastleggen met "gewone" redeneringen?
//  - iemand met nog maar 1 mogelijke plek -> plaatsen; zijn rij en kolom vallen weg voor de anderen
//  - een rij/kolom waar nog maar 1 persoon kan staan -> die persoon moet daar staan
//  - iemand die enkel nog in 1 rij/kolom kan -> die rij/kolom valt weg voor de anderen
//  - feiten (kamer leeg / zoveel personen / geen orc...) en kruisregels (hoger, lager, zelfde kamer...)
// De regel "slachtoffer + precies 1 verdachte" gebruikt de simulatie NIET: wie pas daarmee te vinden is,
// komt achteraan (of niet) in de volgorde - precies wat we voor het slachtoffer willen.
function deductionOrder(puzzle, B) {
  const people = puzzle.people;
  const emptyCol = new Set((puzzle.facts ?? []).filter(f => f.type === "colEmpty").map(f => f.col));
  const cands = {};
  for (const p of people) {
    cands[p.id] = [];
    for (let r = 0; r < B.rows; r++) for (let c = 0; c < B.cols; c++)
      if (B.walkable(r, c) && !emptyCol.has(c) && (p.rules ?? []).every(rule => unaryOk(rule, r, c, B) !== false)) cands[p.id].push([r, c]);
  }
  const placed = {}, order = [];
  const free = () => people.filter(p => !placed[p.id]);
  const size = () => free().reduce((s, p) => s + cands[p.id].length, 0);
  for (let guard = 0; guard < 200; guard++) {
    const before = size() + order.length * 1000;
    for (const p of free()) if (cands[p.id].length === 1) { placed[p.id] = cands[p.id][0]; order.push(p.id); }
    const usedR = new Set(Object.values(placed).map(x => x[0])), usedC = new Set(Object.values(placed).map(x => x[1]));
    for (const p of free()) cands[p.id] = cands[p.id].filter(([r, c]) => !usedR.has(r) && !usedC.has(c));
    // feiten (dief-variant: "precies 1 persoon in de dief-kamer" mag de speler ook gebruiken)
    for (const f of [...(puzzle.facts ?? []), ...(THIEF ? [{ type: "roomCount", room: THIEF, count: 1 }] : [])]) {
      const inRoom = (id) => cands[id].filter(([r, c]) => B.room(r, c) === f.room);
      const placedIn = people.filter(p => placed[p.id] && B.room(...placed[p.id]) === f.room).length;
      for (const p of free()) {
        const drop = f.type === "roomEmpty" || (f.type === "noKindInRoom" && p.race === f.kind)
          || (f.type === "roomCount" && placedIn >= f.count);
        if (drop) cands[p.id] = cands[p.id].filter(([r, c]) => B.room(r, c) !== f.room);
      }
      if (f.type === "roomCount") {
        const could = free().filter(p => inRoom(p.id).length);
        if (could.length && could.length === f.count - placedIn) for (const p of could) cands[p.id] = inRoom(p.id);
      }
    }
    // kruisregels
    for (const p of free()) for (const rule of p.rules ?? []) {
      if (!("other" in rule)) continue;
      const q = rule.other;
      const qCells = placed[q] ? [placed[q]] : cands[q];
      if (!qCells.length) continue;
      const qr = qCells.map(x => x[0]), qc = qCells.map(x => x[1]), qRooms = new Set(qCells.map(([r, c]) => B.room(r, c)));
      cands[p.id] = cands[p.id].filter(([r, c]) => {
        switch (rule.type) {
          case "above": return r < Math.max(...qr);
          case "below": return r > Math.min(...qr);
          case "leftOf": return c < Math.max(...qc);
          case "rightOf": return c > Math.min(...qc);
          case "sameRoom": return qRooms.has(B.room(r, c));
          case "notSameRoom": return !(placed[q] && B.room(...placed[q]) === B.room(r, c));
          case "colOffset": return qc.includes(c - rule.d);
          case "rowOffset": return qr.includes(r - rule.d);
          default: return true;
        }
      });
    }
    // orc/human-regels: wie al staat, sluit plekken uit voor de anderen
    const placedP = people.filter(p => placed[p.id]);
    const roomOfP = (p) => B.room(...placed[p.id]);
    for (const p of free()) cands[p.id] = cands[p.id].filter(([r, c]) => {
      const room = B.room(r, c), obj = B.obj(r, c);
      for (const q of placedP) {
        const same = roomOfP(q) === room;
        if (same && (puzzle.facts ?? []).some(f => f.type === "kindsApart") &&
            p.race !== q.race) return false;
        for (const rule of q.rules ?? []) {
          if (same && rule.type === "onlyKind" && p.race === q.race) return false;
          if (same && rule.type === "notWithKind" && p.race === rule.kind) return false;
          if (rule.type === "onlyOn" && obj === rule.object && (!rule.kind || rule.kind === p.race)) return false;
        }
        for (const rule of p.rules ?? []) {
          if (same && rule.type === "onlyKind" && p.race === q.race) return false;
          if (same && rule.type === "notWithKind" && q.race === rule.kind) return false;
        }
      }
      for (const f of puzzle.facts ?? []) if (f.type === "kindOn" && f.kind === p.race && f.object === obj &&
          placedP.filter(q => q.race === f.kind && B.obj(...placed[q.id]) === obj).length >= f.count) return false;
      return true;
    });
    // verborgen enkelingen en "alles in één rij/kolom"
    for (const axis of [0, 1]) {
      const used = axis === 0 ? usedR : usedC;
      const lineCount = axis === 0 ? B.rows : B.cols;
      // verborgen enkeling: alleen als die lijn zeker iemand krijgt (rijen altijd; kolommen niet op een breed bord)
      for (let k = 0; k < lineCount && (axis === 0 || B.cols === B.rows); k++) {
        if (used.has(k)) continue;
        const who = free().filter(p => cands[p.id].some(x => x[axis] === k));
        if (who.length === 1) cands[who[0].id] = cands[who[0].id].filter(x => x[axis] === k);
      }
      for (const p of free()) {
        const lines = new Set(cands[p.id].map(x => x[axis]));
        if (lines.size === 1) {
          const k = [...lines][0];
          for (const o of free()) if (o !== p) cands[o.id] = cands[o.id].filter(x => x[axis] !== k);
        }
      }
    }
    if (size() + order.length * 1000 === before) break;
  }
  return order;
}

// Oplosser met stappenlimiet: duurt één controle te lang (grote borden, vage aanwijzingen),
// dan wordt de hele poging overgeslagen in plaats van minutenlang vast te hangen.
// --steps N past de limiet aan (standaard 100000, ongeveer 1 seconde).
const STEP_LIMIT = Number(opt("steps", 100000));
class TeTraag extends Error {}
function solveLimited(puzzle, max) {
  const sols = solve(puzzle, max, { maxSteps: STEP_LIMIT });
  if (sols.aborted) throw new TeTraag();
  return sols;
}

const WHY = {};
function why(k) { WHY[k] = (WHY[k] ?? 0) + 1; return null; }
function attempt(seed) {
  rand = rng(seed);
  const n = spec.size;
  const puzzle = {
    id: spec.id, ...(THEME ? { theme: THEME } : {}), ...(THIEF ? { thief: spec.thief } : {}), ...(spec.avatarSheet ? { avatarSheet: spec.avatarSheet } : {}), title: spec.title, difficulty: spec.difficulty ?? "gemiddeld", story: spec.story, size: n,
    ...(spec.cols && spec.cols !== n ? { cols: spec.cols } : {}),
    rooms: spec.rooms,
    layout: spec.layout ?? makeLayout(n, spec.cols ?? n, Object.keys(spec.rooms)),
    objects: [], rugs: [],
    people: spec.people.map(p => ({ id: p.id, name: p.name, kind: p.kind, race: raceOf(p), avatar: p.avatar, rules: [] })),
    facts: [],
  };
  puzzle.rugs = placeRugs(puzzle);
  let B = makeBoard(puzzle);
  const pos = makeSolution(puzzle, B);
  if (!pos) return why("r1");
  puzzle.objects = placeObjects(puzzle, pos);
  B = makeBoard(puzzle);
  const killer = findKiller(puzzle, pos, B);

  const pools = Object.fromEntries(puzzle.people.map(p => [p.id, rulePool(puzzle, B, pos, p)]));
  const facts = factPool(puzzle, B, pos);
  const cand = (p) => candidateCount(p, puzzle, B);
  // "of"-aanwijzing met een dode tak? ("op een bank in de bovenste rij of de 3e rij", maar in de 3e rij staat
  // geen bank) -> dan wijst ze gewoon de juiste plek aan. Elke tak moet samen met de rest van de aanwijzing kunnen.
  const deadOr = (p) => p.rules.some(r => {
    const alts = r.type === "rowIn" ? r.rows.map(row => ({ type: "row", row }))
      : r.type === "colIn" ? r.cols.map(col => ({ type: "col", col }))
      : r.type === "nextToAny" ? r.objects.map(object => ({ type: "nextTo", object })) : null;
    if (!alts) return false;
    const rest = p.rules.filter(x => x !== r);
    return alts.some(a => candidateCount({ rules: [...rest, a] }, puzzle, B) === 0);
  });

  // startregel: positief en vaag (meer dan 1 mogelijke plek); de moordenaar krijgt een extra vage regel
  for (const p of puzzle.people) {
    if (VICTIM_NO_CLUE && p.kind === "victim") { p.rules = []; continue; }
    const weak = pools[p.id].filter(r => !isCross(r) && !["row", "col", "rowIn", "colIn"].includes(r.type))
      .filter(r => { p.rules = [r]; return cand(p) >= (p === killer ? 6 : 2); });
    const positive = weak.filter(r => POSITIVE.has(r.type));
    if (VICTIM_LATE && p.kind === "victim" && positive.length) {
      // slachtoffer: de vaagste positieve aanwijzing (meeste mogelijke plekken)
      const scored = positive.map(r => { p.rules = [r]; return { r, n: cand(p) }; }).sort((a, b) => b.n - a.n);
      p.rules = [pick(scored.slice(0, 2)).r];
      continue;
    }
    const choice = p === killer
      ? pick(weak.filter(isNeg).length && rand() < 0.6 ? weak.filter(isNeg) : (positive.length ? positive : weak))
      : pick(positive.some(r => THEMED.has(r.type)) && rand() < 0.5 ? positive.filter(r => THEMED.has(r.type))
          : positive.length ? positive : pools[p.id].filter(r => r.type === "inRoom"));
    p.rules = choice ? [choice] : [];
  }

  // bijsturen tot uniek
  for (let step = 0; step < 80; step++) {
    const sols = solveLimited(puzzle, 2);
    if (sols.length === 0) return why("r2");                       // mag niet gebeuren: alles is waar in pos
    if (sols.length === 1) break;
    // per persoon vergelijken (de volgorde van de sleutels verschilt tussen oplossingen)
    const samePos = (s) => puzzle.people.every(p => s[p.id][0] === pos[p.id][0] && s[p.id][1] === pos[p.id][1]);
    const alt = sols.find(s => !samePos(s));
    if (!alt) return why("r0");
    // kandidaten die waar zijn in de oplossing en onwaar in het alternatief
    const options = [];
    for (const f of facts) if (!puzzle.facts.some(x => same(x, f)) && !factOk(f, alt, puzzle, B))
      options.push({ kind: "fact", item: f, w: (1 + 6 * level.factBias) * (THEMED.has(f.type) ? THEME_BIAS : 1) });
    for (const p of puzzle.people) {
      if (p.rules.length >= MAX_RULES) continue;
      if (VICTIM_NO_CLUE && p.kind === "victim") continue;
      for (const r of pools[p.id]) {
        if (!fits(p, r) || p.rules.some(x => same(x, r)) || ruleOk(r, p.id, alt, puzzle, B)) continue;
        if ((r.type === "row" || r.type === "col") && rand() < 0.7) continue;   // rij/kolom liever zelden
        if ((r.type === "colOffset" || r.type === "rowOffset") && rand() < 0.5) continue;   // precieze afstand: af en toe
        p.rules.push(r); const after = cand(p); const dead = deadOr(p); p.rules.pop();
        if (dead) continue;                                                    // "of" met een onmogelijke tak
        if (after === 1 && level.maxStarts < 3 && rand() < 0.85) continue;      // niet vastpinnen
        let w = isCross(r) ? 1 + 6 * level.crossBias : 1 + Math.min(after, 8) / 4;
        if (r.type === "notInRoom") w *= 0.5;
        else if (r.type.startsWith("not")) w *= 0.6;      // positieve aanwijzingen puzzelen prettiger
        if (THEMED.has(r.type)) w *= THEME_BIAS;           // orc/human-aanwijzingen: voorrang
        if (VICTIM_LATE && p.kind === "victim") w *= 0.1; // slachtoffer liefst geen extra aanwijzingen
        options.push({ kind: "rule", person: p, item: r, w });
      }
    }
    // te veel kruisregels of "niet ..."-regels? dan die opties weglaten
    // Regels die naar het slachtoffer verwijzen tellen niet mee voor de limiet als het slachtoffer zelf
    // geen aanwijzing heeft: alleen zo kan het slachtoffer vastgelegd worden ("ergens lager dan Theodric").
    const victimId = puzzle.people.find(p => p.kind === "victim")?.id;
    const capped = (r) => isCross(r) && !THEMED.has(r.type) && !(VICTIM_NO_CLUE && r.other === victimId);
    const crossNow = puzzle.people.reduce((s, p) => s + p.rules.filter(capped).length, 0);
    const negNow = puzzle.people.reduce((s, p) => s + p.rules.filter(isNeg).length, 0);
    for (let i = options.length - 1; i >= 0; i--) {
      const o = options[i];
      if (o.kind !== "rule") continue;
      if ((crossNow >= level.maxCross && capped(o.item)) || (negNow >= level.maxNeg && isNeg(o.item))) options.splice(i, 1);
      else if (VICTIM_NO_CLUE && o.item.other === victimId) o.w *= 2;   // die zijn juist nuttig
    }
    if (!options.length) { const diff = puzzle.people.filter(p => !same(pos[p.id], alt[p.id])).map(p => p.kind === "victim" ? "V" : p === killer ? "K" : (p.rules.length >= MAX_RULES ? "x" : "o")).sort().join(""); return why("r3:" + diff); }
    // gewogen loting
    let x = rand() * options.reduce((s, o) => s + o.w, 0);
    const chosen = options.find(o => (x -= o.w) <= 0) ?? options[options.length - 1];
    if (chosen.kind === "fact") puzzle.facts.push(chosen.item); else chosen.person.rules.push(chosen.item);
  }
  if (solveLimited(puzzle, 2).length !== 1) return why("r4");

  // 4b. te weinig startpunten (personen met maar 1 mogelijke plek)? dan iemand een extra positieve regel
  //     geven die hem vastpint - zo heeft de speler een begin.
  const startsNow = () => puzzle.people.filter(p => cand(p) === 1).length;
  for (let k = 0; k < 4 && startsNow() < level.minStarts; k++) {
    const pinOpts = [];
    for (const p of shuffle(puzzle.people)) {
      if (p.kind === "victim" || p === killer || cand(p) === 1) continue;
      for (const r of pools[p.id]) {
        if (!fits(p, r) || isCross(r) || isNeg(r) || p.rules.some(x => same(x, r))) continue;
        p.rules.push(r); const after = cand(p); const dead = deadOr(p); p.rules.pop();
        if (after === 1 && !dead) pinOpts.push({ p, r, w: POSITIVE.has(r.type) ? 3 : 1 });
      }
    }
    if (!pinOpts.length) break;
    let x = rand() * pinOpts.reduce((s, o) => s + o.w, 0);
    const chosen = pinOpts.find(o => (x -= o.w) <= 0) ?? pinOpts[pinOpts.length - 1];
    chosen.p.rules.push(chosen.r);
  }

  // 5. inkorten: schrappen wat niet nodig is
  //    (iedereen houdt minstens 1 concrete regel: kamer, voorwerp, tapijt, rij/kolom - geen kale kruisregel)
  const starts = () => puzzle.people.filter(p => cand(p) === 1).length;
  // "niet ..."-regels eerst proberen te schrappen, dan feiten/kruisregels, positieve regels als laatste
  //    orc/human-aanwijzingen (THEMED) als allerlaatste: die willen we juist houden
  const order = (it) => THEMED.has(it.item.type) ? 3
    : it.kind === "rule" && isNeg(it.item) ? 0 : it.kind === "fact" || isCross(it.item) ? 1 : 2;
  const items = shuffle([
    ...puzzle.facts.map(f => ({ kind: "fact", item: f })),
    ...puzzle.people.flatMap(p => p.rules.map(r => ({ kind: "rule", person: p, item: r }))),
  ]).sort((a, b) => order(a) - order(b));
  // Hoeveel verdachten kan de simulatie (gewone redeneringen) NIET plaatsen? Schrappen mag dat niet boven de
  // grens van de moeilijkheid duwen (of, als het al te hoog was, niet erger maken) - anders gooide r8 achteraf
  // bijna alle grote borden weg: de oplosser vond het uniek, maar een speler moest gokken.
  const victimP = puzzle.people.find(p => p.kind === "victim");
  const openCount = () => { const o = deductionOrder(puzzle, B); return puzzle.people.filter(p => p !== victimP && !o.includes(p.id)).length; };
  let open = openCount();
  for (const it of items) {
    if (it.kind === "rule" && !isCross(it.item) && it.person.rules.filter(r => !isCross(r)).length <= 1
        && !(VICTIM_NO_CLUE && it.person.kind === "victim")) continue;
    const list = it.kind === "fact" ? puzzle.facts : it.person.rules;
    const i = list.indexOf(it.item);
    list.splice(i, 1);
    if (solveLimited(puzzle, 2).length === 1 && starts() >= level.minStarts) {
      const now = openCount();
      if (now <= Math.max(level.unsolved, open)) { open = Math.min(open, Math.max(now, 0)); continue; }   // niet nodig: weg
    }
    list.splice(i, 0, it.item);                                                  // wel nodig: terug
  }

  // 6. moeilijkheid en toon controleren
  const s = starts();
  if (s < level.minStarts || s > level.maxStarts) return why("r5:" + s);
  const negTotal = puzzle.people.reduce((n, p) => n + p.rules.filter(isNeg).length, 0);
  if (negTotal > level.maxNeg) return why("r6");
  // niemand (behalve de moordenaar) mag alleen maar "niet ..." als concrete aanwijzing hebben
  if (puzzle.people.some(p => p !== killer && p.kind !== "victim" && !p.rules.some(r => !isCross(r) && !isNeg(r)))) return why("r7");
  if (puzzle.people.some(deadOr)) return why("r10");
  if (puzzle.people.some(p => partsOf(p.rules) > MAX_PARTS)) return why("r11");   // te lange aanwijzing
  // slachtoffer pas als (bijna) laatste te plaatsen?
  let placeOrder = deductionOrder(puzzle, B);
  // dief-variant: geen slachtoffer; de dief moet dan (bijna) als laatste te vinden zijn
  const victim = puzzle.people.find(p => p.kind === "victim");
  const lateP = victim ?? killer;
  // te veel gokwerk? (het slachtoffer telt niet mee: dat vind je met "alleen met de moordenaar")
  const unsolved = () => puzzle.people.filter(p => p !== victim && !placeOrder.includes(p.id));
  // Bijna goed? Repareren i.p.v. weggooien: een verdachte die de simulatie niet kan plaatsen krijgt een extra
  // positieve aanwijzing (waar in de oplossing, dus de puzzel blijft uniek). Maximaal 3 keer. Grote borden
  // (12x12, veel bomen) strandden vroeger bijna altijd hier (r8), ook als er maar 1 persoon te veel open bleef.
  for (let k = 0; k < 3 && unsolved().length > level.unsolved; k++) {
    const fixes = [];
    for (const p of shuffle(unsolved())) {
      if (p === killer || p.rules.length >= MAX_RULES) continue;
      const before = cand(p);
      for (const r of pools[p.id]) {
        if (!fits(p, r) || isCross(r) || isNeg(r) || p.rules.some(x => same(x, r))) continue;
        p.rules.push(r); const after = cand(p); const dead = deadOr(p); p.rules.pop();
        if (dead || after >= before) continue;
        if (after === 1 && s >= level.maxStarts) continue;                    // niet te veel startpunten
        fixes.push({ p, r, w: (POSITIVE.has(r.type) ? 3 : 1) * (THEMED.has(r.type) ? 1.5 : 1) });
      }
    }
    if (!fixes.length) break;
    let x = rand() * fixes.reduce((t, o) => t + o.w, 0);
    const chosen = fixes.find(o => (x -= o.w) <= 0) ?? fixes[fixes.length - 1];
    chosen.p.rules.push(chosen.r);
    placeOrder = deductionOrder(puzzle, B);
  }
  if (unsolved().length > level.unsolved) return why("r8:" + unsolved().length);
  const s2 = starts();
  if (s2 < level.minStarts || s2 > level.maxStarts) return why("r5:" + s2);
  const vIndex = placeOrder.indexOf(lateP.id);   // -1 = pas te vinden met "het slachtoffer ligt nooit alleen"
  if (VICTIM_LATE && vIndex !== -1 && vIndex < n - 2) return why("r9");
  return { puzzle, pos, killer, starts: s2, order: placeOrder, vIndex };
}

// ---------- uitvoeren ----------
let result = null, seed = startSeed;
const showProgress = process.stderr.isTTY && !flag("quiet");
for (let t = 0; t < TRIES && !result; t++, seed = (seed * 1103515245 + 12345) >>> 0) {
  if (showProgress) process.stderr.write(`\rpoging ${t + 1}/${TRIES}  `);
  try { result = attempt(seed); }
  catch (e) { if (e instanceof TeTraag) why("traag"); else throw e; }
}
if (showProgress) process.stderr.write("\r" + " ".repeat(24) + "\r");
if (!result && flag("why")) console.error("afgewezen:", JSON.stringify(WHY));
if (!result) fail(`geen geschikte puzzel gevonden na ${TRIES} pogingen. Probeer een andere --seed, meer voorwerpen, of een andere moeilijkheid.`);
const { puzzle, pos, killer, starts, order, vIndex } = result;

// netjes wegschrijven: één regel per voorwerp/persoon/feit
function format(p) {
  const line = (o) => JSON.stringify(o).replace(/":/g, "\": ").replace(/,"/g, ", \"");
  const people = p.people.map(x => `    { "id": ${JSON.stringify(x.id)}, "name": ${JSON.stringify(x.name)}, "kind": ${JSON.stringify(x.kind)}, ${x.kind === "victim" ? `"race": ${JSON.stringify(x.race)}, ` : ""}"avatar": ${x.avatar},\n      "rules": ${line(x.rules)} }`);
  return `{
  "id": ${JSON.stringify(p.id)},
${p.theme ? `  "theme": ${JSON.stringify(p.theme)},
` : ""}${p.thief ? `  "thief": ${JSON.stringify(p.thief)},
` : ""}${p.avatarSheet ? `  "avatarSheet": ${JSON.stringify(p.avatarSheet)},
` : ""}  "title": ${JSON.stringify(p.title)},
  "difficulty": ${JSON.stringify(p.difficulty)},
  "story": ${JSON.stringify(p.story)},
  "size": ${p.size},
${p.cols ? `  "cols": ${p.cols},
` : ""}  "generated": { "seed": ${seed}, "spec": ${JSON.stringify(specFile.replace(/\\/g, "/"))} },
  "rooms": {
${Object.entries(p.rooms).map(([k, v]) => `    ${JSON.stringify(k)}: ${line(v)}`).join(",\n")}
  },
  "layout": [
${p.layout.map(r => `    ${JSON.stringify(r)}`).join(",\n")}
  ],
  "objects": [
${p.objects.map(o => `    ${line(o)}`).join(",\n")}
  ],
  "rugs": [
${p.rugs.map(o => `    ${line(o)}`).join(",\n")}
  ],
  "people": [
${people.join(",\n")}
  ],
  "facts": [
${p.facts.map(f => `    ${line(f)}`).join(",\n")}
  ]
}
`;
}

const B = makeBoard(puzzle);
console.log(`${puzzle.title}  (${puzzle.size}x${puzzle.cols ?? puzzle.size}, ${puzzle.difficulty}, seed ${seed})`);
console.log(puzzle.layout.map(r => "  " + r.split("").join(" ")).join("\n"));
console.log("\nAanwijzingen:");
for (const p of puzzle.people) console.log(`  ${String(candidateCount(p, puzzle, B)).padStart(3)} kand. | ${clueText(p, puzzle)}`);
for (const f of puzzle.facts) console.log(`  feit: ${factText(f, puzzle)}`);
console.log(`\nStartpunten: ${starts}   Voorwerpen: ${puzzle.objects.length} (${new Set(puzzle.objects.map(o => o.type)).size} soorten)   Feiten: ${puzzle.facts.length}`);
console.log(`${THIEF ? "Dief" : "Slachtoffer"}: ${vIndex === -1 ? "pas te vinden via 'het slachtoffer ligt nooit alleen'" : `als nr ${vIndex + 1} van ${puzzle.size} te plaatsen`}` +
  `   (simulatie plaatst ${order.length} van ${puzzle.size} met gewone redeneringen)`);
if (flag("spoil")) {
  console.log(`Moordenaar: ${killer.name}`);
  for (const p of puzzle.people) console.log(`  ${p.name.padEnd(10)} ${pos[p.id]}`);
}
if (flag("dry")) console.log("\n(--dry: niets weggeschreven)");
else {
  const out = `${OUTDIR}/${puzzle.id}.json`;
  writeFileSync(out, format(puzzle));
  console.log(`\nGeschreven: ${out}`);
  const list = JSON.parse(existsSync(`${OUTDIR}/index.json`) ? readFileSync(`${OUTDIR}/index.json`, "utf8") : "[]");
  if (!list.includes(puzzle.id)) console.log(`Let op: voeg "${puzzle.id}" nog toe aan ${OUTDIR}/index.json om hem in het menu te zien.`);
}
