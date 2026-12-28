import type {
  AccountBuffs,
  BeastId,
  ItemGrade,
  ItemMaster,
  TreasureMapTier,
  UserItem,
} from '../types/game';
import { createItemInstance } from './dropSystem';

// ════════════════════════════════════════════════════════════════════════
// 1. 신수 동행 (청룡 · 백호 · 주작 · 현무 · 기린 — 6번째 슬롯)
// ════════════════════════════════════════════════════════════════════════
export interface BeastMeta {
  id: BeastId;
  name: string;
  title: string;
  emoji: string;
  accent: string;
  skillName: string;
  skillDesc: string;
  triggerEveryRounds: number;
  passiveAtkPctPerLv: number;
  passiveHpPctPerLv: number;
  passiveDefPctPerLv: number;
  passiveSpdPerLv: number;
  passiveCritDmgPerLv: number;
}

export const BEAST_MAX_LV = 10;

export const BEASTS_META: BeastMeta[] = [
  {
    id: 'qinglong',
    name: '청룡',
    title: '동방의 뇌신',
    emoji: '🐉',
    accent: 'border-cyan-400/70 bg-cyan-950/25',
    skillName: '창천 뇌격',
    skillDesc: '2라운드마다 적 전체 번개 폭격 + 방어력 감소 + 35% 기절',
    triggerEveryRounds: 2,
    passiveAtkPctPerLv: 2.5,
    passiveHpPctPerLv: 1.0,
    passiveDefPctPerLv: 1.0,
    passiveSpdPerLv: 2,
    passiveCritDmgPerLv: 2,
  },
  {
    id: 'baihu',
    name: '백호',
    title: '서방의 살성',
    emoji: '🐅',
    accent: 'border-amber-400/70 bg-amber-950/25',
    skillName: '백호 포효참',
    skillDesc: '2라운드마다 최저 체력 적 2명 극딜 처형 + 아군 전체 분노 +15',
    triggerEveryRounds: 2,
    passiveAtkPctPerLv: 3.0,
    passiveHpPctPerLv: 0.5,
    passiveDefPctPerLv: 0.5,
    passiveSpdPerLv: 1,
    passiveCritDmgPerLv: 4,
  },
  {
    id: 'zhuque',
    name: '주작',
    title: '남방의 불사조',
    emoji: '🔥',
    accent: 'border-rose-500/70 bg-rose-950/25',
    skillName: '홍련 업화',
    skillDesc: '2라운드마다 적 전체 화염 폭격 + 확정 화상(2턴) 부여',
    triggerEveryRounds: 2,
    passiveAtkPctPerLv: 2.5,
    passiveHpPctPerLv: 2.0,
    passiveDefPctPerLv: 0.5,
    passiveSpdPerLv: 1,
    passiveCritDmgPerLv: 2,
  },
  {
    id: 'xuanwu',
    name: '현무',
    title: '북방의 철벽',
    emoji: '🐢',
    accent: 'border-sky-400/70 bg-sky-950/25',
    skillName: '현무 영갑진',
    skillDesc: '2라운드마다 아군 전체 보호막 + 체력 회복 + 반사(2턴)',
    triggerEveryRounds: 2,
    passiveAtkPctPerLv: 0.5,
    passiveHpPctPerLv: 3.0,
    passiveDefPctPerLv: 3.0,
    passiveSpdPerLv: 0,
    passiveCritDmgPerLv: 1,
  },
  {
    id: 'qilin',
    name: '기린',
    title: '중원의 서수',
    emoji: '✨',
    accent: 'border-yellow-300/80 bg-yellow-950/25',
    skillName: '천명 성광',
    skillDesc: '2라운드마다 아군 전체 회복·가속·분노 +20 + 적 전체 성광 피해',
    triggerEveryRounds: 2,
    passiveAtkPctPerLv: 2.0,
    passiveHpPctPerLv: 2.0,
    passiveDefPctPerLv: 2.0,
    passiveSpdPerLv: 2,
    passiveCritDmgPerLv: 3,
  },
];

export const BEAST_MAP: Record<BeastId, BeastMeta> = Object.fromEntries(
  BEASTS_META.map((b) => [b.id, b])
) as Record<BeastId, BeastMeta>;

export function getBeastUpgradeCost(curLv: number): { beastStones: number; gold: number } {
  if (curLv <= 0) return { beastStones: 25, gold: 10000 };
  const nextLv = curLv + 1;
  return {
    beastStones: 18 + nextLv * 14,
    gold: 12000 + nextLv * 14000,
  };
}

export function computeBeastAccountBonus(beasts: Partial<Record<BeastId, number>> = {}): {
  buffs: Partial<AccountBuffs>;
  power: number;
} {
  let atkPct = 0;
  let hpPct = 0;
  let defPct = 0;
  let flatSpd = 0;
  let flatCritDmg = 0;
  let power = 0;

  for (const meta of BEASTS_META) {
    const lv = beasts[meta.id] ?? 0;
    if (lv <= 0) continue;
    atkPct += Math.round(meta.passiveAtkPctPerLv * lv);
    hpPct += Math.round(meta.passiveHpPctPerLv * lv);
    defPct += Math.round(meta.passiveDefPctPerLv * lv);
    flatSpd += Math.round(meta.passiveSpdPerLv * lv);
    flatCritDmg += Math.round(meta.passiveCritDmgPerLv * lv);
    power += Math.round(lv * 1850 + lv * lv * 220);
  }

  return {
    buffs: { atkPct, hpPct, defPct, flatSpd, flatCritDmg },
    power,
  };
}

// ════════════════════════════════════════════════════════════════════════
// 2. 신장 대장간 (완전 랜덤 장비 주조 & 10연차)
// ════════════════════════════════════════════════════════════════════════
export const FORGE_PITY_LIMIT = 30;
export const FORGE_COST_ONE = { gold: 6000, wood: 150, iron: 120 };
export const FORGE_COST_TEN = { gold: 54000, wood: 1350, iron: 1080 };

export function rollForgedItemGrade(params: {
  forceMythicPlus?: boolean;
  guaranteeEpicPlus?: boolean;
  officeRank: number;
  forgeLv: number;
}): ItemGrade {
  const { forceMythicPlus = false, guaranteeEpicPlus = false, officeRank, forgeLv } = params;
  const r = Math.random() * 100;
  const rankBonus = Math.min(12, officeRank * 0.8) + Math.min(8, forgeLv * 0.8);

  if (forceMythicPlus) {
    if (r < 8 + rankBonus * 0.9) return 'CELESTIAL';
    if (r < 32 + rankBonus * 1.4) return 'ANCIENT';
    return 'MYTHIC';
  }

  if (r < 1.2 + rankBonus * 0.22) return 'CELESTIAL';
  if (r < 4.5 + rankBonus * 0.45) return 'ANCIENT';
  if (r < 13.0 + rankBonus * 0.7) return 'MYTHIC';
  if (r < 32.0 + rankBonus * 0.8) return 'LEGENDARY';
  if (r < 64.0 || guaranteeEpicPlus) return 'EPIC';
  return 'RARE';
}

export function forgeRandomEquipBatch(params: {
  count: 1 | 10;
  allItems: ItemMaster[];
  curPity: number;
  officeRank: number;
  forgeLv: number;
}): { items: UserItem[]; nextPity: number; hitPity: boolean } {
  const { count, allItems, curPity, officeRank, forgeLv } = params;
  let pity = curPity;
  let hitPity = false;
  const created: UserItem[] = [];
  const goldSubChance = 14 + forgeLv * 3 + Math.min(18, officeRank * 1.2);

  for (let i = 0; i < count; i++) {
    pity += 1;
    const isPity = pity >= FORGE_PITY_LIMIT;
    const grade = rollForgedItemGrade({
      forceMythicPlus: isPity,
      guaranteeEpicPlus: count === 10 && i === count - 1,
      officeRank,
      forgeLv,
    });
    if (isPity || grade === 'MYTHIC' || grade === 'ANCIENT' || grade === 'CELESTIAL') {
      if (isPity) hitPity = true;
      pity = 0;
    }
    const picked = allItems[Math.floor(Math.random() * allItems.length)];
    if (picked) {
      created.push(createItemInstance(picked, grade, goldSubChance));
    }
  }

  return { items: created, nextPity: pity, hitPity };
}

// ════════════════════════════════════════════════════════════════════════
// 3. 장판파 무한 웨이브 방어전
// ════════════════════════════════════════════════════════════════════════
export function getWaveEnemyStatScale(wave: number): number {
  const w = Math.max(1, Math.round(wave));
  if (w <= 5) return Number((1.0 + (w - 1) * 0.35).toFixed(2));
  if (w <= 15) return Number((2.4 + (w - 5) * 0.9).toFixed(2));
  if (w <= 30) return Number((11.4 + (w - 15) * 2.6).toFixed(2));
  return Number((50.4 + (w - 30) * 6.5).toFixed(2));
}

export function getWaveClearRewards(wave: number): {
  gold: number;
  enhanceStone: number;
  promoteStone: number;
  beastStones: number;
  dropItem: boolean;
  mapDrop?: TreasureMapTier;
} {
  const w = Math.max(1, Math.round(wave));
  const isBossWave = w % 5 === 0;
  return {
    gold: Math.round((2200 + w * 1150) * (isBossWave ? 1.8 : 1)),
    enhanceStone: Math.round((8 + w * 3.5) * (isBossWave ? 1.7 : 1)),
    promoteStone: Math.round((2 + w * 0.9) * (isBossWave ? 1.8 : 1)),
    beastStones: Math.round((4 + Math.floor(w * 0.7)) * (isBossWave ? 2 : 1)),
    dropItem: isBossWave,
    mapDrop: isBossWave ? (w >= 25 ? 'mythic' : w >= 10 ? 'rare' : 'common') : undefined,
  };
}

// ════════════════════════════════════════════════════════════════════════
// 4. 거대 월드 보스 — '마신 여포' 딜량 시험장 (10R 무한 딜량)
// ════════════════════════════════════════════════════════════════════════
export interface WorldBossMilestone {
  id: string;
  targetDmg: number;
  label: string;
  beastStones: number;
  promoteStone: number;
  gold: number;
  itemGrade?: ItemGrade;
  mapTier?: TreasureMapTier;
}

export const WORLD_BOSS_MILESTONES: WorldBossMilestone[] = [
  { id: 'wb_50k', targetDmg: 50000, label: '5만 딜', beastStones: 20, promoteStone: 15, gold: 15000, mapTier: 'common' },
  { id: 'wb_150k', targetDmg: 150000, label: '15만 딜', beastStones: 30, promoteStone: 25, gold: 28000, itemGrade: 'EPIC' },
  { id: 'wb_400k', targetDmg: 400000, label: '40만 딜', beastStones: 45, promoteStone: 40, gold: 48000, itemGrade: 'LEGENDARY', mapTier: 'rare' },
  { id: 'wb_1m', targetDmg: 1000000, label: '100만 딜', beastStones: 65, promoteStone: 60, gold: 80000, itemGrade: 'LEGENDARY' },
  { id: 'wb_2_5m', targetDmg: 2500000, label: '250만 딜', beastStones: 90, promoteStone: 85, gold: 130000, itemGrade: 'MYTHIC', mapTier: 'rare' },
  { id: 'wb_6m', targetDmg: 6000000, label: '600만 딜', beastStones: 120, promoteStone: 120, gold: 210000, itemGrade: 'MYTHIC' },
  { id: 'wb_15m', targetDmg: 15000000, label: '1,500만 딜', beastStones: 160, promoteStone: 170, gold: 340000, itemGrade: 'ANCIENT', mapTier: 'mythic' },
  { id: 'wb_40m', targetDmg: 40000000, label: '4,000만 딜', beastStones: 220, promoteStone: 240, gold: 550000, itemGrade: 'ANCIENT' },
  { id: 'wb_100m', targetDmg: 100000000, label: '1억 딜', beastStones: 300, promoteStone: 340, gold: 880000, itemGrade: 'CELESTIAL', mapTier: 'mythic' },
  { id: 'wb_300m', targetDmg: 300000000, label: '3억 딜', beastStones: 420, promoteStone: 480, gold: 1400000, itemGrade: 'CELESTIAL', mapTier: 'mythic' },
];

// ════════════════════════════════════════════════════════════════════════
// 5. 보물 지도 발굴 — 서브 장수 원정대
// ════════════════════════════════════════════════════════════════════════
export interface TreasureMapMeta {
  tier: TreasureMapTier;
  name: string;
  durationMs: number;
  durationLabel: string;
  accent: string;
  itemCount: number;
  beastStones: number;
  reforgeStone: number;
  gemDust: number;
  gold: number;
}

export const MAX_EXPEDITION_SLOTS = 3;
export const EXPEDITION_PARTY_SIZE = 3;

export const TREASURE_MAP_META: Record<TreasureMapTier, TreasureMapMeta> = {
  common: {
    tier: 'common',
    name: '일반 보물 지도',
    durationMs: 3 * 60 * 1000,
    durationLabel: '3분',
    accent: 'border-sky-500/60 bg-sky-950/20',
    itemCount: 1,
    beastStones: 10,
    reforgeStone: 4,
    gemDust: 35,
    gold: 12000,
  },
  rare: {
    tier: 'rare',
    name: '희귀 보물 지도',
    durationMs: 8 * 60 * 1000,
    durationLabel: '8분',
    accent: 'border-purple-500/70 bg-purple-950/25',
    itemCount: 2,
    beastStones: 24,
    reforgeStone: 10,
    gemDust: 85,
    gold: 32000,
  },
  mythic: {
    tier: 'mythic',
    name: '신화 보물 지도',
    durationMs: 15 * 60 * 1000,
    durationLabel: '15분',
    accent: 'border-amber-400/80 bg-amber-950/25',
    itemCount: 3,
    beastStones: 55,
    reforgeStone: 22,
    gemDust: 190,
    gold: 85000,
  },
};

export function rollExpeditionItemGrade(tier: TreasureMapTier): ItemGrade {
  const r = Math.random() * 100;
  if (tier === 'mythic') {
    if (r < 12) return 'CELESTIAL';
    if (r < 38) return 'ANCIENT';
    if (r < 78) return 'MYTHIC';
    return 'LEGENDARY';
  }
  if (tier === 'rare') {
    if (r < 8) return 'ANCIENT';
    if (r < 32) return 'MYTHIC';
    if (r < 75) return 'LEGENDARY';
    return 'EPIC';
  }
  if (r < 12) return 'MYTHIC';
  if (r < 42) return 'LEGENDARY';
  if (r < 82) return 'EPIC';
  return 'RARE';
}
