# Thema "school"

Losse set, voorlopig **niet** gekoppeld aan de gewone zaken (niet in `js/solver.js`).

| Map / bestand | Inhoud |
|---|---|
| `objects/` | 21 voorwerpen, doorzichtig: duobank, schoolbank, bureau, digibord, boekenkast, wereldbol, boeken, rugzak, laptop, tablet, muis, beamer, koptelefoon, laptopkar, etui, liniaal, schaar, rekenmachine, schrift, koffiebeker, kluisjes |
| `floors/` | 24 effen pastel vloertegels (zonder rand): lichtblauw, mintgroen, creme, roze, zalm, geel, vanille, lila, zand, ijsblauw, lichtgroen, lavendel, perzik, pistache, hemelsblauw, botergeel, abrikoos, grijsblauw, sering, mais, salie, blos, taupe, babyblauw |
| `portraits/` | 24 leerkrachten zonder gezicht, los (`leerkracht-01` t/m `-24`, rij per rij) |
| `avatars.png` | dezelfde 24 leerkrachten als gelijkmatig 6×4-blad (256 px per vak), zelfde opbouw als `assets/avatars.webp` |
| `thema.json` | themagegevens: de twee groepen zijn **man** en **vrouw** (in plaats van orc en human), en per portret staat bij welke groep het hoort (11 mannen, 13 vrouwen); en per voorwerp of het betreedbaar is (alleen duobank, schoolbank en bureau) |
| `bladen/` | de originele bladen (`*-origineel.png`) en de versies met doorzichtige achtergrond |

## Opnieuw maken
```
pwsh tools/key-bg.ps1 -Sheet assets/school/bladen/voorwerpen-origineel.png -Out assets/school/bladen/voorwerpen.png -Tol 14 -Shadow 150
pwsh tools/slice-objects.ps1 -Sheet assets/school/bladen/voorwerpen.png -OutDir assets/school/objects -Near 6 -Fragment 3000 -Names duobank,schoolbank,...
pwsh tools/key-bg.ps1 -Sheet assets/school/bladen/leerkrachten-origineel.png -Out assets/school/bladen/leerkrachten.png -Tol 14 -Shadow 215
pwsh tools/slice-objects.ps1 -Sheet assets/school/bladen/leerkrachten.png -OutDir assets/school/portraits -Near 6 -Fragment 3000 -Names leerkracht-01,...
pwsh tools/key-bg.ps1 -Sheet assets/school/bladen/vloeren-origineel.png -Out assets/school/bladen/vloeren.png -Tol 14 -Shadow 200
pwsh tools/slice-objects.ps1 -Sheet assets/school/bladen/vloeren.png -OutDir assets/school/floors -Opaque -Pad -9 -Names lichtblauw,mintgroen,...
pwsh tools/clean-icons.ps1 -Folder assets/school/objects
```
Let op: gebruik bij `key-bg.ps1` géén `-Holes`, anders worden witte hemden en papier ook doorzichtig.
