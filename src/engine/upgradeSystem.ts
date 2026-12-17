import type { GeneralGrade, ItemGrade, ItemMaster, StepLevel, UserGeneral, UserItem } from '../types/game';
import { rollSubstat } from './dropSystem';

export interface PlayerResources {
  gold: number;
  enhanceStone: number;
  promoteStone: number;
  reforgeStone: number;
}

export const GENERAL_GRADES: GeneralGrade[] = ['N', 'R', 'SR', 'SSR', 'UR'];
export const ITEM_GRADES: ItemGrade[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY', 'MYTHIC'];

export const STEP_COSTS: Record<number, Record<1 | 2, { enhanceStone: number; gold: number }>> = {
  0: { 1: { enhanceStone: 5, gold: 500 }, 2: { enhanceStone: 10, gold: 1000 } },
  1: { 1: { enhanceStone: 12, gold: 1500 }, 2: { enhanceStone: 20, gold: 2500 } },
  2: { 1: { enhanceStone: 25, gold: 4000 }, 2: { enhanceStone: 35, gold: 6000 } },
  3: { 1: { enhanceStone: 45, gold: 10000 }, 2: { enhanceStone: 60, gold: 15000 } },
  4: { 1: { enhanceStone: 80, gold: 25000 }, 2: { enhanceStone: 100, gold: 40000 } },
};

export const PROMOTE_COSTS: Record<number, { promoteStone: number; shards: number; fodderCount: number }> = {
  0: { promoteStone: 5, shards: 10, fodderCount: 1 },
  1: { promoteStone: 15, shards: 20, fodderCount: 2 },
  2: { promoteStone: 30, shards: 35, fodderCount: 3 },
  3: { promoteStone: 60, shards: 50, fodderCount: 4 },
};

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
  const cost = PROMOTE_COSTS[gradeIdx];
  if (resources.promoteStone < cost.promoteStone || general.shards < cost.shards) {
    return { ok: false as const, error: `재료 부족 (승급석 ${cost.promoteStone}, 조각 ${cost.shards} 필요)` };
  }
  return {
    ok: true as const,
    general: {
      ...general,
      grade: nextGrade,
      step: 1 as StepLevel,
      shards: general.shards - cost.shards,
      srBranchId: nextGrade === 'SR' ? selectedBranchId : general.srBranchId,
      urBranchId: nextGrade === 'UR' ? selectedBranchId : general.urBranchId,
    },
    resources: { ...resources, promoteStone: resources.promoteStone - cost.promoteStone },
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
  const cost = PROMOTE_COSTS[gradeIdx];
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
