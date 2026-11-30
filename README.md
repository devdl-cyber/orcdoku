# Orcdoku

Een logische moordpuzzel in een fantasywereld. Orcs en humans zouden vrede sluiten,
maar de gezant is dood. Plaats alle personen op de plattegrond en ontmasker de moordenaar.

## Regels
1. In elke rij en elke kolom staat precies één persoon.
2. Niemand staat op een niet-betreedbaar voorwerp (catapult, koe, barrel...). Een tapijt, strobaal of bank mag wel.
3. Alle aanwijzingen en feiten kloppen. "Naast" = direct erboven, eronder, links of rechts, in dezelfde kamer (nooit door een muur).
4. De moordenaar is de enige verdachte die alleen met het slachtoffer in een kamer was.

## Lokaal spelen
```
node tools/serve.mjs
```
Open daarna http://localhost:8080

## Een puzzel controleren
```
node tools/check.mjs
```
Elke puzzel moet precies één oplossing hebben, en voldoen aan de ontwerpregels
(verschillende beginletters, max 8 soorten voorwerpen, geldige tapijten).

Overzicht van één zaak (aanwijzingen, oplossing, moeilijkheid):
```
node tools/stats.mjs puzzles/zaak-002.json
```

## Een nieuwe zaak maken
Met Claude Code in deze map: vraag bv. *"maak zaak 5, sneeuwthema, 7×7"*.
De werkwijze staat in `.claude/skills/orcdoku-zaak/SKILL.md`.

Of met de generator: schrijf een recept in `puzzles/specs/` (zie `zaak-004.json`) en draai
```
node tools/generate.mjs puzzles/specs/zaak-004.json --seed 3 --dry   # bekijken
node tools/generate.mjs puzzles/specs/zaak-004.json --seed 3         # wegschrijven
```
De generator ontwerpt de plattegrond, de oplossing, verspreidt de voorwerpen en zoekt aanwijzingen
tot er precies één oplossing is. Zelfde seed = zelfde puzzel.

## Mappen
| Map | Inhoud |
|---|---|
| `index.html`, `css/`, `js/game.js` | de website |
| `js/solver.js` | regels, voorwerpen, tapijten + oplosser (browser én Node) |
| `js/clues.js` | maakt de aanwijzingen als gewone tekst uit de regels |
| `puzzles/` | de zaken als JSON, `index.json` = lijst |
| `assets/` | portretten, voorwerpen, vloeren, tapijten (+ de originele bladen) |
| `tools/` | controle, overzicht, lokale webserver, icoonblad-snijder |
| `.claude/skills/` | werkwijze voor Claude Code om zaken te maken |
