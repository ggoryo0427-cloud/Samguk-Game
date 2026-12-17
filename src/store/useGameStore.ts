import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import generalsRaw from '../data/generals.json';
import itemsRaw from '../data/items.json';
import nodesRaw from '../data/nodes.json';
import type { DispatchSlot, GeneralMaster, ItemMaster, NodeMaster, RegionEnv, TradeOffer, UserGeneral, UserItem } from '../types/game';
import { createBattleState, type BattleState, type DecreeId, type UnitSetupInput } from '../engine/battleEngine';
import { createItemInstance, rollBattleRewards, type BattleDropResult } from '../engine/dropSystem';
import {
  dismantleItems,
  promoteGeneralGrade,
  promoteItemGrade,
  transplantSubstat,
  upgradeGeneralStep,
  upgradeItemStep,
  type PlayerResources,
} from '../engine/upgradeSystem';
import { pushActivityFeed } from '../lib/multiplayer';

export const GENERALS = generalsRaw as GeneralMaster[];
export const ITEMS = itemsRaw as ItemMaster[];
export const REGIONS = nodesRaw.regions as RegionEnv[];
export const NODES = nodesRaw.nodes as NodeMaster[];

export const GENERAL_MAP = Object.fromEntries(GENERALS.map((g) => [g.id, g]));
export const ITEM_MAP = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const NODE_MAP = Object.fromEntries(NODES.map((n) => [n.id, n]));

export type GameTab = 'map' | 'battle' | 'generals' | 'items' | 'social';

export interface ActivityFeedItem {
  id: string;
  text: string;
  clap: number;
  jealous: number;
}

export interface ColleagueProfile {
  id: string;
  nickname: string;
  title: string;
  raidMaxDamage: number;
  partyMasterIds: string[];
  grade: 'R' | 'SR' | 'SSR';
}

const INITIAL_GENERALS: UserGeneral[] = [
  { uid: 'ug_1', masterId: 'gen_panfeng', grade: 'N', step: 1, shards: 15, equippedItems: {} },
  { uid: 'ug_2', masterId: 'gen_zhangfei_drunk', grade: 'R', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_3', masterId: 'gen_zhugeliang_ot', grade: 'SR', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_4', masterId: 'gen_machao', grade: 'SR', step: 1, shards: 10, equippedItems: {} },
  { uid: 'ug_5', masterId: 'gen_huatuo', grade: 'SR', step: 1, shards: 10, equippedItems: {} },
];

const INITIAL_ITEMS: UserItem[] = [
  createItemInstance(ITEM_MAP['wp_vet_halberd'], 'EPIC', 15),
  createItemInstance(ITEM_MAP['hr_gale_redhare'], 'EPIC', 15),
  createItemInstance(ITEM_MAP['ar_iron_shield'], 'RARE', 10),
  createItemInstance(ITEM_MAP['tr_iron_seal'], 'RARE', 10),
  createItemInstance(ITEM_MAP['wp_flame_fan'], 'COMMON', 5),
];

const MOCK_COLLEAGUES: ColleagueProfile[] = [
  { id: 'col_1', nickname: '김대리', title: '막타 도둑', raidMaxDamage: 24500, partyMasterIds: ['gen_panfeng', 'gen_lubu', 'gen_machao', 'gen_ganning', 'gen_diaochan'], grade: 'SR' },
  { id: 'col_2', nickname: '박과장', title: '비주류 장인', raidMaxDamage: 19200, partyMasterIds: ['gen_zhangfei_drunk', 'gen_yanbaihu', 'gen_zhouyu', 'gen_zhugeliang_ot', 'gen_huatuo'], grade: 'SR' },
  { id: 'col_3', nickname: '이팀장', title: '금손', raidMaxDamage: 31800, partyMasterIds: ['gen_panfeng', 'gen_xingdaorong', 'gen_caocao', 'gen_huangzhong', 'gen_liubei'], grade: 'SSR' },
];

const INITIAL_TRADES: TradeOffer[] = [
  { id: 'tr_1', sellerNickname: '이팀장', isMine: false, offerType: 'item', itemMasterId: 'tr_gale_artwar', itemGrade: 'EPIC', wantGold: 6500, status: 'open', createdAt: Date.now() - 3600000 },
  { id: 'tr_2', sellerNickname: '김대리', isMine: false, offerType: 'shards', generalMasterId: 'gen_lubu', shardCount: 15, wantGold: 8000, status: 'open', createdAt: Date.now() - 1800000 },
  { id: 'tr_3', sellerNickname: '박과장', isMine: false, offerType: 'item', itemMasterId: 'ar_flame_robe', itemGrade: 'LEGENDARY', wantGold: 14000, status: 'open', createdAt: Date.now() - 900000 },
];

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
  trades: TradeOffer[];
  activeBattle: BattleState | null;
  battleMode: 'node' | 'raid' | 'duel';
  lastDrop: BattleDropResult | null;
  toast: string | null;
  raidStage: number;
  raidMaxHp: number;
  myRaidBestDamage: number;
  colleagues: ColleagueProfile[];
  feed: ActivityFeedItem[];

  setAuthUser: (userId: string | undefined, nickname: string, mode: 'local' | 'supabase') => void;
  setActiveTab: (tab: GameTab) => void;
  toggleBossKey: () => void;
  toggleAutoFarm: () => void;
  setSelectedNode: (nodeId: string) => void;
  toggleDecree: (decree: DecreeId) => void;
  clearToast: () => void;
  pushExternalFeed: (text: string) => void;

  // 전투
  startNodeBattle: () => void;
  startRaidBattle: () => void;
  startFriendlyDuel: (colleagueId: string) => void;
  setActiveBattle: (b: BattleState | null) => void;
  finishBattle: (finalState: BattleState) => void;

  // 객잔 & 파견
  tavernRecruit: (nodeId: string) => void;
  assignDispatch: (nodeId: string, generalUid: string) => void;
  claimDispatch: (nodeId: string) => void;

  // 장수 · 장비 육성
  doUpgradeGeneralStep: (uid: string) => void;
  doPromoteGeneral: (uid: string, branchId?: string) => void;
  togglePartyMember: (uid: string) => void;
  doEquipItem: (generalUid: string, itemUid: string) => void;
  doUpgradeItemStep: (itemUid: string) => void;
  doPromoteItem: (itemUid: string) => void;
  doTransplant: (targetUid: string, donorUid: string, tIdx: number, dIdx: number) => void;
  doDismantleAllCommon: () => void;

  // 사내 교환 & 피드
  postItemTrade: (itemUid: string, wantGold: number) => void;
  buyTradeOffer: (tradeId: string) => void;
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
        resources: { gold: 18000, enhanceStone: 60, promoteStone: 18, reforgeStone: 12 },
        generals: INITIAL_GENERALS,
        partyUids: INITIAL_GENERALS.map((g) => g.uid),
        items: INITIAL_ITEMS,
        dispatches: [],
        trades: INITIAL_TRADES,
        activeBattle: null,
        battleMode: 'node',
        lastDrop: null,
        toast: null,
        raidStage: 1,
        raidMaxHp: 100000,
        myRaidBestDamage: 0,
        colleagues: MOCK_COLLEAGUES,
        feed: [
          { id: 'f1', text: '이팀장님이 [전설] 적토마(★속도+13)를 획득했습니다!', clap: 4, jealous: 7 },
          { id: 'f2', text: '김대리님이 1단계 사내 레이드 보스에 24,500 딜을 기록했습니다.', clap: 3, jealous: 1 },
        ],

        setAuthUser: (userId, nickname, mode) => set({ userId, nickname, authMode: mode, toast: `${nickname}님으로 접속되었습니다.` }),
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
        pushExternalFeed: (text) =>
          set((s) => ({
            feed: [{ id: `ext_${Date.now()}`, text, clap: 0, jealous: 0 }, ...s.feed].slice(0, 12),
          })),

        // ── 객잔 주점 영입 (금화 3,000G → 해당 거점 출몰 장수 중 1명 영입 또는 조각 20개)
        tavernRecruit: (nodeId) => {
          const { resources, generals } = get();
          const node = NODE_MAP[nodeId];
          if (!node || node.type !== 'tavern') return;
          const COST = 3000;
          if (resources.gold < COST) return set({ toast: `주점 영입에는 금화 ${COST.toLocaleString()}G가 필요합니다.` });

          const pool = node.enemies.length > 0 ? node.enemies : GENERALS.map((g) => g.id);
          const pickedId = pool[Math.floor(Math.random() * pool.length)];
          const master = GENERAL_MAP[pickedId];
          const existing = generals.find((g) => g.masterId === pickedId);

          if (existing) {
            set({
              resources: { ...resources, gold: resources.gold - COST },
              generals: generals.map((g) => (g.uid === existing.uid ? { ...g, shards: g.shards + 20 } : g)),
              toast: `[객잔] ${master.name}과(와) 술잔을 기울여 조각 +20개 획득!`,
            });
          } else {
            set({
              resources: { ...resources, gold: resources.gold - COST },
              generals: [
                ...generals,
                { uid: `ug_${Date.now()}`, masterId: master.id, grade: master.initialGrade, step: 1, shards: 0, equippedItems: {} },
              ],
              toast: `[객잔] ${master.name} (${master.initialGrade})이(가) 아군에 합류했습니다!`,
            });
          }
        },

        // ── 거점 파견 (오프라인 방치형 재료 자동 누적)
        assignDispatch: (nodeId, generalUid) => {
          const { dispatches, partyUids, generals } = get();
          if (partyUids.includes(generalUid)) return set({ toast: '출전 중인 5인 파티 장수는 파견할 수 없습니다. 대기 장수를 선택하세요.' });
          if (dispatches.some((d) => d.generalUid === generalUid)) return set({ toast: '이미 다른 거점에 파견 중인 장수입니다.' });
          const gen = generals.find((g) => g.uid === generalUid);
          if (!gen) return;

          const filtered = dispatches.filter((d) => d.nodeId !== nodeId);
          set({
            dispatches: [...filtered, { nodeId, generalUid, startedAt: Date.now() }],
            toast: `${GENERAL_MAP[gen.masterId].name}을(를) ${NODE_MAP[nodeId].name}에 파견했습니다!`,
          });
        },

        claimDispatch: (nodeId) => {
          const { dispatches, generals, resources } = get();
          const slot = dispatches.find((d) => d.nodeId === nodeId);
          if (!slot) return;
          const gen = generals.find((g) => g.uid === slot.generalUid);
          const node = NODE_MAP[nodeId];
          const region = REGIONS.find((r) => r.id === node?.regionId);
          if (!gen || !node || !region) return;

          const elapsedMin = Math.max(1, Math.floor((Date.now() - slot.startedAt) / 60000));
          const cappedMin = Math.min(480, elapsedMin); // 최대 8시간 누적
          const master = GENERAL_MAP[gen.masterId];
          const hasTagBonus = master.tags.some((t) => region.bonusTags.includes(t));
          const mult = (1 + node.tier * 0.2) * (hasTagBonus ? 1.5 : 1.0);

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
            toast: `[파견 수령${hasTagBonus ? ' · 태그 +50%!' : ''}] 금화 +${goldGain.toLocaleString()}, 강화석 +${stoneGain}, 승급석 +${promGain}`,
          });
        },

        startNodeBattle: () => {
          const { selectedNodeId, selectedDecrees } = get();
          const node = NODE_MAP[selectedNodeId];
          if (!node) return;
          const enemyGrade = node.tier >= 6 ? 'SSR' : node.tier >= 4 ? 'SR' : node.tier >= 2 ? 'R' : 'N';
          const enemies: UnitSetupInput[] = node.enemies.map((mId, idx) => ({
            uid: `en_${idx}_${mId}`,
            master: GENERAL_MAP[mId],
            grade: enemyGrade,
            step: Math.min(3, Math.max(1, node.tier - 1)) as 1 | 2 | 3,
            isBoss: node.type === 'boss' && idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: node.regionId,
            bossGimmick: node.bossGimmick,
            decrees: selectedDecrees,
          });
          set({ activeBattle: battle, battleMode: 'node', lastDrop: null, activeTab: 'battle' });
        },

        startRaidBattle: () => {
          const { raidStage } = get();
          const bossIds = ['gen_lubu', 'gen_zhouyu', 'gen_caocao', 'gen_zuoci', 'gen_huatuo'];
          const enemies: UnitSetupInput[] = bossIds.map((mId, idx) => ({
            uid: `raid_${idx}`,
            master: GENERAL_MAP[mId],
            grade: raidStage >= 2 ? 'SSR' : 'SR',
            step: 3,
            isBoss: idx === 0,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: raidStage % 2 === 1 ? 'chibi_heat' : 'xiliang_gale',
            bossGimmick: raidStage % 2 === 1 ? 'iron_shield' : 'speed_frenzy',
            decrees: [],
          });
          set({ activeBattle: battle, battleMode: 'raid', lastDrop: null, activeTab: 'battle' });
        },

        startFriendlyDuel: (colleagueId) => {
          const col = get().colleagues.find((c) => c.id === colleagueId);
          if (!col) return;
          const enemies: UnitSetupInput[] = col.partyMasterIds.map((mId, idx) => ({
            uid: `duel_${idx}`,
            master: GENERAL_MAP[mId],
            grade: col.grade,
            step: 2,
          }));
          const battle = createBattleState({
            allies: buildAllyInputs(),
            enemies,
            regionId: 'chibi_heat',
            decrees: [],
          });
          set({ activeBattle: battle, battleMode: 'duel', lastDrop: null, activeTab: 'battle', toast: `${col.nickname}님과 친선전 개시!` });
        },

        setActiveBattle: (b) => set({ activeBattle: b }),

        finishBattle: (finalState) => {
          const { battleMode, selectedNodeId, selectedDecrees, generals, items, resources, unlockedNodeIds, clearedNodeIds, myRaidBestDamage, raidStage, raidMaxHp, colleagues, nickname, userId, feed } = get();

          if (battleMode === 'raid') {
            const newBest = Math.max(myRaidBestDamage, finalState.totalAllyDamage);
            const totalCompanyDmg = colleagues.reduce((s, c) => s + c.raidMaxDamage, 0) + newBest;
            if (totalCompanyDmg >= raidMaxHp) {
              const msg = `${nickname}님이 ${raidStage}단계 사내 레이드 보스 막타 격파! (+승급석 15)`;
              void pushActivityFeed(userId, msg);
              set({
                raidStage: raidStage + 1,
                raidMaxHp: Math.round(raidMaxHp * 1.45),
                myRaidBestDamage: 0,
                resources: { ...resources, promoteStone: resources.promoteStone + 15, reforgeStone: resources.reforgeStone + 5 },
                feed: [{ id: `f_${Date.now()}`, text: msg, clap: 1, jealous: 0 }, ...feed].slice(0, 12),
                toast: `레이드 ${raidStage}단계 격파! 다음 단계 보스가 개방되었습니다.`,
              });
            } else {
              set({
                myRaidBestDamage: newBest,
                toast: `레이드 기록: ${finalState.totalAllyDamage.toLocaleString()} 피해 (최고 기록 ${newBest.toLocaleString()})`,
              });
            }
            return;
          }

          if (battleMode === 'duel') {
            set({ toast: finalState.status === 'victory' ? '친선전 승리! 사내 메신저에 자랑해 보세요.' : '친선전 패배... 세팅을 바꿔 다시 도전하세요!' });
            return;
          }

          if (finalState.status !== 'victory') return;
          const node = NODE_MAP[selectedNodeId];
          const drop = rollBattleRewards({
            node,
            decrees: selectedDecrees,
            allItems: ITEMS,
            allGenerals: GENERALS,
            ownedGeneralMasterIds: generals.map((g) => g.masterId),
            isBountifulRegion: node.regionId === 'chibi_heat',
          });

          const nextGenerals = [...generals];
          if (drop.capturedGeneral) {
            if (drop.capturedGeneral.isDuplicate) {
              const idx = nextGenerals.findIndex((g) => g.masterId === drop.capturedGeneral!.masterId);
              if (idx >= 0) nextGenerals[idx] = { ...nextGenerals[idx], shards: nextGenerals[idx].shards + drop.capturedGeneral.shardsGained };
            } else {
              const master = GENERAL_MAP[drop.capturedGeneral.masterId];
              nextGenerals.push({
                uid: `ug_${Date.now()}`,
                masterId: master.id,
                grade: master.initialGrade,
                step: 1,
                shards: 0,
                equippedItems: {},
              });
            }
          }

          const nextUnlocked = Array.from(new Set([...unlockedNodeIds, ...node.neighbors]));
          const nextCleared = Array.from(new Set([...clearedNodeIds, node.id]));
          const legendaryHit = drop.droppedItems.find((i) => i.grade === 'LEGENDARY');
          let nextFeed = feed;
          if (legendaryHit) {
            const msg = `${nickname}님이 [전설] ${ITEM_MAP[legendaryHit.masterId].name}을(를) 획득했습니다!`;
            void pushActivityFeed(userId, msg);
            nextFeed = [{ id: `f_${Date.now()}`, text: msg, clap: 0, jealous: 0 }, ...feed].slice(0, 12);
          }

          set({
            resources: {
              gold: resources.gold + drop.gold,
              enhanceStone: resources.enhanceStone + drop.enhanceStone,
              promoteStone: resources.promoteStone + drop.promoteStone,
              reforgeStone: resources.reforgeStone + drop.reforgeStone,
            },
            items: [...drop.droppedItems, ...items],
            generals: nextGenerals,
            unlockedNodeIds: nextUnlocked,
            clearedNodeIds: nextCleared,
            lastDrop: drop,
            feed: nextFeed,
          });
        },

        doUpgradeGeneralStep: (uid) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const res = upgradeGeneralStep(target, resources);
          if (!res.ok) return set({ toast: res.error });
          set({ generals: generals.map((g) => (g.uid === uid ? res.general : g)), resources: res.resources, toast: `${GENERAL_MAP[target.masterId].name} ${res.general.step}단계 달성!` });
        },

        doPromoteGeneral: (uid, branchId) => {
          const { generals, resources } = get();
          const target = generals.find((g) => g.uid === uid);
          if (!target) return;
          const res = promoteGeneralGrade(target, resources, branchId);
          if (!res.ok) return set({ toast: res.error });
          set({ generals: generals.map((g) => (g.uid === uid ? res.general : g)), resources: res.resources, toast: `${GENERAL_MAP[target.masterId].name} ${res.general.grade} 등급 승급 완료!` });
        },

        togglePartyMember: (uid) => {
          const { partyUids, dispatches } = get();
          if (dispatches.some((d) => d.generalUid === uid)) {
            return set({ toast: '파견 중인 장수는 파티에 편성할 수 없습니다.' });
          }
          if (partyUids.includes(uid)) {
            if (partyUids.length <= 1) return set({ toast: '최소 1명의 장수는 출전해야 합니다.' });
            set({ partyUids: partyUids.filter((id) => id !== uid) });
          } else {
            if (partyUids.length >= 5) return set({ toast: '최대 5명까지 편성할 수 있습니다.' });
            set({ partyUids: [...partyUids, uid] });
          }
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
        },

        doUpgradeItemStep: (itemUid) => {
          const { items, resources } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const res = upgradeItemStep(target, resources);
          if (!res.ok) return set({ toast: res.error });
          set({ items: items.map((i) => (i.uid === itemUid ? res.item : i)), resources: res.resources, toast: `${ITEM_MAP[target.masterId].name} ${res.item.step}단계 강화!` });
        },

        doPromoteItem: (itemUid) => {
          const { items, resources } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target) return;
          const res = promoteItemGrade({ targetItem: target, fodderItems: items, itemMasters: ITEM_MAP, resources });
          if (!res.ok) return set({ toast: res.error });
          set({
            items: items.filter((i) => !res.consumedFodderUids.includes(i.uid)).map((i) => (i.uid === itemUid ? res.item : i)),
            resources: res.resources,
            toast: `${ITEM_MAP[target.masterId].name} ${res.item.grade} 승급! 신규 옵션 개방`,
          });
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
            toast: '옵션 이식 완료! 재료 장비는 소모되었습니다.',
          });
        },

        doDismantleAllCommon: () => {
          const { items, resources } = get();
          const targets = items.filter((i) => (i.grade === 'COMMON' || i.grade === 'RARE') && !i.equippedGeneralUid && !i.isLocked && !i.substats.some((s) => s.tier === 'gold'));
          if (targets.length === 0) return set({ toast: '분해할 일반/희귀 장비가 없습니다. (★금색 옵션 자동 보호)' });
          const res = dismantleItems(targets);
          set({
            items: items.filter((i) => !res.dismantledUids.includes(i.uid)),
            resources: { ...resources, enhanceStone: resources.enhanceStone + res.enhanceStoneGained, reforgeStone: resources.reforgeStone + res.reforgeStoneGained },
            toast: `${res.dismantledUids.length}개 분해 완료 (+강화석 ${res.enhanceStoneGained}, 재련석 ${res.reforgeStoneGained})`,
          });
        },

        // ── 사내 1:1 교환 게시판
        postItemTrade: (itemUid, wantGold) => {
          const { items, trades, nickname } = get();
          const target = items.find((i) => i.uid === itemUid);
          if (!target || target.equippedGeneralUid) return set({ toast: '미장착 장비만 교환소에 등록할 수 있습니다.' });
          const offer: TradeOffer = {
            id: `tr_${Date.now()}`,
            sellerNickname: nickname,
            isMine: true,
            offerType: 'item',
            itemMasterId: target.masterId,
            itemGrade: target.grade,
            itemUid: target.uid,
            wantGold: Math.max(1000, wantGold),
            status: 'open',
            createdAt: Date.now(),
          };
          set({
            items: items.filter((i) => i.uid !== itemUid),
            trades: [offer, ...trades],
            toast: `${ITEM_MAP[target.masterId].name}을(를) 사내 교환소에 등록했습니다!`,
          });
        },

        buyTradeOffer: (tradeId) => {
          const { trades, resources, items, generals } = get();
          const offer = trades.find((t) => t.id === tradeId && t.status === 'open');
          if (!offer) return;
          if (offer.isMine) return set({ toast: '내가 등록한 매물은 직접 구매할 수 없습니다.' });
          if (resources.gold < offer.wantGold) return set({ toast: `금화가 부족합니다 (${offer.wantGold.toLocaleString()}G 필요).` });

          if (offer.offerType === 'item' && offer.itemMasterId && offer.itemGrade) {
            const newItem = createItemInstance(ITEM_MAP[offer.itemMasterId], offer.itemGrade, 18);
            set({
              resources: { ...resources, gold: resources.gold - offer.wantGold },
              items: [newItem, ...items],
              trades: trades.map((t) => (t.id === tradeId ? { ...t, status: 'completed' } : t)),
              toast: `${offer.sellerNickname}님에게서 [${offer.itemGrade}] ${ITEM_MAP[offer.itemMasterId].name} 교환 완료!`,
            });
          } else if (offer.offerType === 'shards' && offer.generalMasterId && offer.shardCount) {
            const existing = generals.find((g) => g.masterId === offer.generalMasterId);
            const gm = GENERAL_MAP[offer.generalMasterId];
            const nextGens = existing
              ? generals.map((g) => (g.uid === existing.uid ? { ...g, shards: g.shards + offer.shardCount! } : g))
              : [...generals, { uid: `ug_${Date.now()}`, masterId: gm.id, grade: gm.initialGrade, step: 1, shards: offer.shardCount, equippedItems: {} }];
            set({
              resources: { ...resources, gold: resources.gold - offer.wantGold },
              generals: nextGens,
              trades: trades.map((t) => (t.id === tradeId ? { ...t, status: 'completed' } : t)),
              toast: `${offer.sellerNickname}님에게서 ${gm.name} 조각 ${offer.shardCount}개 교환 완료!`,
            });
          }
        },

        reactFeed: (id, kind) =>
          set((s) => ({
            feed: s.feed.map((f) => (f.id === id ? { ...f, [kind]: f[kind] + 1 } : f)),
          })),
      };
    },
    { name: 'samguk-web-v5' }
  )
);
