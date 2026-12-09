// Orcdoku - speellogica in de browser
//
// Bediening:
//   linksklik kort         -> kandidaat van gekozen persoon aan/uit
//   linkermuis ingedrukt   -> gekozen persoon definitief plaatsen
//   rechtsklik             -> ✗ aan/uit, of definitieve persoon weghalen
//   touch: tik = kandidaat, lang drukken = definitief, ✗-modus: tik = ✗
import { RUGS, makeBoard, solve, findKiller, raceOf, loadTheme, objectsOf, themeOf } from "./solver.js";
import { clueText, factText } from "./clues.js";

const $ = (id) => document.getElementById(id);
const KIND_LABEL = { orc: "Orc", human: "Human", victim: "Slachtoffer" };
// soortnaam op de kaart: Orc/Human, of die van een los thema (bv. Man/Vrouw)
const soortLabel = (k) => { const l = themeOf(puzzle)?.groepen?.[k]?.label; return l ? l[0].toUpperCase() + l.slice(1) : KIND_LABEL[k] ?? k; };
// slachtoffer: ook het ras tonen (telt mee in de orc/human-aanwijzingen)
const kindLabel = (p) => p.kind === "victim" ? `${KIND_LABEL.victim} · ${soortLabel(raceOf(p))}` : soortLabel(p.kind);

// Los thema (zaak.theme, bv. "school"): zaken in puzzles/<thema>/, afbeeldingen in assets/<thema>/.
// Vloeren uit de gewone set (bv. gras) mogen ook: thema.json somt in "vloeren" op welke van het thema zijn.
let OBJECTS = objectsOf(null);
const themeDir = () => puzzle?.theme ? `assets/${puzzle.theme}` : "assets";
// Vloer "zacht/<naam>" = rechtstreeks een tegel uit assets/floors-zacht (de uitgebreide zachte set).
// Test: ?vloer=zacht -> zachtere vloeren uit assets/floors-zacht (vervangtabel vervang.json; niet vermeld = oude vloer)
let ZACHT = null;
const floorPath = (floor) => floor.startsWith("zacht/") ? `assets/floors-zacht/${floor.slice(6)}.png`
  : (themeOf(puzzle)?.vloeren ?? []).includes(floor) ? `${themeDir()}/floors/${floor}.png`
  : ZACHT?.[floor] ? `assets/floors-zacht/${ZACHT[floor]}.png` : `assets/floors/${floor}.png`;
const HOLD_MS = 450;

let puzzle, B, solution, state, selected = null, xMode = false;

const emptyState = () => ({ pos: {}, cands: {}, marks: [], solved: false });
const key = (r, c) => `${r},${c}`;

// ---------- opslaan in de browser (mag mislukken) ----------
const saveKey = () => `orcdoku:v2:${puzzle.id}`;
function save() {
  try { localStorage.setItem(saveKey(), JSON.stringify(state)); } catch {}
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(saveKey()));
    if (!s) return null;
    // personen die niet (meer) in de zaak zitten weglaten (bv. na het hernoemen van personen)
    const ids = new Set(puzzle.people.map(p => p.id));
    s.pos = Object.fromEntries(Object.entries(s.pos ?? {}).filter(([id]) => ids.has(id)));
    s.cands = Object.fromEntries(Object.entries(s.cands ?? {}).map(([k, v]) => [k, v.filter(id => ids.has(id))]));
    return { ...emptyState(), ...s };
  } catch { return null; }
}

// ---------- opstarten ----------
async function start() {
  // ?thema=school -> de losse zaken van dat thema (eigen lijst puzzles/school/index.json)
  const params = new URLSearchParams(location.search);
  const thema = params.get("thema")?.replace(/[^a-z0-9-]/g, "") || null;
  const dir = thema ? `puzzles/${thema}/` : "puzzles/";
  const list = await fetch(`${dir}index.json`).then(r => r.json());
  let wanted = params.get("zaak");
  if (!list.includes(wanted)) wanted = list[0];
  puzzle = await fetch(`${dir}${wanted}.json`).then(r => r.json());
  await loadTheme(puzzle);
  OBJECTS = objectsOf(puzzle);
  if (params.get("vloer") === "zacht")
    ZACHT = await fetch("assets/floors-zacht/vervang.json").then(r => r.json()).then(j => j.vervang).catch(() => null);
  buildCaseMenu(list, wanted, dir, thema);
  B = makeBoard(puzzle);

  const sols = solve(puzzle, 2);
  if (sols.length !== 1) console.warn(`Let op: ${sols.length} oplossingen gevonden`);
  solution = sols[0];

  state = load() ?? emptyState();
  document.title = `Orcdoku - ${puzzle.title}`;
  $("title").textContent = puzzle.title;
  $("story").textContent = puzzle.story;

  buildBoard();
  buildLegend();
  const facts = puzzle.facts ?? [];
  // breed bord (meer kolommen dan rijen): de afwijkende spelregel staat bovenaan bij de feiten en in de Regels
  const leeg = B.cols - B.rows;
  const wide = leeg > 0 ? [`Elke kolom heeft <b>hooguit 1</b> persoon: <b>${leeg} ${leeg === 1 ? "kolom blijft" : "kolommen blijven"} leeg</b>.`] : [];
  if (leeg > 0) $("rule-rowcol").innerHTML = `In elke <b>rij</b> staat precies één persoon, in elke <b>kolom</b> hooguit één. Er zijn meer kolommen dan personen: <b>${leeg} ${leeg === 1 ? "kolom blijft" : "kolommen blijven"} leeg</b>.`;
  $("facts").innerHTML = [...wide, ...facts.map(f => factText(f, puzzle, { html: true }))].map(t => `<li>${t}</li>`).join("");
  document.querySelector(".facts-box").hidden = facts.length + wide.length === 0;   // geen feiten? geen vak
  render();

  $("btn-reset").onclick = () => { snapshot(); state = emptyState(); selected = null; save(); render(); };
  $("btn-undo").onclick = undo;
  $("btn-rules").onclick = () => $("dlg-rules").showModal();
  $("btn-xmode").onclick = () => { xMode = !xMode; render(); };
  document.addEventListener("keydown", onKey);
}

// Toetsenbord: eerste letter van een naam kiest die persoon, Escape = niemand gekozen.
function onKey(e) {
  if (document.querySelector("dialog[open]")) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); return; }   // Ctrl+Z = ongedaan maken
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "Escape") { selected = null; render(); return; }
  if (e.key.length !== 1) return;
  const p = puzzle.people.find(x => x.name[0].toLowerCase() === e.key.toLowerCase());
  if (!p) return;
  e.preventDefault();
  selectPerson(p.id);
}

// ---------- ongedaan maken ----------
// Voor elke wijziging bewaren we een kopie van de toestand; "Ongedaan maken" zet de vorige terug.
const history = [];
function snapshot() {
  history.push(structuredClone(state));
  if (history.length > 300) history.shift();
}
function undo() {
  if (!history.length) return flash("Niets meer om ongedaan te maken.");
  state = history.pop();
  save(); render();
}

// ---------- zaak kiezen ----------
async function buildCaseMenu(list, current, dir, thema) {
  const sel = $("case-select");
  const cases = await Promise.all(list.map(id =>
    fetch(`${dir}${id}.json`).then(r => r.json()).catch(() => ({ id, title: id }))));
  sel.innerHTML = cases.map((c, i) =>
    `<option value="${list[i]}"${list[i] === current ? " selected" : ""}>${i + 1}. ${c.title}${c.difficulty ? ` (${c.difficulty}, ${c.size}×${c.cols ?? c.size})` : ""}</option>`).join("");
  // andere instellingen in de adresbalk (thema, vloer=zacht) blijven behouden
  sel.onchange = () => { const q = new URLSearchParams(location.search); q.set("zaak", sel.value); location.search = `?${q}`; };
}

// ---------- bord opbouwen ----------
function buildBoard() {
  const board = $("board");
  // breed bord (bv. 6 rijen x 10 kolommen): eigen aantal rijen en kolommen
  board.style.setProperty("--rows", B.rows);
  board.style.setProperty("--cols", B.cols);
  board.addEventListener("contextmenu", (e) => e.preventDefault());
  for (let r = 0; r < B.rows; r++) {
    for (let c = 0; c < B.cols; c++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = `cell room-${B.room(r, c)}`;
      cell.dataset.r = r; cell.dataset.c = c;

      const t = B.obj(r, c);
      if (t) {
        cell.classList.add(OBJECTS[t].walkable ? "walk" : "block", `obj-${t}`);
        cell.insertAdjacentHTML("beforeend", objIcon(t));
      }
      paintCell(cell, r, c);
      cell.insertAdjacentHTML("beforeend", `<span class="slot"></span>`);
      attachPointer(cell, r, c);
      board.appendChild(cell);
    }
  }
  addRugs(board);
  addWalls(board);
  addRoomLabels(board);
}

// Achtergrond van een vakje, in lagen (bovenste eerst):
//   grijs waas (niet betreedbaar) / licht waas / vloer van de kamer
// Ligt er een tapijt? Dan is het vakje doorzichtig: het tapijt ligt als één stuk ONDER de vakjes
// (zie addRugs), zodat voorwerpen, personen en rasterlijnen er bovenop blijven.
const fullUrl = (path) => `url("${new URL(path, document.baseURI).href}")`;

function rugAt(r, c) {
  return (puzzle.rugs ?? []).find(g => r >= g.r && r < g.r + g.h && c >= g.c && c < g.c + g.w);
}

function paintCell(cell, r, c) {
  const layers = [];
  const floor = puzzle.rooms[B.room(r, c)].floor;
  const rug = rugAt(r, c);
  if (!B.walkable(r, c)) layers.push("linear-gradient(var(--block-shade), var(--block-shade))");
  if (floor && !rug) layers.push("linear-gradient(var(--floor-wash), var(--floor-wash))");
  if (floor && !rug) layers.push(fullUrl(floorPath(floor)));
  if (rug) cell.style.backgroundColor = "transparent";
  if (!layers.length) return;
  cell.style.backgroundImage = layers.join(", ");
  cell.style.backgroundSize = "cover";
  cell.style.backgroundPosition = "center";
  cell.style.backgroundRepeat = "no-repeat";
  cell.style.backgroundOrigin = "border-box";   // vloer ook onder de rasterlijn, anders schemert de kamerkleur erdoor
}

// Tapijten/paden als één stuk over hun rechthoek: vloer eronder, tapijt erop ("9-slice" via border-image):
// de rand blijft scherp en even dik, het midden wordt herhaald i.p.v. uitgerekt.
function addRugs(board) {
  for (const g of puzzle.rugs ?? []) {
    const horizontalPath = RUGS[g.type]?.path && g.w > g.h;
    const el = document.createElement("div");
    el.className = "rug";
    el.style.left = `${g.c / B.cols * 100}%`;
    el.style.top = `${g.r / B.rows * 100}%`;
    el.style.width = `${g.w / B.cols * 100}%`;
    el.style.height = `${g.h / B.rows * 100}%`;
    // onderlaag: de vloer van de kamer (per vakje één tegel), met hetzelfde lichte waas als de rest van de kamer
    const floor = puzzle.rooms[B.room(g.r, g.c)].floor;
    if (floor) {
      el.style.backgroundImage = `linear-gradient(var(--floor-wash), var(--floor-wash)), ${fullUrl(floorPath(floor))}`;
      el.style.backgroundSize = `100% 100%, ${100 / g.w}% ${100 / g.h}%`;
      el.style.backgroundRepeat = "no-repeat, repeat";
    }
    // bovenop: het tapijt zelf, iets kleiner (paden lopen door tot de rand)
    const inner = document.createElement("div");
    inner.className = `rug-inner${RUGS[g.type]?.path ? " path" : ""}`;
    inner.style.borderImageSource = fullUrl(`assets/rugs/${g.type}${horizontalPath ? "-h" : ""}.png`);
    el.appendChild(inner);
    board.appendChild(el);
  }
}

// Kamermuren: een lijn op elke grens tussen twee verschillende kamers.
function addWalls(board) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "walls");
  svg.setAttribute("viewBox", `0 0 ${B.cols} ${B.rows}`);
  svg.setAttribute("preserveAspectRatio", "none");
  const line = (x1, y1, x2, y2) => {
    const l = document.createElementNS(NS, "line");
    l.setAttribute("x1", x1); l.setAttribute("y1", y1); l.setAttribute("x2", x2); l.setAttribute("y2", y2);
    svg.appendChild(l);
  };
  for (let r = 0; r < B.rows; r++)
    for (let c = 0; c < B.cols; c++) {
      if (c < B.cols - 1 && B.room(r, c) !== B.room(r, c + 1)) line(c + 1, r, c + 1, r + 1);   // muur rechts
      if (r < B.rows - 1 && B.room(r, c) !== B.room(r + 1, c)) line(c, r + 1, c + 1, r + 1);   // muur onder
    }
  board.appendChild(svg);
}

// Kamernaam als bordje op de onderste muur van elke kamer, in het midden van die muur.
function addRoomLabels(board) {
  // Zoek per kamer het langste stuk onderste muur: aaneengesloten vakjes van de kamer waaronder een
  // andere kamer (of de rand) begint. Bij gelijke lengte wint het laagste stuk.
  for (const [id, room] of Object.entries(puzzle.rooms)) {
    let best = null;   // { r, from, to }
    for (let r = 0; r < B.rows; r++) {
      let start = -1;
      for (let c = 0; c <= B.cols; c++) {
        const wallBelow = c < B.cols && B.room(r, c) === id && (r === B.rows - 1 || B.room(r + 1, c) !== id);
        if (wallBelow && start < 0) start = c;
        if (!wallBelow && start >= 0) {
          const len = c - start;
          if (!best || len > best.to - best.from + 1 || (len === best.to - best.from + 1 && r >= best.r))
            best = { r, from: start, to: c - 1 };
          start = -1;
        }
      }
    }
    if (!best) continue;
    const label = document.createElement("span");
    label.className = "room-name";
    label.textContent = room.name;
    label.style.left = `${(best.from + best.to + 1) / 2 / B.cols * 100}%`;
    label.style.top = `${(best.r + 1) / B.rows * 100}%`;
    board.appendChild(label);
  }
}

// Muis (links) en touch:
//   kort klikken            -> kandidaat aan/uit
//   stil ingedrukt houden   -> definitief plaatsen
//   ingedrukt over vakjes slepen -> kandidaten "verven" (of wissen, als het startvakje er al een had)
let press = null;   // { r, c, cell, timer, mode: null | "add" | "remove" }

function endPress() {
  if (!press) return;
  clearTimeout(press.timer);
  press.cell.classList.remove("holding");
  press = null;
}

function attachPointer(cell, r, c) {
  cell.addEventListener("pointerdown", (e) => {
    const touch = e.pointerType !== "mouse";
    if (!touch && e.button === 2) { xAction(r, c); return; }          // rechtsklik = ✗
    if (!touch && e.button !== 0) return;
    if (touch && xMode) { xAction(r, c); return; }                 // ✗-modus op gsm
    e.preventDefault();
    // touch "vangt" de vinger standaard in het eerste vakje; loslaten zodat slepen naar andere vakjes werkt
    if (cell.hasPointerCapture?.(e.pointerId)) cell.releasePointerCapture(e.pointerId);
    endPress();
    cell.classList.add("holding");
    press = { r, c, cell, mode: null,
      timer: setTimeout(() => { const p = press; endPress(); if (p) placeFinal(p.r, p.c); }, HOLD_MS) };
  });

  // met ingedrukte knop een ander vakje binnenkomen = slepen
  cell.addEventListener("pointerenter", () => {
    if (!press || (press.r === r && press.c === c)) return;
    if (!press.mode) {
      clearTimeout(press.timer); press.timer = null;
      press.cell.classList.remove("holding");
      if (state.solved || !needSelection()) { endPress(); return; }
      const start = state.cands[key(press.r, press.c)] ?? [];
      snapshot();                                   // hele sleepbeweging = één stap om ongedaan te maken
      press.mode = start.includes(selected) ? "remove" : "add";
      setCandidate(press.r, press.c, press.mode === "add");
    }
    setCandidate(r, c, press.mode === "add");
  });

  cell.addEventListener("pointerup", () => {
    if (press && !press.mode && press.r === r && press.c === c && press.timer) {
      endPress(); toggleCandidate(r, c);                              // kort = kandidaat
    }
  });
}
// loslaten (ook buiten het bord) of afgebroken: slepen stopt
document.addEventListener("pointerup", () => setTimeout(endPress));
document.addEventListener("pointercancel", endPress);

// Voorwerp als losse afbeelding: assets/objects/<naam>.png (los thema: assets/<thema>/objects/)
function objIcon(t) {
  const o = OBJECTS[t];
  return `<img class="obj img" src="${themeDir()}/objects/${t}.png" alt="${o.name}" title="${o.name}" draggable="false">`;
}

function buildLegend() {
  const used = [...new Set(puzzle.objects.map(o => o.type))];
  $("legend").innerHTML = used.map(t =>
    `<li>${objIcon(t)} ${OBJECTS[t].name}
      <small>${OBJECTS[t].walkable ? "betreedbaar" : "geblokkeerd"}</small></li>`).join("");
}

// ---------- hulpjes ----------
const whoAt = (r, c) => Object.keys(state.pos).find(id => state.pos[id][0] === r && state.pos[id][1] === c);
const nameOf = (id) => puzzle.people.find(p => p.id === id).name;

// vakjes die automatisch ✗ zijn: zelfde rij/kolom als een definitief geplaatste persoon
// (niet op voorwerpen waar je niet kan staan: die zijn al uitgesloten)
function autoMarked(r, c) {
  return B.walkable(r, c) && Object.values(state.pos).some(([pr, pc]) => (pr === r) !== (pc === c));
}
const isMarked = (r, c) => B.walkable(r, c) && (state.marks.includes(key(r, c)) || autoMarked(r, c));

function needSelection() {
  if (selected) return true;
  flash("Kies eerst een persoon in de lijst.");
  return false;
}

// ---------- acties ----------
function toggleCandidate(r, c) {
  if (state.solved || !needSelection()) return;
  if (!B.walkable(r, c)) return flash("Daar kan niemand staan.");
  if (whoAt(r, c)) return flash("Daar staat al iemand definitief.");
  if (isMarked(r, c)) return flash("Dit vakje is weggestreept (✗).");
  if (state.pos[selected]) return flash(`${nameOf(selected)} staat al definitief.`);
  snapshot();
  const k = key(r, c);
  const list = state.cands[k] ?? [];
  state.cands[k] = list.includes(selected) ? list.filter(id => id !== selected) : [...list, selected];
  if (!state.cands[k].length) delete state.cands[k];
  save(); render();
}

// Kandidaat zetten (on = true) of weghalen (on = false), stil: ongeldige vakjes worden overgeslagen.
function setCandidate(r, c, on) {
  if (state.solved || !selected || state.pos[selected]) return;
  if (!B.walkable(r, c) || whoAt(r, c) || isMarked(r, c)) return;
  const k = key(r, c);
  const list = state.cands[k] ?? [];
  if (on === list.includes(selected)) return;          // al zoals gewenst
  state.cands[k] = on ? [...list, selected] : list.filter(id => id !== selected);
  if (!state.cands[k].length) delete state.cands[k];
  save(); render();
}

function placeFinal(r, c) {
  if (state.solved || !needSelection()) return;
  if (!B.walkable(r, c)) return flash("Daar kan niemand staan.");
  snapshot();
  const here = whoAt(r, c);
  if (here && here !== selected) delete state.pos[here];
  state.pos[selected] = [r, c];

  // kandidaten van deze persoon overal weg; alle kandidaten in rij en kolom weg
  for (const k of Object.keys(state.cands)) {
    const [kr, kc] = k.split(",").map(Number);
    if (kr === r || kc === c) delete state.cands[k];
    else {
      state.cands[k] = state.cands[k].filter(id => id !== selected);
      if (!state.cands[k].length) delete state.cands[k];
    }
  }
  state.marks = state.marks.filter(k => k !== key(r, c));
  selected = null;
  save(); render(); checkWin();
}

function xAction(r, c) {
  if (state.solved) return;
  const here = whoAt(r, c);
  if (here) {                         // definitieve persoon terug weghalen
    snapshot();
    delete state.pos[here];
    selected = here;
    save(); render();
    return;
  }
  if (!B.walkable(r, c)) return;     // geblokkeerd voorwerp: ✗ is overbodig
  if (autoMarked(r, c)) return flash("Dit ✗ komt van een geplaatste persoon in dezelfde rij of kolom.");
  snapshot();
  const k = key(r, c);
  if (state.marks.includes(k)) state.marks = state.marks.filter(x => x !== k);
  else { state.marks.push(k); delete state.cands[k]; }
  save(); render();
}

function selectPerson(id) {
  if (state.solved) return;
  selected = selected === id ? null : id;
  render();
}

// ---------- tekenen ----------
// Portret uit assets/avatars.webp: 6 kolommen x 4 rijen, index 0-23 (links orcs, rechts humans).
const SHEET_COLS = 6, SHEET_ROWS = 4;

// Elke verdachte een eigen kleur (in volgorde van de zaak), het slachtoffer altijd paars.
// Kleuren zijn duidelijk verschillend en donker genoeg voor een witte letter.
const PERSON_COLORS = ["#d63b3b", "#e07b18", "#b8900a", "#2e8b3e", "#138a8a", "#2f63c9", "#d63c8f", "#8a5a2c", "#4b5d6b", "#6f8f1f"];
const VICTIM_COLOR = "#8a4fa3";
function colorOf(p) {
  if (p.kind === "victim") return VICTIM_COLOR;
  const i = puzzle.people.filter(x => x.kind !== "victim").indexOf(p);
  return PERSON_COLORS[i % PERSON_COLORS.length];
}

function token(p, cls = "") {
  const title = `${p.name} (${kindLabel(p)})`;
  const pc = `--pc:${colorOf(p)}`;
  // kandidaten (mini) en personen zonder portret: enkel de letter
  if (p.avatar == null || cls.includes("mini"))
    return `<span class="token kind-${p.kind} ${cls}" title="${title}" style="${pc}">${p.name[0]}</span>`;
  const x = (p.avatar % SHEET_COLS) / (SHEET_COLS - 1) * 100;
  const y = Math.floor(p.avatar / SHEET_COLS) / (SHEET_ROWS - 1) * 100;
  return `<span class="token avatar kind-${p.kind} ${cls}" title="${title}" role="img" aria-label="${p.name}"
    style="background-position:${x}% ${y}%;${puzzle.theme ? `background-image:url('${themeDir()}/${puzzle.avatarSheet ?? "avatars.png"}');` : ""}${pc}"><span class="badge">${p.name[0]}</span></span>`;
}

function render() {
  // conflicten: twee personen in dezelfde rij of kolom
  const rows = {}, cols = {};
  for (const [r, c] of Object.values(state.pos)) { rows[r] = (rows[r] ?? 0) + 1; cols[c] = (cols[c] ?? 0) + 1; }

  const allPlaced = Object.keys(state.pos).length === puzzle.people.length;
  for (const cell of $("board").querySelectorAll(".cell")) {
    const r = +cell.dataset.r, c = +cell.dataset.c;
    const id = whoAt(r, c);
    const p = id && puzzle.people.find(x => x.id === id);
    const cands = state.cands[key(r, c)] ?? [];
    let html = "";
    if (p) {
      html = token(p, "big");
      // iedereen geplaatst maar niet opgelost: per persoon tonen of hij juist staat
      if (allPlaced && !state.solved) {
        const ok = solution[p.id][0] === r && solution[p.id][1] === c;
        html += `<span class="verdict ${ok ? "ok" : "bad"}" title="${ok ? "Staat juist" : "Staat fout"}">${ok ? "✓" : "✗"}</span>`;
      }
    }
    else if (isMarked(r, c)) html = `<span class="mark${autoMarked(r, c) ? " auto" : ""}">✗</span>`;
    else if (cands.length) html = `<span class="cands">${puzzle.people.filter(x => cands.includes(x.id)).map(x => token(x, "mini")).join("")}</span>`;
    cell.querySelector(".slot").innerHTML = html;
    cell.classList.toggle("conflict", !!p && (rows[r] > 1 || cols[c] > 1));
  }

  $("people").innerHTML = "";
  // meer dan 9 personen (grote borden): compactere kaarten, zodat iedereen zonder scrollen past
  $("people").classList.toggle("many", puzzle.people.length > 9);
  // personenkaarten alfabetisch op naam, het slachtoffer altijd als laatste
  const alfabetisch = [...puzzle.people].sort((a, b) =>
    (a.kind === "victim") - (b.kind === "victim") || a.name.localeCompare(b.name, "nl"));
  for (const p of alfabetisch) {
    const li = document.createElement("li");
    li.className = `person kind-${p.kind}${selected === p.id ? " selected" : ""}${state.pos[p.id] ? " placed" : ""}`;
    li.style.setProperty("--kind-color", colorOf(p));   // eigen kleur bovenaan de kaart
    li.innerHTML = `${token(p, "portrait")}
      <span class="person-name">${p.name}</span>
      <span class="person-kind">${kindLabel(p)}</span>
      <span class="person-clue">${clueText(p, puzzle, { html: true })}</span>`;
    li.tabIndex = 0;
    li.onclick = () => selectPerson(p.id);
    li.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); selectPerson(p.id); } };
    $("people").appendChild(li);
  }

  $("btn-undo").disabled = history.length === 0;
  $("btn-xmode").setAttribute("aria-pressed", xMode);

  const placed = Object.keys(state.pos).length;
  $("status").textContent = state.solved
    ? "Opgelost!"
    : selected ? `${nameOf(selected)}: klik = kandidaat, ingedrukt houden = definitief.`
    : `${placed} van ${puzzle.people.length} personen definitief geplaatst.`;
}

function flash(msg) {
  $("status").textContent = msg;
}

function checkWin() {
  if (Object.keys(state.pos).length !== puzzle.people.length) return;
  const correct = puzzle.people.every(p =>
    state.pos[p.id][0] === solution[p.id][0] && state.pos[p.id][1] === solution[p.id][1]);
  if (!correct) {
    const wrong = puzzle.people.filter(p => state.pos[p.id][0] !== solution[p.id][0] || state.pos[p.id][1] !== solution[p.id][1]).length;
    return flash(`Iedereen staat, maar ${wrong} ${wrong === 1 ? "persoon staat" : "personen staan"} fout (rood kruis). Rechtsklik om iemand weg te halen.`);
  }
  state.solved = true; save(); render();
  const killer = findKiller(puzzle, solution);
  const victim = puzzle.people.find(p => p.kind === "victim");
  $("win-text").textContent = puzzle.thief
    ? `${killer.name} was als enige in ${puzzle.rooms[puzzle.thief.room].article ?? "de"} ${puzzle.rooms[puzzle.thief.room].name}. ${killer.name} is de ${puzzle.thief.label ?? "dief"}!`
    : `${killer.name} was als enige alleen met ${victim.name} in de ${puzzle.rooms[B.room(...solution[victim.id])].name.toLowerCase()}. ${killer.name} is de moordenaar!`;
  $("dlg-win").showModal();
}

start().catch(err => {
  console.error(err);
  $("status").textContent = "Kon de puzzel niet laden. Start je de site via een webserver (node tools/serve.mjs)?";
});
