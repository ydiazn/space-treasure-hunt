export type WcTechBranchId = 'army' | 'firepower' | 'economy' | 'logistics';

export type WcTechNodeId =
  | 'inf_motorized'
  | 'armor_reactive'
  | 'blitz_doctrine'
  | 'ballistic_optics'
  | 'naval_armor'
  | 'rocket_barrage'
  | 'tax_reform'
  | 'heavy_industry'
  | 'science_network'
  | 'field_medicine'
  | 'concrete_bunkers'
  | 'total_logistics';

export interface WcTechNodeDef {
  id: WcTechNodeId;
  branch: WcTechBranchId;
  tier: 1 | 2 | 3;
  name: string;
  shortEffect: string;
  description: string;
  costTech: number;
  costGold: number;
  requires?: WcTechNodeId;
}

export interface WcTechBranchDef {
  id: WcTechBranchId;
  title: string;
  subtitle: string;
  accentText: string;
  accentBorder: string;
  accentBg: string;
  nodes: WcTechNodeId[];
}

export type WcTechTreeState = Record<WcTechNodeId, boolean>;

export interface WcTechBonuses {
  infantryAtkMult: number;
  infantryMaxHpBonus: number;
  armorAtkMult: number;
  armorDmgTakenMult: number;
  armorMoveBonus: number;
  artilleryAtkMult: number;
  navalAtkMult: number;
  navalMoveBonus: number;
  cityBombardMult: number;
  airstrikeMult: number;
  goldIncomeMult: number;
  industryIncomeMult: number;
  oilIncomeMult: number;
  techIncomeMult: number;
  recruitCostMult: number;
  repairBonusHp: number;
  cityRegenBonus: number;
  fortifyDmgTakenMult: number;
  cityMaxHpBonus: number;
  autoHealPerTurn: number;
  freeCityRepair: boolean;
}

export const WC_TECH_NODES: Record<WcTechNodeId, WcTechNodeDef> = {
  // === RAMA 1: EJÉRCITO Y BLINDADOS ===
  inf_motorized: {
    id: 'inf_motorized',
    branch: 'army',
    tier: 1,
    name: 'Infantería Motorizada',
    shortEffect: '+18% ATQ Infantería • +15 HP',
    description: 'Mejora el armamento ligero y camiones de despliegue para todas las divisiones de infantería.',
    costTech: 25,
    costGold: 40,
  },
  armor_reactive: {
    id: 'armor_reactive',
    branch: 'army',
    tier: 2,
    name: 'Blindaje Reactivo',
    shortEffect: '+18% ATQ Tanques • -12% daño recibido',
    description: 'Placas blindadas inclinadas y munición perforante para Tanques y Tanques Pesados.',
    costTech: 40,
    costGold: 70,
    requires: 'inf_motorized',
  },
  blitz_doctrine: {
    id: 'blitz_doctrine',
    branch: 'army',
    tier: 3,
    name: 'Doctrina Relámpago',
    shortEffect: '+1 MOV Tanques • +15% ATQ Blindado',
    description: 'Motores de alta potencia y comunicaciones de radio para rupturas acorazadas imparables.',
    costTech: 65,
    costGold: 110,
    requires: 'armor_reactive',
  },

  // === RAMA 2: ARTILLERÍA Y PODER NAVAL ===
  ballistic_optics: {
    id: 'ballistic_optics',
    branch: 'firepower',
    tier: 1,
    name: 'Mira Balística',
    shortEffect: '+18% ATQ Artillería y Destructores',
    description: 'Telémetros ópticos de largo alcance que incrementan la precisión del fuego indirecto.',
    costTech: 25,
    costGold: 40,
  },
  naval_armor: {
    id: 'naval_armor',
    branch: 'firepower',
    tier: 2,
    name: 'Flota de Alta Mar',
    shortEffect: '+20% ATQ Naval • +1 MOV en mar',
    description: 'Turbinas mejoradas y torretas pesadas para Acorazados, Destructores y transportes anfibios.',
    costTech: 45,
    costGold: 80,
    requires: 'ballistic_optics',
  },
  rocket_barrage: {
    id: 'rocket_barrage',
    branch: 'firepower',
    tier: 3,
    name: 'Cohetes y Bombardeo',
    shortEffect: '+25% daño a Ciudades y Aviación',
    description: 'Baterías de cohetes y bombas estratégicas capaces de demoler fortificaciones enemigas.',
    costTech: 70,
    costGold: 120,
    requires: 'naval_armor',
  },

  // === RAMA 3: PRODUCCIÓN ECONÓMICA ===
  tax_reform: {
    id: 'tax_reform',
    branch: 'economy',
    tier: 1,
    name: 'Reforma Económica',
    shortEffect: '+22% ingresos de Oro por turno',
    description: 'Optimiza las rutas comerciales y la recaudación nacional en todas las ciudades controladas.',
    costTech: 20,
    costGold: 30,
  },
  heavy_industry: {
    id: 'heavy_industry',
    branch: 'economy',
    tier: 2,
    name: 'Industria y Refinado',
    shortEffect: '+28% Ind. • +25% Petróleo • -12% costo',
    description: 'Líneas de montaje y refinerías modernas que aumentan la extracción petrolera y abaratan el reclutamiento.',
    costTech: 40,
    costGold: 60,
    requires: 'tax_reform',
  },
  science_network: {
    id: 'science_network',
    branch: 'economy',
    tier: 3,
    name: 'Red Científica Global',
    shortEffect: '+40% Tecnología • +15% Oro extra',
    description: 'Centros universitarios y laboratorios estratégicos que multiplican tu producción científica y económica.',
    costTech: 60,
    costGold: 95,
    requires: 'heavy_industry',
  },

  // === RAMA 4: LOGÍSTICA Y DEFENSA ===
  field_medicine: {
    id: 'field_medicine',
    branch: 'logistics',
    tier: 1,
    name: 'Logística Médica',
    shortEffect: '+18 HP al Reparar • +10 HP ciudades',
    description: 'Hospitales de campaña y cuerpos de ingenieros que agilizan la recuperación en el frente.',
    costTech: 20,
    costGold: 30,
  },
  concrete_bunkers: {
    id: 'concrete_bunkers',
    branch: 'logistics',
    tier: 2,
    name: 'Búnkeres de Hormigón',
    shortEffect: 'Fortificar -35% daño • +45 HP ciudades',
    description: 'Refuerza las defensas urbanas y trincheras fortificadas contra ataques blindados.',
    costTech: 38,
    costGold: 65,
    requires: 'field_medicine',
  },
  total_logistics: {
    id: 'total_logistics',
    branch: 'logistics',
    tier: 3,
    name: 'Suministro Total',
    shortEffect: '+12 HP auto/turno • Reparar gratis en ciudad',
    description: 'Cadenas de suministro mecanizadas que mantienen tus ejércitos operando al máximo cada turno.',
    costTech: 65,
    costGold: 105,
    requires: 'concrete_bunkers',
  },
};

export const WC_TECH_BRANCHES: WcTechBranchDef[] = [
  {
    id: 'army',
    title: 'Ejército y Blindados',
    subtitle: 'Infantería, tanques y movilidad terrestre',
    accentText: 'text-amber-300',
    accentBorder: 'border-amber-400/40',
    accentBg: 'bg-amber-500/15',
    nodes: ['inf_motorized', 'armor_reactive', 'blitz_doctrine'],
  },
  {
    id: 'firepower',
    title: 'Artillería y Poder Naval',
    subtitle: 'Fuego a distancia, flotas y bombardeo aéreo',
    accentText: 'text-rose-300',
    accentBorder: 'border-rose-400/40',
    accentBg: 'bg-rose-500/15',
    nodes: ['ballistic_optics', 'naval_armor', 'rocket_barrage'],
  },
  {
    id: 'economy',
    title: 'Producción Económica',
    subtitle: 'Oro, industria, tecnología y costos',
    accentText: 'text-emerald-300',
    accentBorder: 'border-emerald-400/40',
    accentBg: 'bg-emerald-500/15',
    nodes: ['tax_reform', 'heavy_industry', 'science_network'],
  },
  {
    id: 'logistics',
    title: 'Logística y Defensa',
    subtitle: 'Reparaciones, búnkeres y suministro',
    accentText: 'text-cyan-300',
    accentBorder: 'border-cyan-400/40',
    accentBg: 'bg-cyan-500/15',
    nodes: ['field_medicine', 'concrete_bunkers', 'total_logistics'],
  },
];

export const ALL_TECH_NODE_IDS: WcTechNodeId[] = Object.keys(WC_TECH_NODES) as WcTechNodeId[];

export function createEmptyTechTree(): WcTechTreeState {
  return {
    inf_motorized: false,
    armor_reactive: false,
    blitz_doctrine: false,
    ballistic_optics: false,
    naval_armor: false,
    rocket_barrage: false,
    tax_reform: false,
    heavy_industry: false,
    science_network: false,
    field_medicine: false,
    concrete_bunkers: false,
    total_logistics: false,
  };
}

export function canResearchTechNode(
  nodeId: WcTechNodeId,
  tree: WcTechTreeState,
  techRes: number,
  goldRes: number
): boolean {
  if (tree[nodeId]) return false;
  const node = WC_TECH_NODES[nodeId];
  if (node.requires && !tree[node.requires]) return false;
  return techRes >= node.costTech && goldRes >= node.costGold;
}

export function countUnlockedTechs(tree: WcTechTreeState): number {
  let count = 0;
  for (const id of ALL_TECH_NODE_IDS) {
    if (tree[id]) count += 1;
  }
  return count;
}

export function computeTechBonuses(tree?: Partial<WcTechTreeState>): WcTechBonuses {
  const has = (id: WcTechNodeId) => Boolean(tree?.[id]);

  return {
    infantryAtkMult: has('inf_motorized') ? 1.18 : 1,
    infantryMaxHpBonus: has('inf_motorized') ? 15 : 0,
    armorAtkMult: (has('armor_reactive') ? 1.18 : 1) * (has('blitz_doctrine') ? 1.15 : 1),
    armorDmgTakenMult: has('armor_reactive') ? 0.88 : 1,
    armorMoveBonus: has('blitz_doctrine') ? 1 : 0,
    artilleryAtkMult: has('ballistic_optics') ? 1.18 : 1,
    navalAtkMult: (has('ballistic_optics') ? 1.12 : 1) * (has('naval_armor') ? 1.2 : 1),
    navalMoveBonus: has('naval_armor') ? 1 : 0,
    cityBombardMult: has('rocket_barrage') ? 1.25 : 1,
    airstrikeMult: has('rocket_barrage') ? 1.25 : 1,
    goldIncomeMult: (has('tax_reform') ? 1.22 : 1) * (has('science_network') ? 1.15 : 1),
    industryIncomeMult: has('heavy_industry') ? 1.28 : 1,
    oilIncomeMult: has('heavy_industry') ? 1.25 : 1,
    techIncomeMult: has('science_network') ? 1.4 : 1,
    recruitCostMult: has('heavy_industry') ? 0.88 : 1,
    repairBonusHp: has('field_medicine') ? 18 : 0,
    cityRegenBonus: has('field_medicine') ? 10 : 0,
    fortifyDmgTakenMult: has('concrete_bunkers') ? 0.65 : 0.75,
    cityMaxHpBonus: has('concrete_bunkers') ? 45 : 0,
    autoHealPerTurn: has('total_logistics') ? 12 : 0,
    freeCityRepair: has('total_logistics'),
  };
}
