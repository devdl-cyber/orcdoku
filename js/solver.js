// Orcdoku - solver
// Werkt zowel in de browser als in Node (tools/check.mjs).
//
// Spelregels:
//  1. In elke rij en elke kolom staat precies één persoon.
//  2. Niemand staat op een voorwerp dat niet betreedbaar is (catapult, koe, ...).
//  3. Elke aanwijzing klopt.
//  4. De moordenaar is de enige verdachte die alleen met het slachtoffer in een kamer was.

// Elk voorwerp heeft een afbeelding assets/objects/<naam>.png (uitgesneden met tools/slice-objects.ps1).
// De emoji (icon) is reserve, als de afbeelding niet laadt.
export const OBJECTS = {
  // ---- niet betreedbaar ----
  catapult:     { name: "catapult",       icon: "🏹", walkable: false },
  koe:          { name: "koe",            icon: "🐄", walkable: false },
  wapenrek:     { name: "wapenrek",       icon: "⚔️", walkable: false },
  smidsoven:    { name: "smidsoven",      icon: "🔥", walkable: false },
  aambeeld:     { name: "aambeeld",       icon: "⚒️", walkable: false },
  barrel:       { name: "barrel",         icon: "🛢️", walkable: false },
  hooikar:      { name: "hooikar",        icon: "🛒", walkable: false },
  orcbanier:    { name: "orcbanier",      icon: "🚩", walkable: false },
  humanbanier:  { name: "humanbanier",    icon: "🏳️", walkable: false },
  tent:         { name: "tent",           icon: "⛺", walkable: false },
  kampvuur:     { name: "kampvuur",       icon: "🔥", walkable: false },
  waterput:     { name: "waterput",       icon: "🪣", walkable: false },
  kist:         { name: "kist",           icon: "🧰", walkable: false },
  krat:         { name: "krat",           icon: "📦", walkable: false },
  palissade:    { name: "palissade",      icon: "🪵", walkable: false },
  muur:         { name: "muur",           icon: "🧱", walkable: false },
  wachttoren:   { name: "wachttoren",     icon: "🗼", walkable: false },
  orchut:       { name: "orchut",         icon: "🛖", walkable: false },
  huisje:       { name: "huisje",         icon: "🏠", walkable: false },
  droogrek:     { name: "droogrek",       icon: "🪜", walkable: false },
  zuil:         { name: "zuil",           icon: "🏛️", walkable: false },
  totem:        { name: "totem",          icon: "🗿", walkable: false },
  schatkist:    { name: "schatkist",      icon: "💰", walkable: false },
  houtstapel:   { name: "houtstapel",     icon: "🪵", walkable: false },
  graanzak:     { name: "graanzak",       icon: "💰", walkable: false },
  emmer:        { name: "emmer",          icon: "🪣", walkable: false },
  voerbak:      { name: "voerbak",        icon: "🌾", walkable: false },
  ketel:        { name: "ketel",          icon: "🍲", walkable: false },
  bakoven:      { name: "bakoven",        icon: "🔥", walkable: false },
  hakblok:      { name: "hakblok",        icon: "🪓", walkable: false },
  kookvuur:     { name: "kookvuur",       icon: "🍲", walkable: false },
  haard:        { name: "haard",          icon: "🔥", walkable: false },
  deur:         { name: "deur",           icon: "🚪", walkable: false },
  hek:          { name: "hek",            icon: "🚧", walkable: false },
  // -- blad 2 (assets/atlas2.png): moeras --
  paalhut:      { name: "paalhut",        icon: "🛖", walkable: false },
  moerashut:    { name: "moerashut",      icon: "🛖", walkable: false },
  poortbanier:  { name: "poortbanier",    icon: "🚩", walkable: false },
  riet:         { name: "riet",           icon: "🌾", walkable: false },
  schedeltotem: { name: "schedeltotem",   icon: "💀", walkable: false },
  moeraspot:    { name: "moeraspot",      icon: "🏺", walkable: false },
  waterlelie:   { name: "waterlelie",     icon: "🪷", walkable: false },
  mosstronk:    { name: "mosstronk",      icon: "🪵", walkable: false },
  gifkolf:      { name: "gifkolf",        icon: "🧪", walkable: false },
  lantaarnpaal: { name: "lantaarnpaal",   icon: "🏮", walkable: false },
  mosrotsen:    { name: "mosrotsen",      icon: "🪨", walkable: false },
  heksenketel:  { name: "heksenketel",    icon: "🍲", walkable: false },
  giffles:      { name: "giffles",        icon: "🧪", walkable: false },
  flesmand:     { name: "flesmand",       icon: "🧺", walkable: false },
  schedelstaf:  { name: "schedelstaf",    icon: "💀", walkable: false },
  stekelhut:    { name: "stekelhut",      icon: "🛖", walkable: false },
  speer:        { name: "speer",          icon: "🔱", walkable: false },
  // -- blad 2: woestijn --
  ruine:        { name: "ruïne",          icon: "🏛️", walkable: false },
  marktent:     { name: "marktent",       icon: "⛺", walkable: false },
  palmboom:     { name: "palmboom",       icon: "🌴", walkable: false },
  kruik:        { name: "kruik",          icon: "🏺", walkable: false },
  veldfles:     { name: "veldfles",       icon: "🫗", walkable: false },
  houtkist:     { name: "houten kist",    icon: "🧰", walkable: false },
  schorpioen:   { name: "schorpioen",     icon: "🦂", walkable: false },
  cactus:       { name: "cactus",         icon: "🌵", walkable: false },
  woestijnoven: { name: "woestijnoven",   icon: "🔥", walkable: false },
  kromzwaard:   { name: "kromzwaard",     icon: "🗡️", walkable: false },
  marktkraam:   { name: "marktkraam",     icon: "🏪", walkable: false },
  kameel:       { name: "kameel",         icon: "🐫", walkable: false },
  woestijnput:  { name: "woestijnput",    icon: "🪣", walkable: false },
  tapijtrol:    { name: "tapijtrol",      icon: "🧶", walkable: false },
  koopman:      { name: "koopmansbeeld",  icon: "🗿", walkable: false },
  // -- blad 2: sneeuw --
  sneeuwden:    { name: "sneeuwden",      icon: "🌲", walkable: false },
  sneeuwrots:   { name: "sneeuwrots",     icon: "🏔️", walkable: false },
  sneeuwtent:   { name: "sneeuwtent",     icon: "⛺", walkable: false },
  lantaarn:     { name: "lantaarn",       icon: "🏮", walkable: false },
  ijskist:      { name: "ijskist",        icon: "🧰", walkable: false },
  slee:         { name: "slee",           icon: "🛷", walkable: false },
  ijstotem:     { name: "ijstotem",       icon: "🗿", walkable: false },
  ijskristal:   { name: "ijskristal",     icon: "💎", walkable: false },
  ijsput:       { name: "ijsput",         icon: "🪣", walkable: false },
  schild:       { name: "schild",         icon: "🛡️", walkable: false },
  kelk:         { name: "kelk",           icon: "🏆", walkable: false },
  boog:         { name: "boog",           icon: "🏹", walkable: false },
  pijlkoker:    { name: "pijlkoker",      icon: "🏹", walkable: false },
  runensteen:   { name: "runensteen",     icon: "🪦", walkable: false },
  ijsboom:      { name: "ijsboom",        icon: "🌳", walkable: false },
  ijsbanier:    { name: "ijsbanier",      icon: "🏳️", walkable: false },
  ijsamulet:    { name: "ijsamulet",      icon: "💠", walkable: false },
  // -- blad 3 (assets/atlas3.png): moeras --
  steltenhut:     { name: "steltenhut",      icon: "🛖", walkable: false },
  moerasboom:     { name: "moerasboom",      icon: "🌳", walkable: false },
  padbeeld:       { name: "paddenbeeld",     icon: "🐸", walkable: false },
  kruidenpot:     { name: "kruidenpot",      icon: "🫙", walkable: false },
  moeraslantaarn: { name: "moeraslantaarn",  icon: "🏮", walkable: false },
  paddenstoelen:  { name: "paddenstoelen",   icon: "🍄", walkable: false },
  krokodilschedel:{ name: "krokodilschedel", icon: "💀", walkable: false },
  visfuik:        { name: "visfuik",         icon: "🧺", walkable: false },
  heksenput:      { name: "heksenput",       icon: "🕯️", walkable: false },
  beenderval:     { name: "beenderval",      icon: "🦴", walkable: false },
  // -- blad 3: woestijn --
  stenenpoort:    { name: "stenen poort",    icon: "🏛️", walkable: false },
  oase:           { name: "oase",            icon: "🌴", walkable: false },
  sultanstent:    { name: "sultanstent",     icon: "⛺", walkable: false },
  zonnewijzer:    { name: "zonnewijzer",     icon: "🕰️", walkable: false },
  bijenkorfoven:  { name: "bijenkorfoven",   icon: "🔥", walkable: false },
  woestijntempel: { name: "woestijntempel",  icon: "🛕", walkable: false },
  lastkameel:     { name: "lastkameel",      icon: "🐫", walkable: false },
  slangenbeeld:   { name: "slangenbeeld",    icon: "🐍", walkable: false },
  stenenhoofd:    { name: "stenen hoofd",    icon: "🗿", walkable: false },
  weegschaal:     { name: "weegschaal",      icon: "⚖️", walkable: false },
  obelisk:        { name: "obelisk",         icon: "🗼", walkable: false },
  // -- blad 3: sneeuw --
  ijsgrot:        { name: "ijsgrot",         icon: "🧊", walkable: false },
  waterton:       { name: "waterton",        icon: "🪣", walkable: false },
  sledehonden:    { name: "sledehonden",     icon: "🐕", walkable: false },
  ijsfontein:     { name: "ijsfontein",      icon: "⛲", walkable: false },
  vleesrek:       { name: "vleesrek",        icon: "🍖", walkable: false },
  ijslantaarn:    { name: "ijslantaarn",     icon: "🏮", walkable: false },
  blokhut:        { name: "blokhut",         icon: "🏠", walkable: false },
  ijsbron:        { name: "ijsbron",         icon: "⛲", walkable: false },
  ritueelring:    { name: "rituele ring",    icon: "⭕", walkable: false },
  hoorntotem:     { name: "hoorntotem",      icon: "🗿", walkable: false },
  gloeirune:      { name: "gloeiende rune",  icon: "🪦", walkable: false },
  // -- blad 3: elfen --
  elfenbron:      { name: "elfenbron",       icon: "⛲", walkable: false },
  elfenschild:    { name: "elfenschild",     icon: "🛡️", walkable: false },
  elfenkristal:   { name: "elfenkristal",    icon: "💎", walkable: false },
  bloemenboog:    { name: "bloemenboog",     icon: "🌸", walkable: false },
  elfenkelk:      { name: "elfenkelk",       icon: "🏆", walkable: false },
  elfendoek:      { name: "elfendoek",       icon: "🏳️", walkable: false },
  // -- blad 3: humans --
  uitkijktoren:   { name: "uitkijktoren",    icon: "🗼", walkable: false },
  kruiwagen:      { name: "kruiwagen",       icon: "🛒", walkable: false },
  stronkaambeeld: { name: "aambeeld op stronk", icon: "⚒️", walkable: false },
  humanvaandel:   { name: "humanvaandel",    icon: "🏳️", walkable: false },
  stenenput:      { name: "stenen put",      icon: "🪣", walkable: false },
  handkar:        { name: "handkar",         icon: "🛒", walkable: false },
  rijdier:        { name: "rijdier",         icon: "🐎", walkable: false },
  klok:           { name: "klok",            icon: "🔔", walkable: false },
  // -- blad 3: orcs --
  stekelpalissade:{ name: "stekelpalissade", icon: "🪵", walkable: false },
  oorlogstrom:    { name: "oorlogstrom",     icon: "🥁", walkable: false },
  beenderhek:     { name: "beenderhek",      icon: "🦴", walkable: false },
  orcvaandel:     { name: "orcvaandel",      icon: "🚩", walkable: false },
  vuurkorf:       { name: "vuurkorf",        icon: "🔥", walkable: false },
  kooi:           { name: "kooi",            icon: "⛓️", walkable: false },
  orcidool:       { name: "orcidool",        icon: "🗿", walkable: false },
  // -- blad 4 (assets/castle.png): kasteel --
  kasteeltoren:   { name: "kasteeltoren",    icon: "🏰", walkable: false },
  valpoort:       { name: "valpoort",        icon: "🚪", walkable: false },
  burchttoren:    { name: "burchttoren",     icon: "🏰", walkable: false },
  lier:           { name: "lier",            icon: "⚙️", walkable: false },
  wapenschild:    { name: "wapenschild",     icon: "🛡️", walkable: false },
  sleutels:       { name: "sleutelbos",      icon: "🗝️", walkable: false },
  celdeur:        { name: "celdeur",         icon: "🚪", walkable: false },
  poortboog:      { name: "poortboog",       icon: "🏛️", walkable: false },
  fakkel:         { name: "fakkel",          icon: "🔥", walkable: false },
  vuurschaal:     { name: "vuurschaal",      icon: "🔥", walkable: false },
  kroon:          { name: "kroon",           icon: "👑", walkable: false },
  kasteelkist:    { name: "kasteelkist",     icon: "🧰", walkable: false },
  zwaard:         { name: "zwaard",          icon: "🗡️", walkable: false },
  morgenster:     { name: "morgenster",      icon: "⚔️", walkable: false },
  spiesenrek:     { name: "spiesenrek",      icon: "🔱", walkable: false },
  harnas:         { name: "harnas",          icon: "🛡️", walkable: false },
  ridderhelm:     { name: "ridderhelm",      icon: "⛑️", walkable: false },
  malienkolder:   { name: "maliënkolder",    icon: "⛓️", walkable: false },
  rolkoker:       { name: "rolkoker",        icon: "📜", walkable: false },
  lessenaar:      { name: "lessenaar",       icon: "📖", walkable: false },
  verrekijker:    { name: "verrekijker",     icon: "🔭", walkable: false },
  glasraam:       { name: "glasraam",        icon: "🪟", walkable: false },
  kasteelvaandel: { name: "kasteelvaandel",  icon: "🏳️", walkable: false },
  waterspuwer:    { name: "waterspuwer",     icon: "🗿", walkable: false },
  kasteelbrug:    { name: "kasteelbrug",     icon: "🌉", walkable: false },
  ballista:       { name: "ballista",        icon: "🏹", walkable: false },
  stormram:       { name: "stormram",        icon: "🪵", walkable: false },
  kasteelklok:    { name: "kasteelklok",     icon: "🔔", walkable: false },
  boeien:         { name: "boeien",          icon: "⛓️", walkable: false },
  wijnvat:        { name: "wijnvat",         icon: "🛢️", walkable: false },
  voorraadkist:   { name: "voorraadkist",    icon: "📦", walkable: false },
  meelzak:        { name: "meelzak",         icon: "💰", walkable: false },
  feesttafel:     { name: "feesttafel",      icon: "🍗", walkable: false },
  bokaal:         { name: "bokaal",          icon: "🏆", walkable: false },
  kandelaar:      { name: "kandelaar",       icon: "🕯️", walkable: false },
  schouw:         { name: "schouw",          icon: "🔥", walkable: false },
  dakput:         { name: "put met dakje",   icon: "🪣", walkable: false },
  kaartentafel:   { name: "kaartentafel",    icon: "🗺️", walkable: false },
  paardenstal:    { name: "paardenstal",     icon: "🐎", walkable: false },
  ruif:           { name: "ruif",            icon: "🌾", walkable: false },
  drinkbak:       { name: "drinkbak",        icon: "💧", walkable: false },
  zadel:          { name: "zadel",           icon: "🐎", walkable: false },
  hoofdstel:      { name: "hoofdstel",       icon: "🐎", walkable: false },
  teugels:        { name: "teugels",         icon: "🐎", walkable: false },
  touwrol:        { name: "touwrol",         icon: "🪢", walkable: false },
  hoefijzer:      { name: "hoefijzer",       icon: "🧲", walkable: false },
  smidsaambeeld:  { name: "smidsaambeeld",   icon: "⚒️", walkable: false },
  smidsvuur:      { name: "smidsvuur",       icon: "🔥", walkable: false },
  smidshamer:     { name: "smidshamer",      icon: "🔨", walkable: false },
  borstels:       { name: "borstels",        icon: "🧹", walkable: false },
  graanemmer:     { name: "graanemmer",      icon: "🪣", walkable: false },
  hooivork:       { name: "hooivork",        icon: "🔱", walkable: false },
  mestvork:       { name: "mestvork",        icon: "🔱", walkable: false },
  stallantaarn:   { name: "stallantaarn",    icon: "🏮", walkable: false },
  gereedschapsrek:{ name: "gereedschapsrek", icon: "🧰", walkable: false },
  wagenwiel:      { name: "wagenwiel",       icon: "☸️", walkable: false },
  kar:            { name: "kar",             icon: "🛒", walkable: false },
  oefenpaal:      { name: "oefenpaal",       icon: "🪵", walkable: false },
  voederzak:      { name: "voederzak",       icon: "💰", walkable: false },
  uithangbord:    { name: "uithangbord",     icon: "🪧", walkable: false },
  orctent:        { name: "orctent",         icon: "⛺", walkable: false },
  slagtandrek:    { name: "slagtandrek",     icon: "🦴", walkable: false },
  schedelpaal:    { name: "schedelpaal",     icon: "💀", walkable: false },
  orcschild:      { name: "orcschild",       icon: "🛡️", walkable: false },
  strijdbijl:     { name: "strijdbijl",      icon: "🪓", walkable: false },
  hakmes:         { name: "hakmes",          icon: "🔪", walkable: false },
  vuurpot:        { name: "vuurpot",         icon: "🔥", walkable: false },
  trom:           { name: "trom",            icon: "🥁", walkable: false },
  orckooi:        { name: "orckooi",         icon: "⛓️", walkable: false },
  orcketel:       { name: "orcketel",        icon: "🍲", walkable: false },
  schedelhoop:    { name: "schedelhoop",     icon: "💀", walkable: false },
  werkbank:       { name: "werkbank",        icon: "🪚", walkable: false },
  touwlus:        { name: "touwlus",         icon: "🪢", walkable: false },
  heupfles:       { name: "heupfles",        icon: "🫗", walkable: false },
  orcstandaard:   { name: "orcstandaard",    icon: "🚩", walkable: false },
  schedelidool:   { name: "schedelidool",    icon: "💀", walkable: false },
  // -- blad 5 (assets/dogpark.png): hondenpark --
  frisbee:        { name: "frisbee",         icon: "🥏", walkable: false },
  stok:           { name: "stok",            icon: "🪵", walkable: false },
  hondenbot:      { name: "hondenbot",       icon: "🦴", walkable: false },
  touwring:       { name: "touwring",        icon: "⭕", walkable: false },
  hondenfluit:    { name: "hondenfluit",     icon: "📯", walkable: false },
  waterkom:       { name: "waterkom",        icon: "💧", walkable: false },
  stenentrog:     { name: "stenen trog",     icon: "💧", walkable: false },
  voerkom:        { name: "voerkom",         icon: "🥣", walkable: false },
  regenton:       { name: "regenton",        icon: "🛢️", walkable: false },
  brokkenzak:     { name: "brokkenzak",      icon: "💰", walkable: false },
  hondenkoekje:   { name: "hondenkoekje",    icon: "🍪", walkable: false },
  hondenlijn:     { name: "hondenlijn",      icon: "🪢", walkable: false },
  halsband:       { name: "halsband",        icon: "⭕", walkable: false },
  stekelhalsband: { name: "stekelhalsband",  icon: "⭕", walkable: false },
  muilkorf:       { name: "muilkorf",        icon: "🐕", walkable: false },
  penning:        { name: "hondenpenning",   icon: "🏷️", walkable: false },
  hondenhok:      { name: "hondenhok",       icon: "🏠", walkable: false },
  orchondenhok:   { name: "orchondenhok",    icon: "🛖", walkable: false },
  kennel:         { name: "kennel",          icon: "⛓️", walkable: false },
  omheining:      { name: "omheining",       icon: "🚧", walkable: false },
  tuinpoort:      { name: "tuinpoort",       icon: "🚪", walkable: false },
  wegwijzer:      { name: "wegwijzer",       icon: "🪧", walkable: false },
  vuilnisvat:     { name: "vuilnisvat",      icon: "🗑️", walkable: false },
  schep:          { name: "schep",           icon: "🪏", walkable: false },
  hark:           { name: "hark",            icon: "🧹", walkable: false },
  spitvork:       { name: "spitvork",        icon: "🔱", walkable: false },
  modderplas:     { name: "modderplas",      icon: "🟫", walkable: false },
  modderpoot:     { name: "pootafdruk",      icon: "🐾", walkable: false },
  grasheuvel:     { name: "grasheuvel",      icon: "🌿", walkable: false },
  paddenstronk:   { name: "boomstronk",      icon: "🪵", walkable: false },
  lijnpaal:       { name: "lijnpaal",        icon: "🪵", walkable: false },
  touwpaal:       { name: "touwpaal",        icon: "🪵", walkable: false },
  slalompalen:    { name: "slalompalen",     icon: "🏁", walkable: false },
  horde:          { name: "horde",           icon: "🚧", walkable: false },
  springschans:   { name: "springschans",    icon: "🪜", walkable: false },
  hondentunnel:   { name: "hondentunnel",    icon: "🕳️", walkable: false },
  vijver:         { name: "vijver",          icon: "💧", walkable: false },
  fontein:        { name: "fontein",         icon: "⛲", walkable: false },
  schaduwdoek:    { name: "schaduwdoek",     icon: "⛱️", walkable: false },
  picknicktafel:  { name: "picknicktafel",   icon: "🧺", walkable: false },
  parklantaarn:   { name: "parklantaarn",    icon: "🏮", walkable: false },
  parkfakkel:     { name: "parkfakkel",      icon: "🔥", walkable: false },
  vuurkuil:       { name: "vuurkuil",        icon: "🔥", walkable: false },
  bolderkar:      { name: "bolderkar",       icon: "🛒", walkable: false },
  hondenslee:     { name: "hondenslee",      icon: "🛷", walkable: false },
  hondenmand:     { name: "hondenmand",      icon: "🧺", walkable: false },
  strobedje:      { name: "strobedje",       icon: "🌾", walkable: false },
  hondenkooi:     { name: "hondenkooi",      icon: "⛓️", walkable: false },
  wolfskop:       { name: "wolfskop",        icon: "🐺", walkable: false },
  pootje:         { name: "pootje",          icon: "🐾", walkable: false },
  strijdhond:     { name: "strijdhond",      icon: "🐕", walkable: false },
  jachthond:      { name: "jachthond",       icon: "🐕", walkable: false },
  herdershond:    { name: "herdershond",     icon: "🐕", walkable: false },
  kettinghond:    { name: "kettinghond",     icon: "🐕", walkable: false },
  vechthond:      { name: "vechthond",       icon: "🐕", walkable: false },
  schoothondje:   { name: "schoothondje",    icon: "🐶", walkable: false },
  // ---- wel betreedbaar ----
  hondenbrug:     { name: "hondenbrug",      icon: "🌉", walkable: true },
  loopplank:      { name: "loopplank",       icon: "🪜", walkable: true },
  steenplateau:   { name: "stenen plateau",  icon: "⬜", walkable: true },
  troon:          { name: "troon",           icon: "🪑", walkable: true },
  beendertroon:   { name: "beendertroon",    icon: "🪑", walkable: true },
  vachtbed:       { name: "vachtbed",        icon: "🛏️", walkable: true },
  hooibaal:       { name: "hooibaal",        icon: "🌾", walkable: true },
  trap:           { name: "trap",            icon: "🪜", walkable: true },
  steiger:        { name: "steiger",         icon: "🪵", walkable: true },
  touwbrug:       { name: "touwbrug",        icon: "🌉", walkable: true },
  ijsbrug:        { name: "ijsbrug",         icon: "🌉", walkable: true },
  elfentroon:     { name: "elfentroon",      icon: "🪑", walkable: true },
  beenderbank:    { name: "beenderbank",     icon: "🛏️", walkable: true },
  strobaal:     { name: "strobaal",       icon: "🌾", walkable: true },
  tapijt:       { name: "tapijt",         icon: "🟥", walkable: true },
  bank:         { name: "tafel met bank", icon: "🪑", walkable: true },
  bed:          { name: "bed",            icon: "🛏️", walkable: true },
  orcbed:       { name: "orcbed",         icon: "🛏️", walkable: true },
  ladder:       { name: "ladder",         icon: "🪜", walkable: true },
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

// "naast" = boven, onder, links, rechts - en ALLEEN binnen dezelfde kamer (nooit door een muur)
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function makeBoard(puzzle) {
  const n = puzzle.size;
  const obj = {};
  for (const o of puzzle.objects) obj[`${o.r},${o.c}`] = o.type;
  const rug = {};
  for (const g of puzzle.rugs ?? [])
    for (let r = g.r; r < g.r + g.h; r++)
      for (let c = g.c; c < g.c + g.w; c++) rug[`${r},${c}`] = g.type;
  return {
    n,
    room: (r, c) => puzzle.layout[r][c],
    obj: (r, c) => obj[`${r},${c}`] ?? null,
    rug: (r, c) => rug[`${r},${c}`] ?? null,
    walkable: (r, c) => {
      const t = obj[`${r},${c}`];
      return !t || OBJECTS[t].walkable;
    },
    // buren voor "naast": op het bord én in dezelfde kamer
    neighbours(r, c) {
      const room = puzzle.layout[r][c];
      return DIRS.map(([dr, dc]) => [r + dr, c + dc])
        .filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && puzzle.layout[a][b] === room);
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
  for (let r = 0; r < B.n; r++)
    for (let c = 0; c < B.n; c++)
      if (B.walkable(r, c) && (person.rules ?? []).every(rule => unaryOk(rule, r, c, B) !== false)) n++;
  return n;
}

// Algemene feiten over de hele plaats delict.
export function factOk(fact, pos, puzzle, B) {
  const inRoom = (room) => puzzle.people.filter(p => B.room(...pos[p.id]) === room);
  switch (fact.type) {
    case "roomEmpty":     return inRoom(fact.room).length === 0;
    case "noKindInRoom":  return !inRoom(fact.room).some(p => p.kind === fact.kind);
    case "roomCount":     return inRoom(fact.room).length === fact.count;
    default:              throw new Error(`Onbekend feit: ${fact.type}`);
  }
}

export function findKiller(puzzle, pos, B = makeBoard(puzzle)) {
  const victim = puzzle.people.find(p => p.kind === "victim");
  const vRoom = B.room(...pos[victim.id]);
  const withVictim = puzzle.people.filter(p => p !== victim && B.room(...pos[p.id]) === vRoom);
  return withVictim.length === 1 ? withVictim[0] : null;
}

// Geeft alle oplossingen (tot max) terug als { personId: [r, c] }.
export function solve(puzzle, max = 2) {
  const B = makeBoard(puzzle);
  const people = puzzle.people;
  const facts = puzzle.facts ?? [];

  // kandidaten per persoon
  const cand = people.map(p => {
    const list = [];
    for (let r = 0; r < B.n; r++)
      for (let c = 0; c < B.n; c++) {
        if (!B.walkable(r, c)) continue;
        if ((p.rules ?? []).every(rule => unaryOk(rule, r, c, B) !== false)) list.push([r, c]);
      }
    return list;
  });

  // personen met de minste kandidaten eerst = sneller
  const order = people.map((p, i) => i).sort((a, b) => cand[a].length - cand[b].length);
  const usedR = new Set(), usedC = new Set();
  const pos = {};
  const out = [];

  (function bt(k) {
    if (out.length >= max) return;
    if (k === order.length) {
      const ok =
        people.every(p => (p.rules ?? []).every(rule =>
          unaryOk(rule, ...pos[p.id], B) !== null || fullOk(rule, p.id, pos, puzzle, B))) &&
        facts.every(f => factOk(f, pos, puzzle, B)) &&
        findKiller(puzzle, pos, B) !== null;
      if (ok) out.push(structuredClone(pos));
      return;
    }
    const i = order[k];
    for (const [r, c] of cand[i]) {
      if (usedR.has(r) || usedC.has(c)) continue;
      usedR.add(r); usedC.add(c); pos[people[i].id] = [r, c];
      bt(k + 1);
      usedR.delete(r); usedC.delete(c); delete pos[people[i].id];
    }
  })(0);

  return out;
}
