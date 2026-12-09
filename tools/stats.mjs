// Overzicht van een zaak: aanwijzingen als tekst, oplossing en moeilijkheid.
// Gebruik:  node tools/stats.mjs puzzles/zaak-002.json
//
// "kandidaten" = op hoeveel vakjes een persoon kan staan op basis van ALLEEN zijn eigen aanwijzing
// (regels met een andere persoon, zoals "below", tellen hier niet mee).
// 1 = meteen te plaatsen (startpunt), hoog = pas via redeneren.
import { readFileSync } from "node:fs";
import { solve, makeBoard, findKiller, candidateCount, loadTheme, objectsOf } from "../js/solver.js";
import { clueText, factText } from "../js/clues.js";

const file = process.argv[2];
if (!file) { console.log("Gebruik: node tools/stats.mjs puzzles/zaak-XXX.json"); process.exit(1); }
const p = JSON.parse(readFileSync(file, "utf8"));
await loadTheme(p);
const OBJECTS = objectsOf(p);
const B = makeBoard(p);

const sols = solve(p, 3);
console.log(`${p.title}  (${p.size}x${p.cols ?? p.size}, ${p.people.length} personen, ${p.difficulty ?? "?"})`);
console.log(sols.length === 1 ? "Oplossing: UNIEK" : `Oplossing: ${sols.length === 0 ? "GEEN" : sols.length + "+ (niet uniek!)"}`);
const s = sols[0];

console.log("\nAanwijzingen:");
let starts = 0;
for (const x of p.people) {
  const n = candidateCount(x, p, B);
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
