import type {
  GeneralGrade,
  GeneralMaster,
  ItemGrade,
  ItemMaster,
  NodeMaster,
  StatKey,
  Substat,
  UserItem,
  WorldDifficulty,
} from '../types/game';
import type { DecreeId } from './battleEngine';

export interface DecreeMeta {
  id: DecreeId;
  label: string;
  desc: string;
  risk: number;
}

export const DECREE_META: DecreeMeta[] = [
  { id: 'enemy_atk_up', label: '적군 광폭화', desc: '적 공격력 +25%', risk: 2 },
  { id: 'enemy_res_up', label: '적군 철의 의지', desc: '적 효과저항 +50', risk: 1 },
  { id: 'front_def_down', label: '전열 갑옷 파손', desc: '아군 전열 방어력 -35%', risk: 2 },
  { id: 'heal_down', label: '군량 차단', desc: '아군 회복량 -60%', risk: 2 },
  { id: 'crit_dmg_half', label: '무딘 칼날', desc: '아군 치명타 피해 절반', risk: 2 },
  { id: 'turn_limit_10', label: '속전속결 (10R)', desc: '10라운드 초과 시 패배', risk: 1 },
];

export function calculateRiskLevel(decrees: DecreeId[]): number {
  return decrees.reduce((sum, id) => {
    const found = DECREE_META.find((d) => d.id === id);
    return sum + (found?.risk ?? 0);
  }, 0);
}

export interface WorldDifficultyMeta {
  level: WorldDifficulty;
  badge: string;
  name: string;
  desc: string;
  color: string;
  statMult: number;
  spdBonus: number;
  critBonus: number;
  critDmgBonus: number;
  effResBonus: number;
  rewardMult: number;
  mythicChance: number;
  ancientChance: number;
  celestialChance: number;
}

export const WORLD_DIFFICULTY_MAX: WorldDifficulty = 10;

export const WORLD_DIFFICULTY_META: WorldDifficultyMeta[] = [
  {
    level: 1,
    badge: 'Ⅰ',
    name: '일반',
    desc: '표준 중원 정복 (적 스탯 ×1.0)',
    color: '#e8dcc4',
    statMult: 1.0,
    spdBonus: 0,
    critBonus: 0,
    critDmgBonus: 0,
    effResBonus: 0,
    rewardMult: 1.0,
    mythicChance: 0,
    ancientChance: 0,
    celestialChance: 0,
  },
  {
    level: 2,
    badge: 'Ⅱ',
    name: '정예',
    desc: '정예 군단 출몰 (적 스탯 ×2.0)',
    color: '#38bdf8',
    statMult: 2.0,
    spdBonus: 8,
    critBonus: 8,
    critDmgBonus: 18,
    effResBonus: 8,
    rewardMult: 1.8,
    mythicChance: 2,
    ancientChance: 0,
    celestialChance: 0,
  },
  {
    level: 3,
    badge: 'Ⅲ',
    name: '영웅',
    desc: '영웅급 강적 (적 스탯 ×4.0)',
    color: '#c084fc',
    statMult: 4.0,
    spdBonus: 15,
    critBonus: 15,
    critDmgBonus: 34,
    effResBonus: 16,
    rewardMult: 3.0,
    mythicChance: 6,
    ancientChance: 0,
    celestialChance: 0,
  },
  {
    level: 4,
    badge: 'Ⅳ',
    name: '전설',
    desc: '전설급 군웅 (적 스탯 ×8.5)',
    color: '#fbbf24',
    statMult: 8.5,
    spdBonus: 22,
    critBonus: 22,
    critDmgBonus: 50,
    effResBonus: 24,
    rewardMult: 5.0,
    mythicChance: 14,
    ancientChance: 0,
    celestialChance: 0,
  },
  {
    level: 5,
    badge: 'Ⅴ',
    name: '신화',
    desc: '신화급 결전 (적 스탯 ×18.0)',
    color: '#fb7185',
    statMult: 18.0,
    spdBonus: 28,
    critBonus: 28,
    critDmgBonus: 65,
    effResBonus: 30,
    rewardMult: 8.5,
    mythicChance: 28,
    ancientChance: 0,
    celestialChance: 0,
  },
  {
    level: 6,
    badge: 'Ⅵ',
    name: '태고',
    desc: '태고의 패권 (적 스탯 ×38.0 · LR 적군)',
    color: '#22d3ee',
    statMult: 38.0,
    spdBonus: 36,
    critBonus: 34,
    critDmgBonus: 85,
    effResBonus: 38,
    rewardMult: 14.0,
    mythicChance: 45,
    ancientChance: 12,
    celestialChance: 0,
  },
  {
    level: 7,
    badge: 'Ⅶ',
    name: '천신',
    desc: '천신 강림 전장 (적 스탯 ×78.0 · LR~MR 적군)',
    color: '#facc15',
    statMult: 78.0,
    spdBonus: 46,
    critBonus: 42,
    critDmgBonus: 110,
    effResBonus: 46,
    rewardMult: 24.0,
    mythicChance: 62,
    ancientChance: 24,
    celestialChance: 5,
  },
  {
    level: 8,
    badge: 'Ⅷ',
    name: '혼돈',
    desc: '혼돈의 천하 (적 스탯 ×160.0 · MR 적군)',
    color: '#f472b6',
    statMult: 160.0,
    spdBonus: 58,
    critBonus: 50,
    critDmgBonus: 140,
    effResBonus: 56,
    rewardMult: 40.0,
    mythicChance: 78,
    ancientChance: 38,
    celestialChance: 12,
  },
  {
    level: 9,
    badge: 'Ⅸ',
    name: '심연',
    desc: '심연의 극한 전장 (적 스탯 ×330.0 · MR 극한)',
    color: '#a855f7',
    statMult: 330.0,
    spdBonus: 72,
    critBonus: 58,
    critDmgBonus: 175,
    effResBonus: 66,
    rewardMult: 68.0,
    mythicChance: 90,
    ancientChance: 52,
    celestialChance: 22,
  },
  {
    level: 10,
    badge: 'Ⅹ',
    name: '창세',
    desc: '창세 최후의 성전 (적 스탯 ×680.0 · 천신 장비 대량 드롭)',
    color: '#fde047',
    statMult: 680.0,
    spdBonus: 88,
    critBonus: 66,
    critDmgBonus: 215,
    effResBonus: 78,
    rewardMult: 115.0,
    mythicChance: 100,
    ancientChance: 68,
    celestialChance: 36,
  },
];

export function getWorldDifficultyMeta(diff: WorldDifficulty | number): WorldDifficultyMeta {
  const safe = Math.max(1, Math.min(WORLD_DIFFICULTY_META.length, Math.round(diff || 1)));
  return WORLD_DIFFICULTY_META[safe - 1];
}

export function getNodeEnemyGrade(tier: number, diff: WorldDifficulty = 1): GeneralGrade {
  if (diff >= 8) return 'MR';
  if (diff === 7) return tier >= 6 ? 'MR' : 'LR';
  if (diff === 6) return tier >= 4 ? 'LR' : 'UR';
  if (diff === 5) return tier >= 5 ? 'UR' : 'SSR';
  if (diff === 4) return tier >= 6 ? 'UR' : tier >= 3 ? 'SSR' : 'SR';
  if (diff === 3) return tier >= 5 ? 'SSR' : tier >= 2 ? 'SR' : 'R';
  if (diff === 2) return tier >= 6 ? 'SR' : tier >= 3 ? 'R' : 'N';
  if (tier >= 7) return 'SR';
  if (tier >= 4) return 'R';
  return 'N';
}

const SUBSTAT_POOL: { stat: StatKey; common: [number, number]; high: [number, number]; gold: [number, number] }[] = [
  { stat: 'atk', common: [12, 24], high: [25, 42], gold: [45, 72] },
  { stat: 'hp', common: [80, 150], high: [160, 260], gold: [280, 440] },
  { stat: 'def', common: [10, 20], high: [22, 36], gold: [38, 60] },
  { stat: 'spd', common: [3, 6], high: [7, 11], gold: [12, 18] },
  { stat: 'critRate', common: [2, 4], high: [5, 8], gold: [9, 14] },
  { stat: 'critDmg', common: [6, 12], high: [13, 21], gold: [22, 35] },
  { stat: 'effHit', common: [4, 8], high: [9, 14], gold: [15, 24] },
  { stat: 'effRes', common: [4, 8], high: [9, 14], gold: [15, 24] },
];

function randInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function rollSubstat(goldChancePct = 10, excludeStats: StatKey[] = []): Substat {
  const candidates = SUBSTAT_POOL.filter((p) => !excludeStats.includes(p.stat));
  const pool = candidates.length > 0 ? candidates : SUBSTAT_POOL;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  const roll = Math.random() * 100;
  if (roll < Math.min(60, goldChancePct)) {
    return { stat: picked.stat, value: randInt(picked.gold[0], picked.gold[1]), tier: 'gold' };
  }
  if (roll < Math.min(85, goldChancePct + 30)) {
    return { stat: picked.stat, value: randInt(picked.high[0], picked.high[1]), tier: 'high' };
  }
  return { stat: picked.stat, value: randInt(picked.common[0], picked.common[1]), tier: 'common' };
}

const INITIAL_SUBSTAT_COUNT: Record<ItemGrade, number> = {
  COMMON: 1,
  RARE: 1,
  EPIC: 2,
  LEGENDARY: 2,
  MYTHIC: 3,
  ANCIENT: 3,
  CELESTIAL: 4,
};

export function createItemInstance(master: ItemMaster, grade: ItemGrade, goldChancePct = 10): UserItem {
  const count = INITIAL_SUBSTAT_COUNT[grade] ?? 1;
  const substats: Substat[] = [];
  for (let i = 0; i < count; i++) {
    substats.push(rollSubstat(goldChancePct, substats.map((s) => s.stat)));
  }
  return {
    uid: `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    masterId: master.id,
    grade,
    step: 1,
    substats,
    isLocked: false,
  };
}

export function rollGachaGrade(guaranteeRPlus = false, forceSSR = false): GeneralGrade {
  if (forceSSR) return 'SSR';
  const r = Math.random() * 100;
  if (r < 1.5) return 'SSR';
  if (r < 10.0) return 'SR';
  if (r < 34.0 || guaranteeRPlus) return 'R';
  return 'N';
}

export function rollTavernGrade(): GeneralGrade {
  const r = Math.random() * 100;
  if (r < 2.5) return 'SSR';
  if (r < 14.0) return 'SR';
  if (r < 45.0) return 'R';
  return 'N';
}

export interface BattleDropResult {
  gold: number;
  enhanceStone: number;
  promoteStone: number;
  reforgeStone: number;
  droppedItems: UserItem[];
  capturedGeneral?: {
    masterId: string;
    name: string;
    grade: GeneralGrade;
    outcome?: 'new' | 'grade_up' | 'shards' | 'universal_shards';
    previousGrade?: GeneralGrade;
    shardsGained?: number;
  };
}

function rollDroppedItemGrade(tier: number, risk: number, diffMeta: WorldDifficultyMeta): ItemGrade {
  const r = Math.random() * 100;
  const riskBonus = risk * 1.5 + tier * 0.8;

  if (diffMeta.celestialChance > 0 && r < diffMeta.celestialChance + risk * 0.8) return 'CELESTIAL';
  if (diffMeta.ancientChance > 0 && r < diffMeta.ancientChance + risk * 1.2) return 'ANCIENT';
  if (diffMeta.mythicChance > 0 && r < diffMeta.mythicChance + risk * 1.5) return 'MYTHIC';

  const legThreshold = Math.min(55, 4 + (diffMeta.level - 1) * 9 + riskBonus * 0.6);
  if (r < legThreshold) return 'LEGENDARY';
  const epicThreshold = Math.min(80, 18 + (diffMeta.level - 1) * 12 + riskBonus);
  if (r < epicThreshold) return 'EPIC';
  if (r < 55 + tier * 4 || diffMeta.level >= 3) return 'RARE';
  return 'COMMON';
}

export function rollBattleRewards(params: {
  node: NodeMaster;
  decrees: DecreeId[];
  allItems: ItemMaster[];
  allGenerals: GeneralMaster[];
  isBountifulRegion?: boolean;
  warRoomBonusPct?: number;
  forgeGoldBonus?: number;
  worldDifficulty?: WorldDifficulty;
}): BattleDropResult {
  const {
    node,
    decrees,
    allItems,
    allGenerals,
    isBountifulRegion = false,
    warRoomBonusPct = 0,
    forgeGoldBonus = 0,
    worldDifficulty = 1,
  } = params;

  const diffMeta = getWorldDifficultyMeta(worldDifficulty);
  const risk = calculateRiskLevel(decrees);
  const riskMult = 1 + risk * 0.18;
  const warMult = 1 + warRoomBonusPct / 100;
  const bossMult = node.type === 'boss' ? 1.8 : 1.0;
  const regionMult = isBountifulRegion ? 1.15 : 1.0;
  const totalMult = diffMeta.rewardMult * riskMult * warMult * bossMult * regionMult;

  const gold = Math.round((420 + node.tier * 165) * totalMult);
  const enhanceStone = Math.max(1, Math.round((2 + Math.floor(node.tier * 0.8)) * diffMeta.rewardMult * riskMult * bossMult));
  const promoteStone = Math.max(
    node.type === 'boss' || diffMeta.level >= 3 ? 1 : 0,
    Math.round((node.type === 'boss' ? 2.5 : 0.7) * diffMeta.rewardMult * (1 + risk * 0.12))
  );
  const reforgeStone = Math.max(
    node.type === 'boss' || diffMeta.level >= 4 ? 1 : 0,
    Math.round((node.type === 'boss' ? 1.8 : 0.4) * diffMeta.rewardMult * (1 + risk * 0.1))
  );

  const dropCount = node.type === 'boss' ? (diffMeta.level >= 6 ? 3 : 2) : (diffMeta.level >= 7 || Math.random() < 0.35 + risk * 0.05 ? 2 : 1);
  const goldSubChance = 8 + diffMeta.level * 3 + risk * 1.5 + forgeGoldBonus;
  const droppedItems: UserItem[] = [];
  for (let i = 0; i < dropCount; i++) {
    const pickedMaster = allItems[Math.floor(Math.random() * allItems.length)];
    if (!pickedMaster) continue;
    const itemGrade = rollDroppedItemGrade(node.tier, risk, diffMeta);
    const createdItem = createItemInstance(pickedMaster, itemGrade, goldSubChance);
    if (itemGrade === 'CELESTIAL' && diffMeta.level >= 7) {
      const minTr = diffMeta.level >= 10 ? 3 : diffMeta.level >= 9 ? 2 : diffMeta.level >= 8 ? 1 : 0;
      const maxTr = diffMeta.level >= 10 ? 7 : diffMeta.level >= 9 ? 5 : diffMeta.level >= 8 ? 3 : 1;
      const rolledTr = minTr + Math.floor(Math.random() * (maxTr - minTr + 1));
      if (rolledTr > 0) {
        createdItem.step = 3;
        createdItem.transcendLv = rolledTr;
      }
    }
    droppedItems.push(createdItem);
  }

  let capturedGeneral: BattleDropResult['capturedGeneral'];
  const captureChance = (node.type === 'boss' ? 0.32 : 0.14) + risk * 0.02 + (diffMeta.level >= 6 ? 0.08 : 0);
  if (Math.random() < captureChance && node.enemies.length > 0) {
    const enemyId = node.enemies[Math.floor(Math.random() * node.enemies.length)];
    const gm = allGenerals.find((g) => g.id === enemyId);
    if (gm) {
      const capGrade: GeneralGrade =
        diffMeta.level >= 8 && Math.random() < 0.25 ? 'SSR' :
        diffMeta.level >= 5 && Math.random() < 0.35 ? 'SR' :
        diffMeta.level >= 3 && Math.random() < 0.5 ? 'R' : 'N';
      capturedGeneral = {
        masterId: gm.id,
        name: gm.name,
        grade: capGrade,
      };
    }
  }

  return {
    gold,
    enhanceStone,
    promoteStone,
    reforgeStone,
    droppedItems,
    capturedGeneral,
  };
}
