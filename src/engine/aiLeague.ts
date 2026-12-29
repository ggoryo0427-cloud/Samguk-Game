import type {
  GeneralGrade,
  PowerBreakdown,
  RegionId,
  RemoteDeckUnit,
  RemotePlayerProfile,
  RemoteRaidEntry,
  StepLevel,
} from '../types/game';

export interface AiRivalOverride {
  pvpPointsDelta: number;
  raidDamage: number;
  powerDelta?: number;
}

interface IdolAiSeed {
  id: string;
  nickname: string;
  styleTag: string;
  pace: number; // 개성별 기본 성장 속도 (0.92 ~ 1.08)
  baseOfficeRank: number;
  basePower: number;
  basePvpPoints: number;
  baseWins: number;
  baseLosses: number;
  baseTowerFloor: number;
  baseRaidDamage: number;
  deckIds: [string, string, string, string, string];
  baseGrade: GeneralGrade;
  baseStep: StepLevel;
  initialRegion?: RegionId;
}

/** 12명 전원 초보(의용병 · 12,800~15,200 · N등급) 동시 출발 → 실시간 연속 성장 */
export const IDOL_AI_SEEDS: IdolAiSeed[] = [
  {
    id: 'ai_iu',
    nickname: '아이유',
    styleTag: '천하패왕 지망 · 완성형 올스타',
    pace: 1.08,
    baseOfficeRank: 0,
    basePower: 15200,
    basePvpPoints: 1035,
    baseWins: 2,
    baseLosses: 1,
    baseTowerFloor: 2,
    baseRaidDamage: 6500,
    deckIds: ['gen_lubu', 'gen_zhugeliang', 'gen_guanyu', 'gen_huatuo', 'gen_diaochan'],
    baseGrade: 'N',
    baseStep: 2,
    initialRegion: 'luoyang_night',
  },
  {
    id: 'ai_karina',
    nickname: '카리나',
    styleTag: '질풍 속공 · 후열 절단',
    pace: 1.06,
    baseOfficeRank: 0,
    basePower: 14950,
    basePvpPoints: 1030,
    baseWins: 2,
    baseLosses: 1,
    baseTowerFloor: 2,
    baseRaidDamage: 6350,
    deckIds: ['gen_machao', 'gen_zhaoyun', 'gen_zhangliao', 'gen_ganning', 'gen_diaochan'],
    baseGrade: 'N',
    baseStep: 2,
    initialRegion: 'xiliang_gale',
  },
  {
    id: 'ai_wonyoung',
    nickname: '장원영',
    styleTag: '성광 도원 · 철벽 밸런스',
    pace: 1.05,
    baseOfficeRank: 0,
    basePower: 14700,
    basePvpPoints: 1025,
    baseWins: 2,
    baseLosses: 1,
    baseTowerFloor: 2,
    baseRaidDamage: 6200,
    deckIds: ['gen_liubei', 'gen_guanyu', 'gen_zhangfei', 'gen_zhaoyun', 'gen_daqiao'],
    baseGrade: 'N',
    baseStep: 2,
    initialRegion: 'jingzhou_rain',
  },
  {
    id: 'ai_winter',
    nickname: '윈터',
    styleTag: '빙결 책사 · 광역 제어',
    pace: 1.03,
    baseOfficeRank: 0,
    basePower: 14450,
    basePvpPoints: 1020,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 2,
    baseRaidDamage: 6050,
    deckIds: ['gen_guojia', 'gen_simayi', 'gen_zhouyu', 'gen_xunyu', 'gen_caoren'],
    baseGrade: 'N',
    baseStep: 2,
    initialRegion: 'youzhou_frost',
  },
  {
    id: 'ai_yujin',
    nickname: '안유진',
    styleTag: '철벽 반사 · 수성 탱커',
    pace: 1.02,
    baseOfficeRank: 0,
    basePower: 14200,
    basePvpPoints: 1015,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 2,
    baseRaidDamage: 5900,
    deckIds: ['gen_caocao', 'gen_dianwei', 'gen_xuchu', 'gen_xiahoudun', 'gen_xunyu'],
    baseGrade: 'N',
    baseStep: 2,
    initialRegion: 'guandu_wall',
  },
  {
    id: 'ai_chaewon',
    nickname: '김채원',
    styleTag: '적벽 화공 · 지속 폭딜',
    pace: 1.00,
    baseOfficeRank: 0,
    basePower: 14000,
    basePvpPoints: 1010,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 2,
    baseRaidDamage: 5750,
    deckIds: ['gen_zhouyu', 'gen_luxun', 'gen_huanggai', 'gen_pangtong', 'gen_lusu'],
    baseGrade: 'N',
    baseStep: 1,
    initialRegion: 'chibi_heat',
  },
  {
    id: 'ai_haerin',
    nickname: '해린',
    styleTag: '암습 기습 · 치명 저격',
    pace: 0.99,
    baseOfficeRank: 0,
    basePower: 13800,
    basePvpPoints: 1005,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 1,
    baseRaidDamage: 5600,
    deckIds: ['gen_ganning', 'gen_jiangwei', 'gen_dengai', 'gen_xiahouyuan', 'gen_xushu'],
    baseGrade: 'N',
    baseStep: 1,
    initialRegion: 'hanzhong_fog',
  },
  {
    id: 'ai_sullyoon',
    nickname: '설윤',
    styleTag: '남만 독기 · 변칙 저주',
    pace: 0.98,
    baseOfficeRank: 0,
    basePower: 13600,
    basePvpPoints: 1000,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 1,
    baseRaidDamage: 5450,
    deckIds: ['gen_zuoci', 'gen_jiaxu', 'gen_menghuo', 'gen_zhurong', 'gen_nanhua'],
    baseGrade: 'N',
    baseStep: 1,
    initialRegion: 'nanman_swamp',
  },
  {
    id: 'ai_minji',
    nickname: '민지',
    styleTag: '의리 호위 · 철벽 방진',
    pace: 0.96,
    baseOfficeRank: 0,
    basePower: 13400,
    basePvpPoints: 995,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 1,
    baseRaidDamage: 5300,
    deckIds: ['gen_liubei', 'gen_zhaoyun', 'gen_wangping', 'gen_xusheng', 'gen_feiyi'],
    baseGrade: 'N',
    baseStep: 1,
  },
  {
    id: 'ai_hanni',
    nickname: '하니',
    styleTag: '풍류 연격 · 치명타 폭딜',
    pace: 0.95,
    baseOfficeRank: 0,
    basePower: 13200,
    basePvpPoints: 990,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 1,
    baseRaidDamage: 5150,
    deckIds: ['gen_sunce', 'gen_taishici', 'gen_sunshangxiang', 'gen_xiaoqiao', 'gen_lingtong'],
    baseGrade: 'N',
    baseStep: 1,
  },
  {
    id: 'ai_kazuha',
    nickname: '카즈하',
    styleTag: '광기 흡혈 · 맹장 돌격',
    pace: 0.94,
    baseOfficeRank: 0,
    basePower: 13000,
    basePvpPoints: 985,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 1,
    baseRaidDamage: 5000,
    deckIds: ['gen_weiyan', 'gen_zhanghe', 'gen_yanliang', 'gen_wenchou', 'gen_wenyang'],
    baseGrade: 'N',
    baseStep: 1,
  },
  {
    id: 'ai_miyeon',
    nickname: '미연',
    styleTag: '강동 정예 · 반격 수호',
    pace: 0.92,
    baseOfficeRank: 0,
    basePower: 12800,
    basePvpPoints: 980,
    baseWins: 1,
    baseLosses: 1,
    baseTowerFloor: 1,
    baseRaidDamage: 4850,
    deckIds: ['gen_sunquan', 'gen_chengpu', 'gen_zhoutai', 'gen_mizhu', 'gen_jianyong'],
    baseGrade: 'N',
    baseStep: 1,
  },
];

export const SOLO_AI_MIN_COUNT = 1;
export const SOLO_AI_MAX_COUNT = IDOL_AI_SEEDS.length;

/** 선택한 인원 수(1~12명)에 맞춰 라이벌 선발 */
export function getActiveIdolSeeds(count = SOLO_AI_MAX_COUNT): IdolAiSeed[] {
  const n = Math.max(SOLO_AI_MIN_COUNT, Math.min(IDOL_AI_SEEDS.length, Math.round(count)));
  if (n >= IDOL_AI_SEEDS.length) return IDOL_AI_SEEDS;
  if (n === 1) return [IDOL_AI_SEEDS[0]];
  const lastIdx = IDOL_AI_SEEDS.length - 1;
  const pickedIndices = new Set<number>();
  for (let i = 0; i < n; i++) {
    const idx = Math.round((i * lastIdx) / (n - 1));
    pickedIndices.add(idx);
  }
  return Array.from(pickedIndices)
    .sort((a, b) => a - b)
    .map((idx) => IDOL_AI_SEEDS[idx]);
}

/** 활성 AI 인원이 바뀌었을 때, 비활성 AI가 점령 중인 권역만 활성 AI에게 자동 재배정 (내가 점령한 'me'는 유지) */
export function reconcileSoloRegionOwners(
  count: number,
  prevOwners?: Partial<Record<RegionId, string>>
): Record<RegionId, string> {
  const active = getActiveIdolSeeds(count);
  const activeIds = new Set(active.map((s) => s.id));
  const regions: RegionId[] = [
    'chibi_heat', 'xiliang_gale', 'hanzhong_fog', 'nanman_swamp',
    'youzhou_frost', 'guandu_wall', 'jingzhou_rain', 'luoyang_night',
  ];
  const next = {} as Record<RegionId, string>;
  regions.forEach((rid, idx) => {
    const cur = prevOwners?.[rid] ?? INITIAL_SOLO_REGION_OWNERS[rid];
    if (cur === 'me' || activeIds.has(cur)) {
      next[rid] = cur;
    } else {
      next[rid] = active[idx % active.length].id;
    }
  });
  return next;
}

export const INITIAL_SOLO_REGION_OWNERS: Record<RegionId, string> = {
  chibi_heat: 'ai_chaewon',
  xiliang_gale: 'ai_karina',
  hanzhong_fog: 'ai_haerin',
  nanman_swamp: 'ai_sullyoon',
  youzhou_frost: 'ai_winter',
  guandu_wall: 'ai_yujin',
  jingzhou_rain: 'ai_wonyoung',
  luoyang_night: 'ai_iu',
};

function buildPowerBreakdown(total: number): PowerBreakdown {
  const generals = Math.round(total * 0.34);
  const equipmentAndGems = Math.round(total * 0.21);
  const codexAndBonds = Math.round(total * 0.14);
  const relics = Math.round(total * 0.11);
  const territory = Math.round(total * 0.08);
  const officeAndCitadel = Math.round(total * 0.07);
  const tactics = Math.max(0, total - generals - equipmentAndGems - codexAndBonds - relics - territory - officeAndCitadel);
  return {
    total,
    generals,
    equipmentAndGems,
    codexAndBonds,
    relics,
    officeAndCitadel,
    territory,
    tactics,
  };
}

export const SOLO_AI_MAX_IDLE_MINUTES = 480; // 최대 8시간 방치 누적 (유저 영지·주조소와 동일)
export const SOLO_AI_IDLE_MIN_PER_TICK = 30; // 호환용 상수
export const SOLO_AI_LIVE_INTERVAL_MS = 3000; // 3초마다 서서히 실시간 연속 성장 (쿨타임 없음)
export const TERRITORY_STAT_PCT_PER_REGION = 4; // 점령 권역 1곳당 공·체·방 +4% (유저·AI 공통)
export const AI_GROWTH_SPEED_PER_REGION = 0.12; // AI 점령 권역 1곳당 성장 속도 +12%

export function countOwnedRegionsById(owners?: Partial<Record<RegionId, string>>): Record<string, number> {
  const counts: Record<string, number> = {};
  if (!owners) return counts;
  for (const ownerId of Object.values(owners)) {
    if (!ownerId) continue;
    counts[ownerId] = (counts[ownerId] ?? 0) + 1;
  }
  return counts;
}

/** AI 현재 전투력에 맞춰 장수 등급(N~MR)·단계·관직·시련의 탑을 자연스럽게 승급 */
export function deriveAiProgression(power: number): {
  grade: GeneralGrade;
  step: StepLevel;
  transcendLv: number;
  officeRank: number;
  towerFloor: number;
} {
  let grade: GeneralGrade = 'N';
  let step: StepLevel = 1;
  if (power >= 280000) {
    grade = 'MR';
    step = power >= 400000 ? 3 : power >= 330000 ? 2 : 1;
  } else if (power >= 165000) {
    grade = 'LR';
    step = power >= 235000 ? 3 : power >= 195000 ? 2 : 1;
  } else if (power >= 95000) {
    grade = 'UR';
    step = power >= 135000 ? 3 : power >= 112000 ? 2 : 1;
  } else if (power >= 55000) {
    grade = 'SSR';
    step = power >= 80000 ? 3 : power >= 66000 ? 2 : 1;
  } else if (power >= 32000) {
    grade = 'SR';
    step = power >= 46000 ? 3 : power >= 38000 ? 2 : 1;
  } else if (power >= 19500) {
    grade = 'R';
    step = power >= 27000 ? 3 : power >= 23000 ? 2 : 1;
  } else {
    grade = 'N';
    step = power >= 17000 ? 3 : power >= 14500 ? 2 : 1;
  }

  const officeRank =
    power >= 1350000 ? 15 :
    power >= 920000 ? 14 :
    power >= 650000 ? 13 :
    power >= 460000 ? 12 :
    power >= 330000 ? 11 :
    power >= 240000 ? 10 :
    power >= 175000 ? 9 :
    power >= 130000 ? 8 :
    power >= 95000 ? 7 :
    power >= 70000 ? 6 :
    power >= 50000 ? 5 :
    power >= 36000 ? 4 :
    power >= 26000 ? 3 :
    power >= 19000 ? 2 :
    power >= 14000 ? 1 : 0;

  const transcendLv =
    grade === 'MR' && step === 3 && power >= 450000
      ? Math.min(24, Math.max(1, Math.floor(Math.log(power / 420000) / Math.log(1.16)) + 1))
      : 0;

  const towerFloor = Math.max(1, Math.floor(power / 2400));
  return { grade, step, transcendLv, officeRank, towerFloor };
}

export function getAiEnemyStatScale(officeRank: number, growthTick = 0): number {
  const base = 1.2 + Math.max(0, officeRank) * 0.35;
  const tickBonus = Math.max(0, growthTick) * 0.03;
  return Number((base + tickBonus).toFixed(2));
}

export function buildSoloAiProfiles(
  growthTick = 0,
  overrides: Record<string, AiRivalOverride> = {},
  aiCount = SOLO_AI_MAX_COUNT,
  regionOwners?: Partial<Record<RegionId, string>>
): RemotePlayerProfile[] {
  const activeSeeds = getActiveIdolSeeds(aiCount);
  const ownedCounts = countOwnedRegionsById(regionOwners);

  return activeSeeds.map((seed) => {
    const ov = overrides[seed.id];
    const rawPower = Math.max(seed.basePower, Math.round(seed.basePower + (ov?.powerDelta ?? 0)));
    const ownedCount = ownedCounts[seed.id] ?? 0;
    const territoryPowerMult = 1 + (ownedCount * TERRITORY_STAT_PCT_PER_REGION) / 100;
    const power = Math.round(rawPower * territoryPowerMult);
    const prog = deriveAiProgression(power);
    const pvpPoints = Math.max(850, Math.round(seed.basePvpPoints + (ov?.pvpPointsDelta ?? 0)));
    const deck: RemoteDeckUnit[] = seed.deckIds.map((masterId) => ({
      masterId,
      grade: prog.grade,
      step: prog.step,
      transcendLv: prog.transcendLv,
    }));

    return {
      id: seed.id,
      nickname: seed.nickname,
      styleTag: seed.styleTag,
      isBot: true,
      officeRank: prog.officeRank,
      power,
      powerBreakdown: buildPowerBreakdown(power),
      pvpPoints,
      pvpWins: seed.baseWins + Math.floor(Math.max(0, growthTick) / 2),
      pvpLosses: seed.baseLosses + Math.floor(Math.max(0, growthTick) / 4),
      towerFloor: Math.max(seed.baseTowerFloor, prog.towerFloor),
      deck,
      regionRecords: seed.initialRegion
        ? { [seed.initialRegion]: { risk: Math.min(10, Math.max(1, prog.officeRank)), rounds: Math.max(3, 9 - Math.floor(prog.officeRank / 2)), updatedAt: Date.now() } }
        : {},
      updatedAt: Date.now(),
    };
  });
}

export function buildSoloAiRaidEntries(
  growthTick = 0,
  overrides: Record<string, AiRivalOverride> = {},
  aiCount = SOLO_AI_MAX_COUNT
): RemoteRaidEntry[] {
  const activeSeeds = getActiveIdolSeeds(aiCount);
  return activeSeeds.map((seed) => {
    const ov = overrides[seed.id];
    const power = Math.max(seed.basePower, Math.round(seed.basePower + (ov?.powerDelta ?? 0)));
    const powerScaledBase = Math.round(seed.baseRaidDamage * (power / seed.basePower) * 0.85);
    const dmg = Math.max(seed.baseRaidDamage, powerScaledBase) + Math.round(ov?.raidDamage ?? 0) + Math.max(0, growthTick) * 120;
    return {
      userId: seed.id,
      nickname: seed.nickname,
      maxDamage: dmg,
      isBot: true,
    };
  }).sort((a, b) => b.maxDamage - a.maxDamage);
}

const FEED_TEMPLATES = [
  (name: string, tower: number, power: number) => `${name}님이 시련의 탑 ${tower}층을 돌파하며 전투력 ${power.toLocaleString()}에 도달했습니다!`,
  (name: string, _t: number, power: number) => `${name}님이 주력 장수 승급에 성공해 전투력이 ${power.toLocaleString()}까지 상승했습니다!`,
  (name: string, _t: number, power: number) => `${name}님이 영지 성채를 증축하며 전투력 ${power.toLocaleString()}을 기록했습니다!`,
  (name: string, _t: number, power: number) => `${name}님이 보옥 합성과 장비 강화를 마쳐 전투력 ${power.toLocaleString()}을 돌파했습니다!`,
  (name: string, _t: number, power: number) => `${name}님이 천하 신기를 강화하며 상위권 추격에 나섰습니다! (전투력 ${power.toLocaleString()})`,
];

/**
 * 실시간 연속 성장 엔진 (은근한 추격 보정 + 개성별 속도 + 랜덤 돌파 스파이크)
 */
export function stepSoloAiContinuous(params: {
  elapsedSec: number;
  myPower: number;
  overrides: Record<string, AiRivalOverride>;
  aiCount?: number;
  allowRandomFeed?: boolean;
  regionOwners?: Partial<Record<RegionId, string>>;
}): {
  nextOverrides: Record<string, AiRivalOverride>;
  feedText?: string;
} {
  const { elapsedSec, myPower, overrides, aiCount = SOLO_AI_MAX_COUNT, allowRandomFeed = false, regionOwners } = params;
  const activeSeeds = getActiveIdolSeeds(aiCount);
  const ownedCounts = countOwnedRegionsById(regionOwners);
  const nextOverrides: Record<string, AiRivalOverride> = { ...overrides };
  const safeMyPower = Math.max(12000, myPower);
  const dtMin = Math.max(0.01, elapsedSec / 60);

  let spotlightSeed: IdolAiSeed | null = null;
  let spotlightPower = 0;

  const minEff = safeMyPower * 0.93;
  const maxEff = safeMyPower * 1.05;

  for (const seed of activeSeeds) {
    const prev = nextOverrides[seed.id] ?? { pvpPointsDelta: 0, raidDamage: 0, powerDelta: 0 };
    const curPower = Math.max(seed.basePower, seed.basePower + (prev.powerDelta ?? 0));
    const ownedCount = ownedCounts[seed.id] ?? 0;
    const territoryPowerMult = 1 + (ownedCount * TERRITORY_STAT_PCT_PER_REGION) / 100;
    const curEffectivePower = curPower * territoryPowerMult;

    // 전체 인원 고정 순위 없이 매 틱 플레이어 전투력의 93% ~ 105% 사이로 랜덤 배치
    const randomTargetEff = safeMyPower * (0.93 + Math.random() * 0.12);
    let nextEff = curEffectivePower;
    let isBreakthrough = false;

    if (curEffectivePower < minEff) {
      const catchRate = elapsedSec <= 10 ? 0.28 + Math.random() * 0.24 : 1.0;
      nextEff = curEffectivePower + (randomTargetEff - curEffectivePower) * catchRate;
      if (elapsedSec <= 10 && minEff - curEffectivePower > safeMyPower * 0.06 && Math.random() < 0.08) {
        isBreakthrough = true;
      }
    } else if (curEffectivePower > maxEff) {
      const pullRate = elapsedSec <= 10 ? 0.35 + Math.random() * 0.2 : 1.0;
      nextEff = curEffectivePower + (randomTargetEff - curEffectivePower) * pullRate;
    } else {
      const shuffleRate = elapsedSec <= 10 ? 0.2 + Math.random() * 0.2 : 0.75;
      nextEff = curEffectivePower + (randomTargetEff - curEffectivePower) * shuffleRate;
      nextEff = Math.max(minEff, Math.min(maxEff, nextEff));
    }

    const nextRawPower = Math.max(seed.basePower, Math.round(nextEff / territoryPowerMult));
    const gain = nextRawPower - curPower;
    const nextPower = nextRawPower;

    // 비무 점수와 레이드 데미지도 서서히 자연스럽게 변동
    const pvpShift =
      elapsedSec <= 10
        ? (Math.random() < 0.08 ? (Math.random() < 0.62 ? 2 : -1) : 0)
        : Math.round((Math.random() * 1.4 - 0.3) * dtMin);
    const raidAdd = Math.max(0, Math.round(Math.max(0, gain) * (0.28 + Math.random() * 0.14)));

    nextOverrides[seed.id] = {
      pvpPointsDelta: prev.pvpPointsDelta + pvpShift,
      raidDamage: prev.raidDamage + raidAdd,
      powerDelta: nextRawPower - seed.basePower,
    };

    if (isBreakthrough && !spotlightSeed) {
      spotlightSeed = seed;
      spotlightPower = nextPower;
    }
  }

  let feedText: string | undefined;
  if (allowRandomFeed) {
    if (spotlightSeed) {
      const prog = deriveAiProgression(spotlightPower);
      feedText = `⚡ ${spotlightSeed.nickname}님이 돌파에 성공해 전투력 ${spotlightPower.toLocaleString()} (${prog.grade})을 달성했습니다!`;
    } else if (Math.random() < 0.04) {
      const picked = activeSeeds[Math.floor(Math.random() * activeSeeds.length)];
      const curP = picked.basePower + (nextOverrides[picked.id]?.powerDelta ?? 0);
      const prog = deriveAiProgression(curP);
      const tpl = FEED_TEMPLATES[Math.floor(Math.random() * FEED_TEMPLATES.length)];
      feedText = tpl(picked.nickname, prog.towerFloor, Math.round(curP));
    }
  }

  return { nextOverrides, feedText };
}

/** 수동 'AI 턴 진행' 또는 비무/공성 완료 시 소폭 진행 */
export function generateSoloAiTickUpdate(
  _growthTick: number,
  overrides: Record<string, AiRivalOverride>,
  aiCount = SOLO_AI_MAX_COUNT,
  myPower = 15000
): {
  nextOverrides: Record<string, AiRivalOverride>;
  feedText: string;
} {
  const res = stepSoloAiContinuous({
    elapsedSec: 90,
    myPower,
    overrides,
    aiCount,
    allowRandomFeed: false,
  });
  const activeSeeds = getActiveIdolSeeds(aiCount);
  const picked = activeSeeds[Math.floor(Math.random() * activeSeeds.length)];
  const curP = picked.basePower + (res.nextOverrides[picked.id]?.powerDelta ?? 0);
  const prog = deriveAiProgression(curP);
  const tpl = FEED_TEMPLATES[Math.floor(Math.random() * FEED_TEMPLATES.length)];
  return {
    nextOverrides: res.nextOverrides,
    feedText: tpl(picked.nickname, prog.towerFloor, Math.round(curP)),
  };
}

export const DUNGEON_MAX_TIER = 40;

export function getDungeonEnemyStatScale(tier: number): number {
  const t = Math.max(1, Math.min(DUNGEON_MAX_TIER, Math.round(tier)));
  const early = [1.0, 1.8, 2.8, 4.5, 6.8, 9.5, 13.5, 19.0, 27.0, 38.0];
  if (t <= 10) return early[t - 1];
  if (t <= 20) return Number((38.0 * Math.pow(1.38, t - 10)).toFixed(1));
  if (t <= 30) return Number((949.0 * Math.pow(1.36, t - 20)).toFixed(1));
  return Number((20590.0 * Math.pow(1.35, t - 30)).toFixed(1));
}

export function getTowerEnemyStatScale(floor: number): number {
  const f = Math.max(1, Math.round(floor));
  let scale = 1.0;
  if (f <= 10) scale = 1.0 + (f - 1) * 0.12;
  else if (f <= 30) scale = 2.08 + (f - 10) * 0.15;
  else if (f <= 50) scale = 5.08 + (f - 30) * 0.20;
  else if (f <= 54) scale = 9.08 + (f - 50) * 0.25;
  else if (f <= 79) scale = 7.8 + (f - 55) * 0.24;
  else if (f <= 120) scale = 10.5 + (f - 80) * 0.65;
  else if (f <= 200) scale = 36.5 * Math.pow(1.032, f - 120);
  else scale = 453.0 * Math.pow(1.036, Math.min(200, f - 200));
  return Number(scale.toFixed(2));
}

const REGION_SHORT_KR: Record<RegionId, string> = {
  chibi_heat: '적벽',
  xiliang_gale: '서량',
  hanzhong_fog: '한중',
  nanman_swamp: '남만',
  youzhou_frost: '유주',
  guandu_wall: '관도',
  jingzhou_rain: '형주',
  luoyang_night: '낙양',
};

/** AI끼리 및 플레이어 영토를 실시간으로 뺏고 뺏기는 땅따먹기 시뮬레이션 */
export function simulateSoloTerritorySkirmish(params: {
  owners: Record<RegionId, string>;
  aiProfiles: RemotePlayerProfile[];
  myPower: number;
  allowAttackPlayer: boolean;
}): {
  nextOwners: Record<RegionId, string>;
  eventText?: string;
  alertToast?: string;
} {
  const { owners, aiProfiles, myPower, allowAttackPlayer } = params;
  if (aiProfiles.length === 0) return { nextOwners: owners };

  const allRegions = Object.keys(REGION_SHORT_KR) as RegionId[];
  const myRegions = allRegions.filter((r) => owners[r] === 'me');
  const aiRegions = allRegions.filter((r) => owners[r] !== 'me');
  const nextOwners: Record<RegionId, string> = { ...owners };

  // 1) 플레이어 영토 재침공 (자동 판정 경로 — 방치/수동 턴 진행 시 사용)
  if (allowAttackPlayer && myRegions.length > 0 && Math.random() < 0.35) {
    const targetRegion = myRegions[Math.floor(Math.random() * myRegions.length)];
    const challenger = aiProfiles[Math.floor(Math.random() * aiProfiles.length)];
    const regName = REGION_SHORT_KR[targetRegion];
    const aiRoll = challenger.power * (0.9 + Math.random() * 0.45);
    if (aiRoll > myPower) {
      nextOwners[targetRegion] = challenger.id;
      const msg = `🚨 [영토 피습!] ${challenger.nickname}님이 내 [${regName}] 영토를 탈환했습니다! (AI 점령 버프 상승 · 다시 빼앗으세요!)`;
      return { nextOwners, eventText: msg, alertToast: msg };
    } else {
      const msg = `🛡️ [영토 방어] ${challenger.nickname}님이 내 [${regName}]을(를) 노렸으나 수비에 성공했습니다!`;
      return { nextOwners, eventText: msg };
    }
  }

  // 2) AI끼리 영토 쟁탈전 (활성 AI가 2명 이상일 때, 40% 확률)
  if (aiProfiles.length >= 2 && aiRegions.length > 0 && Math.random() < 0.4) {
    const targetRegion = aiRegions[Math.floor(Math.random() * aiRegions.length)];
    const defenderId = owners[targetRegion];
    const defender = aiProfiles.find((p) => p.id === defenderId);
    const challengers = aiProfiles.filter((p) => p.id !== defenderId);
    if (challengers.length > 0) {
      const challenger = challengers[Math.floor(Math.random() * challengers.length)];
      const defPower = defender?.power ?? 10000;
      const winProb = challenger.power >= defPower ? 0.7 : 0.38;
      if (Math.random() < winProb) {
        nextOwners[targetRegion] = challenger.id;
        const regName = REGION_SHORT_KR[targetRegion];
        const msg = `⚔️ [영토 쟁탈] ${challenger.nickname}님이 ${defender?.nickname ?? '상대'}님의 [${regName}]을(를) 함락해 새 태수에 올랐습니다!`;
        return { nextOwners, eventText: msg };
      }
    }
  }

  return { nextOwners };
}

/** 접속 중 플레이어 영토에 무작위 AI가 침공을 걸어오는 긴급 방어전 이벤트 생성 */
export function rollPendingPlayerInvasion(params: {
  owners: Record<RegionId, string>;
  aiProfiles: RemotePlayerProfile[];
}): { regionId: RegionId; attacker: RemotePlayerProfile } | null {
  const { owners, aiProfiles } = params;
  if (aiProfiles.length === 0) return null;
  const allRegions = Object.keys(REGION_SHORT_KR) as RegionId[];
  const myRegions = allRegions.filter((r) => owners[r] === 'me');
  if (myRegions.length === 0) return null;
  if (Math.random() >= 0.35) return null;
  const regionId = myRegions[Math.floor(Math.random() * myRegions.length)];
  const attacker = aiProfiles[Math.floor(Math.random() * aiProfiles.length)];
  return { regionId, attacker };
}

export function getRegionShortKr(regionId: RegionId): string {
  return REGION_SHORT_KR[regionId] ?? regionId;
}
