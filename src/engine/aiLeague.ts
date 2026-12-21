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
}

interface IdolAiSeed {
  id: string;
  nickname: string;
  styleTag: string;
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

export const IDOL_AI_SEEDS: IdolAiSeed[] = [
  {
    id: 'ai_iu',
    nickname: '아이유',
    styleTag: '천하패왕 · 완성형 올스타',
    baseOfficeRank: 9,
    basePower: 118500,
    basePvpPoints: 1680,
    baseWins: 42,
    baseLosses: 3,
    baseTowerFloor: 49,
    baseRaidDamage: 58400,
    deckIds: ['gen_lubu', 'gen_zhugeliang', 'gen_guanyu', 'gen_huatuo', 'gen_diaochan'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'luoyang_night',
  },
  {
    id: 'ai_karina',
    nickname: '카리나',
    styleTag: '질풍 속공 · 후열 절단',
    baseOfficeRank: 8,
    basePower: 91200,
    basePvpPoints: 1560,
    baseWins: 35,
    baseLosses: 5,
    baseTowerFloor: 41,
    baseRaidDamage: 46800,
    deckIds: ['gen_machao', 'gen_zhaoyun', 'gen_zhangliao', 'gen_ganning', 'gen_diaochan'],
    baseGrade: 'UR',
    baseStep: 2,
    initialRegion: 'xiliang_gale',
  },
  {
    id: 'ai_wonyoung',
    nickname: '장원영',
    styleTag: '성광 도원 · 철벽 밸런스',
    baseOfficeRank: 7,
    basePower: 71400,
    basePvpPoints: 1470,
    baseWins: 29,
    baseLosses: 6,
    baseTowerFloor: 33,
    baseRaidDamage: 39200,
    deckIds: ['gen_liubei', 'gen_guanyu', 'gen_zhangfei', 'gen_zhaoyun', 'gen_daqiao'],
    baseGrade: 'SSR',
    baseStep: 3,
    initialRegion: 'jingzhou_rain',
  },
  {
    id: 'ai_winter',
    nickname: '윈터',
    styleTag: '빙결 책사 · 광역 제어',
    baseOfficeRank: 6,
    basePower: 54800,
    basePvpPoints: 1390,
    baseWins: 24,
    baseLosses: 7,
    baseTowerFloor: 26,
    baseRaidDamage: 33100,
    deckIds: ['gen_guojia', 'gen_simayi', 'gen_zhouyu', 'gen_xunyu', 'gen_caoren'],
    baseGrade: 'SSR',
    baseStep: 2,
    initialRegion: 'youzhou_frost',
  },
  {
    id: 'ai_yujin',
    nickname: '안유진',
    styleTag: '철벽 반사 · 수성 탱커',
    baseOfficeRank: 5,
    basePower: 41200,
    basePvpPoints: 1310,
    baseWins: 19,
    baseLosses: 7,
    baseTowerFloor: 20,
    baseRaidDamage: 27400,
    deckIds: ['gen_caocao', 'gen_dianwei', 'gen_xuchu', 'gen_xiahoudun', 'gen_xunyu'],
    baseGrade: 'SSR',
    baseStep: 1,
    initialRegion: 'guandu_wall',
  },
  {
    id: 'ai_chaewon',
    nickname: '김채원',
    styleTag: '적벽 화공 · 지속 폭딜',
    baseOfficeRank: 4,
    basePower: 31600,
    basePvpPoints: 1245,
    baseWins: 15,
    baseLosses: 6,
    baseTowerFloor: 15,
    baseRaidDamage: 22600,
    deckIds: ['gen_zhouyu', 'gen_luxun', 'gen_huanggai', 'gen_pangtong', 'gen_lusu'],
    baseGrade: 'SR',
    baseStep: 3,
    initialRegion: 'chibi_heat',
  },
  {
    id: 'ai_haerin',
    nickname: '해린',
    styleTag: '암습 기습 · 치명 저격',
    baseOfficeRank: 3,
    basePower: 24500,
    basePvpPoints: 1185,
    baseWins: 12,
    baseLosses: 6,
    baseTowerFloor: 11,
    baseRaidDamage: 18500,
    deckIds: ['gen_ganning', 'gen_jiangwei', 'gen_dengai', 'gen_xiahouyuan', 'gen_xushu'],
    baseGrade: 'SR',
    baseStep: 2,
    initialRegion: 'hanzhong_fog',
  },
  {
    id: 'ai_sullyoon',
    nickname: '설윤',
    styleTag: '남만 독기 · 변칙 저주',
    baseOfficeRank: 3,
    basePower: 21200,
    basePvpPoints: 1140,
    baseWins: 10,
    baseLosses: 6,
    baseTowerFloor: 9,
    baseRaidDamage: 15800,
    deckIds: ['gen_zuoci', 'gen_jiaxu', 'gen_menghuo', 'gen_zhurong', 'gen_nanhua'],
    baseGrade: 'SR',
    baseStep: 1,
    initialRegion: 'nanman_swamp',
  },
  {
    id: 'ai_minji',
    nickname: '민지',
    styleTag: '의리 호위 · 안정 방진',
    baseOfficeRank: 2,
    basePower: 16800,
    basePvpPoints: 1095,
    baseWins: 8,
    baseLosses: 5,
    baseTowerFloor: 7,
    baseRaidDamage: 12400,
    deckIds: ['gen_liubei', 'gen_zhaoyun', 'gen_wangping', 'gen_xusheng', 'gen_feiyi'],
    baseGrade: 'R',
    baseStep: 3,
  },
  {
    id: 'ai_hanni',
    nickname: '하니',
    styleTag: '풍류 연격 · 치명타 덱',
    baseOfficeRank: 2,
    basePower: 14600,
    basePvpPoints: 1060,
    baseWins: 6,
    baseLosses: 4,
    baseTowerFloor: 5,
    baseRaidDamage: 10200,
    deckIds: ['gen_sunce', 'gen_taishici', 'gen_sunshangxiang', 'gen_xiaoqiao', 'gen_lingtong'],
    baseGrade: 'R',
    baseStep: 2,
  },
  {
    id: 'ai_kazuha',
    nickname: '카즈하',
    styleTag: '광기 흡혈 · 맹장 돌격',
    baseOfficeRank: 1,
    basePower: 12100,
    basePvpPoints: 1030,
    baseWins: 4,
    baseLosses: 3,
    baseTowerFloor: 4,
    baseRaidDamage: 8400,
    deckIds: ['gen_weiyan', 'gen_zhanghe', 'gen_yanliang', 'gen_wenchou', 'gen_wenyang'],
    baseGrade: 'R',
    baseStep: 2,
  },
  {
    id: 'ai_miyeon',
    nickname: '미연',
    styleTag: '초반 입문 · 강동 수호',
    baseOfficeRank: 1,
    basePower: 9800,
    basePvpPoints: 995,
    baseWins: 2,
    baseLosses: 2,
    baseTowerFloor: 2,
    baseRaidDamage: 6500,
    deckIds: ['gen_sunquan', 'gen_chengpu', 'gen_zhoutai', 'gen_mizhu', 'gen_jianyong'],
    baseGrade: 'R',
    baseStep: 1,
  },
];

export const SOLO_AI_MIN_COUNT = 1;
export const SOLO_AI_MAX_COUNT = IDOL_AI_SEEDS.length;

/** 선택한 인원 수(1~12명)에 맞춰 최상위~초반 라이벌을 균형 있게 선발 */
export function getActiveIdolSeeds(count = SOLO_AI_MAX_COUNT): IdolAiSeed[] {
  const n = Math.max(SOLO_AI_MIN_COUNT, Math.min(IDOL_AI_SEEDS.length, Math.round(count)));
  if (n >= IDOL_AI_SEEDS.length) return IDOL_AI_SEEDS;
  if (n === 1) return [IDOL_AI_SEEDS[IDOL_AI_SEEDS.length - 1]]; // 1명일 때는 입문 라이벌(미연)부터 무제한 성장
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
export const SOLO_AI_IDLE_MIN_PER_TICK = 30; // 오프라인 30분당 1성장 (8시간 최대 16단계)
export const SOLO_AI_LIVE_INTERVAL_MS = 120000; // 접속 중 2분마다 AI 자동 진행

export function getAiEnemyStatScale(officeRank: number, growthTick = 0): number {
  const base = 1.0 + Math.max(0, officeRank) * 0.19;
  const tickBonus = Math.max(0, growthTick) * 0.015;
  return Number((base + tickBonus).toFixed(2));
}

export function buildSoloAiProfiles(
  growthTick = 0,
  overrides: Record<string, AiRivalOverride> = {},
  aiCount = SOLO_AI_MAX_COUNT
): RemotePlayerProfile[] {
  const growthMult = 1 + Math.max(0, growthTick) * 0.018;
  const activeSeeds = getActiveIdolSeeds(aiCount);

  return activeSeeds.map((seed) => {
    const ov = overrides[seed.id];
    const power = Math.round(seed.basePower * growthMult);
    const pvpPoints = Math.max(850, seed.basePvpPoints + (ov?.pvpPointsDelta ?? 0));
    const towerFloor = Math.min(50, seed.baseTowerFloor + Math.floor(growthTick / 5));
    const deck: RemoteDeckUnit[] = seed.deckIds.map((masterId) => ({
      masterId,
      grade: seed.baseGrade,
      step: seed.baseStep,
    }));

    return {
      id: seed.id,
      nickname: seed.nickname,
      styleTag: seed.styleTag,
      isBot: true,
      officeRank: seed.baseOfficeRank,
      power,
      powerBreakdown: buildPowerBreakdown(power),
      pvpPoints,
      pvpWins: seed.baseWins + Math.floor(growthTick / 2),
      pvpLosses: seed.baseLosses + Math.floor(growthTick / 4),
      towerFloor,
      deck,
      regionRecords: seed.initialRegion
        ? { [seed.initialRegion]: { risk: Math.min(10, seed.baseOfficeRank), rounds: Math.max(3, 9 - Math.floor(seed.baseOfficeRank / 2)), updatedAt: Date.now() } }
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
  const growthMult = 1 + Math.max(0, growthTick) * 0.02;
  const activeSeeds = getActiveIdolSeeds(aiCount);
  return activeSeeds.map((seed) => {
    const ov = overrides[seed.id];
    const dmg = Math.round(seed.baseRaidDamage * growthMult) + (ov?.raidDamage ?? 0);
    return {
      userId: seed.id,
      nickname: seed.nickname,
      maxDamage: dmg,
      isBot: true,
    };
  }).sort((a, b) => b.maxDamage - a.maxDamage);
}

const FEED_TEMPLATES = [
  (name: string, tower: number) => `${name}님이 시련의 탑 ${tower}층을 돌파하며 전투력을 끌어올렸습니다!`,
  (name: string) => `${name}님이 천하 영웅 소환에서 [SSR] 핵심 장수를 영입했습니다!`,
  (name: string) => `${name}님이 영지 성채를 증축해 생산력을 크게 높였습니다!`,
  (name: string) => `${name}님이 4급 보옥 합성에 성공해 전투력이 급상승했습니다!`,
  (name: string) => `${name}님이 천하 신기를 강화하며 비무 상위권을 노리고 있습니다!`,
];

export function generateSoloAiTickUpdate(
  growthTick: number,
  overrides: Record<string, AiRivalOverride>,
  aiCount = SOLO_AI_MAX_COUNT
): {
  nextOverrides: Record<string, AiRivalOverride>;
  feedText: string;
} {
  const nextOverrides: Record<string, AiRivalOverride> = { ...overrides };
  const activeSeeds = getActiveIdolSeeds(aiCount);
  const idxA = Math.floor(Math.random() * activeSeeds.length);
  const idxB =
    activeSeeds.length > 1
      ? (idxA + 1 + Math.floor(Math.random() * (activeSeeds.length - 1))) % activeSeeds.length
      : 0;

  const rivalA = activeSeeds[idxA];
  const rivalB = activeSeeds[idxB];

  const prevA = nextOverrides[rivalA.id] ?? { pvpPointsDelta: 0, raidDamage: 0 };
  const prevB = nextOverrides[rivalB.id] ?? { pvpPointsDelta: 0, raidDamage: 0 };

  const raidAdd = Math.round((2500 + rivalB.baseOfficeRank * 950) * (0.85 + Math.random() * 0.3));
  nextOverrides[rivalA.id] = {
    pvpPointsDelta: prevA.pvpPointsDelta + (Math.random() < 0.65 ? 8 : -4),
    raidDamage: prevA.raidDamage,
  };
  nextOverrides[rivalB.id] = {
    pvpPointsDelta: prevB.pvpPointsDelta,
    raidDamage: prevB.raidDamage + raidAdd,
  };

  const tpl = FEED_TEMPLATES[Math.floor(Math.random() * FEED_TEMPLATES.length)];
  const tower = Math.min(50, rivalA.baseTowerFloor + Math.floor((growthTick + 1) / 4));
  const feedText =
    Math.random() < 0.35
      ? `${rivalB.nickname}님이 솔로 레이드 보스에게 ${raidAdd.toLocaleString()} 추가 피해를 입혔습니다!`
      : tpl(rivalA.nickname, tower);

  return { nextOverrides, feedText };
}
