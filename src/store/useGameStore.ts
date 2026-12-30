import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import generalsRaw from '../data/generals.json';
import itemsRaw from '../data/items.json';
import nodesRaw from '../data/nodes.json';
import type {
  BeastId,
  CitadelBuildingKey,
  CitadelState,
  DailyMissionId,
  DailyQuestState,
  DispatchSlot,
  DungeonId,
  GemTier,
  GemType,
  GeneralGrade,
  InfiniteTacticKey,
  InfiniteTacticsState,
  GeneralMaster,
  ItemGrade,
  ItemMaster,
  NodeMaster,
  PendingInvasion,
  PlayMode,
  PowerBreakdown,
  RegionEnv,
  RegionId,
  RegionRecord,
  RelicId,
  RemoteDeckUnit,
  RemotePlayerProfile,
  RemoteRaidEntry,
  StepLevel,
  SummonResultEntry,
  TacticKey,
  TacticsState,
  TerritoriesMap,
  TerritoryBuildingType,
  TreasureExpedition,
  TreasureMapTier,
  UserGem,
  UserGeneral,
  UserItem,
  WorldDifficulty,
} from '../types/game';
import { createBattleState, type BattleState, type DecreeId, type UnitSetupInput } from '../engine/battleEngine';
import { calculateRiskLevel, createItemInstance, getNodeEnemyGrade, getWorldDifficultyMeta, rollBattleRewards, WORLD_DIFFICULTY_MAX, rollGachaGrade, rollTavernGrade, type BattleDropResult } from '../engine/dropSystem';
import {
  convertOverflowShardsToUniversal,
  dismantleItems,
  GACHA_COST_ONE,
  GACHA_COST_TEN,
  GACHA_PITY_LIMIT,
  GENERAL_GRADES,
  ITEM_GRADES,
  mergeGeneralAcquisition,
  promoteGeneralGrade,
  promoteItemGrade,
  rerollItemSubstat,
  TAVERN_COST,
  transplantSubstat,
  upgradeGeneralStep,
  upgradeItemStep,
  type PlayerResources,
} from '../engine/upgradeSystem';
import {
  CITADEL_META,
  computeAutoEquipParty,
  computeBestPartyAndPositions,
  DAILY_MISSIONS,
  getPendingMintGold,
  getTodayDateKey,
  TACTIC_MAX_LV,
  TACTIC_RESET_GOLD,
  TACTICS_META,
} from '../engine/progressionSystem';
import {
  computeAccountBuffs,
  computePowerBreakdown,
  GEM_CRAFT_DUST_COST,
  GEM_TIER_NAME,
  GEM_TYPE_META,
  getGemPowerScore,
  getOfficeMeta,
  getRelicUpgradeCost,
  HISTORICAL_BONDS,
  OFFICE_RANKS,
  RELICS_META,
  SPECIAL_DUNGEONS,
} from '../engine/powerSystem';
import {
  BUILDING_META_MAP,
  computeTerritoryEffects,
  createInitialTerritories,
  getPendingTerritoryYield,
  getRegionClearedCount,
  getSpecialtyUpgradeCost,
  getUnlockedTerritorySlots,
  REGION_SPECIALTIES,
} from '../engine/territorySystem';
import {
  buildSoloAiProfiles,
  buildSoloAiRaidEntries,
  generateSoloAiTickUpdate,
  DUNGEON_MAX_TIER,
  getDungeonEnemyStatScale,
  getTowerEnemyStatScale,
  INITIAL_SOLO_REGION_OWNERS,
  simulateSoloTerritorySkirmish,
  getRegionShortKr,
  reconcileSoloRegionOwners,
  rollPendingPlayerInvasion,
  SOLO_AI_LIVE_INTERVAL_MS,
  SOLO_AI_MAX_COUNT,
  SOLO_AI_MIN_COUNT,
  SOLO_AI_MAX_IDLE_MINUTES,
  stepSoloAiContinuous,
  TERRITORY_STAT_PCT_PER_REGION,
  type AiRivalOverride,
} from '../engine/aiLeague';
import {
  EXCLUSIVE_RELIC_MAX_LV,
  getExclusiveRelicName,
  getExclusiveUpgradeCost,
} from '../engine/exclusiveSystem';
import {
  ACHIEVEMENT_MAP,
  computeAchievementBuffs,
  countSoloOwned,
} from '../engine/achievementSystem';
import {
  BEAST_MAP,
  BEAST_MAX_LV,
  computeBeastAccountBonus,
  EXPEDITION_PARTY_SIZE,
  FORGE_COST_ONE,
  FORGE_COST_TEN,
  forgeRandomEquipBatch,
  getBeastUpgradeCost,
  getWaveClearRewards,
  getWaveEnemyStatScale,
  MAX_EXPEDITION_SLOTS,
  rollExpeditionItemGrade,
  TREASURE_MAP_META,
  WORLD_BOSS_MILESTONES,
} from '../engine/extraContentSystem';
import {
  clampTranscendLv,
  TRANSCEND_MAX_LV,
  transcendGeneral,
  transcendItem,
} from '../engine/transcendSystem';
import {
  computeEndgameTerritoryAndCitadelBonus,
  computeInfiniteTacticsBonus,
  DEFAULT_INFINITE_TACTICS,
  EXTENDED_CITADEL_MAX_LV,
  EXTENDED_DEFENSE_MAX_LV,
  EXTENDED_TERRITORY_BUILDING_MAX_LV,
  EXTENDED_TERRITORY_SPECIALTY_MAX_LV,
  getExtendedCitadelCost,
  getExtendedSpecialtyCost,
  getExtendedTerritorySlotCost,
  getInfiniteTacticCost,
  INFINITE_TACTICS_META,
} from '../engine/endgamePackSystem';
import {
  fetchAllColleagueProfiles,
  fetchRaidLeaderboard,
  fetchRecentActivityFeed,
  pushActivityFeed,
  syncRaidDamage,
  syncUserSnapshot,
} from '../lib/multiplayer';

export const GENERALS = generalsRaw as GeneralMaster[];
export const ITEMS = itemsRaw as ItemMaster[];
export const REGIONS = nodesRaw.regions as RegionEnv[];
export const NODES = nodesRaw.nodes as NodeMaster[];

export const GENERAL_MAP = Object.fromEntries(GENERALS.map((g) => [g.id, g]));
export const ITEM_MAP = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n]));

export type GameTab = 'map' | 'battle' | 'codex' | 'relics' | 'summon' | 'roster' | 'social';

export interface ActivityFeedItem {
  id: string;
  text: string;
  clap: number;
  jealous: number;
}

function createInitialRandomGenerals(): UserGeneral[] {
  const pool = [...GENERALS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 5).map((m, idx) => ({
    uid: `ug_init_${idx + 1}_${m.id}`,
    masterId: m.id,
    grade: 'N',
    step: 1,
    shards: 0,
    equippedItems: {},
  }));
}

const INITIAL_GENERALS: UserGeneral[] = createInitialRandomGenerals();

const INITIAL_ITEMS: UserItem[] = [
  createItemInstance(ITEM_MAP['wp_vet_halberd'], 'RARE', 8),
  createItemInstance(ITEM_MAP['hr_gale_redhare'], 'COMMON', 5),
  createItemInstance(ITEM_MAP['ar_iron_shield'], 'COMMON', 5),
  createItemInstance(ITEM_MAP['tr_iron_seal'], 'COMMON', 5),
  createItemInstance(ITEM_MAP['wp_flame_fan'], 'COMMON', 5),
];

const INITIAL_GEMS: UserGem[] = [
  { uid: 'gem_init_1', type: 'atk', tier: 1 },
  { uid: 'gem_init_2', type: 'hp', tier: 1 },
];

const INITIAL_RELICS: Record<RelicId, number> = {
  imperial_seal: 1,
  azure_dragon: 0,
  vermilion_bird: 0,
  black_tortoise: 0,
  white_tiger: 0,
  taiping_scroll: 0,
};

const PRACTICE_BOTS: RemotePlayerProfile[] = [
  {
    id: 'bot_1',
    nickname: '연습·선봉군',
    isBot: true,
    officeRank: 1,
    power: 12400,
    powerBreakdown: { total: 12400, generals: 6200, equipmentAndGems: 2400, codexAndBonds: 1500, relics: 900, officeAndCitadel: 980, territory: 400, tactics: 420 },
    pvpPoints: 1020,
    pvpWins: 2,
    pvpLosses: 1,
    towerFloor: 4,
    deck: [
      { masterId: 'gen_zhangfei', grade: 'R', step: 2 },
      { masterId: 'gen_panfeng', grade: 'R', step: 1 },
      { masterId: 'gen_machao', grade: 'R', step: 2 },
      { masterId: 'gen_ganning', grade: 'R', step: 1 },
      { masterId: 'gen_diaochan', grade: 'R', step: 1 },
    ],
    regionRecords: { chibi_heat: { risk: 1, rounds: 7, updatedAt: Date.now() - 86400000 } },
    updatedAt: Date.now(),
  },
  {
    id: 'bot_2',
    nickname: '연습·책사군',
    isBot: true,
    officeRank: 3,
    power: 21500,
    powerBreakdown: { total: 21500, generals: 9400, equipmentAndGems: 4300, codexAndBonds: 2900, relics: 1800, officeAndCitadel: 1840, territory: 1450, tactics: 1260 },
    pvpPoints: 1120,
    pvpWins: 5,
    pvpLosses: 2,
    towerFloor: 9,
    deck: [
      { masterId: 'gen_caoren', grade: 'SR', step: 2 },
      { masterId: 'gen_xiahoudun', grade: 'SR', step: 1 },
      { masterId: 'gen_zhouyu', grade: 'SR', step: 2 },
      { masterId: 'gen_zhugeliang', grade: 'SR', step: 2 },
      { masterId: 'gen_huatuo', grade: 'SR', step: 1 },
    ],
    regionRecords: { guandu_wall: { risk: 2, rounds: 6, updatedAt: Date.now() - 86400000 } },
    updatedAt: Date.now(),
  },
  {
    id: 'bot_3',
    nickname: '연습·무쌍군',
    isBot: true,
    officeRank: 5,
    power: 36800,
    powerBreakdown: { total: 36800, generals: 14500, equipmentAndGems: 7600, codexAndBonds: 5400, relics: 4100, officeAndCitadel: 3100, territory: 3200, tactics: 2100 },
    pvpPoints: 1260,
    pvpWins: 9,
    pvpLosses: 2,
    towerFloor: 15,
    deck: [
      { masterId: 'gen_dianwei', grade: 'SSR', step: 2 },
      { masterId: 'gen_guanyu', grade: 'SR', step: 3 },
      { masterId: 'gen_lubu', grade: 'SSR', step: 2 },
      { masterId: 'gen_zhaoyun', grade: 'SR', step: 3 },
      { masterId: 'gen_liubei', grade: 'SR', step: 2 },
    ],
    regionRecords: { luoyang_night: { risk: 4, rounds: 5, updatedAt: Date.now() - 86400000 } },
    updatedAt: Date.now(),
  },
];

function createFreshDailyQuest(): DailyQuestState {
  return {
    dateKey: getTodayDateKey(),
    progress: { win_battles: 0, upgrade_item: 0, pvp_duel: 0 },
    claimed: { win_battles: false, upgrade_item: false, pvp_duel: false },
  };
}

const GEM_TYPES: GemType[] = ['atk', 'hp', 'def', 'spd', 'crit'];
const randomGemType = (): GemType => GEM_TYPES[Math.floor(Math.random() * GEM_TYPES.length)];

interface GameStore {
  userId?: string;
  nickname: string;
  authMode: 'local' | 'supabase';
  playMode: PlayMode;
  activeTab: GameTab;
  bossKeyMode: boolean;
  gamePaused: boolean;
  pausedAt: number | null;
  autoFarm: boolean;
  autoTower: boolean;
  autoWave: boolean;
  // v9.29 신수 · 대장간 · 장판파 웨이브 · 마신 여포 · 보물 원정대
  beastStones: number;
  beasts: Partial<Record<BeastId, number>>;
  equippedBeastId: BeastId | null;
  forgePity: number;
  lastForgedItems: UserItem[] | null;
  waveBest: number;
  activeWaveNumber: number;
  worldBossBestDmg: number;
  claimedWorldBossMilestones: string[];
  treasureMaps: Record<TreasureMapTier, number>;
  expeditions: TreasureExpedition[];
  infiniteTactics: InfiniteTacticsState;
  clearedDungeonMaxTier: Record<DungeonId, number>;
  pendingInvasion: PendingInvasion | null;
  defenseWins: number;
  soloVsRecord: Record<string, { wins: number; losses: number }>;
  claimedAchievementIds: string[];
  equippedTitleId: string | null;
  selectedNodeId: string;
  unlockedNodeIds: string[];
  clearedNodeIds: string[];
  worldDifficulty: WorldDifficulty;
  unlockedWorldDifficulty: WorldDifficulty;
  difficultyUnlockedNodes: Record<WorldDifficulty, string[]>;
  difficultyClearedNodes: Record<WorldDifficulty, string[]>;
  selectedDecrees: DecreeId[];
  resources: PlayerResources;
  generals: UserGeneral[];
  partyUids: string[];
  items: UserItem[];
  dispatches: DispatchSlot[];
  activeBattle: BattleState | null;
  battleMode: 'node' | 'raid' | 'pvp' | 'tower' | 'dungeon' | 'siege' | 'defense' | 'wave' | 'world_boss';
  activeSiegeRegion: RegionId | null;
  activeDungeon: { id: DungeonId; tier: number } | null;
  lastDrop: BattleDropResult | null;
  toast: string | null;
  powerDelta: { amount: number; id: number } | null;

  // v8 5대 성장 파이프라인 상태
  discoveredItemIds: string[];
  claimedBondIds: string[];
  gems: UserGem[];
  equippedGemUids: string[];
  relicLevels: Record<RelicId, number>;
  officeRank: number;
  citadel: CitadelState;
  tactics: TacticsState;
  dailyQuests: DailyQuestState;
  towerFloor: number;
  territories: TerritoriesMap;
  lastTerritoryClaimAt: number;

  // 실서버 경쟁
  pvpPoints: number;
  pvpWins: number;
  pvpLosses: number;
  activePvpTarget: RemotePlayerProfile | null;
  regionRecords: Partial<Record<RegionId, RegionRecord>>;
  remotePlayers: RemotePlayerProfile[];
  remoteRaidEntries: RemoteRaidEntry[];
  raidStage: number;
  raidMaxHp: number;
  myRaidBestDamage: number;
  feed: ActivityFeedItem[];

  // AI 솔로 모드 (여자 아이돌 가상 플레이어 리그 & 8대 권역 직접 땅따먹기)
  soloPvpPoints: number;
  soloPvpWins: number;
  soloPvpLosses: number;
  soloRaidStage: number;
  soloRaidMaxHp: number;
  soloMyRaidBestDamage: number;
  soloFeed: ActivityFeedItem[];
  soloRegionOwners: Record<RegionId, string>;
  soloAiCount: number;
  soloAiGrowthTick: number;
  soloAiLastTickAt: number;
  soloAiOverrides: Record<string, AiRivalOverride>;

  // 소환
  pityCount: number;
  lastSummonResults: SummonResultEntry[] | null;
  summonHistory: SummonResultEntry[];

  // 기본 액션
  setAuthUser: (userId: string | undefined, nickname: string, mode: 'local' | 'supabase') => void;
  setActiveTab: (tab: GameTab) => void;
  setPlayMode: (mode: PlayMode) => void;
  setSoloAiCount: (count: number) => void;
  advanceSoloAiLeague: () => void;
  tickSoloAiLive: () => void;
  syncSoloAiIdleProgress: () => void;
  resetSoloRegionOwners: () => void;
  resetSoloLeagueAll: () => void;
  resetModeSave: (targetMode: PlayMode) => void;
  toggleBossKey: () => void;
  toggleGamePause: () => void;
  toggleAutoFarm: () => void;
  toggleAutoTower: () => void;
  toggleAutoWave: () => void;
  unlockOrUpgradeBeast: (id: BeastId) => void;
  equipBeast: (id: BeastId | null) => void;
  forgeRandomItems: (count: 1 | 10) => void;
  clearForgedResults: () => void;
  startWaveBattle: (startWave?: number) => void;
  startWorldBossBattle: () => void;
  claimAllWorldBossMilestones: () => void;
  startTreasureExpedition: (tier: TreasureMapTier) => void;
  autoDispatchExpeditions: () => void;
  claimAllExpeditions: () => void;
  setSelectedNode: (nodeId: string) => void;
  setWorldDifficulty: (diff: WorldDifficulty) => void;
  toggleDecree: (decree: DecreeId) => void;
  clearToast: () => void;
  clearPowerDelta: () => void;
  clearSummonResults: () => void;
  pushExternalFeed: (text: string) => void;

  // 전투력 내역서 & 서버 동기화
  getPowerBreakdown: () => PowerBreakdown;
  syncMyProfileToServer: () => Promise<void>;
  refreshServerLeaderboard: () => Promise<void>;

  // v8 파이프라인 액션 (도감 인연 · 보옥 · 신기 · 관직 · 4대 던전 · 내정 · 병법)
  claimAllBondRewards: () => void;
  craftGem: () => void;
  craftAllGems: () => void;
  synthesizeGems: (type: GemType, tier: GemTier) => void;
  synthesizeAllGems: () => void;
  fullAutoGems: () => void;
  toggleEquipGem: (uid: string) => void;
  autoEquipGems: () => void;
  upgradeRelic: (id: RelicId) => void;
  promoteOfficeRank: () => void;
  upgradeCitadelBuilding: (key: CitadelBuildingKey) => void;
  claimMintGold: () => void;
  upgradeTactic: (key: TacticKey) => void;
  upgradeInfiniteTactic: (key: InfiniteTacticKey, times?: number) => void;
  autoTrainInfiniteTactics: () => void;
  resetTactics: () => void;
  claimDailyQuest: (id: DailyMissionId) => void;

  // v9 8대 영지 개발 액션
  buildTerritorySlot: (regionId: RegionId, slotIdx: number, buildingType: TerritoryBuildingType) => void;
  upgradeTerritorySlot: (regionId: RegionId, slotIdx: number) => void;
  demolishTerritorySlot: (regionId: RegionId, slotIdx: number) => void;
  upgradeRegionSpecialty: (regionId: RegionId) => void;
  assignTerritorySteward: (regionId: RegionId, generalUid: string) => void;
  unassignTerritorySteward: (regionId: RegionId) => void;
  autoAssignStewards: () => void;
  claimAllTerritoryYields: (governorRegionIds: RegionId[]) => void;
  upgradeRegionDefense: (regionId: RegionId) => void;

  // 원클릭 자동 세팅 & 수동 교체
  autoOptimizeParty: () => void;
  autoEquipParty: () => void;
  autoOptimizeAll: () => void;
  swapPartySlot: (idxA: number, idxB: number) => void;
  unequipItem: (itemUid: string) => void;

  // 전투
  startNodeBattle: () => void;
  startDungeonBattle: (dungeonId: DungeonId, tier: number) => void;
  startTowerBattle: () => void;
  startRaidBattle: () => void;
  startPvpBattle: (target: RemotePlayerProfile) => void;
  startSoloSiegeBattle: (regionId: RegionId) => void;
  startDefenseBattle: () => void;
  autoResolveInvasion: () => void;
  sweepDungeon: (dungeonId: DungeonId, tier: number, times?: number) => void;
  setActiveBattle: (b: BattleState | null) => void;
  finishBattle: (finalState: BattleState) => void;

  // 뽑기 · 객잔 · 파견
  doSummonGenerals: (count: 1 | 10) => void;
  tavernRecruit: (nodeId: string) => void;
  assignDispatch: (nodeId: string, generalUid: string) => void;
  claimDispatch: (nodeId: string) => void;

  // 장수 · 장비 육성
  doUpgradeGeneralStep: (uid: string) => void;
  doPromoteGeneral: (uid: string, branchId?: string) => void;
  doTranscendGeneral: (uid: string) => void;
  doConvertOverflowShards: (uid: string) => void;
  doFullAutoGeneralUpgrade: () => void;
  togglePartyMember: (uid: string) => void;
  doEquipItem: (generalUid: string, itemUid: string) => void;
  doUpgradeItemStep: (itemUid: string) => void;
  doPromoteItem: (itemUid: string) => void;
  doTranscendItem: (itemUid: string) => void;
  doTransplant: (targetUid: string, donorUid: string, tIdx: number, dIdx: number) => void;
  doRerollSubstat: (itemUid: string, subIdx: number) => void;
  doDismantleAllCommon: () => void;
  doDismantleByMaxGrade: (maxGrade: 'COMMON' | 'RARE' | 'EPIC') => void;
  doFullAutoEquipUpgrade: () => void;
  doUpgradeExclusiveRelic: (generalUid: string) => void;
  claimAchievement: (achievementId: string) => void;
  equipTitle: (achievementId: string | null) => void;
  reactFeed: (id: string, kind: 'clap' | 'jealous') => void;
}

const STORAGE_ACTIVE_KEY = 'samguk-web-v9';
const STORAGE_BOOT_KEY = 'samguk-web-v9-boot';
const STORAGE_LEGACY_BOOT_MODE_KEY = 'samguk-web-v9-boot-mode';
const STORAGE_ACC_PREFIX = 'samguk-web-v9-acc-';
const getLegacyModeSlotKey = (mode: PlayMode) => `samguk-web-v9-slot-${mode}`;

interface BootSlotPayload {
  playMode: PlayMode;
  userId?: string;
  nickname?: string;
  authMode?: 'local' | 'supabase';
}

export function normalizeAccountKey(nickname?: string): string {
  const trimmed = (nickname ?? '').trim().toLowerCase();
  if (!trimmed || trimmed === '신흥군주') return 'guest';
  return trimmed;
}

export function getAccountSlotKey(mode: PlayMode, nickname?: string): string {
  return `${STORAGE_ACC_PREFIX}${mode}-${encodeURIComponent(normalizeAccountKey(nickname))}`;
}

export function hasLocalAccountSlot(mode: PlayMode, nickname?: string): boolean {
  try {
    return Boolean(localStorage.getItem(getAccountSlotKey(mode, nickname)));
  } catch {
    return false;
  }
}

export function backupActiveToAccountSlot(mode: PlayMode, nickname?: string): void {
  try {
    const activeRaw = localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (!activeRaw) return;
    localStorage.setItem(getAccountSlotKey(mode, nickname), activeRaw);
    localStorage.setItem(getLegacyModeSlotKey(mode), activeRaw);
  } catch {
    // ignore storage errors
  }
}

export function listSavedAccountNicknames(mode: PlayMode): string[] {
  const result: string[] = [];
  const prefix = `${STORAGE_ACC_PREFIX}${mode}-`;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(prefix)) continue;
      const raw = localStorage.getItem(k);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const nick = typeof parsed?.state?.nickname === 'string' ? parsed.state.nickname.trim() : '';
        if (nick && nick !== '신흥군주' && !result.includes(nick)) {
          result.push(nick);
        }
      } catch {
        // ignore broken slot
      }
    }
  } catch {
    // ignore storage errors
  }
  return result;
}

function consumeBootPayload(): BootSlotPayload {
  try {
    const raw = localStorage.getItem(STORAGE_BOOT_KEY);
    if (raw) {
      localStorage.removeItem(STORAGE_BOOT_KEY);
      const parsed = JSON.parse(raw) as Partial<BootSlotPayload>;
      const pm: PlayMode = parsed.playMode === 'solo' ? 'solo' : 'multi';
      return {
        playMode: pm,
        userId: parsed.userId,
        nickname: parsed.nickname,
        authMode: parsed.authMode === 'supabase' ? 'supabase' : 'local',
      };
    }
    const legacy = localStorage.getItem(STORAGE_LEGACY_BOOT_MODE_KEY);
    if (legacy === 'solo' || legacy === 'multi') {
      localStorage.removeItem(STORAGE_LEGACY_BOOT_MODE_KEY);
      return { playMode: legacy };
    }
  } catch {
    // ignore storage errors
  }
  return { playMode: 'multi' };
}

function patchStoredAuthAndMode(
  raw: string,
  patch: { playMode?: PlayMode; userId?: string; nickname?: string; authMode?: 'local' | 'supabase' }
): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.state) {
      if (patch.playMode !== undefined) parsed.state.playMode = patch.playMode;
      if (patch.userId !== undefined) parsed.state.userId = patch.userId;
      if (patch.nickname !== undefined) parsed.state.nickname = patch.nickname;
      if (patch.authMode !== undefined) parsed.state.authMode = patch.authMode;
      return JSON.stringify(parsed);
    }
  } catch {
    // keep raw
  }
  return raw;
}

const INITIAL_BOOT_PAYLOAD = consumeBootPayload();

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      const getSoloOwnedRegionCount = () => {
        const s = get();
        if ((s.playMode ?? 'multi') !== 'solo') return 0;
        const owners = s.soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS;
        return Object.values(owners).filter((v) => v === 'me').length;
      };

      const computeCurrentPower = () => {
        const s = get();
        const terr = computeTerritoryEffects({
          territories: s.territories,
          clearedNodeIds: s.clearedNodeIds,
          nodes: NODES,
          regions: REGIONS,
          generals: s.generals,
          generalMap: GENERAL_MAP,
        });
        const base = computePowerBreakdown({
          partyUids: s.partyUids,
          generals: s.generals,
          items: s.items,
          discoveredItemIds: s.discoveredItemIds,
          equippedGemUids: s.equippedGemUids,
          gems: s.gems,
          relicLevels: s.relicLevels,
          officeRank: s.officeRank,
          citadel: s.citadel,
          tactics: s.tactics,
          territoryPower: terr.power,
          generalMap: GENERAL_MAP,
          itemMap: ITEM_MAP,
        });
        const ownedCount = getSoloOwnedRegionCount();
        const exBonus = s.generals
          .filter((g) => s.partyUids.includes(g.uid))
          .reduce((acc, g) => acc + (g.exclusiveLv ?? 0) * 650, 0);
        const achBuffs = computeAchievementBuffs(s.claimedAchievementIds ?? []);
        const achPct = (achBuffs.atkPct ?? 0) + (achBuffs.hpPct ?? 0) + (achBuffs.defPct ?? 0);
        const achPower = Math.round((base.total * achPct) / 220);
        const beastBonus = computeBeastAccountBonus(s.beasts ?? {});
        const infTac = computeInfiniteTacticsBonus(s.infiniteTactics);
        const endTerr = computeEndgameTerritoryAndCitadelBonus({ territories: s.territories, citadel: s.citadel });
        const conquestBonus = ownedCount > 0 ? Math.round((base.total * ownedCount * TERRITORY_STAT_PCT_PER_REGION) / 100) : 0;
        const extraSum = conquestBonus + exBonus + achPower + beastBonus.power + infTac.power + endTerr.territoryExtraPower + endTerr.citadelExtraPower;
        if (extraSum <= 0) return base;
        return {
          ...base,
          generals: base.generals + exBonus,
          territory: base.territory + conquestBonus + endTerr.territoryExtraPower,
          relics: base.relics + beastBonus.power,
          officeAndCitadel: base.officeAndCitadel + achPower + endTerr.citadelExtraPower,
          tactics: base.tactics + infTac.power,
          total: base.total + extraSum,
        };
      };

      const notifyPowerGain = (beforePower: number) => {
        const afterPower = computeCurrentPower().total;
        const diff = afterPower - beforePower;
        if (diff > 0) {
          set({ powerDelta: { amount: diff, id: Date.now() } });
        }
      };

      const getMyAccountBuffs = () => {
        const s = get();
        const terr = computeTerritoryEffects({
          territories: s.territories,
          clearedNodeIds: s.clearedNodeIds,
          nodes: NODES,
          regions: REGIONS,
          generals: s.generals,
          generalMap: GENERAL_MAP,
        });
        const buffs = computeAccountBuffs({
          generals: s.generals,
          discoveredItemIds: s.discoveredItemIds,
          equippedGemUids: s.equippedGemUids,
          gems: s.gems,
          relicLevels: s.relicLevels,
          officeRank: s.officeRank,
          territoryBuffs: terr.buffs,
        }).buffs;
        const ownedCount = getSoloOwnedRegionCount();
        const pct = ownedCount * TERRITORY_STAT_PCT_PER_REGION;
        const ach = computeAchievementBuffs(s.claimedAchievementIds ?? []);
        const beastBuffs = computeBeastAccountBonus(s.beasts ?? {}).buffs;
        const infBuffs = computeInfiniteTacticsBonus(s.infiniteTactics).buffs;
        const endBuffs = computeEndgameTerritoryAndCitadelBonus({ territories: s.territories, citadel: s.citadel }).buffs;
        return {
          ...buffs,
          atkPct: buffs.atkPct + pct + (ach.atkPct ?? 0) + (beastBuffs.atkPct ?? 0) + (infBuffs.atkPct ?? 0) + (endBuffs.atkPct ?? 0),
          hpPct: buffs.hpPct + pct + (ach.hpPct ?? 0) + (beastBuffs.hpPct ?? 0) + (infBuffs.hpPct ?? 0) + (endBuffs.hpPct ?? 0),
          defPct: buffs.defPct + pct + (ach.defPct ?? 0) + (beastBuffs.defPct ?? 0) + (infBuffs.defPct ?? 0) + (endBuffs.defPct ?? 0),
          flatSpd: buffs.flatSpd + (beastBuffs.flatSpd ?? 0),
          flatCritRate: buffs.flatCritRate + (ach.flatCritRate ?? 0),
          flatCritDmg: buffs.flatCritDmg + (ach.flatCritDmg ?? 0) + (beastBuffs.flatCritDmg ?? 0) + (infBuffs.flatCritDmg ?? 0),
        };
      };

      const getActiveBeastParam = () => {
        const s = get();
        const id = s.equippedBeastId;
        if (!id) return undefined;
        const lv = (s.beasts ?? {})[id] ?? 0;
        return lv > 0 ? { id, level: lv } : undefined;
      };

      const buildAllyInputs = (): UnitSetupInput[] => {
        const { partyUids, generals, items } = get();
        return partyUids
          .map((uid) => generals.find((g) => g.uid === uid))
          .filter((g): g is UserGeneral => Boolean(g))
          .map((g) => {
            const eq = Object.values(g.equippedItems)
              .map((iUid) => items.find((i) => i.uid === iUid))
              .filter((i): i is UserItem => Boolean(i))
              .map((instance) => ({ instance, master: ITEM_MAP[instance.masterId] }));
            return {
              uid: g.uid,
              master: GENERAL_MAP[g.masterId],
              grade: g.grade,
              step: g.step,
              srBranchId: g.srBranchId,
              urBranchId: g.urBranchId,
              lrBranchId: g.lrBranchId,
              mrBranchId: g.mrBranchId,
              transcendLv: g.transcendLv ?? 0,
              exclusiveLv: g.exclusiveLv ?? 0,
              equippedItems: eq,
            };
          });
      };

      const buildMyDeckSnapshot = (): RemoteDeckUnit[] => {
        const { partyUids, generals } = get();
        return partyUids
          .map((uid) => generals.find((g) => g.uid === uid))
          .filter((g): g is UserGeneral => Boolean(g))
          .map((g) => ({
            masterId: g.masterId,
            grade: g.grade,
            step: g.step,
            srBranchId: g.srBranchId,
            urBranchId: g.urBranchId,
            lrBranchId: g.lrBranchId,
            mrBranchId: g.mrBranchId,
            transcendLv: g.transcendLv ?? 0,
          }));
      };

      const bumpDaily = (id: DailyMissionId, delta = 1) => {
        const cur = get().dailyQuests;
        const today = getTodayDateKey();
        const base = cur.dateKey === today ? cur : createFreshDailyQuest();
        set({
          dailyQuests: {
            ...base,
            progress: { ...base.progress, [id]: base.progress[id] + delta },
          },
        });
      };

      return {
        userId: INITIAL_BOOT_PAYLOAD.userId,
        nickname: INITIAL_BOOT_PAYLOAD.nickname ?? '신흥군주',
        authMode: INITIAL_BOOT_PAYLOAD.authMode ?? 'local',
        playMode: INITIAL_BOOT_PAYLOAD.playMode,
        activeTab: 'map',
        bossKeyMode: false,
        gamePaused: false,
        pausedAt: null,
        autoFarm: false,
        autoTower: false,
        autoWave: true,
        beastStones: 30,
        beasts: {},
        equippedBeastId: null,
        forgePity: 0,
        lastForgedItems: null,
        waveBest: 0,
        activeWaveNumber: 1,
        worldBossBestDmg: 0,
        claimedWorldBossMilestones: [],
        treasureMaps: { common: 3, rare: 1, mythic: 0 },
        expeditions: [],
        infiniteTactics: { ...DEFAULT_INFINITE_TACTICS },
        clearedDungeonMaxTier: { gold_convoy: 0, gem_mine: 0, ancient_ruins: 0, tactics_academy: 0 },
        pendingInvasion: null,
        defenseWins: 0,
        soloVsRecord: {},
        claimedAchievementIds: [],
        equippedTitleId: null,
        selectedNodeId: 'chibi_1',
        unlockedNodeIds: ['chibi_1'],
        clearedNodeIds: [],
        worldDifficulty: 1,
        unlockedWorldDifficulty: 1,
        difficultyUnlockedNodes: { 1: ['chibi_1'], 2: ['chibi_1'], 3: ['chibi_1'], 4: ['chibi_1'], 5: ['chibi_1'], 6: ['chibi_1'], 7: ['chibi_1'], 8: ['chibi_1'], 9: ['chibi_1'], 10: ['chibi_1'] },
        difficultyClearedNodes: { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [], 8: [], 9: [], 10: [] },
        selectedDecrees: [],
        resources: {
          gold: 20000,
          enhanceStone: 60,
          promoteStone: 18,
          reforgeStone: 12,
          universalShards: 10,
          tacticsPoints: 3,
          gemDust: 45,
          relicShards: 25,
          wood: 300,
          iron: 200,
        },
        generals: INITIAL_GENERALS,
        partyUids: INITIAL_GENERALS.map((g) => g.uid),
        items: INITIAL_ITEMS,
        dispatches: [],
        activeBattle: null,
        battleMode: 'node',
        activeSiegeRegion: null,
        activeDungeon: null,
        lastDrop: null,
        toast: null,
        powerDelta: null,

        discoveredItemIds: Array.from(new Set(INITIAL_ITEMS.map((i) => i.masterId))),
        claimedBondIds: [],
        gems: INITIAL_GEMS,
        equippedGemUids: ['gem_init_1'],
        relicLevels: INITIAL_RELICS,
        officeRank: 0,
        citadel: { mintLv: 1, barracksLv: 1, forgeLv: 1, warRoomLv: 1, lastMintClaimAt: Date.now() },
        tactics: { galeLv: 0, ironLv: 0, flameLv: 0 },
        dailyQuests: createFreshDailyQuest(),
        towerFloor: 1,
        territories: createInitialTerritories(),
        lastTerritoryClaimAt: Date.now(),

        pvpPoints: 1000,
        pvpWins: 0,
        pvpLosses: 0,
        activePvpTarget: null,
        regionRecords: {},
        remotePlayers: PRACTICE_BOTS,
        remoteRaidEntries: [
          { userId: 'bot_1', nickname: '연습·선봉군', maxDamage: 18500, isBot: true },
          { userId: 'bot_2', nickname: '연습·책사군', maxDamage: 26400, isBot: true },
        ],
        raidStage: 1,
        raidMaxHp: 100000,
        myRaidBestDamage: 0,
        feed: [
          { id: 'f1', text: 'v9 오픈! 8대 권역 영지 점령 & 개발 (목재·철광 자원, 성채 승격, 지역 특화 건물, 내정관 임명) 개시!', clap: 1, jealous: 0 },
        ],
        soloPvpPoints: 1000,
        soloPvpWins: 0,
        soloPvpLosses: 0,
        soloRaidStage: 1,
        soloRaidMaxHp: 120000,
        soloMyRaidBestDamage: 0,
        soloFeed: [
          { id: 'sf1', text: 'AI 솔로 리그 개막! 아이유·카리나·장원영·윈터 등 12명의 라이벌과 8대 권역 땅따먹기를 겨루세요!', clap: 1, jealous: 0 },
          { id: 'sf2', text: '아이유님이 [낙양] 대성채를 수비하며 솔로 비무 1위(1,680점)를 지키고 있습니다.', clap: 0, jealous: 0 },
        ],
        soloRegionOwners: { ...INITIAL_SOLO_REGION_OWNERS },
        soloAiCount: SOLO_AI_MAX_COUNT,
        soloAiGrowthTick: 0,
        soloAiLastTickAt: Date.now(),
        soloAiOverrides: {},
        pityCount: 0,
        lastSummonResults: null,
        summonHistory: [],

        setAuthUser: (userId, nickname, mode) => {
          const curState = get();
          const curPlayMode: PlayMode = curState.playMode ?? 'multi';
          const curKey = normalizeAccountKey(curState.nickname);
          const nextKey = normalizeAccountKey(nickname);

          // 1) 같은 아이디로 재접속하거나, 게스트('신흥군주')가 저장 슬롯 없는 새 아이디로 처음 연동하는 경우
          if (curKey === nextKey || (curKey === 'guest' && !curState.userId && !hasLocalAccountSlot(curPlayMode, nickname))) {
            set({ userId, nickname, authMode: mode, toast: `${nickname}님으로 접속되었습니다.` });
            setTimeout(() => backupActiveToAccountSlot(curPlayMode, nickname), 50);
            void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
            return;
          }

          // 2) 다른 아이디로 전환: 현재 아이디 세이브를 전용 슬롯에 백업 후, 새 아이디 슬롯 불러오기 (없으면 1단계 신규 시작)
          try {
            backupActiveToAccountSlot(curPlayMode, curState.nickname);
            const targetKey = getAccountSlotKey(curPlayMode, nickname);
            const targetRaw = localStorage.getItem(targetKey);
            if (targetRaw) {
              const patched = patchStoredAuthAndMode(targetRaw, {
                playMode: curPlayMode,
                userId,
                nickname,
                authMode: mode,
              });
              localStorage.setItem(STORAGE_ACTIVE_KEY, patched);
            } else {
              localStorage.removeItem(STORAGE_ACTIVE_KEY);
              const payload: BootSlotPayload = {
                playMode: curPlayMode,
                userId,
                nickname,
                authMode: mode,
              };
              localStorage.setItem(STORAGE_BOOT_KEY, JSON.stringify(payload));
            }
          } catch {
            set({ userId, nickname, authMode: mode, toast: `${nickname}님으로 접속되었습니다.` });
            return;
          }
          window.location.reload();
        },
        setActiveTab: (tab) => set({ activeTab: tab }),
        setPlayMode: (mode) => {
          const curState = get();
          const currentMode: PlayMode = curState.playMode ?? 'multi';
          if (mode === currentMode) return;
          try {
            backupActiveToAccountSlot(currentMode, curState.nickname);
            const targetRaw =
              localStorage.getItem(getAccountSlotKey(mode, curState.nickname)) ??
              localStorage.getItem(getLegacyModeSlotKey(mode));
            if (targetRaw) {
              const patched = patchStoredAuthAndMode(targetRaw, { playMode: mode });
              localStorage.setItem(STORAGE_ACTIVE_KEY, patched);
            } else {
              localStorage.removeItem(STORAGE_ACTIVE_KEY);
              const payload: BootSlotPayload = {
                playMode: mode,
                userId: curState.userId,
                nickname: curState.nickname,
                authMode: curState.authMode,
              };
              localStorage.setItem(STORAGE_BOOT_KEY, JSON.stringify(payload));
            }
          } catch {
            set({ playMode: mode });
            return;
          }
          window.location.reload();
        },
        resetModeSave: (targetMode) => {
          const curState = get();
          const currentMode: PlayMode = curState.playMode ?? 'multi';
          try {
            localStorage.removeItem(getAccountSlotKey(targetMode, curState.nickname));
            localStorage.removeItem(getLegacyModeSlotKey(targetMode));
            if (targetMode === currentMode) {
              localStorage.removeItem(STORAGE_ACTIVE_KEY);
              const payload: BootSlotPayload = {
                playMode: targetMode,
                userId: curState.userId,
                nickname: curState.nickname,
                authMode: curState.authMode,
              };
              localStorage.setItem(STORAGE_BOOT_KEY, JSON.stringify(payload));
              window.location.reload();
              return;
            }
          } catch {
            // ignore
          }
          set({
            toast:
              targetMode === 'solo'
                ? `🤖 [${curState.nickname}] AI 솔로 세이브가 초기화되었습니다! (사내 멀티 데이터는 안전하게 유지됨)`
                : `👥 [${curState.nickname}] 사내 멀티 세이브가 초기화되었습니다! (AI 솔로 데이터는 안전하게 유지됨)`,
          });
        },
        setSoloAiCount: (count) => {
          const clamped = Math.max(SOLO_AI_MIN_COUNT, Math.min(SOLO_AI_MAX_COUNT, Math.round(count)));
          const nextOwners = reconcileSoloRegionOwners(clamped, get().soloRegionOwners);
          set({
            soloAiCount: clamped,
            soloRegionOwners: nextOwners,
            toast: `🤖 AI 솔로 라이벌 인원을 ${clamped}명으로 설정했습니다!`,
          });
        },
        advanceSoloAiLeague: () => {
          const { soloAiCount, soloAiGrowthTick, soloAiOverrides, soloFeed, soloRegionOwners } = get();
          const count = soloAiCount ?? SOLO_AI_MAX_COUNT;
          const tick = soloAiGrowthTick ?? 0;
          const ov = soloAiOverrides ?? {};
          const myPower = computeCurrentPower().total;
          const { nextOverrides, feedText } = generateSoloAiTickUpdate(tick, ov, count, myPower);
          const curOwners = reconcileSoloRegionOwners(count, soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS);
          const aiAfter = buildSoloAiProfiles(tick + 1, nextOverrides, count, curOwners);
          const skirmish = simulateSoloTerritorySkirmish({
            owners: curOwners,
            aiProfiles: aiAfter,
            myPower,
            allowAttackPlayer: true,
          });
          const newFeeds: ActivityFeedItem[] = [];
          if (skirmish.eventText) newFeeds.push({ id: `sf_${Date.now()}_sk`, text: skirmish.eventText, clap: 0, jealous: 0 });
          newFeeds.push({ id: `sf_${Date.now()}`, text: feedText, clap: 0, jealous: 0 });
          set({
            soloAiGrowthTick: tick + 1,
            soloAiLastTickAt: Date.now(),
            soloAiOverrides: nextOverrides,
            soloRegionOwners: skirmish.nextOwners,
            soloFeed: [...newFeeds, ...(soloFeed ?? [])].slice(0, 15),
            toast: skirmish.alertToast ?? `🤖 AI 턴 진행! (${skirmish.eventText ?? feedText})`,
          });
        },
        tickSoloAiLive: () => {
          const { playMode, gamePaused, bossKeyMode, soloAiCount, soloAiGrowthTick, soloAiOverrides, soloFeed, soloRegionOwners } = get();
          if ((playMode ?? 'multi') !== 'solo' || gamePaused || bossKeyMode) return;
          const count = soloAiCount ?? SOLO_AI_MAX_COUNT;
          const tick = soloAiGrowthTick ?? 0;
          const ov = soloAiOverrides ?? {};
          const myPower = computeCurrentPower().total;
          const stepSec = Math.max(1, Math.round(SOLO_AI_LIVE_INTERVAL_MS / 1000));

          const activeOwners = reconcileSoloRegionOwners(count, soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS);
          const { nextOverrides, feedText } = stepSoloAiContinuous({
            elapsedSec: stepSec,
            myPower,
            overrides: ov,
            aiCount: count,
            allowRandomFeed: true,
            regionOwners: activeOwners,
          });

          let nextOwners = activeOwners;
          let skirmishFeed: string | undefined;
          let alertToast: string | undefined;

          // 진행 중인 긴급 침공이 90초 초과되면 자동 판정 처리
          const curPending = get().pendingInvasion;
          if (curPending && Date.now() >= curPending.expiresAt) {
            get().autoResolveInvasion();
          }

          // 3초 틱당 6.5% 확률(평균 ~46초마다 쟁탈전, 내 땅 무작위 AI 침공 평균 ~2.2분)
          let spawnedInvasion: PendingInvasion | undefined;
          if (Math.random() < 0.065) {
            const aiAfter = buildSoloAiProfiles(tick, nextOverrides, count, activeOwners);
            if (!get().pendingInvasion) {
              const inv = rollPendingPlayerInvasion({ owners: activeOwners, aiProfiles: aiAfter });
              if (inv) {
                const nowMs = Date.now();
                spawnedInvasion = {
                  id: `inv_${nowMs}`,
                  regionId: inv.regionId,
                  attackerId: inv.attacker.id,
                  attackerName: inv.attacker.nickname,
                  attackerPower: inv.attacker.power,
                  createdAt: nowMs,
                  expiresAt: nowMs + 90_000,
                };
                const rKr = getRegionShortKr(inv.regionId);
                skirmishFeed = `🚨 [긴급 침공!] ${inv.attacker.nickname}(${inv.attacker.power.toLocaleString()})님이 내 [${rKr}]을(를) 공격합니다! 90초 내 방어 출진하세요!`;
                alertToast = skirmishFeed;
              }
            }
            if (!spawnedInvasion) {
              const skirmish = simulateSoloTerritorySkirmish({
                owners: activeOwners,
                aiProfiles: aiAfter,
                myPower,
                allowAttackPlayer: false,
              });
              nextOwners = skirmish.nextOwners;
              skirmishFeed = skirmish.eventText;
              alertToast = skirmish.alertToast;
            }
          }

          const newFeeds: ActivityFeedItem[] = [];
          if (skirmishFeed) newFeeds.push({ id: `sf_${Date.now()}_lsk`, text: `[실시간] ${skirmishFeed}`, clap: 0, jealous: 0 });
          if (feedText) newFeeds.push({ id: `sf_${Date.now()}_live`, text: `[실시간] ${feedText}`, clap: 0, jealous: 0 });

          // 평균 1분마다 성장 Lv 1 상승
          const nextTick = Math.random() < 0.05 ? tick + 1 : tick;

          set({
            soloAiGrowthTick: nextTick,
            soloAiLastTickAt: Date.now(),
            soloAiOverrides: nextOverrides,
            ...(skirmishFeed && !spawnedInvasion ? { soloRegionOwners: nextOwners } : {}),
            ...(spawnedInvasion ? { pendingInvasion: spawnedInvasion } : {}),
            ...(newFeeds.length > 0 ? { soloFeed: [...newFeeds, ...(soloFeed ?? [])].slice(0, 15) } : {}),
            ...(alertToast ? { toast: alertToast } : {}),
          });
        },
        syncSoloAiIdleProgress: () => {
          const { playMode, gamePaused, bossKeyMode, soloAiCount, soloAiLastTickAt, soloAiGrowthTick, soloAiOverrides, soloFeed } = get();
          if ((playMode ?? 'multi') !== 'solo' || gamePaused || bossKeyMode) return;
          const now = Date.now();
          const lastAt = soloAiLastTickAt ?? now;
          const elapsedSec = Math.floor((now - lastAt) / 1000);
          const maxIdleSec = SOLO_AI_MAX_IDLE_MINUTES * 60;
          const cappedSec = Math.max(0, Math.min(maxIdleSec, elapsedSec));
          if (cappedSec < 30) {
            if (!soloAiLastTickAt) set({ soloAiLastTickAt: now });
            return;
          }

          const myPower = computeCurrentPower().total;
          const count = soloAiCount ?? SOLO_AI_MAX_COUNT;
          const activeOwners = reconcileSoloRegionOwners(count, get().soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS);
          const chunks = Math.min(24, Math.max(1, Math.ceil(cappedSec / 1200)));
          const secPerChunk = cappedSec / chunks;

          let curOverrides = { ...(soloAiOverrides ?? {}) };
          for (let i = 0; i < chunks; i++) {
            const res = stepSoloAiContinuous({
              elapsedSec: secPerChunk,
              myPower,
              overrides: curOverrides,
              aiCount: count,
              allowRandomFeed: false,
              regionOwners: activeOwners,
            });
            curOverrides = res.nextOverrides;
          }

          const cappedMin = Math.floor(cappedSec / 60);
          const gainedLv = Math.max(1, Math.floor(cappedMin / 10));
          const hours = Math.floor(cappedMin / 60);
          const mins = cappedMin % 60;
          const timeLabel = hours > 0 ? `${hours}시간 ${mins}분` : `${mins}분`;
          const summaryMsg = `[AI 방치 정산 · ${timeLabel}] 아이돌 라이벌들이 서서히 성장했습니다! (최대 8시간 누적)`;

          set({
            soloAiGrowthTick: (soloAiGrowthTick ?? 0) + gainedLv,
            soloAiLastTickAt: now,
            soloAiOverrides: curOverrides,
            ...(cappedMin >= 3
              ? {
                  soloFeed: [{ id: `sf_${now}_idle`, text: summaryMsg, clap: 0, jealous: 0 }, ...(soloFeed ?? [])].slice(0, 15),
                  toast: `🤖 ${summaryMsg}`,
                }
              : {}),
          });
        },
        resetSoloRegionOwners: () => {
          set({
            soloRegionOwners: reconcileSoloRegionOwners(get().soloAiCount ?? SOLO_AI_MAX_COUNT),
            soloFeed: [
              { id: `sf_${Date.now()}`, text: '8대 권역 땅따먹기가 초기화되었습니다! 아이돌 라이벌들의 영토를 다시 정복하세요!', clap: 1, jealous: 0 },
              ...(get().soloFeed ?? []),
            ].slice(0, 15),
            toast: '8대 권역 AI 점령 상태가 초기화되었습니다!',
          });
        },
        resetSoloLeagueAll: () => {
          set({
            soloPvpPoints: 1000,
            soloPvpWins: 0,
            soloPvpLosses: 0,
            soloRaidStage: 1,
            soloRaidMaxHp: 120000,
            soloMyRaidBestDamage: 0,
            soloRegionOwners: reconcileSoloRegionOwners(get().soloAiCount ?? SOLO_AI_MAX_COUNT),
            soloAiGrowthTick: 0,
            soloAiLastTickAt: Date.now(),
            soloAiOverrides: {},
            soloFeed: [
              { id: `sf_${Date.now()}_reset`, text: 'AI 솔로 리그가 초기화되었습니다! 아이유·카리나·장원영 등 12명의 라이벌과 다시 경쟁하세요!', clap: 1, jealous: 0 },
            ],
            toast: 'AI 솔로 리그(비무·8대 권역·레이드)가 초기화되었습니다!',
          });
        },
        toggleBossKey: () => set((s) => ({ bossKeyMode: !s.bossKeyMode })),
        toggleGamePause: () => {
          const { gamePaused, pausedAt, soloAiLastTickAt, citadel, lastTerritoryClaimAt, dispatches } = get();
          const now = Date.now();
          if (!gamePaused) {
            set({
              gamePaused: true,
              pausedAt: now,
              toast: '⏸️ 게임 일시정지! AI 성장 · 영토 침공 · 자동전투 · 모든 타이머가 멈췄습니다.',
            });
          } else {
            const delta = pausedAt ? Math.max(0, now - pausedAt) : 0;
            set({
              gamePaused: false,
              pausedAt: null,
              soloAiLastTickAt: (soloAiLastTickAt ?? now) + delta,
              citadel: { ...citadel, lastMintClaimAt: citadel.lastMintClaimAt + delta },
              lastTerritoryClaimAt: lastTerritoryClaimAt + delta,
              dispatches: dispatches.map((d) => ({ ...d, startedAt: d.startedAt + delta })),
              toast: '▶️ 게임 재개! 멈췄던 시점부터 이어서 진행됩니다.',
            });
          }
        },
        toggleAutoFarm: () => set((s) => ({ autoFarm: !s.autoFarm })),
        toggleAutoTower: () => set((s) => ({ autoTower: !s.autoTower })),
        toggleAutoWave: () => set((s) => ({ autoWave: !(s.autoWave ?? true) })),

        unlockOrUpgradeBeast: (id) => {
          const { beasts, beastStones, resources, equippedBeastId } = get();
          const curBeasts = beasts ?? {};
          const curLv = curBeasts[id] ?? 0;
          if (curLv >= BEAST_MAX_LV) return set({ toast: '이미 신수 최고 단계(Lv.10)입니다!' });
          const cost = getBeastUpgradeCost(curLv);
          const curStones = beastStones ?? 30;
          if (curStones < cost.beastStones || resources.gold < cost.gold) {
            return set({ toast: `재료 부족 (신수 영석 ${cost.beastStones}개 · 금화 ${cost.gold.toLocaleString()}G 필요)` });
          }
          const before = computeCurrentPower().total;
          const nextLv = curLv + 1;
          const meta = BEAST_MAP[id];
          set({
            beasts: { ...curBeasts, [id]: nextLv },
            beastStones: curStones - cost.beastStones,
            resources: { ...resources, gold: resources.gold - cost.gold },
            equippedBeastId: equippedBeastId ?? id,
            toast: `${meta.emoji} 신수 [${meta.name}] Lv.${nextLv} ${curLv === 0 ? '소환·동행 완료!' : '진화 완료!'}`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        equipBeast: (id) => {
          if (id && ((get().beasts ?? {})[id] ?? 0) <= 0) {
            return set({ toast: '먼저 신수를 소환해야 동행할 수 있습니다.' });
          }
          set({
            equippedBeastId: id,
            toast: id ? `${BEAST_MAP[id].emoji} 신수 [${BEAST_MAP[id].name}]을(를) 6번째 슬롯에 동행 배치했습니다!` : '신수 동행을 해제했습니다.',
          });
        },

        forgeRandomItems: (count) => {
          const { resources, items, discoveredItemIds, forgePity, officeRank, citadel } = get();
          const cost = count === 10 ? FORGE_COST_TEN : FORGE_COST_ONE;
          if (resources.gold < cost.gold || resources.wood < cost.wood || resources.iron < cost.iron) {
            return set({ toast: `재료 부족 (금화 ${cost.gold.toLocaleString()}G · 목재 ${cost.wood} · 철광 ${cost.iron} 필요)` });
          }
          const before = computeCurrentPower().total;
          const res = forgeRandomEquipBatch({
            count,
            allItems: ITEMS,
            curPity: forgePity ?? 0,
            officeRank,
            forgeLv: citadel.forgeLv,
          });
          const nextDiscovered = Array.from(new Set([...discoveredItemIds, ...res.items.map((i) => i.masterId)]));
          const topCount = res.items.filter((i) => i.grade === 'MYTHIC' || i.grade === 'ANCIENT' || i.grade === 'CELESTIAL').length;
          set({
            resources: {
              ...resources,
              gold: resources.gold - cost.gold,
              wood: resources.wood - cost.wood,
              iron: resources.iron - cost.iron,
            },
            items: [...res.items, ...items],
            discoveredItemIds: nextDiscovered,
            forgePity: res.nextPity,
            lastForgedItems: res.items,
            toast: `🔨 신장 대장간 ${count}회 랜덤 주조 완료!${topCount > 0 ? ` (신화↑ ${topCount}개 대박!)` : ''}`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        clearForgedResults: () => set({ lastForgedItems: null }),

        startWaveBattle: (startWave) => {
          const { citadel, tactics, waveBest } = get();
          const wave = Math.max(1, Math.round(startWave ?? Math.max(1, (waveBest ?? 0) + 1)));
          const enemyGrade = wave >= 30 ? 'MR' : wave >= 20 ? 'LR' : wave >= 12 ? 'UR' : wave >= 7 ? 'SSR' : wave >= 4 ? 'SR' : wave >= 2 ? 'R' : 'N';
          const step = (wave >= 15 ? 3 : ((wave - 1) % 3) + 1) as StepLevel;
          const scale = getWaveEnemyStatScale(wave);
          const startIdx = ((wave - 1) * 5) % Math.max(1, GENERALS.length - 5);
          const gimmicks: NonNullable<NodeMaster['bossGimmick']>[] = ['iron_shield', 'speed_frenzy', 'blood_reflect', 'back_snipe', 'lightning_cc'];
          const isBossWave = wave % 5 === 0;
          const enemies: UnitSetupInput[] = Array.from({ length: 5 }, (_, idx) => ({
            uid: `wv_${wave}_${idx}`,
            master: GENERALS[startIdx + idx],
            grade: enemyGrade,
            step,
            isBoss: isBossWave && idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: REGIONS[(wave - 1) % REGIONS.length].id,
            bossGimmick: isBossWave ? gimmicks[(Math.floor(wave / 5) - 1) % gimmicks.length] : undefined,
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyStatScale: scale,
            enemyCritBonus: Math.min(75, Math.floor(wave * 1.4)),
            enemyCritDmgBonus: Math.min(220, Math.floor(wave * 3.5)),
            enemyEffResBonus: Math.min(70, Math.floor(wave * 1.1)),
          });
          set({
            activeBattle: battle,
            battleMode: 'wave',
            activeWaveNumber: wave,
            activeDungeon: null,
            lastDrop: null,
            activeTab: 'battle',
            toast: `🛡️ [장판파 혈전] ${wave}웨이브${isBossWave ? ' ★보스' : ''} (적 스탯 ×${scale}) 방어 개시!`,
          });
        },

        startWorldBossBattle: () => {
          const { citadel, tactics } = get();
          const bossMaster = GENERAL_MAP['gen_lubu'] ?? GENERALS[0];
          const enemies: UnitSetupInput[] = [
            {
              uid: 'world_boss_lubu',
              master: bossMaster,
              grade: 'MR',
              step: 3,
              isBoss: true,
            },
          ];
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: 'luoyang_night',
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyStatScale: 4.5,
            isImmortalBoss: true,
            maxRounds: 10,
          });
          set({
            activeBattle: battle,
            battleMode: 'world_boss',
            activeDungeon: null,
            lastDrop: null,
            activeTab: 'battle',
            toast: '🐉 [마신 여포 딜량 시험장] 10라운드 제한 화력 측정 시작!',
          });
        },

        claimAllWorldBossMilestones: () => {
          const { worldBossBestDmg, claimedWorldBossMilestones, resources, beastStones, items, discoveredItemIds, treasureMaps, citadel } = get();
          const best = worldBossBestDmg ?? 0;
          const claimed = claimedWorldBossMilestones ?? [];
          const ready = WORLD_BOSS_MILESTONES.filter((m) => best >= m.targetDmg && !claimed.includes(m.id));
          if (ready.length === 0) return set({ toast: '수령할 수 있는 마신 여포 딜량 보상이 없습니다.' });

          let addGold = 0;
          let addProm = 0;
          let addStones = 0;
          const nextMaps: Record<TreasureMapTier, number> = {
            common: treasureMaps?.common ?? 0,
            rare: treasureMaps?.rare ?? 0,
            mythic: treasureMaps?.mythic ?? 0,
          };
          const newItems: UserItem[] = [];
          for (const m of ready) {
            addGold += m.gold;
            addProm += m.promoteStone;
            addStones += m.beastStones;
            if (m.mapTier) nextMaps[m.mapTier] += 1;
            if (m.itemGrade) {
              const picked = ITEMS[Math.floor(Math.random() * ITEMS.length)];
              if (picked) newItems.push(createItemInstance(picked, m.itemGrade, 18 + citadel.forgeLv * 3));
            }
          }
          const nextDisc = Array.from(new Set([...discoveredItemIds, ...newItems.map((i) => i.masterId)]));
          set({
            claimedWorldBossMilestones: [...claimed, ...ready.map((m) => m.id)],
            resources: { ...resources, gold: resources.gold + addGold, promoteStone: resources.promoteStone + addProm },
            beastStones: (beastStones ?? 30) + addStones,
            treasureMaps: nextMaps,
            items: [...newItems, ...items],
            discoveredItemIds: nextDisc,
            toast: `🎁 마신 여포 마일스톤 ${ready.length}건 수령! 영석 +${addStones} · 승급석 +${addProm} · 장비 +${newItems.length}개`,
          });
        },

        startTreasureExpedition: (tier) => {
          const { treasureMaps, expeditions, generals, partyUids, dispatches } = get();
          const curExps = expeditions ?? [];
          if (curExps.length >= MAX_EXPEDITION_SLOTS) {
            return set({ toast: `원정대는 최대 ${MAX_EXPEDITION_SLOTS}개까지 동시 파견할 수 있습니다.` });
          }
          const curMaps: Record<TreasureMapTier, number> = {
            common: treasureMaps?.common ?? 3,
            rare: treasureMaps?.rare ?? 1,
            mythic: treasureMaps?.mythic ?? 0,
          };
          if (curMaps[tier] <= 0) {
            return set({ toast: `${TREASURE_MAP_META[tier].name}가 부족합니다. (웨이브·던전·월드보스에서 획득)` });
          }
          const busyExpUids = new Set(curExps.flatMap((e) => e.generalUids));
          const idleBench = generals.filter(
            (g) => !partyUids.includes(g.uid) && !dispatches.some((d) => d.generalUid === g.uid) && !busyExpUids.has(g.uid)
          );
          if (idleBench.length < EXPEDITION_PARTY_SIZE) {
            return set({ toast: `원정대 파견에 대기 장수 ${EXPEDITION_PARTY_SIZE}명이 필요합니다 (현재 ${idleBench.length}명).` });
          }
          const pickedUids = idleBench.slice(0, EXPEDITION_PARTY_SIZE).map((g) => g.uid);
          const meta = TREASURE_MAP_META[tier];
          const newExp: TreasureExpedition = {
            id: `exp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
            tier,
            generalUids: pickedUids,
            startedAt: Date.now(),
            durationMs: meta.durationMs,
          };
          set({
            treasureMaps: { ...curMaps, [tier]: curMaps[tier] - 1 },
            expeditions: [...curExps, newExp],
            toast: `🗺️ [${meta.name}] 원정대 출발! (${meta.durationLabel} 후 장비 ${meta.itemCount}개 + 영석 ${meta.beastStones} 획득)`,
          });
        },

        autoDispatchExpeditions: () => {
          let launched = 0;
          const tiers: TreasureMapTier[] = ['mythic', 'rare', 'common'];
          for (let i = 0; i < MAX_EXPEDITION_SLOTS; i++) {
            const s = get();
            if ((s.expeditions ?? []).length >= MAX_EXPEDITION_SLOTS) break;
            const maps = s.treasureMaps ?? { common: 3, rare: 1, mythic: 0 };
            const pick = tiers.find((t) => (maps[t] ?? 0) > 0);
            if (!pick) break;
            const beforeLen = (s.expeditions ?? []).length;
            s.startTreasureExpedition(pick);
            if ((get().expeditions ?? []).length > beforeLen) launched += 1;
            else break;
          }
          if (launched === 0) {
            set({ toast: '추가 파견할 원정 슬롯·지도 또는 대기 장수가 부족합니다.' });
          } else {
            set({ toast: `⚡ 보물 원정대 ${launched}팀 일괄 파견 완료!` });
          }
        },

        claimAllExpeditions: () => {
          const { expeditions, resources, beastStones, items, discoveredItemIds, citadel } = get();
          const curExps = expeditions ?? [];
          const now = Date.now();
          const ready = curExps.filter((e) => now >= e.startedAt + e.durationMs);
          if (ready.length === 0) return set({ toast: '아직 탐험을 마친 원정대가 없습니다.' });

          const before = computeCurrentPower().total;
          let addGold = 0;
          let addReforge = 0;
          let addDust = 0;
          let addStones = 0;
          const newItems: UserItem[] = [];
          for (const e of ready) {
            const meta = TREASURE_MAP_META[e.tier];
            addGold += meta.gold;
            addReforge += meta.reforgeStone;
            addDust += meta.gemDust;
            addStones += meta.beastStones;
            for (let k = 0; k < meta.itemCount; k++) {
              const picked = ITEMS[Math.floor(Math.random() * ITEMS.length)];
              if (picked) {
                newItems.push(createItemInstance(picked, rollExpeditionItemGrade(e.tier), 16 + citadel.forgeLv * 3));
              }
            }
          }
          const readyIds = new Set(ready.map((e) => e.id));
          const nextDisc = Array.from(new Set([...discoveredItemIds, ...newItems.map((i) => i.masterId)]));
          set({
            expeditions: curExps.filter((e) => !readyIds.has(e.id)),
            resources: {
              ...resources,
              gold: resources.gold + addGold,
              reforgeStone: resources.reforgeStone + addReforge,
              gemDust: resources.gemDust + addDust,
            },
            beastStones: (beastStones ?? 30) + addStones,
            items: [...newItems, ...items],
            discoveredItemIds: nextDisc,
            toast: `🎁 보물 원정 ${ready.length}팀 귀환! 랜덤 장비 ${newItems.length}개 · 신수 영석 +${addStones} · 재련석 +${addReforge}`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        setSelectedNode: (nodeId) => set({ selectedNodeId: nodeId }),
        setWorldDifficulty: (diff) => {
          const { unlockedWorldDifficulty, clearedNodeIds, unlockedNodeIds, difficultyClearedNodes, difficultyUnlockedNodes, selectedNodeId } = get();
          let computedMax = Math.max(unlockedWorldDifficulty ?? 1, clearedNodeIds.length >= NODES.length ? 2 : 1);
          for (let lv = 2; lv < WORLD_DIFFICULTY_MAX; lv++) {
            const c = difficultyClearedNodes?.[lv as WorldDifficulty] ?? [];
            if (c.length >= NODES.length && lv + 1 > computedMax) computedMax = lv + 1;
          }
          const effectiveMax = Math.min(WORLD_DIFFICULTY_MAX, computedMax);
          if (diff > effectiveMax) {
            const prevMeta = getWorldDifficultyMeta((diff - 1) as WorldDifficulty);
            return set({ toast: `[${prevMeta.name}] 난이도 80개 거점을 모두 정복하면 해금됩니다!` });
          }
          const diffUnlocked = diff === 1 ? unlockedNodeIds : (difficultyUnlockedNodes?.[diff] ?? ['chibi_1']);
          const nextSelected = diffUnlocked.includes(selectedNodeId) ? selectedNodeId : (diffUnlocked[0] ?? 'chibi_1');
          const meta = getWorldDifficultyMeta(diff);
          set({
            worldDifficulty: diff,
            unlockedWorldDifficulty: effectiveMax as WorldDifficulty,
            selectedNodeId: nextSelected,
            toast: `[월드 난이도 변경] ${meta.badge}. ${meta.name} (${meta.desc})`,
          });
        },
        toggleDecree: (decree) =>
          set((s) => ({
            selectedDecrees: s.selectedDecrees.includes(decree)
              ? s.selectedDecrees.filter((d) => d !== decree)
              : [...s.selectedDecrees, decree],
          })),
        clearToast: () => set({ toast: null }),
        clearPowerDelta: () => set({ powerDelta: null }),
        clearSummonResults: () => set({ lastSummonResults: null }),
        pushExternalFeed: (text) =>
          set((s) => ({
            feed: [{ id: `ext_${Date.now()}_${Math.random()}`, text, clap: 0, jealous: 0 }, ...s.feed].slice(0, 15),
          })),

        getPowerBreakdown: () => computeCurrentPower(),

        syncMyProfileToServer: async () => {
          if ((get().playMode ?? 'multi') !== 'multi') return;
          const { userId, officeRank, pvpPoints, pvpWins, pvpLosses, towerFloor, regionRecords } = get();
          const pb = computeCurrentPower();
          const deck = buildMyDeckSnapshot();
          await syncUserSnapshot(userId, {
            officeRank,
            power: pb.total,
            powerBreakdown: pb,
            pvpPoints,
            pvpWins,
            pvpLosses,
            towerFloor,
            deck,
            regionRecords,
          });
        },

        refreshServerLeaderboard: async () => {
          const [players, raids, recentFeeds] = await Promise.all([
            fetchAllColleagueProfiles(),
            fetchRaidLeaderboard(get().raidStage),
            fetchRecentActivityFeed(),
          ]);

          const mergedPlayers = players.length > 0 ? [...players, ...PRACTICE_BOTS] : PRACTICE_BOTS;
          const mergedRaids =
            raids.length > 0
              ? raids
              : [
                  { userId: 'bot_1', nickname: '연습·선봉군', maxDamage: 18500, isBot: true },
                  { userId: 'bot_2', nickname: '연습·책사군', maxDamage: 26400, isBot: true },
                ];

          set((s) => ({
            remotePlayers: mergedPlayers,
            remoteRaidEntries: mergedRaids,
            feed:
              recentFeeds.length > 0
                ? recentFeeds.map((text, idx) => ({ id: `srv_${idx}_${text.slice(0, 8)}`, text, clap: 0, jealous: 0 }))
                : s.feed,
          }));
        },

        // ── 1) 역사 인연 도감 일괄 수령
        claimAllBondRewards: () => {
          const { generals, claimedBondIds, resources } = get();
          const ownedSet = new Set(generals.map((g) => g.masterId));
          const claimable = HISTORICAL_BONDS.filter(
            (b) => !claimedBondIds.includes(b.id) && b.requiredIds.every((id) => ownedSet.has(id))
          );
          if (claimable.length === 0) return set({ toast: '수령할 역사 인연 보상이 없습니다.' });

          const goldGain = claimable.reduce((s, b) => s + b.rewardGold, 0);
          const shardGain = claimable.reduce((s, b) => s + b.rewardUniversalShards, 0);
          set({
            claimedBondIds: [...claimedBondIds, ...claimable.map((b) => b.id)],
            resources: {
              ...resources,
              gold: resources.gold + goldGain,
              universalShards: resources.universalShards + shardGain,
            },
            toast: `[역사 인연 ${claimable.length}건 달성!] 금화 +${goldGain.toLocaleString()}G, 만능조각 +${shardGain} 수령!`,
          });
        },

        // ── 2) 보옥 세공 / 합성 / 장착 / 자동 장착
        craftGem: () => {
          const { resources, gems } = get();
          if (resources.gemDust < GEM_CRAFT_DUST_COST) {
            return set({ toast: `보옥 가루가 부족합니다 (${GEM_CRAFT_DUST_COST}개 필요 · 장비 분해나 보옥 광산에서 획득).` });
          }
          const type = randomGemType();
          const tier: GemTier = Math.random() < 0.2 ? 2 : 1;
          const newGem: UserGem = { uid: `gem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, type, tier };
          set({
            resources: { ...resources, gemDust: resources.gemDust - GEM_CRAFT_DUST_COST },
            gems: [newGem, ...gems],
            toast: `[보옥 세공] ${GEM_TIER_NAME[tier]} ${GEM_TYPE_META[type].name} 획득!`,
          });
        },

        craftAllGems: () => {
          const { resources, gems } = get();
          const count = Math.floor(resources.gemDust / GEM_CRAFT_DUST_COST);
          if (count <= 0) {
            return set({ toast: `보옥 가루가 부족합니다 (${GEM_CRAFT_DUST_COST}개 필요 · 장비 분해나 보옥 광산에서 획득).` });
          }
          const created: UserGem[] = [];
          let tier2Count = 0;
          const nowStr = Date.now().toString(36);
          for (let i = 0; i < count; i++) {
            const type = randomGemType();
            const tier: GemTier = Math.random() < 0.2 ? 2 : 1;
            if (tier === 2) tier2Count += 1;
            created.push({
              uid: `gem_${nowStr}_${i}_${Math.random().toString(36).slice(2, 6)}`,
              type,
              tier,
            });
          }
          set({
            resources: { ...resources, gemDust: resources.gemDust - count * GEM_CRAFT_DUST_COST },
            gems: [...created, ...gems],
            toast: `[보옥 일괄 세공] ${count}개 세공 완료! (2급 ${tier2Count}개 · 1급 ${count - tier2Count}개)`,
          });
        },

        synthesizeAllGems: () => {
          const { gems, officeRank } = get();
          const before = computeCurrentPower().total;
          let curGems = [...gems];
          let synthCount = 0;
          let maxCreatedTier: GemTier = 1;
          const nowStr = Date.now().toString(36);

          for (let guard = 0; guard < 500; guard++) {
            let progressed = false;
            for (const tier of [1, 2, 3, 4, 5, 6, 7] as GemTier[]) {
              const byType = new Map<GemType, UserGem[]>();
              for (const g of curGems) {
                if (g.tier !== tier) continue;
                const list = byType.get(g.type) ?? [];
                list.push(g);
                byType.set(g.type, list);
              }
              for (const [type, list] of byType.entries()) {
                if (list.length < 3) continue;
                const pairs = Math.floor(list.length / 3);
                const consumeUids = new Set(list.slice(0, pairs * 3).map((g) => g.uid));
                const nextTier = (tier + 1) as GemTier;
                if (nextTier > maxCreatedTier) maxCreatedTier = nextTier;
                const added: UserGem[] = [];
                for (let p = 0; p < pairs; p++) {
                  added.push({
                    uid: `gem_${nowStr}_s${synthCount + p}_${Math.random().toString(36).slice(2, 6)}`,
                    type,
                    tier: nextTier,
                  });
                }
                curGems = [...added, ...curGems.filter((g) => !consumeUids.has(g.uid))];
                synthCount += pairs;
                progressed = true;
              }
            }
            if (!progressed) break;
          }

          if (synthCount === 0) {
            return set({ toast: '합성할 수 있는 보옥(같은 종류·등급 3개)이 없습니다.' });
          }

          const maxSlots = getOfficeMeta(officeRank).gemSlotsUnlocked;
          const sorted = [...curGems].sort((a, b) => getGemPowerScore(b) - getGemPowerScore(a));
          const picked = sorted.slice(0, maxSlots).map((g) => g.uid);

          set({
            gems: curGems,
            equippedGemUids: picked,
            toast: `[보옥 일괄 합성] 총 ${synthCount}회 합성 완료 (최고 ${GEM_TIER_NAME[maxCreatedTier]}) · 최상급 ${picked.length}개 자동 각인!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        fullAutoGems: () => {
          const { resources, gems, officeRank } = get();
          const before = computeCurrentPower().total;
          const craftCount = Math.floor(resources.gemDust / GEM_CRAFT_DUST_COST);
          const nowStr = Date.now().toString(36);

          let curGems = [...gems];
          let nextDust = resources.gemDust;

          if (craftCount > 0) {
            const created: UserGem[] = [];
            for (let i = 0; i < craftCount; i++) {
              const type = randomGemType();
              const tier: GemTier = Math.random() < 0.2 ? 2 : 1;
              created.push({
                uid: `gem_${nowStr}_a${i}_${Math.random().toString(36).slice(2, 6)}`,
                type,
                tier,
              });
            }
            curGems = [...created, ...curGems];
            nextDust -= craftCount * GEM_CRAFT_DUST_COST;
          }

          let synthCount = 0;
          let maxCreatedTier: GemTier = 1;
          for (let guard = 0; guard < 500; guard++) {
            let progressed = false;
            for (const tier of [1, 2, 3, 4, 5, 6, 7] as GemTier[]) {
              const byType = new Map<GemType, UserGem[]>();
              for (const g of curGems) {
                if (g.tier !== tier) continue;
                const list = byType.get(g.type) ?? [];
                list.push(g);
                byType.set(g.type, list);
              }
              for (const [type, list] of byType.entries()) {
                if (list.length < 3) continue;
                const pairs = Math.floor(list.length / 3);
                const consumeUids = new Set(list.slice(0, pairs * 3).map((g) => g.uid));
                const nextTier = (tier + 1) as GemTier;
                if (nextTier > maxCreatedTier) maxCreatedTier = nextTier;
                const added: UserGem[] = [];
                for (let p = 0; p < pairs; p++) {
                  added.push({
                    uid: `gem_${nowStr}_f${synthCount + p}_${Math.random().toString(36).slice(2, 6)}`,
                    type,
                    tier: nextTier,
                  });
                }
                curGems = [...added, ...curGems.filter((g) => !consumeUids.has(g.uid))];
                synthCount += pairs;
                progressed = true;
              }
            }
            if (!progressed) break;
          }

          if (craftCount === 0 && synthCount === 0) {
            return set({ toast: `세공할 가루(${GEM_CRAFT_DUST_COST}개 필요)나 합성할 보옥(3개)이 부족합니다.` });
          }

          const maxSlots = getOfficeMeta(officeRank).gemSlotsUnlocked;
          const sorted = [...curGems].sort((a, b) => getGemPowerScore(b) - getGemPowerScore(a));
          const picked = sorted.slice(0, maxSlots).map((g) => g.uid);

          const summary: string[] = [];
          if (craftCount > 0) summary.push(`세공 ${craftCount}개`);
          if (synthCount > 0) summary.push(`합성 ${synthCount}회(${GEM_TIER_NAME[maxCreatedTier]})`);
          summary.push(`최상급 ${picked.length}개 각인`);

          set({
            resources: { ...resources, gemDust: nextDust },
            gems: curGems,
            equippedGemUids: picked,
            toast: `🔥 보옥 풀오토 완료! ${summary.join(' · ')}`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },


        synthesizeGems: (type, tier) => {
          if (tier >= 8) return set({ toast: '이미 최고 등급(8급 창세) 보옥입니다.' });
          const { gems, equippedGemUids } = get();
          const before = computeCurrentPower().total;
          const matches = gems.filter((g) => g.type === type && g.tier === tier);
          if (matches.length < 3) return set({ toast: '같은 종류·등급 보옥이 3개 필요합니다.' });

          const consumeUids = new Set(matches.slice(0, 3).map((g) => g.uid));
          const nextTier = (tier + 1) as GemTier;
          const upgraded: UserGem = { uid: `gem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, type, tier: nextTier };
          const nextGems = [upgraded, ...gems.filter((g) => !consumeUids.has(g.uid))];
          const nextEquipped = equippedGemUids.filter((id) => !consumeUids.has(id));
          const maxSlots = getOfficeMeta(get().officeRank).gemSlotsUnlocked;
          if (nextEquipped.length < maxSlots) nextEquipped.push(upgraded.uid);

          set({
            gems: nextGems,
            equippedGemUids: nextEquipped,
            toast: `[보옥 합성 성공!] ${GEM_TIER_NAME[nextTier]} ${GEM_TYPE_META[type].name} 탄생!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        toggleEquipGem: (uid) => {
          const { equippedGemUids, officeRank } = get();
          const before = computeCurrentPower().total;
          const maxSlots = getOfficeMeta(officeRank).gemSlotsUnlocked;
          if (equippedGemUids.includes(uid)) {
            set({ equippedGemUids: equippedGemUids.filter((id) => id !== uid), toast: '보옥 장착을 해제했습니다.' });
            return;
          }
          if (equippedGemUids.length >= maxSlots) {
            return set({ toast: `현재 관직(${getOfficeMeta(officeRank).title})은 보옥 ${maxSlots}슬롯까지 장착 가능합니다. 관직을 승급하세요!` });
          }
          set({ equippedGemUids: [...equippedGemUids, uid], toast: '보옥을 각인했습니다!' });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        autoEquipGems: () => {
          const { gems, officeRank } = get();
          const before = computeCurrentPower().total;
          const maxSlots = getOfficeMeta(officeRank).gemSlotsUnlocked;
          const sorted = [...gems].sort((a, b) => getGemPowerScore(b) - getGemPowerScore(a));
          const picked = sorted.slice(0, maxSlots).map((g) => g.uid);
          set({
            equippedGemUids: picked,
            toast: `최상급 보옥 ${picked.length}개 자동 각인 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        // ── 3) 천하 신기 강화
        upgradeRelic: (id) => {
          const { relicLevels, resources, officeRank } = get();
          const meta = RELICS_META.find((r) => r.id === id)!;
          if (officeRank < meta.unlockOfficeRank) {
            return set({ toast: `${getOfficeMeta(meta.unlockOfficeRank).title} 관직 달성 시 해금됩니다.` });
          }
          const curLv = relicLevels[id] ?? 0;
          if (curLv >= meta.maxLv) return set({ toast: '이미 최대 레벨입니다.' });
          const cost = getRelicUpgradeCost(curLv);
          if (resources.relicShards < cost.relicShards || resources.gold < cost.gold) {
            return set({ toast: `재료 부족 (유물 조각 ${cost.relicShards}, 금화 ${cost.gold.toLocaleString()}G 필요)` });
          }
          const before = computeCurrentPower().total;
          set({
            relicLevels: { ...relicLevels, [id]: curLv + 1 },
            resources: {
              ...resources,
              relicShards: resources.relicShards - cost.relicShards,
              gold: resources.gold - cost.gold,
            },
            toast: `[천하 신기] ${meta.name} Lv.${curLv + 1} 강화 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        // ── 4) 관직 승급전 (마일스톤)
        promoteOfficeRank: () => {
          const { officeRank, towerFloor, generals, resources, nickname, userId, feed } = get();
          if (officeRank >= OFFICE_RANKS.length - 1) return set({ toast: `이미 최고 관직(${OFFICE_RANKS[OFFICE_RANKS.length - 1].title})입니다!` });
          const next = OFFICE_RANKS[officeRank + 1];
          const myPower = computeCurrentPower().total;

          if (myPower < next.reqPower || towerFloor < next.reqTowerFloor || generals.length < next.reqGenerals) {
            return set({
              toast: `승급 조건 부족 (전투력 ${next.reqPower.toLocaleString()}, 탑 ${next.reqTowerFloor}층, 장수 ${next.reqGenerals}명 필요)`,
            });
          }

          const before = myPower;
          const msg = `${nickname}님이 [${next.title}] 관직으로 승급했습니다! (전투력 ${myPower.toLocaleString()})`;
          if ((get().playMode ?? 'multi') === 'multi') void pushActivityFeed(userId, msg);
          set({
            officeRank: next.rank,
            resources: {
              ...resources,
              gold: resources.gold + next.rewardGold,
              universalShards: resources.universalShards + next.rewardUniversalShards,
            },
            feed: [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...feed].slice(0, 15),
            toast: `[관직 승급!] ${next.title} 등극! (전 능력치 +${next.allStatPct}%, 보옥 ${next.gemSlotsUnlocked}슬롯 해금)`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
        },

        // ── 내정 & 병법 & 일일 군령
        upgradeCitadelBuilding: (key) => {
          const { citadel, resources } = get();
          const curLv = citadel[key];
          if (curLv >= EXTENDED_CITADEL_MAX_LV) return set({ toast: `이미 최대 레벨(Lv.${EXTENDED_CITADEL_MAX_LV})입니다.` });
          const meta = CITADEL_META.find((m) => m.key === key)!;
          const cost = getExtendedCitadelCost(curLv, meta.nextCost);
          if (resources.gold < cost.gold || resources.enhanceStone < cost.enhanceStone) {
            return set({ toast: `재료 부족 (금화 ${cost.gold.toLocaleString()}G, 강화석 ${cost.enhanceStone} 필요)` });
          }
          const before = computeCurrentPower().total;
          set({
            citadel: { ...citadel, [key]: curLv + 1 },
            resources: { ...resources, gold: resources.gold - cost.gold, enhanceStone: resources.enhanceStone - cost.enhanceStone },
            toast: `[영지] ${meta.name} Lv.${curLv + 1} 증축 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        claimMintGold: () => {
          const { citadel, resources } = get();
          const pending = getPendingMintGold(citadel);
          if (pending.gold <= 0) return set({ toast: '아직 적립된 주조소 금화가 없습니다. (1분마다 자동 적립)' });
          set({
            resources: { ...resources, gold: resources.gold + pending.gold },
            citadel: { ...citadel, lastMintClaimAt: Date.now() },
            toast: `[주조소] ${pending.minutes}분치 세금 금화 +${pending.gold.toLocaleString()}G 수령!`,
          });
        },

        upgradeTactic: (key) => {
          const { tactics, resources } = get();
          const curLv = tactics[key];
          if (curLv >= TACTIC_MAX_LV) return set({ toast: '이미 최대 레벨(Lv.10)입니다.' });
          const meta = TACTICS_META.find((m) => m.key === key)!;
          const cost = meta.nextCost(curLv);
          if (resources.tacticsPoints < cost.tacticsPoints || resources.gold < cost.gold) {
            return set({ toast: `재료 부족 (병법P ${cost.tacticsPoints}, 금화 ${cost.gold.toLocaleString()}G 필요)` });
          }
          const before = computeCurrentPower().total;
          set({
            tactics: { ...tactics, [key]: curLv + 1 },
            resources: { ...resources, tacticsPoints: resources.tacticsPoints - cost.tacticsPoints, gold: resources.gold - cost.gold },
            toast: `[병법] ${meta.name} Lv.${curLv + 1} 연구 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        upgradeInfiniteTactic: (key, times = 1) => {
          const { infiniteTactics, resources } = get();
          const cur: InfiniteTacticsState = { ...DEFAULT_INFINITE_TACTICS, ...(infiniteTactics ?? {}) };
          const before = computeCurrentPower().total;
          let lv = cur[key];
          let tp = resources.tacticsPoints;
          let gold = resources.gold;
          let ups = 0;

          for (let i = 0; i < Math.max(1, times); i++) {
            const c = getInfiniteTacticCost(lv);
            if (tp < c.tacticsPoints || gold < c.gold) break;
            tp -= c.tacticsPoints;
            gold -= c.gold;
            lv += 1;
            ups += 1;
          }

          if (ups === 0) {
            const c = getInfiniteTacticCost(lv);
            return set({ toast: `재료 부족 (병법P ${c.tacticsPoints} · 금화 ${c.gold.toLocaleString()}G 필요)` });
          }

          const meta = INFINITE_TACTICS_META.find((m) => m.key === key);
          set({
            infiniteTactics: { ...cur, [key]: lv },
            resources: { ...resources, tacticsPoints: tp, gold },
            toast: `🔥 [${meta?.name ?? key}] +${ups}회 수련 완료 (현재 Lv.${lv})!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        autoTrainInfiniteTactics: () => {
          const { infiniteTactics, resources } = get();
          const cur: InfiniteTacticsState = { ...DEFAULT_INFINITE_TACTICS, ...(infiniteTactics ?? {}) };
          const before = computeCurrentPower().total;
          let tp = resources.tacticsPoints;
          let gold = resources.gold;
          let ups = 0;
          const keys: InfiniteTacticKey[] = ['atkLv', 'hpLv', 'defLv', 'critDmgLv'];

          for (let guard = 0; guard < 300; guard++) {
            keys.sort((a, b) => cur[a] - cur[b]);
            const k = keys[0];
            const c = getInfiniteTacticCost(cur[k]);
            if (tp < c.tacticsPoints || gold < c.gold) break;
            tp -= c.tacticsPoints;
            gold -= c.gold;
            cur[k] += 1;
            ups += 1;
          }

          if (ups === 0) {
            return set({ toast: '무극 병법을 수련할 병법P 또는 금화가 부족합니다.' });
          }
          set({
            infiniteTactics: cur,
            resources: { ...resources, tacticsPoints: tp, gold },
            toast: `⚡ 무극 병법 균등 일괄 수련 +${ups}회 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        resetTactics: () => {
          const { tactics, resources } = get();
          const spent = tactics.galeLv + tactics.ironLv + tactics.flameLv;
          if (spent <= 0) return set({ toast: '초기화할 병법 연구가 없습니다.' });
          if (resources.gold < TACTIC_RESET_GOLD) return set({ toast: `초기화에는 금화 ${TACTIC_RESET_GOLD.toLocaleString()}G가 필요합니다.` });
          set({
            tactics: { galeLv: 0, ironLv: 0, flameLv: 0 },
            resources: { ...resources, gold: resources.gold - TACTIC_RESET_GOLD, tacticsPoints: resources.tacticsPoints + spent },
            toast: `병법 초기화 완료! 병법 포인트 ${spent}개를 모두 돌려받았습니다.`,
          });
          void get().syncMyProfileToServer();
        },

        claimDailyQuest: (id) => {
          const { dailyQuests, resources } = get();
          const today = getTodayDateKey();
          const cur = dailyQuests.dateKey === today ? dailyQuests : createFreshDailyQuest();
          const meta = DAILY_MISSIONS.find((m) => m.id === id)!;
          if (cur.claimed[id] || cur.progress[id] < meta.target) return;

          set({
            dailyQuests: { ...cur, claimed: { ...cur.claimed, [id]: true } },
            resources: {
              ...resources,
              gold: resources.gold + meta.gold,
              universalShards: resources.universalShards + meta.universalShards,
              tacticsPoints: resources.tacticsPoints + meta.tacticsPoints,
            },
            toast: `[일일 군령 완료] ${meta.rewardText} 수령!`,
          });
        },

        // ── v9 8대 영지 건설 · 업그레이드 · 철거 · 특화건물 · 내정관 · 일괄 수확
        buildTerritorySlot: (regionId, slotIdx, buildingType) => {
          const { territories, clearedNodeIds, resources } = get();
          const cleared = getRegionClearedCount(regionId, clearedNodeIds, NODES);
          const unlocked = getUnlockedTerritorySlots(regionId, cleared);
          if (slotIdx < 0 || slotIdx >= unlocked.slots) {
            return set({ toast: '아직 해금되지 않은 영지 슬롯입니다. 해당 권역 거점을 더 점령하세요!' });
          }
          const t = territories[regionId];
          if (t.slots[slotIdx]) return set({ toast: '이미 건물이 지어져 있는 슬롯입니다.' });
          const meta = BUILDING_META_MAP[buildingType];
          const c = meta.buildCost;
          if (resources.gold < c.gold || resources.wood < c.wood || resources.iron < c.iron) {
            return set({ toast: `자원 부족 (금화 ${c.gold.toLocaleString()}G · 목재 ${c.wood} · 철광 ${c.iron} 필요)` });
          }
          const before = computeCurrentPower().total;
          const nextSlots = t.slots.map((sl, i) => (i === slotIdx ? { buildingType, level: 1 } : sl));
          set({
            territories: { ...territories, [regionId]: { ...t, slots: nextSlots } },
            resources: { ...resources, gold: resources.gold - c.gold, wood: resources.wood - c.wood, iron: resources.iron - c.iron },
            toast: `[영지 건설] ${meta.name} Lv.1 완공!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        upgradeTerritorySlot: (regionId, slotIdx) => {
          const { territories, resources } = get();
          const t = territories[regionId];
          const slot = t?.slots[slotIdx];
          if (!slot) return;
          if (slot.level >= EXTENDED_TERRITORY_BUILDING_MAX_LV) return set({ toast: `이미 최대 레벨(Lv.${EXTENDED_TERRITORY_BUILDING_MAX_LV})입니다.` });
          const meta = BUILDING_META_MAP[slot.buildingType];
          const c = getExtendedTerritorySlotCost(slot.level, meta.upgradeCost);
          if (resources.gold < c.gold || resources.wood < c.wood || resources.iron < c.iron) {
            return set({ toast: `자원 부족 (금화 ${c.gold.toLocaleString()}G · 목재 ${c.wood} · 철광 ${c.iron} 필요)` });
          }
          const before = computeCurrentPower().total;
          const nextSlots = t.slots.map((sl, i) => (i === slotIdx && sl ? { ...sl, level: sl.level + 1 } : sl));
          set({
            territories: { ...territories, [regionId]: { ...t, slots: nextSlots } },
            resources: { ...resources, gold: resources.gold - c.gold, wood: resources.wood - c.wood, iron: resources.iron - c.iron },
            toast: `[영지 증축] ${meta.name} Lv.${slot.level + 1} 달성!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        demolishTerritorySlot: (regionId, slotIdx) => {
          const { territories, resources } = get();
          const t = territories[regionId];
          const slot = t?.slots[slotIdx];
          if (!slot) return;
          const meta = BUILDING_META_MAP[slot.buildingType];
          const refundWood = Math.round(meta.buildCost.wood * 0.5);
          const refundIron = Math.round(meta.buildCost.iron * 0.5);
          const nextSlots = t.slots.map((sl, i) => (i === slotIdx ? null : sl));
          set({
            territories: { ...territories, [regionId]: { ...t, slots: nextSlots } },
            resources: { ...resources, wood: resources.wood + refundWood, iron: resources.iron + refundIron },
            toast: `${meta.name} 철거 완료 (목재 +${refundWood}, 철광 +${refundIron} 회수)`,
          });
          void get().syncMyProfileToServer();
        },

        upgradeRegionSpecialty: (regionId) => {
          const { territories, clearedNodeIds, resources } = get();
          const cleared = getRegionClearedCount(regionId, clearedNodeIds, NODES);
          const unlocked = getUnlockedTerritorySlots(regionId, cleared);
          if (!unlocked.specialtyUnlocked) {
            return set({ toast: '해당 권역 10개 거점을 모두 점령(보스 격파)하면 특화 건물이 해금됩니다!' });
          }
          const t = territories[regionId];
          if (t.specialtyLv >= EXTENDED_TERRITORY_SPECIALTY_MAX_LV) return set({ toast: `이미 최대 레벨(Lv.${EXTENDED_TERRITORY_SPECIALTY_MAX_LV})입니다.` });
          const c = getExtendedSpecialtyCost(t.specialtyLv, getSpecialtyUpgradeCost);
          if (resources.gold < c.gold || resources.wood < c.wood || resources.iron < c.iron) {
            return set({ toast: `자원 부족 (금화 ${c.gold.toLocaleString()}G · 목재 ${c.wood} · 철광 ${c.iron} 필요)` });
          }
          const before = computeCurrentPower().total;
          const sp = REGION_SPECIALTIES[regionId];
          set({
            territories: { ...territories, [regionId]: { ...t, specialtyLv: t.specialtyLv + 1 } },
            resources: { ...resources, gold: resources.gold - c.gold, wood: resources.wood - c.wood, iron: resources.iron - c.iron },
            toast: `[특화 건물] ${sp.name} Lv.${t.specialtyLv + 1} 완공!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        assignTerritorySteward: (regionId, generalUid) => {
          const { territories, partyUids, dispatches, generals } = get();
          if (partyUids.includes(generalUid)) return set({ toast: '출전 중인 5인 파티 장수는 내정관으로 임명할 수 없습니다.' });
          if (dispatches.some((d) => d.generalUid === generalUid)) return set({ toast: '거점에 파견 중인 장수는 내정관으로 임명할 수 없습니다.' });
          const alreadyOther = (Object.keys(territories) as RegionId[]).find(
            (rid) => rid !== regionId && territories[rid].stewardGeneralUid === generalUid
          );
          if (alreadyOther) return set({ toast: '이미 다른 권역의 내정관으로 활동 중입니다.' });
          const gen = generals.find((g) => g.uid === generalUid);
          if (!gen) return;
          const before = computeCurrentPower().total;
          set({
            territories: { ...territories, [regionId]: { ...territories[regionId], stewardGeneralUid: generalUid } },
            toast: `${GENERAL_MAP[gen.masterId]?.name ?? '장수'}을(를) 영지 내정관으로 임명했습니다!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        unassignTerritorySteward: (regionId) => {
          const { territories } = get();
          set({
            territories: { ...territories, [regionId]: { ...territories[regionId], stewardGeneralUid: undefined } },
            toast: '영지 내정관을 해임했습니다.',
          });
          void get().syncMyProfileToServer();
        },

        autoAssignStewards: () => {
          const { territories, clearedNodeIds, partyUids, dispatches, generals } = get();
          const before = computeCurrentPower().total;
          const busy = new Set([...partyUids, ...dispatches.map((d) => d.generalUid)]);
          const gradeRank: Record<string, number> = { N: 1, R: 2, SR: 3, SSR: 4, UR: 5, LR: 6, MR: 7 };
          const nextTerr = { ...territories };
          let assignedCount = 0;

          // 먼저 기존 내정관 초기화 후 해금된 영지들에 최적 매칭
          for (const r of REGIONS) {
            nextTerr[r.id] = { ...nextTerr[r.id], stewardGeneralUid: undefined };
          }
          const used = new Set<string>();
          for (const r of REGIONS) {
            const cleared = getRegionClearedCount(r.id, clearedNodeIds, NODES);
            const unlocked = getUnlockedTerritorySlots(r.id, cleared);
            if (unlocked.slots <= 0) continue;
            const cands = generals
              .filter((g) => !busy.has(g.uid) && !used.has(g.uid) && Boolean(GENERAL_MAP[g.masterId]))
              .map((g) => {
                const m = GENERAL_MAP[g.masterId];
                const tagMatch = m.tags.some((t) => r.bonusTags.includes(t)) ? 100 : 0;
                return { g, score: tagMatch + gradeRank[g.grade] * 10 };
              })
              .sort((a, b) => b.score - a.score);

            if (cands.length > 0) {
              nextTerr[r.id] = { ...nextTerr[r.id], stewardGeneralUid: cands[0].g.uid };
              used.add(cands[0].g.uid);
              assignedCount += 1;
            }
          }

          if (assignedCount === 0) return set({ toast: '배치할 수 있는 대기 장수가 없습니다. 소환으로 장수를 늘려보세요!' });
          set({ territories: nextTerr, toast: `해금된 영지 ${assignedCount}곳에 최적 내정관 자동 임명 완료!` });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        upgradeRegionDefense: (regionId) => {
          const { territories, resources } = get();
          const t = territories[regionId];
          if (!t) return;
          const curLv = t.defenseLv ?? 0;
          if (curLv >= EXTENDED_DEFENSE_MAX_LV) return set({ toast: `이미 방어 시설(화살탑) 최고 레벨(Lv.${EXTENDED_DEFENSE_MAX_LV})입니다.` });
          const nextLv = curLv + 1;
          const cost = { gold: 1600 * nextLv, wood: 90 * nextLv, iron: 80 * nextLv };
          if (resources.gold < cost.gold || resources.wood < cost.wood || resources.iron < cost.iron) {
            return set({ toast: `자원 부족 (금화 ${cost.gold.toLocaleString()}G · 목재 ${cost.wood} · 철광 ${cost.iron})` });
          }
          set({
            territories: { ...territories, [regionId]: { ...t, defenseLv: nextLv } },
            resources: {
              ...resources,
              gold: resources.gold - cost.gold,
              wood: resources.wood - cost.wood,
              iron: resources.iron - cost.iron,
            },
            toast: `🏰 화살탑 Lv.${nextLv} 증축 완료! (긴급 방어전 시 적 선제 포격 -${nextLv * 6}% · 아군 보호막 +${nextLv * 6}%)`,
          });
        },

        claimAllTerritoryYields: (governorRegionIds) => {
          const { territories, clearedNodeIds, generals, lastTerritoryClaimAt, resources } = get();
          const eff = computeTerritoryEffects({
            territories,
            clearedNodeIds,
            nodes: NODES,
            regions: REGIONS,
            generals,
            generalMap: GENERAL_MAP,
            governorRegionIds: new Set(governorRegionIds),
          });
          const pending = getPendingTerritoryYield(eff.rates, lastTerritoryClaimAt);
          const totalAny = pending.gold + pending.wood + pending.iron + pending.gemDust + pending.relicShards;
          if (totalAny <= 0) {
            return set({ toast: '수확할 영지 자원이 아직 없습니다. (생산 건물을 짓고 1분 이상 지나면 자동 누적)' });
          }
          const endBonus = computeEndgameTerritoryAndCitadelBonus({ territories, citadel: get().citadel });
          const prodMult = 1 + endBonus.extraProdPct / 100;
          const gGain = Math.round(pending.gold * prodMult);
          const wGain = Math.round(pending.wood * prodMult);
          const iGain = Math.round(pending.iron * prodMult);
          const dGain = Math.round(pending.gemDust * prodMult);
          const rGain = Math.round(pending.relicShards * prodMult);
          set({
            resources: {
              ...resources,
              gold: resources.gold + gGain,
              wood: resources.wood + wGain,
              iron: resources.iron + iGain,
              gemDust: resources.gemDust + dGain,
              relicShards: resources.relicShards + rGain,
            },
            lastTerritoryClaimAt: Date.now(),
            toast: `[8대 영지 일괄 수확 (${pending.minutes}분치${endBonus.extraProdPct > 0 ? ` · 초월 +${endBonus.extraProdPct}%` : ''})] 금화 +${gGain.toLocaleString()}, 목재 +${wGain}, 철광 +${iGain}${dGain > 0 ? `, 보옥가루 +${dGain}` : ''}${rGain > 0 ? `, 유물 +${rGain}` : ''}`,
          });
        },

        // ── 1클릭 원스톱 자동 세팅 (최강 5인 + 전후열 + 장비 + 보옥!)
        autoOptimizeParty: () => {
          const { generals, dispatches } = get();
          const before = computeCurrentPower().total;
          const dispatchedUids = new Set(dispatches.map((d) => d.generalUid));
          const res = computeBestPartyAndPositions({ generals, dispatchedUids, generalMap: GENERAL_MAP });
          const partySet = new Set(res.partyUids);
          const nextTerr = { ...get().territories };
          (Object.keys(nextTerr) as RegionId[]).forEach((rid) => {
            if (nextTerr[rid].stewardGeneralUid && partySet.has(nextTerr[rid].stewardGeneralUid!)) {
              nextTerr[rid] = { ...nextTerr[rid], stewardGeneralUid: undefined };
            }
          });
          set({
            partyUids: res.partyUids,
            territories: nextTerr,
            toast: `최강 5인 자동 배치 완료! [전열: ${res.frontNames.join('·')} / 후열: ${res.backNames.join('·')}]`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        autoEquipParty: () => {
          const { partyUids, generals, items } = get();
          const before = computeCurrentPower().total;
          const res = computeAutoEquipParty({ partyUids, generals, items, generalMap: GENERAL_MAP, itemMap: ITEM_MAP });
          set({
            generals: res.generals,
            items: res.items,
            toast: `파티 5인 역할별 최적 장비 ${res.equippedCount}개 자동 장착 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        autoOptimizeAll: () => {
          const { generals, dispatches, items, gems, officeRank } = get();
          const before = computeCurrentPower().total;
          const dispatchedUids = new Set(dispatches.map((d) => d.generalUid));
          const partyRes = computeBestPartyAndPositions({ generals, dispatchedUids, generalMap: GENERAL_MAP });
          const equipRes = computeAutoEquipParty({
            partyUids: partyRes.partyUids,
            generals,
            items,
            generalMap: GENERAL_MAP,
            itemMap: ITEM_MAP,
          });
          const maxGemSlots = getOfficeMeta(officeRank).gemSlotsUnlocked;
          const bestGems = [...gems].sort((a, b) => getGemPowerScore(b) - getGemPowerScore(a)).slice(0, maxGemSlots).map((g) => g.uid);

          const partySet = new Set(partyRes.partyUids);
          const nextTerr = { ...get().territories };
          (Object.keys(nextTerr) as RegionId[]).forEach((rid) => {
            if (nextTerr[rid].stewardGeneralUid && partySet.has(nextTerr[rid].stewardGeneralUid!)) {
              nextTerr[rid] = { ...nextTerr[rid], stewardGeneralUid: undefined };
            }
          });
          set({
            partyUids: partyRes.partyUids,
            generals: equipRes.generals,
            items: equipRes.items,
            equippedGemUids: bestGems,
            territories: nextTerr,
            toast: `최강 5인 · 장비(${equipRes.equippedCount}개) · 보옥(${bestGems.length}개) 한 번에 세팅 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        swapPartySlot: (idxA, idxB) => {
          const { partyUids } = get();
          if (idxA < 0 || idxB < 0 || idxA >= partyUids.length || idxB >= partyUids.length) return;
          const next = [...partyUids];
          [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
          set({ partyUids: next, toast: '진형 위치를 교체했습니다.' });
          void get().syncMyProfileToServer();
        },

        unequipItem: (itemUid) => {
          const { items, generals } = get();
          const it = items.find((i) => i.uid === itemUid);
          if (!it || !it.equippedGeneralUid) return;
          const slot = ITEM_MAP[it.masterId].slot;
          set({
            items: items.map((i) => (i.uid === itemUid ? { ...i, equippedGeneralUid: undefined } : i)),
            generals: generals.map((g) => {
              if (g.uid !== it.equippedGeneralUid) return g;
              const copy = { ...g.equippedItems };
              delete copy[slot];
              return { ...g, equippedItems: copy };
            }),
            toast: `${ITEM_MAP[it.masterId].name} 장착을 해제했습니다.`,
          });
        },

        // ── 소환 / 객잔 / 파견
        doSummonGenerals: (count) => {
          const { resources, generals, pityCount, summonHistory, nickname, userId, feed } = get();
          const cost = count === 10 ? GACHA_COST_TEN : GACHA_COST_ONE;
          if (resources.gold < cost) return set({ toast: `금화가 부족합니다 (${cost.toLocaleString()}G 필요).` });

          const before = computeCurrentPower().total;
          let nextResources: PlayerResources = { ...resources, gold: resources.gold - cost };
          let nextGenerals: UserGeneral[] = [...generals];
          let nextPity = pityCount;
          const results: SummonResultEntry[] = [];
          let gotRPlusInTen = false;
          let nextFeed = feed;

          for (let i = 0; i < count; i++) {
            nextPity += 1;
            const forceSSR = nextPity >= GACHA_PITY_LIMIT;
            const guaranteeRPlus = count === 10 && i === 9 && !gotRPlusInTen;
            const pulledGrade = rollGachaGrade(guaranteeRPlus, forceSSR);

            if (pulledGrade === 'SSR') {
              nextPity = 0;
              gotRPlusInTen = true;
            } else if (pulledGrade === 'SR' || pulledGrade === 'R') {
              gotRPlusInTen = true;
            }

            const pickedMaster = GENERALS[Math.floor(Math.random() * GENERALS.length)];
            const merged = mergeGeneralAcquisition({
              generals: nextGenerals,
              resources: nextResources,
              master: pickedMaster,
              pulledGrade,
              uidSuffix: `${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            });
            nextGenerals = merged.generals;
            nextResources = merged.resources;
            results.push(merged.entry);

            if (pulledGrade === 'SSR') {
              const msg = `${nickname}님이 천하 영웅 소환에서 [SSR] ${pickedMaster.name}을(를) 영입했습니다!`;
              if ((get().playMode ?? 'multi') === 'multi') void pushActivityFeed(userId, msg);
              nextFeed = [{ id: `f_${Date.now()}_${i}`, text: msg, clap: 0, jealous: 0 }, ...nextFeed].slice(0, 15);
            }
          }

          set({
            resources: nextResources,
            generals: nextGenerals,
            pityCount: nextPity,
            lastSummonResults: results,
            summonHistory: [...results, ...summonHistory].slice(0, 30),
            feed: nextFeed,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        tavernRecruit: (nodeId) => {
          const { resources, generals } = get();
          const node = NODE_MAP[nodeId];
          if (!node || node.type !== 'tavern') return;
          if (resources.gold < TAVERN_COST) return set({ toast: `주점 영입에는 금화 ${TAVERN_COST.toLocaleString()}G가 필요합니다.` });

          const before = computeCurrentPower().total;
          const pool = node.enemies.length > 0 ? node.enemies : GENERALS.map((g) => g.id);
          const pickedId = pool[Math.floor(Math.random() * pool.length)];
          const master = GENERAL_MAP[pickedId];
          const pulledGrade = rollTavernGrade();

          const merged = mergeGeneralAcquisition({
            generals,
            resources: { ...resources, gold: resources.gold - TAVERN_COST },
            master,
            pulledGrade,
            uidSuffix: `tv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          });

          set({
            resources: merged.resources,
            generals: merged.generals,
            toast: `[객잔] [${pulledGrade}] ${master.name} 영입! (도감 내실 자동 반영)`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        assignDispatch: (nodeId, generalUid) => {
          const { dispatches, partyUids, generals } = get();
          if (partyUids.includes(generalUid)) return set({ toast: '출전 중인 5인 파티 장수는 파견할 수 없습니다.' });
          if (dispatches.some((d) => d.generalUid === generalUid)) return set({ toast: '이미 다른 거점에 파견 중인 장수입니다.' });
          const gen = generals.find((g) => g.uid === generalUid);
          if (!gen) return;
          set({
            dispatches: [...dispatches.filter((d) => d.nodeId !== nodeId), { nodeId, generalUid, startedAt: Date.now() }],
            toast: `${GENERAL_MAP[gen.masterId].name}을(를) ${NODE_MAP[nodeId].name}에 파견했습니다!`,
          });
        },

        claimDispatch: (nodeId) => {
          const { dispatches, generals, resources, citadel } = get();
          const slot = dispatches.find((d) => d.nodeId === nodeId);
          if (!slot) return;
          const gen = generals.find((g) => g.uid === slot.generalUid);
          const node = NODE_MAP[nodeId];
          const region = REGIONS.find((r) => r.id === node?.regionId);
          if (!gen || !node || !region) return;

          const elapsedMin = Math.max(1, Math.floor((Date.now() - slot.startedAt) / 60000));
          const cappedMin = Math.min(480, elapsedMin);
          const master = GENERAL_MAP[gen.masterId];
          const hasTagBonus = master.tags.some((t) => region.bonusTags.includes(t));
          const mult = (1 + node.tier * 0.2) * (hasTagBonus ? 1.5 : 1.0) * (1 + citadel.warRoomLv * 0.1);

          const goldGain = Math.round(120 * cappedMin * mult);
          const stoneGain = Math.max(2, Math.round(1.5 * cappedMin * mult));
          const dustGain = Math.max(2, Math.round(0.8 * cappedMin * mult));

          set({
            resources: {
              ...resources,
              gold: resources.gold + goldGain,
              enhanceStone: resources.enhanceStone + stoneGain,
              gemDust: resources.gemDust + dustGain,
              wood: resources.wood + Math.round(stoneGain * 6),
              iron: resources.iron + Math.round(stoneGain * 4),
            },
            dispatches: dispatches.map((d) => (d.nodeId === nodeId ? { ...d, startedAt: Date.now() } : d)),
            toast: `[파견 수령] 금화 +${goldGain.toLocaleString()}, 강화석 +${stoneGain}, 보옥가루 +${dustGain}`,
          });
        },

        // ── 전투 개시 (거점 / 4대 특수 던전 / 시련의 탑 / 레이드 / 실서버 PvP)
        startNodeBattle: () => {
          const { selectedNodeId, selectedDecrees, citadel, tactics, worldDifficulty } = get();
          const node = NODE_MAP[selectedNodeId];
          if (!node) return;
          const diff: WorldDifficulty = worldDifficulty ?? 1;
          const enemyGrade = getNodeEnemyGrade(node.tier, diff);
          const enemyStep = Math.min(3, Math.max(1, node.tier - 1 + (diff - 1))) as StepLevel;
          const enemies: UnitSetupInput[] = node.enemies.map((mId, idx) => ({
            uid: `en_${idx}_${mId}`,
            master: GENERAL_MAP[mId],
            grade: enemyGrade,
            step: enemyStep,
            isBoss: node.type === 'boss' && idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: node.regionId,
            bossGimmick: node.bossGimmick,
            decrees: selectedDecrees,
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            worldDifficulty: diff,
          });
          set({ activeBattle: battle, battleMode: 'node', activeDungeon: null, lastDrop: null, activeTab: 'battle' });
        },

        startDungeonBattle: (dungeonId, tier) => {
          const { citadel, tactics } = get();
          const meta = SPECIAL_DUNGEONS.find((d) => d.id === dungeonId);
          if (!meta) return;
          const safeTier = Math.max(1, Math.min(DUNGEON_MAX_TIER, tier));
          const gradeByTier = safeTier >= 10 ? 'MR' : safeTier >= 8 ? 'LR' : safeTier >= 5 ? 'UR' : safeTier >= 4 ? 'SSR' : safeTier >= 3 ? 'SR' : safeTier >= 2 ? 'R' : 'N';
          const enemyScale = getDungeonEnemyStatScale(safeTier);
          const gimmick =
            safeTier >= 16 ? 'blood_reflect' :
            safeTier >= 11 ? 'speed_frenzy' :
            safeTier >= 8 ? 'blood_reflect' :
            safeTier >= 6 ? 'speed_frenzy' :
            safeTier >= 3 ? 'iron_shield' : undefined;
          const enemyTrLv = safeTier >= 11 ? Math.min(TRANSCEND_MAX_LV, Math.floor((safeTier - 10) * 0.8) + 1) : 0;
          const enemies: UnitSetupInput[] = meta.enemies.map((mId, idx) => ({
            uid: `dg_${dungeonId}_${idx}`,
            master: GENERAL_MAP[mId],
            grade: gradeByTier,
            step: (safeTier >= 5 ? 3 : Math.min(3, Math.max(1, safeTier))) as StepLevel,
            transcendLv: enemyTrLv,
            isBoss: idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: dungeonId === 'ancient_ruins' ? 'hanzhong_fog' : dungeonId === 'gem_mine' ? 'guandu_wall' : 'chibi_heat',
            bossGimmick: gimmick,
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyStatScale: enemyScale,
            enemyCritBonus: Math.min(95, (safeTier - 1) * 4),
            enemyCritDmgBonus: (safeTier - 1) * 24,
            enemyEffResBonus: Math.min(95, (safeTier - 1) * 4),
            dungeonTier: safeTier,
          });
          set({
            activeBattle: battle,
            battleMode: 'dungeon',
            activeDungeon: { id: dungeonId, tier: safeTier },
            lastDrop: null,
            activeTab: 'battle',
            toast: `[특수 던전] ${meta.name} ${safeTier}단계 (적 스탯 ×${enemyScale}) 입장!`,
          });
        },

        startTowerBattle: () => {
          const { towerFloor, citadel, tactics } = get();
          const floor = Math.max(1, towerFloor);
          const enemyGrade = floor >= 80 ? 'MR' : floor >= 55 ? 'LR' : floor >= 35 ? 'UR' : floor >= 20 ? 'SSR' : floor >= 10 ? 'SR' : floor >= 4 ? 'R' : 'N';
          const step = (floor >= 50 ? 3 : ((floor - 1) % 3) + 1) as StepLevel;
          const region = REGIONS[(floor - 1) % REGIONS.length];
          const gimmicks: NonNullable<NodeMaster['bossGimmick']>[] = ['iron_shield', 'speed_frenzy', 'blood_reflect', 'back_snipe', 'lightning_cc'];
          const startIdx = ((floor - 1) * 5) % Math.max(1, GENERALS.length - 5);
          const enemyScale = getTowerEnemyStatScale(floor);
          const enemyTrLv = enemyGrade === 'MR' && floor >= 100 ? Math.min(TRANSCEND_MAX_LV, Math.floor((floor - 90) / 10)) : 0;
          const enemies: UnitSetupInput[] = Array.from({ length: 5 }, (_, idx) => ({
            uid: `tw_${floor}_${idx}`,
            master: GENERALS[startIdx + idx],
            grade: enemyGrade,
            step,
            transcendLv: enemyTrLv,
            isBoss: floor % 5 === 0 && idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: region.id,
            bossGimmick: floor % 5 === 0 ? gimmicks[(Math.floor(floor / 5) - 1) % gimmicks.length] : undefined,
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyStatScale: enemyScale,
            enemyCritBonus: Math.min(85, Math.floor(floor * 0.85)),
            enemyCritDmgBonus: Math.min(280, Math.floor(floor * 2.1)),
            enemyEffResBonus: Math.min(85, Math.floor(floor * 0.7)),
            towerFloor: floor,
          });
          set({ activeBattle: battle, battleMode: 'tower', activeDungeon: null, lastDrop: null, activeTab: 'battle', toast: `시련의 탑 ${floor}층 (적 스탯 ×${enemyScale}) 도전!` });
        },

        startRaidBattle: () => {
          const { playMode, raidStage, soloRaidStage, citadel, tactics } = get();
          const activeStage = (playMode ?? 'multi') === 'solo' ? (soloRaidStage ?? 1) : raidStage;
          const bossIds = ['gen_lubu', 'gen_zhouyu', 'gen_caocao', 'gen_zuoci', 'gen_huatuo'];
          const enemies: UnitSetupInput[] = bossIds.map((mId, idx) => ({
            uid: `raid_${idx}`,
            master: GENERAL_MAP[mId],
            grade: activeStage >= 8 ? 'MR' : activeStage >= 6 ? 'LR' : activeStage >= 4 ? 'UR' : activeStage >= 2 ? 'SSR' : 'SR',
            step: 3 as StepLevel,
            isBoss: idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: activeStage % 2 === 1 ? 'chibi_heat' : 'xiliang_gale',
            bossGimmick: activeStage % 2 === 1 ? 'iron_shield' : 'speed_frenzy',
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyStatScale: Number((2.8 + (activeStage - 1) * 1.6).toFixed(2)),
            enemyCritBonus: Math.min(65, 18 + (activeStage - 1) * 6),
            enemyCritDmgBonus: Math.min(160, 35 + (activeStage - 1) * 16),
            enemyEffResBonus: Math.min(55, 15 + (activeStage - 1) * 5),
          });
          set({ activeBattle: battle, battleMode: 'raid', activeSiegeRegion: null, activeDungeon: null, lastDrop: null, activeTab: 'battle' });
        },

        startPvpBattle: (target) => {
          const { citadel, tactics, playMode } = get();
          const enemies: UnitSetupInput[] = target.deck
            .filter((u) => Boolean(GENERAL_MAP[u.masterId]))
            .slice(0, 5)
            .map((u, idx) => ({
              uid: `pvp_${idx}_${u.masterId}`,
              master: GENERAL_MAP[u.masterId],
              grade: u.grade,
              step: u.step,
              srBranchId: u.srBranchId,
              urBranchId: u.urBranchId,
            }));
          if (enemies.length === 0) return set({ toast: '상대 방어 덱 정보가 없습니다.' });

          const myPower = Math.max(1, computeCurrentPower().total);
          const targetPower = Math.max(1000, target.power ?? myPower);
          const powerRatio = targetPower / myPower;

          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: 'luoyang_night',
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyPowerRatioToAlly: powerRatio,
          });
          const label = (playMode ?? 'multi') === 'solo' ? 'AI 비무' : '사내 비무';
          set({
            activeBattle: battle,
            battleMode: 'pvp',
            activeSiegeRegion: null,
            activeDungeon: null,
            activePvpTarget: target,
            lastDrop: null,
            activeTab: 'battle',
            toast: `[${label}] ${target.nickname}님에게 도전!`,
          });
        },

        startSoloSiegeBattle: (regionId) => {
          const { citadel, tactics, soloAiCount, soloRegionOwners, soloAiGrowthTick, soloAiOverrides } = get();
          const owners = soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS;
          const ownerId = owners[regionId];
          if (ownerId === 'me') {
            return set({ toast: '이미 내가 점령 중인 권역입니다! (영지 생산량 +30% 적용 중)' });
          }
          const aiProfiles = buildSoloAiProfiles(soloAiGrowthTick ?? 0, soloAiOverrides ?? {}, soloAiCount ?? SOLO_AI_MAX_COUNT, owners);
          const defender = aiProfiles.find((p) => p.id === ownerId) ?? aiProfiles[0];
          const enemies: UnitSetupInput[] = defender.deck
            .filter((u) => Boolean(GENERAL_MAP[u.masterId]))
            .slice(0, 5)
            .map((u, idx) => ({
              uid: `siege_${idx}_${u.masterId}`,
              master: GENERAL_MAP[u.masterId],
              grade: u.grade,
              step: u.step,
            }));
          const regName = REGIONS.find((r) => r.id === regionId)?.shortName ?? regionId;
          const myPower = Math.max(1, computeCurrentPower().total);
          const powerRatio = (Math.max(1000, defender.power ?? myPower) / myPower) * 1.12; // 공성 수비(홈) 보너스 +12%
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId,
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyPowerRatioToAlly: powerRatio,
          });
          set({
            activeBattle: battle,
            battleMode: 'siege',
            activeSiegeRegion: regionId,
            activeDungeon: null,
            activePvpTarget: defender,
            lastDrop: null,
            activeTab: 'battle',
            toast: `[영토 공성전] ${defender.nickname}님이 수비 중인 [${regName}] 공략 개시!`,
          });
        },

        startDefenseBattle: () => {
          const { pendingInvasion, territories, citadel, tactics, soloAiCount, soloAiGrowthTick, soloAiOverrides, soloRegionOwners } = get();
          if (!pendingInvasion) return set({ toast: '현재 진행 중인 긴급 침공이 없습니다.' });
          const owners = soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS;
          const aiProfiles = buildSoloAiProfiles(soloAiGrowthTick ?? 0, soloAiOverrides ?? {}, soloAiCount ?? SOLO_AI_MAX_COUNT, owners);
          const attacker = aiProfiles.find((p) => p.id === pendingInvasion.attackerId) ?? aiProfiles[0];
          const enemies: UnitSetupInput[] = attacker.deck
            .filter((u) => Boolean(GENERAL_MAP[u.masterId]))
            .slice(0, 5)
            .map((u, idx) => ({
              uid: `def_${idx}_${u.masterId}`,
              master: GENERAL_MAP[u.masterId],
              grade: u.grade,
              step: u.step,
            }));
          const myPower = Math.max(1, computeCurrentPower().total);
          const powerRatio = Math.max(1000, attacker.power ?? myPower) / myPower;
          const regTerr = territories[pendingInvasion.regionId];
          const towerLv = regTerr?.defenseLv ?? 0;
          const hasSteward = Boolean(regTerr?.stewardGeneralUid);
          const regName = getRegionShortKr(pendingInvasion.regionId);
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: pendingInvasion.regionId,
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
            allyAccountBuffs: getMyAccountBuffs(),
            allyBeast: getActiveBeastParam(),
            enemyPowerRatioToAlly: powerRatio,
            allyDefenseSupport: { towerLv, hasSteward },
          });
          set({
            activeBattle: battle,
            battleMode: 'defense',
            activeSiegeRegion: pendingInvasion.regionId,
            activeDungeon: null,
            activePvpTarget: attacker,
            pendingInvasion: null,
            lastDrop: null,
            activeTab: 'battle',
            toast: `🛡️ [긴급 방어전] ${attacker.nickname}님의 [${regName}] 침공을 직접 요격합니다!`,
          });
        },

        autoResolveInvasion: () => {
          const { pendingInvasion, territories, soloRegionOwners, soloFeed, soloVsRecord } = get();
          if (!pendingInvasion) return;
          const owners = { ...(soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS) };
          const regName = getRegionShortKr(pendingInvasion.regionId);
          const myPower = computeCurrentPower().total;
          const regTerr = territories[pendingInvasion.regionId];
          const defenseBonusMult = 1 + (regTerr?.defenseLv ?? 0) * 0.05 + (regTerr?.stewardGeneralUid ? 0.06 : 0);
          const aiRoll = pendingInvasion.attackerPower * (0.9 + Math.random() * 0.45);
          const prevRec = (soloVsRecord ?? {})[pendingInvasion.attackerId] ?? { wins: 0, losses: 0 };

          if (aiRoll > myPower * defenseBonusMult) {
            owners[pendingInvasion.regionId] = pendingInvasion.attackerId;
            const msg = `🚨 [자동 방어 실패] ${pendingInvasion.attackerName}님이 내 [${regName}]을(를) 탈환했습니다!`;
            set({
              pendingInvasion: null,
              soloRegionOwners: owners,
              soloVsRecord: { ...(soloVsRecord ?? {}), [pendingInvasion.attackerId]: { wins: prevRec.wins, losses: prevRec.losses + 1 } },
              soloFeed: [{ id: `sf_${Date.now()}_invf`, text: msg, clap: 0, jealous: 0 }, ...(soloFeed ?? [])].slice(0, 15),
              toast: msg,
            });
          } else {
            const msg = `🛡️ [자동 방어 성공] ${pendingInvasion.attackerName}님의 [${regName}] 침공을 성채 수비대가 막아냈습니다!`;
            set({
              pendingInvasion: null,
              soloVsRecord: { ...(soloVsRecord ?? {}), [pendingInvasion.attackerId]: { wins: prevRec.wins + 1, losses: prevRec.losses } },
              soloFeed: [{ id: `sf_${Date.now()}_invs`, text: msg, clap: 1, jealous: 0 }, ...(soloFeed ?? [])].slice(0, 15),
              toast: msg,
            });
          }
        },

        sweepDungeon: (dungeonId, tier, times = 5) => {
          const { clearedDungeonMaxTier, resources, gems } = get();
          const maxCleared = (clearedDungeonMaxTier ?? {})[dungeonId] ?? 0;
          if (tier > maxCleared) {
            return set({ toast: `${tier}단계를 먼저 1회 클리어해야 소탕할 수 있습니다.` });
          }
          const safeTimes = Math.max(1, Math.min(10, times));
          const rm = tier <= 5 ? tier : tier <= 10 ? 5 + (tier - 5) * 2.5 : tier <= 20 ? 17.5 + (tier - 10) * 6.0 : tier <= 30 ? 77.5 + (tier - 20) * 14.0 : 217.5 + (tier - 30) * 30.0;
          if (dungeonId === 'gold_convoy') {
            const g = Math.round(2500 * rm * safeTimes);
            const es = Math.round(12 * rm * safeTimes);
            const wd = Math.round(80 * rm * safeTimes);
            const ir = Math.round(60 * rm * safeTimes);
            set({
              resources: { ...resources, gold: resources.gold + g, enhanceStone: resources.enhanceStone + es, wood: resources.wood + wd, iron: resources.iron + ir },
              toast: `⚡ [황금 수송로 ${tier}단계 ×${safeTimes} 소탕!] 금화 +${g.toLocaleString()}G · 목재 +${wd} · 철광 +${ir} · 강화석 +${es}`,
            });
          } else if (dungeonId === 'gem_mine') {
            const dust = Math.round(20 * rm * safeTimes);
            const gemTier = (tier >= 36 ? 8 : tier >= 28 ? 7 : tier >= 21 ? 6 : tier >= 15 ? 5 : tier >= 10 ? 4 : tier >= 6 ? 3 : tier >= 3 ? 2 : 1) as GemTier;
            const newGems: UserGem[] = Array.from({ length: safeTimes }, (_, idx) => ({
              uid: `gem_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
              type: randomGemType(),
              tier: gemTier,
            }));
            set({
              resources: { ...resources, gemDust: resources.gemDust + dust },
              gems: [...newGems, ...gems],
              toast: `⚡ [보옥 광산 ${tier}단계 ×${safeTimes} 소탕!] ${GEM_TIER_NAME[gemTier]} 보옥 ${safeTimes}개 · 보옥가루 +${dust}`,
            });
          } else if (dungeonId === 'ancient_ruins') {
            const rs = Math.round(14 * rm * safeTimes);
            const ps = Math.round(3 * rm * safeTimes);
            set({
              resources: { ...resources, relicShards: resources.relicShards + rs, promoteStone: resources.promoteStone + ps },
              toast: `⚡ [고대 유적 ${tier}단계 ×${safeTimes} 소탕!] 유물조각 +${rs} · 승급석 +${ps}`,
            });
          } else if (dungeonId === 'tactics_academy') {
            const tp = (tier >= 36 ? 28 : tier >= 31 ? 22 : tier >= 26 ? 17 : tier >= 22 ? 13 : tier >= 18 ? 10 : tier >= 14 ? 8 : tier >= 11 ? 6 : tier >= 9 ? 5 : tier >= 7 ? 4 : tier >= 5 ? 3 : tier >= 3 ? 2 : 1) * safeTimes;
            const us = Math.round(4 * rm * safeTimes);
            set({
              resources: { ...resources, tacticsPoints: resources.tacticsPoints + tp, universalShards: resources.universalShards + us },
              toast: `⚡ [병법 서원 ${tier}단계 ×${safeTimes} 소탕!] 병법P +${tp} · 만능조각 +${us}`,
            });
          }
        },

        setActiveBattle: (b) => set({ activeBattle: b }),

        finishBattle: (finalState) => {
          const {
            playMode, battleMode, activeDungeon, activeSiegeRegion, selectedNodeId, selectedDecrees, generals, items, discoveredItemIds,
            resources, gems, unlockedNodeIds, clearedNodeIds, worldDifficulty, unlockedWorldDifficulty,
            difficultyUnlockedNodes, difficultyClearedNodes, myRaidBestDamage, raidStage, raidMaxHp,
            remoteRaidEntries, nickname, userId, feed, citadel, towerFloor,
            activePvpTarget, pvpPoints, pvpWins, pvpLosses, regionRecords, remotePlayers,
            soloPvpPoints, soloPvpWins, soloPvpLosses, soloRaidStage, soloRaidMaxHp, soloMyRaidBestDamage,
            soloFeed, soloRegionOwners, soloAiCount, soloAiGrowthTick, soloAiOverrides,
          } = get();
          const isSolo = (playMode ?? 'multi') === 'solo';

          // 0) 장판파 무한 웨이브 보상
          if (battleMode === 'wave') {
            const w = get().activeWaveNumber ?? 1;
            if (finalState.status !== 'victory') {
              return set({ toast: `🛡️ [장판파 ${w}웨이브 종료] 최고 기록: ${get().waveBest ?? 0}웨이브! 재정비 후 재도전하세요.` });
            }
            bumpDaily('win_battles', 1);
            const rw = getWaveClearRewards(w);
            const curStones = get().beastStones ?? 30;
            const curMaps = get().treasureMaps ?? { common: 3, rare: 1, mythic: 0 };
            const nextMaps = { ...curMaps };
            if (rw.mapDrop) nextMaps[rw.mapDrop] = (nextMaps[rw.mapDrop] ?? 0) + 1;
            const newItems: UserItem[] = [];
            if (rw.dropItem) {
              const picked = ITEMS[Math.floor(Math.random() * ITEMS.length)];
              const g: ItemGrade = w >= 35 ? 'CELESTIAL' : w >= 25 ? 'ANCIENT' : w >= 15 ? 'MYTHIC' : w >= 10 ? 'LEGENDARY' : 'EPIC';
              if (picked) newItems.push(createItemInstance(picked, g, 16 + citadel.forgeLv * 3));
            }
            const nextDisc = Array.from(new Set([...discoveredItemIds, ...newItems.map((i) => i.masterId)]));
            const nextBest = Math.max(get().waveBest ?? 0, w);
            set({
              waveBest: nextBest,
              activeWaveNumber: w + 1,
              resources: {
                ...resources,
                gold: resources.gold + rw.gold,
                enhanceStone: resources.enhanceStone + rw.enhanceStone,
                promoteStone: resources.promoteStone + rw.promoteStone,
              },
              beastStones: curStones + rw.beastStones,
              treasureMaps: nextMaps,
              items: [...newItems, ...items],
              discoveredItemIds: nextDisc,
              toast: `🛡️ [장판파 ${w}웨이브 돌파!] 영석 +${rw.beastStones} · 금화 +${rw.gold.toLocaleString()}G${newItems.length > 0 ? ' · ★고급 장비 획득!' : ''}${rw.mapDrop ? ' · 🗺️보물지도!' : ''}`,
            });
            return;
          }

          // 0.5) 거대 월드 보스(마신 여포) 10R 딜량 정산
          if (battleMode === 'world_boss') {
            const dmg = finalState.totalAllyDamage;
            const prevBest = get().worldBossBestDmg ?? 0;
            const nextBest = Math.max(prevBest, dmg);
            const stonesGain = Math.max(6, Math.min(45, Math.floor(Math.log10(Math.max(1000, dmg)) * 5)));
            const goldGain = Math.min(80000, 6000 + Math.round(dmg * 0.004));
            set({
              worldBossBestDmg: nextBest,
              beastStones: (get().beastStones ?? 30) + stonesGain,
              resources: { ...resources, gold: resources.gold + goldGain },
              toast: `🐉 [마신 여포 측정 완료!] 10R 딜량 ${dmg.toLocaleString()}${dmg > prevBest ? ' (신기록!)' : ''} · 영석 +${stonesGain}`,
            });
            return;
          }

          // 1) 4대 특수 던전 보상 (1~10단계 고배율 보상 + 소탕 해금 기록)
          if (battleMode === 'dungeon' && activeDungeon) {
            if (finalState.status !== 'victory') return set({ toast: '던전 공략 실패! 내실·보옥·신기를 강화해 재도전하세요.' });
            bumpDaily('win_battles', 1);
            const t = activeDungeon.tier;
            const prevMaxMap = get().clearedDungeonMaxTier ?? { gold_convoy: 0, gem_mine: 0, ancient_ruins: 0, tactics_academy: 0 };
            const nextMaxMap = { ...prevMaxMap, [activeDungeon.id]: Math.max(prevMaxMap[activeDungeon.id] ?? 0, t) };
            set({ clearedDungeonMaxTier: nextMaxMap, beastStones: (get().beastStones ?? 30) + Math.max(2, Math.floor(t * 1.2)) });
            const rm = t <= 5 ? t : t <= 10 ? 5 + (t - 5) * 2.5 : t <= 20 ? 17.5 + (t - 10) * 6.0 : t <= 30 ? 77.5 + (t - 20) * 14.0 : 217.5 + (t - 30) * 30.0;
            if (activeDungeon.id === 'gold_convoy') {
              const g = Math.round(2500 * rm);
              const es = Math.round(12 * rm);
              const wd = Math.round(80 * rm);
              const ir = Math.round(60 * rm);
              set({ resources: { ...resources, gold: resources.gold + g, enhanceStone: resources.enhanceStone + es, wood: resources.wood + wd, iron: resources.iron + ir }, toast: `[황금 수송로 ${t}단계 클리어!] 금화 +${g.toLocaleString()}G, 목재 +${wd}, 철광 +${ir}, 강화석 +${es}` });
            } else if (activeDungeon.id === 'gem_mine') {
              const dust = Math.round(20 * rm);
              const gemTier = (t >= 36 ? 8 : t >= 28 ? 7 : t >= 21 ? 6 : t >= 15 ? 5 : t >= 10 ? 4 : t >= 6 ? 3 : t >= 3 ? 2 : 1) as GemTier;
              const newGem: UserGem = { uid: `gem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, type: randomGemType(), tier: gemTier };
              set({
                resources: { ...resources, gemDust: resources.gemDust + dust },
                gems: [newGem, ...gems],
                toast: `[보옥 광산 ${t}단계 클리어!] ${GEM_TIER_NAME[gemTier]} ${GEM_TYPE_META[newGem.type].name} + 보옥가루 +${dust}`,
              });
            } else if (activeDungeon.id === 'ancient_ruins') {
              const rs = Math.round(14 * rm);
              const ps = Math.round(3 * rm);
              set({ resources: { ...resources, relicShards: resources.relicShards + rs, promoteStone: resources.promoteStone + ps }, toast: `[고대 유적 ${t}단계 클리어!] 유물 조각 +${rs}, 승급석 +${ps}` });
            } else if (activeDungeon.id === 'tactics_academy') {
              const tp = t >= 36 ? 28 : t >= 31 ? 22 : t >= 26 ? 17 : t >= 22 ? 13 : t >= 18 ? 10 : t >= 14 ? 8 : t >= 11 ? 6 : t >= 9 ? 5 : t >= 7 ? 4 : t >= 5 ? 3 : t >= 3 ? 2 : 1;
              const us = Math.round(4 * rm);
              set({ resources: { ...resources, tacticsPoints: resources.tacticsPoints + tp, universalShards: resources.universalShards + us }, toast: `[병법 서원 ${t}단계 클리어!] 병법P +${tp}, 만능조각 +${us}` });
            }
            return;
          }

          // 1.4) 긴급 영토 방어전 (직접 요격)
          if (battleMode === 'defense' && activeSiegeRegion) {
            bumpDaily('pvp_duel', 1);
            const regName = getRegionShortKr(activeSiegeRegion);
            const attackerId = activePvpTarget?.id ?? '';
            const attackerName = activePvpTarget?.nickname ?? '침공군';
            const prevRecMap = get().soloVsRecord ?? {};
            const prevRec = attackerId ? (prevRecMap[attackerId] ?? { wins: 0, losses: 0 }) : null;
            if (finalState.status === 'victory') {
              const msg = `🛡️ [긴급 방어 성공!] ${nickname}님이 ${attackerName}님의 [${regName}] 침공을 직접 격퇴했습니다!`;
              set({
                defenseWins: (get().defenseWins ?? 0) + 1,
                ...(attackerId && prevRec ? { soloVsRecord: { ...prevRecMap, [attackerId]: { wins: prevRec.wins + 1, losses: prevRec.losses } } } : {}),
                resources: {
                  ...resources,
                  gold: resources.gold + 2400,
                  wood: resources.wood + 100,
                  iron: resources.iron + 80,
                  promoteStone: resources.promoteStone + 4,
                },
                soloFeed: [{ id: `sf_${Date.now()}_defw`, text: msg, clap: 1, jealous: 0 }, ...(soloFeed ?? [])].slice(0, 15),
                toast: `[${regName} 방어 성공!] 금화 +2,400G · 목재 +100 · 철광 +80 · 승급석 +4`,
              });
            } else {
              const nextOwners: Record<RegionId, string> = {
                ...(soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS),
                ...(attackerId ? { [activeSiegeRegion]: attackerId } : {}),
              };
              const msg = `🚨 [방어전 패배] ${attackerName}님에게 [${regName}] 영토를 빼앗겼습니다!`;
              set({
                soloRegionOwners: nextOwners,
                ...(attackerId && prevRec ? { soloVsRecord: { ...prevRecMap, [attackerId]: { wins: prevRec.wins, losses: prevRec.losses + 1 } } } : {}),
                soloFeed: [{ id: `sf_${Date.now()}_defl`, text: msg, clap: 0, jealous: 0 }, ...(soloFeed ?? [])].slice(0, 15),
                toast: msg,
              });
            }
            return;
          }

          // 1.5) AI 솔로 8대 권역 직접 공성전 (땅따먹기)
          if (battleMode === 'siege' && activeSiegeRegion) {
            bumpDaily('pvp_duel', 1);
            const regName = REGIONS.find((r) => r.id === activeSiegeRegion)?.shortName ?? activeSiegeRegion;
            const targetName = activePvpTarget?.nickname ?? '수비군';
            const tick = soloAiGrowthTick ?? 0;
            const ov = soloAiOverrides ?? {};
            const { nextOverrides, feedText } = generateSoloAiTickUpdate(tick, ov, soloAiCount ?? SOLO_AI_MAX_COUNT, computeCurrentPower().total);

            if (finalState.status === 'victory') {
              const nextOwners: Record<RegionId, string> = {
                ...(soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS),
                [activeSiegeRegion]: 'me',
              };
              const ownedCount = Object.values(nextOwners).filter((v) => v === 'me').length;
              const msg =
                ownedCount >= 8
                  ? `👑 ${nickname}님이 ${targetName}님의 [${regName}]까지 함락해 8대 권역 천하통일(8/8)을 달성했습니다!`
                  : `${nickname}님이 ${targetName}님의 [${regName}]을(를) 함락하고 새 태수에 올랐습니다! (${ownedCount}/8)`;
              const vsId = activePvpTarget?.id;
              const prevVsMap = get().soloVsRecord ?? {};
              const prevVs = vsId ? (prevVsMap[vsId] ?? { wins: 0, losses: 0 }) : null;
              set({
                soloRegionOwners: nextOwners,
                ...(vsId && prevVs ? { soloVsRecord: { ...prevVsMap, [vsId]: { wins: prevVs.wins + 1, losses: prevVs.losses } } } : {}),
                soloAiGrowthTick: tick + 1,
                soloAiOverrides: nextOverrides,
                resources: {
                  ...resources,
                  gold: resources.gold + 3200,
                  wood: resources.wood + 120,
                  iron: resources.iron + 90,
                  universalShards: resources.universalShards + 5,
                  relicShards: resources.relicShards + 8,
                },
                soloFeed: [
                  { id: `sf_${Date.now()}_s`, text: msg, clap: 1, jealous: 0 },
                  { id: `sf_${Date.now()}_ai`, text: feedText, clap: 0, jealous: 0 },
                  ...(soloFeed ?? []),
                ].slice(0, 15),
                toast: `[${regName} 함락 성공!] 태수 등극(영지 생산 +30% · 공/체/방 +${TERRITORY_STAT_PCT_PER_REGION}%) · 금화 +3,200G · 목재 +120 · 철광 +90`,
              });
            } else {
              const vsId = activePvpTarget?.id;
              const prevVsMap = get().soloVsRecord ?? {};
              const prevVs = vsId ? (prevVsMap[vsId] ?? { wins: 0, losses: 0 }) : null;
              set({
                ...(vsId && prevVs ? { soloVsRecord: { ...prevVsMap, [vsId]: { wins: prevVs.wins, losses: prevVs.losses + 1 } } } : {}),
                soloAiGrowthTick: tick + 1,
                soloAiOverrides: nextOverrides,
                toast: `${targetName}님의 [${regName}] 수비선을 뚫지 못했습니다. 전투력을 더 키워 재도전하세요!`,
              });
            }
            return;
          }

          // 2) 비무 PvP (사내 멀티 / AI 솔로 분리)
          if (battleMode === 'pvp') {
            bumpDaily('pvp_duel', 1);
            const targetName = activePvpTarget?.nickname ?? '상대';

            if (isSolo) {
              const curPts = soloPvpPoints ?? 1000;
              const curWins = soloPvpWins ?? 0;
              const curLosses = soloPvpLosses ?? 0;
              const tick = soloAiGrowthTick ?? 0;
              const ov = soloAiOverrides ?? {};
              const { nextOverrides, feedText } = generateSoloAiTickUpdate(tick, ov, soloAiCount ?? SOLO_AI_MAX_COUNT, computeCurrentPower().total);

              if (finalState.status === 'victory') {
                const gainPts = activePvpTarget && activePvpTarget.pvpPoints >= curPts ? 38 : 22;
                const nextPts = curPts + gainPts;
                if (activePvpTarget?.id) {
                  const prevT = nextOverrides[activePvpTarget.id] ?? { pvpPointsDelta: 0, raidDamage: 0 };
                  nextOverrides[activePvpTarget.id] = { ...prevT, pvpPointsDelta: prevT.pvpPointsDelta - 12 };
                }
                const aiAfter = buildSoloAiProfiles(tick + 1, nextOverrides, soloAiCount ?? SOLO_AI_MAX_COUNT, soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS);
                const topAi = [...aiAfter].sort((a, b) => b.pvpPoints - a.pvpPoints)[0];
                const isNewFirst = !topAi || nextPts > topAi.pvpPoints;
                const msg = isNewFirst
                  ? `👑 ${nickname}님이 ${targetName}님을 꺾고 AI 리그 비무 1위(${nextPts}점)에 올랐습니다!`
                  : `${nickname}님이 AI 비무에서 ${targetName}님을 격파했습니다! (+${gainPts}점)`;
                const vsId = activePvpTarget?.id;
                const prevVsMap = get().soloVsRecord ?? {};
                const prevVs = vsId ? (prevVsMap[vsId] ?? { wins: 0, losses: 0 }) : null;
                set({
                  ...(vsId && prevVs ? { soloVsRecord: { ...prevVsMap, [vsId]: { wins: prevVs.wins + 1, losses: prevVs.losses } } } : {}),
                  soloPvpPoints: nextPts,
                  soloPvpWins: curWins + 1,
                  soloAiGrowthTick: tick + 1,
                  soloAiOverrides: nextOverrides,
                  resources: { ...resources, gold: resources.gold + 1800, universalShards: resources.universalShards + 3, relicShards: resources.relicShards + 5 },
                  soloFeed: [
                    { id: `sf_${Date.now()}_w`, text: msg, clap: 1, jealous: 0 },
                    { id: `sf_${Date.now()}_t`, text: feedText, clap: 0, jealous: 0 },
                    ...(soloFeed ?? []),
                  ].slice(0, 15),
                  toast: `AI 비무 승리! +${gainPts}점 (금화 +1,800, 만능 +3, 유물조각 +5)`,
                });
              } else {
                const vsId = activePvpTarget?.id;
                const prevVsMap = get().soloVsRecord ?? {};
                const prevVs = vsId ? (prevVsMap[vsId] ?? { wins: 0, losses: 0 }) : null;
                set({
                  ...(vsId && prevVs ? { soloVsRecord: { ...prevVsMap, [vsId]: { wins: prevVs.wins, losses: prevVs.losses + 1 } } } : {}),
                  soloPvpPoints: Math.max(800, curPts - 10),
                  soloPvpLosses: curLosses + 1,
                  soloAiGrowthTick: tick + 1,
                  soloAiOverrides: nextOverrides,
                  toast: `${targetName}님에게 패배 (-10점). 전투력 내역 비교로 약점을 보완해 보세요!`,
                });
              }
              return;
            }

            if (finalState.status === 'victory') {
              const gainPts = activePvpTarget && activePvpTarget.pvpPoints >= pvpPoints ? 35 : 20;
              const nextPts = pvpPoints + gainPts;
              const topOther = remotePlayers.filter((p) => p.id !== userId).sort((a, b) => b.pvpPoints - a.pvpPoints)[0];
              const isNewFirst = !topOther || nextPts > topOther.pvpPoints;
              const msg = isNewFirst
                ? `${nickname}님이 ${targetName}님을 꺾고 사내 비무 1위(${nextPts}점)에 등극했습니다!`
                : `${nickname}님이 사내 비무에서 ${targetName}님을 격파했습니다! (+${gainPts}점)`;
              if ((get().playMode ?? 'multi') === 'multi') void pushActivityFeed(userId, msg);
              set({
                pvpPoints: nextPts,
                pvpWins: pvpWins + 1,
                resources: { ...resources, gold: resources.gold + 1800, universalShards: resources.universalShards + 3, relicShards: resources.relicShards + 5 },
                feed: [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...feed].slice(0, 15),
                toast: `비무 승리! +${gainPts}점 (금화 +1,800, 만능 +3, 유물조각 +5)`,
              });
            } else {
              set({
                pvpPoints: Math.max(800, pvpPoints - 10),
                pvpLosses: pvpLosses + 1,
                toast: `${targetName}님에게 패배 (-10점). 전투력 내역서에서 부족한 성장 축을 확인해 보세요!`,
              });
            }
            void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
            return;
          }

          // 3) 시련의 탑
          if (battleMode === 'tower') {
            if (finalState.status !== 'victory') return set({ toast: `시련의 탑 ${towerFloor}층 공략 실패.` });
            bumpDaily('win_battles', 1);
            const goldGain = 2200 + towerFloor * 380;
            const shardGain = towerFloor % 5 === 0 ? 15 : 5;
            const relicGain = 8 + towerFloor * 2;
            const tpGain = towerFloor % 2 === 1 ? 1 : 2;
            const nextFloor = towerFloor + 1;
            set({
              towerFloor: nextFloor,
              resources: {
                ...resources,
                gold: resources.gold + goldGain,
                universalShards: resources.universalShards + shardGain,
                relicShards: resources.relicShards + relicGain,
                wood: resources.wood + 40 + towerFloor * 8,
                iron: resources.iron + 30 + towerFloor * 6,
                tacticsPoints: resources.tacticsPoints + tpGain,
              },
              toast: `시련의 탑 ${towerFloor}층 돌파! (금화 +${goldGain.toLocaleString()}, 유물 +${relicGain}, 병법P +${tpGain})`,
            });
            void get().syncMyProfileToServer();
            return;
          }

          // 4) 레이드 (사내 멀티 / AI 솔로 분리)
          if (battleMode === 'raid') {
            if (isSolo) {
              const curStage = soloRaidStage ?? 1;
              const curMaxHp = soloRaidMaxHp ?? 120000;
              const curBest = soloMyRaidBestDamage ?? 0;
              const tick = soloAiGrowthTick ?? 0;
              const ov = soloAiOverrides ?? {};
              const { nextOverrides } = generateSoloAiTickUpdate(tick, ov, soloAiCount ?? SOLO_AI_MAX_COUNT, computeCurrentPower().total);
              const newBest = Math.max(curBest, finalState.totalAllyDamage);
              const aiRaidEntries = buildSoloAiRaidEntries(tick + 1, nextOverrides, soloAiCount ?? SOLO_AI_MAX_COUNT);
              const topAiSum = aiRaidEntries.slice(0, 3).reduce((acc, e) => acc + e.maxDamage, 0);
              if (topAiSum + newBest >= curMaxHp) {
                const msg = `${nickname}님이 아이돌 라이벌들과 합심해 ${curStage}단계 솔로 레이드 보스를 격파했습니다!`;
                set({
                  soloRaidStage: curStage + 1,
                  soloRaidMaxHp: Math.round(curMaxHp * 1.45),
                  soloMyRaidBestDamage: 0,
                  soloAiGrowthTick: tick + 1,
                  soloAiOverrides: nextOverrides,
                  resources: { ...resources, promoteStone: resources.promoteStone + 15, relicShards: resources.relicShards + 30, tacticsPoints: resources.tacticsPoints + 2 },
                  soloFeed: [{ id: `sf_${Date.now()}_r`, text: msg, clap: 1, jealous: 0 }, ...(soloFeed ?? [])].slice(0, 15),
                  toast: `솔로 레이드 ${curStage}단계 격파! (승급석 +15, 유물조각 +30, 병법P +2)`,
                });
              } else {
                set({
                  soloMyRaidBestDamage: newBest,
                  soloAiGrowthTick: tick + 1,
                  soloAiOverrides: nextOverrides,
                  toast: `솔로 레이드 기록: ${finalState.totalAllyDamage.toLocaleString()} 피해`,
                });
              }
              return;
            }

            const newBest = Math.max(myRaidBestDamage, finalState.totalAllyDamage);
            void syncRaidDamage(userId, raidStage, newBest, buildMyDeckSnapshot());
            const othersDmg = remoteRaidEntries.filter((e) => e.userId !== userId).reduce((s, c) => s + c.maxDamage, 0);
            if (othersDmg + newBest >= raidMaxHp) {
              const msg = `${nickname}님이 ${raidStage}단계 사내 레이드 보스 막타 격파!`;
              if ((get().playMode ?? 'multi') === 'multi') void pushActivityFeed(userId, msg);
              set({
                raidStage: raidStage + 1,
                raidMaxHp: Math.round(raidMaxHp * 1.45),
                myRaidBestDamage: 0,
                resources: { ...resources, promoteStone: resources.promoteStone + 15, relicShards: resources.relicShards + 30, tacticsPoints: resources.tacticsPoints + 2 },
                feed: [{ id: `f_${Date.now()}`, text: msg, clap: 1, jealous: 0 }, ...feed].slice(0, 15),
                toast: `레이드 ${raidStage}단계 격파! (승급석 +15, 유물조각 +30, 병법P +2)`,
              });
            } else {
              set({ myRaidBestDamage: newBest, toast: `레이드 기록: ${finalState.totalAllyDamage.toLocaleString()} 피해` });
            }
            void get().refreshServerLeaderboard();
            return;
          }

          // 5) 8대 권역 거점 전투
          if (finalState.status !== 'victory') return;
          bumpDaily('win_battles', 1);
          const before = computeCurrentPower().total;
          const node = NODE_MAP[selectedNodeId];
          const diff: WorldDifficulty = worldDifficulty ?? 1;
          const diffMatMult = diff <= 5 ? 1 + (diff - 1) * 0.45 : 2.8 + (diff - 5) * 1.4;
          const risk = calculateRiskLevel(selectedDecrees);
          const drop = rollBattleRewards({
            node,
            decrees: selectedDecrees,
            allItems: ITEMS,
            allGenerals: GENERALS,
            isBountifulRegion: node.regionId === 'chibi_heat',
            warRoomBonusPct: citadel.warRoomLv * 10,
            forgeGoldBonus: citadel.forgeLv * 3,
            worldDifficulty: diff,
          });

          const prevDiffCleared = diff === 1 ? clearedNodeIds : (difficultyClearedNodes?.[diff] ?? []);
          const prevDiffUnlocked = diff === 1 ? unlockedNodeIds : (difficultyUnlockedNodes?.[diff] ?? ['chibi_1']);
          const isFirstClear = !prevDiffCleared.includes(node.id);
          let nextResources: PlayerResources = {
            ...resources,
            gold: resources.gold + drop.gold,
            enhanceStone: resources.enhanceStone + drop.enhanceStone,
            promoteStone: resources.promoteStone + drop.promoteStone,
            reforgeStone: resources.reforgeStone + drop.reforgeStone,
            gemDust: resources.gemDust + Math.round((4 + node.tier) * diffMatMult),
            relicShards: resources.relicShards + Math.round((node.type === 'boss' ? 12 : 3) * diffMatMult),
            wood: resources.wood + Math.round((25 + node.tier * 12) * diffMatMult),
            iron: resources.iron + Math.round((18 + node.tier * 10) * diffMatMult),
            tacticsPoints: resources.tacticsPoints + (isFirstClear ? 1 : 0),
          };
          let nextGenerals: UserGeneral[] = [...generals];
          let finalDrop: BattleDropResult = drop;

          if (drop.capturedGeneral) {
            const master = GENERAL_MAP[drop.capturedGeneral.masterId];
            if (master) {
              const merged = mergeGeneralAcquisition({
                generals: nextGenerals,
                resources: nextResources,
                master,
                pulledGrade: drop.capturedGeneral.grade,
                uidSuffix: `cap_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              });
              nextGenerals = merged.generals;
              nextResources = merged.resources;
              finalDrop = {
                ...drop,
                capturedGeneral: {
                  masterId: master.id,
                  name: master.name,
                  grade: drop.capturedGeneral.grade,
                  outcome: merged.entry.outcome,
                  previousGrade: merged.entry.previousGrade,
                  shardsGained: merged.entry.shardsGained,
                },
              };
            }
          }

          const nextDiscovered = Array.from(new Set([...discoveredItemIds, ...drop.droppedItems.map((i) => i.masterId)]));

          let nextRegionRecords = regionRecords;
          let nextFeed = feed;
          if (node.type === 'boss') {
            const prevRec = regionRecords[node.regionId];
            const isBetter = !prevRec || risk > prevRec.risk || (risk === prevRec.risk && finalState.round < prevRec.rounds);
            if (isBetter) {
              nextRegionRecords = { ...regionRecords, [node.regionId]: { risk, rounds: finalState.round, updatedAt: Date.now() } };
              const regName = REGIONS.find((r) => r.id === node.regionId)?.shortName ?? node.regionId;
              const msg = `${nickname}님이 [${regName}] 보스를 위험도 ${risk}단계(${finalState.round}R)로 격파해 태수 기록을 경신했습니다!`;
              if ((get().playMode ?? 'multi') === 'multi') void pushActivityFeed(userId, msg);
              nextFeed = [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...nextFeed].slice(0, 15);
            }
          }

          const nextDiffCleared = Array.from(new Set([...prevDiffCleared, node.id]));
          const nextDiffUnlocked = Array.from(new Set([...prevDiffUnlocked, ...node.neighbors]));
          const baseDiffClearedMap: Record<WorldDifficulty, string[]> = {
            1: difficultyClearedNodes?.[1] ?? clearedNodeIds,
            2: difficultyClearedNodes?.[2] ?? [],
            3: difficultyClearedNodes?.[3] ?? [],
            4: difficultyClearedNodes?.[4] ?? [],
            5: difficultyClearedNodes?.[5] ?? [],
            6: difficultyClearedNodes?.[6] ?? [],
            7: difficultyClearedNodes?.[7] ?? [],
            8: difficultyClearedNodes?.[8] ?? [],
            9: difficultyClearedNodes?.[9] ?? [],
            10: difficultyClearedNodes?.[10] ?? [],
          };
          const baseDiffUnlockedMap: Record<WorldDifficulty, string[]> = {
            1: difficultyUnlockedNodes?.[1] ?? unlockedNodeIds,
            2: difficultyUnlockedNodes?.[2] ?? ['chibi_1'],
            3: difficultyUnlockedNodes?.[3] ?? ['chibi_1'],
            4: difficultyUnlockedNodes?.[4] ?? ['chibi_1'],
            5: difficultyUnlockedNodes?.[5] ?? ['chibi_1'],
            6: difficultyUnlockedNodes?.[6] ?? ['chibi_1'],
            7: difficultyUnlockedNodes?.[7] ?? ['chibi_1'],
            8: difficultyUnlockedNodes?.[8] ?? ['chibi_1'],
            9: difficultyUnlockedNodes?.[9] ?? ['chibi_1'],
            10: difficultyUnlockedNodes?.[10] ?? ['chibi_1'],
          };
          baseDiffClearedMap[diff] = nextDiffCleared;
          baseDiffUnlockedMap[diff] = nextDiffUnlocked;

          let nextUnlockedDiff: WorldDifficulty = Math.max(unlockedWorldDifficulty ?? 1, diff) as WorldDifficulty;
          let unlockToast: string | undefined;
          if (nextDiffCleared.length >= NODES.length && diff < WORLD_DIFFICULTY_MAX) {
            const candidate = (diff + 1) as WorldDifficulty;
            if (candidate > nextUnlockedDiff) {
              nextUnlockedDiff = candidate;
              const nextMeta = getWorldDifficultyMeta(candidate);
              unlockToast = `🎉 [${getWorldDifficultyMeta(diff).name}] 80거점 완전 정복! 새 난이도 [${nextMeta.badge}. ${nextMeta.name}] 해금!`;
              const uMsg = `${nickname}님이 [${getWorldDifficultyMeta(diff).name}] 80거점을 완전 정복하고 [${nextMeta.name}] 난이도를 해금했습니다!`;
              if ((get().playMode ?? 'multi') === 'multi') void pushActivityFeed(userId, uMsg);
              nextFeed = [{ id: `f_${Date.now()}_diff`, text: uMsg, clap: 1, jealous: 0 }, ...nextFeed].slice(0, 15);
            }
          }

          set({
            resources: nextResources,
            items: [...drop.droppedItems, ...items],
            discoveredItemIds: nextDiscovered,
            generals: nextGenerals,
            unlockedNodeIds: diff === 1 ? nextDiffUnlocked : unlockedNodeIds,
            clearedNodeIds: diff === 1 ? nextDiffCleared : clearedNodeIds,
            unlockedWorldDifficulty: nextUnlockedDiff,
            difficultyUnlockedNodes: baseDiffUnlockedMap,
            difficultyClearedNodes: baseDiffClearedMap,
            regionRecords: nextRegionRecords,
            lastDrop: finalDrop,
            feed: nextFeed,
            ...(unlockToast ? { toast: unlockToast } : {}),
          });
          notifyPowerGain(before);
          if (node.type === 'boss') void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
        },

        // ── 장수 & 장비 육성
        doUpgradeGeneralStep: (uid) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const before = computeCurrentPower().total;
          const res = upgradeGeneralStep(target, resources);
          if (!res.ok) return set({ toast: res.error });
          set({ generals: generals.map((g) => (g.uid === uid ? res.general : g)), resources: res.resources, toast: `${GENERAL_MAP[target.masterId].name} ${res.general.step}단계 달성!` });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doPromoteGeneral: (uid, branchId) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const before = computeCurrentPower().total;
          const res = promoteGeneralGrade(target, resources, branchId);
          if (!res.ok) return set({ toast: res.error });
          set({
            generals: generals.map((g) => (g.uid === uid ? res.general : g)),
            resources: res.resources,
            toast: `${GENERAL_MAP[target.masterId].name} ${res.general.grade} 등급 승급! (도감 내실 자동 상승)`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doTranscendGeneral: (uid) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const before = computeCurrentPower().total;
          const res = transcendGeneral(target, resources);
          if (!res.ok) return set({ toast: res.error });
          set({
            generals: generals.map((g) => (g.uid === uid ? res.general : g)),
            resources: res.resources,
            toast: `✨ ${GENERAL_MAP[target.masterId]?.name} [${res.nextLabel}] 초월 ${res.isGradeBreak ? '돌파' : '강화'} 성공!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doConvertOverflowShards: (uid) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const res = convertOverflowShardsToUniversal(target, resources);
          if (!res.ok) return set({ toast: res.error });
          set({
            generals: generals.map((g) => (g.uid === uid ? res.general : g)),
            resources: res.resources,
            toast: `초과 조각 ${res.converted}개를 만능 조각으로 전환했습니다!`,
          });
        },

        doFullAutoGeneralUpgrade: () => {
          const { generals, resources, partyUids } = get();
          const partySet = new Set(partyUids);
          const before = computeCurrentPower().total;

          let curGens = [...generals];
          let curRes = { ...resources };
          let stepUpgrades = 0;
          let promotions = 0;
          let convertedShards = 0;
          let highestPromotedIdx = -1;

          let transcendUps = 0;

          const convertAllMrOverflow = () => {
            let changed = false;
            for (const g of curGens) {
              if (g.grade === 'MR' && clampTranscendLv(g.transcendLv) >= TRANSCEND_MAX_LV && g.shards > 0) {
                const conv = convertOverflowShardsToUniversal(g, curRes);
                if (conv.ok) {
                  curGens = curGens.map((x) => (x.uid === g.uid ? conv.general : x));
                  curRes = conv.resources;
                  convertedShards += conv.converted;
                  changed = true;
                }
              }
            }
            return changed;
          };

          const pickAutoBranch = (g: UserGeneral, nextGrade: GeneralGrade): string | undefined => {
            const m = GENERAL_MAP[g.masterId];
            if (!m) return undefined;
            if (nextGrade === 'SR') return m.srBranches[0]?.id;
            if (nextGrade === 'UR') return m.urBranches[0]?.id;
            if (nextGrade === 'LR') {
              const partyHasCritAura = curGens.some((x) => partySet.has(x.uid) && x.lrBranchId === 'lr_overlord_crit');
              if (m.role === '수호' || m.role === '지원') return 'lr_indomitable';
              return partyHasCritAura ? 'lr_indomitable' : 'lr_overlord_crit';
            }
            if (nextGrade === 'MR') {
              const partyHasAegis = curGens.some((x) => partySet.has(x.uid) && x.mrBranchId === 'mr_celestial_aegis');
              if ((m.role === '수호' || m.role === '지원') && !partyHasAegis) return 'mr_celestial_aegis';
              if (m.role === '책사' || m.role === '지원' || m.role === '변칙') return 'mr_heaven_chain';
              return 'mr_divine_execute';
            }
            return undefined;
          };

          convertAllMrOverflow();

          for (let guard = 0; guard < 120; guard++) {
            let progressed = false;

            const partySorted = curGens
              .filter((g) => partySet.has(g.uid))
              .sort((a, b) => GENERAL_GRADES.indexOf(b.grade) - GENERAL_GRADES.indexOf(a.grade) || b.step - a.step);

            // 1) 단계 강화 (1→2→3단계)
            for (const pg of partySorted) {
              const latest = curGens.find((g) => g.uid === pg.uid);
              if (!latest || latest.step >= 3) continue;
              const up = upgradeGeneralStep(latest, curRes);
              if (up.ok) {
                curGens = curGens.map((g) => (g.uid === latest.uid ? up.general : g));
                curRes = up.resources;
                stepUpgrades += 1;
                progressed = true;
              }
            }

            // 2) 등급 승급 (N→R→SR→SSR→UR→LR→MR, 역할별 최적 각성 자동 선택)
            for (const pg of partySorted) {
              const latest = curGens.find((g) => g.uid === pg.uid);
              if (!latest || latest.step < 3) continue;
              const gIdx = GENERAL_GRADES.indexOf(latest.grade);
              if (gIdx >= GENERAL_GRADES.length - 1) continue;
              const nextGrade = GENERAL_GRADES[gIdx + 1];
              const branchId = pickAutoBranch(latest, nextGrade);
              const pr = promoteGeneralGrade(latest, curRes, branchId);
              if (pr.ok) {
                curGens = curGens.map((g) => (g.uid === latest.uid ? pr.general : g));
                curRes = pr.resources;
                promotions += 1;
                if (gIdx + 1 > highestPromotedIdx) highestPromotedIdx = gIdx + 1;
                progressed = true;
              }
            }

            // 3) 신화(MR) 3단계 이후 초월 돌파·강화 (최대 창세 GR 3단계)
            const trSorted = curGens
              .filter((g) => partySet.has(g.uid) && g.grade === 'MR' && g.step >= 3 && clampTranscendLv(g.transcendLv) < TRANSCEND_MAX_LV)
              .sort((a, b) => clampTranscendLv(b.transcendLv) - clampTranscendLv(a.transcendLv));
            for (const pg of trSorted) {
              const latest = curGens.find((g) => g.uid === pg.uid);
              if (!latest) continue;
              const tr = transcendGeneral(latest, curRes);
              if (tr.ok) {
                curGens = curGens.map((g) => (g.uid === latest.uid ? tr.general : g));
                curRes = tr.resources;
                transcendUps += 1;
                progressed = true;
              }
            }

            if (convertAllMrOverflow()) progressed = true;
            if (!progressed) break;
          }

          if (stepUpgrades === 0 && promotions === 0 && transcendUps === 0 && convertedShards === 0) {
            return set({ toast: '출전 5인 중 현재 강화·승급·초월 가능한 장수가 없습니다. (강화석·승급석·조각·금화를 더 모아보세요)' });
          }

          const parts: string[] = [];
          if (stepUpgrades > 0) parts.push(`강화 +${stepUpgrades}회`);
          if (promotions > 0) {
            const topLabel = highestPromotedIdx >= 0 ? ` (최고 ${GENERAL_GRADES[highestPromotedIdx]})` : '';
            parts.push(`승급 +${promotions}회${topLabel}`);
          }
          if (transcendUps > 0) parts.push(`초월 +${transcendUps}단계`);
          if (convertedShards > 0) parts.push(`초과조각→만능 +${convertedShards}`);

          set({
            generals: curGens,
            resources: curRes,
            toast: `🔥 주력 5인 풀오토 완료! ${parts.join(' · ')}`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },


        togglePartyMember: (uid) => {
          const { partyUids, dispatches } = get();
          if (dispatches.some((d) => d.generalUid === uid)) return set({ toast: '파견 중인 장수는 파티에 편성할 수 없습니다.' });
          if (partyUids.includes(uid)) {
            if (partyUids.length <= 1) return set({ toast: '최소 1명의 장수는 출전해야 합니다.' });
            set({ partyUids: partyUids.filter((id) => id !== uid) });
          } else {
            if (partyUids.length >= 5) return set({ toast: '최대 5명까지 편성할 수 있습니다.' });
            set({ partyUids: [...partyUids, uid] });
          }
          void get().syncMyProfileToServer();
        },

        doEquipItem: (generalUid, itemUid) => {
          const { generals, items } = get();
          const item = items.find((i) => i.uid === itemUid);
          const gen = generals.find((g) => g.uid === generalUid);
          if (!item || !gen) return;
          const before = computeCurrentPower().total;
          const slot = ITEM_MAP[item.masterId].slot;
          const prevEquippedUid = gen.equippedItems[slot];
          const nextItems = items.map((i) => {
            if (i.uid === prevEquippedUid) return { ...i, equippedGeneralUid: undefined };
            if (i.uid === itemUid) return { ...i, equippedGeneralUid: generalUid };
            return i;
          });
          const nextGenerals = generals.map((g) => {
            if (g.uid === generalUid) return { ...g, equippedItems: { ...g.equippedItems, [slot]: itemUid } };
            if (g.equippedItems[slot] === itemUid) {
              const copy = { ...g.equippedItems };
              delete copy[slot];
              return { ...g, equippedItems: copy };
            }
            return g;
          });
          set({ generals: nextGenerals, items: nextItems, toast: `${GENERAL_MAP[gen.masterId].name}에게 ${ITEM_MAP[item.masterId].name} 장착!` });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doUpgradeItemStep: (itemUid) => {
          const { items, resources, citadel } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const before = computeCurrentPower().total;
          const discount = Math.min(48, citadel.forgeLv * 6);
          const res = upgradeItemStep(target, resources, discount);
          if (!res.ok) return set({ toast: res.error });
          bumpDaily('upgrade_item', 1);
          set({ items: items.map((i) => (i.uid === itemUid ? res.item : i)), resources: res.resources, toast: `${ITEM_MAP[target.masterId].name} ${res.item.step}단계 강화!` });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doPromoteItem: (itemUid) => {
          const { items, resources, citadel } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const before = computeCurrentPower().total;
          const res = promoteItemGrade({ targetItem: target, fodderItems: items, itemMasters: ITEM_MAP, resources, forgeGoldBonus: citadel.forgeLv * 3 });
          if (!res.ok) return set({ toast: res.error });
          bumpDaily('upgrade_item', 1);
          set({
            items: items.filter((i) => !res.consumedFodderUids.includes(i.uid)).map((i) => (i.uid === itemUid ? res.item : i)),
            resources: res.resources,
            toast: `${ITEM_MAP[target.masterId].name} ${res.item.grade} 승급!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doTranscendItem: (itemUid) => {
          const { items, resources, citadel } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const before = computeCurrentPower().total;
          const res = transcendItem({
            targetItem: target,
            fodderItems: items,
            itemMasters: ITEM_MAP,
            resources,
            discountPct: Math.min(48, citadel.forgeLv * 6),
            forgeGoldBonus: citadel.forgeLv * 3,
          });
          if (!res.ok) return set({ toast: res.error });
          const rm = new Set(res.consumedFodderUids);
          bumpDaily('upgrade_item', 1);
          set({
            items: items.filter((i) => !rm.has(i.uid)).map((i) => (i.uid === itemUid ? res.item : i)),
            resources: res.resources,
            toast: `✨ ${ITEM_MAP[target.masterId]?.name} [${res.nextLabel}] 초월 ${res.isGradeBreak ? '돌파' : '강화'} 성공!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        doTransplant: (targetUid, donorUid, tIdx, dIdx) => {
          const { items, resources } = get();
          const targetItem = items.find((i) => i.uid === targetUid);
          const donorItem = items.find((i) => i.uid === donorUid);
          if (!targetItem || !donorItem) return;
          const before = computeCurrentPower().total;
          const res = transplantSubstat({ targetItem, donorItem, targetSubstatIndex: tIdx, donorSubstatIndex: dIdx, resources });
          if (!res.ok) return set({ toast: res.error });
          set({
            items: items.filter((i) => i.uid !== res.consumedDonorUid).map((i) => (i.uid === targetUid ? res.updatedTarget : i)),
            resources: res.resources,
            toast: '옵션 이식 완료!',
          });
          notifyPowerGain(before);
        },

        doRerollSubstat: (itemUid, subIdx) => {
          const { items, resources, citadel } = get();
          const targetItem = items.find((i) => i.uid === itemUid);
          if (!targetItem) return;
          const before = computeCurrentPower().total;
          const res = rerollItemSubstat({ targetItem, substatIndex: subIdx, resources, forgeGoldBonus: citadel.forgeLv * 3 });
          if (!res.ok) return set({ toast: res.error });
          set({
            items: items.map((i) => (i.uid === itemUid ? res.updatedTarget : i)),
            resources: res.resources,
            toast: `🎲 부옵션 재련 완료! (${res.rolled.tier === 'gold' ? '★황금 ' : ''}${res.rolled.stat} +${res.rolled.value})`,
          });
          notifyPowerGain(before);
        },

        doDismantleByMaxGrade: (maxGrade) => {
          const { items, resources } = get();
          const allowed: ItemGrade[] =
            maxGrade === 'COMMON' ? ['COMMON'] :
            maxGrade === 'RARE' ? ['COMMON', 'RARE'] :
            ['COMMON', 'RARE', 'EPIC'];
          const label = maxGrade === 'COMMON' ? '일반' : maxGrade === 'RARE' ? '희귀 이하' : '영웅 이하';
          const targets = items.filter((i) => allowed.includes(i.grade) && !i.equippedGeneralUid && !i.isLocked && !i.substats.some((s) => s.tier === 'gold'));
          if (targets.length === 0) return set({ toast: `분해할 미장착 ${label} 장비(황금옵션 제외)가 없습니다.` });
          const res = dismantleItems(targets);
          const dustGain = res.dismantledUids.length * 8;
          set({
            items: items.filter((i) => !res.dismantledUids.includes(i.uid)),
            resources: {
              ...resources,
              enhanceStone: resources.enhanceStone + res.enhanceStoneGained,
              reforgeStone: resources.reforgeStone + res.reforgeStoneGained,
              gemDust: resources.gemDust + dustGain,
            },
            toast: `${label} ${res.dismantledUids.length}개 분해 (+강화석 ${res.enhanceStoneGained}, 재련석 +${res.reforgeStoneGained}, 보옥가루 +${dustGain})`,
          });
        },

        doFullAutoEquipUpgrade: () => {
          const { items, resources, citadel, partyUids } = get();
          const partySet = new Set(partyUids);
          const before = computeCurrentPower().total;
          const discount = Math.min(48, citadel.forgeLv * 6);
          const forgeGoldBonus = citadel.forgeLv * 3;
          const slots: ('weapon' | 'armor' | 'horse' | 'treasure')[] = ['weapon', 'armor', 'horse', 'treasure'];

          let curItems = [...items];
          let curRes = { ...resources };
          let stepUpgrades = 0;
          let promotions = 0;
          let dismantledCount = 0;
          let dismantledEnhance = 0;
          let dismantledReforge = 0;
          let dismantledDust = 0;

          let itemTranscendUps = 0;

          const isSafeFodder = (it: UserItem) =>
            !it.equippedGeneralUid && !it.isLocked && (it.transcendLv ?? 0) === 0 && !it.substats.some((s) => s.tier === 'gold');

          const dismantleBatch = (batch: UserItem[]) => {
            if (batch.length === 0) return false;
            const dRes = dismantleItems(batch);
            if (dRes.dismantledUids.length === 0) return false;
            const rmSet = new Set(dRes.dismantledUids);
            curItems = curItems.filter((i) => !rmSet.has(i.uid));
            const dust = dRes.dismantledUids.length * 8;
            curRes = {
              ...curRes,
              enhanceStone: curRes.enhanceStone + dRes.enhanceStoneGained,
              reforgeStone: curRes.reforgeStone + dRes.reforgeStoneGained,
              gemDust: curRes.gemDust + dust,
            };
            dismantledCount += dRes.dismantledUids.length;
            dismantledEnhance += dRes.enhanceStoneGained;
            dismantledReforge += dRes.reforgeStoneGained;
            dismantledDust += dust;
            return true;
          };

          for (let guard = 0; guard < 240; guard++) {
            let progressed = false;

            // 1) 이미 풀승급(천신)이 다 찬 부위의 미장착 안전 재료는 전부 자동 분해 → 강화석·재련석·보옥가루 환원
            for (const sl of slots) {
              const eqInSlot = curItems.filter(
                (i) => i.equippedGeneralUid && partySet.has(i.equippedGeneralUid) && ITEM_MAP[i.masterId]?.slot === sl
              );
              const allMaxed = eqInSlot.length > 0 && eqInSlot.every((i) => i.grade === 'CELESTIAL' && clampTranscendLv(i.transcendLv) >= TRANSCEND_MAX_LV);
              if (allMaxed) {
                const surplus = curItems.filter((i) => isSafeFodder(i) && ITEM_MAP[i.masterId]?.slot === sl);
                if (dismantleBatch(surplus)) progressed = true;
              }
            }

            // 2) 출전 5인 장착 장비 우선순위 정렬 (높은 등급 · 높은 단계 우선)
            const partyEquip = curItems
              .filter((i) => i.equippedGeneralUid && partySet.has(i.equippedGeneralUid))
              .sort((a, b) => ITEM_GRADES.indexOf(b.grade) - ITEM_GRADES.indexOf(a.grade) || b.step - a.step);

            // 2-a) 단계 강화 (1→2→3단계)
            for (const eq of partyEquip) {
              const latest = curItems.find((i) => i.uid === eq.uid);
              if (!latest || latest.step >= 3) continue;
              const up = upgradeItemStep(latest, curRes, discount);
              if (up.ok) {
                curItems = curItems.map((i) => (i.uid === latest.uid ? up.item : i));
                curRes = up.resources;
                stepUpgrades += 1;
                progressed = true;
              }
            }

            // 2-b) 3단계 달성 장비 자동 승급 (잠금·황금옵션 재료는 자동 보호, 낮은 등급 재료부터 소모)
            for (const eq of partyEquip) {
              const latest = curItems.find((i) => i.uid === eq.uid);
              if (!latest || latest.step < 3 || latest.grade === 'CELESTIAL') continue;
              const safePool = curItems
                .filter((i) => i.uid !== latest.uid && isSafeFodder(i))
                .sort((a, b) => ITEM_GRADES.indexOf(a.grade) - ITEM_GRADES.indexOf(b.grade) || a.step - b.step);
              const pr = promoteItemGrade({
                targetItem: latest,
                fodderItems: safePool,
                itemMasters: ITEM_MAP,
                resources: curRes,
                forgeGoldBonus,
              });
              if (pr.ok) {
                const rmSet = new Set(pr.consumedFodderUids);
                curItems = curItems
                  .filter((i) => !rmSet.has(i.uid))
                  .map((i) => (i.uid === latest.uid ? pr.item : i));
                curRes = pr.resources;
                promotions += 1;
                progressed = true;
              }
            }

            // 2-c) 천신 3단계 달성 장비 자동 초월 돌파·강화 (최대 창세 3단계)
            const trEquip = curItems
              .filter((i) => i.equippedGeneralUid && partySet.has(i.equippedGeneralUid) && i.grade === 'CELESTIAL' && i.step >= 3 && clampTranscendLv(i.transcendLv) < TRANSCEND_MAX_LV)
              .sort((a, b) => clampTranscendLv(b.transcendLv) - clampTranscendLv(a.transcendLv));
            for (const eq of trEquip) {
              const latest = curItems.find((i) => i.uid === eq.uid);
              if (!latest) continue;
              const safePool = curItems
                .filter((i) => i.uid !== latest.uid && isSafeFodder(i))
                .sort((a, b) => ITEM_GRADES.indexOf(a.grade) - ITEM_GRADES.indexOf(b.grade) || a.step - b.step);
              const tr = transcendItem({
                targetItem: latest,
                fodderItems: safePool,
                itemMasters: ITEM_MAP,
                resources: curRes,
                discountPct: discount,
                forgeGoldBonus,
              });
              if (tr.ok) {
                const rmSet = new Set(tr.consumedFodderUids);
                curItems = curItems
                  .filter((i) => !rmSet.has(i.uid))
                  .map((i) => (i.uid === latest.uid ? tr.item : i));
                curRes = tr.resources;
                itemTranscendUps += 1;
                progressed = true;
              }
            }

            // 3) 강화가 멈췄는데 강화석이 부족하다면, 부위별 승급 예비 4개만 남기고 초과하는 일반/희귀 잉여 재료를 자동 분해해 재투입
            if (!progressed) {
              const needsEnhance = curItems.some(
                (i) => i.equippedGeneralUid && partySet.has(i.equippedGeneralUid) && i.step < 3
              );
              if (needsEnhance) {
                const extraLow: UserItem[] = [];
                for (const sl of slots) {
                  const slotSafe = curItems
                    .filter((i) => isSafeFodder(i) && ITEM_MAP[i.masterId]?.slot === sl)
                    .sort((a, b) => ITEM_GRADES.indexOf(a.grade) - ITEM_GRADES.indexOf(b.grade));
                  if (slotSafe.length > 4) {
                    const excess = slotSafe.slice(0, slotSafe.length - 4).filter((i) => i.grade === 'COMMON' || i.grade === 'RARE');
                    extraLow.push(...excess);
                  }
                }
                if (dismantleBatch(extraLow)) {
                  progressed = true;
                }
              }
            }

            if (!progressed) break;
          }

          if (stepUpgrades === 0 && promotions === 0 && itemTranscendUps === 0 && dismantledCount === 0) {
            return set({ toast: '현재 풀오토로 강화·승급·초월하거나 분해할 잉여 재료가 없습니다. (강화석·승급석·재료를 더 모아보세요)' });
          }

          if (stepUpgrades + promotions + itemTranscendUps > 0) {
            bumpDaily('upgrade_item', stepUpgrades + promotions + itemTranscendUps);
          }

          const parts: string[] = [];
          if (stepUpgrades > 0) parts.push(`강화 +${stepUpgrades}회`);
          if (promotions > 0) parts.push(`승급 +${promotions}회`);
          if (itemTranscendUps > 0) parts.push(`초월 +${itemTranscendUps}단계`);
          if (dismantledCount > 0) {
            parts.push(`잉여분해 ${dismantledCount}개 (+강화석 ${dismantledEnhance}, 재련석 ${dismantledReforge}, 가루 ${dismantledDust})`);
          }

          set({
            items: curItems,
            resources: curRes,
            toast: `🔥 풀오토 완료! ${parts.join(' · ')}`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },


        doUpgradeExclusiveRelic: (generalUid) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === generalUid);
          if (!target) return;
          const curLv = target.exclusiveLv ?? 0;
          if (curLv >= EXCLUSIVE_RELIC_MAX_LV) return set({ toast: '이미 전용 신물 최고 단계(Lv.5)입니다.' });
          const cost = getExclusiveUpgradeCost(curLv);
          if (resources.gold < cost.gold || resources.wood < cost.wood || resources.iron < cost.iron) {
            return set({ toast: `재료 부족 (금화 ${cost.gold.toLocaleString()}G · 목재 ${cost.wood} · 철광 ${cost.iron})` });
          }
          const before = computeCurrentPower().total;
          const nextLv = curLv + 1;
          const m = GENERAL_MAP[target.masterId];
          const relicName = m ? getExclusiveRelicName(m) : '전용 신물';
          set({
            generals: generals.map((g) => (g.uid === generalUid ? { ...g, exclusiveLv: nextLv } : g)),
            resources: {
              ...resources,
              gold: resources.gold - cost.gold,
              wood: resources.wood - cost.wood,
              iron: resources.iron - cost.iron,
            },
            toast: `✨ ${m?.name ?? ''} 전용 신물 [${relicName}] Lv.${nextLv} ${curLv === 0 ? '제작' : '강화'} 완료!`,
          });
          notifyPowerGain(before);
          void get().syncMyProfileToServer();
        },

        claimAchievement: (achievementId) => {
          const s = get();
          const claimed = s.claimedAchievementIds ?? [];
          if (claimed.includes(achievementId)) return;
          const def = ACHIEVEMENT_MAP[achievementId];
          if (!def) return;
          const ctx = {
            generals: s.generals,
            towerFloor: s.towerFloor,
            soloOwnedCount: countSoloOwned(s.soloRegionOwners),
            totalPvpWins: (s.pvpWins ?? 0) + (s.soloPvpWins ?? 0),
            defenseWins: s.defenseWins ?? 0,
          };
          if (!def.check(ctx)) return set({ toast: '아직 업적 달성 조건을 만족하지 못했습니다.' });
          const before = computeCurrentPower().total;
          set({
            claimedAchievementIds: [...claimed, achievementId],
            equippedTitleId: s.equippedTitleId ?? achievementId,
            resources: {
              ...s.resources,
              gold: s.resources.gold + def.reward.gold,
              promoteStone: s.resources.promoteStone + def.reward.promoteStone,
              universalShards: s.resources.universalShards + def.reward.universalShards,
            },
            toast: `🏆 업적 [${def.name}] 달성! 칭호 <${def.title}> 해금 · ${def.buffDesc} 영구 적용!`,
          });
          notifyPowerGain(before);
        },

        equipTitle: (achievementId) => {
          const claimed = get().claimedAchievementIds ?? [];
          if (achievementId && !claimed.includes(achievementId)) return;
          const name = achievementId ? ACHIEVEMENT_MAP[achievementId]?.title : null;
          set({
            equippedTitleId: achievementId,
            toast: name ? `칭호 [${name}] 장착 완료!` : '칭호를 해제했습니다.',
          });
        },

        doDismantleAllCommon: () => {
          const { items, resources } = get();
          const targets = items.filter((i) => (i.grade === 'COMMON' || i.grade === 'RARE') && !i.equippedGeneralUid && !i.isLocked && !i.substats.some((s) => s.tier === 'gold'));
          if (targets.length === 0) return set({ toast: '분해할 미장착 일반/희귀 장비가 없습니다.' });
          const res = dismantleItems(targets);
          const dustGain = res.dismantledUids.length * 8;
          set({
            items: items.filter((i) => !res.dismantledUids.includes(i.uid)),
            resources: {
              ...resources,
              enhanceStone: resources.enhanceStone + res.enhanceStoneGained,
              reforgeStone: resources.reforgeStone + res.reforgeStoneGained,
              gemDust: resources.gemDust + dustGain,
            },
            toast: `${res.dismantledUids.length}개 분해 완료 (+강화석 ${res.enhanceStoneGained}, 보옥가루 +${dustGain})`,
          });
        },

        reactFeed: (id, kind) =>
          set((s) =>
            (s.playMode ?? 'multi') === 'solo'
              ? { soloFeed: (s.soloFeed ?? []).map((f) => (f.id === id ? { ...f, [kind]: f[kind] + 1 } : f)) }
              : { feed: s.feed.map((f) => (f.id === id ? { ...f, [kind]: f[kind] + 1 } : f)) }
          ),
      };
    },
    { name: 'samguk-web-v9' }
  )
);
