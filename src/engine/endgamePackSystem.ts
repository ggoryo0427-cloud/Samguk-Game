import type {
  AccountBuffs,
  CitadelState,
  InfiniteTacticKey,
  InfiniteTacticsState,
  RegionId,
  RegionTerritoryState,
  TerritoriesMap,
  UserGeneral,
} from '../types/game';
import { GENERAL_GRADES } from './upgradeSystem';
import { clampTranscendLv } from './transcendSystem';

// ════════════════════════════════════════════════════════════════════════
// 1. 무극 병법 (남는 병법P 무한 수련)
// ════════════════════════════════════════════════════════════════════════
export interface InfiniteTacticMeta {
  key: InfiniteTacticKey;
  name: string;
  desc: string;
  perLvLabel: (lv: number) => string;
}

export const INFINITE_TACTICS_META: InfiniteTacticMeta[] = [
  { key: 'atkLv', name: '무극 · 파군', desc: '아군 전체 공격력 영구 상승', perLvLabel: (lv) => `전체 공격력 +${lv * 2}%` },
  { key: 'hpLv', name: '무극 · 불멸', desc: '아군 전체 체력 영구 상승', perLvLabel: (lv) => `전체 체력 +${(lv * 2.5).toFixed(1)}%` },
  { key: 'defLv', name: '무극 · 금강', desc: '아군 전체 방어력 영구 상승', perLvLabel: (lv) => `전체 방어력 +${lv * 2}%` },
  { key: 'critDmgLv', name: '무극 · 필살', desc: '아군 전체 치명타 피해 영구 상승', perLvLabel: (lv) => `전체 치명타 피해 +${lv * 3}%` },
];

export const DEFAULT_INFINITE_TACTICS: InfiniteTacticsState = {
  atkLv: 0,
  hpLv: 0,
  defLv: 0,
  critDmgLv: 0,
};

export function getInfiniteTacticCost(curLv: number): { tacticsPoints: number; gold: number } {
  const safe = Math.max(0, Math.floor(curLv || 0));
  return {
    tacticsPoints: 2 + Math.floor(safe / 5),
    gold: 15000 + safe * 8000,
  };
}

export function computeInfiniteTacticsBonus(state?: Partial<InfiniteTacticsState>): {
  buffs: Partial<AccountBuffs>;
  power: number;
  totalLv: number;
} {
  const atkLv = Math.max(0, Math.floor(state?.atkLv ?? 0));
  const hpLv = Math.max(0, Math.floor(state?.hpLv ?? 0));
  const defLv = Math.max(0, Math.floor(state?.defLv ?? 0));
  const critDmgLv = Math.max(0, Math.floor(state?.critDmgLv ?? 0));
  const totalLv = atkLv + hpLv + defLv + critDmgLv;

  return {
    buffs: {
      atkPct: atkLv * 2,
      hpPct: Math.round(hpLv * 2.5),
      defPct: defLv * 2,
      flatCritDmg: critDmgLv * 3,
    },
    power: totalLv * 680 + Math.round(totalLv * totalLv * 12),
    totalLv,
  };
}

// ════════════════════════════════════════════════════════════════════════
// 2. 역사 인연 등급 승급 (보유 장수 최저 등급에 따라 인연 배율 최대 ×6.0)
// ════════════════════════════════════════════════════════════════════════
export interface BondMasteryInfo {
  tier: number; // 1..7
  label: string;
  mult: number;
  nextHint: string | null;
}

const BOND_TIERS: { minScore: number; label: string; mult: number }[] = [
  { minScore: 0, label: '1성 기본', mult: 1.0 },
  { minScore: 2, label: '2성 SR↑', mult: 1.4 },
  { minScore: 3, label: '3성 SSR↑', mult: 1.9 },
  { minScore: 4, label: '4성 UR↑', mult: 2.5 },
  { minScore: 5, label: '5성 LR↑', mult: 3.3 },
  { minScore: 6, label: '6성 MR↑', mult: 4.4 },
  { minScore: 7, label: '7성 초월↑', mult: 6.0 },
];

export function getBondMasteryInfo(requiredIds: string[], generals: UserGeneral[]): BondMasteryInfo {
  const byMaster = new Map(generals.map((g) => [g.masterId, g]));
  let minScore = Infinity;
  for (const id of requiredIds) {
    const g = byMaster.get(id);
    if (!g) return { tier: 0, label: '미해금', mult: 0, nextHint: '전원 보유 시 해금' };
    const baseIdx = Math.max(0, GENERAL_GRADES.indexOf(g.grade));
    const score = baseIdx + (g.grade === 'MR' && clampTranscendLv(g.transcendLv) > 0 ? 1 : 0);
    if (score < minScore) minScore = score;
  }

  let matchedIdx = 0;
  for (let i = 0; i < BOND_TIERS.length; i++) {
    if (minScore >= BOND_TIERS[i].minScore) matchedIdx = i;
  }
  const cur = BOND_TIERS[matchedIdx];
  const next = BOND_TIERS[matchedIdx + 1];
  return {
    tier: matchedIdx + 1,
    label: cur.label,
    mult: cur.mult,
    nextHint: next ? `전원 ${next.label.replace(/^\d성\s*/, '')} 시 ×${next.mult}` : '최고 인연 달성',
  };
}

// ════════════════════════════════════════════════════════════════════════
// 3. 영지 성채 초월 (황성 · 천도 · 창세천도) & 건물 레벨 상한 확장
// ════════════════════════════════════════════════════════════════════════
export const EXTENDED_TERRITORY_BUILDING_MAX_LV = 15;
export const EXTENDED_TERRITORY_SPECIALTY_MAX_LV = 15;
export const EXTENDED_DEFENSE_MAX_LV = 10;
export const EXTENDED_CITADEL_MAX_LV = 25;

export interface ExtendedCastleTier {
  name: string;
  allStatPct: number;
  prodBonusPct: number;
  badgeColor: string;
  isTranscend: boolean;
}

export function getExtendedCastleTier(
  baseCastle: { name: string; allStatPct: number; prodBonusPct: number; badgeColor: string },
  totalLv: number
): ExtendedCastleTier {
  if (totalLv >= 40) {
    return {
      name: '창세천도',
      allStatPct: 26,
      prodBonusPct: 120,
      badgeColor: 'bg-gradient-to-r from-fuchsia-900 via-rose-900 to-amber-800 border-yellow-200 text-yellow-50 shadow-[0_0_12px_rgba(253,224,71,0.5)]',
      isTranscend: true,
    };
  }
  if (totalLv >= 28) {
    return {
      name: '천도',
      allStatPct: 18,
      prodBonusPct: 85,
      badgeColor: 'bg-gradient-to-r from-purple-950 via-indigo-950 to-cyan-950 border-cyan-300 text-cyan-100',
      isTranscend: true,
    };
  }
  if (totalLv >= 18) {
    return {
      name: '황성',
      allStatPct: 12,
      prodBonusPct: 55,
      badgeColor: 'bg-gradient-to-r from-amber-950 via-rose-950 to-amber-950 border-amber-300 text-amber-100',
      isTranscend: true,
    };
  }
  return { ...baseCastle, isTranscend: false };
}

export function getExtendedTerritorySlotCost(curLv: number, baseUpgradeCost: (lv: number) => { gold: number; wood: number; iron: number }): {
  gold: number;
  wood: number;
  iron: number;
} {
  if (curLv < 5) return baseUpgradeCost(curLv);
  const extra = curLv - 4;
  return {
    gold: Math.round(9000 + extra * 6500 + extra * extra * 1400),
    wood: Math.round(320 + extra * 220 + extra * extra * 45),
    iron: Math.round(260 + extra * 185 + extra * extra * 38),
  };
}

export function getExtendedSpecialtyCost(curLv: number, baseSpecialtyCost: (lv: number) => { gold: number; wood: number; iron: number }): {
  gold: number;
  wood: number;
  iron: number;
} {
  if (curLv < 5) return baseSpecialtyCost(curLv);
  const extra = curLv - 4;
  return {
    gold: Math.round(14000 + extra * 9500 + extra * extra * 2200),
    wood: Math.round(450 + extra * 300 + extra * extra * 65),
    iron: Math.round(380 + extra * 255 + extra * extra * 55),
  };
}

export function getExtendedCitadelCost(curLv: number, baseNextCost: (lv: number) => { gold: number; enhanceStone: number }): {
  gold: number;
  enhanceStone: number;
} {
  if (curLv < 10) return baseNextCost(curLv);
  const extra = curLv - 9;
  return {
    gold: Math.round(45000 + extra * 24000 + extra * extra * 3800),
    enhanceStone: Math.round(95 + extra * 42 + extra * extra * 7),
  };
}

/** 기존 Lv.5 / Lv.10 상한을 초과해 증축한 영지·성채·내정 보너스 계산 */
export function computeEndgameTerritoryAndCitadelBonus(params: {
  territories: TerritoriesMap;
  citadel: CitadelState;
}): {
  buffs: Partial<AccountBuffs>;
  territoryExtraPower: number;
  citadelExtraPower: number;
  extraProdPct: number;
} {
  const { territories, citadel } = params;
  let atkPct = 0;
  let hpPct = 0;
  let defPct = 0;
  let territoryExtraPower = 0;
  let extraProdPct = 0;

  for (const rid of Object.keys(territories) as RegionId[]) {
    const t: RegionTerritoryState | undefined = territories[rid];
    if (!t) continue;

    let totalLv = t.specialtyLv ?? 0;
    for (const sl of t.slots) {
      if (!sl) continue;
      totalLv += sl.level;
      if (sl.level > 5) {
        const over = sl.level - 5;
        atkPct += over * 1;
        hpPct += over * 1;
        defPct += over * 1;
        territoryExtraPower += over * 520;
        extraProdPct += over * 3;
      }
    }
    if ((t.specialtyLv ?? 0) > 5) {
      const overSp = t.specialtyLv - 5;
      atkPct += overSp * 2;
      hpPct += overSp * 2;
      defPct += overSp * 2;
      territoryExtraPower += overSp * 950;
    }
    if ((t.defenseLv ?? 0) > 5) {
      const overDef = (t.defenseLv ?? 0) - 5;
      defPct += overDef * 1;
      territoryExtraPower += overDef * 380;
    }

    // 성채 초월 보너스 (황성 18 / 천도 28 / 창세천도 40)
    if (totalLv >= 40) {
      atkPct += 18;
      hpPct += 18;
      defPct += 18;
      territoryExtraPower += 14000;
      extraProdPct += 40;
    } else if (totalLv >= 28) {
      atkPct += 11;
      hpPct += 11;
      defPct += 11;
      territoryExtraPower += 8200;
      extraProdPct += 25;
    } else if (totalLv >= 18) {
      atkPct += 6;
      hpPct += 6;
      defPct += 6;
      territoryExtraPower += 4200;
      extraProdPct += 12;
    }
  }

  // 본성 내정 4시설 Lv.11~25 추가 보너스
  const overMint = Math.max(0, citadel.mintLv - 10);
  const overBarracks = Math.max(0, citadel.barracksLv - 10);
  const overForge = Math.max(0, citadel.forgeLv - 10);
  const overWar = Math.max(0, citadel.warRoomLv - 10);
  const overCitadelSum = overMint + overBarracks + overForge + overWar;

  atkPct += overBarracks * 2 + overForge * 1;
  hpPct += overBarracks * 2 + overWar * 1;
  defPct += overMint * 1 + overForge * 1;
  const citadelExtraPower = overCitadelSum * 620;

  return {
    buffs: { atkPct, hpPct, defPct },
    territoryExtraPower,
    citadelExtraPower,
    extraProdPct,
  };
}
