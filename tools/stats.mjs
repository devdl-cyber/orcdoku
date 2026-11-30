// Overzicht van een zaak: aanwijzingen als tekst, oplossing en moeilijkheid.
// Gebruik:  node tools/stats.mjs puzzles/zaak-002.json
//
// "kandidaten" = op hoeveel vakjes een persoon kan staan op basis van ALLEEN zijn eigen aanwijzing
// (regels met een andere persoon, zoals "below", tellen hier niet mee).
// 1 = meteen te plaatsen (startpunt), hoog = pas via redeneren.
import { readFileSync } from "node:fs";
import { solve, makeBoard, findKiller, OBJECTS } from "../js/solver.js";
import { clueText, factText } from "../js/clues.js";

const file = process.argv[2];
if (!file) { console.log("Gebruik: node tools/stats.mjs puzzles/zaak-XXX.json"); process.exit(1); }
const p = JSON.parse(readFileSync(file, "utf8"));
const B = makeBoard(p);

const near = (r, c, t) => B.neighbours(r, c).some(([a, b]) => B.obj(a, b) === t);
const unary = {
  inRoom: (x, r, c) => B.room(r, c) === x.room,
  notInRoom: (x, r, c) => B.room(r, c) !== x.room,
  on: (x, r, c) => B.obj(r, c) === x.object,
  notOn: (x, r, c) => B.obj(r, c) !== x.object,
  onRug: (x, r, c) => x.rug ? B.rug(r, c) === x.rug : B.rug(r, c) !== null,
  notOnRug: (x, r, c) => x.rug ? B.rug(r, c) !== x.rug : B.rug(r, c) === null,
  nextTo: (x, r, c) => near(r, c, x.object),
  notNextTo: (x, r, c) => !near(r, c, x.object),
  row: (x, r) => r === x.row,
  col: (x, r, c) => c === x.col,
};

const sols = solve(p, 3);
console.log(`${p.title}  (${p.size}x${p.size}, ${p.people.length} personen, ${p.difficulty ?? "?"})`);
console.log(sols.length === 1 ? "Oplossing: UNIEK" : `Oplossing: ${sols.length === 0 ? "GEEN" : sols.length + "+ (niet uniek!)"}`);
const s = sols[0];

console.log("\nAanwijzingen:");
let starts = 0;
for (const x of p.people) {
  let n = 0;
  for (let r = 0; r < B.n; r++) for (let c = 0; c < B.n; c++)
    if (B.walkable(r, c) && (x.rules ?? []).every(rule => !unary[rule.type] || unary[rule.type](rule, r, c))) n++;
  if (n === 1) starts++;
  const pos = s ? `${s[x.id][0]},${s[x.id][1]} ${B.room(...s[x.id])}` : "-";
  console.log(`  ${String(n).padStart(3)} kand. | ${pos.padEnd(7)} | ${clueText(x, p)}`);
}
for (const f of p.facts ?? []) console.log(`  feit: ${factText(f, p)}`);

const types = [...new Set(p.objects.map(o => o.type))];
console.log(`\nStartpunten (1 kandidaat): ${starts}`);
console.log(`Soorten voorwerpen: ${types.length}/8  -> ${types.map(t => t + (OBJECTS[t]?.walkable ? "*" : "")).join(", ")}   (* = betreedbaar)`);
console.log(`Tapijten/paden: ${(p.rugs ?? []).map(g => `${g.type} ${g.w}x${g.h}`).join(", ") || "geen"}`);
if (s) console.log(`Moordenaar: ${findKiller(p, s).name}`);
