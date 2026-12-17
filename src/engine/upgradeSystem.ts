import type {
  GeneralGrade,
  GeneralMaster,
  ItemGrade,
  ItemMaster,
  StepLevel,
  SummonResultEntry,
  UserGeneral,
  UserItem,
} from '../types/game';
import { rollSubstat } from './dropSystem';

export interface PlayerResources {
  gold: number;
  enhanceStone: number;
  promoteStone: number;
  reforgeStone: number;
  universalShards: number;
}

export const GENERAL_GRADES: GeneralGrade[] = ['N', 'R', 'SR', 'SSR', 'UR'];
export const ITEM_GRADES: ItemGrade[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'];

export const GACHA_COST_ONE = 1500;
export const GACHA_COST_TEN = 13500;
export const GACHA_PITY_LIMIT = 30;
export const TAVERN_COST = 2500;

export const STEP_COSTS: Record<number, Record<1 | 2, { enhanceStone: number; gold: number }>> = {
  0: { 1: { enhanceStone: 5, gold: 500 }, 2: { enhanceStone: 10, gold: 1000 } },
  1: { 1: { enhanceStone: 12, gold: 1500 }, 2: { enhanceStone: 20, gold: 2500 } },
  2: { 1: { enhanceStone: 25, gold: 4000 }, 2: { enhanceStone: 35, gold: 6000 } },
  3: { 1: { enhanceStone: 45, gold: 10000 }, 2: { enhanceStone: 60, gold: 15000 } },
  4: { 1: { enhanceStone: 80, gold: 25000 }, 2: { enhanceStone: 100, gold: 40000 } },
};

/** 모든 120명 장수 공통 승급 비용 (누구나 N -> R -> SR -> SSR -> UR 가능) */
export const GENERAL_PROMOTE_COSTS: Record<number, { promoteStone: number; shards: number }> = {
  0: { promoteStone: 5, shards: 20 },
  1: { promoteStone: 12, shards: 35 },
  2: { promoteStone: 25, shards: 55 },
  3: { promoteStone: 45, shards: 80 },
};

export const ITEM_PROMOTE_COSTS: Record<number, { promoteStone: number; fodderCount: number }> = {
  0: { promoteStone: 5, fodderCount: 1 },
  1: { promoteStone: 15, fodderCount: 2 },
  2: { promoteStone: 30, fodderCount: 3 },
  3: { promoteStone: 60, fodderCount: 4 },
};

/** 중복 획득 시 해당 뽑기 등급 기준 조각 지급량 */
export const DUPLICATE_SHARDS_BY_GRADE: Record<GeneralGrade, number> = {
  N: 15,
  R: 25,
  SR: 45,
  SSR: 80,
  UR: 100,
};

export const HIGHER_GRADE_BONUS_SHARDS = 10;

export function canPromoteGeneral(general: UserGeneral, resources: PlayerResources): boolean {
  const gradeIdx = GENERAL_GRADES.indexOf(general.grade);
  if (gradeIdx < 0 || gradeIdx >= GENERAL_GRADES.length - 1) return false;
  if (general.step < 3) return false;
  const cost = GENERAL_PROMOTE_COSTS[gradeIdx];
  const totalAvailableShards = general.shards + resources.universalShards;
  return resources.promoteStone >= cost.promoteStone && totalAvailableShards >= cost.shards;
}

export function upgradeGeneralStep(general: UserGeneral, resources: PlayerResources) {
  if (general.step >= 3) return { ok: false as const, error: '이미 3단계 MAX입니다. 승급하세요.' };
  const cost = STEP_COSTS[GENERAL_GRADES.indexOf(general.grade)][general.step as 1 | 2];
  if (resources.enhanceStone < cost.enhanceStone || resources.gold < cost.gold) {
    return { ok: false as const, error: `재료 부족 (강화석 ${cost.enhanceStone}, 금화 ${cost.gold} 필요)` };
  }
  return {
    ok: true as const,
    general: { ...general, step: (general.step + 1) as StepLevel },
    resources: { ...resources, enhanceStone: resources.enhanceStone - cost.enhanceStone, gold: resources.gold - cost.gold },
  };
}

export function promoteGeneralGrade(general: UserGeneral, resources: PlayerResources, selectedBranchId?: string) {
  const gradeIdx = GENERAL_GRADES.indexOf(general.grade);
  if (gradeIdx >= GENERAL_GRADES.length - 1) return { ok: false as const, error: '이미 최고 등급(UR)입니다.' };
  if (general.step < 3) return { ok: false as const, error: '3단계를 먼저 채워야 승급할 수 있습니다.' };
  const nextGrade = GENERAL_GRADES[gradeIdx + 1];
  if ((nextGrade === 'SR' || nextGrade === 'UR') && !selectedBranchId) {
    return { ok: false as const, error: `${nextGrade} 승급 특성 분기(2택 1)를 선택하세요.` };
  }
  const cost = GENERAL_PROMOTE_COSTS[gradeIdx];
  const useOwn = Math.min(general.shards, cost.shards);
  const needUniversal = cost.shards - useOwn;

  if (resources.promoteStone < cost.promoteStone || resources.universalShards < needUniversal) {
    return {
      ok: false as const,
      error: `재료 부족 (승급석 ${cost.promoteStone}, 조각 합계 ${cost.shards} 필요 · 부족한 만능 조각 ${Math.max(0, needUniversal - resources.universalShards)}개)`,
    };
  }
  return {
    ok: true as const,
    general: {
      ...general,
      grade: nextGrade,
      step: 1 as StepLevel,
      shards: general.shards - useOwn,
      srBranchId: nextGrade === 'SR' ? selectedBranchId : general.srBranchId,
      urBranchId: nextGrade === 'UR' ? selectedBranchId : general.urBranchId,
    },
    resources: {
      ...resources,
      promoteStone: resources.promoteStone - cost.promoteStone,
      universalShards: resources.universalShards - needUniversal,
    },
    usedUniversalShards: needUniversal,
  };
}

/** UR 달성 장수의 초과 조각을 공용 만능 조각으로 1:1 전환 */
export function convertOverflowShardsToUniversal(general: UserGeneral, resources: PlayerResources) {
  if (general.grade !== 'UR') return { ok: false as const, error: 'UR 최고 등급 장수의 초과 조각만 전환할 수 있습니다.' };
  if (general.shards <= 0) return { ok: false as const, error: '전환할 초과 조각이 없습니다.' };
  const converted = general.shards;
  return {
    ok: true as const,
    converted,
    general: { ...general, shards: 0 },
    resources: { ...resources, universalShards: resources.universalShards + converted },
  };
}

/**
 * 장수 획득/중복 처리 통합 함수:
 * - 미보유: 획득 등급으로 즉시 합류
 * - 보유 & 더 높은 등급 획득: 현재 장수가 즉시 그 등급으로 자동 승급(+보너스 조각 10개)
 * - 보유 & 동일/낮은 등급 획득: 등급별 조각 지급 (UR인 경우 만능 조각으로 자동 전환)
 */
export function mergeGeneralAcquisition(params: {
  generals: UserGeneral[];
  resources: PlayerResources;
  master: GeneralMaster;
  pulledGrade: GeneralGrade;
  uidSuffix: string;
}): { generals: UserGeneral[]; resources: PlayerResources; entry: SummonResultEntry } {
  const { generals, resources, master, pulledGrade, uidSuffix } = params;
  const idx = generals.findIndex((g) => g.masterId === master.id);

  if (idx < 0) {
    const newGen: UserGeneral = {
      uid: `ug_${uidSuffix}`,
      masterId: master.id,
      grade: pulledGrade,
      step: 1 as StepLevel,
      shards: 0,
      equippedItems: {},
    };
    return {
      generals: [...generals, newGen],
      resources,
      entry: {
        id: `sr_${uidSuffix}`,
        masterId: master.id,
        name: master.name,
        hanja: master.hanja,
        role: master.role,
        image: master.image,
        pulledGrade,
        outcome: 'new',
        shardsGained: 0,
      },
    };
  }

  const existing = generals[idx];
  const curRank = GENERAL_GRADES.indexOf(existing.grade);
  const newRank = GENERAL_GRADES.indexOf(pulledGrade);

  if (newRank > curRank) {
    const upgraded: UserGeneral = {
      ...existing,
      grade: pulledGrade,
      shards: existing.shards + HIGHER_GRADE_BONUS_SHARDS,
    };
    const nextGens = generals.map((g, i) => (i === idx ? upgraded : g));
    return {
      generals: nextGens,
      resources,
      entry: {
        id: `sr_${uidSuffix}`,
        masterId: master.id,
        name: master.name,
        hanja: master.hanja,
        role: master.role,
        image: master.image,
        pulledGrade,
        outcome: 'grade_up',
        previousGrade: existing.grade,
        shardsGained: HIGHER_GRADE_BONUS_SHARDS,
      },
    };
  }

  const gain = DUPLICATE_SHARDS_BY_GRADE[pulledGrade];
  if (existing.grade === 'UR') {
    return {
      generals,
      resources: { ...resources, universalShards: resources.universalShards + gain },
      entry: {
        id: `sr_${uidSuffix}`,
        masterId: master.id,
        name: master.name,
        hanja: master.hanja,
        role: master.role,
        image: master.image,
        pulledGrade,
        outcome: 'universal_shards',
        shardsGained: gain,
      },
    };
  }

  const nextGens = generals.map((g, i) => (i === idx ? { ...g, shards: g.shards + gain } : g));
  return {
    generals: nextGens,
    resources,
    entry: {
      id: `sr_${uidSuffix}`,
      masterId: master.id,
      name: master.name,
      hanja: master.hanja,
      role: master.role,
      image: master.image,
      pulledGrade,
      outcome: 'shards',
      shardsGained: gain,
    },
  };
}

export function upgradeItemStep(item: UserItem, resources: PlayerResources) {
  if (item.step >= 3) return { ok: false as const, error: '이미 3단계 MAX입니다. 승급하세요.' };
  const cost = STEP_COSTS[ITEM_GRADES.indexOf(item.grade)][item.step as 1 | 2];
  if (resources.enhanceStone < cost.enhanceStone || resources.gold < cost.gold) {
    return { ok: false as const, error: `재료 부족 (강화석 ${cost.enhanceStone}, 금화 ${cost.gold} 필요)` };
  }
  return {
    ok: true as const,
    item: { ...item, step: (item.step + 1) as StepLevel },
    resources: { ...resources, enhanceStone: resources.enhanceStone - cost.enhanceStone, gold: resources.gold - cost.gold },
  };
}

export function promoteItemGrade(params: {
  targetItem: UserItem;
  fodderItems: UserItem[];
  itemMasters: Record<string, ItemMaster>;
  resources: PlayerResources;
}) {
  const { targetItem, fodderItems, itemMasters, resources } = params;
  const gradeIdx = ITEM_GRADES.indexOf(targetItem.grade);
  if (gradeIdx >= ITEM_GRADES.length - 1) return { ok: false as const, error: '이미 신화 등급입니다.' };
  if (targetItem.step < 3) return { ok: false as const, error: '3단계를 먼저 채워야 승급할 수 있습니다.' };
  const cost = ITEM_PROMOTE_COSTS[gradeIdx];
  const slot = itemMasters[targetItem.masterId]?.slot;
  const valid = fodderItems.filter((f) => f.uid !== targetItem.uid && !f.isLocked && !f.equippedGeneralUid && itemMasters[f.masterId]?.slot === slot);
  if (valid.length < cost.fodderCount) return { ok: false as const, error: `동일 부위 미장착 재료 ${cost.fodderCount}개 필요` };
  if (resources.promoteStone < cost.promoteStone) return { ok: false as const, error: `승급석 ${cost.promoteStone}개 필요` };

  const newSub = rollSubstat(8 + gradeIdx * 5, targetItem.substats.map((s) => s.stat));
  return {
    ok: true as const,
    item: { ...targetItem, grade: ITEM_GRADES[gradeIdx + 1], step: 1 as StepLevel, substats: [...targetItem.substats, newSub] },
    consumedFodderUids: valid.slice(0, cost.fodderCount).map((f) => f.uid),
    resources: { ...resources, promoteStone: resources.promoteStone - cost.promoteStone },
  };
}

export function transplantSubstat(params: {
  targetItem: UserItem;
  donorItem: UserItem;
  targetSubstatIndex: number;
  donorSubstatIndex: number;
  resources: PlayerResources;
}) {
  const { targetItem, donorItem, targetSubstatIndex, donorSubstatIndex, resources } = params;
  if (targetItem.uid === donorItem.uid) return { ok: false as const, error: '같은 장비에는 이식할 수 없습니다.' };
  if (donorItem.isLocked || donorItem.equippedGeneralUid) return { ok: false as const, error: '잠금/장착 장비는 재료 불가' };
  if (!targetItem.substats[targetSubstatIndex] || !donorItem.substats[donorSubstatIndex]) return { ok: false as const, error: '옵션 슬롯 오류' };
  if (resources.reforgeStone < 3 || resources.gold < 3000) return { ok: false as const, error: '재련석 3개, 금화 3,000 필요' };

  const incoming = donorItem.substats[donorSubstatIndex];
  return {
    ok: true as const,
    updatedTarget: { ...targetItem, substats: targetItem.substats.map((s, i) => (i === targetSubstatIndex ? { ...incoming } : s)) },
    consumedDonorUid: donorItem.uid,
    resources: { ...resources, reforgeStone: resources.reforgeStone - 3, gold: resources.gold - 3000 },
  };
}

const DISMANTLE_YIELD: Record<ItemGrade, { enhanceStone: number; reforgeStone: number }> = {
  COMMON: { enhanceStone: 3, reforgeStone: 0 },
  RARE: { enhanceStone: 8, reforgeStone: 1 },
  EPIC: { enhanceStone: 18, reforgeStone: 2 },
  LEGENDARY: { enhanceStone: 40, reforgeStone: 5 },
  MYTHIC: { enhanceStone: 90, reforgeStone: 12 },
};

export function dismantleItems(items: UserItem[]) {
  let enhanceStoneGained = 0;
  let reforgeStoneGained = 0;
  const dismantledUids: string[] = [];
  for (const item of items) {
    if (item.isLocked || item.equippedGeneralUid) continue;
    const y = DISMANTLE_YIELD[item.grade];
    enhanceStoneGained += y.enhanceStone;
    reforgeStoneGained += y.reforgeStone;
    dismantledUids.push(item.uid);
  }
  return { enhanceStoneGained, reforgeStoneGained, dismantledUids };
}
