import type {
  AccountBuffs,
  CitadelState,
  DungeonId,
  GemTier,
  GemType,
  GeneralGrade,
  GeneralMaster,
  ItemMaster,
  PowerBreakdown,
  RelicId,
  TacticsState,
  UserGem,
  UserGeneral,
  UserItem,
} from '../types/game';
import { calculateUnitStats } from './battleEngine';

// ── 1. 역사 인연 도감 (10대 삼국지 인연 — 보유만 해도 계정 전체 영구 전투력 상승!)
export interface HistoricalBondMeta {
  id: string;
  name: string;
  desc: string;
  requiredIds: string[];
  atkPct: number;
  hpPct: number;
  defPct: number;
  rewardGold: number;
  rewardUniversalShards: number;
}

export const HISTORICAL_BONDS: HistoricalBondMeta[] = [
  { id: 'bond_peach', name: '도원결의', desc: '유비 · 관우 · 장비', requiredIds: ['gen_liubei', 'gen_guanyu', 'gen_zhangfei'], atkPct: 8, hpPct: 10, defPct: 6, rewardGold: 4000, rewardUniversalShards: 10 },
  { id: 'bond_chibi', name: '적벽의 책사', desc: '제갈량 · 주유', requiredIds: ['gen_zhugeliang', 'gen_zhouyu'], atkPct: 7, hpPct: 5, defPct: 5, rewardGold: 3000, rewardUniversalShards: 8 },
  { id: 'bond_five_tigers', name: '촉 오호대장군', desc: '관우 · 장비 · 조운 · 마초 · 황충', requiredIds: ['gen_guanyu', 'gen_zhangfei', 'gen_zhaoyun', 'gen_machao', 'gen_huangzhong'], atkPct: 14, hpPct: 12, defPct: 10, rewardGold: 8000, rewardUniversalShards: 20 },
  { id: 'bond_wei_five', name: '위 오자양장', desc: '장료 · 악진 · 우금 · 장합 · 서황', requiredIds: ['gen_zhangliao', 'gen_yuejin', 'gen_yujin', 'gen_zhanghe', 'gen_xuhuang'], atkPct: 12, hpPct: 10, defPct: 12, rewardGold: 8000, rewardUniversalShards: 20 },
  { id: 'bond_wei_brains', name: '조위 책사단', desc: '조조 · 곽가 · 순욱 · 사마의', requiredIds: ['gen_caocao', 'gen_guojia', 'gen_xunyu', 'gen_simayi'], atkPct: 10, hpPct: 8, defPct: 8, rewardGold: 6000, rewardUniversalShards: 15 },
  { id: 'bond_wu_twins', name: '강동의 쌍벽', desc: '손책 · 주유 · 태사자', requiredIds: ['gen_sunce', 'gen_zhouyu', 'gen_taishici'], atkPct: 8, hpPct: 8, defPct: 6, rewardGold: 4500, rewardUniversalShards: 10 },
  { id: 'bond_wu_admiral', name: '강동의 대도독', desc: '손권 · 여몽 · 육손', requiredIds: ['gen_sunquan', 'gen_lumeng', 'gen_luxun'], atkPct: 9, hpPct: 8, defPct: 7, rewardGold: 4500, rewardUniversalShards: 10 },
  { id: 'bond_beauty', name: '난세의 절세미인', desc: '초선 · 대교 · 소교', requiredIds: ['gen_diaochan', 'gen_daqiao', 'gen_xiaoqiao'], atkPct: 6, hpPct: 12, defPct: 8, rewardGold: 4000, rewardUniversalShards: 10 },
  { id: 'bond_nanman', name: '남만의 군주', desc: '맹획 · 축융', requiredIds: ['gen_menghuo', 'gen_zhurong'], atkPct: 6, hpPct: 8, defPct: 6, rewardGold: 3000, rewardUniversalShards: 8 },
  { id: 'bond_mystics', name: '방외의 기인', desc: '화타 · 좌자 · 남화노선', requiredIds: ['gen_huatuo', 'gen_zuoci', 'gen_nanhua'], atkPct: 8, hpPct: 12, defPct: 8, rewardGold: 5000, rewardUniversalShards: 12 },
];

// ── 2. 보옥(보석) 각인 & 합성 (계정 공용 5슬롯, 관직에 따라 해금)
export const GEM_TYPE_META: Record<GemType, { name: string; statLabel: string; color: string; baseVal: number }> = {
  atk: { name: '화염 홍옥', statLabel: '공격력', color: 'text-rose-300 border-rose-500/70 bg-rose-950/50', baseVal: 24 },
  hp: { name: '생명 비취', statLabel: '체력', color: 'text-emerald-300 border-emerald-500/70 bg-emerald-950/50', baseVal: 220 },
  def: { name: '철벽 황옥', statLabel: '방어력', color: 'text-amber-300 border-amber-500/70 bg-amber-950/50', baseVal: 22 },
  spd: { name: '질풍 청옥', statLabel: '속도', color: 'text-cyan-300 border-cyan-500/70 bg-cyan-950/50', baseVal: 6 },
  crit: { name: '파멸 자수정', statLabel: '치명타율%', color: 'text-purple-300 border-purple-500/70 bg-purple-950/50', baseVal: 4 },
};

export const GEM_TIER_MULT: Record<GemTier, number> = { 1: 1, 2: 2.2, 3: 4.5, 4: 8.5, 5: 15 };
export const GEM_TIER_NAME: Record<GemTier, string> = { 1: '1급', 2: '2급', 3: '3급', 4: '4급', 5: '5급(신화)' };

export function getGemStatValue(type: GemType, tier: GemTier): number {
  return Math.round(GEM_TYPE_META[type].baseVal * GEM_TIER_MULT[tier]);
}

export function getGemPowerScore(gem: UserGem): number {
  return Math.round(180 * GEM_TIER_MULT[gem.tier]);
}

export const GEM_CRAFT_DUST_COST = 30;

// ── 3. 천하 신기 6종 (공용 유물 — 고대 유적 던전에서 얻는 유물 조각으로 강화)
export interface RelicMeta {
  id: RelicId;
  name: string;
  desc: string;
  unlockOfficeRank: number;
  maxLv: number;
  atkPctPerLv: number;
  hpPctPerLv: number;
  defPctPerLv: number;
  critDmgPerLv: number;
}

export const RELICS_META: RelicMeta[] = [
  { id: 'imperial_seal', name: '전국의 옥새', desc: '황제의 권위로 모든 장수의 공·체·방 상승', unlockOfficeRank: 0, maxLv: 15, atkPctPerLv: 3, hpPctPerLv: 3, defPctPerLv: 2, critDmgPerLv: 0 },
  { id: 'azure_dragon', name: '청룡의 혼', desc: '동방의 수호신 — 공격력과 치명타 피해 대폭 강화', unlockOfficeRank: 0, maxLv: 15, atkPctPerLv: 4, hpPctPerLv: 0, defPctPerLv: 0, critDmgPerLv: 4 },
  { id: 'vermilion_bird', name: '주작의 깃', desc: '남방의 불꽃 — 공격력과 체력 균형 강화', unlockOfficeRank: 1, maxLv: 15, atkPctPerLv: 3, hpPctPerLv: 4, defPctPerLv: 0, critDmgPerLv: 2 },
  { id: 'black_tortoise', name: '현무의 갑', desc: '북방의 철벽 — 방어력과 체력 극대화', unlockOfficeRank: 2, maxLv: 15, atkPctPerLv: 0, hpPctPerLv: 5, defPctPerLv: 5, critDmgPerLv: 0 },
  { id: 'white_tiger', name: '백호의 이빨', desc: '서방의 맹수 — 공격력과 치명타 피해 극대화', unlockOfficeRank: 4, maxLv: 15, atkPctPerLv: 5, hpPctPerLv: 0, defPctPerLv: 0, critDmgPerLv: 5 },
  { id: 'taiping_scroll', name: '태평요술 경전', desc: '천기를 읽는 비서 — 전 능력치 최상급 증폭', unlockOfficeRank: 6, maxLv: 15, atkPctPerLv: 4, hpPctPerLv: 4, defPctPerLv: 4, critDmgPerLv: 4 },
];

export function getRelicUpgradeCost(curLv: number): { relicShards: number; gold: number } {
  return { relicShards: 10 + curLv * 8, gold: 1500 + curLv * 1200 };
}

// ── 4. 관직 계급 (10단계 마일스톤 — 전투력·도감·탑 조건 달성 시 승급 & 슬롯 해금)
export interface OfficeRankMeta {
  rank: number;
  title: string;
  badgeColor: string;
  reqPower: number;
  reqTowerFloor: number;
  reqGenerals: number;
  allStatPct: number;
  gemSlotsUnlocked: number;
  rewardGold: number;
  rewardUniversalShards: number;
}

export const OFFICE_RANKS: OfficeRankMeta[] = [
  { rank: 0, title: '의용병', badgeColor: 'text-stone-300 border-stone-600 bg-stone-900', reqPower: 0, reqTowerFloor: 1, reqGenerals: 5, allStatPct: 0, gemSlotsUnlocked: 1, rewardGold: 0, rewardUniversalShards: 0 },
  { rank: 1, title: '백부장', badgeColor: 'text-stone-200 border-stone-500 bg-stone-800', reqPower: 9000, reqTowerFloor: 2, reqGenerals: 6, allStatPct: 5, gemSlotsUnlocked: 2, rewardGold: 3000, rewardUniversalShards: 5 },
  { rank: 2, title: '교위', badgeColor: 'text-sky-300 border-sky-500 bg-sky-950', reqPower: 13000, reqTowerFloor: 4, reqGenerals: 10, allStatPct: 10, gemSlotsUnlocked: 2, rewardGold: 5000, rewardUniversalShards: 8 },
  { rank: 3, title: '편장군', badgeColor: 'text-sky-200 border-sky-400 bg-sky-900', reqPower: 18000, reqTowerFloor: 6, reqGenerals: 15, allStatPct: 16, gemSlotsUnlocked: 3, rewardGold: 7000, rewardUniversalShards: 10 },
  { rank: 4, title: '중랑장', badgeColor: 'text-purple-300 border-purple-500 bg-purple-950', reqPower: 25000, reqTowerFloor: 10, reqGenerals: 20, allStatPct: 23, gemSlotsUnlocked: 3, rewardGold: 10000, rewardUniversalShards: 12 },
  { rank: 5, title: '진동장군', badgeColor: 'text-purple-200 border-purple-400 bg-purple-900', reqPower: 34000, reqTowerFloor: 14, reqGenerals: 28, allStatPct: 31, gemSlotsUnlocked: 4, rewardGold: 14000, rewardUniversalShards: 15 },
  { rank: 6, title: '도독', badgeColor: 'text-amber-300 border-amber-500 bg-amber-950', reqPower: 46000, reqTowerFloor: 20, reqGenerals: 38, allStatPct: 40, gemSlotsUnlocked: 4, rewardGold: 20000, rewardUniversalShards: 20 },
  { rank: 7, title: '대장군', badgeColor: 'text-amber-200 border-amber-400 bg-amber-900', reqPower: 62000, reqTowerFloor: 28, reqGenerals: 50, allStatPct: 50, gemSlotsUnlocked: 5, rewardGold: 30000, rewardUniversalShards: 25 },
  { rank: 8, title: '승상', badgeColor: 'text-rose-300 border-rose-500 bg-rose-950', reqPower: 85000, reqTowerFloor: 38, reqGenerals: 65, allStatPct: 62, gemSlotsUnlocked: 5, rewardGold: 45000, rewardUniversalShards: 35 },
  { rank: 9, title: '천하패왕', badgeColor: 'text-yellow-200 border-yellow-400 bg-gradient-to-r from-rose-900 to-amber-800', reqPower: 115000, reqTowerFloor: 48, reqGenerals: 85, allStatPct: 78, gemSlotsUnlocked: 5, rewardGold: 80000, rewardUniversalShards: 50 },
];

export function getOfficeMeta(rank: number): OfficeRankMeta {
  return OFFICE_RANKS[Math.max(0, Math.min(OFFICE_RANKS.length - 1, rank))];
}

// ── 5. 4대 특수 던전 (목적별 파밍 던전 — 각 1~5단계)
export interface SpecialDungeonMeta {
  id: DungeonId;
  name: string;
  subtitle: string;
  rewardLabel: string;
  accent: string;
  enemies: string[];
}

export const SPECIAL_DUNGEONS: SpecialDungeonMeta[] = [
  { id: 'gold_convoy', name: '황금 수송로', subtitle: '금화 · 목재 · 철광 · 강화석 파밍', rewardLabel: '금화 + 목재 + 철광 + 강화석', accent: 'border-amber-500/70 text-amber-300', enemies: ['gen_yanbaihu', 'gen_dongzhuo', 'gen_yuanshu', 'gen_huaxiong', 'gen_liru'] },
  { id: 'gem_mine', name: '보옥 광산', subtitle: '보옥 · 보옥 가루 전용 던전', rewardLabel: '보옥 + 보옥 가루', accent: 'border-emerald-500/70 text-emerald-300', enemies: ['gen_caoren', 'gen_xuchu', 'gen_dianwei', 'gen_xiahoudun', 'gen_gaoshun'] },
  { id: 'ancient_ruins', name: '고대 유적', subtitle: '천하 신기 강화용 유물 조각', rewardLabel: '유물 조각 + 승급석', accent: 'border-purple-500/70 text-purple-300', enemies: ['gen_zhangjiao', 'gen_zuoci', 'gen_yuji', 'gen_nanhua', 'gen_simayi'] },
  { id: 'tactics_academy', name: '병법 서원', subtitle: '병법P · 만능 조각 파밍', rewardLabel: '병법P + 만능 조각', accent: 'border-cyan-500/70 text-cyan-300', enemies: ['gen_zhugeliang', 'gen_zhouyu', 'gen_guojia', 'gen_pangtong', 'gen_luxun'] },
];

const GRADE_CODEX_PTS: Record<GeneralGrade, number> = { N: 1, R: 2, SR: 4, SSR: 7, UR: 12, LR: 20, MR: 32 };

/** 계정 전체 영구 내실 버프 합산 (도감 + 역사 인연 + 보옥 + 천하 신기 + 관직) */
export function computeAccountBuffs(params: {
  generals: UserGeneral[];
  discoveredItemIds: string[];
  equippedGemUids: string[];
  gems: UserGem[];
  relicLevels: Record<RelicId, number>;
  officeRank: number;
  territoryBuffs?: AccountBuffs;
}): {
  buffs: AccountBuffs;
  codexScore: number;
  activeBonds: HistoricalBondMeta[];
} {
  const { generals, discoveredItemIds, equippedGemUids, gems, relicLevels, officeRank, territoryBuffs } = params;
  const ownedMasterSet = new Set(generals.map((g) => g.masterId));

  // 1) 장수 수집/승급 도감 + 장비 수집 도감
  const genCodexPts = generals.reduce((s, g) => s + GRADE_CODEX_PTS[g.grade], 0);
  const itemCodexPts = discoveredItemIds.length;
  const codexScore = genCodexPts + itemCodexPts;

  let atkPct = Math.round(genCodexPts * 0.6 + itemCodexPts * 0.25);
  let hpPct = Math.round(genCodexPts * 0.7 + itemCodexPts * 0.3);
  let defPct = Math.round(genCodexPts * 0.5 + itemCodexPts * 0.2);
  let flatAtk = 0;
  let flatHp = 0;
  let flatDef = 0;
  let flatSpd = 0;
  let flatCritRate = 0;
  let flatCritDmg = 0;

  // 2) 역사 인연 도감
  const activeBonds = HISTORICAL_BONDS.filter((b) => b.requiredIds.every((id) => ownedMasterSet.has(id)));
  for (const b of activeBonds) {
    atkPct += b.atkPct;
    hpPct += b.hpPct;
    defPct += b.defPct;
  }

  // 3) 장착 보옥
  const officeMeta = getOfficeMeta(officeRank);
  const activeGemUids = equippedGemUids.slice(0, officeMeta.gemSlotsUnlocked);
  for (const uid of activeGemUids) {
    const gem = gems.find((g) => g.uid === uid);
    if (!gem) continue;
    const val = getGemStatValue(gem.type, gem.tier);
    if (gem.type === 'atk') flatAtk += val;
    else if (gem.type === 'hp') flatHp += val;
    else if (gem.type === 'def') flatDef += val;
    else if (gem.type === 'spd') flatSpd += val;
    else if (gem.type === 'crit') flatCritRate += val;
  }

  // 4) 천하 신기 6종
  for (const r of RELICS_META) {
    const lv = relicLevels[r.id] ?? 0;
    if (lv <= 0) continue;
    atkPct += r.atkPctPerLv * lv;
    hpPct += r.hpPctPerLv * lv;
    defPct += r.defPctPerLv * lv;
    flatCritDmg += r.critDmgPerLv * lv;
  }

  // 5) 관직 계급 보너스
  atkPct += officeMeta.allStatPct;
  hpPct += officeMeta.allStatPct;
  defPct += officeMeta.allStatPct;

  // 6) 8대 영지 개발 보너스
  if (territoryBuffs) {
    atkPct += territoryBuffs.atkPct;
    hpPct += territoryBuffs.hpPct;
    defPct += territoryBuffs.defPct;
    flatSpd += territoryBuffs.flatSpd;
    flatCritRate += territoryBuffs.flatCritRate;
    flatCritDmg += territoryBuffs.flatCritDmg;
  }

  return {
    buffs: { atkPct, hpPct, defPct, flatAtk, flatHp, flatDef, flatSpd, flatCritRate, flatCritDmg },
    codexScore,
    activeBonds,
  };
}

/** 6대 축별 상세 전투력 내역서 계산 */
export function computePowerBreakdown(params: {
  partyUids: string[];
  generals: UserGeneral[];
  items: UserItem[];
  discoveredItemIds: string[];
  equippedGemUids: string[];
  gems: UserGem[];
  relicLevels: Record<RelicId, number>;
  officeRank: number;
  citadel: CitadelState;
  tactics: TacticsState;
  territoryPower?: number;
  generalMap: Record<string, GeneralMaster>;
  itemMap: Record<string, ItemMaster>;
}): PowerBreakdown {
  const {
    partyUids, generals, items, discoveredItemIds, equippedGemUids, gems,
    relicLevels, officeRank, citadel, tactics, territoryPower = 0, generalMap, itemMap,
  } = params;

  const partyGens = partyUids
    .map((uid) => generals.find((g) => g.uid === uid))
    .filter((g): g is UserGeneral => Boolean(g));

  // 1) 장수 순수 전투력 & 2) 장비 전투력 분리 계산
  let generalsPower = 0;
  let equipPower = 0;
  for (const g of partyGens) {
    const master = generalMap[g.masterId];
    if (!master) continue;
    const naked = calculateUnitStats(master, { grade: g.grade, step: g.step }, []).stats;
    const eq = Object.values(g.equippedItems)
      .map((iUid) => items.find((i) => i.uid === iUid))
      .filter((i): i is UserItem => Boolean(i))
      .map((instance) => ({ instance, master: itemMap[instance.masterId] }));
    const clothed = calculateUnitStats(master, { grade: g.grade, step: g.step }, eq).stats;

    const nakedScore = Math.round(naked.hp * 0.35 + naked.atk * 4.5 + naked.def * 3.0 + naked.spd * 2.5);
    const clothedScore = Math.round(clothed.hp * 0.35 + clothed.atk * 4.5 + clothed.def * 3.0 + clothed.spd * 2.5);
    generalsPower += nakedScore;
    equipPower += Math.max(0, clothedScore - nakedScore);
  }

  // 장착 보옥 전투력
  const officeMeta = getOfficeMeta(officeRank);
  const activeGemUids = equippedGemUids.slice(0, officeMeta.gemSlotsUnlocked);
  let gemsPower = 0;
  for (const uid of activeGemUids) {
    const gem = gems.find((g) => g.uid === uid);
    if (gem) gemsPower += getGemPowerScore(gem) * 2;
  }

  // 3) 내실 도감 (장수 도감 + 장비 도감 + 역사 인연)
  const ownedMasterSet = new Set(generals.map((g) => g.masterId));
  const genCodexPts = generals.reduce((s, g) => s + GRADE_CODEX_PTS[g.grade], 0);
  const activeBonds = HISTORICAL_BONDS.filter((b) => b.requiredIds.every((id) => ownedMasterSet.has(id)));
  const bondPower = activeBonds.reduce((s, b) => s + (b.atkPct + b.hpPct + b.defPct) * 65, 0);
  const codexAndBonds = genCodexPts * 48 + discoveredItemIds.length * 35 + bondPower;

  // 4) 천하 신기
  const relics = RELICS_META.reduce((s, r) => {
    const lv = relicLevels[r.id] ?? 0;
    return s + lv * (r.atkPctPerLv + r.hpPctPerLv + r.defPctPerLv + r.critDmgPerLv) * 55;
  }, 0);

  // 5) 관직 & 영지 내정
  const citadelSum = citadel.mintLv + citadel.barracksLv + citadel.forgeLv + citadel.warRoomLv;
  const officeAndCitadel = officeMeta.allStatPct * 95 + citadelSum * 190;

  // 6) 병법서
  const tacticsPower = (tactics.galeLv + tactics.ironLv + tactics.flameLv) * 420;

  const equipmentAndGems = equipPower + gemsPower;
  const total = generalsPower + equipmentAndGems + codexAndBonds + relics + officeAndCitadel + territoryPower + tacticsPower;

  return {
    total,
    generals: generalsPower,
    equipmentAndGems,
    codexAndBonds,
    relics,
    officeAndCitadel,
    territory: territoryPower,
    tactics: tacticsPower,
  };
}
