import type { WcCity } from './worldConquerorData';

export type WcMonumentArchetype =
  | 'eiffel'
  | 'big_ben'
  | 'brandenburg'
  | 'colosseum'
  | 'basil'
  | 'liberty'
  | 'capitol'
  | 'pyramids'
  | 'taj_mahal'
  | 'forbidden_city'
  | 'pagoda'
  | 'redeemer'
  | 'parthenon'
  | 'opera_house'
  | 'mayan_pyramid'
  | 'machu_picchu'
  | 'sagrada_familia'
  | 'hagia_sophia'
  | 'triumph_arch'
  | 'obelisk'
  | 'clock_tower'
  | 'cathedral_spire'
  | 'citadel_keep'
  | 'stupa'
  | 'modern_tower'
  | 'windmill'
  | 'lighthouse'
  | 'atomium';

export interface WcMonumentDef {
  id: string;
  name: string;
  archetype: WcMonumentArchetype;
}

/**
 * Monumento principal de cada uno de los 95 países soberanos del mapa mundial.
 * Se muestra en la capital del país (y como emblema nacional si no hay otro monumento específico).
 */
export const WORLD_COUNTRY_MONUMENTS: Record<string, WcMonumentDef> = {
  // === AMÉRICA DEL NORTE Y CARIBE ===
  canada: { id: 'cn_tower', name: 'Torre CN y Parlamento', archetype: 'modern_tower' },
  greenland: { id: 'nuuk_lighthouse', name: 'Faro Ártico de Nuuk', archetype: 'lighthouse' },
  usa: { id: 'us_capitol', name: 'Capitolio de Washington', archetype: 'capitol' },
  mexico: { id: 'teotihuacan', name: 'Pirámide de Teotihuacán', archetype: 'mayan_pyramid' },
  cuba: { id: 'capitolio_habana', name: 'Capitolio de La Habana', archetype: 'capitol' },
  dominican_rep: { id: 'alcazar_colon', name: 'Alcázar de Colón', archetype: 'citadel_keep' },
  guatemala: { id: 'tikal', name: 'Templo del Gran Jaguar (Tikal)', archetype: 'mayan_pyramid' },
  panama: { id: 'panama_canal_tower', name: 'Esclusas del Canal de Panamá', archetype: 'lighthouse' },

  // === AMÉRICA DEL SUR ===
  colombia: { id: 'monserrate', name: 'Santuario de Monserrate', archetype: 'cathedral_spire' },
  venezuela: { id: 'panteon_caracas', name: 'Panteón Nacional', archetype: 'obelisk' },
  guyana: { id: 'st_george_georgetown', name: 'Catedral de San Jorge', archetype: 'cathedral_spire' },
  ecuador: { id: 'mitad_del_mundo', name: 'Monumento Mitad del Mundo', archetype: 'obelisk' },
  peru: { id: 'machu_picchu_lima', name: 'Ciudadela Inca y Plaza Mayor', archetype: 'machu_picchu' },
  brazil: { id: 'brasilia_cathedral', name: 'Catedral de Brasilia', archetype: 'modern_tower' },
  bolivia: { id: 'tiwanaku', name: 'Puerta del Sol (Tiwanaku)', archetype: 'brandenburg' },
  paraguay: { id: 'panteon_asuncion', name: 'Panteón de los Héroes', archetype: 'capitol' },
  uruguay: { id: 'palacio_salvo', name: 'Palacio Salvo', archetype: 'clock_tower' },
  chile: { id: 'la_moneda', name: 'Palacio de La Moneda', archetype: 'parthenon' },
  argentina: { id: 'obelisco_ba', name: 'Obelisco de Buenos Aires', archetype: 'obelisk' },

  // === EUROPA OCCIDENTAL Y NÓRDICA ===
  iceland: { id: 'hallgrimskirkja', name: 'Iglesia Hallgrímskirkja', archetype: 'lighthouse' },
  ireland: { id: 'dublin_spire', name: 'Castillo de Dublín', archetype: 'citadel_keep' },
  uk: { id: 'big_ben', name: 'Big Ben (Palacio de Westminster)', archetype: 'big_ben' },
  portugal: { id: 'torre_belem', name: 'Torre de Belém', archetype: 'citadel_keep' },
  spain: { id: 'palacio_real_madrid', name: 'Puerta de Alcalá y Palacio Real', archetype: 'triumph_arch' },
  france: { id: 'torre_eiffel', name: 'Torre Eiffel', archetype: 'eiffel' },
  belgium: { id: 'atomium_brussels', name: 'Atomium de Bruselas', archetype: 'atomium' },
  netherlands: { id: 'molinos_kinderdijk', name: 'Molinos de Kinderdijk', archetype: 'windmill' },
  switzerland: { id: 'zytglogge', name: 'Torre del Reloj (Zytglogge)', archetype: 'clock_tower' },
  germany: { id: 'puerta_brandeburgo', name: 'Puerta de Brandeburgo', archetype: 'brandenburg' },
  denmark: { id: 'frederiks_church', name: 'Castillo de Rosenborg', archetype: 'cathedral_spire' },
  italy: { id: 'coliseo', name: 'Coliseo Romano', archetype: 'colosseum' },
  austria: { id: 'schonbrunn', name: 'Palacio de Schönbrunn', archetype: 'capitol' },
  czechia: { id: 'reloj_praga', name: 'Reloj Astronómico de Praga', archetype: 'clock_tower' },
  norway: { id: 'akershus', name: 'Fortaleza de Akershus', archetype: 'citadel_keep' },
  sweden: { id: 'stockholm_city_hall', name: 'Ayuntamiento de Estocolmo', archetype: 'clock_tower' },
  finland: { id: 'catedral_helsinki', name: 'Catedral de Helsinki', archetype: 'capitol' },

  // === EUROPA ORIENTAL Y BALCANES ===
  poland: { id: 'palacio_cultura_varsovia', name: 'Castillo Real de Varsovia', archetype: 'clock_tower' },
  hungary: { id: 'parlamento_budapest', name: 'Parlamento de Budapest', archetype: 'cathedral_spire' },
  belarus: { id: 'plaza_victoria_minsk', name: 'Obelisco de la Victoria', archetype: 'obelisk' },
  ukraine: { id: 'santa_sofia_kiev', name: 'Catedral de Santa Sofía', archetype: 'hagia_sophia' },
  romania: { id: 'arco_triunfo_bucarest', name: 'Arco del Triunfo de Bucarest', archetype: 'triumph_arch' },
  serbia: { id: 'templo_san_sava', name: 'Templo de San Sava', archetype: 'hagia_sophia' },
  bulgaria: { id: 'alexander_nevski', name: 'Catedral Alejandro Nevski', archetype: 'hagia_sophia' },
  greece: { id: 'partenon', name: 'Partenón de la Acrópolis', archetype: 'parthenon' },
  russia: { id: 'san_basilio', name: 'Catedral de San Basilio', archetype: 'basil' },

  // === ÁFRICA ===
  morocco: { id: 'torre_hassan', name: 'Torre Hasán', archetype: 'hagia_sophia' },
  algeria: { id: 'mausoleo_argel', name: 'Monumento de los Mártires', archetype: 'obelisk' },
  tunisia: { id: 'cartago', name: 'Anfiteatro de Cartago', archetype: 'colosseum' },
  libya: { id: 'arco_filenos_tripoli', name: 'Castillo Rojo de Trípoli', archetype: 'citadel_keep' },
  egypt: { id: 'piramides_guiza', name: 'Pirámides de Guiza', archetype: 'pyramids' },
  mali: { id: 'mezquita_djenne', name: 'Gran Mezquita de Djenné', archetype: 'citadel_keep' },
  nigeria: { id: 'zuma_abuja', name: 'Mezquita Nacional de Abuya', archetype: 'hagia_sophia' },
  cameroon: { id: 'reunificacion_yaunde', name: 'Monumento de la Reunificación', archetype: 'obelisk' },
  chad: { id: 'arco_yamena', name: 'Arco de la Paz de Yamena', archetype: 'triumph_arch' },
  sudan: { id: 'piramides_meroe', name: 'Pirámides de Meroe', archetype: 'pyramids' },
  ethiopia: { id: 'obelisk_aksum', name: 'Obelisco de Aksum', archetype: 'obelisk' },
  somalia: { id: 'faro_mogadiscio', name: 'Mezquita de la Solidaridad', archetype: 'hagia_sophia' },
  congo: { id: 'torre_limete', name: 'Torre de Limete', archetype: 'modern_tower' },
  kenya: { id: 'kicc_nairobi', name: 'Torre KICC de Nairobi', archetype: 'modern_tower' },
  tanzania: { id: 'kilimanjaro_gate', name: 'Memorial Nyerere', archetype: 'obelisk' },
  angola: { id: 'fortaleza_luanda', name: 'Fortaleza de São Miguel', archetype: 'citadel_keep' },
  namibia: { id: 'christuskirche', name: 'Iglesia Christuskirche', archetype: 'cathedral_spire' },
  mozambique: { id: 'fortaleza_maputo', name: 'Fortaleza de Maputo', archetype: 'citadel_keep' },
  south_africa: { id: 'voortrekker', name: 'Monumento Voortrekker', archetype: 'citadel_keep' },
  madagascar: { id: 'rova_antananarivo', name: 'Palacio Rova de Manjakamiadana', archetype: 'citadel_keep' },

  // === ORIENTE MEDIO Y ASIA CENTRAL ===
  turkey: { id: 'anitkabir_ankara', name: 'Anıtkabir (Mausoleo de Atatürk)', archetype: 'parthenon' },
  syria: { id: 'omeyas_damasco', name: 'Mezquita de los Omeyas', archetype: 'hagia_sophia' },
  israel: { id: 'cupula_roca', name: 'Cúpula de la Roca', archetype: 'hagia_sophia' },
  iraq: { id: 'puerta_ishtar', name: 'Puerta de Ishtar y Zigurat', archetype: 'citadel_keep' },
  saudi_arabia: { id: 'kingdom_riad', name: 'Torre Kingdom Centre', archetype: 'modern_tower' },
  yemen: { id: 'dar_al_hajar', name: 'Ciudad Vieja de Saná', archetype: 'citadel_keep' },
  oman: { id: 'mezquita_sultan_qaboos', name: 'Gran Mezquita Sultán Qaboos', archetype: 'hagia_sophia' },
  iran: { id: 'torre_azadi', name: 'Torre Azadi de Teherán', archetype: 'triumph_arch' },
  afghanistan: { id: 'ciudadela_kabul', name: 'Minarete de Jam', archetype: 'obelisk' },
  kazakhstan: { id: 'bayterek', name: 'Torre Bayterek de Astaná', archetype: 'atomium' },
  uzbekistan: { id: 'registan', name: 'Plaza del Registán', archetype: 'hagia_sophia' },

  // === ASIA DEL SUR, ORIENTAL Y OCEANÍA ===
  pakistan: { id: 'mezquita_faisal', name: 'Mezquita Faisal de Islamabad', archetype: 'stupa' },
  india: { id: 'taj_mahal', name: 'Taj Mahal y Puerta de la India', archetype: 'taj_mahal' },
  nepal: { id: 'swayambhunath', name: 'Estupa de Swayambhunath', archetype: 'stupa' },
  bangladesh: { id: 'parlamento_daca', name: 'Monumento Nacional de Savar', archetype: 'modern_tower' },
  myanmar: { id: 'shwedagon', name: 'Pagoda Shwedagon', archetype: 'stupa' },
  mongolia: { id: 'genghis_khan', name: 'Estatua de Gengis Kan', archetype: 'obelisk' },
  china: { id: 'ciudad_prohibida', name: 'Ciudad Prohibida y Gran Muralla', archetype: 'forbidden_city' },
  taiwan: { id: 'taipei_101', name: 'Torre Taipei 101', archetype: 'modern_tower' },
  north_korea: { id: 'arco_pionyang', name: 'Torre Juche y Arco del Triunfo', archetype: 'triumph_arch' },
  south_korea: { id: 'gyeongbokgung', name: 'Palacio Gyeongbokgung', archetype: 'forbidden_city' },
  japan: { id: 'torre_tokio_pagoda', name: 'Palacio Imperial y Pagoda', archetype: 'pagoda' },
  thailand: { id: 'wat_arun', name: 'Templo del Amanecer (Wat Arun)', archetype: 'stupa' },
  vietnam: { id: 'pagoda_hanoi', name: 'Pagoda del Pilar Único', archetype: 'pagoda' },
  malaysia: { id: 'torres_petronas', name: 'Torres Petronas', archetype: 'modern_tower' },
  philippines: { id: 'rizal_manila', name: 'Monumento a Rizal', archetype: 'obelisk' },
  indonesia: { id: 'monas_yakarta', name: 'Monumento Nacional Monas', archetype: 'obelisk' },
  papua: { id: 'parlamento_moresby', name: 'Casa Haus Tambaran', archetype: 'pagoda' },
  australia: { id: 'opera_sydney', name: 'Ópera de Sídney y Canberra', archetype: 'opera_house' },
  new_zealand: { id: 'beehive_nz', name: 'Parlamento Beehive de Wellington', archetype: 'capitol' },
};

/**
 * Monumentos icónicos específicos de ciudades clave (secundarias del mapa mundial y campañas históricas).
 */
export const SPECIAL_CITY_MONUMENTS: Record<string, WcMonumentDef> = {
  // Europa & Mediterráneo (Campañas + Secundarias)
  paris: { id: 'torre_eiffel', name: 'Torre Eiffel', archetype: 'eiffel' },
  paris_44: { id: 'torre_eiffel', name: 'Torre Eiffel', archetype: 'eiffel' },
  london: { id: 'big_ben', name: 'Big Ben', archetype: 'big_ben' },
  berlin: { id: 'puerta_brandeburgo', name: 'Puerta de Brandeburgo', archetype: 'brandenburg' },
  berlin_45: { id: 'puerta_brandeburgo', name: 'Puerta de Brandeburgo', archetype: 'brandenburg' },
  rome: { id: 'coliseo', name: 'Coliseo Romano', archetype: 'colosseum' },
  moscow: { id: 'san_basilio', name: 'Catedral de San Basilio', archetype: 'basil' },
  st_petersburg: { id: 'hermitage', name: 'Palacio de Invierno (Hermitage)', archetype: 'capitol' },
  volgograd: { id: 'madre_patria', name: 'Estatua Madre Patria', archetype: 'obelisk' },
  stalingrad: { id: 'madre_patria', name: 'Estatua Madre Patria', archetype: 'obelisk' },
  stalingrad_42: { id: 'madre_patria', name: 'Estatua Madre Patria', archetype: 'obelisk' },
  barcelona: { id: 'sagrada_familia', name: 'Sagrada Familia', archetype: 'sagrada_familia' },
  sevilla: { id: 'giralda', name: 'La Giralda', archetype: 'clock_tower' },
  milan: { id: 'duomo_milan', name: 'Duomo de Milán', archetype: 'cathedral_spire' },
  florence: { id: 'duomo_florencia', name: 'Duomo de Florencia', archetype: 'cathedral_spire' },
  munich: { id: 'frauenkirche', name: 'Frauenkirche de Múnich', archetype: 'cathedral_spire' },
  cologne: { id: 'catedral_colonia', name: 'Catedral de Colonia', archetype: 'cathedral_spire' },
  hamburg: { id: 'san_miguel_hamburgo', name: 'Iglesia de San Miguel', archetype: 'clock_tower' },
  edinburgh: { id: 'castillo_edimburgo', name: 'Castillo de Edimburgo', archetype: 'citadel_keep' },
  brussels: { id: 'atomium_brussels', name: 'Atomium de Bruselas', archetype: 'atomium' },
  amsterdam: { id: 'molinos_amsterdam', name: 'Molinos y Canales', archetype: 'windmill' },
  warsaw: { id: 'castillo_varsovia', name: 'Castillo Real de Varsovia', archetype: 'clock_tower' },
  krakow: { id: 'wawel', name: 'Castillo de Wawel', archetype: 'citadel_keep' },
  kiev: { id: 'santa_sofia_kiev', name: 'Catedral de Santa Sofía', archetype: 'hagia_sophia' },
  minsk: { id: 'obelisco_minsk', name: 'Obelisco de la Victoria', archetype: 'obelisk' },
  istanbul: { id: 'santa_sofia', name: 'Santa Sofía y Mezquita Azul', archetype: 'hagia_sophia' },
  alexandria: { id: 'faro_alejandria', name: 'Faro de Alejandría', archetype: 'lighthouse' },
  cairo: { id: 'piramides_guiza', name: 'Pirámides de Guiza', archetype: 'pyramids' },
  tunis: { id: 'cartago', name: 'Anfiteatro de Cartago', archetype: 'colosseum' },
  tripoli: { id: 'castillo_tripoli', name: 'Castillo Rojo', archetype: 'citadel_keep' },
  bergen: { id: 'bryggen', name: 'Muelle de Bryggen', archetype: 'citadel_keep' },
  rejkavik: { id: 'hallgrimskirkja', name: 'Hallgrímskirkja', archetype: 'lighthouse' },

  // Américas
  new_york: { id: 'estatua_libertad', name: 'Estatua de la Libertad', archetype: 'liberty' },
  san_francisco: { id: 'golden_gate', name: 'Torre del Golden Gate', archetype: 'eiffel' },
  chicago: { id: 'willis_tower', name: 'Torre Willis', archetype: 'modern_tower' },
  rio: { id: 'cristo_redentor', name: 'Cristo Redentor', archetype: 'redeemer' },
  sao_paulo: { id: 'obelisco_sp', name: 'MASP y Obelisco Paulista', archetype: 'obelisk' },
  cusco: { id: 'machu_picchu', name: 'Machu Picchu', archetype: 'machu_picchu' },
  vancouver: { id: 'harbour_centre', name: 'Torre de Vancouver', archetype: 'modern_tower' },
  monterrey: { id: 'cerro_silla', name: 'Faro del Comercio', archetype: 'obelisk' },
  cartagena: { id: 'castillo_san_felipe', name: 'Castillo San Felipe', archetype: 'citadel_keep' },

  // Asia & Oceanía & África
  mumbai: { id: 'puerta_india_mumbai', name: 'Puerta de la India (Bombay)', archetype: 'triumph_arch' },
  shanghai: { id: 'perla_oriente', name: 'Torre Perla de Oriente', archetype: 'modern_tower' },
  hong_kong: { id: 'victoria_peak', name: 'Rascacielos Victoria', archetype: 'modern_tower' },
  osaka: { id: 'castillo_osaka', name: 'Castillo de Osaka', archetype: 'pagoda' },
  seoul: { id: 'namsan_tower', name: 'Palacio Gyeongbokgung', archetype: 'forbidden_city' },
  pyongyang: { id: 'arco_pionyang', name: 'Torre Juche', archetype: 'triumph_arch' },
  manila: { id: 'intramuros', name: 'Fuerte Santiago (Intramuros)', archetype: 'citadel_keep' },
  ho_chi_minh: { id: 'bitexco', name: 'Palacio de la Reunificación', archetype: 'pagoda' },
  melbourne: { id: 'shrine_melbourne', name: 'Santuario del Recuerdo', archetype: 'parthenon' },
  auckland: { id: 'sky_tower_auckland', name: 'Sky Tower de Auckland', archetype: 'modern_tower' },
  cape_town: { id: 'table_mountain', name: 'Castillo de Buena Esperanza', archetype: 'citadel_keep' },
  marrakech: { id: 'koutoubia', name: 'Mezquita Kutubía', archetype: 'hagia_sophia' },
  luxor: { id: 'karnak', name: 'Templo de Karnak', archetype: 'parthenon' },
  samarkand: { id: 'registan_sam', name: 'Plaza del Registán', archetype: 'hagia_sophia' },
  pearl_harbor: { id: 'memorial_arizona', name: 'Memorial Pearl Harbor', archetype: 'capitol' },
  iwo_jima: { id: 'monte_suribachi', name: 'Monumento Monte Suribachi', archetype: 'obelisk' },
};

const NORMALIZED_CITY_NAME_MONUMENTS: Record<string, WcMonumentDef> = {
  paris: SPECIAL_CITY_MONUMENTS.paris,
  londres: SPECIAL_CITY_MONUMENTS.london,
  berlin: SPECIAL_CITY_MONUMENTS.berlin,
  roma: SPECIAL_CITY_MONUMENTS.rome,
  moscu: SPECIAL_CITY_MONUMENTS.moscow,
  stalingrado: SPECIAL_CITY_MONUMENTS.stalingrad,
  volgogrado: SPECIAL_CITY_MONUMENTS.volgograd,
  'san petersburgo': SPECIAL_CITY_MONUMENTS.st_petersburg,
  'nueva york': SPECIAL_CITY_MONUMENTS.new_york,
  'san francisco': SPECIAL_CITY_MONUMENTS.san_francisco,
  'rio de janeiro': SPECIAL_CITY_MONUMENTS.rio,
  barcelona: SPECIAL_CITY_MONUMENTS.barcelona,
  milan: SPECIAL_CITY_MONUMENTS.milan,
  estambul: SPECIAL_CITY_MONUMENTS.istanbul,
  alejandria: SPECIAL_CITY_MONUMENTS.alexandria,
  'el cairo': SPECIAL_CITY_MONUMENTS.cairo,
  cusco: SPECIAL_CITY_MONUMENTS.cusco,
  bombay: SPECIAL_CITY_MONUMENTS.mumbai,
  shanghai: SPECIAL_CITY_MONUMENTS.shanghai,
  osaka: SPECIAL_CITY_MONUMENTS.osaka,
  'ciudad del cabo': SPECIAL_CITY_MONUMENTS.cape_town,
  marrakech: SPECIAL_CITY_MONUMENTS.marrakech,
  atenas: WORLD_COUNTRY_MONUMENTS.greece,
  pekin: WORLD_COUNTRY_MONUMENTS.china,
  tokio: WORLD_COUNTRY_MONUMENTS.japan,
  washington: WORLD_COUNTRY_MONUMENTS.usa,
  'cd de mexico': WORLD_COUNTRY_MONUMENTS.mexico,
  'buenos aires': WORLD_COUNTRY_MONUMENTS.argentina,
  bruselas: WORLD_COUNTRY_MONUMENTS.belgium,
  amsterdam: WORLD_COUNTRY_MONUMENTS.netherlands,
  praga: WORLD_COUNTRY_MONUMENTS.czechia,
  varsovia: WORLD_COUNTRY_MONUMENTS.poland,
  kiev: WORLD_COUNTRY_MONUMENTS.ukraine,
  seul: WORLD_COUNTRY_MONUMENTS.south_korea,
  pionyang: WORLD_COUNTRY_MONUMENTS.north_korea,
  'nueva delhi': WORLD_COUNTRY_MONUMENTS.india,
  madrid: WORLD_COUNTRY_MONUMENTS.spain,
  lisboa: WORLD_COUNTRY_MONUMENTS.portugal,
  canberra: WORLD_COUNTRY_MONUMENTS.australia,
  'la habana': WORLD_COUNTRY_MONUMENTS.cuba,
};

function normalizeCityName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\./g, '')
    .trim();
}

/**
 * Devuelve el monumento emblemático de una ciudad si es capital nacional, ciudad especial o ciudad de campaña.
 */
export function getCityMonument(
  city: Pick<WcCity, 'id' | 'name' | 'countryId'>
): WcMonumentDef | null {
  if (SPECIAL_CITY_MONUMENTS[city.id]) {
    return SPECIAL_CITY_MONUMENTS[city.id];
  }

  const normName = normalizeCityName(city.name);
  if (NORMALIZED_CITY_NAME_MONUMENTS[normName]) {
    return NORMALIZED_CITY_NAME_MONUMENTS[normName];
  }

  // Capitales de Conquista Mundial: cap_<countryId> o era_<year>_cap_<subId>
  if (city.id.startsWith('cap_')) {
    const cid = city.id.slice(4);
    if (WORLD_COUNTRY_MONUMENTS[cid]) return WORLD_COUNTRY_MONUMENTS[cid];
  }

  if (city.id.startsWith('era_') && city.id.includes('_cap_')) {
    const idx = city.id.indexOf('_cap_');
    const subId = city.id.slice(idx + 5);
    if (WORLD_COUNTRY_MONUMENTS[subId]) return WORLD_COUNTRY_MONUMENTS[subId];
    if (city.countryId && WORLD_COUNTRY_MONUMENTS[city.countryId]) {
      return WORLD_COUNTRY_MONUMENTS[city.countryId];
    }
  }

  if (city.countryId && WORLD_COUNTRY_MONUMENTS[city.countryId]) {
    // Solo mostramos automáticamente el monumento nacional en ciudades principales/capitales o si coincide
    if (city.id.includes('cap') || SPECIAL_CITY_MONUMENTS[city.id]) {
      return WORLD_COUNTRY_MONUMENTS[city.countryId];
    }
  }

  return null;
}
