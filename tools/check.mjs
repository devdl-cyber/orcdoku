// Controleert of puzzels precies één oplossing hebben.
// Gebruik:  node tools/check.mjs                 (alle puzzels)
//           node tools/check.mjs puzzles/zaak-001.json
//           node tools/check.mjs puzzles/school/*.json   (losse thema's worden niet vanzelf meegenomen)
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { solve, findKiller, RUGS, loadTheme, objectsOf } from "../js/solver.js";

const files = process.argv.length > 2
  ? process.argv.slice(2)
  : readdirSync("puzzles").filter(f => f.startsWith("zaak-")).map(f => join("puzzles", f));

let bad = 0;
for (const f of files) {
  const puzzle = JSON.parse(readFileSync(f, "utf8"));
  await loadTheme(puzzle);
  const OBJECTS = objectsOf(puzzle);

  // beginletters A, B, C, ... zonder gaten (verdachten), het slachtoffer krijgt de laatste letter:
  // zo zie je meteen wie nog niet op het bord staat (en het toetsenbord kiest op beginletter)
  const letters = [...puzzle.people].sort((a, b) => (a.kind === "victim") - (b.kind === "victim")
    || a.name.localeCompare(b.name, "nl")).map(p => p.name[0].toUpperCase()).join("");
  const verwacht = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, puzzle.people.length);
  if (letters !== verwacht) {
    bad++;
    console.log(`FOUT ${f}  -> beginletters ${letters}, verwacht ${verwacht} (slachtoffer de laatste)`);
    continue;
  }

  // plattegrond: size rijen x cols kolommen (breed bord: cols > size, aantal personen = size)
  const nc = puzzle.cols ?? puzzle.size;
  if (puzzle.layout.length !== puzzle.size || puzzle.layout.some(row => row.length !== nc) || nc < puzzle.size
      || puzzle.people.length !== puzzle.size) {
    bad++; console.log(`FOUT ${f}  -> plattegrond moet ${puzzle.size} rijen x ${nc} kolommen zijn, met ${puzzle.size} personen`);
    continue;
  }

  // alle voorwerpen moeten bestaan
  const onbekend = [...new Set(puzzle.objects.map(o => o.type).filter(t => !OBJECTS[t]))];
  if (onbekend.length) { bad++; console.log(`FOUT ${f}  -> onbekende voorwerpen: ${onbekend.join(", ")}`); continue; }

  // tapijten/paden: bestaande soort, binnen het bord, niet over elkaar
  const bezet = new Set(); let rugFout = "";
  for (const g of puzzle.rugs ?? []) {
    if (!RUGS[g.type]) rugFout ||= `onbekend tapijt "${g.type}"`;
    if (g.r < 0 || g.c < 0 || g.r + g.h > puzzle.size || g.c + g.w > (puzzle.cols ?? puzzle.size)) rugFout ||= `tapijt "${g.type}" valt buiten het bord`;
    for (let r = g.r; r < g.r + g.h; r++) for (let c = g.c; c < g.c + g.w; c++) {
      if (bezet.has(`${r},${c}`)) rugFout ||= `tapijten overlappen op ${r},${c}`;
      bezet.add(`${r},${c}`);
    }
  }
  // geen blokkerende voorwerpen op een tapijt of pad (betreedbare zoals een troon mogen wel)
  for (const o of puzzle.objects)
    if (bezet.has(`${o.r},${o.c}`) && !OBJECTS[o.type]?.walkable) rugFout ||= `${o.type} staat op een tapijt/pad (${o.r},${o.c})`;
  if (rugFout) { bad++; console.log(`FOUT ${f}  -> ${rugFout}`); continue; }

  // maximaal 8 soorten voorwerpen  per zaak (een soort mag wel meerdere keren voorkomen)
  const MAX_SOORTEN = 8;
  const soorten = [...new Set(puzzle.objects.map(o => o.type))];
  if (soorten.length > MAX_SOORTEN) {
    bad++;
    console.log(`FOUT ${f}  -> ${soorten.length} soorten voorwerpen (max ${MAX_SOORTEN}): ${soorten.join(", ")}`);
    continue;
  }

  const sols = solve(puzzle, 5);
  if (sols.length === 1) {
    const killer = findKiller(puzzle, sols[0]);
    console.log(`OK   ${f}  -> moordenaar: ${killer.name}`);
  } else {
    bad++;
    console.log(`FOUT ${f}  -> ${sols.length === 0 ? "geen oplossing" : sols.length + "+ oplossingen"}`);
    for (const s of sols) console.log("     ", JSON.stringify(s));
  }
}
process.exit(bad ? 1 : 0);
