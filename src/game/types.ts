export type CropId = 'trigo' | 'cenoura' | 'tomate' | 'milho' | 'abobora';

export type ProduceId = CropId | 'ovo' | 'ovoDourado';

export type MealId = 'pao' | 'omelete' | 'sopa' | 'bolo';

export type ToolId = 'regar' | CropId;

export type TimePreset = 'manha' | 'tarde' | 'noite';

export type WeatherMode = 'sol' | 'chuva';

export type BuffType = 'crescimento' | 'venda' | 'completo';

export type TutorialStepId =
  | 'buy_first_plot'
  | 'buy_wheat_seed'
  | 'plant_wheat'
  | 'buy_more_plots'
  | 'plant_second_crop'
  | 'buy_coop'
  | 'buy_chicken'
  | 'collect_egg'
  | 'sell_or_cook'
  | 'done';

export interface TutorialStepDef {
  id: TutorialStepId;
  index: number;
  title: string;
  description: string;
}

export const TUTORIAL_STEPS: TutorialStepDef[] = [
  {
    id: 'buy_first_plot',
    index: 1,
    title: 'Compre seu primeiro canteiro',
    description: 'Clique no espaço demarcado na fazenda (ou em Comprar Terra na Loja).',
  },
  {
    id: 'buy_wheat_seed',
    index: 2,
    title: 'Compre semente de Trigo',
    description: 'Abra a aba Loja e compre pelo menos 1 semente de Trigo.',
  },
  {
    id: 'plant_wheat',
    index: 3,
    title: 'Plante o Trigo',
    description: 'Na aba Plantar, escolha Trigo e clique no seu canteiro.',
  },
  {
    id: 'buy_more_plots',
    index: 4,
    title: 'Expanda sua horta',
    description: 'Compre mais 2 canteiros (total de 3) clicando nos espaços livres.',
  },
  {
    id: 'plant_second_crop',
    index: 5,
    title: 'Plante outra cultura',
    description: 'Compre semente de Cenoura na Loja e plante em um canteiro vazio.',
  },
  {
    id: 'buy_coop',
    index: 6,
    title: 'Construa o galinheiro',
    description: 'Vá na aba Loja e compre o Galinheiro para abrigar aves.',
  },
  {
    id: 'buy_chicken',
    index: 7,
    title: 'Compre uma galinha',
    description: 'Ainda na Loja, compre sua primeira galinha para botar ovos.',
  },
  {
    id: 'collect_egg',
    index: 8,
    title: 'Colete um ovo',
    description: 'Clique no ovo no chão do galinheiro para guardar no estoque.',
  },
  {
    id: 'sell_or_cook',
    index: 9,
    title: 'Venda ou cozinhe',
    description: 'Abra o Mercado para vender seus itens ou a Cozinha para fazer comida com bônus!',
  },
];

export interface CropDefinition {
  id: CropId;
  name: string;
  cost: number;
  sellPrice: number;
  growSeconds: number;
  xpReward: number;
  unlockLevel: number;
  color: string;
  accentColor: string;
}

export const CROPS: CropDefinition[] = [
  {
    id: 'trigo',
    name: 'Trigo',
    cost: 10,
    sellPrice: 28,
    growSeconds: 10,
    xpReward: 10,
    unlockLevel: 1,
    color: '#eab308',
    accentColor: '#fde047',
  },
  {
    id: 'cenoura',
    name: 'Cenoura',
    cost: 20,
    sellPrice: 54,
    growSeconds: 15,
    xpReward: 16,
    unlockLevel: 1,
    color: '#ea580c',
    accentColor: '#22c55e',
  },
  {
    id: 'tomate',
    name: 'Tomate',
    cost: 38,
    sellPrice: 98,
    growSeconds: 22,
    xpReward: 24,
    unlockLevel: 1,
    color: '#dc2626',
    accentColor: '#4ade80',
  },
  {
    id: 'milho',
    name: 'Milho',
    cost: 62,
    sellPrice: 158,
    growSeconds: 30,
    xpReward: 34,
    unlockLevel: 2,
    color: '#ca8a04',
    accentColor: '#facc15',
  },
  {
    id: 'abobora',
    name: 'Abóbora',
    cost: 98,
    sellPrice: 255,
    growSeconds: 40,
    xpReward: 50,
    unlockLevel: 3,
    color: '#c2410c',
    accentColor: '#fb923c',
  },
];

export const CROP_MAP: Record<CropId, CropDefinition> = CROPS.reduce(
  (acc, crop) => {
    acc[crop.id] = crop;
    return acc;
  },
  {} as Record<CropId, CropDefinition>
);

export const PRODUCE_LABELS: Record<ProduceId, { name: string; sellPrice: number; color: string }> = {
  trigo: { name: 'Trigo', sellPrice: CROP_MAP.trigo.sellPrice, color: CROP_MAP.trigo.color },
  cenoura: { name: 'Cenoura', sellPrice: CROP_MAP.cenoura.sellPrice, color: CROP_MAP.cenoura.color },
  tomate: { name: 'Tomate', sellPrice: CROP_MAP.tomate.sellPrice, color: CROP_MAP.tomate.color },
  milho: { name: 'Milho', sellPrice: CROP_MAP.milho.sellPrice, color: CROP_MAP.milho.color },
  abobora: { name: 'Abóbora', sellPrice: CROP_MAP.abobora.sellPrice, color: CROP_MAP.abobora.color },
  ovo: { name: 'Ovo', sellPrice: 24, color: '#f8fafc' },
  ovoDourado: { name: 'Ovo Dourado', sellPrice: 70, color: '#fbbf24' },
};

export interface RecipeDefinition {
  id: MealId;
  name: string;
  ingredients: Partial<Record<ProduceId, number>>;
  sellPrice: number;
  buffType: BuffType;
  buffLabel: string;
  buffDurationSec: number;
  xpReward: number;
  color: string;
}

export const RECIPES: RecipeDefinition[] = [
  {
    id: 'pao',
    name: 'Pão Quentinho',
    ingredients: { trigo: 2 },
    sellPrice: 82,
    buffType: 'crescimento',
    buffLabel: 'Crescimento +50% (60s)',
    buffDurationSec: 60,
    xpReward: 18,
    color: '#d97706',
  },
  {
    id: 'omelete',
    name: 'Omelete da Roça',
    ingredients: { ovo: 1, trigo: 1 },
    sellPrice: 78,
    buffType: 'venda',
    buffLabel: 'Venda +40% (60s)',
    buffDurationSec: 60,
    xpReward: 20,
    color: '#facc15',
  },
  {
    id: 'sopa',
    name: 'Sopa de Cenoura',
    ingredients: { cenoura: 2, ovo: 1 },
    sellPrice: 175,
    buffType: 'completo',
    buffLabel: 'Crescimento 2× + Auto-rega (60s)',
    buffDurationSec: 60,
    xpReward: 32,
    color: '#ea580c',
  },
  {
    id: 'bolo',
    name: 'Bolo de Abóbora',
    ingredients: { abobora: 1, trigo: 2, ovo: 1 },
    sellPrice: 460,
    buffType: 'venda',
    buffLabel: 'Venda +65% (90s)',
    buffDurationSec: 90,
    xpReward: 55,
    color: '#c2410c',
  },
];

export const RECIPE_MAP: Record<MealId, RecipeDefinition> = RECIPES.reduce(
  (acc, r) => {
    acc[r.id] = r;
    return acc;
  },
  {} as Record<MealId, RecipeDefinition>
);

export interface ActiveBuff {
  mealId: MealId;
  name: string;
  buffType: BuffType;
  remainingSec: number;
  label: string;
}

export interface PlotSaveState {
  index: number;
  owned: boolean;
  cropId: CropId | null;
  progress: number; // 0..1
  watered: boolean;
}

export interface FarmSaveState {
  coins: number;
  xp: number;
  level: number;
  day: number;
  totalHarvested: number;
  totalEggsCollected: number;
  hasCoop: boolean;
  chickenCount: number; // 0..6
  barnLevel: number; // 1..4 (+25% sell price per level above 1)
  hasSprinkler: boolean;
  tutorialStep: TutorialStepId;
  seeds: Record<CropId, number>;
  produce: Record<ProduceId, number>;
  meals: Record<MealId, number>;
  plots: PlotSaveState[];
}

export interface FloatingFeedback {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
}

export interface HudSnapshot {
  started: boolean;
  coins: number;
  xp: number;
  xpForNextLevel: number;
  level: number;
  day: number;
  timePreset: TimePreset;
  weather: WeatherMode;
  activeTool: ToolId;
  tutorialStep: TutorialStepId;
  ownedPlotCount: number;
  totalPlotCount: number;
  nextPlotCost: number;
  readyCount: number;
  dryPlantedCount: number;
  eggCount: number;
  hasCoop: boolean;
  coopCost: number;
  chickenCount: number;
  maxChickens: number;
  chickenCost: number;
  barnLevel: number;
  maxBarnLevel: number;
  barnUpgradeCost: number;
  sellBonusPercent: number;
  hasSprinkler: boolean;
  sprinklerCost: number;
  seeds: Record<CropId, number>;
  produce: Record<ProduceId, number>;
  meals: Record<MealId, number>;
  activeBuff: ActiveBuff | null;
  totalInventoryItems: number;
  totalHarvested: number;
  totalEggsCollected: number;
  muted: boolean;
  feedbacks: FloatingFeedback[];
  noticeText: string | null;
  hoveredPlotInfo: {
    label: string;
    detail: string;
    screenX: number;
    screenY: number;
  } | null;
}

export const GRID_SIZE = 4;
export const PLOT_COUNT = GRID_SIZE * GRID_SIZE;
export const MAX_CHICKENS = 6;
export const MAX_BARN_LEVEL = 4;
export const COOP_COST = 65;
export const SPRINKLER_COST = 420;

export function getPlotCost(ownedCount: number): number {
  if (ownedCount === 0) return 25;
  if (ownedCount <= 2) return 30;
  return Math.round(35 + (ownedCount - 2) * 22);
}

export function getXpForLevel(level: number): number {
  return Math.round(70 + (level - 1) * 65);
}

export function getChickenCost(currentCount: number): number {
  if (currentCount === 0) return 50;
  return Math.round(75 * Math.pow(1.48, Math.max(0, currentCount - 1)));
}

export function getBarnUpgradeCost(currentLevel: number): number {
  return Math.round(220 * Math.pow(2.1, Math.max(0, currentLevel - 1)));
}

export function getBarnSellMultiplier(barnLevel: number): number {
  return 1 + (barnLevel - 1) * 0.25;
}

const SAVE_KEY = 'vale_verde_farm_v2';

export function createEmptySeeds(): Record<CropId, number> {
  return { trigo: 0, cenoura: 0, tomate: 0, milho: 0, abobora: 0 };
}

export function createEmptyProduce(): Record<ProduceId, number> {
  return { trigo: 0, cenoura: 0, tomate: 0, milho: 0, abobora: 0, ovo: 0, ovoDourado: 0 };
}

export function createEmptyMeals(): Record<MealId, number> {
  return { pao: 0, omelete: 0, sopa: 0, bolo: 0 };
}

export function createInitialSaveState(): FarmSaveState {
  const plots: PlotSaveState[] = [];
  for (let i = 0; i < PLOT_COUNT; i++) {
    plots.push({
      index: i,
      owned: false,
      cropId: null,
      progress: 0,
      watered: false,
    });
  }
  return {
    coins: 260, // Enough to buy starter plots, wheat & carrot seeds, coop, and first chicken smoothly!
    xp: 0,
    level: 1,
    day: 1,
    totalHarvested: 0,
    totalEggsCollected: 0,
    hasCoop: false,
    chickenCount: 0,
    barnLevel: 1,
    hasSprinkler: false,
    tutorialStep: 'buy_first_plot',
    seeds: createEmptySeeds(),
    produce: createEmptyProduce(),
    meals: createEmptyMeals(),
    plots,
  };
}

export function loadFarmSave(): FarmSaveState {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<FarmSaveState>;
    if (!Array.isArray(parsed.plots) || parsed.plots.length !== PLOT_COUNT) {
      return createInitialSaveState();
    }
    const base = createInitialSaveState();
    return {
      coins:
        typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
          ? Math.max(0, Math.floor(parsed.coins))
          : base.coins,
      xp: typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, Math.floor(parsed.xp)) : 0,
      level: typeof parsed.level === 'number' && Number.isFinite(parsed.level) ? Math.max(1, Math.floor(parsed.level)) : 1,
      day: typeof parsed.day === 'number' && Number.isFinite(parsed.day) ? Math.max(1, Math.floor(parsed.day)) : 1,
      totalHarvested: typeof parsed.totalHarvested === 'number' ? Math.max(0, parsed.totalHarvested) : 0,
      totalEggsCollected: typeof parsed.totalEggsCollected === 'number' ? Math.max(0, parsed.totalEggsCollected) : 0,
      hasCoop: Boolean(parsed.hasCoop),
      chickenCount:
        typeof parsed.chickenCount === 'number'
          ? Math.min(MAX_CHICKENS, Math.max(0, Math.floor(parsed.chickenCount)))
          : 0,
      barnLevel:
        typeof parsed.barnLevel === 'number'
          ? Math.min(MAX_BARN_LEVEL, Math.max(1, Math.floor(parsed.barnLevel)))
          : 1,
      hasSprinkler: Boolean(parsed.hasSprinkler),
      tutorialStep:
        parsed.tutorialStep && (parsed.tutorialStep === 'done' || TUTORIAL_STEPS.some((s) => s.id === parsed.tutorialStep))
          ? parsed.tutorialStep
          : 'done',
      seeds: { ...createEmptySeeds(), ...(parsed.seeds ?? {}) },
      produce: { ...createEmptyProduce(), ...(parsed.produce ?? {}) },
      meals: { ...createEmptyMeals(), ...(parsed.meals ?? {}) },
      plots: parsed.plots.map((p, idx) => ({
        index: idx,
        owned: Boolean(p?.owned),
        cropId: p && p.cropId && p.cropId in CROP_MAP ? p.cropId : null,
        progress: typeof p?.progress === 'number' ? Math.min(1, Math.max(0, p.progress)) : 0,
        watered: Boolean(p?.watered),
      })),
    };
  } catch {
    return createInitialSaveState();
  }
}

export function saveFarmState(state: FarmSaveState): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage failures
  }
}
