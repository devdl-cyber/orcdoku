// Orcdoku - aanwijzingen en feiten als gewone tekst, automatisch gemaakt uit de regels.
// Zo zegt de tekst altijd precies wat de oplosser controleert.
import { RUGS, raceOf, objectsOf, themeOf, kindsOf, colsOf } from "./solver.js";

// namen van de twee groepen: orc/human, of die van het thema (bv. man/vrouw, meervoud mannen/vrouwen)
let P = null;   // de zaak waarvoor nu tekst gemaakt wordt
const soortNaam = (k) => themeOf(P)?.groepen?.[k]?.label ?? k;
const soortMeervoud = (k) => themeOf(P)?.groepen?.[k]?.meervoud ?? soortNaam(k) + "s";

// voorwerpen zonder "een" ervoor (meervoud of stofnaam)
const ZONDER_EEN = new Set(["mosrotsen", "riet", "paddenstoelen", "sledehonden",
  "boeien", "sleutels", "borstels", "teugels", "slalompalen",
  "waterlelie", "zandkeien", "perkament", "ijspunten", "ijspegels", "klimgerei", "brandhout", "moerasgras",
  "kluisjes", "boeken", "examen",
  "handdoeken", "spastenen", "pablo"]);
const metLidwoord = (t) => (ZONDER_EEN.has(t) ? "" : "een ") + (objectsOf(P)[t]?.name ?? t);

// Houding op een voorwerp: op een stoel/bank ZAT je, op een bed LAG je, elders STOND je.
// Een voorwerp mag "houding" ("zit"/"lig") en "voorzetsel" (bv. "aan": zat aan een bureau) hebben
// (zie assets/school/thema.json); anders afgeleid uit de naam.
const LIG = /bed$|hangmat/;
const ZIT = /stoel|bank|troon|kruk|zetel|sofa|poef|divan|zitkussen|zitsteen|stronk|holestam|strobaal|arrenslee|kameel/;
function houding(t) {
  const o = objectsOf(P)[t];
  return o?.houding ?? (LIG.test(t) ? "lig" : ZIT.test(t) ? "zit" : null);
}
const voorzetsel = (t) => objectsOf(P)[t]?.voorzetsel ?? "op";
// werkwoord voor "op X": het slachtoffer ligt altijd
function opWerkwoord(t, person) {
  if (person?.kind === "victim") return "lag";
  return { zit: "zat", lig: "lag" }[houding(t)] ?? "stond";
}

// "in de Smidse", "in het Orckamp", "op het Drilplein":
// een kamer mag in de zaak "article" (standaard "de") en "prep" (standaard "in") hebben.
function kamerZin(puzzle, id) {
  const room = puzzle.rooms[id] ?? {};
  return `${room.prep ?? "in"} ${room.article ?? "de"} ${room.name ?? id}`;
}
const hoofdletter = (s) => s[0].toUpperCase() + s.slice(1);

function lijst(delen) {
  if (delen.length <= 1) return delen.join("");
  return delen.slice(0, -1).join(", ") + " en " + delen[delen.length - 1];
}

function rijTekst(r, n) {
  if (r === 0) return "in de bovenste rij";
  if (r === n - 1) return "in de onderste rij";
  return `in de ${r + 1}e rij van boven`;
}
function kolomTekst(c, n) {
  if (c === 0) return "in de meest linkse kolom";
  if (c === n - 1) return "in de meest rechtse kolom";
  return `in de ${c + 1}e kolom van links`;
}

// Sleutelwoorden staan tussen **...**; in de browser worden ze vet (html), in de terminal gewoon tekst.
const vet = (s) => `**${s}**`;
function opmaak(tekst, html) {
  if (!html) return tekst.replace(/\*\*/g, "");
  const esc = tekst.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return esc.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
}

const RANG = ["eerste", "tweede", "derde", "vierde", "vijfde", "zesde", "zevende", "achtste", "negende", "tiende", "elfde", "twaalfde"];
const kolomNaam = (c, n) => `${c === 0 ? "eerste" : c === n - 1 ? "laatste" : RANG[c] ?? `${c + 1}e`} kolom`;
const rijNaam = (r, n) => r === 0 ? "bovenste rij" : r === n - 1 ? "onderste rij" : `${RANG[r] ?? r + 1 + "e"} rij van boven`;
const meer = (d, een, veel) => `${d} ${d === 1 ? een : veel}`;

// Eén regel -> [werkwoord, rest van de zin] (zonder de naam).
function regelTekst(rule, person, puzzle) {
  // werkwoord voor plaats-aanwijzingen (hoek, rij, naast, ...); een thema kan een neutraal woord kiezen
  // ("bevond zich"), want wie in een hoek op een stoel zit, "staat" daar niet
  const stond = person.kind === "victim" ? "lag" : (themeOf(puzzle)?.plaatsWerkwoord ?? "stond");
  const obj = metLidwoord;
  const kamer = (id) => kamerZin(puzzle, id);
  const naam = (id) => puzzle.people.find(p => p.id === id)?.name ?? id;
  const n = puzzle.size, nc = colsOf(puzzle);   // rijen / kolommen (breed bord: meer kolommen)
  switch (rule.type) {
    case "inRoom":      return ["was", vet(kamer(rule.room))];
    case "notInRoom":   return ["was", `${vet("niet")} ${kamer(rule.room)}`];
    case "on":          return [opWerkwoord(rule.object, person), `${vet(voorzetsel(rule.object))} ${obj(rule.object)}`];
    case "notOn":       return [opWerkwoord(rule.object, person), `${vet("niet " + voorzetsel(rule.object))} ${obj(rule.object)}`];
    case "onRug":       return [stond, `${vet("op")} ${rule.rug ? `een ${RUGS[rule.rug]?.name ?? rule.rug}` : `een tapijt of pad`}`];
    case "notOnRug":    return [stond, `${vet("niet op")} ${rule.rug ? `een ${RUGS[rule.rug]?.name ?? rule.rug}` : `een tapijt of pad`}`];
    case "nextTo":      return [stond, `${vet("naast")} ${obj(rule.object)}`];
    case "notNextTo":   return [stond, `${vet("niet naast")} ${obj(rule.object)}`];
    case "nextToAny":   return [stond, `${vet("naast")} ${rule.objects.map(obj).join(` ${vet("of")} `)}`];
    case "row":         return [stond, `in de ${vet(rijNaam(rule.row, n))}`];
    case "col":         return [stond, `in de ${vet(kolomNaam(rule.col, nc))}`];
    case "rowIn":       return [stond, `in de ${rule.rows.map(r => vet(rijNaam(r, n))).join(" of de ")}`];
    case "colIn":       return [stond, `in de ${rule.cols.map(c => vet(kolomNaam(c, nc))).join(" of de ")}`];
    case "corner":      return [stond, `in een ${vet("hoek")} van de kamer`];
    case "sameRoom":    return ["was", `in ${vet("dezelfde kamer")} als ${naam(rule.other)}`];
    case "notSameRoom": return ["was", `${vet("niet")} in dezelfde kamer als ${naam(rule.other)}`];
    case "alone":       return ["was", `${vet("alleen")} in een kamer`];
    case "notAlone":    return ["was", `${vet("niet alleen")} in een kamer`];
    // eigen soort: "was de enige orc in de kamer" / "was in een kamer met nog een orc"
    case "withKind":    return ["was", rule.kind === raceOf(person)
                          ? `in een kamer met ${vet("nog een " + soortNaam(rule.kind))}`
                          : `in een kamer ${vet("met een " + soortNaam(rule.kind))}`];
    case "notWithKind": return ["was", rule.kind === raceOf(person)
                          ? `de ${vet("enige " + soortNaam(rule.kind))} in de kamer`
                          : `in een kamer ${vet("zonder " + soortMeervoud(rule.kind))}`];
    case "onlyKind":    return ["was", `de ${vet("enige " + soortNaam(raceOf(person)))} in de kamer`];
    case "onlyOn":      return ["was", `de ${vet("enige" + (rule.kind ? " " + soortNaam(rule.kind) : "") + " " + voorzetsel(rule.object) + " " + obj(rule.object))}`];
    // "ergens hoger/lager": niet per se de rij/kolom er direct naast
    case "above":       return [stond, `${vet("ergens hoger")} dan ${naam(rule.other)}`];
    case "below":       return [stond, `${vet("ergens lager")} dan ${naam(rule.other)}`];
    case "leftOf":      return [stond, `${vet("ergens links")} van ${naam(rule.other)}`];
    case "rightOf":     return [stond, `${vet("ergens rechts")} van ${naam(rule.other)}`];
    // precieze afstand
    case "colOffset":   return [stond, `${vet("precies " + meer(Math.abs(rule.d), "kolom", "kolommen") + (rule.d > 0 ? " rechts" : " links"))} van ${naam(rule.other)}`];
    case "rowOffset":   return [stond, `${vet("precies " + meer(Math.abs(rule.d), "rij", "rijen") + (rule.d > 0 ? " lager" : " hoger"))} dan ${naam(rule.other)}`];
    default:            return ["", `(onbekende regel: ${rule.type})`];
  }
}

// html = true: sleutelwoorden vet voor de browser
export function clueText(person, puzzle, { html = false } = {}) {
  P = puzzle;
  const rules = person.rules ?? [];
  if (!rules.length) return opmaak(person.kind === "victim"
    ? `Het slachtoffer, een ${vet(soortNaam(raceOf(person)))}. Lag ${vet("alleen")} met de ${vet("moordenaar")} in een kamer.`
    : "Geen aanwijzing.", html);
  const delen = rules.map(r => regelTekst(r, person, puzzle));
  // zelfde werkwoord als het vorige stukje? dan weglaten: "stond naast X en naast Y"
  const zin = delen.map(([ww, rest], i) => (i > 0 && ww === delen[i - 1][0]) ? rest : `${ww} ${rest}`.trim());
  return opmaak(`${person.name} ${lijst(zin)}.`, html);
}

export function factText(fact, puzzle, { html = false } = {}) {
  P = puzzle;
  const kamer = fact.room ? kamerZin(puzzle, fact.room) : "";
  let t;
  switch (fact.type) {
    case "roomEmpty":    t = `Er was ${vet("niemand")} ${kamer}.`; break;
    case "noKindInRoom": t = `Er was ${vet("geen enkele " + soortNaam(fact.kind))} ${kamer}.`; break;
    case "roomCount":    t = `${hoofdletter(kamer)} ${vet(fact.count === 1 ? "was precies 1 persoon" : `waren precies ${fact.count} personen`)}.`; break;
    case "kindOn": {
      const soort = soortNaam(fact.kind);
      const ww = opWerkwoord(fact.object), vz = voorzetsel(fact.object);
      const mv = { stond: "stonden", zat: "zaten", lag: "lagen" }[ww];
      t = fact.count === 0 ? `${vet("Geen enkele " + soort)} ${ww} ${vz} ${metLidwoord(fact.object)}.`
        : fact.count === 1 ? `${vet("Precies 1 " + soort)} ${ww} ${vz} ${metLidwoord(fact.object)}.`
        : `${vet(`Precies ${fact.count} ${soortMeervoud(fact.kind)}`)} ${mv} ${vz} ${metLidwoord(fact.object)}.`;
      break;
    }
    case "kindsApart": { const [a, b] = kindsOf(puzzle);
                         t = `${vet("Geen enkele " + soortNaam(a))} was in een kamer met een ${vet(soortNaam(b))}.`; break; }
    case "colEmpty":     t = `In de ${vet(kolomNaam(fact.col, colsOf(puzzle)))} stond ${vet("niemand")}.`; break;
    case "emptyRooms":   t = `Er ${fact.count === 1 ? "was" : "waren"} ${vet(`precies ${fact.count} lege ${fact.count === 1 ? "kamer" : "kamers"}`)}.`; break;
    default:             t = `(onbekend feit: ${fact.type})`;
  }
  return opmaak(t, html);
}
