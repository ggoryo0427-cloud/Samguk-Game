import type {
  GeneralGrade,
  ItemGrade,
  ItemMaster,
  StepLevel,
  UserGeneral,
  UserItem,
} from '../types/game';
import { rollSubstat } from './dropSystem';
import type { PlayerResources } from './upgradeSystem';

export const TRANSCEND_MAX_LV = 24; // 8 초월 등급 × 각 3단계 (+24단계)

export interface TranscendTierMeta {
  tierIndex: number; // 0..7
  genCode: string;
  genName: string;
  itemName: string;
  baseMult: number;
  style: string;
}

export const TRANSCEND_TIERS: TranscendTierMeta[] = [
  {
    tierIndex: 0,
    genCode: 'XR',
    genName: '태고(XR)',
    itemName: '혼돈',
    baseMult: 1.35,
    style: 'text-cyan-100 border-cyan-300 bg-gradient-to-r from-cyan-950 via-sky-950 to-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.4)]',
  },
  {
    tierIndex: 1,
    genCode: 'DR',
    genName: '천신(DR)',
    itemName: '심연',
    baseMult: 2.25,
    style: 'text-amber-100 border-amber-300 bg-gradient-to-r from-amber-950 via-yellow-950 to-stone-950 shadow-[0_0_10px_rgba(251,191,36,0.45)]',
  },
  {
    tierIndex: 2,
    genCode: 'CR',
    genName: '혼돈(CR)',
    itemName: '불멸',
    baseMult: 3.7,
    style: 'text-rose-100 border-rose-400 bg-gradient-to-r from-rose-950 via-fuchsia-950 to-stone-950 shadow-[0_0_12px_rgba(244,63,94,0.45)]',
  },
  {
    tierIndex: 3,
    genCode: 'AR',
    genName: '심연(AR)',
    itemName: '성역',
    baseMult: 6.1,
    style: 'text-purple-100 border-purple-400 bg-gradient-to-r from-purple-950 via-indigo-950 to-slate-950 shadow-[0_0_12px_rgba(192,132,252,0.5)]',
  },
  {
    tierIndex: 4,
    genCode: 'IR',
    genName: '불멸(IR)',
    itemName: '무극',
    baseMult: 10.0,
    style: 'text-emerald-100 border-emerald-300 bg-gradient-to-r from-emerald-950 via-teal-950 to-cyan-950 shadow-[0_0_12px_rgba(52,211,153,0.5)]',
  },
  {
    tierIndex: 5,
    genCode: 'ER',
    genName: '성역(ER)',
    itemName: '태허',
    baseMult: 16.5,
    style: 'text-sky-100 border-sky-300 bg-gradient-to-r from-sky-950 via-indigo-950 to-purple-950 shadow-[0_0_14px_rgba(56,189,248,0.55)]',
  },
  {
    tierIndex: 6,
    genCode: 'OR',
    genName: '무극(OR)',
    itemName: '천명',
    baseMult: 27.0,
    style: 'text-fuchsia-100 border-fuchsia-300 bg-gradient-to-r from-fuchsia-950 via-purple-950 to-cyan-950 shadow-[0_0_14px_rgba(232,121,249,0.55)]',
  },
  {
    tierIndex: 7,
    genCode: 'GR',
    genName: '창세(GR)',
    itemName: '창세',
    baseMult: 44.0,
    style: 'text-yellow-50 border-yellow-200 bg-gradient-to-r from-fuchsia-900 via-rose-900 to-amber-800 shadow-[0_0_16px_rgba(253,224,71,0.65)]',
  },
];

const STEP_MULTS = [1.0, 1.15, 1.32];

export function clampTranscendLv(lv?: number): number {
  return Math.max(0, Math.min(TRANSCEND_MAX_LV, Math.floor(lv ?? 0)));
}

export function getTranscendStatMult(lv?: number): number {
  const safe = clampTranscendLv(lv);
  if (safe <= 0) return 1.0;
  const tierIdx = Math.min(TRANSCEND_TIERS.length - 1, Math.floor((safe - 1) / 3));
  const stepIdx = (safe - 1) % 3;
  return Number((TRANSCEND_TIERS[tierIdx].baseMult * STEP_MULTS[stepIdx]).toFixed(2));
}

export function getTranscendPowerMult(lv?: number): number {
  const sm = getTranscendStatMult(lv);
  if (sm <= 1) return 1.0;
  return Number(Math.pow(sm, 0.72).toFixed(3));
}

export function getGeneralDisplayTier(grade: GeneralGrade, step: StepLevel, transcendLv?: number): {
  code: string;
  label: string;
  step: number;
  isTranscend: boolean;
  style?: string;
} {
  const safe = grade === 'MR' ? clampTranscendLv(transcendLv) : 0;
  if (safe <= 0) {
    return { code: grade, label: grade, step, isTranscend: false };
  }
  const tierIdx = Math.min(TRANSCEND_TIERS.length - 1, Math.floor((safe - 1) / 3));
  const meta = TRANSCEND_TIERS[tierIdx];
  return {
    code: meta.genCode,
    label: meta.genName,
    step: ((safe - 1) % 3) + 1,
    isTranscend: true,
    style: meta.style,
  };
}

export function getItemDisplayTier(grade: ItemGrade, step: StepLevel, transcendLv?: number): {
  label: string;
  step: number;
  isTranscend: boolean;
  style?: string;
} {
  const safe = grade === 'CELESTIAL' ? clampTranscendLv(transcendLv) : 0;
  if (safe <= 0) {
    return { label: grade, step, isTranscend: false };
  }
  const tierIdx = Math.min(TRANSCEND_TIERS.length - 1, Math.floor((safe - 1) / 3));
  const meta = TRANSCEND_TIERS[tierIdx];
  return {
    label: meta.itemName,
    step: ((safe - 1) % 3) + 1,
    isTranscend: true,
    style: meta.style,
  };
}

export function getGeneralTranscendCost(curLv?: number): {
  isGradeBreak: boolean;
  shards: number;
  promoteStone: number;
  enhanceStone: number;
  gold: number;
  nextLabel: string;
  nextStep: number;
} | null {
  const safe = clampTranscendLv(curLv);
  if (safe >= TRANSCEND_MAX_LV) return null;
  const nextLv = safe + 1;
  const tierIdx = Math.floor((nextLv - 1) / 3);
  const nextStep = ((nextLv - 1) % 3) + 1;
  const isGradeBreak = nextStep === 1;
  const meta = TRANSCEND_TIERS[tierIdx];

  const breakShards = [400, 520, 680, 880, 1120, 1420, 1780, 2200][tierIdx] ?? 2200;
  const breakProm = [220, 290, 380, 490, 620, 780, 980, 1220][tierIdx] ?? 1220;
  const baseEnh = [220, 310, 430, 580, 770, 1000, 1280, 1620][tierIdx] ?? 1620;
  const baseGold = [160000, 240000, 350000, 500000, 700000, 960000, 1300000, 1750000][tierIdx] ?? 1750000;

  if (isGradeBreak) {
    return {
      isGradeBreak: true,
      shards: breakShards,
      promoteStone: breakProm,
      enhanceStone: baseEnh,
      gold: baseGold,
      nextLabel: meta.genName,
      nextStep,
    };
  }
  const stepFactor = nextStep === 2 ? 0.65 : 0.9;
  return {
    isGradeBreak: false,
    shards: 0,
    promoteStone: 0,
    enhanceStone: Math.round(baseEnh * stepFactor),
    gold: Math.round(baseGold * stepFactor),
    nextLabel: meta.genName,
    nextStep,
  };
}

export function getItemTranscendCost(curLv?: number, discountPct = 0): {
  isGradeBreak: boolean;
  fodderCount: number;
  promoteStone: number;
  enhanceStone: number;
  reforgeStone: number;
  gold: number;
  nextLabel: string;
  nextStep: number;
} | null {
  const safe = clampTranscendLv(curLv);
  if (safe >= TRANSCEND_MAX_LV) return null;
  const nextLv = safe + 1;
  const tierIdx = Math.floor((nextLv - 1) / 3);
  const nextStep = ((nextLv - 1) % 3) + 1;
  const isGradeBreak = nextStep === 1;
  const meta = TRANSCEND_TIERS[tierIdx];
  const discMult = 1 - Math.min(48, Math.max(0, discountPct)) / 100;

  const breakFodder = [4, 5, 6, 7, 8, 9, 10, 12][tierIdx] ?? 12;
  const breakProm = [200, 270, 360, 470, 600, 760, 950, 1180][tierIdx] ?? 1180;
  const breakReforge = [10, 15, 22, 30, 40, 52, 66, 84][tierIdx] ?? 84;
  const baseEnh = [200, 280, 390, 530, 700, 920, 1180, 1500][tierIdx] ?? 1500;
  const baseGold = [150000, 220000, 320000, 460000, 640000, 880000, 1200000, 1600000][tierIdx] ?? 1600000;

  if (isGradeBreak) {
    return {
      isGradeBreak: true,
      fodderCount: breakFodder,
      promoteStone: breakProm,
      enhanceStone: Math.max(1, Math.round(baseEnh * discMult)),
      reforgeStone: breakReforge,
      gold: Math.max(1000, Math.round(baseGold * discMult)),
      nextLabel: meta.itemName,
      nextStep,
    };
  }
  const stepFactor = nextStep === 2 ? 0.65 : 0.9;
  return {
    isGradeBreak: false,
    fodderCount: 0,
    promoteStone: 0,
    enhanceStone: Math.max(1, Math.round(baseEnh * stepFactor * discMult)),
    reforgeStone: 0,
    gold: Math.max(1000, Math.round(baseGold * stepFactor * discMult)),
    nextLabel: meta.itemName,
    nextStep,
  };
}

export function transcendGeneral(general: UserGeneral, resources: PlayerResources) {
  if (general.grade !== 'MR' || general.step < 3) {
    return { ok: false as const, error: '신화(MR) 3단계를 먼저 달성해야 초월할 수 있습니다.' };
  }
  const curLv = clampTranscendLv(general.transcendLv);
  const cost = getGeneralTranscendCost(curLv);
  if (!cost) {
    return { ok: false as const, error: '이미 최종 초월 등급(창세 GR 3단계)입니다!' };
  }
  const useOwn = Math.min(general.shards, cost.shards);
  const needUniversal = cost.shards - useOwn;
  if (
    resources.enhanceStone < cost.enhanceStone ||
    resources.promoteStone < cost.promoteStone ||
    resources.gold < cost.gold ||
    resources.universalShards < needUniversal
  ) {
    return {
      ok: false as const,
      error: cost.isGradeBreak
        ? `초월 재료 부족 (조각 ${cost.shards} · 승급석 ${cost.promoteStone} · 강화석 ${cost.enhanceStone} · ${(cost.gold / 10000).toFixed(0)}만G)`
        : `강화 재료 부족 (강화석 ${cost.enhanceStone} · ${(cost.gold / 10000).toFixed(0)}만G)`,
    };
  }
  const nextLv = curLv + 1;
  return {
    ok: true as const,
    general: {
      ...general,
      shards: general.shards - useOwn,
      transcendLv: nextLv,
    },
    resources: {
      ...resources,
      enhanceStone: resources.enhanceStone - cost.enhanceStone,
      promoteStone: resources.promoteStone - cost.promoteStone,
      gold: resources.gold - cost.gold,
      universalShards: resources.universalShards - needUniversal,
    },
    nextLabel: `${cost.nextLabel} ${cost.nextStep}단계`,
    isGradeBreak: cost.isGradeBreak,
  };
}

export function transcendItem(params: {
  targetItem: UserItem;
  fodderItems: UserItem[];
  itemMasters: Record<string, ItemMaster>;
  resources: PlayerResources;
  discountPct?: number;
  forgeGoldBonus?: number;
}) {
  const { targetItem, fodderItems, itemMasters, resources, discountPct = 0, forgeGoldBonus = 0 } = params;
  if (targetItem.grade !== 'CELESTIAL' || targetItem.step < 3) {
    return { ok: false as const, error: '천신 3단계를 먼저 달성해야 초월할 수 있습니다.' };
  }
  const curLv = clampTranscendLv(targetItem.transcendLv);
  const cost = getItemTranscendCost(curLv, discountPct);
  if (!cost) {
    return { ok: false as const, error: '이미 최종 초월 등급(창세 3단계)입니다!' };
  }
  const targetMaster = itemMasters[targetItem.masterId];
  const slotFodder = cost.isGradeBreak
    ? fodderItems.filter(
        (f) =>
          f.uid !== targetItem.uid &&
          !f.equippedGeneralUid &&
          !f.isLocked &&
          (f.transcendLv ?? 0) === 0 &&
          itemMasters[f.masterId]?.slot === targetMaster?.slot
      )
    : [];

  if (
    resources.enhanceStone < cost.enhanceStone ||
    resources.promoteStone < cost.promoteStone ||
    resources.reforgeStone < cost.reforgeStone ||
    resources.gold < cost.gold ||
    slotFodder.length < cost.fodderCount
  ) {
    return {
      ok: false as const,
      error: cost.isGradeBreak
        ? `초월 재료 부족 (동부위 재료 ${cost.fodderCount} · 승급석 ${cost.promoteStone} · 강화석 ${cost.enhanceStone} · 재련석 ${cost.reforgeStone})`
        : `강화 재료 부족 (강화석 ${cost.enhanceStone} · ${(cost.gold / 10000).toFixed(0)}만G)`,
    };
  }

  const consumedUids = slotFodder.slice(0, cost.fodderCount).map((f) => f.uid);
  const nextSubstats = [...targetItem.substats];
  if (cost.isGradeBreak) {
    if (nextSubstats.length < 6) {
      nextSubstats.push(rollSubstat(26 + forgeGoldBonus + Math.floor(curLv / 3) * 4, nextSubstats.map((s) => s.stat)));
    } else {
      const nonGoldIdx = nextSubstats.findIndex((s) => s.tier !== 'gold');
      const pickIdx = nonGoldIdx >= 0 ? nonGoldIdx : 0;
      nextSubstats[pickIdx] = {
        ...nextSubstats[pickIdx],
        value: Math.round(nextSubstats[pickIdx].value * 1.25),
        tier: 'gold',
      };
    }
  }

  return {
    ok: true as const,
    item: {
      ...targetItem,
      transcendLv: curLv + 1,
      substats: nextSubstats,
    },
    resources: {
      ...resources,
      enhanceStone: resources.enhanceStone - cost.enhanceStone,
      promoteStone: resources.promoteStone - cost.promoteStone,
      reforgeStone: resources.reforgeStone - cost.reforgeStone,
      gold: resources.gold - cost.gold,
    },
    consumedFodderUids: consumedUids,
    nextLabel: `${cost.nextLabel} ${cost.nextStep}단계`,
    isGradeBreak: cost.isGradeBreak,
  };
}
