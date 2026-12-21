import type {
  AccountBuffs,
  GeneralGrade,
  GeneralMaster,
  NodeMaster,
  RegionEnv,
  RegionId,
  RegionTerritoryState,
  TerritoriesMap,
  TerritoryBuildingType,
  UserGeneral,
} from '../types/game';

export const TERRITORY_BUILDING_MAX_LV = 5;
export const TERRITORY_SPECIALTY_MAX_LV = 5;

export interface TerritoryBuildingMeta {
  type: TerritoryBuildingType;
  name: string;
  category: 'prod' | 'combat';
  shortDesc: string;
  effectText: (lv: number) => string;
  buildCost: { gold: number; wood: number; iron: number };
  upgradeCost: (curLv: number) => { gold: number; wood: number; iron: number };
}

export const TERRITORY_BUILDINGS: TerritoryBuildingMeta[] = [
  {
    type: 'lumber_mill',
    name: '벌목장',
    category: 'prod',
    shortDesc: '영지 건설의 기본인 목재를 자동 생산합니다.',
    effectText: (lv) => `분당 목재 +${4 * lv}`,
    buildCost: { gold: 800, wood: 40, iron: 20 },
    upgradeCost: (lv) => ({ gold: 1000 * lv, wood: 55 * lv, iron: 30 * lv }),
  },
  {
    type: 'iron_mine',
    name: '철광산',
    category: 'prod',
    shortDesc: '고급 건물과 성채 증축에 필요한 철광을 생산합니다.',
    effectText: (lv) => `분당 철광 +${3 * lv}`,
    buildCost: { gold: 900, wood: 50, iron: 20 },
    upgradeCost: (lv) => ({ gold: 1100 * lv, wood: 65 * lv, iron: 35 * lv }),
  },
  {
    type: 'market',
    name: '성내 시장',
    category: 'prod',
    shortDesc: '상인들에게 세금을 걷어 금화를 자동 생산합니다.',
    effectText: (lv) => `분당 금화 +${90 * lv}G`,
    buildCost: { gold: 1000, wood: 60, iron: 30 },
    upgradeCost: (lv) => ({ gold: 1400 * lv, wood: 70 * lv, iron: 40 * lv }),
  },
  {
    type: 'gem_quarry',
    name: '보옥 채굴갱',
    category: 'prod',
    shortDesc: '보옥 세공용 보옥 가루를 꾸준히 캐냅니다.',
    effectText: (lv) => `분당 보옥가루 +${1.2 * lv}`,
    buildCost: { gold: 1500, wood: 80, iron: 60 },
    upgradeCost: (lv) => ({ gold: 1800 * lv, wood: 90 * lv, iron: 75 * lv }),
  },
  {
    type: 'relic_dig',
    name: '유물 발굴소',
    category: 'prod',
    shortDesc: '천하 신기 강화용 유물 조각을 발굴합니다.',
    effectText: (lv) => `분당 유물조각 +${0.8 * lv}`,
    buildCost: { gold: 1800, wood: 90, iron: 80 },
    upgradeCost: (lv) => ({ gold: 2200 * lv, wood: 110 * lv, iron: 95 * lv }),
  },
  {
    type: 'training_ground',
    name: '연병장',
    category: 'combat',
    shortDesc: '병사를 조련해 아군 전체 공격력을 영구 상승시킵니다.',
    effectText: (lv) => `아군 전체 공격력 +${lv * 2.5}%`,
    buildCost: { gold: 1400, wood: 75, iron: 65 },
    upgradeCost: (lv) => ({ gold: 1800 * lv, wood: 95 * lv, iron: 85 * lv }),
  },
  {
    type: 'fortress_wall',
    name: '성벽 · 망루',
    category: 'combat',
    shortDesc: '성곽을 보강해 아군 전체 방어력과 체력을 영구 상승시킵니다.',
    effectText: (lv) => `방어력 +${lv * 3}% · 체력 +${lv * 2.5}%`,
    buildCost: { gold: 1400, wood: 85, iron: 75 },
    upgradeCost: (lv) => ({ gold: 1800 * lv, wood: 105 * lv, iron: 95 * lv }),
  },
];

export const BUILDING_META_MAP: Record<TerritoryBuildingType, TerritoryBuildingMeta> = Object.fromEntries(
  TERRITORY_BUILDINGS.map((b) => [b.type, b])
) as Record<TerritoryBuildingType, TerritoryBuildingMeta>;

export interface RegionSpecialtyMeta {
  regionId: RegionId;
  name: string;
  desc: string;
  atkPctPerLv: number;
  hpPctPerLv: number;
  defPctPerLv: number;
  spdPerLv: number;
  critRatePerLv: number;
  critDmgPerLv: number;
  prodBonusPctPerLv: number;
}

export const REGION_SPECIALTIES: Record<RegionId, RegionSpecialtyMeta> = {
  chibi_heat: { regionId: 'chibi_heat', name: '적벽 화공창', desc: '치명타 피해 +5%/Lv · 공격력 +2%/Lv', atkPctPerLv: 2, hpPctPerLv: 0, defPctPerLv: 0, spdPerLv: 0, critRatePerLv: 0, critDmgPerLv: 5, prodBonusPctPerLv: 0 },
  xiliang_gale: { regionId: 'xiliang_gale', name: '서량 군마목장', desc: '속도 +4/Lv · 치명타율 +2%/Lv', atkPctPerLv: 0, hpPctPerLv: 0, defPctPerLv: 0, spdPerLv: 4, critRatePerLv: 2, critDmgPerLv: 0, prodBonusPctPerLv: 0 },
  hanzhong_fog: { regionId: 'hanzhong_fog', name: '한중 병기창', desc: '아군 전체 공격력 +4%/Lv', atkPctPerLv: 4, hpPctPerLv: 0, defPctPerLv: 0, spdPerLv: 0, critRatePerLv: 0, critDmgPerLv: 0, prodBonusPctPerLv: 0 },
  nanman_swamp: { regionId: 'nanman_swamp', name: '남만 약초원', desc: '체력 +5%/Lv · 방어력 +2%/Lv', atkPctPerLv: 0, hpPctPerLv: 5, defPctPerLv: 2, spdPerLv: 0, critRatePerLv: 0, critDmgPerLv: 0, prodBonusPctPerLv: 0 },
  youzhou_frost: { regionId: 'youzhou_frost', name: '유주 철기영', desc: '방어력 +5%/Lv · 체력 +2%/Lv', atkPctPerLv: 0, hpPctPerLv: 2, defPctPerLv: 5, spdPerLv: 0, critRatePerLv: 0, critDmgPerLv: 0, prodBonusPctPerLv: 0 },
  guandu_wall: { regionId: 'guandu_wall', name: '관도 대군량고', desc: '체력 +4%/Lv · 전 영지 생산량 +10%/Lv', atkPctPerLv: 0, hpPctPerLv: 4, defPctPerLv: 0, spdPerLv: 0, critRatePerLv: 0, critDmgPerLv: 0, prodBonusPctPerLv: 10 },
  jingzhou_rain: { regionId: 'jingzhou_rain', name: '형주 수군조선소', desc: '속도 +3/Lv · 공격력 +3%/Lv', atkPctPerLv: 3, hpPctPerLv: 0, defPctPerLv: 0, spdPerLv: 3, critRatePerLv: 0, critDmgPerLv: 0, prodBonusPctPerLv: 0 },
  luoyang_night: { regionId: 'luoyang_night', name: '낙양 황궁', desc: '공·체·방 모두 +3%/Lv', atkPctPerLv: 3, hpPctPerLv: 3, defPctPerLv: 3, spdPerLv: 0, critRatePerLv: 0, critDmgPerLv: 0, prodBonusPctPerLv: 0 },
};

export function getSpecialtyUpgradeCost(curLv: number): { gold: number; wood: number; iron: number } {
  return {
    gold: 2500 * (curLv + 1),
    wood: 120 * (curLv + 1),
    iron: 110 * (curLv + 1),
  };
}

export interface CastleTierMeta {
  tier: number;
  name: string;
  badgeColor: string;
  minTotalLv: number;
  allStatPct: number;
  prodBonusPct: number;
}

export const CASTLE_TIERS: CastleTierMeta[] = [
  { tier: 0, name: '미개척', badgeColor: 'text-stone-500 border-stone-700 bg-stone-950', minTotalLv: -1, allStatPct: 0, prodBonusPct: 0 },
  { tier: 1, name: '목책', badgeColor: 'text-stone-300 border-stone-500 bg-stone-900', minTotalLv: 0, allStatPct: 0, prodBonusPct: 0 },
  { tier: 2, name: '토성', badgeColor: 'text-sky-300 border-sky-500/70 bg-sky-950/60', minTotalLv: 3, allStatPct: 2, prodBonusPct: 10 },
  { tier: 3, name: '석성', badgeColor: 'text-purple-300 border-purple-500/70 bg-purple-950/60', minTotalLv: 6, allStatPct: 5, prodBonusPct: 25 },
  { tier: 4, name: '대도성', badgeColor: 'text-amber-300 border-amber-400 bg-amber-950/70', minTotalLv: 10, allStatPct: 10, prodBonusPct: 45 },
];

export function getRegionTotalBuildingLevel(t: RegionTerritoryState): number {
  const slotSum = t.slots.reduce((s, sl) => s + (sl ? sl.level : 0), 0);
  return slotSum + t.specialtyLv;
}

export function getCastleTier(unlockedSlots: number, t: RegionTerritoryState): CastleTierMeta {
  if (unlockedSlots <= 0) return CASTLE_TIERS[0];
  const totalLv = getRegionTotalBuildingLevel(t);
  if (totalLv >= 10) return CASTLE_TIERS[4];
  if (totalLv >= 6) return CASTLE_TIERS[3];
  if (totalLv >= 3) return CASTLE_TIERS[2];
  return CASTLE_TIERS[1];
}

export function getRegionClearedCount(regionId: RegionId, clearedNodeIds: string[], nodes: NodeMaster[]): number {
  const clearedSet = new Set(clearedNodeIds);
  return nodes.filter((n) => n.regionId === regionId && clearedSet.has(n.id)).length;
}

/**
 * 거점 점령 수에 따른 건설 슬롯 해금:
 * - 적벽(시작 권역): 기본 1슬롯 개방 (바로 영지 개발 체험 가능), 5거점 → 2슬롯, 10거점 → 3슬롯 + 특화 건물
 * - 나머지 7권역: 1거점 → 1슬롯, 5거점 → 2슬롯, 10거점 → 3슬롯 + 특화 건물
 */
export function getUnlockedTerritorySlots(regionId: RegionId, clearedCount: number): {
  slots: number;
  specialtyUnlocked: boolean;
} {
  if (clearedCount >= 10) return { slots: 3, specialtyUnlocked: true };
  if (clearedCount >= 5) return { slots: 2, specialtyUnlocked: false };
  if (clearedCount >= 1 || regionId === 'chibi_heat') return { slots: 1, specialtyUnlocked: false };
  return { slots: 0, specialtyUnlocked: false };
}

export function createInitialTerritories(): TerritoriesMap {
  const regions: RegionId[] = [
    'chibi_heat', 'xiliang_gale', 'hanzhong_fog', 'nanman_swamp',
    'youzhou_frost', 'guandu_wall', 'jingzhou_rain', 'luoyang_night',
  ];
  const map = {} as TerritoriesMap;
  for (const r of regions) {
    map[r] = { slots: [null, null, null], specialtyLv: 0, stewardGeneralUid: undefined };
  }
  return map;
}

const STEWARD_GRADE_BONUS: Record<GeneralGrade, number> = {
  N: 0.1,
  R: 0.2,
  SR: 0.3,
  SSR: 0.4,
  UR: 0.5,
  LR: 0.65,
  MR: 0.85,
};

export function getStewardMultiplier(params: {
  stewardUid?: string;
  region: RegionEnv;
  generals: UserGeneral[];
  generalMap: Record<string, GeneralMaster>;
}): { mult: number; tagMatched: boolean; gradeBonusPct: number; generalName?: string } {
  const { stewardUid, region, generals, generalMap } = params;
  if (!stewardUid) return { mult: 1.0, tagMatched: false, gradeBonusPct: 0 };
  const g = generals.find((x) => x.uid === stewardUid);
  if (!g) return { mult: 1.0, tagMatched: false, gradeBonusPct: 0 };
  const m = generalMap[g.masterId];
  if (!m) return { mult: 1.0, tagMatched: false, gradeBonusPct: 0 };
  const tagMatched = m.tags.some((t) => region.bonusTags.includes(t));
  const gradeBonus = STEWARD_GRADE_BONUS[g.grade];
  const mult = 1 + gradeBonus + (tagMatched ? 0.5 : 0);
  return { mult, tagMatched, gradeBonusPct: Math.round(gradeBonus * 100), generalName: m.name };
}

export interface TerritoryProductionRates {
  goldPerMin: number;
  woodPerMin: number;
  ironPerMin: number;
  gemDustPerMin: number;
  relicShardsPerMin: number;
}

export function computeTerritoryEffects(params: {
  territories: TerritoriesMap;
  clearedNodeIds: string[];
  nodes: NodeMaster[];
  regions: RegionEnv[];
  generals: UserGeneral[];
  generalMap: Record<string, GeneralMaster>;
  governorRegionIds?: Set<RegionId>;
}): {
  buffs: AccountBuffs;
  power: number;
  rates: TerritoryProductionRates;
  totalBuildings: number;
} {
  const { territories, clearedNodeIds, nodes, regions, generals, generalMap, governorRegionIds } = params;

  let atkPct = 0;
  let hpPct = 0;
  let defPct = 0;
  let flatSpd = 0;
  let flatCritRate = 0;
  let flatCritDmg = 0;
  let globalProdBonusPct = 0;

  let goldPerMin = 0;
  let woodPerMin = 0;
  let ironPerMin = 0;
  let gemDustPerMin = 0;
  let relicShardsPerMin = 0;
  let power = 0;
  let totalBuildings = 0;

  // 관도 대군량고 전역 생산 보너스 선계산
  const guanduSpecLv = territories.guandu_wall?.specialtyLv ?? 0;
  if (guanduSpecLv > 0) globalProdBonusPct += REGION_SPECIALTIES.guandu_wall.prodBonusPctPerLv * guanduSpecLv;

  for (const region of regions) {
    const t = territories[region.id];
    if (!t) continue;
    const cleared = getRegionClearedCount(region.id, clearedNodeIds, nodes);
    const unlocked = getUnlockedTerritorySlots(region.id, cleared);
    if (unlocked.slots <= 0) continue;

    const castle = getCastleTier(unlocked.slots, t);
    const steward = getStewardMultiplier({ stewardUid: t.stewardGeneralUid, region, generals, generalMap });
    const isGov = Boolean(governorRegionIds?.has(region.id));
    const prodMult = (1 + (castle.prodBonusPct + globalProdBonusPct) / 100) * steward.mult * (isGov ? 1.3 : 1.0);
    const combatMult = steward.tagMatched ? 1.25 : steward.generalName ? 1.1 : 1.0;

    // 성채 등급 영구 보너스
    if (castle.allStatPct > 0) {
      atkPct += castle.allStatPct;
      hpPct += castle.allStatPct;
      defPct += castle.allStatPct;
      power += castle.allStatPct * 95;
    }

    // 일반 건물 슬롯
    for (let i = 0; i < unlocked.slots; i++) {
      const sl = t.slots[i];
      if (!sl) continue;
      totalBuildings += 1;
      const lv = sl.level;
      if (sl.buildingType === 'lumber_mill') {
        woodPerMin += 4 * lv * prodMult;
        power += lv * 90;
      } else if (sl.buildingType === 'iron_mine') {
        ironPerMin += 3 * lv * prodMult;
        power += lv * 95;
      } else if (sl.buildingType === 'market') {
        goldPerMin += 90 * lv * prodMult;
        power += lv * 100;
      } else if (sl.buildingType === 'gem_quarry') {
        gemDustPerMin += 1.2 * lv * prodMult;
        power += lv * 120;
      } else if (sl.buildingType === 'relic_dig') {
        relicShardsPerMin += 0.8 * lv * prodMult;
        power += lv * 130;
      } else if (sl.buildingType === 'training_ground') {
        const gain = lv * 2.5 * combatMult;
        atkPct += gain;
        power += Math.round(gain * 165);
      } else if (sl.buildingType === 'fortress_wall') {
        const defGain = lv * 3.0 * combatMult;
        const hpGain = lv * 2.5 * combatMult;
        defPct += defGain;
        hpPct += hpGain;
        power += Math.round((defGain + hpGain) * 90);
      }
    }

    // 지역 특화 건물
    if (unlocked.specialtyUnlocked && t.specialtyLv > 0) {
      totalBuildings += 1;
      const sp = REGION_SPECIALTIES[region.id];
      const lv = t.specialtyLv;
      atkPct += sp.atkPctPerLv * lv * combatMult;
      hpPct += sp.hpPctPerLv * lv * combatMult;
      defPct += sp.defPctPerLv * lv * combatMult;
      flatSpd += Math.round(sp.spdPerLv * lv * combatMult);
      flatCritRate += Math.round(sp.critRatePerLv * lv * combatMult);
      flatCritDmg += Math.round(sp.critDmgPerLv * lv * combatMult);
      power += Math.round(lv * 480 * combatMult);
    }
  }

  return {
    buffs: {
      atkPct: Math.round(atkPct),
      hpPct: Math.round(hpPct),
      defPct: Math.round(defPct),
      flatAtk: 0,
      flatHp: 0,
      flatDef: 0,
      flatSpd,
      flatCritRate,
      flatCritDmg,
    },
    power,
    rates: {
      goldPerMin: Math.round(goldPerMin),
      woodPerMin: Math.round(woodPerMin * 10) / 10,
      ironPerMin: Math.round(ironPerMin * 10) / 10,
      gemDustPerMin: Math.round(gemDustPerMin * 10) / 10,
      relicShardsPerMin: Math.round(relicShardsPerMin * 10) / 10,
    },
    totalBuildings,
  };
}

export function getPendingTerritoryYield(rates: TerritoryProductionRates, lastClaimAt: number): {
  minutes: number;
  gold: number;
  wood: number;
  iron: number;
  gemDust: number;
  relicShards: number;
} {
  const elapsedMin = Math.floor((Date.now() - lastClaimAt) / 60000);
  const minutes = Math.max(0, Math.min(480, elapsedMin));
  return {
    minutes,
    gold: Math.floor(rates.goldPerMin * minutes),
    wood: Math.floor(rates.woodPerMin * minutes),
    iron: Math.floor(rates.ironPerMin * minutes),
    gemDust: Math.floor(rates.gemDustPerMin * minutes),
    relicShards: Math.floor(rates.relicShardsPerMin * minutes),
  };
}
