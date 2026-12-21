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
    basePower: 128500,
    basePvpPoints: 1680,
    baseWins: 42,
    baseLosses: 4,
    baseTowerFloor: 58,
    baseRaidDamage: 64200,
    deckIds: ['gen_lubu', 'gen_zhugeliang', 'gen_guanyu', 'gen_huatuo', 'gen_diaochan'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'luoyang_night',
  },
  {
    id: 'ai_karina',
    nickname: '카리나',
    styleTag: '질풍 속공 · 후열 절단',
    baseOfficeRank: 9,
    basePower: 126200,
    basePvpPoints: 1665,
    baseWins: 40,
    baseLosses: 5,
    baseTowerFloor: 56,
    baseRaidDamage: 62800,
    deckIds: ['gen_machao', 'gen_zhaoyun', 'gen_zhangliao', 'gen_ganning', 'gen_diaochan'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'xiliang_gale',
  },
  {
    id: 'ai_wonyoung',
    nickname: '장원영',
    styleTag: '성광 도원 · 철벽 밸런스',
    baseOfficeRank: 9,
    basePower: 124400,
    basePvpPoints: 1650,
    baseWins: 39,
    baseLosses: 5,
    baseTowerFloor: 55,
    baseRaidDamage: 61500,
    deckIds: ['gen_liubei', 'gen_guanyu', 'gen_zhangfei', 'gen_zhaoyun', 'gen_daqiao'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'jingzhou_rain',
  },
  {
    id: 'ai_winter',
    nickname: '윈터',
    styleTag: '빙결 책사 · 광역 제어',
    baseOfficeRank: 9,
    basePower: 122800,
    basePvpPoints: 1635,
    baseWins: 38,
    baseLosses: 6,
    baseTowerFloor: 54,
    baseRaidDamage: 60100,
    deckIds: ['gen_guojia', 'gen_simayi', 'gen_zhouyu', 'gen_xunyu', 'gen_caoren'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'youzhou_frost',
  },
  {
    id: 'ai_yujin',
    nickname: '안유진',
    styleTag: '철벽 반사 · 수성 탱커',
    baseOfficeRank: 9,
    basePower: 120900,
    basePvpPoints: 1620,
    baseWins: 37,
    baseLosses: 6,
    baseTowerFloor: 53,
    baseRaidDamage: 58900,
    deckIds: ['gen_caocao', 'gen_dianwei', 'gen_xuchu', 'gen_xiahoudun', 'gen_xunyu'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'guandu_wall',
  },
  {
    id: 'ai_chaewon',
    nickname: '김채원',
    styleTag: '적벽 화공 · 지속 폭딜',
    baseOfficeRank: 9,
    basePower: 119200,
    basePvpPoints: 1605,
    baseWins: 36,
    baseLosses: 6,
    baseTowerFloor: 52,
    baseRaidDamage: 57600,
    deckIds: ['gen_zhouyu', 'gen_luxun', 'gen_huanggai', 'gen_pangtong', 'gen_lusu'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'chibi_heat',
  },
  {
    id: 'ai_haerin',
    nickname: '해린',
    styleTag: '암습 기습 · 치명 저격',
    baseOfficeRank: 8,
    basePower: 117500,
    basePvpPoints: 1590,
    baseWins: 35,
    baseLosses: 7,
    baseTowerFloor: 51,
    baseRaidDamage: 56400,
    deckIds: ['gen_ganning', 'gen_jiangwei', 'gen_dengai', 'gen_xiahouyuan', 'gen_xushu'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'hanzhong_fog',
  },
  {
    id: 'ai_sullyoon',
    nickname: '설윤',
    styleTag: '남만 독기 · 변칙 저주',
    baseOfficeRank: 8,
    basePower: 115800,
    basePvpPoints: 1575,
    baseWins: 34,
    baseLosses: 7,
    baseTowerFloor: 50,
    baseRaidDamage: 55200,
    deckIds: ['gen_zuoci', 'gen_jiaxu', 'gen_menghuo', 'gen_zhurong', 'gen_nanhua'],
    baseGrade: 'UR',
    baseStep: 3,
    initialRegion: 'nanman_swamp',
  },
  {
    id: 'ai_minji',
    nickname: '민지',
    styleTag: '의리 호위 · 철벽 방진',
    baseOfficeRank: 8,
    basePower: 114100,
    basePvpPoints: 1560,
    baseWins: 33,
    baseLosses: 7,
    baseTowerFloor: 49,
    baseRaidDamage: 54000,
    deckIds: ['gen_liubei', 'gen_zhaoyun', 'gen_wangping', 'gen_xusheng', 'gen_feiyi'],
    baseGrade: 'UR',
    baseStep: 2,
  },
  {
    id: 'ai_hanni',
    nickname: '하니',
    styleTag: '풍류 연격 · 치명타 폭딜',
    baseOfficeRank: 8,
    basePower: 112600,
    basePvpPoints: 1545,
    baseWins: 32,
    baseLosses: 8,
    baseTowerFloor: 48,
    baseRaidDamage: 52800,
    deckIds: ['gen_sunce', 'gen_taishici', 'gen_sunshangxiang', 'gen_xiaoqiao', 'gen_lingtong'],
    baseGrade: 'UR',
    baseStep: 2,
  },
  {
    id: 'ai_kazuha',
    nickname: '카즈하',
    styleTag: '광기 흡혈 · 맹장 돌격',
    baseOfficeRank: 8,
    basePower: 111000,
    basePvpPoints: 1530,
    baseWins: 31,
    baseLosses: 8,
    baseTowerFloor: 47,
    baseRaidDamage: 51600,
    deckIds: ['gen_weiyan', 'gen_zhanghe', 'gen_yanliang', 'gen_wenchou', 'gen_wenyang'],
    baseGrade: 'UR',
    baseStep: 2,
  },
  {
    id: 'ai_miyeon',
    nickname: '미연',
    styleTag: '강동 정예 · 반격 수호',
    baseOfficeRank: 8,
    basePower: 109500,
    basePvpPoints: 1515,
    baseWins: 30,
    baseLosses: 8,
    baseTowerFloor: 46,
    baseRaidDamage: 50400,
    deckIds: ['gen_sunquan', 'gen_chengpu', 'gen_zhoutai', 'gen_mizhu', 'gen_jianyong'],
    baseGrade: 'UR',
    baseStep: 2,
  }];

export const SOLO_AI_MIN_COUNT = 1;
export const SOLO_AI_MAX_COUNT = IDOL_AI_SEEDS.length;

/** 선택한 인원 수(1~12명)에 맞춰 최상위~초반 라이벌을 균형 있게 선발 */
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
export const SOLO_AI_IDLE_MIN_PER_TICK = 30; // 오프라인 30분당 1성장 (8시간 최대 16단계)
export const SOLO_AI_LIVE_INTERVAL_MS = 120000; // 접속 중 2분마다 AI 자동 진행

export function getAiEnemyStatScale(officeRank: number, growthTick = 0): number {
  const base = 2.2 + Math.max(0, officeRank) * 0.28;
  const tickBonus = Math.max(0, growthTick) * 0.04;
  return Number((base + tickBonus).toFixed(2));
}

export function buildSoloAiProfiles(
  growthTick = 0,
  overrides: Record<string, AiRivalOverride> = {},
  aiCount = SOLO_AI_MAX_COUNT
): RemotePlayerProfile[] {
  const growthMult = 1 + Math.max(0, growthTick) * 0.025;
  const activeSeeds = getActiveIdolSeeds(aiCount);

  return activeSeeds.map((seed) => {
    const ov = overrides[seed.id];
    const power = Math.round(seed.basePower * growthMult) + (ov?.powerDelta ?? 0);
    const pvpPoints = Math.max(850, seed.basePvpPoints + (ov?.pvpPointsDelta ?? 0));
    const towerFloor = seed.baseTowerFloor + Math.floor(growthTick / 3);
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

  const raidAdd = Math.round((3200 + rivalB.baseOfficeRank * 1100) * (0.85 + Math.random() * 0.3));
  const powerAdd = Math.round(1200 + Math.random() * 1800);
  nextOverrides[rivalA.id] = {
    pvpPointsDelta: prevA.pvpPointsDelta + (Math.random() < 0.65 ? 12 : -6),
    raidDamage: prevA.raidDamage,
    powerDelta: (prevA.powerDelta ?? 0) + powerAdd,
  };
  nextOverrides[rivalB.id] = {
    pvpPointsDelta: prevB.pvpPointsDelta,
    raidDamage: prevB.raidDamage + raidAdd,
    powerDelta: (prevB.powerDelta ?? 0) + Math.round(powerAdd * 0.6),
  };

  const tpl = FEED_TEMPLATES[Math.floor(Math.random() * FEED_TEMPLATES.length)];
  const tower = rivalA.baseTowerFloor + Math.floor((growthTick + 1) / 3);
  const feedText =
    Math.random() < 0.35
      ? `${rivalB.nickname}님이 솔로 레이드 보스에게 ${raidAdd.toLocaleString()} 추가 피해를 입혔습니다!`
      : tpl(rivalA.nickname, tower);

  return { nextOverrides, feedText };
}


export const DUNGEON_MAX_TIER = 10;

export function getDungeonEnemyStatScale(tier: number): number {
  const table = [1.0, 1.8, 2.8, 4.5, 6.8, 9.2, 11.5, 11.5, 14.5, 16.5];
  const idx = Math.max(0, Math.min(table.length - 1, Math.round(tier) - 1));
  return table[idx];
}

export function getTowerEnemyStatScale(floor: number): number {
  const f = Math.max(1, Math.round(floor));
  let scale = 1.0;
  if (f <= 10) scale = 1.0 + (f - 1) * 0.12;
  else if (f <= 30) scale = 2.08 + (f - 10) * 0.15;
  else if (f <= 50) scale = 5.08 + (f - 30) * 0.20;
  else if (f <= 54) scale = 9.08 + (f - 50) * 0.25;
  else if (f <= 79) scale = 7.8 + (f - 55) * 0.24;
  else scale = 10.5 + (f - 80) * 0.32;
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

  // 1) 플레이어 영토 재침공 (접속 중일 때만, 22% 확률)
  if (allowAttackPlayer && myRegions.length > 0 && Math.random() < 0.22) {
    const targetRegion = myRegions[Math.floor(Math.random() * myRegions.length)];
    const challenger = aiProfiles[Math.floor(Math.random() * aiProfiles.length)];
    const regName = REGION_SHORT_KR[targetRegion];
    const aiRoll = challenger.power * (0.85 + Math.random() * 0.35);
    if (aiRoll > myPower) {
      nextOwners[targetRegion] = challenger.id;
      const msg = `🚨 [영토 피습!] ${challenger.nickname}님이 내 [${regName}] 영토를 탈환했습니다! 다시 빼앗으세요!`;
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
