import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import generalsRaw from '../data/generals.json';
import itemsRaw from '../data/items.json';
import nodesRaw from '../data/nodes.json';
import type {
  CitadelBuildingKey,
  CitadelState,
  DailyMissionId,
  DailyQuestState,
  DispatchSlot,
  GeneralMaster,
  ItemMaster,
  NodeMaster,
  RegionEnv,
  RegionId,
  RegionRecord,
  RemoteDeckUnit,
  RemotePlayerProfile,
  RemoteRaidEntry,
  StepLevel,
  SummonResultEntry,
  TacticKey,
  TacticsState,
  UserGeneral,
  UserItem,
} from '../types/game';
import { calculateUnitStats, createBattleState, type BattleState, type DecreeId, type UnitSetupInput } from '../engine/battleEngine';
import { calculateRiskLevel, createItemInstance, rollBattleRewards, rollGachaGrade, rollTavernGrade, type BattleDropResult } from '../engine/dropSystem';
import {
  convertOverflowShardsToUniversal,
  dismantleItems,
  GACHA_COST_ONE,
  GACHA_COST_TEN,
  GACHA_PITY_LIMIT,
  mergeGeneralAcquisition,
  promoteGeneralGrade,
  promoteItemGrade,
  TAVERN_COST,
  transplantSubstat,
  upgradeGeneralStep,
  upgradeItemStep,
  type PlayerResources,
} from '../engine/upgradeSystem';
import {
  CITADEL_MAX_LV,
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

export type GameTab = 'map' | 'battle' | 'growth' | 'summon' | 'generals' | 'items' | 'social';

export interface ActivityFeedItem {
  id: string;
  text: string;
  clap: number;
  jealous: number;
}

const INITIAL_GENERALS: UserGeneral[] = [
  { uid: 'ug_1', masterId: 'gen_zhangfei', grade: 'R', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_2', masterId: 'gen_panfeng', grade: 'N', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_3', masterId: 'gen_zhugeliang', grade: 'SR', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_4', masterId: 'gen_machao', grade: 'R', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_5', masterId: 'gen_huatuo', grade: 'R', step: 1, shards: 10, equippedItems: {} },
];

const INITIAL_ITEMS: UserItem[] = [
  createItemInstance(ITEM_MAP['wp_vet_halberd'], 'EPIC', 15),
  createItemInstance(ITEM_MAP['hr_gale_redhare'], 'EPIC', 15),
  createItemInstance(ITEM_MAP['ar_iron_shield'], 'RARE', 10),
  createItemInstance(ITEM_MAP['tr_iron_seal'], 'RARE', 10),
  createItemInstance(ITEM_MAP['wp_flame_fan'], 'COMMON', 5),
];

const PRACTICE_BOTS: RemotePlayerProfile[] = [
  {
    id: 'bot_1',
    nickname: '연습·선봉군',
    isBot: true,
    power: 11200,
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
    power: 16800,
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
    power: 24500,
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

interface GameStore {
  userId?: string;
  nickname: string;
  authMode: 'local' | 'supabase';
  activeTab: GameTab;
  bossKeyMode: boolean;
  autoFarm: boolean;
  selectedNodeId: string;
  unlockedNodeIds: string[];
  clearedNodeIds: string[];
  selectedDecrees: DecreeId[];
  resources: PlayerResources;
  generals: UserGeneral[];
  partyUids: string[];
  items: UserItem[];
  dispatches: DispatchSlot[];
  activeBattle: BattleState | null;
  battleMode: 'node' | 'raid' | 'pvp' | 'tower';
  lastDrop: BattleDropResult | null;
  toast: string | null;

  // 내정 · 병법 · 일일 군령 · 시련의 탑
  citadel: CitadelState;
  tactics: TacticsState;
  dailyQuests: DailyQuestState;
  towerFloor: number;

  // 실서버 경쟁 (비무 · 태수 · 레이드)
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

  // 전체 장수 뽑기
  pityCount: number;
  lastSummonResults: SummonResultEntry[] | null;
  summonHistory: SummonResultEntry[];

  // 기본 액션
  setAuthUser: (userId: string | undefined, nickname: string, mode: 'local' | 'supabase') => void;
  setActiveTab: (tab: GameTab) => void;
  toggleBossKey: () => void;
  toggleAutoFarm: () => void;
  setSelectedNode: (nodeId: string) => void;
  toggleDecree: (decree: DecreeId) => void;
  clearToast: () => void;
  clearSummonResults: () => void;
  pushExternalFeed: (text: string) => void;

  // 전투력 & 서버 동기화
  getMyPartyPower: () => number;
  syncMyProfileToServer: () => Promise<void>;
  refreshServerLeaderboard: () => Promise<void>;

  // 내정 · 병법 · 일일 군령
  upgradeCitadelBuilding: (key: CitadelBuildingKey) => void;
  claimMintGold: () => void;
  upgradeTactic: (key: TacticKey) => void;
  resetTactics: () => void;
  claimDailyQuest: (id: DailyMissionId) => void;

  // 원클릭 자동 배치 & 수동 위치 교체
  autoOptimizeParty: () => void;
  autoEquipParty: () => void;
  autoOptimizeAll: () => void;
  swapPartySlot: (idxA: number, idxB: number) => void;
  unequipItem: (itemUid: string) => void;

  // 전투
  startNodeBattle: () => void;
  startTowerBattle: () => void;
  startRaidBattle: () => void;
  startPvpBattle: (target: RemotePlayerProfile) => void;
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
  doConvertOverflowShards: (uid: string) => void;
  togglePartyMember: (uid: string) => void;
  doEquipItem: (generalUid: string, itemUid: string) => void;
  doUpgradeItemStep: (itemUid: string) => void;
  doPromoteItem: (itemUid: string) => void;
  doTransplant: (targetUid: string, donorUid: string, tIdx: number, dIdx: number) => void;
  doDismantleAllCommon: () => void;
  reactFeed: (id: string, kind: 'clap' | 'jealous') => void;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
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
        userId: undefined,
        nickname: '신흥군주',
        authMode: 'local',
        activeTab: 'map',
        bossKeyMode: false,
        autoFarm: false,
        selectedNodeId: 'chibi_1',
        unlockedNodeIds: ['chibi_1'],
        clearedNodeIds: [],
        selectedDecrees: [],
        resources: { gold: 18000, enhanceStone: 60, promoteStone: 18, reforgeStone: 12, universalShards: 10, tacticsPoints: 3 },
        generals: INITIAL_GENERALS,
        partyUids: INITIAL_GENERALS.map((g) => g.uid),
        items: INITIAL_ITEMS,
        dispatches: [],
        activeBattle: null,
        battleMode: 'node',
        lastDrop: null,
        toast: null,

        citadel: { mintLv: 1, barracksLv: 1, forgeLv: 1, warRoomLv: 1, lastMintClaimAt: Date.now() },
        tactics: { galeLv: 0, ironLv: 0, flameLv: 0 },
        dailyQuests: createFreshDailyQuest(),
        towerFloor: 1,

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
          { id: 'f1', text: 'v7 개막! 내정·병법·자동배치·실서버 비무 랭킹과 8대 권역 태수 쟁탈전이 열렸습니다.', clap: 1, jealous: 0 },
        ],
        pityCount: 0,
        lastSummonResults: null,
        summonHistory: [],

        setAuthUser: (userId, nickname, mode) => {
          set({ userId, nickname, authMode: mode, toast: `${nickname}님으로 접속되었습니다.` });
          void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
        },
        setActiveTab: (tab) => set({ activeTab: tab }),
        toggleBossKey: () => set((s) => ({ bossKeyMode: !s.bossKeyMode })),
        toggleAutoFarm: () => set((s) => ({ autoFarm: !s.autoFarm })),
        setSelectedNode: (nodeId) => set({ selectedNodeId: nodeId }),
        toggleDecree: (decree) =>
          set((s) => ({
            selectedDecrees: s.selectedDecrees.includes(decree)
              ? s.selectedDecrees.filter((d) => d !== decree)
              : [...s.selectedDecrees, decree],
          })),
        clearToast: () => set({ toast: null }),
        clearSummonResults: () => set({ lastSummonResults: null }),
        pushExternalFeed: (text) =>
          set((s) => ({
            feed: [{ id: `ext_${Date.now()}_${Math.random()}`, text, clap: 0, jealous: 0 }, ...s.feed].slice(0, 15),
          })),

        getMyPartyPower: () => {
          const { citadel, tactics } = get();
          const allies = buildAllyInputs();
          let sum = 0;
          for (const a of allies) {
            const { stats } = calculateUnitStats(a.master, { grade: a.grade, step: a.step }, a.equippedItems ?? []);
            const barMult = 1 + citadel.barracksLv * 0.05;
            const tacBonus = (tactics.galeLv + tactics.ironLv + tactics.flameLv) * 140;
            sum += Math.round((stats.hp * 0.35 + stats.atk * 4.5 + stats.def * 3.0 + stats.spd * 2.5) * barMult) + tacBonus;
          }
          return sum;
        },

        syncMyProfileToServer: async () => {
          const { userId, pvpPoints, pvpWins, pvpLosses, towerFloor, regionRecords } = get();
          const power = get().getMyPartyPower();
          const deck = buildMyDeckSnapshot();
          await syncUserSnapshot(userId, {
            power,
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

        // ── 내정(본성 건설)
        upgradeCitadelBuilding: (key) => {
          const { citadel, resources } = get();
          const curLv = citadel[key];
          if (curLv >= CITADEL_MAX_LV) return set({ toast: '이미 최대 레벨(Lv.10)입니다.' });
          const meta = CITADEL_META.find((m) => m.key === key)!;
          const cost = meta.nextCost(curLv);
          if (resources.gold < cost.gold || resources.enhanceStone < cost.enhanceStone) {
            return set({ toast: `재료 부족 (금화 ${cost.gold.toLocaleString()}G, 강화석 ${cost.enhanceStone} 필요)` });
          }
          set({
            citadel: { ...citadel, [key]: curLv + 1 },
            resources: { ...resources, gold: resources.gold - cost.gold, enhanceStone: resources.enhanceStone - cost.enhanceStone },
            toast: `[본성] ${meta.name} Lv.${curLv + 1} 증축 완료!`,
          });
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

        // ── 병법서 연구 (3갈래)
        upgradeTactic: (key) => {
          const { tactics, resources } = get();
          const curLv = tactics[key];
          if (curLv >= TACTIC_MAX_LV) return set({ toast: '이미 최대 레벨(Lv.10)입니다.' });
          const meta = TACTICS_META.find((m) => m.key === key)!;
          const cost = meta.nextCost(curLv);
          if (resources.tacticsPoints < cost.tacticsPoints || resources.gold < cost.gold) {
            return set({ toast: `재료 부족 (병법P ${cost.tacticsPoints}, 금화 ${cost.gold.toLocaleString()}G 필요)` });
          }
          set({
            tactics: { ...tactics, [key]: curLv + 1 },
            resources: { ...resources, tacticsPoints: resources.tacticsPoints - cost.tacticsPoints, gold: resources.gold - cost.gold },
            toast: `[병법] ${meta.name} Lv.${curLv + 1} 연구 완료!`,
          });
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

        // ── 일일 군령 수령
        claimDailyQuest: (id) => {
          const { dailyQuests, resources } = get();
          const today = getTodayDateKey();
          const cur = dailyQuests.dateKey === today ? dailyQuests : createFreshDailyQuest();
          const meta = DAILY_MISSIONS.find((m) => m.id === id)!;
          if (cur.claimed[id]) return;
          if (cur.progress[id] < meta.target) return set({ toast: '아직 목표를 달성하지 못했습니다.' });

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

        // ── 1클릭 자동 최강 조합 + 전/후열 배치
        autoOptimizeParty: () => {
          const { generals, dispatches } = get();
          const dispatchedUids = new Set(dispatches.map((d) => d.generalUid));
          const res = computeBestPartyAndPositions({ generals, dispatchedUids, generalMap: GENERAL_MAP });
          const synStr = res.activeSynergies.length > 0
            ? ` · 시너지: ${res.activeSynergies.map((s) => `${s.tag}(${s.count})`).join(', ')}`
            : '';
          set({
            partyUids: res.partyUids,
            toast: `최강 5인 자동 배치 완료! [전열: ${res.frontNames.join('·')} / 후열: ${res.backNames.join('·')}]${synStr}`,
          });
          void get().syncMyProfileToServer();
        },

        // ── 1클릭 파티 전체 최적 장비 자동 장착
        autoEquipParty: () => {
          const { partyUids, generals, items } = get();
          const res = computeAutoEquipParty({ partyUids, generals, items, generalMap: GENERAL_MAP, itemMap: ITEM_MAP });
          set({
            generals: res.generals,
            items: res.items,
            toast: `파티 5인 역할별 최적 장비 ${res.equippedCount}개 자동 장착 완료!`,
          });
          void get().syncMyProfileToServer();
        },

        // ── 1클릭 원스톱: 최강 5인 + 전/후열 + 장비까지 한 번에 세팅!
        autoOptimizeAll: () => {
          const { generals, dispatches, items } = get();
          const dispatchedUids = new Set(dispatches.map((d) => d.generalUid));
          const partyRes = computeBestPartyAndPositions({ generals, dispatchedUids, generalMap: GENERAL_MAP });
          const equipRes = computeAutoEquipParty({
            partyUids: partyRes.partyUids,
            generals,
            items,
            generalMap: GENERAL_MAP,
            itemMap: ITEM_MAP,
          });
          const synStr = partyRes.activeSynergies.length > 0
            ? ` · 시너지: ${partyRes.activeSynergies.map((s) => `${s.tag}(${s.count})`).join(', ')}`
            : '';
          set({
            partyUids: partyRes.partyUids,
            generals: equipRes.generals,
            items: equipRes.items,
            toast: `최강 5인·전후열·장비(${equipRes.equippedCount}개) 한 번에 세팅 완료!${synStr}`,
          });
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

        // ── 전체 120명 장수 뽑기
        doSummonGenerals: (count) => {
          const { resources, generals, pityCount, summonHistory, nickname, userId, feed } = get();
          const cost = count === 10 ? GACHA_COST_TEN : GACHA_COST_ONE;
          if (resources.gold < cost) return set({ toast: `금화가 부족합니다 (${cost.toLocaleString()}G 필요).` });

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
              void pushActivityFeed(userId, msg);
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
        },

        tavernRecruit: (nodeId) => {
          const { resources, generals } = get();
          const node = NODE_MAP[nodeId];
          if (!node || node.type !== 'tavern') return;
          if (resources.gold < TAVERN_COST) return set({ toast: `주점 영입에는 금화 ${TAVERN_COST.toLocaleString()}G가 필요합니다.` });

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

          const msg =
            merged.entry.outcome === 'new'
              ? `[객잔] [${pulledGrade}] ${master.name}이(가) 아군에 합류했습니다!`
              : merged.entry.outcome === 'grade_up'
              ? `[객잔] ${master.name} 등급 자동 상승! (${merged.entry.previousGrade} → ${pulledGrade})`
              : merged.entry.outcome === 'universal_shards'
              ? `[객잔] UR ${master.name} 중복 → 만능 조각 +${merged.entry.shardsGained}개!`
              : `[객잔] ${master.name} [${pulledGrade}] 중복 → 조각 +${merged.entry.shardsGained}개!`;

          set({ resources: merged.resources, generals: merged.generals, toast: msg });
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
          const warRoomMult = 1 + citadel.warRoomLv * 0.1;
          const mult = (1 + node.tier * 0.2) * (hasTagBonus ? 1.5 : 1.0) * warRoomMult;

          const goldGain = Math.round(120 * cappedMin * mult);
          const stoneGain = Math.max(2, Math.round(1.5 * cappedMin * mult));
          const promGain = Math.max(1, Math.floor((cappedMin / 15) * mult));

          set({
            resources: {
              ...resources,
              gold: resources.gold + goldGain,
              enhanceStone: resources.enhanceStone + stoneGain,
              promoteStone: resources.promoteStone + promGain,
            },
            dispatches: dispatches.map((d) => (d.nodeId === nodeId ? { ...d, startedAt: Date.now() } : d)),
            toast: `[파견 수령] 금화 +${goldGain.toLocaleString()}, 강화석 +${stoneGain}, 승급석 +${promGain}`,
          });
        },

        // ── 전투 개시 (거점 / 시련의 탑 / 레이드 / 실서버 PvP 비무)
        startNodeBattle: () => {
          const { selectedNodeId, selectedDecrees, citadel, tactics } = get();
          const node = NODE_MAP[selectedNodeId];
          if (!node) return;
          const enemyGrade = node.tier >= 6 ? 'SSR' : node.tier >= 4 ? 'SR' : node.tier >= 2 ? 'R' : 'N';
          const enemies: UnitSetupInput[] = node.enemies.map((mId, idx) => ({
            uid: `en_${idx}_${mId}`,
            master: GENERAL_MAP[mId],
            grade: enemyGrade,
            step: Math.min(3, Math.max(1, node.tier - 1)) as StepLevel,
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
          });
          set({ activeBattle: battle, battleMode: 'node', lastDrop: null, activeTab: 'battle' });
        },

        startTowerBattle: () => {
          const { towerFloor, citadel, tactics } = get();
          const floor = Math.min(50, towerFloor);
          const enemyGrade = floor >= 35 ? 'UR' : floor >= 20 ? 'SSR' : floor >= 10 ? 'SR' : floor >= 4 ? 'R' : 'N';
          const step = (((floor - 1) % 3) + 1) as StepLevel;
          const region = REGIONS[(floor - 1) % REGIONS.length];
          const gimmicks: NonNullable<NodeMaster['bossGimmick']>[] = ['iron_shield', 'speed_frenzy', 'blood_reflect', 'back_snipe', 'lightning_cc'];
          const startIdx = (floor * 5) % (GENERALS.length - 5);
          const enemies: UnitSetupInput[] = Array.from({ length: 5 }, (_, idx) => ({
            uid: `tw_${floor}_${idx}`,
            master: GENERALS[startIdx + idx],
            grade: enemyGrade,
            step,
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
          });
          set({ activeBattle: battle, battleMode: 'tower', lastDrop: null, activeTab: 'battle', toast: `시련의 탑 ${floor}층 도전 개시!` });
        },

        startRaidBattle: () => {
          const { raidStage, citadel, tactics } = get();
          const bossIds = ['gen_lubu', 'gen_zhouyu', 'gen_caocao', 'gen_zuoci', 'gen_huatuo'];
          const enemies: UnitSetupInput[] = bossIds.map((mId, idx) => ({
            uid: `raid_${idx}`,
            master: GENERAL_MAP[mId],
            grade: raidStage >= 2 ? 'SSR' : 'SR',
            step: 3 as StepLevel,
            isBoss: idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: raidStage % 2 === 1 ? 'chibi_heat' : 'xiliang_gale',
            bossGimmick: raidStage % 2 === 1 ? 'iron_shield' : 'speed_frenzy',
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
          });
          set({ activeBattle: battle, battleMode: 'raid', lastDrop: null, activeTab: 'battle' });
        },

        startPvpBattle: (target) => {
          const { citadel, tactics } = get();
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

          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: 'luoyang_night',
            decrees: [],
            allyCitadel: citadel,
            allyTactics: tactics,
          });
          set({
            activeBattle: battle,
            battleMode: 'pvp',
            activePvpTarget: target,
            lastDrop: null,
            activeTab: 'battle',
            toast: `[사내 비무] ${target.nickname}님에게 도전!`,
          });
        },

        setActiveBattle: (b) => set({ activeBattle: b }),

        finishBattle: (finalState) => {
          const {
            battleMode, selectedNodeId, selectedDecrees, generals, items, resources,
            unlockedNodeIds, clearedNodeIds, myRaidBestDamage, raidStage, raidMaxHp,
            remoteRaidEntries, nickname, userId, feed, citadel, towerFloor,
            activePvpTarget, pvpPoints, pvpWins, pvpLosses, regionRecords, remotePlayers,
          } = get();

          // 1) 실서버 PvP 비무
          if (battleMode === 'pvp') {
            bumpDaily('pvp_duel', 1);
            const targetName = activePvpTarget?.nickname ?? '상대';
            if (finalState.status === 'victory') {
              const gainPts = activePvpTarget && activePvpTarget.pvpPoints >= pvpPoints ? 35 : 20;
              const nextPts = pvpPoints + gainPts;
              const topOther = remotePlayers.filter((p) => p.id !== userId).sort((a, b) => b.pvpPoints - a.pvpPoints)[0];
              const isNewFirst = !topOther || nextPts > topOther.pvpPoints;
              const msg = isNewFirst
                ? `${nickname}님이 ${targetName}님을 꺾고 사내 비무 1위(${nextPts}점)에 등극했습니다!`
                : `${nickname}님이 사내 비무에서 ${targetName}님을 격파했습니다! (+${gainPts}점)`;
              void pushActivityFeed(userId, msg);
              set({
                pvpPoints: nextPts,
                pvpWins: pvpWins + 1,
                resources: { ...resources, gold: resources.gold + 1500, universalShards: resources.universalShards + 2 },
                feed: [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...feed].slice(0, 15),
                toast: `비무 승리! +${gainPts}점 (금화 +1,500, 만능조각 +2)`,
              });
            } else {
              const nextPts = Math.max(800, pvpPoints - 10);
              set({
                pvpPoints: nextPts,
                pvpLosses: pvpLosses + 1,
                toast: `${targetName}님에게 패배 (-10점). 병법서나 자동 배치로 덱을 다듬어 보세요!`,
              });
            }
            void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
            return;
          }

          // 2) 시련의 탑
          if (battleMode === 'tower') {
            if (finalState.status !== 'victory') {
              return set({ toast: `시련의 탑 ${towerFloor}층 공략 실패. 내정·병법·장비를 강화해 재도전하세요!` });
            }
            bumpDaily('win_battles', 1);
            const goldGain = 2000 + towerFloor * 350;
            const shardGain = towerFloor % 5 === 0 ? 15 : 5;
            const tpGain = towerFloor % 2 === 1 ? 1 : 2;
            const nextFloor = Math.min(50, towerFloor + 1);
            const msg = towerFloor % 5 === 0 ? `${nickname}님이 시련의 탑 ${towerFloor}층 보스를 돌파했습니다!` : null;
            if (msg) void pushActivityFeed(userId, msg);
            set({
              towerFloor: nextFloor,
              resources: {
                ...resources,
                gold: resources.gold + goldGain,
                universalShards: resources.universalShards + shardGain,
                tacticsPoints: resources.tacticsPoints + tpGain,
              },
              feed: msg ? [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...feed].slice(0, 15) : feed,
              toast: `시련의 탑 ${towerFloor}층 돌파! (금화 +${goldGain.toLocaleString()}, 만능조각 +${shardGain}, 병법P +${tpGain})`,
            });
            void get().syncMyProfileToServer();
            return;
          }

          // 3) 실서버 레이드
          if (battleMode === 'raid') {
            const newBest = Math.max(myRaidBestDamage, finalState.totalAllyDamage);
            void syncRaidDamage(userId, raidStage, newBest, buildMyDeckSnapshot());
            const othersDmg = remoteRaidEntries.filter((e) => e.userId !== userId).reduce((s, c) => s + c.maxDamage, 0);
            const totalCompanyDmg = othersDmg + newBest;
            if (totalCompanyDmg >= raidMaxHp) {
              const msg = `${nickname}님이 ${raidStage}단계 사내 레이드 보스 막타 격파! (+승급석 15, 병법P +2)`;
              void pushActivityFeed(userId, msg);
              set({
                raidStage: raidStage + 1,
                raidMaxHp: Math.round(raidMaxHp * 1.45),
                myRaidBestDamage: 0,
                resources: { ...resources, promoteStone: resources.promoteStone + 15, reforgeStone: resources.reforgeStone + 5, tacticsPoints: resources.tacticsPoints + 2 },
                feed: [{ id: `f_${Date.now()}`, text: msg, clap: 1, jealous: 0 }, ...feed].slice(0, 15),
                toast: `레이드 ${raidStage}단계 격파! 다음 단계 보스가 개방되었습니다.`,
              });
            } else {
              set({
                myRaidBestDamage: newBest,
                toast: `레이드 기록: ${finalState.totalAllyDamage.toLocaleString()} 피해 (최고 기록 ${newBest.toLocaleString()})`,
              });
            }
            void get().refreshServerLeaderboard();
            return;
          }

          // 4) 8대 권역 거점 전투 (+ 보스 거점 클리어 시 권역 태수 쟁탈!)
          if (finalState.status !== 'victory') return;
          bumpDaily('win_battles', 1);
          const node = NODE_MAP[selectedNodeId];
          const risk = calculateRiskLevel(selectedDecrees);
          const drop = rollBattleRewards({
            node,
            decrees: selectedDecrees,
            allItems: ITEMS,
            allGenerals: GENERALS,
            isBountifulRegion: node.regionId === 'chibi_heat',
            warRoomBonusPct: citadel.warRoomLv * 10,
            forgeGoldBonus: citadel.forgeLv * 3,
          });

          const isFirstClear = !clearedNodeIds.includes(node.id);
          let nextResources: PlayerResources = {
            ...resources,
            gold: resources.gold + drop.gold,
            enhanceStone: resources.enhanceStone + drop.enhanceStone,
            promoteStone: resources.promoteStone + drop.promoteStone,
            reforgeStone: resources.reforgeStone + drop.reforgeStone,
            tacticsPoints: resources.tacticsPoints + (isFirstClear && node.type === 'boss' ? 2 : isFirstClear ? 1 : 0),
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

          let nextRegionRecords = regionRecords;
          let nextFeed = feed;
          if (node.type === 'boss') {
            const prevRec = regionRecords[node.regionId];
            const isBetter = !prevRec || risk > prevRec.risk || (risk === prevRec.risk && finalState.round < prevRec.rounds);
            if (isBetter) {
              nextRegionRecords = {
                ...regionRecords,
                [node.regionId]: { risk, rounds: finalState.round, updatedAt: Date.now() },
              };
              const regName = REGIONS.find((r) => r.id === node.regionId)?.shortName ?? node.regionId;
              const msg = `${nickname}님이 [${regName}] 보스를 위험도 ${risk}단계(${finalState.round}R)로 격파해 태수 기록을 경신했습니다!`;
              void pushActivityFeed(userId, msg);
              nextFeed = [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...nextFeed].slice(0, 15);
            }
          }

          const legendaryHit = drop.droppedItems.find((i) => i.grade === 'LEGENDARY');
          if (legendaryHit) {
            const msg = `${nickname}님이 [전설] ${ITEM_MAP[legendaryHit.masterId].name}을(를) 획득했습니다!`;
            void pushActivityFeed(userId, msg);
            nextFeed = [{ id: `f_${Date.now()}_l`, text: msg, clap: 0, jealous: 0 }, ...nextFeed].slice(0, 15);
          }

          set({
            resources: nextResources,
            items: [...drop.droppedItems, ...items],
            generals: nextGenerals,
            unlockedNodeIds: Array.from(new Set([...unlockedNodeIds, ...node.neighbors])),
            clearedNodeIds: Array.from(new Set([...clearedNodeIds, node.id])),
            regionRecords: nextRegionRecords,
            lastDrop: finalDrop,
            feed: nextFeed,
          });

          if (node.type === 'boss') {
            void get().syncMyProfileToServer().then(() => get().refreshServerLeaderboard());
          }
        },

        doUpgradeGeneralStep: (uid) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const res = upgradeGeneralStep(target, resources);
          if (!res.ok) return set({ toast: res.error });
          set({ generals: generals.map((g) => (g.uid === uid ? res.general : g)), resources: res.resources, toast: `${GENERAL_MAP[target.masterId].name} ${res.general.step}단계 달성!` });
          void get().syncMyProfileToServer();
        },

        doPromoteGeneral: (uid, branchId) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const res = promoteGeneralGrade(target, resources, branchId);
          if (!res.ok) return set({ toast: res.error });
          set({
            generals: generals.map((g) => (g.uid === uid ? res.general : g)),
            resources: res.resources,
            toast: `${GENERAL_MAP[target.masterId].name} ${res.general.grade} 등급 승급 완료!`,
          });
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
          void get().syncMyProfileToServer();
        },

        doUpgradeItemStep: (itemUid) => {
          const { items, resources, citadel } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const discount = Math.min(48, citadel.forgeLv * 6);
          const res = upgradeItemStep(target, resources, discount);
          if (!res.ok) return set({ toast: res.error });
          bumpDaily('upgrade_item', 1);
          set({ items: items.map((i) => (i.uid === itemUid ? res.item : i)), resources: res.resources, toast: `${ITEM_MAP[target.masterId].name} ${res.item.step}단계 강화! (대장간 -${discount}%)` });
          void get().syncMyProfileToServer();
        },

        doPromoteItem: (itemUid) => {
          const { items, resources, citadel } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const res = promoteItemGrade({ targetItem: target, fodderItems: items, itemMasters: ITEM_MAP, resources, forgeGoldBonus: citadel.forgeLv * 3 });
          if (!res.ok) return set({ toast: res.error });
          bumpDaily('upgrade_item', 1);
          set({
            items: items.filter((i) => !res.consumedFodderUids.includes(i.uid)).map((i) => (i.uid === itemUid ? res.item : i)),
            resources: res.resources,
            toast: `${ITEM_MAP[target.masterId].name} ${res.item.grade} 승급! 신규 옵션 개방`,
          });
          void get().syncMyProfileToServer();
        },

        doTransplant: (targetUid, donorUid, tIdx, dIdx) => {
          const { items, resources } = get();
          const targetItem = items.find((i) => i.uid === targetUid);
          const donorItem = items.find((i) => i.uid === donorUid);
          if (!targetItem || !donorItem) return;
          const res = transplantSubstat({ targetItem, donorItem, targetSubstatIndex: tIdx, donorSubstatIndex: dIdx, resources });
          if (!res.ok) return set({ toast: res.error });
          set({
            items: items.filter((i) => i.uid !== res.consumedDonorUid).map((i) => (i.uid === targetUid ? res.updatedTarget : i)),
            resources: res.resources,
            toast: '옵션 이식 완료!',
          });
        },

        doDismantleAllCommon: () => {
          const { items, resources } = get();
          const targets = items.filter((i) => (i.grade === 'COMMON' || i.grade === 'RARE') && !i.equippedGeneralUid && !i.isLocked && !i.substats.some((s) => s.tier === 'gold'));
          if (targets.length === 0) return set({ toast: '분해할 미장착 일반/희귀 장비가 없습니다.' });
          const res = dismantleItems(targets);
          set({
            items: items.filter((i) => !res.dismantledUids.includes(i.uid)),
            resources: { ...resources, enhanceStone: resources.enhanceStone + res.enhanceStoneGained, reforgeStone: resources.reforgeStone + res.reforgeStoneGained },
            toast: `${res.dismantledUids.length}개 분해 완료 (+강화석 ${res.enhanceStoneGained}, 재련석 ${res.reforgeStoneGained})`,
          });
        },

        reactFeed: (id, kind) =>
          set((s) => ({
            feed: s.feed.map((f) => (f.id === id ? { ...f, [kind]: f[kind] + 1 } : f)),
          })),
      };
    },
    { name: 'samguk-web-v7' }
  )
);
