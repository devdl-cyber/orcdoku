---
name: orcdoku-zaak
description: Maak of wijzig een Orcdoku-zaak (puzzels/zaak-XXX.json) - een moordpuzzel op een raster met orcs, humans, kamers, voorwerpen, vloeren en tapijten. Gebruik dit bij "maak zaak 3", "nieuwe puzzel/case", "pas zaak 2 aan", ander thema/grootte/aantal personen, of als een zaak niet uniek oplosbaar is.
---

# Een Orcdoku-zaak maken

Orcdoku is een eigen logische moordpuzzel (statische site, GitHub Pages). Een zaak is één JSON-bestand in
`puzzles/`. De oplosser (`js/solver.js`) berekent de oplossing; die staat nooit in het bestand.

## Spelregels (wat de oplosser afdwingt)
1. In elke rij en elke kolom staat precies één persoon (dus: aantal personen = grootte van het bord).
2. Niemand staat op een niet-betreedbaar voorwerp.
3. Alle regels (aanwijzingen) en feiten kloppen. "Naast" = boven/onder/links/rechts (niet diagonaal).
4. De moordenaar is de **enige verdachte** die in dezelfde kamer als het slachtoffer staat.
   Twee personen staan nooit pal naast elkaar (andere rij én kolom), alleen diagonaal.

## Vaste ontwerpregels van de gebruiker (niet onderhandelbaar)
- **Originele namen**, niets uit Warcraft of andere games. **Elke persoon een andere beginletter**
  (je kiest iemand met die toets).
- **Maximaal 8 soorten voorwerpen** per zaak (een soort mag vaak voorkomen). Tapijten tellen niet mee.
- **Aanwijzingen zijn eenvoudig en letterlijk.** Je schrijft geen aanwijzingstekst: `js/clues.js` maakt
  die automatisch uit de regels. Sfeer hoort alleen in `story`. Geen `clue`/`text`-velden in de JSON.
- **Alle verdachten moeten altijd zichtbaar zijn** (linkerpaneel zonder scrollen): houd het bij max 9 personen.
- **Eén stijl per zaak**: cartoon-voorwerpen (blad 1) niet mengen met pixel-art (blad 2/3) - zie hieronder.
- Paden: gebruik stenen vloeren als pad (`kassei`, `grijssteen`, `donkersteen`), niet `aardepad`.

## Werkwijze
1. **Thema en grootte** afspreken (bv. woestijn, 7x7, 7 personen = 1 slachtoffer + 6 verdachten).
   Volgende vrije nummer: kijk in `puzzles/index.json`.
2. **Plattegrond**: `layout` = N strings van N letters, elke letter = één kamer. 4-6 kamers, elke kamer
   aaneengesloten. Kamers krijgen een naam en een `floor` (zie lijst).
3. **Oplossing eerst ontwerpen**: kies voor rij 0..N-1 een kolom (een permutatie). Wijs personen toe.
   Zet het slachtoffer + precies één verdachte (de moordenaar) samen in één kamer; elke andere kamer mag
   meerdere verdachten hebben, maar niemand anders in de kamer van het slachtoffer.
4. **Voorwerpen plaatsen** (max 8 soorten): niet op oplossingsvakjes, behalve betreedbare (bank, steiger, ...).
   Genoeg blokkerende voorwerpen zodat aanwijzingen als "naast een X" iets uitsluiten.
5. **Regels per persoon** schrijven (zie formaat). De moordenaar krijgt een vage regel (bv. `notNextTo`).
6. **Controleren en bijsturen** tot het uniek is:
   ```
   node tools/check.mjs puzzles/zaak-XXX.json     # uniek? + ontwerpregels
   node tools/stats.mjs puzzles/zaak-XXX.json     # aanwijzingen als tekst, kandidaten, moordenaar
   ```
   Meer oplossingen? check.mjs toont ze: kijk welke personen verschuiven en maak precies die regel
   scherper (extra `inRoom`, `nextTo`, `row`/`col`, of een feit). Geen oplossing? Een regel spreekt de
   geplande oplossing tegen. Controleer na elke wijziging opnieuw - en dat de moordenaar nog klopt.
7. **Moeilijkheid** (uit stats.mjs, "kandidaten" = plekken op basis van alleen de eigen aanwijzing):
   - makkelijk: 3+ startpunten (1 kandidaat), weinig kruisregels
   - gemiddeld: ~2 startpunten, rest 2-9 kandidaten, 1 kruisregel (`below`/`sameRoom`...) of een feit
   - moeilijk: 0-1 startpunt, meer kruisregels en feiten
   Is het te makkelijk: maak directe regels vager (`on` -> `inRoom` + `nextTo`). Daarna opnieuw stap 6.
8. **Registreren**: id toevoegen aan `puzzles/index.json`. Alle afbeeldingen moeten bestaan
   (`assets/objects/<type>.png`, `assets/floors/<floor>.png`, `assets/rugs/<type>.png`).
9. **Visueel controleren** (de gebruiker draait `node tools/serve.mjs` op poort 8080):
   ```
   & "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --hide-scrollbars `
     --user-data-dir=<scratchpad>\edge-profile --window-size=1600,900 --virtual-time-budget=4000 `
     --screenshot=<scratchpad>\zaak.png "http://localhost:8080/?zaak=zaak-XXX"
   ```
   Bekijk de screenshot (Read). Let op: passen alle personenkaarten zonder scrollen, zijn kamernamen
   leesbaar, botsen voorwerpen niet visueel met elkaar.
10. Niet committen tot de gebruiker "commit en push" zegt. Verklap de moordenaar niet in je antwoord
    (de gebruiker wil zelf testen) tenzij gevraagd.

## Bestandsformaat
```json
{
  "id": "zaak-003",
  "title": "Korte titel",
  "difficulty": "makkelijk | gemiddeld | moeilijk",
  "story": "2-4 zinnen sfeer. Wie is het slachtoffer, wat gebeurde er? Geen hints die niet in de regels staan.",
  "size": 7,
  "rooms": { "A": { "name": "Kamernaam", "floor": "zand" } },
  "layout": ["AAABBBB", "..."],
  "objects": [ { "type": "cactus", "r": 0, "c": 3 } ],
  "rugs":    [ { "type": "rood", "r": 1, "c": 3, "w": 2, "h": 1 } ],
  "people": [
    { "id": "naam", "name": "Naam", "kind": "victim | orc | human", "avatar": 12,
      "rules": [ { "type": "inRoom", "room": "A" }, { "type": "nextTo", "object": "cactus" } ] }
  ],
  "facts": [ { "type": "roomCount", "room": "A", "count": 2 } ]
}
```
r = rij (0 = boven), c = kolom (0 = links). Kamernamen worden gebruikt als "in de <naam>": kies namen die
daarin passen (Smidse, Troonzaal, Moerasplas).

### Regels (people[].rules)
| type | velden | tekst (automatisch) |
|---|---|---|
| inRoom / notInRoom | room | was (niet) in de Smidse |
| on / notOn | object | stond (niet) op een strobaal |
| nextTo / notNextTo | object | stond (niet) naast een koe |
| onRug / notOnRug | rug (optioneel) | stond op een rood tapijt / op een tapijt of pad |
| row / col | row / col | in de bovenste rij, in de 3e kolom van links, ... |
| sameRoom / notSameRoom | other (id) | was in dezelfde kamer als X |
| above / below / leftOf / rightOf | other (id) | stond in een rij hoger/lager, kolom links/rechts van X |
| alone / notAlone | - | was (niet) alleen in een kamer |

Het slachtoffer "lag" i.p.v. "stond". Nieuwe regelsoort nodig? Dan in `js/solver.js` (unaryOk of fullOk),
in `js/clues.js` (tekst) en in `tools/stats.mjs` (unary) toevoegen.

### Feiten (facts)
`roomEmpty {room}` · `noKindInRoom {room, kind}` · `roomCount {room, count}` - tekst komt ook automatisch.

## Wat er beschikbaar is
- **Voorwerpen**: `OBJECTS` in `js/solver.js` (naam + betreedbaar). Afbeelding `assets/objects/<key>.png`.
  - Blad 1, **cartoon** (zaak 1): catapult, strobaal*, koe, wapenrek, smidsoven, aambeeld, tapijt*, barrel,
    hooikar, orc-/humanbanier, tent, kampvuur, waterput, kist, krat, palissade, muur, wachttoren, orchut,
    huisje, droogrek, zuil, totem, bank*, bed*, orcbed*, schatkist, houtstapel, graanzak, emmer, voerbak,
    ketel, bakoven, hakblok, ladder*, kookvuur, haard, deur, hek.
  - Blad 2 en 3, **pixel-art** (zaak 2), per thema: moeras, woestijn, sneeuw, elfen, humans, orcs
    (zie de commentaarkoppen in OBJECTS). Betreedbaar o.a.: steiger, touwbrug, ijsbrug, elfentroon, beenderbank.
  - `*` = betreedbaar. Alles zonder afbeelding bestaat niet; controleer met `Test-Path`.
- **Vloeren** (`assets/floors/`): gras, hooggras, grasveld, grasrand, zandpad, aarde, donkereaarde,
  steenaarde, wortelgrond, zand, rodeaarde, duinen, droogtebodem, gloeirots, zwarterots, sneeuw, vuilesneeuw,
  ijs, ijsvlak, bevrorenijs, ondiepwater, diepwater, moeraswater, lelievijver, mosgrond, strand, kustlijn,
  kassei, moskassei, gebarstensteen, siertegel, siertegel2, planken, mosplanken, donkereplanken, plank-steen,
  graspad, padgras, strandgolf, sneeuwwater, sneeuwkassei, mostegels, hout-steen, lava, steengrond, mos, stro,
  bosgrond, grind, paarsgrind, droogzand, ijssteen, blauwsteen, leisteen.
- **Tapijten/paden** (`RUGS` in solver.js): rugs met een **egaal midden** zien er het best uit
  (rood, blauw, groen, paars, vacht, vlechtwerk, stenen vloeren). Rugs met een motief in het midden
  (koningsrood, runenpaars, schaak*) herhalen dat motief op grote tapijten. Bronafbeeldingen zijn klein:
  houd tapijten bij 1-3 vakjes breed.
- **Portretten** (`avatar` 0-23, `assets/avatars.webp`, 6 kolommen x 4 rijen):
  - orcs: 0 kaal, 1 knot, 2 schouderstuk, 6 hoorns, 7 knot, 8 helm met vacht, 12 hanenkam, 13 litteken,
    14 kaal, 18 neushelm, 19 knot + tandenketting, 20 stekelschouder
  - humans: 3 bruin haar, 4 blond + mantel, 5 baard, 9 baard + vest, 10 helm, 11 lang haar,
    15 rood haar + rode mantel, 16 knot, 17 blond + harnas, 21 krullen + mantel, 22 witte kap, 23 tovenaarshoed
  - het slachtoffer gebruikt ook een human-portret (paarse rand).
  Gebruik binnen één zaak geen portret twee keer; varieer liefst t.o.v. eerdere zaken.

## Valkuilen
- Bewerk meerregelige code met de Edit-tool, niet met PowerShell `.Replace()`-paren: daar ging eerder
  stilletjes de helft van een vervanging verloren.
- `check.mjs` faalt bij dubbele beginletters, >8 soorten voorwerpen, foute tapijten - lees de melding.
- Na het wijzigen van voorwerpen kan een zaak ineens meerdere oplossingen hebben: altijd opnieuw checken.
