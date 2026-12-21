import type { GeneralGrade, GeneralMaster, ItemGrade, ItemMaster, NodeMaster, StatKey, Substat, UserItem, WorldDifficulty } from '../types/game';
import type { DecreeId } from './battleEngine';


export interface WorldDifficultyMeta {
  level: WorldDifficulty;
  badge: string;
  name: string;
  desc: string;
  statMult: number;
  spdBonus: number;
  critBonus: number;
  critDmgBonus: number;
  effResBonus: number;
  gradeShift: number;
  rewardMult: number;
  dropBonus: number;
  mythicChance: number;
  color: string;
}

export const WORLD_DIFFICULTY_META: WorldDifficultyMeta[] = [
  { level: 1, badge: 'I',   name: '일반', desc: '기본 중원 정벌 난이도',                         statMult: 1.0,  spdBonus: 0,  critBonus: 0,  critDmgBonus: 0,   effResBonus: 0,  gradeShift: 0, rewardMult: 1.0, dropBonus: 0, mythicChance: 0, color: '#d4af37' },
  { level: 2, badge: 'II',  name: '어려움', desc: '적 등급 +1 · 전투력 ×2.8 · 치명 강화',         statMult: 2.8,  spdBonus: 14, critBonus: 15, critDmgBonus: 30,  effResBonus: 12, gradeShift: 1, rewardMult: 1.6, dropBonus: 1, mythicChance: 0, color: '#38bdf8' },
  { level: 3, badge: 'III', name: '극한', desc: '적 등급 +2 · 전투력 ×8.5 · 실전 정예',           statMult: 8.5,  spdBonus: 28, critBonus: 35, critDmgBonus: 80,  effResBonus: 25, gradeShift: 2, rewardMult: 2.5, dropBonus: 2, mythicChance: 0, color: '#a855f7' },
  { level: 4, badge: 'IV',  name: '지옥', desc: '적 등급 +3 · 전투력 ×11.5 · 신화 1%',           statMult: 11.5, spdBonus: 42, critBonus: 50, critDmgBonus: 115, effResBonus: 38, gradeShift: 3, rewardMult: 4.0, dropBonus: 3, mythicChance: 1, color: '#f97316' },
  { level: 5, badge: 'V',   name: '신화', desc: 'LR·신화(MR) · 전투력 ×15.0 · 신화·태고 드랍',   statMult: 15.0, spdBonus: 56, critBonus: 62, critDmgBonus: 155, effResBonus: 50, gradeShift: 4, rewardMult: 6.5, dropBonus: 4, mythicChance: 3, color: '#f43f5e' },
];

export function getWorldDifficultyMeta(level: WorldDifficulty = 1): WorldDifficultyMeta {
  return WORLD_DIFFICULTY_META.find((d) => d.level === level) ?? WORLD_DIFFICULTY_META[0];
}

const GRADE_ORDER: GeneralGrade[] = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'];

export function getNodeEnemyGrade(nodeTier: number, difficulty: WorldDifficulty = 1): GeneralGrade {
  const baseIdx = nodeTier >= 6 ? 3 : nodeTier >= 4 ? 2 : nodeTier >= 2 ? 1 : 0;
  const shift = getWorldDifficultyMeta(difficulty).gradeShift;
  return GRADE_ORDER[Math.min(GRADE_ORDER.length - 1, baseIdx + shift)];
}

export const DECREE_META: { id: DecreeId; label: string; desc: string; risk: number }[] = [
  { id: 'enemy_atk_up', label: '적군 사기 진작', desc: '적 전체 공격력 +25%', risk: 1 },
  { id: 'heal_down', label: '군량 보급 차단', desc: '아군 회복 효과 -60%', risk: 1 },
  { id: 'turn_limit_10', label: '속전속결 군령', desc: '10라운드 이내 미격파 시 패배', risk: 2 },
  { id: 'enemy_res_up', label: '적군 강철 의지', desc: '적 효과저항 +50%', risk: 2 },
  { id: 'front_def_down', label: '배수진 강행', desc: '아군 전열 방어력 -35%', risk: 2 },
  { id: 'crit_dmg_half', label: '둔기 제한령', desc: '아군 치명타 피해 절반 감소', risk: 3 },
];

export const SUBSTAT_SLOTS_BY_GRADE: Record<ItemGrade, number> = {
  COMMON: 0, RARE: 1, EPIC: 2, LEGENDARY: 3, MYTHIC: 4, ANCIENT: 5, CELESTIAL: 6,
};

export function calculateRiskLevel(decrees: DecreeId[]): number {
  return Math.min(10, decrees.reduce((sum, id) => sum + (DECREE_META.find((d) => d.id === id)?.risk ?? 0), 0));
}

const SUBSTAT_POOL: { stat: StatKey; common: [number, number]; high: [number, number]; gold: [number, number] }[] = [
  { stat: 'hp', common: [60, 110], high: [120, 180], gold: [200, 280] },
  { stat: 'atk', common: [8, 15], high: [16, 25], gold: [28, 40] },
  { stat: 'def', common: [7, 13], high: [14, 22], gold: [25, 36] },
  { stat: 'spd', common: [3, 5], high: [6, 9], gold: [10, 14] },
  { stat: 'critRate', common: [3, 5], high: [6, 9], gold: [10, 14] },
  { stat: 'critDmg', common: [6, 11], high: [12, 18], gold: [20, 28] },
  { stat: 'effHit', common: [4, 8], high: [9, 14], gold: [16, 24] },
  { stat: 'effRes', common: [4, 8], high: [9, 14], gold: [16, 24] },
];

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const genUid = (p: string) => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

/** 전체 장수 뽑기용 독립 등급 확률 (N 66% / R 24% / SR 8.5% / SSR 1.5%) */
export function rollGachaGrade(guaranteeRPlus = false, forceSSR = false): GeneralGrade {
  if (forceSSR) return 'SSR';
  const r = Math.random() * 100;
  if (r < 1.5) return 'SSR';
  if (r < 10) return 'SR';
  if (r < 34) return 'R';
  return guaranteeRPlus ? 'R' : 'N';
}

/** 객잔 영입용 등급 확률 (N 68% / R 26% / SR 6%) */
export function rollTavernGrade(): GeneralGrade {
  const r = Math.random() * 100;
  if (r < 6) return 'SR';
  if (r < 32) return 'R';
  return 'N';
}

/** 거점 티어+난이도 기반 포획 등급 (고난도 보스·후반 거점에서만 극소 확률 SSR) */
export function rollCaptureGrade(nodeTier: number): GeneralGrade {
  const r = Math.random() * 100;
  if (nodeTier >= 8) {
    if (r < 4) return 'SSR';
    if (r < 28) return 'SR';
    return 'R';
  }
  if (nodeTier >= 6) {
    if (r < 1.5) return 'SSR';
    if (r < 20) return 'SR';
    return 'R';
  }
  if (nodeTier >= 4) {
    if (r < 10) return 'SR';
    if (r < 55) return 'R';
    return 'N';
  }
  return r < 18 ? 'R' : 'N';
}

export function rollSubstat(goldChancePercent: number, excludeStats: StatKey[] = []): Substat {
  const cands = SUBSTAT_POOL.filter((e) => !excludeStats.includes(e.stat));
  const picked = (cands.length > 0 ? cands : SUBSTAT_POOL)[randInt(0, (cands.length > 0 ? cands : SUBSTAT_POOL).length - 1)];
  const r = Math.random() * 100;
  const tier: Substat['tier'] = r < goldChancePercent ? 'gold' : r < goldChancePercent + 28 ? 'high' : 'common';
  const [min, max] = picked[tier];
  return { stat: picked.stat, value: randInt(min, max), tier };
}

export function createItemInstance(master: ItemMaster, grade: ItemGrade, goldChancePercent: number): UserItem {
  const substats: Substat[] = [];
  const used: StatKey[] = [];
  for (let i = 0; i < SUBSTAT_SLOTS_BY_GRADE[grade]; i++) {
    const s = rollSubstat(goldChancePercent, used);
    substats.push(s);
    used.push(s.stat);
  }
  return { uid: genUid('item'), masterId: master.id, grade, step: 1, substats, isLocked: false };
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
    outcome: 'new' | 'grade_up' | 'shards' | 'universal_shards';
    previousGrade?: GeneralGrade;
    shardsGained: number;
  };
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
  const risk = calculateRiskLevel(params.decrees);
  const rates =
    risk >= 10 ? { common: 15, rare: 40, epic: 35, legendary: 10, goldOption: 22 } :
    risk >= 7  ? { common: 25, rare: 45, epic: 24, legendary: 6, goldOption: 14 } :
    risk >= 3  ? { common: 45, rare: 38, epic: 15, legendary: 2, goldOption: 6 } :
    risk >= 1  ? { common: 60, rare: 32, epic: 7.5, legendary: 0.5, goldOption: 4 } :
                 { common: 72, rare: 24, epic: 4, legendary: 0, goldOption: 2 };

  const diffMeta = getWorldDifficultyMeta(params.worldDifficulty ?? 1);
  const rewardMult =
    (1 + 0.25 * params.node.tier) *
    (1 + 0.18 * risk) *
    (1 + (params.warRoomBonusPct ?? 0) / 100) *
    diffMeta.rewardMult;
  const bossBonus = params.node.type === 'boss' ? 1.5 : 1.0;

  const gold = Math.round(520 * rewardMult * bossBonus);
  const enhanceStone = Math.max(2, Math.round(4 * rewardMult * bossBonus));
  const promoteStone = Math.round(
    (params.node.type === 'boss' ? 3 : 1) *
    (1 + risk * 0.2) *
    (params.isBountifulRegion ? 2 : 1) *
    (1 + diffMeta.dropBonus * 0.5)
  );
  const reforgeStone = Math.random() < 0.35 + risk * 0.05 + diffMeta.dropBonus * 0.1 ? randInt(1, 2 + diffMeta.dropBonus) : 0;

  let dropCount = params.node.type === 'boss' ? 2 : 1;
  if (risk >= 5 && Math.random() < 0.5) dropCount += 1;
  if (params.isBountifulRegion && Math.random() < 0.3) dropCount += 1;
  if (diffMeta.level >= 3 && Math.random() < 0.35 * (diffMeta.level - 2)) dropCount += 1;

  const legChance = Math.min(22, rates.legendary + diffMeta.dropBonus * 3);
  const epicChance = Math.min(35, rates.epic + diffMeta.dropBonus * 4);
  const ancientChance = diffMeta.level >= 5 ? 0.5 : 0;
  const mythicChance = diffMeta.mythicChance;

  const droppedItems: UserItem[] = [];
  for (let i = 0; i < dropCount; i++) {
    const master = params.allItems[randInt(0, params.allItems.length - 1)];
    const r = Math.random() * 100;
    const grade: ItemGrade =
      r < ancientChance ? 'ANCIENT' :
      r < ancientChance + mythicChance ? 'MYTHIC' :
      r < ancientChance + mythicChance + legChance ? 'LEGENDARY' :
      r < ancientChance + mythicChance + legChance + epicChance ? 'EPIC' :
      r < ancientChance + mythicChance + legChance + epicChance + rates.rare ? 'RARE' : 'COMMON';
    droppedItems.push(createItemInstance(master, grade, rates.goldOption + diffMeta.dropBonus * 4 + (params.forgeGoldBonus ?? 0)));
  }

  let capturedGeneral: BattleDropResult['capturedGeneral'];
  if (params.node.enemies.length > 0 && Math.random() * 100 < 16 + risk * 1.5 + diffMeta.dropBonus * 2) {
    const pickedId = params.node.enemies[randInt(0, params.node.enemies.length - 1)];
    const genMaster = params.allGenerals.find((g) => g.id === pickedId);
    if (genMaster) {
      capturedGeneral = {
        masterId: genMaster.id,
        name: genMaster.name,
        grade: rollCaptureGrade(params.node.tier + diffMeta.gradeShift),
        outcome: 'new',
        shardsGained: 0,
      };
    }
  }

  return { gold, enhanceStone, promoteStone, reforgeStone, droppedItems, capturedGeneral };
}
