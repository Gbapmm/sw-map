/* Eras del selector y quién controla cada planeta en ellas.
   - short: rótulo del selector; tiny: rótulo abreviado para móvil; name: nombre completo (tooltip).
   - factions: a, b y c son los tres bandos principales de la era; d, uno extra (solo en algunas eras);
     n, los neutrales. Cada uno con name (leyenda y ficha) y tiny (leyenda en móvil). El orden de la leyenda es a, b, c, d, n.
   - members: ids de los planetas de cada bando. Los que no aparecen son neutrales. */
export const ERAS = {
  clon: {
    short: 'Las Guerras Clon',
    tiny: 'Guerras Clon',
    name: 'Caída de los Jedi, Guerras Clon',
    factions: {
      a: { name: 'República', tiny: 'República', color: '#e0604c' },
      b: { name: 'Separatistas', tiny: 'Separatistas', color: '#8fc0e6' },
      c: { name: 'Clanes hutt', tiny: 'Hutts', color: '#a7b444' },
      n: { name: 'Neutral', tiny: 'Neutral', color: '#9a958c' },
    },
    members: {
      a: 'coruscant chandrila alderaan kuat corellia fondor kashyyyk naboo kamino eriadu malastare sullust moncala rodia taris bothawui ryloth dantooine ilum hosnian duro brentaal denon devaron ghorman ithor shili bracca ordmantell christophsis lothal',
      b: 'geonosis mygeeto mustafar felucia utapau onderon saleucami cato muunilinst umbara lolasayu serenno raxus zygerria iego abafar',
      c: 'nalhutta tatooine narshaddaa',
    },
  },
  civil: {
    short: 'Guerra Civil Galáctica',
    tiny: 'Guerra Civil',
    name: 'Era de la Rebelión, Guerra Civil',
    factions: {
      a: { name: 'Alianza Rebelde', tiny: 'Rebeldes', color: '#e0604c' },
      b: { name: 'Imperio', tiny: 'Imperio', color: '#8fc0e6' },
      c: { name: 'Clanes hutt', tiny: 'Hutts', color: '#a7b444' },
      n: { name: 'Neutral', tiny: 'Neutral', color: '#9a958c' },
    },
    members: {
      a: 'yavin dantooine moncala crait',
      b: 'coruscant chandrila alderaan kuat corellia fondor kashyyyk eriadu sullust mustafar scarif kessel mandalore geonosis onderon malastare naboo taris kamino mygeeto ilum ryloth hosnian duro brentaal denon devaron ghorman ithor shili bracca ordmantell cato muunilinst umbara serenno raxus jedha ferrix aldhani narkina eadu daiyu vandor corvus jabiim zeffo exegol nevarro',
      c: 'nalhutta tatooine rodia narshaddaa',
    },
  },
  nueva: {
    short: 'Era de la Nueva República',
    tiny: 'Nueva República',
    name: 'Nueva República, Endor en adelante',
    factions: {
      a: { name: 'Nueva República', tiny: 'N. República', color: '#e0604c' },
      b: { name: 'Remanente Imperial', tiny: 'Remanente', color: '#8fc0e6' },
      d: { name: 'Latitudes Soberanas', tiny: 'Latitudes', color: '#c79bf0' },
      c: { name: 'Clanes hutt', tiny: 'Hutts', color: '#a7b444' },
      n: { name: 'Neutral', tiny: 'Neutral', color: '#9a958c' },
    },
    members: {
      a: 'endor chandrila moncala yavin naboo sullust bespin dantooine bothawui ryloth hosnian duro brentaal lothal ithor shili devaron denon coruscant corellia kashyyyk kuat fondor dqar ajankloss crait onderon bracca cato ghorman corvus',
      b: 'exegol ilum morak kijimi jakku eriadu muunilinst scarif',
      c: 'nalhutta narshaddaa',
    },
  },
};

/* Era con la que se abre el mapa la primera vez */
export const DEFAULT_ERA = 'civil';
