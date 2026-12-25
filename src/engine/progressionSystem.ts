import type {
  CitadelBuildingKey,
  CitadelState,
  DailyMissionId,
  GeneralGrade,
  GeneralMaster,
  GeneralRole,
  ItemGrade,
  ItemMaster,
  ItemSlot,
  SetId,
  StatKey,
  TacticKey,
  TacticsState,
  TraitTag,
  UserGeneral,
  UserItem,
} from '../types/game';

export const CITADEL_MAX_LV = 10;
export const TACTIC_MAX_LV = 10;
export const TACTIC_RESET_GOLD = 1000;

export interface CitadelBuildingMeta {
  key: CitadelBuildingKey;
  name: string;
  shortDesc: string;
  tip: string;
  effectText: (lv: number) => string;
  nextCost: (lv: number) => { gold: number; enhanceStone: number };
}

export const CITADEL_META: CitadelBuildingMeta[] = [
  {
    key: 'mintLv',
    name: '주조소',
    shortDesc: '접속 안 해도 금화가 자동으로 쌓입니다.',
    tip: '초반에 올려두면 매일 뽑기·강화 자원이 훨씬 넉넉해집니다.',
    effectText: (lv) => `분당 +${60 + (lv - 1) * 45}G 자동 생산 (최대 8시간 누적)`,
    nextCost: (lv) => ({ gold: 2000 * lv, enhanceStone: 5 * lv }),
  },
  {
    key: 'barracksLv',
    name: '병영',
    shortDesc: '보유한 모든 장수의 공격력·체력이 영구 상승합니다.',
    tip: '전투력을 가장 확실하게 올리는 기본 투자처입니다.',
    effectText: (lv) => `아군 전체 공격력·체력 +${lv * 5}%`,
    nextCost: (lv) => ({ gold: 2500 * lv, enhanceStone: 8 * lv }),
  },
  {
    key: 'forgeLv',
    name: '대장간',
    shortDesc: '장비 강화 비용이 줄고 ★금색 옵션이 잘 뜹니다.',
    tip: '장비를 많이 강화하기 전에 올려두면 금화를 크게 아낍니다.',
    effectText: (lv) => `장비 강화 금화 -${Math.min(48, lv * 6)}% · ★금색 옵션 확률 +${lv * 3}%`,
    nextCost: (lv) => ({ gold: 2500 * lv, enhanceStone: 8 * lv }),
  },
  {
    key: 'warRoomLv',
    name: '군사부',
    shortDesc: '거점 전투와 방치 파견에서 얻는 보상이 늘어납니다.',
    tip: '연속 파밍과 오프라인 파견 효율을 동시에 올려줍니다.',
    effectText: (lv) => `전투·파견 보상 +${lv * 10}%`,
    nextCost: (lv) => ({ gold: 3000 * lv, enhanceStone: 10 * lv }),
  },
];

export interface TacticMeta {
  key: TacticKey;
  name: string;
  badge: string;
  whenToUse: string;
  effectText: (lv: number) => string;
  nextCost: (lv: number) => { tacticsPoints: number; gold: number };
}

export const TACTICS_META: TacticMeta[] = [
  {
    key: 'galeLv',
    name: '질풍 (속공)',
    badge: 'PvP 선턴 특화',
    whenToUse: '동료보다 먼저 때려 후열 딜러를 자르고 싶을 때',
    effectText: (lv) => `시작 게이지 +${lv * 35} · 속도 +${lv * 4} · 후열 피해 +${lv * 5}%`,
    nextCost: (lv) => ({ tacticsPoints: 1, gold: 1000 * (lv + 1) }),
  },
  {
    key: 'ironLv',
    name: '철벽 (수성·반사)',
    badge: '방어덱 · 태수전 특화',
    whenToUse: '상대 속공을 버티고 반사로 꺾고 싶을 때',
    effectText: (lv) => `전열 방어 +${lv * 7}% · 시작 보호막 +${lv * 4}% · 반사 +${lv * 3}%`,
    nextCost: (lv) => ({ tacticsPoints: 1, gold: 1000 * (lv + 1) }),
  },
  {
    key: 'flameLv',
    name: '화공 (지속딜·분노)',
    badge: '레이드 극딜 특화',
    whenToUse: '비기를 빨리 돌리고 화상·독 딜을 극대화할 때',
    effectText: (lv) => `화상/독 피해 +${lv * 10}% · 효과적중 +${lv * 5}% · 시작 분노 +${lv * 7}`,
    nextCost: (lv) => ({ tacticsPoints: 1, gold: 1000 * (lv + 1) }),
  },
];

export interface TagSynergyMeta {
  tag: TraitTag;
  shortDesc: string;
  tier2Desc: string;
  tier3Desc: string;
}

export const TAG_SYNERGY_META: Record<TraitTag, TagSynergyMeta> = {
  의리: { tag: '의리', shortDesc: '보호막·방어 강화', tier2Desc: '시작 보호막 10% + 방어 +8%', tier3Desc: '시작 보호막 20% + 방어 +16%' },
  지략: { tag: '지략', shortDesc: '빠른 비기·적중', tier2Desc: '시작 분노 +15 + 효과적중 +15%', tier3Desc: '시작 분노 +35 + 효과적중 +30%' },
  광기: { tag: '광기', shortDesc: '치명타·흡혈 폭딜', tier2Desc: '치명타피해 +20% + 흡혈 5%', tier3Desc: '치명타피해 +40% + 흡혈 10%' },
  야심: { tag: '야심', shortDesc: '공격력 극대화', tier2Desc: '아군 전체 공격력 +10%', tier3Desc: '아군 전체 공격력 +20%' },
  풍류: { tag: '풍류', shortDesc: '속도·치명타율', tier2Desc: '속도 +8 + 치명타율 +8%', tier3Desc: '속도 +16 + 치명타율 +16%' },
  노장: { tag: '노장', shortDesc: '장기전 갈수록 강함', tier2Desc: '매 라운드 공/방 +4% 중첩', tier3Desc: '매 라운드 공/방 +7% 중첩' },
  기인: { tag: '기인', shortDesc: '상태이상 적중·저항', tier2Desc: '효과적중·저항 +15%', tier3Desc: '효과적중·저항 +30%' },
  대식가: { tag: '대식가', shortDesc: '체력·턴당 자동회복', tier2Desc: '최대 체력 +12% + 턴당 회복 3%', tier3Desc: '최대 체력 +24% + 턴당 회복 6%' },
};

export interface EvaluatedSynergy {
  tag: TraitTag;
  count: number;
  tier: 0 | 2 | 3;
  desc: string;
}

export function evaluatePartySynergies(masters: GeneralMaster[]): EvaluatedSynergy[] {
  const counts: Partial<Record<TraitTag, number>> = {};
  for (const m of masters) {
    for (const t of m.tags) {
      counts[t] = (counts[t] ?? 0) + 1;
    }
  }
  const results: EvaluatedSynergy[] = [];
  (Object.keys(counts) as TraitTag[]).forEach((tag) => {
    const count = counts[tag] ?? 0;
    const tier: 0 | 2 | 3 = count >= 3 ? 3 : count >= 2 ? 2 : 0;
    const meta = TAG_SYNERGY_META[tag];
    results.push({
      tag,
      count,
      tier,
      desc: tier === 3 ? meta.tier3Desc : tier === 2 ? meta.tier2Desc : meta.tier2Desc,
    });
  });
  return results.sort((a, b) => b.tier - a.tier || b.count - a.count);
}

export interface DailyMissionMeta {
  id: DailyMissionId;
  title: string;
  target: number;
  rewardText: string;
  gold: number;
  universalShards: number;
  tacticsPoints: number;
}

export const DAILY_MISSIONS: DailyMissionMeta[] = [
  { id: 'win_battles', title: '거점 또는 탑 전투 2회 승리', target: 2, rewardText: '금화 +3,000 · 병법P +1', gold: 3000, universalShards: 0, tacticsPoints: 1 },
  { id: 'upgrade_item', title: '장비 1회 강화하기', target: 1, rewardText: '금화 +2,000 · 만능조각 +5', gold: 2000, universalShards: 5, tacticsPoints: 0 },
  { id: 'pvp_duel', title: '동료 비무 1회 도전하기', target: 1, rewardText: '금화 +2,500 · 병법P +1 · 만능조각 +5', gold: 2500, universalShards: 5, tacticsPoints: 1 },
];

export function getTodayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getPendingMintGold(citadel: CitadelState): { gold: number; minutes: number } {
  const elapsedMin = Math.floor((Date.now() - citadel.lastMintClaimAt) / 60000);
  const cappedMin = Math.max(0, Math.min(480, elapsedMin));
  const perMin = 60 + (citadel.mintLv - 1) * 45;
  return { gold: cappedMin * perMin, minutes: cappedMin };
}

const GRADE_SCORE: Record<GeneralGrade, number> = { N: 1.0, R: 1.38, SR: 1.85, SSR: 2.5, UR: 3.35, LR: 4.7, MR: 6.8 };
const ITEM_GRADE_SCORE: Record<ItemGrade, number> = { COMMON: 1.0, RARE: 1.4, EPIC: 1.9, LEGENDARY: 2.6, MYTHIC: 3.5, ANCIENT: 4.9, CELESTIAL: 7.0 };
const STEP_SCORE: Record<number, number> = { 1: 1.0, 2: 1.12, 3: 1.25 };

const ROLE_WEIGHTS: Record<GeneralRole, { stats: Partial<Record<StatKey, number>>; sets: SetId[] }> = {
  수호: { stats: { hp: 0.45, def: 4.5, effRes: 3.0, atk: 0.5 }, sets: ['ironwall', 'frost', 'radiance'] },
  맹장: { stats: { atk: 4.0, critRate: 5.5, critDmg: 3.2, hp: 0.2, spd: 1.5 }, sets: ['veteran', 'berserk', 'gale'] },
  기습: { stats: { spd: 6.5, atk: 3.5, critRate: 5.5, critDmg: 3.2 }, sets: ['gale', 'shadow', 'berserk'] },
  책사: { stats: { atk: 3.8, effHit: 5.0, spd: 2.5, critRate: 2.5 }, sets: ['flame', 'gale', 'frost'] },
  지원: { stats: { hp: 0.4, effRes: 4.5, spd: 3.5, def: 2.5 }, sets: ['radiance', 'ironwall', 'veteran'] },
  변칙: { stats: { atk: 3.2, effHit: 4.5, spd: 3.0, hp: 0.2 }, sets: ['flame', 'shadow', 'frost'] },
};

export function scoreItemForRole(item: UserItem, master: ItemMaster, role: GeneralRole): number {
  const pref = ROLE_WEIGHTS[role];
  const mult = ITEM_GRADE_SCORE[item.grade] * STEP_SCORE[item.step];
  const mainWeight = pref.stats[master.mainStat] ?? 1.2;
  let score = master.baseValue * mult * mainWeight;
  for (const sub of item.substats) {
    const w = pref.stats[sub.stat] ?? 1.0;
    const tierMult = sub.tier === 'gold' ? 1.5 : sub.tier === 'high' ? 1.2 : 1.0;
    score += sub.value * w * tierMult * 1.4;
  }
  if (pref.sets.includes(master.setId)) score *= 1.18;
  return Math.round(score);
}

/** 1클릭 최강 5인 조합 + 전열(2)/후열(3) 자동 배치 */
export function computeBestPartyAndPositions(params: {
  generals: UserGeneral[];
  dispatchedUids: Set<string>;
  generalMap: Record<string, GeneralMaster>;
}): {
  partyUids: string[];
  frontNames: string[];
  backNames: string[];
  activeSynergies: EvaluatedSynergy[];
} {
  const { generals, dispatchedUids, generalMap } = params;
  const available = generals.filter((g) => !dispatchedUids.has(g.uid) && Boolean(generalMap[g.masterId]));
  if (available.length <= 5) {
    const ordered = orderFrontBack(available, generalMap);
    const masters = ordered.map((g) => generalMap[g.masterId]);
    return {
      partyUids: ordered.map((g) => g.uid),
      frontNames: masters.slice(0, 2).map((m) => m.name),
      backNames: masters.slice(2).map((m) => m.name),
      activeSynergies: evaluatePartySynergies(masters).filter((s) => s.tier >= 2),
    };
  }

  const basePower = (g: UserGeneral) => {
    const m = generalMap[g.masterId];
    const mult = GRADE_SCORE[g.grade] * STEP_SCORE[g.step];
    const exMult = 1 + (g.exclusiveLv ?? 0) * 0.04;
    const brCount =
      (g.srBranchId ? 1 : 0) +
      (g.urBranchId ? 1 : 0) +
      (g.lrBranchId ? 1 : 0) +
      (g.mrBranchId ? 1 : 0);
    const brMult = 1 + brCount * 0.03;
    return (m.baseStats.hp * 0.25 + m.baseStats.atk * 3.2 + m.baseStats.def * 2.2 + m.baseStats.spd * 1.8) * mult * exMult * brMult;
  };

  // 상위 후보 14명을 추린 뒤, 비율(%) 기반 태그 시너지 + 역할 밸런스(수호/지원/딜러)까지 반영해 최강 5인 조합 탐색
  const pool = [...available].sort((a, b) => basePower(b) - basePower(a)).slice(0, 14);
  const scoreMap = new Map(pool.map((g) => [g.uid, basePower(g)]));

  let bestCombo: UserGeneral[] = pool.slice(0, 5);
  let bestScore = -1;

  const n = pool.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const combo = [pool[a], pool[b], pool[c], pool[d], pool[e]];
            const rawSum =
              (scoreMap.get(combo[0].uid) ?? 0) +
              (scoreMap.get(combo[1].uid) ?? 0) +
              (scoreMap.get(combo[2].uid) ?? 0) +
              (scoreMap.get(combo[3].uid) ?? 0) +
              (scoreMap.get(combo[4].uid) ?? 0);

            const masters = combo.map((g) => generalMap[g.masterId]);
            const syns = evaluatePartySynergies(masters);
            let synergyBonusPct = 0;
            for (const s of syns) {
              if (s.tier === 3) synergyBonusPct += 0.16;
              else if (s.tier === 2) synergyBonusPct += 0.07;
            }
            const hasTank = masters.some((m) => m.role === '수호');
            const hasSupport = masters.some((m) => m.role === '지원');
            const dpsCount = masters.filter((m) => m.role === '맹장' || m.role === '기습' || m.role === '책사').length;
            let roleBonusPct = 0;
            if (hasTank) roleBonusPct += 0.08;
            if (hasSupport) roleBonusPct += 0.06;
            if (dpsCount >= 2) roleBonusPct += 0.04;

            const sc = rawSum * (1 + synergyBonusPct + roleBonusPct);

            if (sc > bestScore) {
              bestScore = sc;
              bestCombo = combo;
            }
          }
        }
      }
    }
  }

  const ordered = orderFrontBack(bestCombo, generalMap);
  const masters = ordered.map((g) => generalMap[g.masterId]);
  return {
    partyUids: ordered.map((g) => g.uid),
    frontNames: masters.slice(0, 2).map((m) => m.name),
    backNames: masters.slice(2).map((m) => m.name),
    activeSynergies: evaluatePartySynergies(masters).filter((s) => s.tier >= 2),
  };
}

function orderFrontBack(team: UserGeneral[], generalMap: Record<string, GeneralMaster>): UserGeneral[] {
  const tankiness = (g: UserGeneral) => {
    const m = generalMap[g.masterId];
    const mult = GRADE_SCORE[g.grade] * STEP_SCORE[g.step];
    const roleBonus = m.role === '수호' ? 5000 : m.role === '맹장' ? 800 : 0;
    return roleBonus + (m.baseStats.hp * 0.5 + m.baseStats.def * 6) * mult;
  };
  const sorted = [...team].sort((a, b) => tankiness(b) - tankiness(a));
  return sorted;
}

/** 1클릭 파티 5인 역할별 최적 장비 자동 장착 */
export function computeAutoEquipParty(params: {
  partyUids: string[];
  generals: UserGeneral[];
  items: UserItem[];
  generalMap: Record<string, GeneralMaster>;
  itemMap: Record<string, ItemMaster>;
}): { generals: UserGeneral[]; items: UserItem[]; equippedCount: number } {
  const { partyUids, generals, items, generalMap, itemMap } = params;
  const partySet = new Set(partyUids);

  // 1) 파티 장수들이 끼고 있던 장비만 잠시 해제 (대기 장수 장비는 유지하되, 미장착 장비 풀 + 파티 해제 장비를 최적 분배)
  const nextItems = items.map((it) =>
    it.equippedGeneralUid && partySet.has(it.equippedGeneralUid) ? { ...it, equippedGeneralUid: undefined } : { ...it }
  );
  const nextGenerals = generals.map((g) => (partySet.has(g.uid) ? { ...g, equippedItems: {} } : { ...g }));

  const partyGens = partyUids
    .map((uid) => nextGenerals.find((g) => g.uid === uid))
    .filter((g): g is UserGeneral => Boolean(g));

  const slots: ItemSlot[] = ['weapon', 'armor', 'horse', 'treasure'];
  const usedItemUids = new Set<string>();
  let equippedCount = 0;

  for (const slot of slots) {
    const slotItems = nextItems.filter((it) => !it.equippedGeneralUid && itemMap[it.masterId]?.slot === slot);
    const pairs: { genUid: string; itemUid: string; score: number }[] = [];
    for (const g of partyGens) {
      const role = generalMap[g.masterId]?.role ?? '맹장';
      const gradeBoost = GRADE_SCORE[g.grade];
      for (const it of slotItems) {
        const sc = scoreItemForRole(it, itemMap[it.masterId], role) * (0.85 + gradeBoost * 0.15);
        pairs.push({ genUid: g.uid, itemUid: it.uid, score: sc });
      }
    }
    pairs.sort((a, b) => b.score - a.score);

    const assignedGens = new Set<string>();
    for (const p of pairs) {
      if (assignedGens.has(p.genUid) || usedItemUids.has(p.itemUid)) continue;
      assignedGens.add(p.genUid);
      usedItemUids.add(p.itemUid);
      const g = nextGenerals.find((x) => x.uid === p.genUid);
      const it = nextItems.find((x) => x.uid === p.itemUid);
      if (g && it) {
        g.equippedItems = { ...g.equippedItems, [slot]: it.uid };
        it.equippedGeneralUid = g.uid;
        equippedCount += 1;
      }
    }
  }

  return { generals: nextGenerals, items: nextItems, equippedCount };
}
