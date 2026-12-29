import type {
  AccountBuffs,
  CitadelState,
  DungeonId,
  GemTier,
  GemType,
  GeneralMaster,
  ItemMaster,
  PowerBreakdown,
  RelicId,
  TacticsState,
  UserGem,
  UserGeneral,
  UserItem,
} from '../types/game';
import { GENERAL_GRADES, ITEM_GRADES } from './upgradeSystem';
import { clampTranscendLv, getTranscendPowerMult } from './transcendSystem';
import { getBondMasteryInfo } from './endgamePackSystem';

export const GEM_CRAFT_DUST_COST = 30;
export const GEM_MAX_TIER: GemTier = 8;
export const GEM_MAX_SLOTS = 10;

export const GEM_TIER_NAME: Record<GemTier, string> = {
  1: '1급 일반',
  2: '2급 희귀',
  3: '3급 영웅',
  4: '4급 전설',
  5: '5급 신화',
  6: '6급 태고',
  7: '7급 천신',
  8: '8급 창세',
};

export const GEM_TYPE_META: Record<GemType, { name: string; statLabel: string; color: string }> = {
  atk: { name: '적염옥', statLabel: '공격력', color: 'bg-rose-950/70 border-rose-500/70 text-rose-200' },
  hp: { name: '비취옥', statLabel: '체력', color: 'bg-emerald-950/70 border-emerald-500/70 text-emerald-200' },
  def: { name: '현무옥', statLabel: '방어력', color: 'bg-sky-950/70 border-sky-500/70 text-sky-200' },
  spd: { name: '질풍옥', statLabel: '속도', color: 'bg-cyan-950/70 border-cyan-400/70 text-cyan-200' },
  crit: { name: '황금옥', statLabel: '치명타율', color: 'bg-amber-950/70 border-amber-400/70 text-amber-200' },
};

const GEM_VALUES: Record<GemType, Record<GemTier, number>> = {
  atk: { 1: 35, 2: 85, 3: 180, 4: 360, 5: 700, 6: 1300, 7: 2350, 8: 4200 },
  hp: { 1: 220, 2: 520, 3: 1100, 4: 2200, 5: 4300, 6: 8000, 7: 14500, 8: 26000 },
  def: { 1: 25, 2: 60, 3: 130, 4: 260, 5: 500, 6: 920, 7: 1650, 8: 2950 },
  spd: { 1: 4, 2: 9, 3: 16, 4: 26, 5: 38, 6: 54, 7: 74, 8: 98 },
  crit: { 1: 2, 2: 4, 3: 7, 4: 11, 5: 16, 6: 22, 7: 29, 8: 38 },
};

export function getGemStatValue(type: GemType, tier: GemTier): number {
  return GEM_VALUES[type]?.[tier] ?? GEM_VALUES[type][1];
}

export function getGemPowerScore(gem: UserGem): number {
  const tierWeight = [0, 120, 300, 680, 1450, 3000, 5900, 11200, 21000][gem.tier] ?? 120;
  const typeBonus = gem.type === 'atk' || gem.type === 'crit' ? 1.08 : gem.type === 'spd' ? 1.05 : 1.0;
  return Math.round(tierWeight * typeBonus);
}

export interface OfficeRankMeta {
  rank: number;
  title: string;
  reqPower: number;
  reqTowerFloor: number;
  reqGenerals: number;
  allStatPct: number;
  gemSlotsUnlocked: number;
  rewardGold: number;
  rewardUniversalShards: number;
  badgeColor: string;
}

export const OFFICE_RANKS: OfficeRankMeta[] = [
  { rank: 0, title: '의용병', reqPower: 0, reqTowerFloor: 1, reqGenerals: 5, allStatPct: 0, gemSlotsUnlocked: 2, rewardGold: 0, rewardUniversalShards: 0, badgeColor: 'bg-stone-900 border-stone-600 text-stone-300' },
  { rank: 1, title: '십부장', reqPower: 14000, reqTowerFloor: 3, reqGenerals: 8, allStatPct: 3, gemSlotsUnlocked: 2, rewardGold: 5000, rewardUniversalShards: 10, badgeColor: 'bg-stone-800 border-stone-500 text-stone-200' },
  { rank: 2, title: '백부장', reqPower: 19000, reqTowerFloor: 6, reqGenerals: 14, allStatPct: 6, gemSlotsUnlocked: 3, rewardGold: 9000, rewardUniversalShards: 15, badgeColor: 'bg-sky-950 border-sky-500 text-sky-200' },
  { rank: 3, title: '교위', reqPower: 26000, reqTowerFloor: 10, reqGenerals: 20, allStatPct: 10, gemSlotsUnlocked: 3, rewardGold: 14000, rewardUniversalShards: 20, badgeColor: 'bg-sky-900 border-sky-400 text-sky-100' },
  { rank: 4, title: '편장군', reqPower: 36000, reqTowerFloor: 16, reqGenerals: 28, allStatPct: 14, gemSlotsUnlocked: 4, rewardGold: 22000, rewardUniversalShards: 28, badgeColor: 'bg-emerald-950 border-emerald-500 text-emerald-200' },
  { rank: 5, title: '진남장군', reqPower: 50000, reqTowerFloor: 24, reqGenerals: 36, allStatPct: 19, gemSlotsUnlocked: 4, rewardGold: 32000, rewardUniversalShards: 36, badgeColor: 'bg-purple-950 border-purple-500 text-purple-200' },
  { rank: 6, title: '거기장군', reqPower: 70000, reqTowerFloor: 34, reqGenerals: 46, allStatPct: 24, gemSlotsUnlocked: 5, rewardGold: 45000, rewardUniversalShards: 48, badgeColor: 'bg-purple-900 border-purple-400 text-purple-100' },
  { rank: 7, title: '대장군', reqPower: 95000, reqTowerFloor: 45, reqGenerals: 56, allStatPct: 30, gemSlotsUnlocked: 5, rewardGold: 62000, rewardUniversalShards: 60, badgeColor: 'bg-amber-950 border-amber-500 text-amber-200' },
  { rank: 8, title: '대사마', reqPower: 130000, reqTowerFloor: 58, reqGenerals: 66, allStatPct: 37, gemSlotsUnlocked: 6, rewardGold: 85000, rewardUniversalShards: 75, badgeColor: 'bg-rose-950 border-rose-500 text-rose-200' },
  { rank: 9, title: '천하패왕', reqPower: 175000, reqTowerFloor: 72, reqGenerals: 76, allStatPct: 45, gemSlotsUnlocked: 6, rewardGold: 115000, rewardUniversalShards: 95, badgeColor: 'bg-gradient-to-r from-rose-950 to-amber-950 border-amber-400 text-amber-200' },
  { rank: 10, title: '천하무쌍', reqPower: 240000, reqTowerFloor: 88, reqGenerals: 84, allStatPct: 54, gemSlotsUnlocked: 7, rewardGold: 155000, rewardUniversalShards: 120, badgeColor: 'bg-gradient-to-r from-cyan-950 to-sky-900 border-cyan-400 text-cyan-200' },
  { rank: 11, title: '승상', reqPower: 330000, reqTowerFloor: 105, reqGenerals: 92, allStatPct: 64, gemSlotsUnlocked: 7, rewardGold: 210000, rewardUniversalShards: 150, badgeColor: 'bg-gradient-to-r from-indigo-950 to-purple-900 border-indigo-400 text-indigo-100' },
  { rank: 12, title: '구주패주', reqPower: 460000, reqTowerFloor: 125, reqGenerals: 100, allStatPct: 76, gemSlotsUnlocked: 8, rewardGold: 290000, rewardUniversalShards: 190, badgeColor: 'bg-gradient-to-r from-fuchsia-950 to-purple-900 border-fuchsia-400 text-fuchsia-100' },
  { rank: 13, title: '제왕', reqPower: 650000, reqTowerFloor: 150, reqGenerals: 106, allStatPct: 90, gemSlotsUnlocked: 9, rewardGold: 400000, rewardUniversalShards: 240, badgeColor: 'bg-gradient-to-r from-amber-900 via-rose-900 to-amber-900 border-yellow-300 text-yellow-100' },
  { rank: 14, title: '무신천제', reqPower: 920000, reqTowerFloor: 180, reqGenerals: 112, allStatPct: 106, gemSlotsUnlocked: 9, rewardGold: 560000, rewardUniversalShards: 310, badgeColor: 'bg-gradient-to-r from-rose-900 via-fuchsia-900 to-cyan-900 border-cyan-300 text-white' },
  { rank: 15, title: '천명창세주', reqPower: 1350000, reqTowerFloor: 220, reqGenerals: 118, allStatPct: 125, gemSlotsUnlocked: 10, rewardGold: 800000, rewardUniversalShards: 420, badgeColor: 'bg-gradient-to-r from-fuchsia-800 via-rose-800 to-amber-700 border-yellow-200 text-yellow-50 shadow-[0_0_12px_rgba(253,224,71,0.5)]' },
];

export function getOfficeMeta(rank: number): OfficeRankMeta {
  const safe = Math.max(0, Math.min(OFFICE_RANKS.length - 1, Math.round(rank || 0)));
  return OFFICE_RANKS[safe];
}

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
  { id: 'imperial_seal', name: '전국옥새', desc: '황제의 권위로 아군 전체 공격력·체력·방어력 동시 상승', unlockOfficeRank: 0, maxLv: 20, atkPctPerLv: 2, hpPctPerLv: 2, defPctPerLv: 2, critDmgPerLv: 0 },
  { id: 'azure_dragon', name: '청룡의 인장', desc: '아군 전체 공격력과 치명타 피해 대폭 증가', unlockOfficeRank: 1, maxLv: 20, atkPctPerLv: 3, hpPctPerLv: 0, defPctPerLv: 0, critDmgPerLv: 3 },
  { id: 'vermilion_bird', name: '주작의 깃털', desc: '아군 전체 체력과 공격력을 균형 있게 강화', unlockOfficeRank: 2, maxLv: 20, atkPctPerLv: 2, hpPctPerLv: 4, defPctPerLv: 0, critDmgPerLv: 0 },
  { id: 'black_tortoise', name: '현무의 갑주', desc: '아군 전체 방어력과 체력을 철벽처럼 강화', unlockOfficeRank: 3, maxLv: 20, atkPctPerLv: 0, hpPctPerLv: 3, defPctPerLv: 4, critDmgPerLv: 0 },
  { id: 'white_tiger', name: '백호의 발톱', desc: '아군 전체 치명타 피해와 공격력을 극대화', unlockOfficeRank: 5, maxLv: 20, atkPctPerLv: 3, hpPctPerLv: 0, defPctPerLv: 0, critDmgPerLv: 5 },
  { id: 'taiping_scroll', name: '태평요술서', desc: '천하의 비술로 아군 전체 모든 핵심 능력치 대폭 상승', unlockOfficeRank: 7, maxLv: 20, atkPctPerLv: 3, hpPctPerLv: 3, defPctPerLv: 3, critDmgPerLv: 4 },
];

export function getRelicUpgradeCost(curLv: number): { relicShards: number; gold: number } {
  const nextLv = curLv + 1;
  return {
    relicShards: 12 + nextLv * 10,
    gold: 2500 + nextLv * 2200,
  };
}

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
  { id: 'bond_peach_garden', name: '도원결의', desc: '유비 · 관우 · 장비', requiredIds: ['gen_liubei', 'gen_guanyu', 'gen_zhangfei'], atkPct: 6, hpPct: 8, defPct: 6, rewardGold: 12000, rewardUniversalShards: 25 },
  { id: 'bond_five_tigers', name: '오호대장군', desc: '관우 · 장비 · 조운 · 마초 · 강유', requiredIds: ['gen_guanyu', 'gen_zhangfei', 'gen_zhaoyun', 'gen_machao', 'gen_jiangwei'], atkPct: 10, hpPct: 8, defPct: 6, rewardGold: 22000, rewardUniversalShards: 45 },
  { id: 'bond_wei_core', name: '위나라 패업', desc: '조조 · 사마의 · 곽가 · 순욱', requiredIds: ['gen_caocao', 'gen_simayi', 'gen_guojia', 'gen_xunyu'], atkPct: 8, hpPct: 8, defPct: 8, rewardGold: 18000, rewardUniversalShards: 35 },
  { id: 'bond_wei_shields', name: '위나라 철벽', desc: '전위 · 허저 · 하후돈 · 조인', requiredIds: ['gen_dianwei', 'gen_xuchu', 'gen_xiahoudun', 'gen_caoren'], atkPct: 5, hpPct: 10, defPct: 10, rewardGold: 16000, rewardUniversalShards: 30 },
  { id: 'bond_wu_fire', name: '적벽의 불꽃', desc: '주유 · 육손 · 황개 · 노숙', requiredIds: ['gen_zhouyu', 'gen_luxun', 'gen_huanggai', 'gen_lusu'], atkPct: 9, hpPct: 6, defPct: 6, rewardGold: 16000, rewardUniversalShards: 30 },
  { id: 'bond_wu_royals', name: '강동의 호랑이', desc: '손권 · 손책 · 손상향 · 감녕', requiredIds: ['gen_sunquan', 'gen_sunce', 'gen_sunshangxiang', 'gen_ganning'], atkPct: 8, hpPct: 7, defPct: 6, rewardGold: 16000, rewardUniversalShards: 30 },
  { id: 'bond_two_qiao', name: '강동 이교', desc: '대교 · 소교 · 주유 · 손책', requiredIds: ['gen_daqiao', 'gen_xiaoqiao', 'gen_zhouyu', 'gen_sunce'], atkPct: 6, hpPct: 10, defPct: 7, rewardGold: 15000, rewardUniversalShards: 30 },
  { id: 'bond_lubu_diaochan', name: '무쌍과 경국지색', desc: '여포 · 초선 · 장료', requiredIds: ['gen_lubu', 'gen_diaochan', 'gen_zhangliao'], atkPct: 11, hpPct: 6, defPct: 5, rewardGold: 20000, rewardUniversalShards: 40 },
  { id: 'bond_dragon_phoenix', name: '와룡과 봉추', desc: '제갈량 · 방통 · 서서', requiredIds: ['gen_zhugeliang', 'gen_pangtong', 'gen_xushu'], atkPct: 9, hpPct: 7, defPct: 7, rewardGold: 18000, rewardUniversalShards: 35 },
  { id: 'bond_mystics', name: '천하의 기인', desc: '좌자 · 화타 · 남화노선 · 가후', requiredIds: ['gen_zuoci', 'gen_huatuo', 'gen_nanhua', 'gen_jiaxu'], atkPct: 7, hpPct: 11, defPct: 9, rewardGold: 20000, rewardUniversalShards: 40 },
];

export interface SpecialDungeonMeta {
  id: DungeonId;
  name: string;
  subtitle: string;
  rewardLabel: string;
  accent: string;
  enemies: string[];
}

export const SPECIAL_DUNGEONS: SpecialDungeonMeta[] = [
  {
    id: 'gold_convoy',
    name: '황금 수송로',
    subtitle: '적 보급대를 급습해 막대한 군자금과 영지 자원을 약탈합니다.',
    rewardLabel: '금화 · 목재 · 철광 · 강화석',
    accent: 'border-amber-500/70',
    enemies: ['gen_caoren', 'gen_xuchu', 'gen_zhanghe', 'gen_xiahouyuan', 'gen_xunyu'],
  },
  {
    id: 'gem_mine',
    name: '보옥 광산',
    subtitle: '고등급 보옥과 보옥 가루를 대량 채굴하는 광산 던전입니다.',
    rewardLabel: '고등급 보옥 · 보옥 가루',
    accent: 'border-emerald-500/70',
    enemies: ['gen_dianwei', 'gen_zhangliao', 'gen_guojia', 'gen_simayi', 'gen_diaochan'],
  },
  {
    id: 'ancient_ruins',
    name: '고대 유적',
    subtitle: '천하 신기 강화에 필수인 유물 조각과 승급석을 수급합니다.',
    rewardLabel: '유물 조각 · 승급석',
    accent: 'border-purple-500/70',
    enemies: ['gen_lubu', 'gen_zuoci', 'gen_jiaxu', 'gen_menghuo', 'gen_zhurong'],
  },
  {
    id: 'tactics_academy',
    name: '병법 서원',
    subtitle: '병법서 연구 포인트와 장수 승급용 만능 조각을 획득합니다.',
    rewardLabel: '병법P · 만능 조각',
    accent: 'border-cyan-500/70',
    enemies: ['gen_zhugeliang', 'gen_zhouyu', 'gen_luxun', 'gen_pangtong', 'gen_huatuo'],
  },
];

export function computeAccountBuffs(params: {
  generals: UserGeneral[];
  discoveredItemIds: string[];
  equippedGemUids: string[];
  gems: UserGem[];
  relicLevels: Record<RelicId, number>;
  officeRank: number;
  territoryBuffs?: Partial<AccountBuffs>;
}): { buffs: AccountBuffs; activeBonds: HistoricalBondMeta[] } {
  const { generals, discoveredItemIds, equippedGemUids, gems, relicLevels, officeRank, territoryBuffs } = params;

  const ownedSet = new Set(generals.map((g) => g.masterId));
  const activeBonds = HISTORICAL_BONDS.filter((b) => b.requiredIds.every((id) => ownedSet.has(id)));

  // 1) 도감 내실 (보유 장수 수 + 장수 등급 합 + 발견 장비 수)
  const gradeSum = generals.reduce((s, g) => s + Math.max(0, GENERAL_GRADES.indexOf(g.grade)) + (g.grade === 'MR' ? clampTranscendLv(g.transcendLv) : 0), 0);
  const codexAtkPct = Math.round(generals.length * 0.45 + gradeSum * 0.25 + discoveredItemIds.length * 0.25);
  const codexHpPct = Math.round(generals.length * 0.5 + gradeSum * 0.25 + discoveredItemIds.length * 0.25);
  const codexDefPct = Math.round(generals.length * 0.4 + gradeSum * 0.2 + discoveredItemIds.length * 0.2);

  // 2) 역사 인연 (보유 장수 최저 등급에 따른 인연 승급 배율 적용)
  const bondAtk = activeBonds.reduce((s, b) => s + Math.round(b.atkPct * getBondMasteryInfo(b.requiredIds, generals).mult), 0);
  const bondHp = activeBonds.reduce((s, b) => s + Math.round(b.hpPct * getBondMasteryInfo(b.requiredIds, generals).mult), 0);
  const bondDef = activeBonds.reduce((s, b) => s + Math.round(b.defPct * getBondMasteryInfo(b.requiredIds, generals).mult), 0);

  // 3) 관직 보너스
  const office = getOfficeMeta(officeRank);

  // 4) 천하 신기 6종
  let relicAtk = 0;
  let relicHp = 0;
  let relicDef = 0;
  let relicCd = 0;
  for (const r of RELICS_META) {
    const lv = relicLevels[r.id] ?? 0;
    if (lv <= 0) continue;
    relicAtk += r.atkPctPerLv * lv;
    relicHp += r.hpPctPerLv * lv;
    relicDef += r.defPctPerLv * lv;
    relicCd += r.critDmgPerLv * lv;
  }

  // 5) 장착 보옥 (최대 관직 해금 슬롯 수만큼 적용)
  const gemMap = new Map(gems.map((g) => [g.uid, g]));
  let flatAtk = 0;
  let flatHp = 0;
  let flatDef = 0;
  let flatSpd = 0;
  let flatCritRate = 0;
  for (const uid of equippedGemUids.slice(0, office.gemSlotsUnlocked)) {
    const gem = gemMap.get(uid);
    if (!gem) continue;
    const val = getGemStatValue(gem.type, gem.tier);
    if (gem.type === 'atk') flatAtk += val;
    else if (gem.type === 'hp') flatHp += val;
    else if (gem.type === 'def') flatDef += val;
    else if (gem.type === 'spd') flatSpd += val;
    else if (gem.type === 'crit') flatCritRate += val;
  }

  const buffs: AccountBuffs = {
    atkPct: codexAtkPct + bondAtk + office.allStatPct + relicAtk + (territoryBuffs?.atkPct ?? 0),
    hpPct: codexHpPct + bondHp + office.allStatPct + relicHp + (territoryBuffs?.hpPct ?? 0),
    defPct: codexDefPct + bondDef + office.allStatPct + relicDef + (territoryBuffs?.defPct ?? 0),
    flatAtk: flatAtk + (territoryBuffs?.flatAtk ?? 0),
    flatHp: flatHp + (territoryBuffs?.flatHp ?? 0),
    flatDef: flatDef + (territoryBuffs?.flatDef ?? 0),
    flatSpd: flatSpd + (territoryBuffs?.flatSpd ?? 0),
    flatCritRate: flatCritRate + (territoryBuffs?.flatCritRate ?? 0),
    flatCritDmg: relicCd + (territoryBuffs?.flatCritDmg ?? 0),
  };

  return { buffs, activeBonds };
}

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
  territoryPower: number;
  generalMap: Record<string, GeneralMaster>;
  itemMap: Record<string, ItemMaster>;
}): PowerBreakdown {
  const {
    partyUids,
    generals,
    items,
    discoveredItemIds,
    equippedGemUids,
    gems,
    relicLevels,
    officeRank,
    citadel,
    tactics,
    territoryPower,
    generalMap,
    itemMap,
  } = params;

  const genByUid = new Map(generals.map((g) => [g.uid, g]));
  const itemByUid = new Map(items.map((i) => [i.uid, i]));
  const gemByUid = new Map(gems.map((g) => [g.uid, g]));
  const office = getOfficeMeta(officeRank);

  // 1) 주력 5인 장수 전투력
  let generalsPower = 0;
  let equipPower = 0;
  for (const uid of partyUids) {
    const g = genByUid.get(uid);
    if (!g) continue;
    const m = generalMap[g.masterId];
    if (!m) continue;
    const gIdx = Math.max(0, GENERAL_GRADES.indexOf(g.grade));
    const gradeMult = [1.0, 1.38, 1.9, 2.65, 3.7, 5.2, 7.4][gIdx] ?? 1.0;
    const stepMult = 1 + (g.step - 1) * 0.14;
    const baseStat = m.baseStats.hp * 0.28 + m.baseStats.atk * 2.2 + m.baseStats.def * 1.6 + m.baseStats.spd * 2.5;
    const branchBonus =
      (g.srBranchId ? 240 : 0) +
      (g.urBranchId ? 520 : 0) +
      (g.lrBranchId ? 1100 : 0) +
      (g.mrBranchId ? 2200 : 0);
    const genTrMult = g.grade === 'MR' ? getTranscendPowerMult(g.transcendLv) : 1.0;
    generalsPower += Math.round((baseStat * gradeMult * stepMult * 0.95 + branchBonus) * genTrMult);

    for (const iUid of Object.values(g.equippedItems)) {
      if (!iUid) continue;
      const it = itemByUid.get(iUid);
      if (!it || !itemMap[it.masterId]) continue;
      const iIdx = Math.max(0, ITEM_GRADES.indexOf(it.grade));
      const baseItemScore = [160, 340, 660, 1250, 2300, 4000, 6800][iIdx] ?? 160;
      const subScore = it.substats.reduce((acc, s) => acc + (s.tier === 'gold' ? 220 : 95), 0);
      const itemTrMult = it.grade === 'CELESTIAL' ? getTranscendPowerMult(it.transcendLv) : 1.0;
      equipPower += Math.round((baseItemScore * (1 + (it.step - 1) * 0.16) + subScore) * itemTrMult);
    }
  }

  // 2) 장착 보옥 전투력
  let gemsPower = 0;
  for (const gUid of equippedGemUids.slice(0, office.gemSlotsUnlocked)) {
    const gem = gemByUid.get(gUid);
    if (gem) gemsPower += getGemPowerScore(gem);
  }
  const equipmentAndGems = equipPower + gemsPower;

  // 3) 도감 & 역사 인연 내실
  const ownedSet = new Set(generals.map((g) => g.masterId));
  const activeBonds = HISTORICAL_BONDS.filter((b) => b.requiredIds.every((id) => ownedSet.has(id)));
  const gradeSum = generals.reduce((s, g) => s + Math.max(0, GENERAL_GRADES.indexOf(g.grade)) + (g.grade === 'MR' ? clampTranscendLv(g.transcendLv) : 0), 0);
  const codexAndBonds = Math.round(
    generals.length * 145 +
    gradeSum * 95 +
    discoveredItemIds.length * 85 +
    activeBonds.reduce((s, b) => s + (b.atkPct + b.hpPct + b.defPct) * 80 * getBondMasteryInfo(b.requiredIds, generals).mult, 0)
  );

  // 4) 천하 신기 6종
  let relicsPower = 0;
  for (const r of RELICS_META) {
    const lv = relicLevels[r.id] ?? 0;
    if (lv <= 0) continue;
    relicsPower += Math.round(lv * (r.atkPctPerLv + r.hpPctPerLv + r.defPctPerLv + r.critDmgPerLv) * 95);
  }

  // 5) 관직 계급 & 본성 내정
  const citadelLvSum = citadel.barracksLv + citadel.mintLv + citadel.forgeLv + citadel.warRoomLv;
  const officeAndCitadel = Math.round(office.allStatPct * 260 + citadelLvSum * 240);

  // 6) 병법서 연구
  const tacticsLvSum = tactics.galeLv + tactics.ironLv + tactics.flameLv;
  const tacticsPower = Math.round(tacticsLvSum * 380);

  const territory = Math.max(0, Math.round(territoryPower));
  const total = generalsPower + equipmentAndGems + codexAndBonds + relicsPower + officeAndCitadel + territory + tacticsPower;

  return {
    total,
    generals: generalsPower,
    equipmentAndGems,
    codexAndBonds,
    relics: relicsPower,
    officeAndCitadel,
    territory,
    tactics: tacticsPower,
  };
}
