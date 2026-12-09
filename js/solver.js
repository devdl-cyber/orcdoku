// Orcdoku - solver
// Werkt zowel in de browser als in Node (tools/check.mjs).
//
// Spelregels:
//  1. In elke rij en elke kolom staat precies één persoon.
//     Breed bord ("cols" > "size", bv. 6 rijen x 10 kolommen): elke rij precies één, elke kolom HOOGUIT één
//     persoon - er blijven dus cols - size kolommen leeg.
//  2. Niemand staat op een voorwerp dat niet betreedbaar is (catapult, koe, ...).
//  3. Elke aanwijzing klopt.
//  4. De moordenaar is de enige verdachte die alleen met het slachtoffer in een kamer was.

// Elk voorwerp heeft een afbeelding assets/objects/<naam>.png (uitgesneden met tools/slice-objects.ps1).
// De emoji (icon) is reserve, als de afbeelding niet laadt.
// Alles is cartoon-stijl. (De pixel-art bladen zijn verwijderd; ze staan nog in Git-commit 829af34.)
export const OBJECTS = {
  // -- blad 1 (assets/objects.webp): origineel cartoonblad (zaak 1) --
  catapult:         { name: "catapult",           icon: "🏹", walkable: false },
  koe:              { name: "koe",                icon: "🐄", walkable: false },
  wapenrek:         { name: "wapenrek",           icon: "⚔️", walkable: false },
  smidsoven:        { name: "smidsoven",          icon: "🔥", walkable: false },
  aambeeld:         { name: "aambeeld",           icon: "⚒️", walkable: false },
  barrel:           { name: "barrel",             icon: "🛢️", walkable: false },
  hooikar:          { name: "hooikar",            icon: "🛒", walkable: false },
  orcbanier:        { name: "orcbanier",          icon: "🚩", walkable: false },
  humanbanier:      { name: "humanbanier",        icon: "🏳️", walkable: false },
  tent:             { name: "tent",               icon: "⛺", walkable: false },
  kampvuur:         { name: "kampvuur",           icon: "🔥", walkable: false },
  waterput:         { name: "waterput",           icon: "🪣", walkable: false },
  kist:             { name: "kist",               icon: "🧰", walkable: false },
  krat:             { name: "krat",               icon: "📦", walkable: false },
  palissade:        { name: "palissade",          icon: "🪵", walkable: false },
  muur:             { name: "muur",               icon: "🧱", walkable: false },
  wachttoren:       { name: "wachttoren",         icon: "🗼", walkable: false },
  orchut:           { name: "orchut",             icon: "🛖", walkable: false },
  huisje:           { name: "huisje",             icon: "🏠", walkable: false },
  droogrek:         { name: "droogrek",           icon: "🪜", walkable: false },
  zuil:             { name: "zuil",               icon: "🏛️", walkable: false },
  totem:            { name: "totem",              icon: "🗿", walkable: false },
  schatkist:        { name: "schatkist",          icon: "💰", walkable: false },
  houtstapel:       { name: "houtstapel",         icon: "🪵", walkable: false },
  graanzak:         { name: "graanzak",           icon: "💰", walkable: false },
  emmer:            { name: "emmer",              icon: "🪣", walkable: false },
  voerbak:          { name: "voerbak",            icon: "🌾", walkable: false },
  ketel:            { name: "ketel",              icon: "🍲", walkable: false },
  bakoven:          { name: "bakoven",            icon: "🔥", walkable: false },
  hakblok:          { name: "hakblok",            icon: "🪓", walkable: false },
  kookvuur:         { name: "kookvuur",           icon: "🍲", walkable: false },
  haard:            { name: "haard",              icon: "🔥", walkable: false },
  deur:             { name: "deur",               icon: "🚪", walkable: false },
  hek:              { name: "hek",                icon: "🚧", walkable: false },
  strobaal:         { name: "strobaal",           icon: "🌾", walkable: true },
  tapijt:           { name: "tapijt",             icon: "🟥", walkable: true },
  bank:             { name: "tafel met bank",     icon: "🪑", walkable: true },
  bed:              { name: "bed",                icon: "🛏️", walkable: true },
  orcbed:           { name: "orcbed",             icon: "🛏️", walkable: true },
  ladder:           { name: "ladder",             icon: "🪜", walkable: true },
  // -- blad 2 (assets/cartoon/moeras.webp): moeras --
  waterlelie:       { name: "waterlelies",        icon: "🌿", walkable: false },
  steiger:          { name: "steiger",            icon: "🌿", walkable: true },
  roeiboot:         { name: "roeiboot",           icon: "🌿", walkable: false },
  steltenhut:       { name: "steltenhut",         icon: "🌿", walkable: false },
  uitkijkpost:      { name: "uitkijkpost",        icon: "🌿", walkable: false },
  moeraspalissade:  { name: "moeraspalissade",    icon: "🌿", walkable: false },
  treurwilg:        { name: "treurwilg",          icon: "🌿", walkable: false },
  dodeboom:         { name: "dode boom",          icon: "🌿", walkable: false },
  mosrotsen:        { name: "mosrotsen",          icon: "🌿", walkable: false },
  riet:             { name: "riet",               icon: "🌿", walkable: false },
  moerasbrug:       { name: "moerasbrug",         icon: "🌿", walkable: true },
  runensteen:       { name: "runensteen",         icon: "🌿", walkable: false },
  ruine:            { name: "ruïne",              icon: "🌿", walkable: false },
  spiraalsteen:     { name: "spiraalsteen",       icon: "🌿", walkable: false },
  lantaarnpaal:     { name: "lantaarnpaal",       icon: "🌿", walkable: false },
  kooi:             { name: "kooi",               icon: "🌿", walkable: false },
  orctent:          { name: "orctent",            icon: "🌿", walkable: false },
  schedelpaal:      { name: "schedelpaal",        icon: "🌿", walkable: false },
  schedel:          { name: "schedel",            icon: "🌿", walkable: false },
  geraamte:         { name: "geraamte",           icon: "🌿", walkable: false },
  moeraskist:       { name: "moeraskist",         icon: "🌿", walkable: false },
  moeraspot:        { name: "moeraspot",          icon: "🌿", walkable: false },
  moerasvat:        { name: "moerasvat",          icon: "🌿", walkable: false },
  moeraskrat:       { name: "moeraskrat",         icon: "🌿", walkable: false },
  visnet:           { name: "visnet",             icon: "🌿", walkable: false },
  fuik:             { name: "fuik",               icon: "🌿", walkable: false },
  moeraswegwijzer:  { name: "wegwijzer",          icon: "🌿", walkable: false },
  mosstronk:        { name: "mosstronk",          icon: "🌿", walkable: false },
  kookpot:          { name: "kookpot",            icon: "🌿", walkable: false },
  visrek:           { name: "visrek",             icon: "🌿", walkable: false },
  moerasgras:       { name: "moerasgras",         icon: "🌿", walkable: false },
  paddenstoelen:    { name: "paddenstoelen",      icon: "🌿", walkable: false },
  gifpaddenstoel:   { name: "gifpaddenstoel",     icon: "🌿", walkable: false },
  heksenketel:      { name: "heksenketel",        icon: "🌿", walkable: false },
  moerasschild:     { name: "moerasschild",       icon: "🌿", walkable: false },
  schedelvaandel:   { name: "schedelvaandel",     icon: "🌿", walkable: false },
  // -- blad 3 (assets/cartoon/woestijn.webp): woestijn --
  streeptent:       { name: "streeptent",         icon: "🏜️", walkable: false },
  kameel:           { name: "kameel",             icon: "🐪", walkable: true },   // je kan op een kameel zitten
  zandboog:         { name: "zandboog",           icon: "🏜️", walkable: false },
  palmboom:         { name: "palmboom",           icon: "🏜️", walkable: false },
  zandtoren:        { name: "zandtoren",          icon: "🏜️", walkable: false },
  marktkraam:       { name: "marktkraam",         icon: "🏜️", walkable: false },
  kleed:            { name: "kleed",              icon: "🏜️", walkable: true },
  cactus:           { name: "cactus",             icon: "🏜️", walkable: false },
  zandduin:         { name: "zandduin",           icon: "🏜️", walkable: false },
  oase:             { name: "oase",               icon: "🏜️", walkable: false },
  woestijnput:      { name: "woestijnput",        icon: "🏜️", walkable: false },
  kruik:            { name: "kruik",              icon: "🏜️", walkable: false },
  zandkrat:         { name: "zandkrat",           icon: "🏜️", walkable: false },
  huifkar:          { name: "huifkar",            icon: "🏜️", walkable: false },
  zandruine:        { name: "zandruine",          icon: "🏜️", walkable: false },
  stierenschedel:   { name: "stierenschedel",     icon: "🏜️", walkable: false },
  zandkist:         { name: "zandkist",           icon: "🏜️", walkable: false },
  vuurpot:          { name: "vuurpot",            icon: "🏜️", walkable: false },
  sfinx:            { name: "sfinx",              icon: "🏜️", walkable: false },
  zandzuil:         { name: "zandzuil",           icon: "🏜️", walkable: false },
  obelisk:          { name: "obelisk",            icon: "🏜️", walkable: false },
  agave:            { name: "agave",              icon: "🏜️", walkable: false },
  schorpioen:       { name: "schorpioen",         icon: "🏜️", walkable: false },
  slang:            { name: "slang",              icon: "🏜️", walkable: false },
  hagedis:          { name: "hagedis",            icon: "🏜️", walkable: false },
  zandgeraamte:     { name: "zandgeraamte",       icon: "🏜️", walkable: false },
  amfoor:           { name: "amfoor",             icon: "🏜️", walkable: false },
  perkament:        { name: "perkamentrollen",    icon: "🏜️", walkable: false },
  zandhek:          { name: "zandhek",            icon: "🏜️", walkable: false },
  zonnevaandel:     { name: "zonnevaandel",       icon: "🏜️", walkable: false },
  leemoven:         { name: "leemoven",           icon: "🏜️", walkable: false },
  woestijnvuur:     { name: "woestijnvuur",       icon: "🏜️", walkable: false },
  vleesrek:         { name: "vleesrek",           icon: "🏜️", walkable: false },
  zonnedoek:        { name: "zonnedoek",          icon: "🏜️", walkable: false },
  waterbak:         { name: "waterbak",           icon: "🏜️", walkable: false },
  strohut:          { name: "strohut",            icon: "🏜️", walkable: false },
  kruikje:          { name: "kruikje",            icon: "🏜️", walkable: false },
  vuuraltaar:       { name: "vuuraltaar",         icon: "🏜️", walkable: false },
  zandmuurtje:      { name: "zandmuurtje",        icon: "🏜️", walkable: false },
  stenenhoop:       { name: "stenenhoop",         icon: "🏜️", walkable: false },
  wagenwiel:        { name: "wagenwiel",          icon: "🏜️", walkable: false },
  woestijnstruik:   { name: "woestijnstruik",     icon: "🏜️", walkable: false },
  zandkeien:        { name: "zandkeien",          icon: "🏜️", walkable: false },
  tapijtrol:        { name: "tapijtrol",          icon: "🏜️", walkable: false },
  nomadentent:      { name: "nomadentent",        icon: "🏜️", walkable: false },
  zandladder:       { name: "zandladder",         icon: "🏜️", walkable: false },
  // -- blad 4 (assets/cartoon/sneeuw.webp): sneeuw --
  sneeuwspar:       { name: "sneeuwspar",         icon: "❄️", walkable: false },
  sneeuwden:        { name: "sneeuwden",          icon: "❄️", walkable: false },
  iglo:             { name: "iglo",               icon: "❄️", walkable: false },
  slee:             { name: "slee",               icon: "❄️", walkable: false },
  sneeuwtent:       { name: "sneeuwtent",         icon: "❄️", walkable: false },
  sneeuwtoren:      { name: "sneeuwtoren",        icon: "❄️", walkable: false },
  blokhut:          { name: "blokhut",            icon: "❄️", walkable: false },
  sneeuwvaandel:    { name: "sneeuwvaandel",      icon: "❄️", walkable: false },
  ijskristal:       { name: "ijskristal",         icon: "❄️", walkable: false },
  sneeuwrots:       { name: "sneeuwrots",         icon: "❄️", walkable: false },
  sneeuwhoop:       { name: "sneeuwhoop",         icon: "❄️", walkable: false },
  ijsvijver:        { name: "ijsvijver",          icon: "❄️", walkable: false },
  ijsrune:          { name: "ijsrune",            icon: "❄️", walkable: false },
  ijsboog:          { name: "ijsboog",            icon: "❄️", walkable: false },
  ijsbrug:          { name: "ijsbrug",            icon: "❄️", walkable: true },
  sneeuwpalissade:  { name: "sneeuwpalissade",    icon: "❄️", walkable: false },
  sneeuwvuur:       { name: "sneeuwvuur",         icon: "❄️", walkable: false },
  sneeuwkookpot:    { name: "sneeuwkookpot",      icon: "❄️", walkable: false },
  sneeuwkar:        { name: "sneeuwkar",          icon: "❄️", walkable: false },
  sneeuwzak:        { name: "sneeuwzak",          icon: "❄️", walkable: false },
  sneeuwkist:       { name: "sneeuwkist",         icon: "❄️", walkable: false },
  ijsvaandel:       { name: "ijsvaandel",         icon: "❄️", walkable: false },
  ijsschedelpaal:   { name: "schedelpaal",        icon: "❄️", walkable: false },
  sneeuwpop:        { name: "sneeuwpop",          icon: "❄️", walkable: false },
  rendier:          { name: "rendier",            icon: "❄️", walkable: false },
  wolf:             { name: "wolf",               icon: "❄️", walkable: false },
  ijsbeer:          { name: "ijsbeer",            icon: "❄️", walkable: false },
  sneeuwuil:        { name: "sneeuwuil",          icon: "❄️", walkable: false },
  sneeuwvat:        { name: "sneeuwvat",          icon: "❄️", walkable: false },
  sneeuwkrat:       { name: "sneeuwkrat",         icon: "❄️", walkable: false },
  bontrek:          { name: "bontrek",            icon: "❄️", walkable: false },
  sneeuwvisrek:     { name: "visrek",             icon: "❄️", walkable: false },
  ijspaddenstoel:   { name: "ijspaddenstoel",     icon: "❄️", walkable: false },
  sneeuwhek:        { name: "sneeuwhek",          icon: "❄️", walkable: false },
  sneeuwschedel:    { name: "sneeuwschedel",      icon: "❄️", walkable: false },
  sparrenbosje:     { name: "sparrenbosje",       icon: "❄️", walkable: false },
  sneeuwboot:       { name: "sneeuwboot",         icon: "❄️", walkable: false },
  runenrots:        { name: "runenrots",          icon: "❄️", walkable: false },
  runenzuil:        { name: "runenzuil",          icon: "❄️", walkable: false },
  sneeuwlantaarn:   { name: "sneeuwlantaarn",     icon: "❄️", walkable: false },
  ijsgrot:          { name: "ijsgrot",            icon: "❄️", walkable: false },
  sneeuwbult:       { name: "sneeuwbult",         icon: "❄️", walkable: false },
  sneeuwbank:       { name: "sneeuwbank",         icon: "❄️", walkable: true },
  sneeuwpaal:       { name: "sneeuwpaal",         icon: "❄️", walkable: false },
  ijspunten:        { name: "ijspunten",          icon: "❄️", walkable: false },
  ijspegels:        { name: "ijspegels",          icon: "❄️", walkable: false },
  sneeuwschutting:  { name: "sneeuwschutting",    icon: "❄️", walkable: false },
  bivak:            { name: "bivak",              icon: "❄️", walkable: false },
  // -- blad 5 (assets/cartoon/bergen.webp): bergen --
  bergtop:          { name: "bergtop",            icon: "⛰️", walkable: false },
  berg:             { name: "berg",               icon: "⛰️", walkable: false },
  bergmijn:         { name: "bergmijn",           icon: "⛰️", walkable: false },
  bergspar:         { name: "bergspar",           icon: "⛰️", walkable: false },
  berghut:          { name: "berghut",            icon: "⛰️", walkable: false },
  bergtoren:        { name: "bergtoren",          icon: "⛰️", walkable: false },
  touwbrug:         { name: "touwbrug",           icon: "⛰️", walkable: true },
  bergrune:         { name: "bergrune",           icon: "⛰️", walkable: false },
  waterval:         { name: "waterval",           icon: "⛰️", walkable: false },
  mijnstelling:     { name: "mijnstelling",       icon: "⛰️", walkable: false },
  mijnkar:          { name: "mijnkar",            icon: "⛰️", walkable: false },
  mijntunnel:       { name: "mijntunnel",         icon: "⛰️", walkable: false },
  bergwegwijzer:    { name: "wegwijzer",          icon: "⛰️", walkable: false },
  bergvaandel:      { name: "bergvaandel",        icon: "⛰️", walkable: false },
  bergvuur:         { name: "bergvuur",           icon: "⛰️", walkable: false },
  bergkookpot:      { name: "bergkookpot",        icon: "⛰️", walkable: false },
  bergtent:         { name: "bergtent",           icon: "⛰️", walkable: false },
  bergvat:          { name: "bergvat",            icon: "⛰️", walkable: false },
  bergkrat:         { name: "bergkrat",           icon: "⛰️", walkable: false },
  bergkist:         { name: "bergkist",           icon: "⛰️", walkable: false },
  brandhout:        { name: "brandhout",          icon: "⛰️", walkable: false },
  bijlstronk:       { name: "bijlstronk",         icon: "⛰️", walkable: false },
  bergaambeeld:     { name: "bergaambeeld",       icon: "⛰️", walkable: false },
  bergoven:         { name: "bergoven",           icon: "⛰️", walkable: false },
  berggeit:         { name: "berggeit",           icon: "⛰️", walkable: false },
  steenbok:         { name: "steenbok",           icon: "⛰️", walkable: false },
  beer:             { name: "beer",               icon: "⛰️", walkable: false },
  bergwolf:         { name: "bergwolf",           icon: "⛰️", walkable: false },
  sneeuwluipaard:   { name: "sneeuwluipaard",     icon: "⛰️", walkable: false },
  marmot:           { name: "marmot",             icon: "⛰️", walkable: false },
  klimtouw:         { name: "klimtouw",           icon: "⛰️", walkable: false },
  houweel:          { name: "houweel",            icon: "⛰️", walkable: false },
  klimgerei:        { name: "klimgerei",          icon: "⛰️", walkable: false },
  bergladder:       { name: "bergladder",         icon: "⛰️", walkable: false },
  bergrots:         { name: "bergrots",           icon: "⛰️", walkable: false },
  steenmannetje:    { name: "steenmannetje",      icon: "⛰️", walkable: false },
  bergslee:         { name: "bergslee",           icon: "⛰️", walkable: false },
  bergpaal:         { name: "bergpaal",           icon: "⛰️", walkable: false },
  rotsboog:         { name: "rotsboog",           icon: "⛰️", walkable: false },
  kapelletje:       { name: "kapelletje",         icon: "⛰️", walkable: false },
  // -- blad 6 (assets/cartoon/meubels.webp): meubels --
  stoel:            { name: "stoel",              icon: "🪑", walkable: true },
  bontstoel:        { name: "bontstoel",          icon: "🪑", walkable: true },
  orctroon:         { name: "orctroon",           icon: "🪑", walkable: true },
  troon:            { name: "troon",              icon: "🪑", walkable: true },
  vaandelstoel:     { name: "vaandelstoel",       icon: "🪑", walkable: true },
  steentroon:       { name: "stenen troon",       icon: "🪑", walkable: true },
  schedelstoel:     { name: "schedelstoel",       icon: "🪑", walkable: true },
  leunstoel:        { name: "leunstoel",          icon: "🪑", walkable: true },
  zitbank:          { name: "zitbank",            icon: "🪑", walkable: true },
  bontbank:         { name: "bontbank",           icon: "🪑", walkable: true },
  steenbank:        { name: "stenen bank",        icon: "🪑", walkable: true },
  orcbank:          { name: "orcbank",            icon: "🪑", walkable: true },
  sofa:             { name: "sofa",               icon: "🪑", walkable: true },
  blauwbed:         { name: "blauwbed",           icon: "🪑", walkable: true },
  groenbed:         { name: "groenbed",           icon: "🪑", walkable: true },
  bontbed:          { name: "bontbed",            icon: "🪑", walkable: true },
  beenderbed:       { name: "beenderbed",         icon: "🪑", walkable: true },
  ridderbed:        { name: "ridderbed",          icon: "🪑", walkable: true },
  rondetafel:       { name: "ronde tafel",        icon: "🪑", walkable: false },
  orctafel:         { name: "orctafel",           icon: "🪑", walkable: false },
  feesttafel:       { name: "feesttafel",         icon: "🪑", walkable: false },
  kruk:             { name: "kruk",               icon: "🪑", walkable: true },
  voetbank:         { name: "voetbank",           icon: "🪑", walkable: true },
  kleedkruk:        { name: "kruk met kleed",     icon: "🪑", walkable: true },
  bijzettafel:      { name: "bijzettafel",        icon: "🪑", walkable: false },
  steentafel:       { name: "stenen tafel",       icon: "🪑", walkable: false },
  kast:             { name: "kast",               icon: "🪑", walkable: false },
  voorraadrek:      { name: "voorraadrek",        icon: "🪑", walkable: false },
  boekenkast:       { name: "boekenkast",         icon: "🪑", walkable: false },
  kamerkist:        { name: "kist",               icon: "🪑", walkable: false },
  orckast:          { name: "orckast",            icon: "🪑", walkable: false },
  kamerscherm:      { name: "kamerscherm",        icon: "🪑", walkable: false },
  kandelaar:        { name: "kandelaar",          icon: "🪑", walkable: false },
  vloerkleed:       { name: "vloerkleed",         icon: "🪑", walkable: true },
  // -- blad 7 (assets/cartoon/plassen.png): plassen - allemaal betreedbaar (je staat erin) --
  // Let op, lijken op elkaar: slijmplas/gifplas (groen), waterplas/maanbron/ijsplas (blauw),
  // runenplas/schaduwplas (paars), teerplas/olieplas (donker). Kies per zaak er hoogstens één uit elk groepje.
  waterplas:        { name: "waterplas",          icon: "💧", walkable: true },
  modderplas:       { name: "modderplas",         icon: "💧", walkable: true },
  slijmplas:        { name: "slijmplas",          icon: "💧", walkable: true },
  runenplas:        { name: "runenplas",          icon: "💧", walkable: true },
  bloedplas:        { name: "bloedplas",          icon: "💧", walkable: true },
  olieplas:         { name: "olieplas",           icon: "💧", walkable: true },
  moerasplas:       { name: "moerasplas",         icon: "💧", walkable: true },
  lavaplas:         { name: "lavaplas",           icon: "💧", walkable: true },
  ijsplas:          { name: "ijsplas",            icon: "💧", walkable: true },
  sneeuwplas:       { name: "sneeuwplas",         icon: "💧", walkable: true },
  gifplas:          { name: "gifplas",            icon: "💧", walkable: true },
  lichtbron:        { name: "lichtbron",          icon: "💧", walkable: true },
  teerplas:         { name: "teerplas",           icon: "💧", walkable: true },
  bierplas:         { name: "bierplas",           icon: "💧", walkable: true },
  maanbron:         { name: "maanbron",           icon: "💧", walkable: true },
  schaduwplas:      { name: "schaduwplas",        icon: "💧", walkable: true },
  // -- blad 8 (assets/cartoon/zitmoeras.png, bron assets/4.png): zitplaatsen moeras/bos - alle betreedbaar --
  mosstoel:         { name: "mosstoel",           icon: "🪑", walkable: true },
  takkenstoel:      { name: "takkenstoel",        icon: "🪑", walkable: true },
  boomstronk:       { name: "boomstronk",         icon: "🪑", walkable: true },
  rietbank:         { name: "rieten bank",        icon: "🪑", walkable: true },
  mosbankje:        { name: "mosbankje",          icon: "🪑", walkable: true },
  mostroon:         { name: "mostroon",           icon: "🪑", walkable: true },
  holestam:         { name: "holle boomstam",     icon: "🪑", walkable: true },
  mospoef:          { name: "mospoef",            icon: "🪑", walkable: true },
  rietzetel:        { name: "rieten zetel",       icon: "🪑", walkable: true },
  mosbank:          { name: "mosbank",            icon: "🪑", walkable: true },
  boogstoel:        { name: "boogstoel",          icon: "🪑", walkable: true },
  riettroon:        { name: "riettroon",          icon: "🪑", walkable: true },
  plankstoel:       { name: "plankstoel",         icon: "🪑", walkable: true },
  // -- blad 9 (assets/cartoon/zitwoestijn.png, bron assets/5.png): zitplaatsen woestijn/nomaden --
  lederkruk:        { name: "leren kruk",         icon: "🪑", walkable: true },
  zitkussen:        { name: "zitkussen",          icon: "🪑", walkable: true },
  rietkruk:         { name: "rieten kruk",        icon: "🪑", walkable: true },
  divan:            { name: "divan",              icon: "🪑", walkable: true },
  woestijntroon:    { name: "woestijntroon",      icon: "🪑", walkable: true },
  kussenbank:       { name: "kussenbank",         icon: "🪑", walkable: true },
  nomadenstoel:     { name: "nomadenstoel",       icon: "🪑", walkable: true },
  poef:             { name: "poef",               icon: "🪑", walkable: true },
  vouwstoel:        { name: "vouwstoel",          icon: "🪑", walkable: true },
  sultansbank:      { name: "sultansbank",        icon: "🪑", walkable: true },
  vlechtkruk:       { name: "gevlochten kruk",    icon: "🪑", walkable: true },
  // -- blad 10 (assets/cartoon/zitsteen.png, bron assets/6.png): zitplaatsen steen/ijzer (orcs, bergen, burcht) --
  steenzetel:       { name: "stenen zetel",       icon: "🪑", walkable: true },
  beslagstoel:      { name: "beslagen stoel",     icon: "🪑", walkable: true },
  steenkruk:        { name: "stenen kruk",        icon: "🪑", walkable: true },
  plankbank:        { name: "plankenbank",        icon: "🪑", walkable: true },
  ijzerstoel:       { name: "ijzeren stoel",      icon: "🪑", walkable: true },
  runentroon:       { name: "runentroon",         icon: "🪑", walkable: true },
  zitsteen:         { name: "zitsteen",           icon: "🪑", walkable: true },
  hangmat:          { name: "hangmat",            icon: "🪑", walkable: true },
  kortebank:        { name: "korte bank",         icon: "🪑", walkable: true },
  vachtstoel:       { name: "vachtstoel",         icon: "🪑", walkable: true },
  stamkruk:         { name: "stamkruk",           icon: "🪑", walkable: true },
  rotszetel:        { name: "rotszetel",          icon: "🪑", walkable: true },
  // -- blad 11 (assets/cartoon/zitsneeuw.png, bron assets/7.png): zitplaatsen sneeuw/ijs --
  sneeuwstoel:      { name: "sneeuwstoel",        icon: "🪑", walkable: true },
  ijskruk:          { name: "ijskruk",            icon: "🪑", walkable: true },
  geweistoel:       { name: "geweistoel",         icon: "🪑", walkable: true },
  vachtzetel:       { name: "vachtzetel",         icon: "🪑", walkable: true },
  winterbank:       { name: "winterbank",         icon: "🪑", walkable: true },
  ijstroon:         { name: "ijstroon",           icon: "🪑", walkable: true },
  arrenslee:        { name: "arrenslee",          icon: "🪑", walkable: true },
  bontzetel:        { name: "bontzetel",          icon: "🪑", walkable: true },
  ijsstronk:        { name: "ijsstronk",          icon: "🪑", walkable: true },
  bontpoef:         { name: "bontpoef",           icon: "🪑", walkable: true },
  // -- blad 12 (assets/cartoon/zitkasteel.png, bron 'Castle interior game asset sheet.png'): zitplaatsen kasteel/herberg
  // Lijken op elkaar: blauwstoel/blauweetstoel/blauwstoeltje, roodstoel/spitsstoel/roodeetstoel,
  // houtstoel/spijlstoel/keukenstoel, hartstoel/klaverstoel. Hoogstens één per groepje in een zaak. --
  koningstroon:     { name: "koningstroon",       icon: "🪑", walkable: true },
  houtstoel:        { name: "houten stoel",       icon: "🪑", walkable: true },
  blauwstoel:       { name: "blauwe stoel",       icon: "🪑", walkable: true },
  roodstoel:        { name: "rode stoel",         icon: "🪑", walkable: true },
  rondekruk:        { name: "ronde kruk",         icon: "🪑", walkable: true },
  blauwtroon:       { name: "blauwe troon",       icon: "🪑", walkable: true },
  roodzetel:        { name: "rode zetel",         icon: "🪑", walkable: true },
  blauwsofa:        { name: "blauwe sofa",        icon: "🪑", walkable: true },
  houtbank:         { name: "houten bank",        icon: "🪑", walkable: true },
  roodpoef:         { name: "rode poef",          icon: "🪑", walkable: true },
  roodbankje:       { name: "rood bankje",        icon: "🪑", walkable: true },
  hartstoel:        { name: "hartjesstoel",       icon: "🪑", walkable: true },
  kinderstoel:      { name: "kinderstoel",        icon: "🪑", walkable: true },
  blauweetstoel:    { name: "blauwe eetstoel",    icon: "🪑", walkable: true },
  spitsstoel:       { name: "spitse stoel",       icon: "🪑", walkable: true },
  spijlstoel:       { name: "spijlenstoel",       icon: "🪑", walkable: true },
  roodeetstoel:     { name: "rode eetstoel",      icon: "🪑", walkable: true },
  blauwstoeltje:    { name: "blauw stoeltje",     icon: "🪑", walkable: true },
  klaverstoel:      { name: "klaverstoel",        icon: "🪑", walkable: true },
  keukenstoel:      { name: "keukenstoel",        icon: "🪑", walkable: true },
  // -- blad 13 (assets/cartoon/kasteel.png, bron 'castle interior.png'): kasteelinterieur
  // Lijken op elkaar (ook met andere bladen): troonzetel/koningstroon, blauwetroonzetel/blauwtroon,
  // boekenrek/boekenkast, kandelaber/kandelaar, ton/barrel, beslagkist/kist. --
  schouw:           { name: "schouw",             icon: "🔥", walkable: false },
  troonzetel:       { name: "rode troonzetel",    icon: "🪑", walkable: true },
  langetafel:       { name: "lange tafel",        icon: "🪵", walkable: false },
  blauwetroonzetel: { name: "blauwe troonzetel",  icon: "🪑", walkable: true },
  harnas:           { name: "harnas",             icon: "🛡️", walkable: false },
  wapenschild:      { name: "wapenschild",        icon: "🛡️", walkable: false },
  boekenrek:        { name: "boekenrek",          icon: "📚", walkable: false },
  schrijftafel:     { name: "schrijftafel",       icon: "📜", walkable: false },
  kroonluchter:     { name: "kroonluchter",       icon: "🕯️", walkable: false },
  fakkel:           { name: "fakkel",             icon: "🔥", walkable: false },
  schilderij:       { name: "schilderij",         icon: "🖼️", walkable: false },
  wandtapijt:       { name: "wandtapijt",         icon: "🚩", walkable: false },
  leeuwenvaandel:   { name: "leeuwenvaandel",     icon: "🚩", walkable: false },
  wenteltrap:       { name: "wenteltrap",         icon: "🪜", walkable: false },
  glasraam:         { name: "glas-in-loodraam",   icon: "🪟", walkable: false },
  kasteeldeur:      { name: "kasteeldeur",        icon: "🚪", walkable: false },
  rondkleed:        { name: "rond tapijt",        icon: "🟥", walkable: true },
  beslagkist:       { name: "beslagen kist",      icon: "📦", walkable: false },
  ton:              { name: "ton",                icon: "🛢️", walkable: false },
  kandelaber:       { name: "kandelaber",         icon: "🕯️", walkable: false },
  wijntafel:        { name: "wijntafeltje",       icon: "🍷", walkable: false },
  vaas:             { name: "vaas",               icon: "🏺", walkable: false },
  sokkel:           { name: "sokkel",             icon: "🏛️", walkable: false },
  boekenstapel:     { name: "boekenstapel",       icon: "📚", walkable: false },
};

// Tapijten en paden: liggen op de vloer, over een rechthoek van vakjes, je mag erop staan.
// Afbeelding: assets/rugs/<naam>.png (paden ook <naam>-h.png: gedraaid voor horizontale paden).
// In een zaak: "rugs": [{ "type": "koningsrood", "r": 1, "c": 3, "w": 2, "h": 1 }]
export const RUGS = {
  rood:         { name: "rood tapijt" },
  paars:        { name: "paars tapijt" },
  koningsrood:  { name: "koninklijk tapijt" },
  vacht:        { name: "vachtkleed" },
  blauw:        { name: "blauw tapijt" },
  runenpaars:   { name: "runentapijt" },
  vlechtwerk:   { name: "gevlochten mat" },
  schaakrood:   { name: "geblokt tapijt" },
  groen:        { name: "groen tapijt" },
  zandgoud:     { name: "goudkleurig tapijt" },
  houtsnijwerk: { name: "bruin tapijt" },
  schaakzwart:  { name: "zwart-wit tapijt" },
  grijssteen:   { name: "stenen vloer" },
  mossteen:     { name: "bemoste vloer" },
  baksteen:     { name: "bakstenen vloer" },
  kassei:       { name: "kasseivloer" },
  marmer:       { name: "marmeren vloer" },
  mostegel:     { name: "bemoste tegelvloer" },
  donkersteen:  { name: "donkere stenen vloer" },
  zandsteen:    { name: "zandstenen vloer" },
  mozaiek:      { name: "mozaïekvloer" },
  plankier:     { name: "plankier",   path: true },
  aardepad:     { name: "aarden pad", path: true },
  grindpad:     { name: "grindpad",   path: true },
  graspad:      { name: "graspad",    path: true },
  sneeuwpad:    { name: "sneeuwpad",  path: true },
  tuinpad:      { name: "tuinpad",    path: true },
};

// Losse thema's (bv. "school"): een zaak met "theme": "<id>" gebruikt assets/<id>/thema.json voor zijn
// voorwerpen (assets/<id>/objects), vloeren, portretten (assets/<id>/avatars.png) en de twee groepen
// (bv. man/vrouw i.p.v. orc/human). Eerst laden met `await loadTheme(puzzle)` (browser én Node).
export const THEMES = {};
export async function loadTheme(puzzle) {
  const id = puzzle?.theme;
  if (!id || THEMES[id]) return THEMES[id] ?? null;
  const url = new URL(`../assets/${id}/thema.json`, import.meta.url);
  THEMES[id] = typeof window !== "undefined"
    ? await fetch(url).then(r => r.json())
    : JSON.parse((await import("node:fs")).readFileSync(url, "utf8"));
  return THEMES[id];
}
export const themeOf = (puzzle) => (puzzle?.theme ? THEMES[puzzle.theme] : null) ?? null;
export const objectsOf = (puzzle) => themeOf(puzzle)?.voorwerpen ?? OBJECTS;
// de twee groepen van een zaak: ["orc", "human"] of die van het thema (bv. ["man", "vrouw"])
export const kindsOf = (puzzle) => Object.keys(themeOf(puzzle)?.groepen ?? { orc: 1, human: 1 });

// "naast" = boven, onder, links, rechts - en ALLEEN binnen dezelfde kamer (nooit door een muur)
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// Ras van een persoon: orc of human. Ook het slachtoffer heeft een ras (veld "race", anders afgeleid
// van het portret: kolommen 0-2 van avatars.webp zijn orcs, 3-5 humans) en telt mee in alle orc/human-regels.
export function raceOf(p) {
  if (p.kind !== "victim") return p.kind;
  return p.race ?? (p.avatar != null && p.avatar % 6 < 3 ? "orc" : "human");
}

// Afmetingen: "size" = aantal rijen (= aantal personen), "cols" = aantal kolommen (standaard = size).
export const rowsOf = (puzzle) => puzzle.size;
export const colsOf = (puzzle) => puzzle.cols ?? puzzle.size;

export function makeBoard(puzzle) {
  const rows = rowsOf(puzzle), cols = colsOf(puzzle);
  const obj = {};
  const OBJ = objectsOf(puzzle);
  for (const o of puzzle.objects) obj[`${o.r},${o.c}`] = o.type;
  const rug = {};
  for (const g of puzzle.rugs ?? [])
    for (let r = g.r; r < g.r + g.h; r++)
      for (let c = g.c; c < g.c + g.w; c++) rug[`${r},${c}`] = g.type;
  return {
    rows, cols,
    room: (r, c) => puzzle.layout[r][c],
    obj: (r, c) => obj[`${r},${c}`] ?? null,
    rug: (r, c) => rug[`${r},${c}`] ?? null,
    walkable: (r, c) => {
      const t = obj[`${r},${c}`];
      return !t || OBJ[t].walkable;
    },
    // buren voor "naast": op het bord én in dezelfde kamer
    neighbours(r, c) {
      const room = puzzle.layout[r][c];
      return DIRS.map(([dr, dc]) => [r + dr, c + dc])
        .filter(([a, b]) => a >= 0 && b >= 0 && a < rows && b < cols && puzzle.layout[a][b] === room);
    },
  };
}

// Regels die alleen over de persoon zelf gaan (snel te filteren).
export function unaryOk(rule, r, c, B) {
  switch (rule.type) {
    case "inRoom":     return B.room(r, c) === rule.room;
    case "notInRoom":  return B.room(r, c) !== rule.room;
    case "on":         return B.obj(r, c) === rule.object;
    // op een tapijt/pad: rule.rug = bepaalde soort, zonder rug = eender welk
    case "onRug":      return rule.rug ? B.rug(r, c) === rule.rug : B.rug(r, c) !== null;
    case "notOnRug":   return rule.rug ? B.rug(r, c) !== rule.rug : B.rug(r, c) === null;
    case "notOn":      return B.obj(r, c) !== rule.object;
    case "nextTo":     return B.neighbours(r, c).some(([a, b]) => B.obj(a, b) === rule.object);
    case "notNextTo":  return !B.neighbours(r, c).some(([a, b]) => B.obj(a, b) === rule.object);
    case "row":        return r === rule.row;
    case "col":        return c === rule.col;
    // of/of: "in de eerste of laatste kolom", "naast een A of een B"
    case "rowIn":      return rule.rows.includes(r);
    case "colIn":      return rule.cols.includes(c);
    case "nextToAny":  return B.neighbours(r, c).some(([a, b]) => rule.objects.includes(B.obj(a, b)));
    // in een hoek van de eigen kamer: aan twee aangrenzende kanten (boven/onder + links/rechts) een muur of de rand
    case "corner": {
      const wall = (a, b) => a < 0 || b < 0 || a >= B.rows || b >= B.cols || B.room(a, b) !== B.room(r, c);
      return (wall(r - 1, c) || wall(r + 1, c)) && (wall(r, c - 1) || wall(r, c + 1));
    }
    // "de enige orc op een stoel": zelf op dat voorwerp (unair), de rest hangt af van de anderen (fullOk)
    case "onlyOn":     return B.obj(r, c) === rule.object ? null : false;
    default:           return null; // geen unaire regel
  }
}

// Regels die andere personen nodig hebben (gecontroleerd als iedereen staat).
function fullOk(rule, me, pos, puzzle, B) {
  const [r, c] = pos[me];
  const roomOf = (id) => B.room(...pos[id]);
  switch (rule.type) {
    case "sameRoom":    return roomOf(me) === roomOf(rule.other);
    case "notSameRoom": return roomOf(me) !== roomOf(rule.other);
    case "alone":       return puzzle.people.every(p => p.id === me || roomOf(p.id) !== B.room(r, c));
    case "notAlone":    return puzzle.people.some(p => p.id !== me && roomOf(p.id) === B.room(r, c));
    case "above":       return r < pos[rule.other][0];
    case "below":       return r > pos[rule.other][0];
    case "leftOf":      return c < pos[rule.other][1];
    case "rightOf":     return c > pos[rule.other][1];
    // precieze afstand: d > 0 = rechts / lager, d < 0 = links / hoger
    case "colOffset":   return c - pos[rule.other][1] === rule.d;
    case "rowOffset":   return r - pos[rule.other][0] === rule.d;
    // soort in dezelfde kamer (zichzelf niet meegerekend)
    case "withKind":    return puzzle.people.some(p => p.id !== me && raceOf(p) === rule.kind && roomOf(p.id) === B.room(r, c));
    case "notWithKind": return !puzzle.people.some(p => p.id !== me && raceOf(p) === rule.kind && roomOf(p.id) === B.room(r, c));
    // "de enige orc in de kamer": geen ander van de eigen soort in de kamer
    case "onlyKind":    { const k = raceOf(puzzle.people.find(p => p.id === me));
                          return !puzzle.people.some(p => p.id !== me && raceOf(p) === k && roomOf(p.id) === B.room(r, c)); }
    // de enige (orc/human, of zonder kind: de enige persoon) op zo'n voorwerp op het hele bord
    case "onlyOn":      return B.obj(r, c) === rule.object && !puzzle.people.some(p => p.id !== me &&
                          (!rule.kind || raceOf(p) === rule.kind) && B.obj(...pos[p.id]) === rule.object);
    default:            throw new Error(`Onbekende regel: ${rule.type}`);
  }
}

// Klopt een regel voor persoon `me` bij plaatsing `pos`? (unaire én kruisregels)
export function ruleOk(rule, me, pos, puzzle, B = makeBoard(puzzle)) {
  const u = unaryOk(rule, ...pos[me], B);
  return u !== null ? u : fullOk(rule, me, pos, puzzle, B);
}

// Op hoeveel vakjes kan iemand staan op basis van alleen zijn eigen unaire regels?
export function candidateCount(person, puzzle, B = makeBoard(puzzle)) {
  let n = 0;
  for (let r = 0; r < B.rows; r++)
    for (let c = 0; c < B.cols; c++)
      if (B.walkable(r, c) && (person.rules ?? []).every(rule => unaryOk(rule, r, c, B) !== false)) n++;
  return n;
}

// Algemene feiten over de hele plaats delict.
export function factOk(fact, pos, puzzle, B) {
  const inRoom = (room) => puzzle.people.filter(p => B.room(...pos[p.id]) === room);
  switch (fact.type) {
    case "roomEmpty":     return inRoom(fact.room).length === 0;
    case "noKindInRoom":  return !inRoom(fact.room).some(p => raceOf(p) === fact.kind);
    case "roomCount":     return inRoom(fact.room).length === fact.count;
    // breed bord: "in de 3e kolom stond niemand"
    case "colEmpty":      return !puzzle.people.some(p => pos[p.id][1] === fact.col);
    case "emptyRooms":    return Object.keys(puzzle.rooms).filter(id => inRoom(id).length === 0).length === fact.count;
    // "precies 1 orc stond op een plas" / "geen enkele human stond op een stoel"
    case "kindOn":        return puzzle.people.filter(p => raceOf(p) === fact.kind && B.obj(...pos[p.id]) === fact.object).length === fact.count;
    // "geen enkele orc was in een kamer met een human"
    case "kindsApart":    return Object.keys(puzzle.rooms).every(id => new Set(inRoom(id).map(raceOf)).size <= 1);
    default:              throw new Error(`Onbekend feit: ${fact.type}`);
  }
}

// Dief-variant (zaak.thief = { room }): geen slachtoffer; de dief is de ENIGE persoon in die kamer
// (bv. "wie stal de examens?" - de dief was als enige in het Archief).
export function findKiller(puzzle, pos, B = makeBoard(puzzle)) {
  if (puzzle.thief) {
    const inside = puzzle.people.filter(p => B.room(...pos[p.id]) === puzzle.thief.room);
    return inside.length === 1 ? inside[0] : null;
  }
  const victim = puzzle.people.find(p => p.kind === "victim");
  const vRoom = B.room(...pos[victim.id]);
  const withVictim = puzzle.people.filter(p => p !== victim && B.room(...pos[p.id]) === vRoom);
  return withVictim.length === 1 ? withVictim[0] : null;
}

// Geeft alle oplossingen (tot max) terug als { personId: [r, c] }.
// opts.maxSteps: stop na zoveel zoekstappen; het resultaat krijgt dan `aborted = true`
// (de generator gebruikt dat om hopeloos trage pogingen over te slaan).
//
// Werkwijze: terugzoeken (backtracking) met
//  - telkens de persoon met de MINSTE overgebleven plekken eerst (opnieuw gekozen na elke plaatsing),
//  - regels tussen twee personen en "slachtoffer alleen met de moordenaar" meteen toepassen,
//  - elke vrije rij en kolom moet nog door iemand gevuld kunnen worden,
//  - rijen/kolommen als bits (bord tot 30x30).
const popcount = (x) => { let k = 0; for (; x; x &= x - 1) k++; return k; };

export function solve(puzzle, max = 2, opts = {}) {
  const B = makeBoard(puzzle);
  const rows = B.rows, cols = B.cols;
  const people = puzzle.people;
  const P = people.length;
  const facts = puzzle.facts ?? [];
  const maxSteps = opts.maxSteps ?? Infinity;
  const idx = Object.fromEntries(people.map((p, i) => [p.id, i]));
  const victim = people.findIndex(p => p.kind === "victim");
  const race = people.map(raceOf);
  const ALL_R = (1 << rows) - 1, ALL_C = (1 << cols) - 1;

  // vakjes als getal: r * cols + c
  const R = (x) => (x / cols) | 0, C = (x) => x % cols;
  const cells = rows * cols;
  const roomOfCell = [];
  for (let x = 0; x < cells; x++) roomOfCell.push(B.room(R(x), C(x)));

  // kandidaten per persoon op basis van de eigen (unaire) regels (en feiten "kolom X was leeg")
  const emptyCol = new Set(facts.filter(f => f.type === "colEmpty").map(f => f.col));
  const cand = people.map(p => {
    const list = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        if (B.walkable(r, c) && !emptyCol.has(c) && (p.rules ?? []).every(rule => unaryOk(rule, r, c, B) !== false)) list.push(r * cols + c);
    return list;
  });

  // regels tussen twee personen, per persoon beide richtingen: [anderIndex, (mijnVak, anderVak) => ok]
  const pairTest = (type, d) => {
    switch (type) {
      case "sameRoom":    return (a, b) => roomOfCell[a] === roomOfCell[b];
      case "notSameRoom": return (a, b) => roomOfCell[a] !== roomOfCell[b];
      case "above":       return (a, b) => R(a) < R(b);
      case "below":       return (a, b) => R(a) > R(b);
      case "leftOf":      return (a, b) => C(a) < C(b);
      case "rightOf":     return (a, b) => C(a) > C(b);
      case "colOffset":   return (a, b) => C(a) - C(b) === d;
      case "rowOffset":   return (a, b) => R(a) - R(b) === d;
      default:            return null;
    }
  };
  const pairs = people.map(() => []);
  people.forEach((p, i) => (p.rules ?? []).forEach(rule => {
    const t = pairTest(rule.type, rule.d);
    const j = idx[rule.other];
    if (!t || j === undefined) return;
    pairs[i].push([j, (mine, other) => t(mine, other)]);
    pairs[j].push([i, (mine, other) => t(other, mine)]);
  }));
  const aloneP = people.map(p => (p.rules ?? []).some(r => r.type === "alone"));
  const thiefRoom = puzzle.thief?.room ?? null;
  const earlyFacts = facts.filter(f => f.type === "roomEmpty" || f.type === "noKindInRoom" || f.type === "roomCount");
  // orc/human-regels vroeg toepassen (anders pas op het einde: traag)
  const objOfCell = [];
  for (let x = 0; x < cells; x++) objOfCell.push(B.obj(R(x), C(x)));
  const kindOnFacts = facts.filter(f => f.type === "kindOn");
  const apart = facts.some(f => f.type === "kindsApart");
  const onlyOnRules = [];      // [persoonIndex, voorwerp, soort of null]
  const noKindP = people.map(() => []);   // per persoon: soorten die niet in zijn kamer mogen (notWithKind)
  people.forEach((p, i) => (p.rules ?? []).forEach(rule => {
    if (rule.type === "onlyOn") onlyOnRules.push([i, rule.object, rule.kind ?? null]);
    if (rule.type === "notWithKind") noKindP[i].push(rule.kind);
    if (rule.type === "onlyKind") noKindP[i].push(race[i]);
  }));
  const kindIn = Object.fromEntries(kindsOf(puzzle).map(k => [k, {}]));   // soort -> kamer -> aantal geplaatst
  const noKindIn = {};                     // "kamer|soort" -> aantal geplaatsten dat die soort weigert
  const kindOnCnt = {};                    // "soort|voorwerp" -> aantal geplaatst

  // toestand
  const pos = new Array(P).fill(-1);
  let usedR = 0, usedC = 0;
  const inRoom = {};          // kamer -> aantal geplaatst
  const suspectsIn = {};      // kamer -> aantal verdachten geplaatst
  const aloneIn = {};         // kamer -> er staat iemand met "alleen" geplaatst
  const out = [];
  let steps = 0;

  // mag persoon i op vak x, gegeven wie er al staat?
  function fits(i, x) {
    const r = R(x), c = C(x);
    if ((usedR >> r) & 1 || (usedC >> c) & 1) return false;
    const room = roomOfCell[x];
    for (const [j, ok] of pairs[i]) if (pos[j] >= 0 && !ok(x, pos[j])) return false;
    if (aloneIn[room]) return false;
    if (room === thiefRoom && inRoom[room]) return false;          // dief-kamer: maar één persoon
    if (aloneP[i] && inRoom[room]) return false;
    const kind = race[i];
    for (const f of earlyFacts) {
      if (f.room !== room) continue;
      if (f.type === "roomEmpty") return false;
      if (f.type === "noKindInRoom" && kind === f.kind) return false;
      if (f.type === "roomCount" && (inRoom[room] ?? 0) >= f.count) return false;
    }
    if (kindIn[kind]) {
      if (apart) for (const k in kindIn) if (k !== kind && kindIn[k][room]) return false;
      if (noKindIn[`${room}|${kind}`]) return false;
    }
    for (const k of noKindP[i]) if (kindIn[k]?.[room]) return false;
    const obj = objOfCell[x];
    if (obj) {
      for (const f of kindOnFacts)
        if (f.object === obj && f.kind === kind && (kindOnCnt[`${kind}|${obj}`] ?? 0) >= f.count) return false;
      for (const [j, o, k] of onlyOnRules) {
        if (o !== obj || j === i) continue;
        if (pos[j] >= 0 && (!k || k === kind)) return false;          // iemand anders is "de enige" hier
      }
      for (const [j, o, k] of onlyOnRules) {
        if (j !== i || o !== obj) continue;                             // ik ben "de enige": nog niemand anders?
        for (let q = 0; q < P; q++)
          if (q !== i && pos[q] >= 0 && objOfCell[pos[q]] === obj && (!k || race[q] === k)) return false;
      }
    }
    if (victim >= 0) {
      if (i === victim) { if ((suspectsIn[room] ?? 0) > 1) return false; }
      else if (pos[victim] >= 0 && roomOfCell[pos[victim]] === room && (suspectsIn[room] ?? 0) >= 1) return false;
    }
    return true;
  }

  function place(i, x, sign) {
    const room = roomOfCell[x];
    if (sign > 0) { pos[i] = x; usedR |= 1 << R(x); usedC |= 1 << C(x); }
    else { pos[i] = -1; usedR &= ~(1 << R(x)); usedC &= ~(1 << C(x)); }
    inRoom[room] = (inRoom[room] ?? 0) + sign;
    if (i !== victim) suspectsIn[room] = (suspectsIn[room] ?? 0) + sign;
    if (aloneP[i]) aloneIn[room] = sign > 0;
    const kind = race[i];
    if (kindIn[kind]) kindIn[kind][room] = (kindIn[kind][room] ?? 0) + sign;
    for (const k of noKindP[i]) noKindIn[`${room}|${k}`] = (noKindIn[`${room}|${k}`] ?? 0) + sign;
    if (objOfCell[x]) kindOnCnt[`${kind}|${objOfCell[x]}`] = (kindOnCnt[`${kind}|${objOfCell[x]}`] ?? 0) + sign;
  }

  function leafOk() {
    const obj = {};
    people.forEach((p, i) => { obj[p.id] = [R(pos[i]), C(pos[i])]; });
    const ok =
      people.every(p => (p.rules ?? []).every(rule => ruleOk(rule, p.id, obj, puzzle, B))) &&
      facts.every(f => factOk(f, obj, puzzle, B)) &&
      findKiller(puzzle, obj, B) !== null;
    return ok ? obj : null;
  }

  (function bt(placed) {
    if (out.length >= max || out.aborted) return;
    if (++steps > maxSteps) { out.aborted = true; return; }
    if (placed === P) { const s = leafOk(); if (s) out.push(s); return; }

    // per vrije persoon de plekken die nu nog kunnen; kies de kleinste lijst
    let best = -1, bestList = null, rowsCov = 0, colsCov = 0;
    for (let i = 0; i < P; i++) {
      if (pos[i] >= 0) continue;
      const list = [];
      for (const x of cand[i]) if (fits(i, x)) { list.push(x); rowsCov |= 1 << R(x); colsCov |= 1 << C(x); }
      if (!list.length) return;
      if (!bestList || list.length < bestList.length) { best = i; bestList = list; }
    }
    // elke vrije rij moet nog iemand kunnen krijgen; elke vrije kolom ook, behalve op een breed bord
    // (daar blijven kolommen leeg - wel moeten er genoeg kolommen over zijn voor wie nog niet staat)
    if ((rowsCov | usedR) !== ALL_R) return;
    if (cols === rows ? (colsCov | usedC) !== ALL_C : popcount(colsCov & ~usedC) < P - placed) return;
    // slachtoffer staat al: er moet nog een verdachte bij kunnen (of er al staan)
    if (victim >= 0 && pos[victim] >= 0) {
      const vRoom = roomOfCell[pos[victim]];
      if (!suspectsIn[vRoom] && !people.some((p, i) => i !== victim && pos[i] < 0 &&
          cand[i].some(x => roomOfCell[x] === vRoom && fits(i, x)))) return;
    }

    for (const x of bestList) {
      place(best, x, 1);
      bt(placed + 1);
      place(best, x, -1);
      if (out.length >= max || out.aborted) return;
    }
  })(0);

  return out;
}
