/* English pack. Only downloaded when the page is shown in English.
   translate() overwrites the Spanish names and texts in the data before the map is built. */

const REGIONS = {
  D: 'Deep Core', N: 'Core Worlds', C: 'Colonies', I: 'Inner Rim', X: 'Expansion Region', M: 'Mid Rim',
  E: 'Outer Rim', H: 'Hutt Space', W: 'Wild Space', U: 'Unknown Regions',
};
/* "in the …" phrase used by the generated descriptions */
const IN_REGION = {
  D: 'in the Deep Core', N: 'in the Core Worlds', C: 'in the Colonies', I: 'in the Inner Rim', X: 'in the Expansion Region',
  M: 'in the Mid Rim', E: 'in the Outer Rim', H: 'in Hutt Space', W: 'in Wild Space', U: 'in the Unknown Regions',
};
const LOOKS = {
  city: 'City world', ocean: 'Oceans and continents', forest: 'Forests', plains: 'Grasslands', desert: 'Desert',
  redrock: 'Arid rock', lava: 'Volcanic', ice: 'Ice', swamp: 'Swamps', rock: 'Rocky', gas: 'Gas giant',
  storm: 'Stormy ocean', tropic: 'Tropical archipelagos',
};
const TERRAIN = {
  d: 'deserts', f: 'forests', j: 'jungles', o: 'oceans', i: 'ice', s: 'swamps', c: 'cities', v: 'volcanoes', m: 'mountains',
  g: 'grasslands', r: 'rock', k: 'canyons', y: 'caves', x: 'crystals', a: 'islands', b: 'beaches', h: 'hills', C: 'industrial landscapes',
};
const ROUTES = ['Perlemian Trade Route', 'Corellian Run', 'Corellian Trade Spine', 'Rimma Trade Route', 'Hydian Way'];
const ERAS = {
  clon: { s: 'The Clone Wars', t: 'Clone Wars', n: 'Fall of the Jedi, Clone Wars', f: { a: 'Republic', b: 'Separatists', c: 'Hutt clans', n: 'Neutral' }, ft: { a: 'Republic', b: 'Separatists', c: 'Hutts', n: 'Neutral' } },
  civil: { s: 'Galactic Civil War', t: 'Civil War', n: 'Age of Rebellion, Galactic Civil War', f: { a: 'Rebel Alliance', b: 'Empire', c: 'Hutt clans', n: 'Neutral' }, ft: { a: 'Rebels', b: 'Empire', c: 'Hutts', n: 'Neutral' } },
  nueva: { s: 'New Republic Era', t: 'New Republic', n: 'New Republic, from Endor onwards', f: { a: 'New Republic', b: 'Imperial Remnant', d: 'Sovereign Latitudes', c: 'Hutt clans', n: 'Neutral' }, ft: { a: 'New Rep.', b: 'Remnant', d: 'Latitudes', c: 'Hutts', n: 'Neutral' } },
};
const NAMES = {};

const PLANETS = {
  muunilinst: 'Homeworld of the Muun and one of the great financial centres of the galaxy, tied to the InterGalactic Banking Clan.',
  carlac: 'Blue sand deserts at the equator and snowy forests further north. Death Watch made camp here during its exile.',
  ilum: 'Snowbound planet where Jedi initiates came to find their kyber crystal. The First Order hollowed it out and turned it into Starkiller Base.',
  exegol: 'It was green until the Sith arrived. In that storm-wracked desert, the Sith Eternal cult hid Palpatine and built his final fleet.',
  pabu: 'Small islands that sheltered people displaced by the Clone Wars. Phee Genoa brought the Bad Batch here.',
  zeffo: 'Cliffs, grass and a wind charged with electromagnetism. Cal Kestis explored the tombs of the civilization that gave it its name.',
  lahmu: 'A ringed farming world with barely a handful of settlers. The Erso family hid here until Krennic came for Galen.',
  bogano: 'It did not appear on Imperial charts. Among its mesas and wetlands lies a Zeffo Vault opened by Jedi Master Eno Cordova.',
  dantooine: 'Endless grasslands in the galactic north. The Alliance once had a base here, already abandoned when Leia gave its name to Tarkin.',
  mygeeto: 'An icy, crystalline world, fought over ever since it was discovered. The lurmen come from here, and Ki-Adi-Mundi died here at the hands of his clones.',
  serenno: 'Forests and mountains ruled by the house that gave it its name. Its most famous count, Dooku, led the Separatist Confederacy.',
  ajankloss: 'A moon of dense jungle. Luke trained Leia here, and years later the Resistance chose it as its last base.',
  yavin: 'Jungle moon of a red gas giant. Luthen Rael’s network met here before the Alliance set up the base that destroyed the Death Star.',
  aldhani: 'Highlands where Cassian Andor and a small rebel crew stole an entire sector’s payroll from the Empire.',
  dathomir: 'A reddish light bathes this world marked by the dark side. It is home to the Nightsisters and the birthplace of Maul.',
  ithor: 'The Ithorians hold their jungles sacred, and hunting in them is a serious crime.',
  taris: 'A planet-wide city fallen on hard times. Among swamps, yellow fog and crashed ships, people live in stacked containers.',
  mandalore: 'Cradle of the Mandalorians, warrior clans who once fought the Jedi. Wars and the Imperial Purge left its surface devastated.',
  ordmantell: 'The Corellians built a Republic military depot here. Homeworld of the savrips, it served as a base for the Bad Batch while they worked for Cid.',
  concorddawn: 'A war tore away nearly a third of its mass, which still floats around it. The Mandalorian Protectors guard this passage.',
  shili: 'Brightly coloured grasslands where the Togruta evolved, the people of Ahsoka Tano and Shaak Ti.',
  ferrix: 'A rocky, rust-coloured world of scrappers and working families. Cassian Andor grew up here, and his mother’s funeral sparked a revolt.',
  cantonica: 'A Corporate Sector desert with a single jewel, Canto Bight. In its casino, fortunes made selling weapons change hands.',
  zygerria: 'Hot plateaus and plains of the Zygerrians, who built an empire on the slave trade.',
  malachor: 'A rocky wasteland where an ancient battle turned Jedi and Sith to stone. Ahsoka faced Vader in the Sith temple buried beneath the surface.',
  moraband: 'The ancient Korriban, homeworld of the Sith. Its Valley of the Dark Lords holds the tomb of Darth Bane, author of the Rule of Two.',
  florrum: 'A sulphurous desert dotted with geysers. The pirate Hondo Ohnaka kept his hideout here until Grievous’s troops arrived.',
  raxus: 'A beautiful, temperate world the Confederacy chose as its capital. The Separatist Parliament met here.',
  felucia: 'A humid jungle of impossible colours where nysillin is grown. It was the seat of the Commerce Guild, and Aayla Secura died here during Order 66.',
  corvus: 'Its forests were burned to fuel shipbuilding. In the walled city of Calodan, Din Djarin found Ahsoka Tano.',
  lolasayu: 'A cataclysm exposed the core of this volcanic world with its purple glow. It housed the Citadel, a prison built to hold Jedi.',
  moncala: 'The Mon Calamari and the Quarren share this ocean under two suns. Their great ships gave the Rebellion a fleet, with Ackbar at its head.',
  atollon: 'A remote world where only the Bendu lived, a being apart from both light and dark. Phoenix Cell based itself here until Thrawn found it.',
  lothal: 'It welcomed the Empire for the promise of jobs and ended up occupied and polluted. The Spectres cell, with Ezra Bridger, drove it out.',
  iego: 'They say a thousand moons surround it, and on one of them live the so-called angels. In the Clone Wars, the Separatists blockaded the planet.',
  jabiim: 'A mining world few have heard of. The Hidden Path had a safe house here to protect persecuted Jedi.',
  kijimi: 'Icy mountains that went from spiritual retreat to criminal haven. It is Zorii Bliss’s world.',
  saleucami: 'Its name means oasis. Its settlers only wanted to stay out of the Clone Wars, but the front line reached them anyway.',
  kessel: 'Hidden inside the Akkadese Maelstrom. The north lives off spice mines worked by slaves, while the south keeps green sanctuaries.',
  eadu: 'Relentless storms over rocky peaks. Galen Erso and his team researched kyber crystals here for the Death Star.',
  toydaria: 'Forests and marshes under a greenish fog. It is the world of the Toydarians, such as Watto and King Katuunko.',
  nalhutta: 'A sweltering swamp where the Hutts come from and where their Grand Council meets. Much of the galaxy’s crime is run from here.',
  csilla: 'Frozen capital of the Chiss Ascendancy, almost unknown to the rest of the galaxy. It is the homeworld of Grand Admiral Thrawn’s people.',
  jedha: 'A cold desert moon, holy to those who believe in the Force. The Empire stripped its kyber and tested the Death Star on the Holy City.',
  jakku: 'A remote desert almost nobody cared about. In 5 ABY it hosted the last great battle against the Empire, and Rey grew up among the wreckage.',
  ahchto: 'An ocean dotted with green islands, birthplace of the Jedi Order. Luke Skywalker withdrew here, alongside the first Jedi texts.',
  bracca: 'A ship-breaking world. The Scrapper Guild tears warships apart here, and Cal Kestis hid among its workers after Order 66.',
  brentaal: 'It grew at the crossing of the Hydian Way and the Perlemian Trade Route, one of the busiest trade hubs in the Core.',
  chandrila: 'Homeworld of Mon Mothma, who represented it in the Senate before leading the Rebellion. Ben Solo, son of Leia and Han, was also born here.',
  onderon: 'A jungle world that sided with the Separatists in the Clone Wars. A rebel group that included Saw and Steela Gerrera rose against that government.',
  kashyyyk: 'Wroshyr trees cover the world of the Wookiees, homeworld of Chewbacca. The Czerka Corporation enslaved its people millennia before the Empire did.',
  coruscant: 'A single city thousands of levels deep covers the whole planet. It was capital of the Republic and the Empire, home of the Senate and the Jedi Temple, and the crossroads of the great trade routes that made it rich.',
  alderaan: 'A mountainous, peaceful world famous for its beauty. Queen Breha Organa ruled while her husband, Bail, held its seat in the Senate. The first Death Star destroyed it.',
  umbara: 'They call it the Shadow World because sunlight never reaches its surface. It left the Republic during the Clone Wars, and retaking it took a brutal campaign.',
  kuat: 'Its shipyards form a ring around the planet. Kuat Drive Yards armed the Republic here and, later, the Empire.',
  tython: 'A green world saturated with the Force, tied to the origins of the Jedi Order. The Deep Core routes shifted, it was cut off and passed into legend.',
  cato: 'Prosperous world of the Neimoidians, with cities hanging between mist-covered crags. The Trade Federation had its headquarters here.',
  corellia: 'A land of pilots and shipyards: everything from starfighters to Star Destroyers came from here, as well as the YT-1300 freighter, the model of the Millennium Falcon. Homeworld of Han Solo.',
  duro: 'A stop on the Corellian Trade Spine and home of the Duros. The bounty hunter Cad Bane grew up among them.',
  daiyu: 'A lawless city of neon, smuggling and bounty hunters. Obi-Wan Kenobi came here looking for young Leia.',
  hosnian: 'An urban, cosmopolitan world. The New Republic, which rotated its capital, had its Senate here when Starkiller Base wiped out the whole system.',
  denon: 'An ancient, conservative city-world, comparable to Coruscant. It lies where the Corellian Run and the Hydian Way cross.',
  pasaana: 'Home of the Aki-Aki, who fill the desert with colour during the Festival of the Ancestors. Rey and her friends followed the trail to Exegol here.',
  devaron: 'A temperate jungle where the Devaronians come from. It keeps an ancient Jedi temple, and was a battlefield in both the Clone Wars and the Civil War.',
  fondor: 'Dozens of orbital shipyards turned it into the Empire’s factory. The Alliance attacked it twice in the final stage of the war.',
  ghorman: 'Famous for its silk and serge: no up-and-coming fashion designer skipped a visit. The Imperial crackdown on its protests outraged the galaxy.',
  batuu: 'The very edge of the known galaxy. The petrified trunks of ancient trees, the spires, rise above Black Spire Outpost.',
  takodana: 'Forests and small lakes in neutral territory. Travellers stopped at Maz Kanata’s castle before heading into the frontier.',
  endor: 'The largest moon of the giant Endor, covered in forest and home to the Ewoks. The second Death Star was shielded from here.',
  morak: 'A Wild Space jungle where an Imperial holdout secretly refined rhydonium. Mando and Migs Mayfeld slipped in disguised.',
  bespin: 'A tibanna-rich gas giant that preferred not to take sides. In its Cloud City, Vader set his trap for Luke and froze Han Solo.',
  hoth: 'Sixth planet of its system, land of wampas and tauntauns. The Alliance’s Echo Base fell here to Imperial walkers.',
  koboh: 'Rugged cliffs next to the Koboh Abyss nebula, which hides the planet Tanalorr. Cal Kestis searched here for the compasses to reach it.',
  vandor: 'An icy frontier with few settlers and more and more Imperials. Han and Beckett robbed the coaxium train here.',
  malastare: 'Its core holds a toxic fuel found nowhere else. It is the homeworld of the Dugs, although in the Senate it was the Gran who spoke for it.',
  naboo: 'The Gungans share this fertile world with the human Naboo. Padmé Amidala and Palpatine came from here, and its blockade revealed the return of the Sith.',
  crait: 'A crust of white salt covers its red mineral soil. It was a rebel outpost and, decades later, the Resistance’s last refuge against Kylo Ren.',
  sullust: 'Obsidian plains, rivers of lava and turquoise lakes. The Sullustans live underground, and the rebel fleet gathered here before Endor.',
  dqar: 'A lush world Leia Organa chose for the Resistance headquarters. The attack on Starkiller Base was planned from here.',
  eriadu: 'It lives off lommite exports under a sky blackened by industry. The Tarkin family built its power here.',
  dagobah: 'Unexplored swamps where the Force flows with rare purity. Yoda spent his exile here and completed Luke’s training.',
  bothawui: 'A gas giant ringed by asteroids, at the heart of Bothan Space. Anakin Skywalker ambushed Grievous’s fleet here.',
  scarif: 'A tropical paradise the Empire sealed off for its secret research. Rogue One stole the Death Star plans from its archive.',
  narkina: 'A moon covered in water. In its floating complexes, prisoners build parts without knowing what for, and almost nobody serves their sentence and walks out.',
  rodia: 'A swampy jungle whose cities shelter under domes. It is the world of the Rodians, such as Greedo.',
  christophsis: 'A crystal world invaded by Separatist droids. In that battle Anakin met his apprentice, Ahsoka Tano.',
  tatooine: 'Two suns scorch this desert, where many make a living pulling water from the air. Anakin and Luke Skywalker came from here, and Jabba ruled here.',
  geonosis: 'Beneath its rock spires ran the Confederacy’s largest droid foundries. The first battle of the Clone Wars was fought here.',
  trask: 'A moon of estuaries and fishing ports. Din Djarin met Bo-Katan Kryze and her Night Owls here.',
  savareen: 'Dunes beside a vast ocean, at the end of a spur of the Kessel Run. It is known for its brandy.',
  sorgan: 'Forests, ponds and villages that live off krill farming. Din Djarin and Cara Dune helped one of them get rid of some raiders.',
  ryloth: 'Homeworld of the Twi’leks, with jungles, valleys and volcanoes. Cham Syndulla defended it from the Separatists and then from the Empire.',
  nevarro: 'Lava fields around a booming port city. Greef Karga’s bounty hunters’ guild was based here.',
  polismassa: 'What is left of a shattered planet, among asteroids and far from any route. Luke and Leia were born in its clinic, and Padmé died there.',
  mustafar: 'It was a garden until Lady Corvax unleashed the power of the Bright Star to bring her husband back. Obi-Wan and Anakin fought among its lava, and Vader raised his castle here.',
  utapau: 'A windswept world whose people live inside enormous sinkholes. Obi-Wan defeated General Grievous here.',
  abafar: 'A uniform desert, the Void, where light casts no shadows. Beneath it lies rhydonium, a fuel as scarce as it is unstable.',
  kamino: 'Ocean and endless rain beyond the known routes. The tall, reserved Kaminoans raised the Republic’s clone army here.',
  kefbir: 'Endor’s ocean moon. The wreckage of the second Death Star fell into its sea, and Jannah’s tribe lived on its shores.',
  narshaddaa: 'The Smuggler’s Moon orbits Nal Hutta, entirely covered in city. Crime lords rule, and there is no shortage of work for bounty hunters.',
};

const NEBULAE = {
  akkadese: ['Akkadese Maelstrom', 'Gas, ice and giant rocks surround Kessel. The Kessel Run is the route charted through it, and inside lurk the Maw cluster and colossal creatures.'],
  kaliida: ['Kaliida Nebula', 'A crossing ground for the neebray, near Naboo. Anakin Skywalker flew through it with Shadow Squadron to get ahead of the Malevolence, which could not fit.'],
  abismokoboh: ['Koboh Abyss', 'A ship graveyard next to Koboh that smothers communications. Tanalorr hides inside, and only a special compass or the three aligned telescopes open the way.'],
  nebkijimi: ['Kijimi Nebula', 'Thick gas dotted with great masses of ice. Around 3 ABY pirates haunted it, among the wrecks of the ships lost inside.'],
  archeon: ['Archeon Nebula', 'Stars are born here, and its gas ignites if a proton torpedo hits it. Hera Syndulla took its smugglers’ passage to get Mon Mothma out of the Lothal sector.'],
  vulpinus: ['Vulpinus Nebula', 'Hiding place of the great Imperial fleet that Gallius Rax kept concealed after the Battle of Endor, the Ravager among its ships.'],
  ringali: ['Ringali Nebula', 'One of the most dangerous in the Core: its forces tore apart the moon Galitan.'],
  kur: ['Kur Nebula', 'A vivid green. The Republic and the Jedi crushed part of the Nihil here, sent to their deaths by their own leader, Marchion Ro.'],
  crushank: ['Crushank Nebulae', 'They hid the base where Doctor Cylo carried out his experiments for the Emperor, until Darth Vader found it.'],
  monsua: ['Monsua Nebula', 'It stretches across the Moddell sector, the same as Endor. Han Solo and Leia Organa passed through it during the Civil War.'],
};

const SHIPS = {
  libertysmisrule: ['Star Dreadnought', 'The former Imperial Annihilator. Eleodie Maracavanya took it in 5 ABY and founded a planetless pirate nation on board. Three Star Destroyers fleeing Jakku jumped here thinking it belonged to the Remnant, and Maracavanya destroyed them. It has no fixed position: it is shown near Jakku because of that episode.'],
};

/* Sustituye en los datos los nombres y textos en español por los ingleses. Se llama una vez, antes de montar el mapa. */
export function translate({ REGIONS: regions, LOOKS: looks, TERRAIN: terrain, MAIN_ROUTES, ERAS: eras, PLANETS: planets, NEBULAE: nebulae, SHIPS: ships }) {
  for (const k in regions) {
    regions[k].name = REGIONS[k];
    regions[k].inRegion = IN_REGION[k];
  }
  for (const k in looks) looks[k].name = LOOKS[k];
  for (const k in terrain) if (TERRAIN[k]) terrain[k].name = TERRAIN[k];
  MAIN_ROUTES.forEach((route, i) => (route.name = ROUTES[i]));
  for (const e in eras) {
    const en = ERAS[e];
    eras[e].short = en.s;
    eras[e].tiny = en.t;
    eras[e].name = en.n;
    for (const k in eras[e].factions) Object.assign(eras[e].factions[k], { name: en.f[k], tiny: en.ft[k] });
  }
  for (const row of planets) {
    if (NAMES[row[0]]) row[1] = NAMES[row[0]];
    if (row[6] && PLANETS[row[0]]) row[8] = PLANETS[row[0]];
  }
  for (const row of nebulae) [row[1], row[8]] = NEBULAE[row[0]];
  for (const row of ships) [row[5], row[8]] = SHIPS[row[0]];
}
