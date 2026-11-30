// Orcdoku - aanwijzingen en feiten als gewone tekst, automatisch gemaakt uit de regels.
// Zo zegt de tekst altijd precies wat de oplosser controleert.
import { OBJECTS, RUGS } from "./solver.js";

const KIND = { orc: "orc", human: "human" };

// voorwerpen zonder "een" ervoor (meervoud of stofnaam)
const ZONDER_EEN = new Set(["mosrotsen", "riet", "paddenstoelen", "sledehonden",
  "boeien", "sleutels", "borstels", "teugels", "slalompalen",
  "waterlelie", "zandkeien", "perkament", "ijspunten", "ijspegels", "klimgerei", "brandhout", "moerasgras"]);
const metLidwoord = (t) => (ZONDER_EEN.has(t) ? "" : "een ") + (OBJECTS[t]?.name ?? t);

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

// Eén regel -> [werkwoord, rest van de zin] (zonder de naam).
function regelTekst(rule, person, puzzle) {
  const stond = person.kind === "victim" ? "lag" : "stond";
  const obj = metLidwoord;
  const kamer = (id) => kamerZin(puzzle, id);
  const naam = (id) => puzzle.people.find(p => p.id === id)?.name ?? id;
  switch (rule.type) {
    case "inRoom":      return ["was", kamer(rule.room)];
    case "notInRoom":   return ["was", `niet ${kamer(rule.room)}`];
    case "on":          return [stond, `op ${obj(rule.object)}`];
    case "notOn":       return [stond, `niet op ${obj(rule.object)}`];
    case "onRug":       return [stond, rule.rug ? `op een ${RUGS[rule.rug]?.name ?? rule.rug}` : `op een tapijt of pad`];
    case "notOnRug":    return [stond, rule.rug ? `niet op een ${RUGS[rule.rug]?.name ?? rule.rug}` : `niet op een tapijt of pad`];
    case "nextTo":      return [stond, `naast ${obj(rule.object)}`];
    case "notNextTo":   return [stond, `niet naast ${obj(rule.object)}`];
    case "row":         return [stond, `${rijTekst(rule.row, puzzle.size)}`];
    case "col":         return [stond, `${kolomTekst(rule.col, puzzle.size)}`];
    case "sameRoom":    return ["was", `in dezelfde kamer als ${naam(rule.other)}`];
    case "notSameRoom": return ["was", `niet in dezelfde kamer als ${naam(rule.other)}`];
    case "alone":       return ["was", `alleen in een kamer`];
    case "notAlone":    return ["was", `niet alleen in een kamer`];
    // "ergens hoger/lager": niet per se de rij/kolom er direct naast
    case "above":       return [stond, `ergens hoger dan ${naam(rule.other)}`];
    case "below":       return [stond, `ergens lager dan ${naam(rule.other)}`];
    case "leftOf":      return [stond, `ergens links van ${naam(rule.other)}`];
    case "rightOf":     return [stond, `ergens rechts van ${naam(rule.other)}`];
    default:            return ["", `(onbekende regel: ${rule.type})`];
  }
}

export function clueText(person, puzzle) {
  const rules = person.rules ?? [];
  if (!rules.length) return person.kind === "victim" ? "Het slachtoffer." : "Geen aanwijzing.";
  const delen = rules.map(r => regelTekst(r, person, puzzle));
  // zelfde werkwoord als het vorige stukje? dan weglaten: "stond naast X en naast Y"
  const zin = delen.map(([ww, rest], i) => (i > 0 && ww === delen[i - 1][0]) ? rest : `${ww} ${rest}`.trim());
  return `${person.name} ${lijst(zin)}.`;
}

export function factText(fact, puzzle) {
  const kamer = kamerZin(puzzle, fact.room);
  switch (fact.type) {
    case "roomEmpty":    return `Er was niemand ${kamer}.`;
    case "noKindInRoom": return `Er was geen enkele ${KIND[fact.kind] ?? fact.kind} ${kamer}.`;
    case "roomCount":    return `${hoofdletter(kamer)} ${fact.count === 1 ? "was precies 1 persoon" : `waren precies ${fact.count} personen`}.`;
    default:             return `(onbekend feit: ${fact.type})`;
  }
}
