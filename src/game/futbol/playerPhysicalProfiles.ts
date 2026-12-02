import type {
  BeardStyleType,
  BodyBuildType,
  FootballPlayer,
  HairStyleType,
  PreferredFoot,
} from './futbolData';

export interface RealPhysicalProfile {
  heightCm: number;
  weightKg: number;
  preferredFoot: PreferredFoot;
  skinColor: string;
  hairColor: string;
  hairStyle: HairStyleType;
  beardStyle: BeardStyleType;
  bodyBuild: BodyBuildType;
  longSleeves?: boolean;
  lowSocks?: boolean;
  wristTape?: boolean;
}

// Natural human skin tone palette
const S = {
  FAIR: '#f6d5ba',
  LIGHT: '#ecc09c',
  OLIVE: '#deb088',
  TAN: '#c88d61',
  BROWN: '#9e623d',
  DEEP: '#6f4026',
  DARK: '#532e1a',
} as const;

// Natural hair color palette
const H = {
  BLACK: '#151518',
  DARK: '#271e19',
  BROWN: '#4a3221',
  LIGHT_BROWN: '#765334',
  BLONDE: '#c9a24c',
  PLATINUM: '#dfd099',
  GINGER: '#b5632f',
} as const;

type ProfileTuple = [
  heightCm: number,
  weightKg: number,
  foot: PreferredFoot,
  skin: string,
  hair: string,
  hairStyle: HairStyleType,
  beard: BeardStyleType,
  build: BodyBuildType,
  extras?: { longSleeves?: boolean; lowSocks?: boolean; wristTape?: boolean }
];

const RAW_PROFILES: Record<string, ProfileTuple> = {
  // === FC BLAUGRANA (BAR) ===
  'bar-1':  [187, 85, 'Der', S.FAIR,  H.BLONDE,      'parted',   'stubble', 'muscular'], // Marc-André ter Stegen
  'bar-2':  [175, 69, 'Izq', S.DEEP,  H.BLACK,       'fade',     'none',    'athletic'], // Alejandro Balde
  'bar-3':  [192, 91, 'Der', S.TAN,   H.BLACK,       'fade',     'stubble', 'broad'],    // Ronald Araújo
  'bar-4':  [184, 75, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Pau Cubarsí
  'bar-5':  [180, 75, 'Der', S.DEEP,  H.BLACK,       'braids',   'stubble', 'muscular', { longSleeves: true }], // Jules Koundé
  'bar-6':  [174, 60, 'Der', S.LIGHT, H.DARK,        'fade',     'none',    'lean',     { lowSocks: true }],    // Pedri González
  'bar-7':  [181, 74, 'Der', S.FAIR,  H.BLONDE,      'parted',   'none',    'athletic'], // Frenkie de Jong
  'bar-8':  [179, 72, 'Der', S.LIGHT, H.BROWN,       'fade',     'stubble', 'athletic'], // Dani Olmo
  'bar-9':  [176, 68, 'Izq', S.TAN,   H.DARK,        'fade',     'stubble', 'athletic', { wristTape: true }],   // Raphinha
  'bar-10': [180, 72, 'Izq', S.TAN,   H.BLACK,       'curly',    'none',    'lean',     { wristTape: true }],   // Lamine Yamal
  'bar-11': [185, 81, 'Der', S.FAIR,  H.DARK,        'fade',     'stubble', 'muscular'], // Robert Lewandowski
  'bar-12': [173, 70, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Gavi
  'bar-13': [184, 77, 'Der', S.LIGHT, H.BROWN,       'fade',     'stubble', 'athletic'], // Ferran Torres
  'bar-14': [184, 78, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'athletic'], // Iñaki Peña
  'bar-15': [172, 66, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'lean'],     // Marc Casadó
  'bar-16': [174, 64, 'Der', S.LIGHT, H.DARK,        'fade',     'none',    'lean'],     // Fermín López
  'bar-17': [187, 82, 'Der', S.FAIR,  H.BLONDE,      'parted',   'stubble', 'athletic'], // Andreas Christensen
  'bar-18': [182, 76, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Eric García

  // === REAL BLANCO (RMA) ===
  'rma-1':  [200, 96, 'Izq', S.FAIR,  H.BROWN,       'parted',   'stubble', 'broad'],    // Thibaut Courtois
  'rma-2':  [180, 73, 'Izq', S.DARK,  H.BLACK,       'buzz',     'stubble', 'muscular'], // Ferland Mendy
  'rma-3':  [190, 85, 'Der', S.DARK,  H.BLACK,       'buzz',     'beard',   'broad'],    // Antonio Rüdiger
  'rma-4':  [186, 78, 'Der', S.BROWN, H.BLACK,       'fade',     'stubble', 'muscular'], // Éder Militão
  'rma-5':  [173, 73, 'Der', S.OLIVE, H.BROWN,       'fade',     'beard',   'muscular'], // Dani Carvajal
  'rma-6':  [186, 75, 'Der', S.TAN,   H.BLACK,       'fade',     'none',    'athletic', { longSleeves: true }], // Jude Bellingham
  'rma-7':  [182, 78, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'athletic'], // Federico Valverde
  'rma-8':  [182, 68, 'Izq', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Eduardo Camavinga
  'rma-9':  [176, 73, 'Der', S.DEEP,  H.BLACK,       'fade',     'stubble', 'athletic', { wristTape: true }], // Vinícius Jr
  'rma-10': [178, 75, 'Der', S.BROWN, H.BLACK,       'buzz',     'stubble', 'athletic'], // Kylian Mbappé
  'rma-11': [174, 64, 'Der', S.TAN,   H.BLACK,       'curly',    'none',    'lean'],     // Rodrygo
  'rma-12': [172, 66, 'Der', S.FAIR,  H.LIGHT_BROWN, 'headband', 'none',    'lean',     { wristTape: true }], // Luka Modrić
  'rma-13': [170, 68, 'Amb', S.OLIVE, H.DARK,        'fade',     'stubble', 'lean'],     // Brahim Díaz
  'rma-14': [191, 80, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'none',    'athletic'], // Andriy Lunin
  'rma-15': [188, 81, 'Der', S.DARK,  H.BLACK,       'buzz',     'stubble', 'broad'],    // Aurélien Tchouaméni
  'rma-16': [175, 70, 'Izq', S.LIGHT, H.DARK,        'parted',   'none',    'lean'],     // Arda Güler
  'rma-17': [184, 78, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'athletic'], // Raúl Asencio
  'rma-18': [169, 69, 'Izq', S.LIGHT, H.BROWN,       'fade',     'none',    'athletic'], // Fran García

  // === MANCHESTER CELESTE (MCI) ===
  'mci-1':  [188, 86, 'Izq', S.OLIVE, H.DARK,        'fade',     'beard',   'broad'],    // Ederson
  'mci-2':  [185, 80, 'Izq', S.LIGHT, H.DARK,        'fade',     'beard',   'muscular'], // Joško Gvardiol
  'mci-3':  [187, 82, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'muscular'], // Rúben Dias
  'mci-4':  [188, 76, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'athletic'], // John Stones
  'mci-5':  [183, 83, 'Der', S.BROWN, H.BLACK,       'buzz',     'stubble', 'broad'],    // Kyle Walker
  'mci-6':  [191, 82, 'Der', S.LIGHT, H.BROWN,       'parted',   'stubble', 'muscular'], // Rodri
  'mci-7':  [177, 78, 'Der', S.FAIR,  H.DARK,        'fade',     'stubble', 'muscular'], // Mateo Kovačić
  'mci-8':  [171, 69, 'Izq', S.FAIR,  H.DARK,        'fade',     'none',    'lean'],     // Phil Foden
  'mci-9':  [181, 76, 'Der', S.FAIR,  H.GINGER,      'parted',   'stubble', 'athletic'], // Kevin De Bruyne
  'mci-10': [173, 64, 'Izq', S.LIGHT, H.DARK,        'parted',   'beard',   'lean'],     // Bernardo Silva
  'mci-11': [195, 88, 'Izq', S.FAIR,  H.BLONDE,      'ponytail', 'none',    'broad'],    // Erling Haaland
  'mci-12': [176, 71, 'Izq', S.TAN,   H.BLACK,       'fade',     'none',    'lean'],     // Savinho
  'mci-13': [180, 81, 'Der', S.LIGHT, H.BROWN,       'headband', 'stubble', 'muscular', { lowSocks: true }], // Jack Grealish
  'mci-14': [185, 88, 'Der', S.LIGHT, H.DARK,        'fade',     'beard',   'broad'],    // Stefan Ortega
  'mci-15': [188, 91, 'Der', S.DARK,  H.BLACK,       'buzz',     'beard',   'broad'],    // Manuel Akanji
  'mci-16': [180, 75, 'Izq', S.DEEP,  H.BLACK,       'braids',   'stubble', 'athletic'], // Nathan Aké
  'mci-17': [173, 66, 'Der', S.DARK,  H.BLACK,       'curly',    'none',    'athletic'], // Jérémy Doku
  'mci-18': [169, 64, 'Der', S.TAN,   H.BLACK,       'curly',    'none',    'lean'],     // Rico Lewis

  // === BAYERN MÚNICH (BAY) ===
  'bay-1':  [193, 93, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'broad'],    // Manuel Neuer
  'bay-2':  [183, 77, 'Izq', S.DARK,  H.BLACK,       'fade',     'none',    'athletic'], // Alphonso Davies
  'bay-3':  [186, 90, 'Der', S.DARK,  H.BLACK,       'buzz',     'stubble', 'broad'],    // Dayot Upamecano
  'bay-4':  [190, 87, 'Der', S.LIGHT, H.BLACK,       'fade',     'none',    'broad'],    // Kim Min-jae
  'bay-5':  [177, 75, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'athletic'], // Joshua Kimmich
  'bay-6':  [188, 75, 'Der', S.FAIR,  H.BROWN,       'parted',   'none',    'athletic'], // Aleksandar Pavlović
  'bay-7':  [189, 82, 'Der', S.FAIR,  H.BROWN,       'fade',     'stubble', 'broad'],    // Leon Goretzka
  'bay-8':  [181, 76, 'Der', S.DARK,  H.BLACK,       'fade',     'stubble', 'athletic'], // Kingsley Coman
  'bay-9':  [184, 72, 'Der', S.TAN,   H.BLACK,       'curly',    'none',    'lean'],     // Jamal Musiala
  'bay-10': [184, 73, 'Izq', S.BROWN, H.BLACK,       'braids',   'none',    'athletic', { longSleeves: true }], // Michael Olise
  'bay-11': [188, 86, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'muscular'], // Harry Kane
  'bay-12': [183, 75, 'Izq', S.BROWN, H.BLACK,       'braids',   'beard',   'athletic', { longSleeves: true }], // Leroy Sané
  'bay-13': [185, 76, 'Der', S.FAIR,  H.BROWN,       'parted',   'none',    'lean'],     // Thomas Müller
  'bay-14': [190, 84, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'muscular'], // Daniel Peretz
  'bay-15': [190, 85, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'broad'],    // João Palhinha
  'bay-16': [176, 77, 'Der', S.DEEP,  H.BLACK,       'braids',   'beard',   'muscular'], // Serge Gnabry
  'bay-17': [180, 72, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'athletic'], // Konrad Laimer
  'bay-18': [187, 77, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'athletic'], // Josip Stanišić

  // === ATLÉTICO ROJO (ATM) ===
  'atm-1':  [188, 87, 'Der', S.FAIR,  H.DARK,        'fade',     'beard',   'broad'],    // Jan Oblak
  'atm-2':  [185, 80, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'muscular'], // José María Giménez
  'atm-3':  [187, 80, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'muscular'], // Robin Le Normand
  'atm-4':  [180, 73, 'Izq', S.DARK,  H.BLACK,       'buzz',     'stubble', 'athletic'], // Reinildo Mandava
  'atm-5':  [178, 70, 'Der', S.TAN,   H.BLACK,       'fade',     'none',    'athletic'], // Samuel Lino
  'atm-6':  [180, 70, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'athletic', { wristTape: true }], // Rodrigo De Paul
  'atm-7':  [176, 77, 'Der', S.LIGHT, H.DARK,        'parted',   'beard',   'athletic'], // Koke
  'atm-8':  [182, 74, 'Der', S.FAIR,  H.BLONDE,      'parted',   'none',    'athletic'], // Conor Gallagher
  'atm-9':  [184, 74, 'Der', S.FAIR,  H.BLONDE,      'fade',     'stubble', 'muscular'], // Marcos Llorente
  'atm-10': [176, 73, 'Izq', S.FAIR,  H.BLONDE,      'headband', 'stubble', 'athletic', { longSleeves: true }], // Antoine Griezmann
  'atm-11': [170, 71, 'Der', S.LIGHT, H.DARK,        'parted',   'none',    'athletic'], // Julián Álvarez
  'atm-12': [195, 90, 'Izq', S.FAIR,  H.BLONDE,      'parted',   'stubble', 'broad'],    // Alexander Sørloth
  'atm-13': [181, 74, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Pablo Barrios
  'atm-14': [191, 93, 'Der', S.LIGHT, H.DARK,        'fade',     'beard',   'broad'],    // Juan Musso
  'atm-15': [175, 70, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'athletic'], // Nahuel Molina
  'atm-16': [186, 81, 'Der', S.TAN,   H.BLACK,       'afro',     'beard',   'muscular'], // Axel Witsel
  'atm-17': [171, 70, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'athletic'], // Ángel Correa
  'atm-18': [178, 77, 'Der', S.LIGHT, H.DARK,        'parted',   'stubble', 'athletic'], // César Azpilicueta

  // === LIVERPOOL ROJO (LIV) ===
  'liv-1':  [193, 91, 'Der', S.LIGHT, H.BROWN,       'parted',   'beard',   'broad'],    // Alisson Becker
  'liv-2':  [178, 64, 'Izq', S.FAIR,  H.BROWN,       'parted',   'stubble', 'lean'],     // Andy Robertson
  'liv-3':  [195, 92, 'Der', S.TAN,   H.BLACK,       'ponytail', 'beard',   'broad'],    // Virgil van Dijk
  'liv-4':  [194, 95, 'Der', S.DARK,  H.BLACK,       'buzz',     'beard',   'broad'],    // Ibrahima Konaté
  'liv-5':  [180, 72, 'Der', S.TAN,   H.BLACK,       'braids',   'stubble', 'athletic'], // Trent Alexander-Arnold
  'liv-6':  [176, 72, 'Der', S.FAIR,  H.BROWN,       'parted',   'beard',   'athletic'], // Alexis Mac Allister
  'liv-7':  [190, 83, 'Der', S.DEEP,  H.BLACK,       'fade',     'stubble', 'muscular'], // Ryan Gravenberch
  'liv-8':  [186, 74, 'Der', S.LIGHT, H.BROWN,       'headband', 'stubble', 'athletic', { longSleeves: true }], // Dominik Szoboszlai
  'liv-9':  [180, 73, 'Der', S.TAN,   H.BLACK,       'fade',     'stubble', 'athletic'], // Luis Díaz
  'liv-10': [178, 73, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'athletic'], // Diogo Jota
  'liv-11': [175, 71, 'Izq', S.TAN,   H.BLACK,       'curly',    'beard',   'muscular', { longSleeves: true }], // Mohamed Salah
  'liv-12': [193, 76, 'Der', S.BROWN, H.BLACK,       'fade',     'stubble', 'athletic'], // Cody Gakpo
  'liv-13': [185, 75, 'Der', S.TAN,   H.BLACK,       'curly',    'stubble', 'athletic'], // Curtis Jones
  'liv-14': [188, 78, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'athletic'], // Caoimhín Kelleher
  'liv-15': [187, 81, 'Der', S.OLIVE, H.DARK,        'ponytail', 'stubble', 'muscular'], // Darwin Núñez
  'liv-16': [178, 76, 'Der', S.LIGHT, H.BLACK,       'parted',   'none',    'muscular'], // Wataru Endō
  'liv-17': [170, 66, 'Izq', S.FAIR,  H.BLONDE,      'curly',    'none',    'lean'],     // Harvey Elliott
  'liv-18': [179, 77, 'Izq', S.OLIVE, H.DARK,        'parted',   'beard',   'athletic'], // Kostas Tsimikas

  // === PARIS AZUL (PSG) ===
  'psg-1':  [196, 90, 'Der', S.LIGHT, H.DARK,        'fade',     'beard',   'broad'],    // Gianluigi Donnarumma
  'psg-2':  [180, 70, 'Izq', S.DEEP,  H.BLACK,       'fade',     'none',    'athletic'], // Nuno Mendes
  'psg-3':  [183, 75, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'athletic'], // Marquinhos
  'psg-4':  [187, 81, 'Izq', S.DEEP,  H.BLACK,       'buzz',     'stubble', 'muscular'], // Willian Pacho
  'psg-5':  [181, 73, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'athletic'], // Achraf Hakimi
  'psg-6':  [172, 64, 'Der', S.LIGHT, H.DARK,        'parted',   'stubble', 'lean'],     // Vitinha
  'psg-7':  [174, 72, 'Der', S.LIGHT, H.DARK,        'parted',   'none',    'athletic'], // João Neves
  'psg-8':  [189, 70, 'Izq', S.LIGHT, H.DARK,        'parted',   'beard',   'lean'],     // Fabián Ruiz
  'psg-9':  [186, 73, 'Der', S.DEEP,  H.BLACK,       'curly',    'none',    'lean'],     // Bradley Barcola
  'psg-10': [178, 67, 'Amb', S.DARK,  H.BLACK,       'buzz',     'stubble', 'lean',     { longSleeves: true }], // Ousmane Dembélé
  'psg-11': [185, 79, 'Der', S.LIGHT, H.BROWN,       'fade',     'stubble', 'muscular'], // Gonçalo Ramos
  'psg-12': [178, 68, 'Der', S.LIGHT, H.DARK,        'fade',     'none',    'athletic'], // Warren Zaïre-Emery
  'psg-13': [174, 72, 'Izq', S.LIGHT, H.BLACK,       'parted',   'none',    'athletic'], // Lee Kang-in
  'psg-14': [192, 85, 'Der', S.FAIR,  H.BROWN,       'parted',   'beard',   'muscular'], // Matvey Safonov
  'psg-15': [184, 79, 'Izq', S.LIGHT, H.DARK,        'fade',     'stubble', 'muscular'], // Lucas Hernández
  'psg-16': [182, 76, 'Izq', S.OLIVE, H.DARK,        'parted',   'stubble', 'athletic'], // Marco Asensio
  'psg-17': [187, 73, 'Der', S.DARK,  H.BLACK,       'fade',     'stubble', 'lean'],     // Randal Kolo Muani
  'psg-18': [186, 80, 'Izq', S.LIGHT, H.DARK,        'curly',    'none',    'athletic'], // Lucas Beraldo

  // === INTER MILÁN (INT) ===
  'int-1':  [183, 79, 'Der', S.FAIR,  H.BROWN,       'parted',   'beard',   'muscular'], // Yann Sommer
  'int-2':  [190, 75, 'Izq', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'athletic'], // Alessandro Bastoni
  'int-3':  [192, 88, 'Izq', S.LIGHT, H.DARK,        'parted',   'stubble', 'broad'],    // Francesco Acerbi
  'int-4':  [186, 76, 'Der', S.FAIR,  H.BROWN,       'curly',    'stubble', 'athletic'], // Benjamin Pavard
  'int-5':  [175, 75, 'Izq', S.LIGHT, H.PLATINUM,    'fade',     'beard',   'muscular'], // Federico Dimarco
  'int-6':  [175, 68, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'athletic'], // Nicolò Barella
  'int-7':  [178, 76, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'athletic'], // Hakan Çalhanoğlu
  'int-8':  [177, 75, 'Amb', S.OLIVE, H.DARK,        'parted',   'beard',   'athletic'], // Henrikh Mkhitaryan
  'int-9':  [188, 80, 'Der', S.DARK,  H.BLACK,       'buzz',     'stubble', 'broad'],    // Denzel Dumfries
  'int-10': [174, 72, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'muscular'], // Lautaro Martínez
  'int-11': [192, 90, 'Der', S.DARK,  H.BLACK,       'buzz',     'stubble', 'broad'],    // Marcus Thuram
  'int-12': [178, 74, 'Der', S.LIGHT, H.BROWN,       'fade',     'stubble', 'athletic'], // Davide Frattesi
  'int-13': [187, 82, 'Der', S.OLIVE, H.BLACK,       'fade',     'beard',   'muscular'], // Mehdi Taremi
  'int-14': [191, 78, 'Der', S.LIGHT, H.DARK,        'parted',   'stubble', 'athletic'], // Josep Martínez
  'int-15': [189, 78, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'muscular'], // Stefan de Vrij
  'int-16': [180, 75, 'Amb', S.FAIR,  H.BROWN,       'parted',   'stubble', 'athletic'], // Piotr Zieliński
  'int-17': [184, 78, 'Izq', S.OLIVE, H.DARK,        'fade',     'stubble', 'muscular'], // Carlos Augusto
  'int-18': [196, 87, 'Der', S.DARK,  H.BLACK,       'curly',    'stubble', 'broad'],    // Yann Bisseck

  // === ARSENAL CAÑONEROS (ARS) ===
  'ars-1':  [183, 80, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'muscular'], // David Raya
  'ars-2':  [188, 86, 'Izq', S.LIGHT, H.DARK,        'headband', 'stubble', 'muscular'], // Riccardo Calafiori
  'ars-3':  [190, 87, 'Izq', S.BROWN, H.BLACK,       'buzz',     'stubble', 'broad'],    // Gabriel Magalhães
  'ars-4':  [186, 78, 'Der', S.TAN,   H.DARK,        'parted',   'beard',   'athletic'], // Ben White
  'ars-5':  [179, 77, 'Der', S.DEEP,  H.BLACK,       'fade',     'stubble', 'muscular'], // Jurriën Timber
  'ars-6':  [188, 80, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'muscular'], // Declan Rice
  'ars-7':  [178, 68, 'Izq', S.FAIR,  H.BLONDE,      'parted',   'stubble', 'lean'],     // Martin Ødegaard
  'ars-8':  [189, 83, 'Izq', S.LIGHT, H.DARK,        'parted',   'stubble', 'muscular'], // Mikel Merino
  'ars-9':  [178, 75, 'Der', S.LIGHT, H.DARK,        'fade',     'none',    'athletic'], // Gabriel Martinelli
  'ars-10': [193, 83, 'Izq', S.FAIR,  H.BROWN,       'parted',   'stubble', 'lean',     { longSleeves: true }], // Kai Havertz
  'ars-11': [178, 72, 'Izq', S.DARK,  H.BLACK,       'fade',     'none',    'athletic'], // Bukayo Saka
  'ars-12': [172, 61, 'Der', S.FAIR,  H.DARK,        'fade',     'stubble', 'lean'],     // Leandro Trossard
  'ars-13': [175, 73, 'Der', S.TAN,   H.BLACK,       'buzz',     'stubble', 'athletic'], // Gabriel Jesus
  'ars-14': [185, 77, 'Der', S.DARK,  H.BLACK,       'buzz',     'beard',   'muscular'], // Thomas Partey
  'ars-15': [176, 70, 'Izq', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Ethan Nwaneri
  'ars-16': [178, 72, 'Izq', S.DARK,  H.BLACK,       'braids',   'none',    'athletic'], // Myles Lewis-Skelly
  'ars-17': [180, 68, 'Der', S.LIGHT, H.DARK,        'parted',   'beard',   'lean'],     // Jorginho
  'ars-18': [190, 84, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'broad'],    // Neto

  // === TURÍN BLANQUINEGRO (JUV) ===
  'juv-1':  [187, 82, 'Der', S.LIGHT, H.DARK,        'parted',   'beard',   'muscular'], // Michele Di Gregorio
  'juv-2':  [182, 74, 'Amb', S.LIGHT, H.DARK,        'parted',   'stubble', 'athletic'], // Andrea Cambiaso
  'juv-3':  [188, 86, 'Der', S.DEEP,  H.BLACK,       'buzz',     'stubble', 'broad'],    // Gleison Bremer
  'juv-4':  [182, 80, 'Der', S.DARK,  H.BLACK,       'fade',     'stubble', 'muscular'], // Pierre Kalulu
  'juv-5':  [190, 84, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'broad'],    // Federico Gatti
  'juv-6':  [185, 75, 'Der', S.LIGHT, H.BROWN,       'parted',   'stubble', 'athletic'], // Manuel Locatelli
  'juv-7':  [192, 81, 'Der', S.DARK,  H.BLACK,       'braids',   'stubble', 'broad'],    // Khéphren Thuram
  'juv-8':  [185, 77, 'Amb', S.LIGHT, H.DARK,        'parted',   'none',    'athletic'], // Kenan Yıldız
  'juv-9':  [184, 77, 'Izq', S.FAIR,  H.BLONDE,      'parted',   'stubble', 'athletic'], // Teun Koopmeiners
  'juv-10': [180, 72, 'Izq', S.OLIVE, H.DARK,        'fade',     'stubble', 'athletic'], // Nico González
  'juv-11': [190, 86, 'Izq', S.LIGHT, H.DARK,        'parted',   'stubble', 'broad'],    // Dušan Vlahović
  'juv-12': [170, 62, 'Izq', S.OLIVE, H.DARK,        'fade',     'stubble', 'lean'],     // Francisco Conceição
  'juv-13': [185, 84, 'Der', S.DEEP,  H.BLACK,       'curly',    'stubble', 'muscular'], // Weston McKennie
  'juv-14': [177, 66, 'Der', S.BROWN, H.PLATINUM,    'fade',     'stubble', 'athletic'], // Douglas Luiz
  'juv-15': [183, 66, 'Der', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Timothy Weah
  'juv-16': [186, 78, 'Izq', S.DEEP,  H.BLACK,       'fade',     'stubble', 'muscular'], // Juan Cabal
  'juv-17': [178, 72, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Nicolò Fagioli
  'juv-18': [188, 77, 'Der', S.LIGHT, H.DARK,        'ponytail', 'beard',   'athletic'], // Mattia Perin

  // === CHELSEA AZUL (CHE) ===
  'che-1':  [197, 90, 'Der', S.OLIVE, H.DARK,        'fade',     'beard',   'broad'],    // Robert Sánchez
  'che-2':  [173, 66, 'Izq', S.LIGHT, H.DARK,        'afro',     'stubble', 'athletic'], // Marc Cucurella
  'che-3':  [187, 81, 'Izq', S.BROWN, H.BLACK,       'curly',    'none',    'muscular'], // Levi Colwill
  'che-4':  [190, 76, 'Der', S.DEEP,  H.BLACK,       'fade',     'stubble', 'athletic'], // Wesley Fofana
  'che-5':  [179, 74, 'Der', S.TAN,   H.BLACK,       'fade',     'stubble', 'athletic'], // Malo Gusto
  'che-6':  [178, 73, 'Der', S.DEEP,  H.BLACK,       'fade',     'none',    'muscular'], // Moisés Caicedo
  'che-7':  [178, 76, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'athletic'], // Enzo Fernández
  'che-8':  [173, 62, 'Izq', S.OLIVE, H.DARK,        'fade',     'stubble', 'lean'],     // Pedro Neto
  'che-9':  [181, 70, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'lean'],     // João Félix
  'che-10': [182, 75, 'Izq', S.DARK,  H.BLACK,       'fade',     'stubble', 'athletic'], // Noni Madueke
  'che-11': [187, 78, 'Der', S.DARK,  H.BLACK,       'braids',   'stubble', 'athletic'], // Nicolas Jackson
  'che-12': [177, 73, 'Der', S.DARK,  H.BLACK,       'fade',     'stubble', 'athletic'], // Christopher Nkunku
  'che-13': [180, 91, 'Der', S.BROWN, H.BLACK,       'fade',     'beard',   'broad'],    // Reece James
  'che-14': [181, 75, 'Der', S.DARK,  H.BLACK,       'braids',   'none',    'athletic'], // Roméo Lavia
  'che-15': [180, 76, 'Der', S.DEEP,  H.BLACK,       'fade',     'stubble', 'athletic'], // Jadon Sancho
  'che-16': [194, 88, 'Izq', S.DARK,  H.BLACK,       'buzz',     'stubble', 'broad'],    // Benoît Badiashile
  'che-17': [178, 72, 'Izq', S.FAIR,  H.BROWN,       'parted',   'stubble', 'athletic'], // Kiernan Dewsbury-Hall
  'che-18': [190, 82, 'Der', S.FAIR,  H.BLONDE,      'parted',   'none',    'athletic'], // Filip Jörgensen

  // === DORTMUND AMARILLO (BVB) ===
  'bvb-1':  [195, 89, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'broad'],    // Alexander Meyer
  'bvb-2':  [187, 82, 'Izq', S.OLIVE, H.BLACK,       'fade',     'beard',   'muscular'], // Ramy Bensebaini
  'bvb-3':  [191, 86, 'Izq', S.FAIR,  H.LIGHT_BROWN, 'parted',   'stubble', 'broad'],    // Nico Schlotterbeck
  'bvb-4':  [189, 86, 'Der', S.FAIR,  H.BROWN,       'fade',     'beard',   'broad'],    // Waldemar Anton
  'bvb-5':  [183, 76, 'Der', S.FAIR,  H.LIGHT_BROWN, 'fade',     'beard',   'athletic'], // Julian Ryerson
  'bvb-6':  [186, 86, 'Der', S.OLIVE, H.BLACK,       'fade',     'beard',   'broad'],    // Emre Can
  'bvb-7':  [181, 78, 'Der', S.FAIR,  H.BROWN,       'parted',   'beard',   'athletic'], // Pascal Groß
  'bvb-8':  [177, 70, 'Der', S.DEEP,  H.BLACK,       'braids',   'none',    'lean'],     // Jamie Gittens
  'bvb-9':  [185, 83, 'Der', S.FAIR,  H.BLONDE,      'parted',   'none',    'athletic'], // Julian Brandt
  'bvb-10': [176, 75, 'Der', S.BROWN, H.BLACK,       'buzz',     'stubble', 'muscular'], // Donyell Malen
  'bvb-11': [185, 74, 'Der', S.FAIR,  H.BLONDE,      'parted',   'none',    'lean'],     // Maximilian Beier
  'bvb-12': [178, 76, 'Der', S.FAIR,  H.BROWN,       'ponytail', 'beard',   'athletic'], // Marcel Sabitzer
  'bvb-13': [190, 76, 'Der', S.DEEP,  H.BLACK,       'braids',   'stubble', 'athletic'], // Felix Nmecha
  'bvb-14': [195, 99, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'broad'],    // Niklas Süle
  'bvb-15': [168, 58, 'Der', S.TAN,   H.PLATINUM,    'fade',     'none',    'lean'],     // Yan Couto
  'bvb-16': [185, 79, 'Der', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Giovanni Reyna
  'bvb-17': [173, 66, 'Der', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Julien Duranville
  'bvb-18': [190, 81, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'none',    'athletic'], // Marcel Lotka

  // === TRANSFER MARKET STARS (MKT) ===
  'mkt-1':  [177, 71, 'Der', S.FAIR,  H.LIGHT_BROWN, 'parted',   'none',    'lean'],     // Florian Wirtz
  'mkt-2':  [189, 90, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'broad'],    // Viktor Gyökeres
  'mkt-3':  [192, 92, 'Der', S.DEEP,  H.BLACK,       'buzz',     'stubble', 'broad'],    // William Saliba
  'mkt-4':  [186, 82, 'Der', S.LIGHT, H.DARK,        'fade',     'beard',   'muscular'], // Diogo Costa
  'mkt-5':  [188, 81, 'Der', S.DARK,  H.BLACK,       'braids',   'stubble', 'muscular'], // Rafael Leão
  'mkt-6':  [181, 67, 'Der', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Nico Williams
  'mkt-7':  [181, 74, 'Der', S.LIGHT, H.DARK,        'parted',   'stubble', 'athletic'], // Martín Zubimendi
  'mkt-8':  [184, 81, 'Izq', S.LIGHT, H.PLATINUM,    'fade',     'beard',   'muscular'], // Theo Hernández
  'mkt-9':  [189, 76, 'Izq', S.FAIR,  H.BROWN,       'fade',     'none',    'lean',     { longSleeves: true }], // Cole Palmer
  'mkt-10': [172, 64, 'Der', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Jeremie Frimpong
  'mkt-11': [177, 72, 'Der', S.OLIVE, H.BLACK,       'fade',     'beard',   'athletic'], // Omar Marmoush
  'mkt-12': [191, 89, 'Der', S.DARK,  H.BLACK,       'buzz',     'beard',   'broad'],    // Mike Maignan
  'mkt-13': [182, 74, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'athletic'], // Bruno Guimarães
  'mkt-14': [195, 94, 'Der', S.BROWN, H.BLACK,       'buzz',     'beard',   'broad'],    // Jonathan Tah
  'mkt-15': [179, 58, 'Der', S.TAN,   H.BLACK,       'braids',   'none',    'lean'],     // Xavi Simons
  'mkt-16': [173, 66, 'Izq', S.BROWN, H.BLACK,       'fade',     'none',    'muscular'], // Endrick
  'mkt-17': [183, 70, 'Amb', S.LIGHT, H.DARK,        'parted',   'beard',   'athletic', { lowSocks: true }], // Khvicha Kvaratskhelia
  'mkt-18': [186, 78, 'Der', S.DARK,  H.PLATINUM,    'buzz',     'stubble', 'muscular'], // Victor Osimhen
  'mkt-19': [192, 77, 'Der', S.DEEP,  H.BLACK,       'fade',     'stubble', 'lean'],     // Alexander Isak
  'mkt-20': [195, 88, 'Der', S.OLIVE, H.DARK,        'fade',     'stubble', 'broad'],    // Emiliano Martínez
  'mkt-21': [180, 70, 'Der', S.BROWN, H.BLACK,       'fade',     'stubble', 'athletic'], // Ollie Watkins
  'mkt-22': [187, 82, 'Der', S.DARK,  H.BLACK,       'fade',     'beard',   'broad'],    // Serhou Guirassy
  'mkt-23': [174, 71, 'Der', S.DARK,  H.BLACK,       'braids',   'stubble', 'athletic'], // Ademola Lookman
  'mkt-24': [180, 75, 'Izq', S.BROWN, H.BLACK,       'afro',     'none',    'athletic'], // Karim Adeyemi
  'mkt-25': [180, 72, 'Der', S.DARK,  H.BLACK,       'fade',     'none',    'athletic'], // Kobbie Mainoo
  'mkt-26': [179, 69, 'Der', S.LIGHT, H.DARK,        'fade',     'beard',   'lean'],     // Bruno Fernandes
  'mkt-27': [185, 73, 'Der', S.TAN,   H.BLACK,       'fade',     'stubble', 'athletic'], // Tijjani Reijnders
  'mkt-28': [173, 71, 'Der', S.LIGHT, H.DARK,        'fade',     'stubble', 'athletic'], // Pedro Porro
  'mkt-29': [184, 77, 'Izq', S.TAN,   H.BLACK,       'fade',     'stubble', 'athletic'], // Piero Hincapié
  'mkt-30': [184, 81, 'Izq', S.TAN,   H.DARK,        'fade',     'stubble', 'broad'],    // Murillo
  'mkt-31': [190, 75, 'Der', S.DARK,  H.BLACK,       'braids',   'none',    'lean'],     // Leny Yoro
  'mkt-32': [197, 88, 'Izq', S.LIGHT, H.DARK,        'fade',     'beard',   'broad'],    // Giorgi Mamardashvili
  'mkt-33': [183, 76, 'Der', S.TAN,   H.DARK,        'fade',     'stubble', 'athletic'], // Matheus Cunha
  'mkt-34': [184, 73, 'Izq', S.DARK,  H.BLACK,       'curly',    'none',    'athletic'], // Castello Lukeba
  'mkt-35': [195, 86, 'Der', S.FAIR,  H.BROWN,       'fade',     'none',    'broad'],    // Benjamin Šeško
  'mkt-36': [187, 80, 'Der', S.TAN,   H.BLACK,       'fade',     'stubble', 'muscular'], // Morgan Rogers
  'mkt-37': [176, 62, 'Izq', S.TAN,   H.BLACK,       'curly',    'none',    'lean'],     // Estêvão Willian
  'mkt-38': [177, 72, 'Izq', S.LIGHT, H.BROWN,       'parted',   'none',    'athletic'], // Franco Mastantuono
  'mkt-39': [191, 80, 'Izq', S.LIGHT, H.BROWN,       'parted',   'stubble', 'athletic'], // Pau Torres
  'mkt-40': [195, 88, 'Der', S.FAIR,  H.BROWN,       'parted',   'stubble', 'broad'],    // Gregor Kobel
};

export function getRealPhysicalProfile(id: string): RealPhysicalProfile | null {
  const row = RAW_PROFILES[id];
  if (!row) return null;
  const [
    heightCm,
    weightKg,
    preferredFoot,
    skinColor,
    hairColor,
    hairStyle,
    beardStyle,
    bodyBuild,
    extras,
  ] = row;
  return {
    heightCm,
    weightKg,
    preferredFoot,
    skinColor,
    hairColor,
    hairStyle,
    beardStyle,
    bodyBuild,
    longSleeves: extras?.longSleeves,
    lowSocks: extras?.lowSocks,
    wristTape: extras?.wristTape,
  };
}

export function applyRealPhysicalProfile(player: FootballPlayer): FootballPlayer {
  if (player.isCustomCareer) return player;
  const real = getRealPhysicalProfile(player.id);
  if (!real) return player;
  return {
    ...player,
    heightCm: real.heightCm,
    weightKg: real.weightKg,
    preferredFoot: real.preferredFoot,
    skinColor: real.skinColor,
    hairColor: real.hairColor,
    hairStyle: real.hairStyle,
    beardStyle: real.beardStyle,
    bodyBuild: real.bodyBuild,
    longSleeves: real.longSleeves ?? false,
    lowSocks: real.lowSocks ?? false,
    wristTape: real.wristTape ?? false,
  };
}
