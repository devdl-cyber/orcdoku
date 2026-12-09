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
3. Alle regels (aanwijzingen) en feiten kloppen. "Naast" = boven/onder/links/rechts (niet diagonaal),
   en **alleen binnen dezelfde kamer: nooit door een muur** (`neighbours()` in solver.js filtert op kamer).
4. De moordenaar is de **enige verdachte** die in dezelfde kamer als het slachtoffer staat.
   Twee personen staan nooit pal naast elkaar (andere rij én kolom), alleen diagonaal.

## Vaste ontwerpregels van de gebruiker (niet onderhandelbaar)
- **Originele namen**, niets uit Warcraft of andere games. **Beginletters A, B, C, ... zonder gaten**
  (wens van de gebruiker: zo zie je meteen wie nog niet op het bord staat; je kiest iemand met die toets).
  De verdachten krijgen A t/m de voorlaatste letter, het **slachtoffer de laatste** (9 personen: A-H + I).
  Meng orcs en humans over de letters en laat de moordenaar niet altijd op dezelfde letter vallen. `id` =
  naam in kleine letters. Namen in het verhaal (`story`) horen bij dezelfde personen.
- **Maximaal 8 soorten voorwerpen** per zaak (een soort mag vaak voorkomen). Tapijten tellen niet mee.
- **Voorwerpen moeten in één oogopslag te onderscheiden zijn**: geen twee soorten met dezelfde vorm of kleur
  in één zaak. In zaak 3 verwarden spelers `vuurpot` en `kandelaar` (allebei een staander met vlammetjes).
  Andere risicoparen: barrel/moerasvat/sneeuwvat, krat/kist/zandkist, visnet/fuik, de vele stoelen/banken/bedden,
  palissade/hek, de verschillende tenten. Kies per zaak liefst voorwerpen met een andere vorm (dier, gebouw,
  plant, meubel, vuur, water...). Bekijk de legende op de screenshot en vraag je af: herken ik elk icoon op het bord?
- **Aanwijzingen zijn eenvoudig en letterlijk.** Je schrijft geen aanwijzingstekst: `js/clues.js` maakt
  die automatisch uit de regels. Sfeer hoort alleen in `story`. Geen `clue`/`text`-velden in de JSON.
- **Alle verdachten moeten altijd zichtbaar zijn** (linkerpaneel zonder scrollen). Tot 9 personen: gewone kaarten
  (3x3). 10-12 personen (borden 10x10 t/m 12x12): game.js zet `.people.many` -> compacte kaarten (3x4, naam en
  soort op één regel). Getest tot 12 personen op 1280x650; meer dan 12 wordt te krap.
- **Eén stijl per zaak**: cartoon-voorwerpen (blad 1) niet mengen met pixel-art (blad 2/3) - zie hieronder.
- Paden: gebruik stenen vloeren als pad (`kassei`, `grijssteen`, `donkersteen`), niet `aardepad`.

## Snelle weg: de generator (aanbevolen)
`tools/generate.mjs` doet het puzzelwerk automatisch. Jij (Claude) schrijft alleen het **recept** in
`puzzles/specs/zaak-XXX.json` - het creatieve deel: thema, titel, verhaal, kamers + vloeren, welke voorwerpen
hoeveel keer, tapijten en de personen (namen, soort, portret). Zie `puzzles/specs/zaak-004.json` als voorbeeld.
```
node tools/generate.mjs puzzles/specs/zaak-XXX.json --seed 1 --dry    # bekijken, niets schrijven
node tools/generate.mjs puzzles/specs/zaak-XXX.json --seed 1          # schrijft puzzles/zaak-XXX.json
```
- Recept zonder `layout` = generator ontwerpt zelf compacte kamers; mét `layout` (N strings) = vaste plattegrond.
- `objects`: `{ "cactus": 4, ... }` (max 8 soorten; ±2-4 per soort, totaal ± 2,5 x size). Ze worden verspreid.
  Moet een voorwerp in bepaalde kamers blijven (geen roeiboot in de wei, geen wilg in het meer)?
  `"roeiboot": { "count": 2, "rooms": ["M", "O"] }` - geef liefst 2+ kamers, anders verraadt "naast X" de kamer.
  Zie `puzzles/specs/zaak-009.json`. Een kamer vaker noemen = daar meer van: `"rooms": ["O", "O", "O", "K"]`
  zet 3 op 4 in O (kerkbanken vooral in het schip, een paar in het koor - zie zaak-010).
- **Laat het thema de aantallen bepalen** (wens van de gebruiker): geen vaste getallen. Wat de plek typeert,
  zet je er in overvloed: een bos -> heel veel bomen, een feestzaal -> heel veel stoelen, een herberg -> veel
  krukken en tafels. Dat oogt echter en geeft chaos: met 2-3 banken wijst "op een bank" of "de enige orc op een
  bank" bijna meteen de juiste bank aan, met 8 niet. Bijzaken mogen dan juist schaars blijven.
  Let op: veel BLOKKERENDE voorwerpen (bomen) maken het bord krapper - houd genoeg vrije vakjes per rij/kolom
  over, en verwacht dat meer seeds nodig zijn (r8 = te veel gokwerk).
- **Hooguit 3 delen per aanwijzing** (wens van de gebruiker, dec 2026: "naast A of B, ergens hoger dan X en in de
  6e of onderste rij" is vermoeiend). Elke regel telt 1 deel, een "of"-regel (rowIn, colIn, nextToAny) telt 2.
  De generator dwingt dit af (`MAX_PARTS`, in het recept aan te passen met `maxPartsPerPerson`; reden r11).
  Bij handwerk zelf nakijken.
- **"Of"-aanwijzingen moeten eerlijk zijn**: in "op een bank, in de bovenste of de 3e rij" moet in BEIDE rijen een
  bank kunnen. De generator keurt een "of" met een onmogelijke tak af (`deadOr`, reden r10 in `--why`).
  Bij het handmatig bijsturen: zelf nakijken.
- `rugs`: `{ "type": "rood", "room": "T", "w": 1, "h": 3 }` (generator zoekt een plek in die kamer) of vaste `r`/`c`.
- `difficulty`: makkelijk / gemiddeld / moeilijk (bepaalt startpunten, feiten en kruisregels).
- `victimLate` (standaard true): de **leukste puzzels plaatsen het slachtoffer als laatste of bijna laatste**
  (wens van de gebruiker). De generator simuleert een speler (`deductionOrder`) en aanvaardt alleen puzzels
  waarin het slachtoffer bij de laatste 2 zit of pas via "het slachtoffer ligt nooit alleen" te vinden is.
  Diezelfde simulatie eist dat bijna iedereen met gewone redeneringen te plaatsen is (makkelijk: alle op 1
  na, gemiddeld: op 2 na, moeilijk: op 3 na) - zo hoeft niemand te gokken. De uitvoer toont "Slachtoffer:
  als nr X van N" - kies seeds waar dat N of N-1 is.
- Vloeren hebben geen invloed op de puzzel: je kan ze achteraf aanpassen en met dezelfde seed opnieuw
  genereren. Kies vloeren die duidelijk verschillen (niet vier soorten groen gras naast elkaar).
- Kamers waar "in de" raar klinkt: `"prep": "op"` (op de Picknickplaats, op het Parcours) of `"bij"`.
- Probeer **meerdere seeds** (`--dry`) en kies de mooiste: liefst vooral positieve aanwijzingen, 1-2 feiten,
  geen persoon die alleen "niet naast ..." heeft. De generator begrenst "niet ..."-regels al
  (makkelijk 1, gemiddeld 2, moeilijk 3) en geeft iedereen behalve de moordenaar een positieve aanwijzing -
  de gebruiker vindt veel "niet naast"-hints onprettig. `--spoil` toont de oplossing (niet aan de gebruiker tonen).
  Kies **niet** gewoon de seed met de meeste orc/human-aanwijzingen: de gebruiker wil een **gezonde mix**
  (voorwerpen, kamers, rijen/kolommen, posities t.o.v. anderen, wat thema, af en toe een feit).
- Faalt hij ("geen geschikte puzzel")? Meer of andere voorwerpen, andere seed, of andere moeilijkheid.
  `--why` toont waarom pogingen afgewezen worden (r3 = geen opties meer, r5 = startpunten, r8 = te veel gokwerk,
  traag = de oplosser had meer dan `--steps` stappen nodig (standaard 100000, ±1 s) -> poging overgeslagen).
- Grote borden: de oplosser (MRV-backtracking, js/solver.js) is snel, het knelpunt is nu r8 (de kwaliteitseis).
  12x12 moeilijk: ±1 op 4 seeds lukt met `--tries 1500` (±5-15 min per seed). Draai 8-12 seeds **parallel**
  op de achtergrond (elk `--dry` naar een eigen bestand) en kies. Zet de seed-runs niet in de voorgrond.
- **Veel van één soort** (20 bomen) maakt "naast een boom" bijna nutteloos: de simulatie krijgt dan geen vat
  (r8:9 t/m r8:11 = zoveel verdachten open). Compenseer met **meer kamers** (7-8), **paden/tapijten** (tellen
  niet als voorwerpsoort) en de bomen **geconcentreerd** in een paar kamers. Zo lukte zaak 12 (12x12, 5 soorten).
- Generator (dec 2026): het inkorten schrapt alleen aanwijzingen als de puzzel oplosbaar blijft zonder gokken,
  en een bijna-geslaagde poging krijgt tot 3 extra ware aanwijzingen i.p.v. r8. `--why` toont `r8:N` (N open).
  Draai hooguit **4 seeds tegelijk** (`xargs -P 4`): 10 tegelijk liep op een tekort aan geheugen.
- Let op: sinds de nieuwe oplosser (dec 2026) geeft een oude seed een andere puzzel dan vroeger.
  Opgeslagen zaken veranderen niet; alleen opnieuw genereren met dezelfde seed wel.
- Daarna: id in `puzzles/index.json`, `node tools/check.mjs`, screenshot (stap 9 hieronder).
- Wil de gebruiker iets bijsturen ("die aanwijzing is te makkelijk"), pas dan het gegenereerde zaakbestand met
  de hand aan volgens de werkwijze hieronder, of genereer opnieuw met een andere seed.

## Brede borden (bv. 6x10, zaak 16)
Recept/zaak met `"size": 6, "cols": 10`: 6 rijen (= 6 personen), 10 kolommen. Regel: elke rij precies één persoon,
elke kolom **hooguit** één - er blijven `cols - size` kolommen leeg. Oplosser (`rowsOf`/`colsOf`, B.rows/B.cols),
generator, check.mjs, clues.js en het spel ondersteunen het. Het spel zet de afwijkende regel bovenaan bij de
feiten en past de Regels aan. Nieuw feit (alleen op brede borden): `colEmpty {col}` -> "In de tweede kolom stond
niemand." De simulatie gebruikt op een breed bord geen "verborgen enkeling" per kolom (een kolom mag leeg zijn).
Met 6 personen plaatst de simulatie vaak maar 2-4: kies liefst een seed met 1-2 `colEmpty`-feiten.

## Losse thema's (bv. "school")
Staan **los** van de gewone zaken (wens van de gebruiker): eigen map `puzzles/<thema>/` met eigen `index.json`
en recepten in `puzzles/<thema>/specs/`, spelen via `http://localhost:8080/?thema=school`.
- Recept/zaak krijgt `"theme": "school"`. Dan komt alles uit `assets/school/thema.json`: `voorwerpen`
  (naam/icon/walkable, afbeelding `assets/school/objects/`), `vloeren` (in `assets/school/floors/`; gewone
  vloeren zoals `gras` mogen ook), `groepen` (man/vrouw i.p.v. orc/human: `kind` van de verdachten,
  `race` van het slachtoffer) en `portretten` (avatar 0-23 op `assets/school/avatars.png` + groep).
- Generator schrijft naar `puzzles/school/<id>.json`. Controle: `node tools/check.mjs puzzles/school/<id>.json`
  (zonder pad controleert check.mjs alleen de gewone `puzzles/zaak-*`).
- School: alleen duobank, schoolbank en bureau zijn betreedbaar. Duobank/schoolbank lijken op elkaar: max één ervan.
- **Dief-variant** (promopuzzel "Wie heeft Pablo ontvoerd?", `puzzles/school/specs/promo-001.json`): `"thief": { "room": "A", "label": "ontvoerder" }`
  i.p.v. een slachtoffer. De dief = de ENIGE persoon in die kamer (oplosser dwingt precies 1 af). De generator geeft
  nooit "X was in het Archief", geen "naast X" voor voorwerpen die alleen in die kamer staan (Pablo) en geen feiten over die kamer, en wil de dief (bijna) als laatste te vinden.
  `"kindClues": false` = geen soort-aanwijzingen (alle personen `"kind": "leerling"`), `"avatarSheet": "leerlingen.png"`
  = leerlingenportretten (20 stuks, `assets/school/portraits/leerling-XX.png`; snijden: `tools/slice-leerlingen.ps1`).
  `examen` (icoon "examens") lijkt op `schrift`: niet samen gebruiken.

## Werkwijze (met de hand, of om een gegenereerde zaak bij te sturen)
1. **Thema en grootte** afspreken (bv. woestijn, 7x7, 7 personen = 1 slachtoffer + 6 verdachten).
   Volgende vrije nummer: kijk in `puzzles/index.json`.
2. **Plattegrond**: `layout` = N strings van N letters, elke letter = één kamer. 4-6 kamers, elke kamer
   aaneengesloten. Kamers krijgen een naam en een `floor` (zie lijst).
3. **Oplossing eerst ontwerpen**: kies voor rij 0..N-1 een kolom (een permutatie). Wijs personen toe.
   Zet het slachtoffer + precies één verdachte (de moordenaar) samen in één kamer; elke andere kamer mag
   meerdere verdachten hebben, maar niemand anders in de kamer van het slachtoffer.
4. **Voorwerpen plaatsen** (max 8 soorten): niet op oplossingsvakjes, behalve betreedbare (bank, steiger, ...).
   Genoeg blokkerende voorwerpen zodat aanwijzingen als "naast een X" iets uitsluiten.
   **Verspreid elke soort over meerdere kamers** (bv. vuurpotten in troonzaal, kerker én kamp). Staat een soort
   maar in één kamer, dan verraadt "naast een X" meteen de kamer en is de puzzel te makkelijk.
   Let op: "naast" telt NIET door een muur; een voorwerp net over de muur telt dus niet mee.
   **Tapijten en paden blijven leeg**: geen blokkerende voorwerpen erop (check.mjs keurt het af, de generator
   doet het al vanzelf). Betreedbare voorwerpen (bv. een troon aan het eind van een loper) mogen wel.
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
   Vermijd aanwijzingen die iemand op 1 vakje vastpinnen (kamer + voorwerp + kolom samen). Om een puzzel
   uniek te maken: liever een **feit** (`roomCount`, `noKindInRoom`) of een **kruisregel** tussen twee
   personen (`below`, `rightOf`, ...) dan nog een extra directe regel.
8. **Registreren**: id toevoegen aan `puzzles/index.json`. Alle afbeeldingen moeten bestaan
   (`assets/objects/<type>.png`, `assets/floors/<floor>.png`, `assets/rugs/<type>.png`).
9. **Visueel controleren** (de gebruiker draait `node tools/serve.mjs` op poort 8080):
   ```
   & "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --disable-gpu --hide-scrollbars `
     --user-data-dir=<scratchpad>\edge-profile --window-size=1600,900 --virtual-time-budget=4000 `
     --screenshot=<scratchpad>\zaak.png "http://localhost:8080/?zaak=zaak-XXX"
   ```
   Bekijk de screenshot (Read). Let op: passen alle personenkaarten zonder scrollen **en is elke aanwijzing
   volledig leesbaar** (niet afgeknipt) - test ook op `--window-size=1366,768` en `1280,650`, zeker als er
   3+ feiten of 8 soorten voorwerpen (lange legende rechts) zijn. Beide zijpanelen schalen mee met de
   schermhoogte (clamp(..vh..) in css/style.css) en mogen niet scrollen.
   Zijn kamernamen leesbaar, botsen voorwerpen niet visueel met elkaar?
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
    { "id": "naam", "name": "Naam", "kind": "victim | orc | human", "race": "orc | human (enkel victim)", "avatar": 12,
      "rules": [ { "type": "inRoom", "room": "A" }, { "type": "nextTo", "object": "cactus" } ] }
  ],
  "facts": [ { "type": "roomCount", "room": "A", "count": 2 } ]
}
```
r = rij (0 = boven), c = kolom (0 = links). Kamernamen verschijnen als "in de <naam>". Past dat niet, geef de
kamer `"article": "het"` en/of `"prep": "op"` (bv. "in het Orckamp", "op het Drilplein"). Vermijd namen die
rare zinnen geven ("in het Kampvuur" -> noem het "Vuurplaats"). Lees de teksten altijd na in stats.mjs.
Meervoudige voorwerpen ("naast boeien", "naast riet") staan in `ZONDER_EEN` in `js/clues.js`; vul aan als nodig.

Rivier-truc: een kamer van 1 kolom breed (bv. een rivier) bevat precies 1 persoon - die staat dan op een
betreedbaar voorwerp (brug). Zet het slachtoffer daar niet: er kan dan geen moordenaar bij staan.

### Regels (people[].rules)
| type | velden | tekst (automatisch) |
|---|---|---|
| inRoom / notInRoom | room | was (niet) in de Smidse |
| on / notOn | object | stond (niet) op een strobaal |
| nextTo / notNextTo | object | stond (niet) naast een koe |
| onRug / notOnRug | rug (optioneel) | stond op een rood tapijt / op een tapijt of pad |
| row / col | row / col | in de bovenste rij, in de 3e kolom van links, ... |
| sameRoom / notSameRoom | other (id) | was in dezelfde kamer als X |
| above / below / leftOf / rightOf | other (id) | stond ergens hoger/lager/links/rechts dan X (in een hogere rij ...) - betekent niet "direct ernaast" |
| alone / notAlone | - | was (niet) alleen in een kamer |
| rowIn / colIn | rows / cols (lijst) | stond in de bovenste rij of de onderste rij / eerste kolom of laatste kolom |
| nextToAny | objects (lijst) | stond naast een A of een B |
| corner | - | stond in een hoek van de kamer (muur/rand aan 2 aangrenzende kanten) |
| colOffset / rowOffset | other, d (+/-) | stond precies 2 kolommen rechts van X / precies 1 rij hoger dan X |
| withKind / notWithKind | kind | was in een kamer met een orc / zonder humans (eigen soort: "met nog een orc") |
| onlyKind | - | was de enige orc (of human) in de kamer - soort = die van de persoon zelf |
| onlyOn | object, kind (optioneel) | was de enige orc op een kruk / zonder kind: de enige op een bloedplas (hele bord) |

Feit extra: `emptyRooms {count}` -> "Er was precies 1 lege kamer."
Feiten met orcs/humans: `kindOn {kind, object, count}` -> "Precies 1 orc stond op een bierplas." / "Geen enkele
human stond op een kruk." · `kindsApart` -> "Geen enkele orc was in een kamer met een human."

**Thema-aanwijzingen** (wens van de gebruiker: het orc/human-thema meer gebruiken): onlyOn, onlyKind, withKind,
notWithKind, kindOn, kindsApart. De generator geeft ze voorrang (`themeBias` in het recept, standaard 3), telt
ze niet mee voor de limiet op kruisregels en schrapt ze als laatste bij het inkorten. Ze werken het best met
**betreedbare voorwerpen** in de zaak (krukken, bedden, plassen): neem er liefst 1-2 soorten bij, 2-3 keer elk.
Het slachtoffer (kind "victim") heeft ook een ras: `"race": "orc"|"human"` (zonder veld: afgeleid van het
portret, kolommen 0-2 = orc). Het **telt mee** in alle orc/human-aanwijzingen ("de enige human op een bank" sluit
ook een human slachtoffer op een bank uit) en het spel toont "Slachtoffer · Human". Zie `raceOf` in `js/solver.js`.
Sleutelwoorden worden automatisch **vet** in het spel (clueText/factText met `{ html: true }`).

Het slachtoffer "lag" i.p.v. "stond". Op zitplaatsen "zat", op bedden "lag" (afgeleid uit de naam in `js/clues.js`: ZIT/LIG; in een thema expliciet met "houding": "zit"|"lig" en eventueel "voorzetsel": "aan" - "zat aan een bureau"). Nieuwe zitplaats met een naam zonder stoel/bank/troon/kruk/...? Voeg hem toe aan ZIT. Nieuwe regelsoort nodig? Dan in `js/solver.js` (unaryOk of fullOk),
in `js/clues.js` (tekst) en in `tools/stats.mjs` (unary) toevoegen.

### Feiten (facts)
`roomEmpty {room}` · `noKindInRoom {room, kind}` · `roomCount {room, count}` - tekst komt ook automatisch.

## Wat er beschikbaar is
- **Voorwerpen**: `OBJECTS` in `js/solver.js` (naam + betreedbaar). Afbeelding `assets/objects/<key>.png`.
  - Blad 1, **cartoon** (zaak 1): catapult, strobaal*, koe, wapenrek, smidsoven, aambeeld, tapijt*, barrel,
    hooikar, orc-/humanbanier, tent, kampvuur, waterput, kist, krat, palissade, muur, wachttoren, orchut,
    huisje, droogrek, zuil, totem, bank*, bed*, orcbed*, schatkist, houtstapel, graanzak, emmer, voerbak,
    ketel, bakoven, hakblok, ladder*, kookvuur, haard, deur, hek.
  - **Alles is cartoon.** De gebruiker vond pixel-art te donker; die is verwijderd (nog in Git-commit 829af34).
    Nieuwe bladen alleen in cartoonstijl. Bronbladen staan in `assets/cartoon/`.
  - Blad 2, **moeras** (`moeras.webp`): waterlelie (vijvertje), steiger*, roeiboot, steltenhut, uitkijkpost,
    moeraspalissade, treurwilg, dodeboom, mosrotsen, riet, moerasbrug*, runensteen, ruine, spiraalsteen,
    lantaarnpaal, kooi, orctent, schedelpaal, schedel, geraamte, moeraskist, moeraspot, moerasvat, moeraskrat,
    visnet, fuik, moeraswegwijzer, mosstronk, kookpot, visrek, moerasgras, paddenstoelen, gifpaddenstoel,
    heksenketel, moerasschild, schedelvaandel.
  - Blad 3, **woestijn** (`woestijn.webp`): streeptent, kameel, zandboog, palmboom, zandtoren, marktkraam,
    kleed*, cactus, zandduin, oase, woestijnput, kruik, zandkrat, huifkar, zandruine, stierenschedel, zandkist,
    vuurpot, sfinx, zandzuil, obelisk, agave, schorpioen, slang, hagedis, zandgeraamte, amfoor, perkament,
    zandhek, zonnevaandel, leemoven, woestijnvuur, vleesrek, zonnedoek, waterbak, strohut, kruikje,
    vuuraltaar, zandmuurtje, stenenhoop, wagenwiel, woestijnstruik, zandkeien, tapijtrol, nomadentent, zandladder.
  - Blad 4, **sneeuw** (`sneeuw.webp`): sneeuwspar, sneeuwden, iglo, slee, sneeuwtent, sneeuwtoren, blokhut,
    sneeuwvaandel, ijskristal, sneeuwrots, sneeuwhoop, ijsvijver, ijsrune, ijsboog, ijsbrug*, sneeuwpalissade,
    sneeuwvuur, sneeuwkookpot, sneeuwkar, sneeuwzak, sneeuwkist, ijsvaandel, ijsschedelpaal, sneeuwpop,
    rendier, wolf, ijsbeer, sneeuwuil, sneeuwvat, sneeuwkrat, bontrek, sneeuwvisrek, ijspaddenstoel, sneeuwhek,
    sneeuwschedel, sparrenbosje, sneeuwboot, runenrots, runenzuil, sneeuwlantaarn, ijsgrot, sneeuwbult,
    sneeuwbank*, sneeuwpaal, ijspunten, ijspegels, sneeuwschutting, bivak.
  - Blad 5, **bergen** (`bergen.webp`): bergtop, berg, bergmijn, bergspar, berghut, bergtoren, touwbrug*,
    bergrune, waterval, mijnstelling, mijnkar, mijntunnel, bergwegwijzer, bergvaandel, bergvuur, bergkookpot,
    bergtent, bergvat, bergkrat, bergkist, brandhout, bijlstronk, bergaambeeld, bergoven, berggeit, steenbok,
    beer, bergwolf, sneeuwluipaard, marmot, klimtouw, houweel, klimgerei, bergladder, bergrots,
    steenmannetje, bergslee, bergpaal, rotsboog, kapelletje.
  - Blad 6, **meubels** (`meubels.webp`, goed voor kasteel/herberg/binnen): stoel*, bontstoel*, orctroon*,
    troon*, vaandelstoel*, steentroon*, schedelstoel*, leunstoel*, zitbank*, bontbank*, steenbank*, orcbank*,
    sofa*, blauwbed*, groenbed*, bontbed*, beenderbed*, ridderbed*, rondetafel, orctafel, feesttafel, kruk*,
    voetbank*, kleedkruk*, bijzettafel, steentafel, kast, voorraadrek, boekenkast, kamerkist, orckast,
    kamerscherm, kandelaar, vloerkleed*.
  - Blad 7, **plassen** (`plassen.png`, origineel `assets/puddles.png` had een ingebakken dambord), **alle
    betreedbaar** - ideaal voor "stond op een bloedplas" en "de enige orc op een ...": waterplas, modderplas,
    slijmplas, runenplas, bloedplas, olieplas, moerasplas, lavaplas, ijsplas, sneeuwplas, gifplas, lichtbron,
    teerplas, bierplas, maanbron, schaduwplas. Lijken op elkaar (max 1 per groepje in een zaak):
    slijmplas/gifplas, waterplas/maanbron/ijsplas, runenplas/schaduwplas, teerplas/olieplas.
  - **Zitplaatsen: gebruik liefst blad 8-12** (wens van de gebruiker, dec 2026), niet de stoelen/banken van
    blad 6. Kies het blad dat bij het thema past. Alle zitplaatsen zijn betreedbaar - ideaal voor "stond op een
    ..." en "de enige orc op een ...".
  - Blad 8, **zitmoeras** (`zitmoeras.png`, bos/moeras): mosstoel, takkenstoel, boomstronk, rietbank, mosbankje,
    mostroon, holestam, mospoef, rietzetel, mosbank, boogstoel, riettroon, plankstoel.
  - Blad 9, **zitwoestijn** (`zitwoestijn.png`, woestijn/nomaden/markt): lederkruk, zitkussen, rietkruk, divan,
    woestijntroon, kussenbank, nomadenstoel, poef, vouwstoel, sultansbank, vlechtkruk.
  - Blad 10, **zitsteen** (`zitsteen.png`, orcs/bergen/burcht): steenzetel, beslagstoel, steenkruk, plankbank,
    ijzerstoel, runentroon, zitsteen, hangmat, kortebank, vachtstoel, stamkruk, rotszetel.
  - Blad 11, **zitsneeuw** (`zitsneeuw.png`): sneeuwstoel, ijskruk, geweistoel, vachtzetel, winterbank, ijstroon,
    arrenslee, bontzetel, ijsstronk, bontpoef.
  - Blad 12, **zitkasteel** (`zitkasteel.png`, kasteel/herberg/feestzaal): koningstroon, houtstoel, blauwstoel,
    roodstoel, rondekruk, blauwtroon, roodzetel, blauwsofa, houtbank, roodpoef, roodbankje, hartstoel,
    kinderstoel, blauweetstoel, spitsstoel, spijlstoel, roodeetstoel, blauwstoeltje, klaverstoel, keukenstoel.
    Lijken op elkaar (max 1 per groepje): blauwstoel/blauweetstoel/blauwstoeltje, roodstoel/spitsstoel/
    roodeetstoel, houtstoel/spijlstoel/keukenstoel, hartstoel/klaverstoel.
  - Blad 13, **kasteel** (`kasteel.png`, interieur): schouw, troonzetel*, langetafel, blauwetroonzetel*, harnas,
    wapenschild, boekenrek, schrijftafel, kroonluchter, fakkel, schilderij, wandtapijt, leeuwenvaandel,
    wenteltrap, glasraam, kasteeldeur, rondkleed*, beslagkist, ton, kandelaber, wijntafel, vaas, sokkel,
    boekenstapel. Lijken op elkaar: troonzetel/koningstroon, blauwetroonzetel/blauwtroon, boekenrek/boekenkast,
    kandelaber/kandelaar, ton/barrel, beslagkist/kist.
  - `*` = betreedbaar (zitten/liggen/staan op). Alles zonder afbeelding bestaat niet; controleer met `Test-Path`.
  - Nieuw blad met een **egale donkergrijze achtergrond** (niet doorzichtig, zoals blad 8-13)? Eerst
    `pwsh tools/key-bg.ps1 -Sheet assets/<bron>.png -Out assets/cartoon/<naam>.png -Shadow 12 -Holes 150`
    (achtergrond + schaduw weg, zwarte omlijning blijft, ingesloten achtergrond tussen takken/kettingen ook weg),
    dan snijden zoals hieronder. Niet `-BlackBg`: dat eet de zwarte omlijning op.
  - Nieuw cartoonblad met elkaar rakende iconen? Snij met
    `-AlphaMin 200 -Near 8 -MinArea 500 -Fragment 3000 -Pad 5` en controleer het aantal; maak een
    contactblad met namen (zie hoe blad 2-6 gecontroleerd werden) voor je ze registreert.
    Daarna altijd **kruimels opruimen** (stukjes van buur-iconen aan de rand):
    `pwsh tools/clean-icons.ps1 -Folder <map> -DryRun`, nakijken (voor/na), dan zonder `-DryRun`.
- **Vloeren** (`assets/floors/`): gras, hooggras, grasveld, grasrand, zandpad, aarde, donkereaarde,
  steenaarde, wortelgrond, zand, rodeaarde, duinen, droogtebodem, gloeirots, zwarterots, sneeuw, vuilesneeuw,
  ijs, ijsvlak, bevrorenijs, ondiepwater, diepwater, moeraswater, lelievijver, mosgrond, strand, kustlijn,
  kassei, moskassei, gebarstensteen, siertegel, siertegel2, planken, mosplanken, donkereplanken, plank-steen,
  graspad, padgras, strandgolf, sneeuwwater, sneeuwkassei, mostegels, hout-steen, lava, steengrond, mos, stro,
  bosgrond, grind, paarsgrind, droogzand, ijssteen, blauwsteen, leisteen.
- **Zachte vloeren** (`assets/floors-zacht/`, ±100 tegels, mag sinds dec 2026 gewoon gebruikt worden - liefst
  voor nieuwe zaken): `"floor": "zacht/<naam>"`, bv. `zacht/sterrensteen`, `zacht/kristal`, `zacht/jadesteen`,
  `zacht/terracotta`, `zacht/lichtgras`, `zacht/oudesteen`, `zacht/planken` (zaak 13). Overzicht: de
  `overzicht-blad-*.png` daar, of alle namen met `ls assets/floors-zacht`. Let op: donkere tegels (sterrensteen,
  runenhout, kristal) maken donkere iconen (runentroon) minder zichtbaar, en runenhout lijkt grijs naast steen.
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

## Inspiratie uit voorbeeldpuzzels (map `voorbeelden/`, lokaal, niet in Git)
De gebruiker legde screenshots van een ander spel als inspiratie. Alleen de *ideeën* gebruiken, nooit
hun puzzels, namen of teksten overnemen. Wat opviel:
- **Het slachtoffer heeft meestal géén eigen aanwijzing**: alleen "alleen met de moordenaar". Zo wordt
  het vanzelf als laatste geplaatst. **Ondersteund**: generator-optie `victimNoClue` (standaard true).
  Andere personen verwijzen dan naar het slachtoffer ("ergens lager dan Theodric"); die regels tellen niet
  mee voor de limiet op kruisregels. Handgemaakte zaken 1-3 hebben nog een slachtofferaanwijzing
  (zonder zijn ze niet uniek).
- Ingebouwd uit de voorbeelden: of/of, hoek van de kamer, precieze afstand, orc/human in de kamer,
  "precies N lege kamers", vette sleutelwoorden. Nog niet: verborgen rol, iets op afstand
  ("twee rijen boven haar stond iemand naast..."), grote voorwerpen over meerdere vakjes.
- Oorspronkelijke ideeënlijst:
  - **exacte afstand**: "precies 1 kolom links van X", "precies 2 rijen boven X"
  - **of/of**: "in de eerste of laatste kolom", "naast een standbeeld óf naast puin"
  - **soort in kamer**: "alleen met een man", "in haar kamer zat een man op een stoel", "enige vrouw in de kamer"
    (bij ons: orc/human)
  - **hoek van de kamer**, "aan de rand van het bord"
  - **iets op afstand**: "twee rijen boven haar stond iemand naast een standbeeld"
  - **kolom niet naast die van X**
  - feiten over het geheel: "er was precies één lege kamer"
  - **verborgen rol** (bv. een spion/bandiet onder de verdachten, die niet de moordenaar hoeft te zijn)
- Plattegrond: onregelmatige vormen (een ring rond een lege binnenplaats), grote voorwerpen over
  meerdere vakjes (tafel van 3 breed, kar), veel zitplaatsen zodat "zat op een stoel" iets betekent.
- Opmaak: sleutelwoorden in de aanwijzing **vet** (beside, not, alone, kamer).

## Valkuilen
- Bewerk meerregelige code met de Edit-tool, niet met PowerShell `.Replace()`-paren: daar ging eerder
  stilletjes de helft van een vervanging verloren.
- `check.mjs` faalt als de beginletters niet A, B, C, ... zijn (slachtoffer laatst), >8 soorten voorwerpen, foute tapijten - lees de melding.
- Na het wijzigen van voorwerpen kan een zaak ineens meerdere oplossingen hebben: altijd opnieuw checken.
