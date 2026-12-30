import { useEffect, useMemo, useState } from 'react';
import {
  Coins, Gem, Hammer, Map, Sparkles, Swords, Trophy, Users,
  EyeOff, FastForward, Pause, Play, RefreshCw, Beer, Compass, Repeat, LogIn,
  Search, BookOpen, Star, Flame, Castle, Crown, HelpCircle, Wand2,
  CheckCircle2, ArrowLeft, ArrowLeftRight, RotateCcw, Mountain, Award, BarChart3, Layers, Trees, Pickaxe, Trash2, Bell, Settings, AlertTriangle, Menu, X
} from 'lucide-react';
import {
  GENERALS,
  GENERAL_MAP,
  ITEM_MAP,
  ITEMS,
  NODE_MAP,
  NODES,
  REGIONS,
  backupActiveToAccountSlot,
  hasLocalAccountSlot,
  listSavedAccountNicknames,
  normalizeAccountKey,
  useGameStore,
  type GameTab,
} from './store/useGameStore';
import { runFullBattle, stepBattleTurn } from './engine/battleEngine';
import { calculateRiskLevel, DECREE_META, getNodeEnemyGrade, getWorldDifficultyMeta, WORLD_DIFFICULTY_META } from './engine/dropSystem';
import {
  GACHA_COST_ONE,
  GACHA_COST_TEN,
  GACHA_PITY_LIMIT,
  GENERAL_GRADES,
  GENERAL_PROMOTE_COSTS,
  ITEM_GRADES,
  ITEM_PROMOTE_COSTS,
  LR_TRANSCEND_BRANCHES,
  MR_TRANSCEND_BRANCHES,
  STEP_COSTS,
  TAVERN_COST,
} from './engine/upgradeSystem';
import {
  EXCLUSIVE_RELIC_MAX_LV,
  getExclusiveRelicEffect,
  getExclusiveUpgradeCost,
} from './engine/exclusiveSystem';
import {
  ACHIEVEMENT_MAP,
  ACHIEVEMENTS,
  countSoloOwned,
} from './engine/achievementSystem';
import {
  CITADEL_META,
  DAILY_MISSIONS,
  evaluatePartySynergies,
  getPendingMintGold,
  getTodayDateKey,
  TACTIC_MAX_LV,
  TACTIC_RESET_GOLD,
  TACTICS_META,
} from './engine/progressionSystem';
import {
  computeAccountBuffs,
  GEM_CRAFT_DUST_COST,
  GEM_TIER_NAME,
  GEM_TYPE_META,
  getGemStatValue,
  getOfficeMeta,
  getRelicUpgradeCost,
  HISTORICAL_BONDS,
  OFFICE_RANKS,
  RELICS_META,
  SPECIAL_DUNGEONS,
} from './engine/powerSystem';
import {
  BUILDING_META_MAP,
  computeTerritoryEffects,
  getCastleTier,
  getPendingTerritoryYield,
  getRegionClearedCount,
  getRegionTotalBuildingLevel,
  getSpecialtyUpgradeCost,
  getStewardMultiplier,
  getUnlockedTerritorySlots,
  REGION_SPECIALTIES,
  TERRITORY_BUILDINGS,
} from './engine/territorySystem';
import { computeTodoSummary } from './engine/todoSystem';
import {
  BEAST_MAP,
  BEAST_MAX_LV,
  BEASTS_META,
  FORGE_COST_ONE,
  FORGE_COST_TEN,
  FORGE_PITY_LIMIT,
  getBeastUpgradeCost,
  getWaveEnemyStatScale,
  MAX_EXPEDITION_SLOTS,
  TREASURE_MAP_META,
  WORLD_BOSS_MILESTONES,
} from './engine/extraContentSystem';
import {
  getGeneralDisplayTier,
  getGeneralTranscendCost,
  getItemDisplayTier,
  getItemTranscendCost,
} from './engine/transcendSystem';
import {
  DEFAULT_INFINITE_TACTICS,
  EXTENDED_CITADEL_MAX_LV,
  EXTENDED_DEFENSE_MAX_LV,
  EXTENDED_TERRITORY_BUILDING_MAX_LV,
  EXTENDED_TERRITORY_SPECIALTY_MAX_LV,
  getBondMasteryInfo,
  getExtendedCastleTier,
  getExtendedCitadelCost,
  getExtendedSpecialtyCost,
  getExtendedTerritorySlotCost,
  getInfiniteTacticCost,
  INFINITE_TACTICS_META,
} from './engine/endgamePackSystem';
import { buildSoloAiProfiles, buildSoloAiRaidEntries, DUNGEON_MAX_TIER, getDungeonEnemyStatScale, getRegionShortKr, getTowerEnemyStatScale, INITIAL_SOLO_REGION_OWNERS, reconcileSoloRegionOwners, SOLO_AI_LIVE_INTERVAL_MS, SOLO_AI_MAX_COUNT, SOLO_AI_MIN_COUNT, TERRITORY_STAT_PCT_PER_REGION } from './engine/aiLeague';
import { loginWithNicknamePin, subscribeActivityFeed } from './lib/multiplayer';
import { downloadCloudSave, exportLocalSaveCode, importLocalSaveCode, isCloudSyncConfigured, uploadCloudSave } from './lib/cloudSave';
import { GeneralPortrait } from './components/GeneralPortrait';
import { ItemIcon } from './components/ItemIcon';
import type { GemTier, GemType, GeneralRole, ItemSlot, PowerBreakdown, RegionId, RemotePlayerProfile, SetId } from './types/game';

const GRADE_STYLE: Record<string, string> = {
  N: 'text-stone-300 border-stone-600 bg-stone-900',
  COMMON: 'text-stone-300 border-stone-600 bg-stone-900',
  R: 'text-sky-300 border-sky-500/60 bg-sky-950/60',
  RARE: 'text-sky-300 border-sky-500/60 bg-sky-950/60',
  SR: 'text-purple-300 border-purple-500/60 bg-purple-950/60',
  EPIC: 'text-purple-300 border-purple-500/60 bg-purple-950/60',
  SSR: 'text-amber-300 border-amber-400/70 bg-amber-950/60',
  LEGENDARY: 'text-amber-300 border-amber-400/70 bg-amber-950/60',
  UR: 'text-rose-300 border-rose-500 bg-rose-950/70',
  LR: 'text-cyan-200 border-cyan-400 bg-cyan-950/80 shadow-[0_0_10px_rgba(34,211,238,0.35)]',
  MR: 'text-yellow-100 border-yellow-300 bg-gradient-to-r from-fuchsia-950 via-rose-950 to-amber-950 shadow-[0_0_12px_rgba(253,224,71,0.45)]',
  MYTHIC: 'text-rose-300 border-rose-500 bg-rose-950/70',
  ANCIENT: 'text-cyan-200 border-cyan-400 bg-cyan-950/80 shadow-[0_0_10px_rgba(34,211,238,0.35)]',
  CELESTIAL: 'text-yellow-100 border-yellow-300 bg-gradient-to-r from-fuchsia-950 via-rose-950 to-amber-950 shadow-[0_0_12px_rgba(253,224,71,0.45)]',
};

const ITEM_GRADE_LABEL: Record<string, string> = {
  COMMON: '일반', RARE: '희귀', EPIC: '영웅', LEGENDARY: '전설', MYTHIC: '신화', ANCIENT: '태고', CELESTIAL: '천신',
};

const GENERAL_GRADE_LABEL: Record<string, string> = {
  N: 'N', R: 'R', SR: 'SR', SSR: 'SSR', UR: 'UR', LR: 'LR', MR: '신화(MR)',
};

const STAT_KR: Record<string, string> = {
  hp: '체력', atk: '공격력', def: '방어력', spd: '속도',
  critRate: '치명타율', critDmg: '치명타피해', effHit: '효과적중', effRes: '효과저항',
};

const SLOT_KR: Record<string, string> = {
  weapon: '무기', armor: '방어구', horse: '명마', treasure: '보물',
};

const SET_KR: Record<SetId, string> = {
  flame: '화염', gale: '질풍', ironwall: '철벽', veteran: '백전',
  frost: '빙결', shadow: '암습', radiance: '성광', berserk: '광전',
};

export default function App() {
  const store = useGameStore();
  const [speedMs, setSpeedMs] = useState(500);
  const [autoPlay, setAutoPlay] = useState(true);
  const [selectedGenUid, setSelectedGenUid] = useState<string>(store.generals[0]?.uid ?? '');
  const [selectedItemUid, setSelectedItemUid] = useState<string>(store.items[0]?.uid ?? '');
  const [donorItemUid, setDonorItemUid] = useState<string>('');
  const [branchModalUid, setBranchModalUid] = useState<string | null>(null);
  const [swapSlotIdx, setSwapSlotIdx] = useState<number | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [todoOpen, setTodoOpen] = useState(false);
  const [achOpen, setAchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [resetConfirmStep, setResetConfirmStep] = useState(false);
  const [resetModeConfirm, setResetModeConfirm] = useState<'solo' | 'multi' | null>(null);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileGenSheetOpen, setMobileGenSheetOpen] = useState(false);
  const [mobileItemSheetOpen, setMobileItemSheetOpen] = useState(false);
  const [aiMonitorOpen, setAiMonitorOpen] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true));
  const [syncNick, setSyncNick] = useState(store.nickname);
  const [syncPin, setSyncPin] = useState('');
  const [syncMsg, setSyncMsg] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);
  const [saveCodeInput, setSaveCodeInput] = useState('');
  const [invasionTick, setInvasionTick] = useState(() => Date.now());
  const [powerModalTarget, setPowerModalTarget] = useState<{ nickname: string; breakdown: PowerBreakdown; profile?: RemotePlayerProfile } | null>(null);

  const [mapSubView, setMapSubView] = useState<'world' | 'territory' | 'dungeons' | 'contents'>('world');
  const [selectedTerritoryRegion, setSelectedTerritoryRegion] = useState<RegionId>('chibi_heat');
  const [dungeonTier, setDungeonTier] = useState<number>(1);
  const [rosterSubView, setRosterSubView] = useState<'generals' | 'items' | 'forge'>('generals');

  const [mapRegionFilter, setMapRegionFilter] = useState<'all' | RegionId>('chibi_heat');
  const [genViewMode, setGenViewMode] = useState<'owned' | 'codex'>('owned');
  const [genRoleFilter, setGenRoleFilter] = useState<'all' | GeneralRole>('all');
  const [genSearch, setGenSearch] = useState('');
  const [itemSlotFilter, setItemSlotFilter] = useState<'all' | ItemSlot>('all');
  const [itemSetFilter, setItemSetFilter] = useState<'all' | SetId>('all');
  const [itemEquipFilter, setItemEquipFilter] = useState<'all' | 'unequipped' | 'equipped'>('all');

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginName, setLoginName] = useState(store.nickname);
  const [loginPin, setLoginPin] = useState('');
  const [loginMsg, setLoginMsg] = useState('');

  useEffect(() => {
    void store.refreshServerLeaderboard();
    const unsub = subscribeActivityFeed((text) => store.pushExternalFeed(text));
    return unsub;
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // AI 솔로 모드: 접속 시 최대 8시간 방치 정산 + 화면을 보고 있는 동안만 2분마다 실시간 자동 진행 (일시정지/위장 시 완전 정지)
  useEffect(() => {
    if ((store.playMode ?? 'multi') !== 'solo' || store.gamePaused || store.bossKeyMode) return;
    store.syncSoloAiIdleProgress();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        store.syncSoloAiIdleProgress();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    const liveTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        store.tickSoloAiLive();
      }
    }, SOLO_AI_LIVE_INTERVAL_MS);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(liveTimer);
    };
  }, [store.playMode, store.gamePaused, store.bossKeyMode]);

  useEffect(() => {
    if (!store.toast) return;
    const t = setTimeout(() => store.clearToast(), 3400);
    return () => clearTimeout(t);
  }, [store.toast]);

  useEffect(() => {
    if (!store.powerDelta) return;
    const t = setTimeout(() => store.clearPowerDelta(), 2600);
    return () => clearTimeout(t);
  }, [store.powerDelta]);

  useEffect(() => {
    if (store.gamePaused || store.bossKeyMode) return;
    if (store.activeTab !== 'battle' || !store.activeBattle) return;
    if (store.activeBattle.status === 'ongoing' && autoPlay) {
      const timer = setTimeout(() => {
        const next = stepBattleTurn(store.activeBattle!);
        store.setActiveBattle(next);
        if (next.status !== 'ongoing') store.finishBattle(next);
      }, speedMs);
      return () => clearTimeout(timer);
    }
    if (store.activeBattle.status === 'victory' && store.battleMode === 'node' && store.autoFarm) {
      const retryTimer = setTimeout(() => store.startNodeBattle(), 1500);
      return () => clearTimeout(retryTimer);
    }
    if (store.activeBattle.status === 'victory' && store.battleMode === 'tower' && store.autoTower) {
      const nextFloorTimer = setTimeout(() => store.startTowerBattle(), 1100);
      return () => clearTimeout(nextFloorTimer);
    }
    if (store.activeBattle.status === 'victory' && store.battleMode === 'wave' && (store.autoWave ?? true)) {
      const nextWaveTimer = setTimeout(() => store.startWaveBattle(store.activeWaveNumber), 1100);
      return () => clearTimeout(nextWaveTimer);
    }
  }, [store.activeTab, store.activeBattle, autoPlay, speedMs, store.autoFarm, store.autoTower, store.autoWave, store.activeWaveNumber, store.battleMode, store.gamePaused, store.bossKeyMode]);

  useEffect(() => {
    if (!store.pendingInvasion || store.gamePaused) return;
    const t = setInterval(() => {
      setInvasionTick(Date.now());
      if (store.pendingInvasion && Date.now() >= store.pendingInvasion.expiresAt) {
        store.autoResolveInvasion();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [store.pendingInvasion, store.gamePaused]);

  const handleLoginSubmit = async () => {
    const res = await loginWithNicknamePin(loginName, loginPin);
    setLoginMsg(res.message);
    if (res.ok) {
      const curMode = store.playMode ?? 'multi';
      const curKey = normalizeAccountKey(store.nickname);
      const nextKey = normalizeAccountKey(res.nickname);
      const isDifferentId = curKey !== nextKey && !(curKey === 'guest' && !store.userId);
      if (isDifferentId && !hasLocalAccountSlot(curMode, res.nickname) && isCloudSyncConfigured()) {
        backupActiveToAccountSlot(curMode, store.nickname);
        setLoginMsg(`${res.nickname}님의 클라우드 세이브를 확인하는 중...`);
        const cloudRes = await downloadCloudSave(res.nickname, loginPin);
        if (cloudRes.ok) {
          try {
            const raw = localStorage.getItem('samguk-web-v9');
            if (raw) {
              const parsed = JSON.parse(raw);
              if (parsed?.state) {
                parsed.state.userId = res.userId;
                parsed.state.nickname = res.nickname;
                parsed.state.authMode = res.mode;
                parsed.state.playMode = curMode;
                localStorage.setItem('samguk-web-v9', JSON.stringify(parsed));
              }
            }
          } catch {
            // ignore
          }
          setLoginMsg(`☁️ ${res.nickname}님의 클라우드 세이브를 불러왔습니다! 전환 중...`);
          setTimeout(() => window.location.reload(), 500);
          return;
        }
      }
      store.setAuthUser(res.userId, res.nickname, res.mode);
      setTimeout(() => {
        setLoginOpen(false);
        setLoginMsg('');
        setLoginPin('');
      }, 800);
    }
  };

  const partyGenerals = useMemo(
    () =>
      store.partyUids
        .map((uid) => store.generals.find((g) => g.uid === uid))
        .filter((g): g is NonNullable<typeof g> => Boolean(g)),
    [store.partyUids, store.generals]
  );

  const partySynergies = useMemo(
    () => evaluatePartySynergies(partyGenerals.map((g) => GENERAL_MAP[g.masterId]).filter(Boolean)),
    [partyGenerals]
  );

  const powerBreakdown = store.getPowerBreakdown();
  const officeMeta = getOfficeMeta(store.officeRank);
  const achievementCtx = useMemo(
    () => ({
      generals: store.generals,
      towerFloor: store.towerFloor,
      soloOwnedCount: countSoloOwned(store.soloRegionOwners),
      totalPvpWins: (store.pvpWins ?? 0) + (store.soloPvpWins ?? 0),
      defenseWins: store.defenseWins ?? 0,
    }),
    [store.generals, store.towerFloor, store.soloRegionOwners, store.pvpWins, store.soloPvpWins, store.defenseWins]
  );
  const claimableAchCount = useMemo(
    () => ACHIEVEMENTS.filter((a) => !(store.claimedAchievementIds ?? []).includes(a.id) && a.check(achievementCtx)).length,
    [store.claimedAchievementIds, achievementCtx]
  );
  const equippedTitleMeta = store.equippedTitleId ? ACHIEVEMENT_MAP[store.equippedTitleId] : undefined;
  const nextOfficeMeta = store.officeRank < OFFICE_RANKS.length - 1 ? OFFICE_RANKS[store.officeRank + 1] : null;
  const pendingMint = getPendingMintGold(store.citadel);

  const accountSummary = useMemo(
    () =>
      computeAccountBuffs({
        generals: store.generals,
        discoveredItemIds: store.discoveredItemIds,
        equippedGemUids: store.equippedGemUids,
        gems: store.gems,
        relicLevels: store.relicLevels,
        officeRank: store.officeRank,
      }),
    [store.generals, store.discoveredItemIds, store.equippedGemUids, store.gems, store.relicLevels, store.officeRank]
  );

  const ownedMasterSet = useMemo(() => new Set(store.generals.map((g) => g.masterId)), [store.generals]);
  const claimableBondsCount = useMemo(
    () => HISTORICAL_BONDS.filter((b) => !store.claimedBondIds.includes(b.id) && b.requiredIds.every((id) => ownedMasterSet.has(id))).length,
    [store.claimedBondIds, ownedMasterSet]
  );

  // 합성 가능한 보옥 그룹 계산
  const synthesizableGemGroups = useMemo(() => {
    const counts: Record<string, { type: GemType; tier: GemTier; count: number }> = {};
    for (const g of store.gems) {
      if (g.tier >= 8) continue;
      const key = `${g.type}_${g.tier}`;
      if (!counts[key]) counts[key] = { type: g.type, tier: g.tier, count: 0 };
      counts[key].count += 1;
    }
    return Object.values(counts).filter((x) => x.count >= 3);
  }, [store.gems]);

  const isSoloMode = (store.playMode ?? 'multi') === 'solo';

  const activeSoloAiCount = Math.max(SOLO_AI_MIN_COUNT, Math.min(SOLO_AI_MAX_COUNT, store.soloAiCount ?? SOLO_AI_MAX_COUNT));

  const soloOwners = useMemo(
    () => reconcileSoloRegionOwners(activeSoloAiCount, store.soloRegionOwners ?? INITIAL_SOLO_REGION_OWNERS),
    [activeSoloAiCount, store.soloRegionOwners]
  );

  const soloAiProfiles = useMemo(
    () => buildSoloAiProfiles(store.soloAiGrowthTick ?? 0, store.soloAiOverrides ?? {}, activeSoloAiCount, soloOwners),
    [store.soloAiGrowthTick, store.soloAiOverrides, activeSoloAiCount, soloOwners]
  );

  const soloAiRaidEntries = useMemo(
    () => buildSoloAiRaidEntries(store.soloAiGrowthTick ?? 0, store.soloAiOverrides ?? {}, activeSoloAiCount),
    [store.soloAiGrowthTick, store.soloAiOverrides, activeSoloAiCount]
  );



  const livePowerRanking = useMemo(() => {
    if (!isSoloMode) return [];
    return [
      ...soloAiProfiles.map((p) => ({
        id: p.id,
        nickname: p.nickname,
        power: p.power,
        isMe: false,
        profile: p,
      })),
      {
        id: 'me_solo',
        nickname: `${store.nickname}(나)`,
        power: powerBreakdown.total,
        isMe: true,
        profile: null as RemotePlayerProfile | null,
      },
    ].sort((a, b) => b.power - a.power);
  }, [isSoloMode, soloAiProfiles, store.nickname, powerBreakdown.total]);

  const regionGovernors = useMemo(() => {
    const map: Partial<Record<RegionId, { nickname: string; risk: number; rounds: number; isMe: boolean; power?: number }>> = {};

    if (isSoloMode) {
      for (const r of REGIONS) {
        const ownerId = soloOwners[r.id];
        if (ownerId === 'me') {
          map[r.id] = { nickname: store.nickname, risk: 0, rounds: 0, isMe: true, power: powerBreakdown.total };
        } else {
          const ai = soloAiProfiles.find((p) => p.id === ownerId);
          if (ai) {
            map[r.id] = { nickname: ai.nickname, risk: ai.officeRank, rounds: 0, isMe: false, power: ai.power };
          }
        }
      }
      return map;
    }

    const allProfiles: { nickname: string; isMe: boolean; records: RemotePlayerProfile['regionRecords'] }[] = [
      ...store.remotePlayers.filter((p) => p.id !== store.userId).map((p) => ({
        nickname: p.nickname,
        isMe: false,
        records: p.regionRecords ?? {},
      })),
      { nickname: store.nickname, isMe: true, records: store.regionRecords },
    ];

    for (const r of REGIONS) {
      let best: { nickname: string; risk: number; rounds: number; isMe: boolean } | undefined;
      for (const p of allProfiles) {
        const rec = p.records[r.id];
        if (!rec) continue;
        if (!best || rec.risk > best.risk || (rec.risk === best.risk && rec.rounds < best.rounds)) {
          best = { nickname: p.nickname, risk: rec.risk, rounds: rec.rounds, isMe: p.isMe };
        }
      }
      if (best) map[r.id] = best;
    }
    return map;
  }, [isSoloMode, soloOwners, soloAiProfiles, store.remotePlayers, store.regionRecords, store.nickname, store.userId, powerBreakdown.total]);

  const myGovernorRegionIds = useMemo(
    () => (Object.keys(regionGovernors) as RegionId[]).filter((rid) => regionGovernors[rid]?.isMe),
    [regionGovernors]
  );

  const territoryEffects = useMemo(
    () =>
      computeTerritoryEffects({
        territories: store.territories,
        clearedNodeIds: store.clearedNodeIds,
        nodes: NODES,
        regions: REGIONS,
        generals: store.generals,
        generalMap: GENERAL_MAP,
        governorRegionIds: new Set(myGovernorRegionIds),
      }),
    [store.territories, store.clearedNodeIds, store.generals, myGovernorRegionIds]
  );

  const pendingTerritory = getPendingTerritoryYield(territoryEffects.rates, store.lastTerritoryClaimAt);
  const pendingTerritoryAny =
    pendingTerritory.gold + pendingTerritory.wood + pendingTerritory.iron + pendingTerritory.gemDust + pendingTerritory.relicShards;

  const busyStewardUids = useMemo(
    () =>
      new Set(
        (Object.values(store.territories) as { stewardGeneralUid?: string }[])
          .map((t) => t.stewardGeneralUid)
          .filter((id): id is string => Boolean(id))
      ),
    [store.territories]
  );

  if (store.bossKeyMode) {
    return (
      <div className="min-h-screen bg-white text-slate-800 p-6 font-sans">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center border-b pb-3 mb-4">
            <h1 className="text-lg font-bold">2026 Q4 핵심 과제 및 조직 지표 트래커 (v9.0)</h1>
            <button onClick={store.toggleBossKey} className="text-xs px-3 py-1.5 border rounded hover:bg-slate-100 cursor-pointer">
              대시보드 복귀
            </button>
          </div>
          <table className="w-full text-sm border-collapse border">
            <thead className="bg-slate-100">
              <tr>
                <th className="border p-2 text-left">과제 코드</th>
                <th className="border p-2 text-left">담당 부서</th>
                <th className="border p-2 text-left">진척률</th>
                <th className="border p-2 text-left">상태</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="border p-2">PRJ-104</td><td className="border p-2">전략기획팀</td><td className="border p-2">84%</td><td className="border p-2 text-emerald-700">정상 진행</td></tr>
              <tr><td className="border p-2">PRJ-109</td><td className="border p-2">인사문화팀</td><td className="border p-2">62%</td><td className="border p-2 text-amber-700">검토 대기</td></tr>
              <tr><td className="border p-2">PRJ-112</td><td className="border p-2">운영지원팀</td><td className="border p-2">100%</td><td className="border p-2 text-slate-500">완료</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const currentDiff = store.worldDifficulty ?? 1;
  const currentDiffMeta = getWorldDifficultyMeta(currentDiff);
  const effectiveUnlockedDiff = (() => {
    let maxD = Math.max(store.unlockedWorldDifficulty ?? 1, store.clearedNodeIds.length >= NODES.length ? 2 : 1);
    for (let lv = 2; lv < WORLD_DIFFICULTY_META.length; lv++) {
      const c = store.difficultyClearedNodes?.[lv as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10] ?? [];
      if (c.length >= NODES.length && lv + 1 > maxD) maxD = lv + 1;
    }
    return Math.min(WORLD_DIFFICULTY_META.length, maxD);
  })();
  const activeClearedIds = currentDiff === 1 ? store.clearedNodeIds : (store.difficultyClearedNodes?.[currentDiff] ?? []);
  const activeUnlockedIds = currentDiff === 1 ? store.unlockedNodeIds : (store.difficultyUnlockedNodes?.[currentDiff] ?? ['chibi_1']);

  const selectedNode = NODE_MAP[store.selectedNodeId];
  const selectedRegion = REGIONS.find((r) => r.id === selectedNode?.regionId);
  const riskLevel = calculateRiskLevel(store.selectedDecrees);
  const activeFeed = isSoloMode ? (store.soloFeed ?? []) : store.feed;
  const activePvpPoints = isSoloMode ? (store.soloPvpPoints ?? 1000) : store.pvpPoints;
  const activePvpWins = isSoloMode ? (store.soloPvpWins ?? 0) : store.pvpWins;
  const activePvpLosses = isSoloMode ? (store.soloPvpLosses ?? 0) : store.pvpLosses;
  const activeRaidStage = isSoloMode ? (store.soloRaidStage ?? 1) : store.raidStage;
  const activeRaidMaxHp = isSoloMode ? (store.soloRaidMaxHp ?? 120000) : store.raidMaxHp;
  const activeMyRaidBest = isSoloMode ? (store.soloMyRaidBestDamage ?? 0) : store.myRaidBestDamage;
  const activeRaidEntries = isSoloMode
    ? [
        ...soloAiRaidEntries,
        { userId: 'me_solo', nickname: `${store.nickname} (나)`, maxDamage: activeMyRaidBest, isBot: false },
      ].sort((a, b) => b.maxDamage - a.maxDamage)
    : store.remoteRaidEntries;
  const othersRaidDmg = isSoloMode
    ? soloAiRaidEntries.slice(0, 3).reduce((acc, c) => acc + c.maxDamage, 0)
    : store.remoteRaidEntries.filter((e) => e.userId !== store.userId).reduce((acc, c) => acc + c.maxDamage, 0);
  const totalRaidDmg = othersRaidDmg + activeMyRaidBest;
  const raidHpPercent = Math.max(0, Math.round(((activeRaidMaxHp - totalRaidDmg) / activeRaidMaxHp) * 100));

  const visibleNodes = mapRegionFilter === 'all' ? NODES : NODES.filter((n) => n.regionId === mapRegionFilter);
  const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));

  const canPromoteOffice = Boolean(
    nextOfficeMeta &&
      powerBreakdown.total >= nextOfficeMeta.reqPower &&
      store.towerFloor >= nextOfficeMeta.reqTowerFloor &&
      store.generals.length >= nextOfficeMeta.reqGenerals
  );

  const todoSummary = computeTodoSummary({
    resources: store.resources,
    generals: store.generals,
    partyUids: store.partyUids,
    items: store.items,
    itemMap: ITEM_MAP,
    dispatches: store.dispatches,
    clearedNodeIds: store.clearedNodeIds,
    nodes: NODES,
    regions: REGIONS,
    territories: store.territories,
    pendingTerritoryAny,
    citadel: store.citadel,
    tactics: store.tactics,
    dailyQuests: store.dailyQuests,
    claimedBondIds: store.claimedBondIds,
    gems: store.gems,
    equippedGemUids: store.equippedGemUids,
    relicLevels: store.relicLevels,
    officeRank: store.officeRank,
    totalPower: powerBreakdown.total,
    towerFloor: store.towerFloor,
  });

  const navItems: { id: GameTab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'map', label: '전략·던전', icon: <Map className="w-4 h-4" />, count: todoSummary.byTab.map },
    { id: 'battle', label: '전장', icon: <Swords className="w-4 h-4" />, count: todoSummary.byTab.battle },
    { id: 'codex', label: '도감·내실', icon: <Layers className="w-4 h-4" />, count: todoSummary.byTab.codex },
    { id: 'relics', label: '신기·보옥', icon: <Award className="w-4 h-4" />, count: todoSummary.byTab.relics },
    { id: 'summon', label: '소환', icon: <Flame className="w-4 h-4" />, count: todoSummary.byTab.summon },
    { id: 'roster', label: '장수·장비', icon: <Users className="w-4 h-4" />, count: todoSummary.byTab.roster },
    { id: 'social', label: isSoloMode ? 'AI 리그' : '사내 랭킹', icon: <Trophy className="w-4 h-4" />, count: todoSummary.byTab.social },
  ];

  const selectedGen = store.generals.find((g) => g.uid === selectedGenUid) ?? store.generals[0];
  const selectedItem = store.items.find((i) => i.uid === selectedItemUid) ?? store.items[0];
  const branchGen = branchModalUid ? store.generals.find((g) => g.uid === branchModalUid) : null;
  const activeDispatch = store.dispatches.find((d) => d.nodeId === selectedNode?.id);
  const idleGenerals = store.generals.filter(
    (g) => !store.partyUids.includes(g.uid) && !store.dispatches.some((d) => d.generalUid === g.uid)
  );

  const ownedByMaster = Object.fromEntries(store.generals.map((g) => [g.masterId, g]));
  const genByUid = Object.fromEntries(store.generals.map((g) => [g.uid, g]));

  const filteredOwnedGens = store.generals.filter((g) => {
    const m = GENERAL_MAP[g.masterId];
    if (!m) return false;
    if (genRoleFilter !== 'all' && m.role !== genRoleFilter) return false;
    if (genSearch && !m.name.includes(genSearch)) return false;
    return true;
  });
  const filteredCodexGens = GENERALS.filter((m) => {
    if (genRoleFilter !== 'all' && m.role !== genRoleFilter) return false;
    if (genSearch && !m.name.includes(genSearch)) return false;
    return true;
  });

  const filteredItems = store.items.filter((it) => {
    const m = ITEM_MAP[it.masterId];
    if (!m) return false;
    if (itemSlotFilter !== 'all' && m.slot !== itemSlotFilter) return false;
    if (itemSetFilter !== 'all' && m.setId !== itemSetFilter) return false;
    if (itemEquipFilter === 'unequipped' && it.equippedGeneralUid) return false;
    if (itemEquipFilter === 'equipped' && !it.equippedGeneralUid) return false;
    return true;
  });

  const todayKey = getTodayDateKey();
  const activeDaily = store.dailyQuests.dateKey === todayKey
    ? store.dailyQuests
    : { dateKey: todayKey, progress: { win_battles: 0, upgrade_item: 0, pvp_duel: 0 }, claimed: { win_battles: false, upgrade_item: false, pvp_duel: false } };

  const myProfileId = isSoloMode ? 'me_solo' : (store.userId ?? 'me_local');
  const pvpRankingList: RemotePlayerProfile[] = [
    ...(isSoloMode ? soloAiProfiles : store.remotePlayers.filter((p) => p.id !== store.userId)),
    {
      id: myProfileId,
      nickname: `${store.nickname} (나)`,
      isBot: false,
      officeRank: store.officeRank,
      power: powerBreakdown.total,
      powerBreakdown,
      pvpPoints: activePvpPoints,
      pvpWins: activePvpWins,
      pvpLosses: activePvpLosses,
      towerFloor: store.towerFloor,
      deck: partyGenerals.map((g) => ({ masterId: g.masterId, grade: g.grade, step: g.step })),
      regionRecords: store.regionRecords,
      updatedAt: Date.now(),
    },
  ].sort((a, b) => b.pvpPoints - a.pvpPoints || b.power - a.power);

  return (
    <div className={isMobile ? 'h-[100dvh] w-full overflow-hidden bg-[#0c0d10] text-[#e8dcc4] flex flex-col' : 'min-h-screen bg-[#0c0d10] text-[#e8dcc4] flex flex-col'}>
      {/* 모바일 전용 1줄 컴팩트 상단 바 (가로 스크롤 0%) */}
      {isMobile && (
        <header className="shrink-0 bg-[#141210] border-b border-[#3a2e22] px-2.5 py-1.5 flex items-center justify-between gap-1.5 z-30">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="w-7 h-7 rounded bg-[#991b1b] border border-[#d4af37] flex items-center justify-center font-black text-xs text-[#e8dcc4] shrink-0">亂</span>
            <button
              onClick={() => setPowerModalTarget({ nickname: store.nickname, breakdown: powerBreakdown })}
              className="px-2 py-1 rounded bg-[#2a1f16] border border-[#facc15]/80 text-amber-300 text-[11px] font-black flex items-center gap-1 cursor-pointer shrink-0"
            >
              <BarChart3 className="w-3 h-3" /> {powerBreakdown.total.toLocaleString()}
            </button>
            <span className="px-1.5 py-1 rounded bg-[#0e0c0a] border border-[#3a2e22] text-[11px] font-bold text-amber-200 flex items-center gap-1 truncate">
              <Coins className="w-3 h-3 text-amber-400 shrink-0" />
              {store.resources.gold >= 10000 ? `${(store.resources.gold / 10000).toFixed(1)}만` : store.resources.gold.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={store.toggleGamePause}
              className={`p-1.5 rounded border cursor-pointer ${
                store.gamePaused ? 'bg-sky-700 border-sky-400 text-white' : 'bg-[#231e18] border-[#4a3b2c] text-[#e8dcc4]'
              }`}
              title={store.gamePaused ? '재개' : '일시정지'}
            >
              {store.gamePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setTodoOpen(true)}
              className="relative p-1.5 rounded bg-rose-950/80 border border-rose-500/70 text-rose-100 cursor-pointer"
              title="할 일"
            >
              <Bell className="w-3.5 h-3.5 text-amber-300" />
              {todoSummary.total > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center">
                  {todoSummary.total > 99 ? '99+' : todoSummary.total}
                </span>
              )}
            </button>
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="relative px-2 py-1.5 rounded bg-[#231e18] border border-[#d4af37]/60 text-[#f3e5c8] text-[11px] font-black flex items-center gap-1 cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5 text-[#d4af37]" /> 메뉴
              {claimableAchCount > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400 absolute -top-0.5 -right-0.5" />
              )}
            </button>
          </div>
        </header>
      )}

      {/* 데스크톱 상단 전광판 & 멀티/AI 솔로 전환 */}
      {!isMobile && (
      <div className="bg-[#141210] border-b border-[#3a2e22] px-2.5 sm:px-4 py-1.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
        <div className="truncate text-[#d4af37] flex-1 min-w-0 text-[11px] sm:text-xs">
          [{isSoloMode ? 'AI 리그' : '사내 전광판'}] {activeFeed[0]?.text ?? '중원 혼돈기 v9 — 영지 개발 · 전투력 총력전'}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto sm:overflow-visible sm:flex-wrap pb-0.5 sm:pb-0">
          <div className="flex items-center rounded-md border border-[#4a3b2c] bg-[#0e0c0a] p-0.5">
            <button
              onClick={() => store.setPlayMode('multi')}
              className={`px-2 py-0.5 rounded text-[11px] font-black cursor-pointer transition ${
                !isSoloMode ? 'bg-[#991b1b] text-white' : 'text-[#a89880] hover:text-white'
              }`}
            >
              👥 사내 멀티
            </button>
            <button
              onClick={() => store.setPlayMode('solo')}
              className={`px-2 py-0.5 rounded text-[11px] font-black cursor-pointer transition ${
                isSoloMode ? 'bg-pink-700 text-white' : 'text-[#a89880] hover:text-white'
              }`}
            >
              🤖 AI 솔로
            </button>
          </div>
          <button
            onClick={() => setTodoOpen(true)}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-rose-950/80 border border-rose-500/70 text-rose-100 hover:bg-rose-900 cursor-pointer font-black"
          >
            <Bell className="w-3.5 h-3.5 text-amber-300" />
            <span>할 일</span>
            {todoSummary.total > 0 && (
              <span className="min-w-[18px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black inline-flex items-center justify-center">
                {todoSummary.total > 99 ? '99+' : todoSummary.total}
              </span>
            )}
          </button>
          <button
            onClick={() => setAchOpen(true)}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-purple-950/80 border border-purple-500/70 text-purple-100 hover:bg-purple-900 cursor-pointer font-black"
          >
            <Award className="w-3.5 h-3.5 text-yellow-300" />
            <span>업적·칭호</span>
            {claimableAchCount > 0 && (
              <span className="min-w-[18px] h-[16px] px-1 rounded-full bg-amber-500 text-black text-[10px] font-black inline-flex items-center justify-center">
                {claimableAchCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setGuideOpen(true)}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-950/70 border border-amber-500/60 text-amber-200 hover:bg-amber-900 cursor-pointer font-bold"
          >
            <HelpCircle className="w-3.5 h-3.5" /> 가이드
          </button>
          <button
            onClick={() => setLoginOpen(true)}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#231e18] border border-[#d4af37]/50 text-[#f3e5c8] hover:bg-[#32291f] cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 text-[#d4af37]" /> {store.nickname} ({store.authMode === 'supabase' ? '실서버' : '로컬'})
          </button>
          <button
            onClick={() => {
              setResetConfirmStep(false);
              setSettingsOpen(true);
            }}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#231e18] border border-[#4a3b2c] text-[#e8dcc4]/90 hover:text-white hover:border-[#d4af37]/60 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" /> 설정
          </button>
          <button
            onClick={store.toggleGamePause}
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded border cursor-pointer font-bold transition ${
              store.gamePaused
                ? 'bg-sky-700 border-sky-400 text-white hover:bg-sky-600'
                : 'bg-[#231e18] border-[#4a3b2c] text-[#e8dcc4]/90 hover:text-white hover:border-sky-400/60'
            }`}
          >
            {store.gamePaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {store.gamePaused ? '재개' : '일시정지'}
          </button>
          <button
            onClick={store.toggleBossKey}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#231e18] border border-[#4a3b2c] text-[#e8dcc4]/80 hover:text-white cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" /> 위장
          </button>
        </div>
      </div>
      )}

      {/* 긴급 영토 침공 방어전 배너 */}
      {isSoloMode && store.pendingInvasion && (
        <div className="bg-gradient-to-r from-rose-950 via-red-950 to-amber-950 border-b-2 border-rose-500 px-4 py-2.5 text-xs shadow-lg">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-rose-100 font-black">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 animate-pulse" />
              <span>
                🚨 [긴급 영토 피습!] <strong className="text-amber-300">{store.pendingInvasion.attackerName}</strong>({store.pendingInvasion.attackerPower.toLocaleString()})님이 내{' '}
                <strong className="text-yellow-300">[{getRegionShortKr(store.pendingInvasion.regionId)}]</strong>을(를) 침공했습니다! (남은 시간{' '}
                {Math.max(0, Math.ceil((store.pendingInvasion.expiresAt - invasionTick) / 1000))}초)
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={store.startDefenseBattle}
                className="px-3.5 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 border border-amber-300 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5" /> 긴급 방어 출진
              </button>
              <button
                onClick={store.autoResolveInvasion}
                className="px-2.5 py-1.5 rounded-md bg-[#231d17] hover:bg-[#32291f] border border-[#4a3b2c] text-[#e8dcc4] text-xs font-bold cursor-pointer"
              >
                자동 방어
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 일시정지 상태 배너 */}
      {store.gamePaused && (
        <div className="bg-sky-950/90 border-b border-sky-400/70 px-4 py-2 text-xs">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sky-100 font-bold">
              <Pause className="w-4 h-4 text-sky-300 shrink-0" />
              <span>게임 일시정지 중 — AI 성장 · 영토 침공 · 자동전투 · 방치 타이머가 모두 멈춰 있습니다. (창을 닫아도 정지 유지)</span>
            </div>
            <button
              onClick={store.toggleGamePause}
              className="px-3 py-1 rounded-md bg-sky-600 hover:bg-sky-500 border border-sky-300 text-white text-xs font-black flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Play className="w-3.5 h-3.5" /> 게임 재개하기
            </button>
          </div>
        </div>
      )}

      {/* 데스크톱 전용 헤더 & 전투력 내역서 & 자원 바 */}
      {!isMobile && (
      <header className="bg-[#12100e]/90 border-b border-[#3a2e22] px-2.5 sm:px-4 py-2 sm:py-2.5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded bg-[#991b1b] border border-[#d4af37] flex items-center justify-center font-black text-sm sm:text-base text-[#e8dcc4] shrink-0">亂</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h1 className="text-sm sm:text-lg font-black tracking-wide text-[#f3e5c8] leading-tight">
                  중원 혼돈기 <span className="text-[11px] sm:text-xs font-normal text-[#d4af37]">v9</span>
                </h1>
                <span className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded border font-black ${officeMeta.badgeColor}`}>
                  {officeMeta.title}
                </span>
                {equippedTitleMeta && (
                  <button
                    onClick={() => setAchOpen(true)}
                    className={`text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 rounded border font-black cursor-pointer ${equippedTitleMeta.titleColor}`}
                  >
                    🏅 {equippedTitleMeta.title}
                  </button>
                )}
                <button
                  onClick={() => setPowerModalTarget({ nickname: store.nickname, breakdown: powerBreakdown })}
                  className="text-[11px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded bg-[#2a1f16] hover:bg-[#3a2a1c] border border-[#facc15]/80 text-amber-300 font-black flex items-center gap-1 cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" /> {powerBreakdown.total.toLocaleString()}
                </button>
              </div>
              <p className="hidden sm:block text-[11px] text-[#a89880]">8대 영지 점령·건설(목재·철광) + 도감·보옥·신기·관직 — 모든 성장이 전투력!</p>
            </div>
          </div>
          <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 text-[11px] sm:text-xs pb-0.5 sm:pb-0">
            <Badge icon={<Coins className="w-3.5 h-3.5 text-amber-400" />} label="금화" val={store.resources.gold.toLocaleString()} />
            <Badge icon={<Trees className="w-3.5 h-3.5 text-lime-400" />} label="목재" val={store.resources.wood.toLocaleString()} />
            <Badge icon={<Pickaxe className="w-3.5 h-3.5 text-slate-300" />} label="철광" val={store.resources.iron.toLocaleString()} />
            <Badge icon={<Hammer className="w-3.5 h-3.5 text-sky-400" />} label="강화석" val={store.resources.enhanceStone} />
            <Badge icon={<Gem className="w-3.5 h-3.5 text-emerald-400" />} label="보옥가루" val={store.resources.gemDust} />
            <Badge icon={<Sparkles className="w-3.5 h-3.5 text-purple-400" />} label="유물조각" val={store.resources.relicShards} />
            <Badge icon={<Star className="w-3.5 h-3.5 text-rose-400" />} label="만능" val={store.resources.universalShards} />
            <Badge icon={<BookOpen className="w-3.5 h-3.5 text-cyan-400" />} label="병법P" val={store.resources.tacticsPoints} />
          </div>
        </div>
      </header>
      )}

      {/* 데스크톱 AI 솔로 모드 실시간 AI 전투력 현황 바 (모바일은 ☰ 메뉴에 통합) */}
      {!isMobile && isSoloMode && (
        <div className="bg-[#161015] border-b border-pink-500/40 px-4 py-1.5">
          <div className="max-w-6xl mx-auto space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-pink-300">
                  📡 실시간 AI 전투력 현황 ({activeSoloAiCount}명)
                </span>
                <span className={`px-1.5 py-0.5 rounded border font-bold ${
                  store.gamePaused
                    ? 'bg-sky-950/70 border-sky-400/60 text-sky-200'
                    : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                }`}>
                  {store.gamePaused ? '⏸️ 일시정지됨' : '🟢 실시간 성장 중'}
                </span>
                <span className="text-[#a89880] hidden sm:inline">
                  클릭 시 전투력 내역 비교
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[#a89880]">상대 수:</span>
                <button
                  onClick={() => store.setSoloAiCount(activeSoloAiCount - 1)}
                  disabled={activeSoloAiCount <= SOLO_AI_MIN_COUNT}
                  className="w-5 h-5 rounded bg-[#231d17] border border-[#4a3b2c] text-white font-black disabled:opacity-40 cursor-pointer"
                >
                  -
                </button>
                <span className="font-black text-amber-300 min-w-[28px] text-center">{activeSoloAiCount}명</span>
                <button
                  onClick={() => store.setSoloAiCount(activeSoloAiCount + 1)}
                  disabled={activeSoloAiCount >= SOLO_AI_MAX_COUNT}
                  className="w-5 h-5 rounded bg-[#231d17] border border-[#4a3b2c] text-white font-black disabled:opacity-40 cursor-pointer"
                >
                  +
                </button>
                <button
                  onClick={() => setAiMonitorOpen((v) => !v)}
                  className="ml-1 px-2 py-0.5 rounded bg-[#231d17] border border-[#4a3b2c] text-[10px] text-[#c8bba4] hover:text-white cursor-pointer"
                >
                  {aiMonitorOpen ? '접기' : '펼치기'}
                </button>
              </div>
            </div>

            {aiMonitorOpen && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {livePowerRanking.map((row, idx) => (
                  <button
                    key={row.id}
                    onClick={() => {
                      if (row.isMe) {
                        setPowerModalTarget({ nickname: store.nickname, breakdown: powerBreakdown });
                      } else if (row.profile?.powerBreakdown) {
                        setPowerModalTarget({ nickname: row.profile.nickname, breakdown: row.profile.powerBreakdown, profile: row.profile });
                      }
                    }}
                    className={`shrink-0 px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 cursor-pointer transition ${
                      row.isMe
                        ? 'bg-amber-950/60 border-[#facc15] text-amber-200 font-black'
                        : 'bg-[#0e0c0a] border-[#3a2e22] hover:border-pink-400/70 text-[#e8dcc4]'
                    }`}
                  >
                    <span className={idx === 0 ? 'text-amber-300 font-black' : 'text-[#a89880]'}>{idx + 1}</span>
                    <span className="font-bold">{row.nickname}</span>
                    <span className={row.isMe ? 'text-[#facc15] font-black' : 'text-emerald-300 font-bold'}>
                      {row.power.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 실시간 전투력 상승 배너 */}
      {store.powerDelta && (
        <div className="fixed top-28 right-5 z-50 bg-gradient-to-r from-amber-700 to-rose-700 border-2 border-[#facc15] text-white px-4 py-2 rounded-xl shadow-2xl text-sm font-black animate-bounce">
          ⚔️ 전투력 +{store.powerDelta.amount.toLocaleString()} ▲
        </div>
      )}

      {store.toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#1f1914] border-2 border-[#d4af37] text-[#f3e5c8] px-4 py-2 rounded-lg shadow-2xl text-xs sm:text-sm font-bold max-w-xl text-center">
          {store.toast}
        </div>
      )}

      {/* 메인 콘텐츠 */}
      <main className={isMobile ? 'flex-1 min-h-0 overflow-y-auto overflow-x-hidden w-full px-2.5 py-2.5' : 'flex-1 max-w-6xl w-full mx-auto p-4'}>
        {/* 1. 전략·던전 탭 */}
        {store.activeTab === 'map' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setMapSubView('world')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                    mapSubView === 'world' ? 'bg-[#991b1b] border-[#facc15] text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'
                  }`}
                >
                  <span>🗺️ 8대 권역도 [{currentDiffMeta.name}] ({activeClearedIds.length}/80)</span>
                  {todoSummary.subCounts.worldDispatch > 0 && <CountBadge n={todoSummary.subCounts.worldDispatch} />}
                </button>
                <button
                  onClick={() => setMapSubView('territory')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer relative inline-flex items-center gap-1.5 ${
                    mapSubView === 'territory' ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'
                  }`}
                >
                  <span>🏰 8대 영지 개발 ({territoryEffects.totalBuildings}채)</span>
                  {todoSummary.subCounts.territory > 0 && <CountBadge n={todoSummary.subCounts.territory} />}
                </button>
                <button
                  onClick={() => setMapSubView('dungeons')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                    mapSubView === 'dungeons' ? 'bg-purple-800 border-purple-400 text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'
                  }`}
                >
                  ⚔️ 4대 던전 · 탑({store.towerFloor}F)
                </button>
                <button
                  onClick={() => setMapSubView('contents')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border cursor-pointer ${
                    mapSubView === 'contents' ? 'bg-rose-800 border-amber-400 text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'
                  }`}
                >
                  🐉 원정 · 웨이브 · 보스
                </button>
              </div>
              <button
                onClick={store.autoOptimizeAll}
                className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-700 to-rose-800 border border-[#facc15] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer hover:brightness-110"
              >
                <Wand2 className="w-3.5 h-3.5" /> 최강 5인·장비·보옥 한 번에 세팅
              </button>
            </div>

            {mapSubView === 'contents' ? (
              <div className="space-y-4">
                {/* 1) 장판파 무한 웨이브 방어전 */}
                <div className="bg-gradient-to-r from-[#241214] via-[#171210] to-[#121010] border-2 border-rose-500/70 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-black text-rose-300">무한 서바이벌 방어전 · 5웨이브마다 보스 + 고급 장비 · 보물 지도 드롭</span>
                    <h2 className="text-lg font-black text-white">
                      🛡️ 장판파 혈전 — 최고 기록 {store.waveBest ?? 0}웨이브 (다음 {Math.max(1, (store.waveBest ?? 0) + 1)}W · 적 스탯 ×{getWaveEnemyStatScale(Math.max(1, (store.waveBest ?? 0) + 1))})
                    </h2>
                    <p className="text-xs text-[#c8bba4]">
                      웨이브 돌파마다 신수 영석 · 금화 · 강화석 · 승급석을 즉시 획득합니다.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={store.toggleAutoWave}
                      className={`px-3 py-2 rounded-lg border text-xs font-black cursor-pointer ${
                        (store.autoWave ?? true) ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#231d17] border-[#4a3b2c] text-[#a89880]'
                      }`}
                    >
                      연속 웨이브 {(store.autoWave ?? true) ? 'ON' : 'OFF'}
                    </button>
                    {(store.waveBest ?? 0) > 0 && (
                      <button
                        onClick={() => store.startWaveBattle(Math.max(1, (store.waveBest ?? 0) - 2))}
                        className="px-3.5 py-2 rounded-lg bg-[#231d17] hover:bg-[#32291f] border border-[#d4af37]/60 text-amber-200 text-xs font-black cursor-pointer"
                      >
                        {Math.max(1, (store.waveBest ?? 0) - 2)}W부터 파밍
                      </button>
                    )}
                    <button
                      onClick={() => store.startWaveBattle(Math.max(1, (store.waveBest ?? 0) + 1))}
                      className="px-5 py-2 rounded-lg bg-rose-700 hover:bg-rose-600 border border-amber-300 text-white text-xs font-black cursor-pointer"
                    >
                      ⚔️ {Math.max(1, (store.waveBest ?? 0) + 1)}웨이브 도전
                    </button>
                  </div>
                </div>

                {/* 2) 거대 월드 보스 — 마신 여포 딜량 시험장 */}
                <div className="bg-[#141210] border-2 border-amber-500/70 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <span className="text-[11px] font-black text-amber-300">10라운드 무한 화력 측정 · 죽지 않는 초거대 보스</span>
                      <h2 className="text-lg font-black text-white">
                        🐉 마신 여포 딜량 시험장 — 최고 딜량 {(store.worldBossBestDmg ?? 0).toLocaleString()}
                      </h2>
                      <p className="text-xs text-[#a89880]">
                        10라운드 동안 누적 딜량을 갱신하고 단계별 마일스톤(신수 영석 · 승급석 · 고등급 랜덤 장비 · 보물 지도)을 수령하세요.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={store.claimAllWorldBossMilestones}
                        className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer"
                      >
                        🎁 딜량 보상 일괄 수령 ({WORLD_BOSS_MILESTONES.filter((m) => (store.worldBossBestDmg ?? 0) >= m.targetDmg && !(store.claimedWorldBossMilestones ?? []).includes(m.id)).length})
                      </button>
                      <button
                        onClick={store.startWorldBossBattle}
                        className="px-5 py-2 rounded-lg bg-gradient-to-r from-amber-700 to-rose-700 hover:brightness-110 border border-[#facc15] text-white text-xs font-black cursor-pointer"
                      >
                        🔥 마신 여포 도전 (10R)
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {WORLD_BOSS_MILESTONES.map((m) => {
                      const reached = (store.worldBossBestDmg ?? 0) >= m.targetDmg;
                      const claimed = (store.claimedWorldBossMilestones ?? []).includes(m.id);
                      return (
                        <div
                          key={m.id}
                          className={`p-2 rounded-lg border text-[11px] space-y-0.5 ${
                            claimed
                              ? 'bg-emerald-950/30 border-emerald-500/60 text-emerald-200'
                              : reached
                              ? 'bg-amber-950/40 border-amber-400 text-amber-100'
                              : 'bg-[#0e0c0a] border-[#2f261e] text-[#a89880]'
                          }`}
                        >
                          <div className="font-black flex justify-between">
                            <span>{m.label}</span>
                            <span>{claimed ? '✓' : reached ? '🎁' : '🔒'}</span>
                          </div>
                          <div className="text-[10px]">영석+{m.beastStones} · 승급석+{m.promoteStone}</div>
                          {m.itemGrade && <div className="text-[10px] text-amber-300 font-bold">+{ITEM_GRADE_LABEL[m.itemGrade]} 장비</div>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3) 보물 지도 발굴 — 서브 장수 원정대 */}
                <div className="bg-[#141210] border-2 border-cyan-500/60 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-black text-cyan-300">
                        🗺️ 보물 지도 발굴 원정대 ({(store.expeditions ?? []).length}/{MAX_EXPEDITION_SLOTS}팀 출동 중)
                      </h2>
                      <p className="text-xs text-[#a89880]">
                        창고에 대기 중인 서브 장수 3명을 묶어 보물 지도로 보내면 랜덤 장비 · 신수 영석 · 재련석을 캐옵니다.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button onClick={store.autoDispatchExpeditions} className="px-3 py-1.5 rounded-lg bg-cyan-800 hover:bg-cyan-700 text-white text-xs font-black cursor-pointer">
                        ⚡ 원정대 자동 파견
                      </button>
                      <button onClick={store.claimAllExpeditions} className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer">
                        🎁 완료 원정 일괄 수령
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['common', 'rare', 'mythic'] as const).map((tier) => {
                      const meta = TREASURE_MAP_META[tier];
                      const owned = (store.treasureMaps ?? { common: 3, rare: 1, mythic: 0 })[tier] ?? 0;
                      return (
                        <div key={tier} className={`p-3 rounded-xl border space-y-2 ${meta.accent}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-white">{meta.name}</span>
                            <span className="text-xs font-black text-amber-300">보유 {owned}장</span>
                          </div>
                          <div className="text-[11px] text-[#c8bba4]">
                            소요 {meta.durationLabel} · 랜덤 장비 {meta.itemCount}개 · 영석 +{meta.beastStones} · 재련석 +{meta.reforgeStone}
                          </div>
                          <button
                            disabled={owned <= 0 || (store.expeditions ?? []).length >= MAX_EXPEDITION_SLOTS}
                            onClick={() => store.startTreasureExpedition(tier)}
                            className="w-full py-1.5 rounded-lg bg-[#231d17] hover:bg-[#32291f] disabled:opacity-40 border border-[#d4af37]/60 text-xs font-black text-[#facc15] cursor-pointer"
                          >
                            서브 3인 파견하기
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {(store.expeditions ?? []).length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#2f261e]">
                      {(store.expeditions ?? []).map((e) => {
                        const meta = TREASURE_MAP_META[e.tier];
                        const remainSec = Math.max(0, Math.ceil((e.startedAt + e.durationMs - Date.now()) / 1000));
                        const done = remainSec <= 0;
                        const names = e.generalUids
                          .map((uid) => {
                            const g = genByUid[uid];
                            return g ? GENERAL_MAP[g.masterId]?.name : '';
                          })
                          .filter(Boolean)
                          .join(', ');
                        return (
                          <div key={e.id} className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] flex items-center justify-between text-xs">
                            <div>
                              <span className="font-black text-[#f3e5c8]">{meta.name}</span>
                              <span className="text-[11px] text-[#a89880] ml-2">파견: {names}</span>
                            </div>
                            <span className={done ? 'text-emerald-400 font-black' : 'text-amber-300 font-bold'}>
                              {done ? '✅ 탐험 완료 (수령 가능)' : `⏳ ${Math.floor(remainSec / 60)}분 ${remainSec % 60}초 남음`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : mapSubView === 'territory' ? (
              <div className="space-y-4">
                {/* 8대 영지 총괄 배너 */}
                <div className="bg-gradient-to-r from-[#14231b] via-[#141814] to-[#1a1510] border-2 border-emerald-500/70 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-emerald-300">8대 권역 영지 개발 · 성채 건설</span>
                      <span className="text-xs px-2 py-0.5 rounded bg-black/50 border border-amber-500/60 text-amber-300 font-black">
                        영지 전투력 +{territoryEffects.power.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-[#e8dcc4]">
                      <span>분당 생산: <strong className="text-amber-300">금화 +{territoryEffects.rates.goldPerMin}</strong></span>
                      <span><strong className="text-lime-300">목재 +{territoryEffects.rates.woodPerMin}</strong></span>
                      <span><strong className="text-slate-200">철광 +{territoryEffects.rates.ironPerMin}</strong></span>
                      {territoryEffects.rates.gemDustPerMin > 0 && <span><strong className="text-emerald-300">보옥가루 +{territoryEffects.rates.gemDustPerMin}</strong></span>}
                      {territoryEffects.rates.relicShardsPerMin > 0 && <span><strong className="text-purple-300">유물 +{territoryEffects.rates.relicShardsPerMin}</strong></span>}
                    </div>
                    <div className="text-[11px] text-[#a89880]">
                      영지 영구 전투 버프: 공+{territoryEffects.buffs.atkPct}% · 체+{territoryEffects.buffs.hpPct}% · 방+{territoryEffects.buffs.defPct}%
                      {territoryEffects.buffs.flatSpd > 0 ? ` · 속도+${territoryEffects.buffs.flatSpd}` : ''}
                      {territoryEffects.buffs.flatCritDmg > 0 ? ` · 치피+${territoryEffects.buffs.flatCritDmg}%` : ''}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={store.autoAssignStewards}
                      className="px-3 py-2 rounded-lg bg-[#231d17] hover:bg-[#32291f] border border-[#d4af37]/60 text-xs font-bold text-[#facc15] cursor-pointer"
                    >
                      ⚡ 내정관 자동 임명
                    </button>
                    <button
                      onClick={() => store.claimAllTerritoryYields(myGovernorRegionIds)}
                      className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black border border-emerald-400 cursor-pointer"
                    >
                      🌾 8대 영지 자원 한 번에 수령 ({pendingTerritory.minutes}분치)
                    </button>
                  </div>
                </div>

                {/* 8대 권역 성채 선택 그리드 */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {REGIONS.map((r) => {
                    const cleared = getRegionClearedCount(r.id, store.clearedNodeIds, NODES);
                    const unlocked = getUnlockedTerritorySlots(r.id, cleared);
                    const t = store.territories[r.id];
                    const castle = getCastleTier(unlocked.slots, t);
                    const builtCnt = t.slots.filter(Boolean).length;
                    const isGov = myGovernorRegionIds.includes(r.id);
                    const stewardInfo = getStewardMultiplier({ stewardUid: t.stewardGeneralUid, region: r, generals: store.generals, generalMap: GENERAL_MAP });
                    const isSel = selectedTerritoryRegion === r.id;

                    return (
                      <button
                        key={r.id}
                        onClick={() => setSelectedTerritoryRegion(r.id)}
                        className={`relative p-2.5 rounded-xl border text-left space-y-1 transition cursor-pointer ${
                          isSel ? 'bg-[#231d17] border-[#facc15] ring-1 ring-[#facc15]' : 'bg-[#141210] border-[#3a2e22] hover:border-[#d4af37]/60'
                        }`}
                      >
                        {todoSummary.byRegionTerritory[r.id] > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-[#0c0d10] text-white text-[10px] font-black flex items-center justify-center shadow">
                            {todoSummary.byRegionTerritory[r.id]}
                          </span>
                        )}
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.accentColor }} />
                            {r.shortName}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${castle.badgeColor}`}>
                            {castle.name}
                          </span>
                        </div>
                        <div className="flex justify-between text-[10px] text-[#a89880]">
                          <span>점령 {cleared}/10</span>
                          <span>건물 {builtCnt}/{unlocked.slots}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] truncate">
                          <span className={stewardInfo.generalName ? 'text-emerald-300 font-bold' : 'text-stone-500'}>
                            {stewardInfo.generalName ? `내정관: ${stewardInfo.generalName}${stewardInfo.tagMatched ? '★' : ''}` : '내정관 공석'}
                          </span>
                          {isGov && <span className="text-amber-300 font-bold">👑+30%</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 선택된 권역 영지 개발 상세 */}
                {(() => {
                  const r = REGIONS.find((x) => x.id === selectedTerritoryRegion) ?? REGIONS[0];
                  const t = store.territories[r.id];
                  const cleared = getRegionClearedCount(r.id, store.clearedNodeIds, NODES);
                  const unlocked = getUnlockedTerritorySlots(r.id, cleared);
                  const totalLv = getRegionTotalBuildingLevel(t);
                  const castle = getExtendedCastleTier(getCastleTier(unlocked.slots, t), totalLv);
                  const isGov = myGovernorRegionIds.includes(r.id);
                  const spMeta = REGION_SPECIALTIES[r.id];
                  const spCost = getExtendedSpecialtyCost(t.specialtyLv, getSpecialtyUpgradeCost);
                  const stewardInfo = getStewardMultiplier({ stewardUid: t.stewardGeneralUid, region: r, generals: store.generals, generalMap: GENERAL_MAP });
                  const availableStewards = store.generals.filter(
                    (g) =>
                      !store.partyUids.includes(g.uid) &&
                      !store.dispatches.some((d) => d.generalUid === g.uid) &&
                      !busyStewardUids.has(g.uid)
                  );

                  return (
                    <div className="bg-[#141210] border-2 border-[#4a3b2c] rounded-xl p-4 space-y-4">
                      {/* 성채 헤더 */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2f261e] pb-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-black text-[#f3e5c8]">{r.name} 영지</h3>
                            <span className={`text-xs px-2 py-0.5 rounded border font-black ${castle.badgeColor}`}>성채 등급: {castle.name}</span>
                            {isGov && <span className="text-xs px-2 py-0.5 rounded bg-amber-950 border border-amber-400 text-amber-300 font-black">👑 실서버 태수 (생산 +30%)</span>}
                          </div>
                          <p className="text-xs text-[#a89880]">
                            성채 총 건물 레벨 <strong className="text-white">Lv.{totalLv}</strong> (목책 0 · 토성 3 · 석성 6 · 대도성 10 · 황성 18 · 천도 28 · 창세천도 40 → 공/체/방 +{castle.allStatPct}% · 생산 +{castle.prodBonusPct}%)
                          </p>
                        </div>
                        <button
                          onClick={() => {
                            setMapRegionFilter(r.id);
                            setMapSubView('world');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#231d17] border border-[#4a3b2c] text-xs font-bold cursor-pointer"
                        >
                          🗺️ 이 권역 거점 점령하러 가기 ({cleared}/10)
                        </button>
                      </div>

                      {/* 3개 건설 슬롯 */}
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                        {[0, 1, 2].map((slotIdx) => {
                          const isUnlocked = slotIdx < unlocked.slots;
                          const slot = t.slots[slotIdx];
                          const reqText = slotIdx === 0 ? '거점 1개 점령 시 해금' : slotIdx === 1 ? '거점 5개 점령 시 해금' : '거점 10개(보스) 점령 시 해금';

                          if (!isUnlocked) {
                            return (
                              <div key={slotIdx} className="p-4 rounded-xl bg-black/40 border border-dashed border-stone-800 flex flex-col items-center justify-center text-center gap-1.5 min-h-[180px]">
                                <span className="text-xs font-black text-stone-500">건설 부지 {slotIdx + 1} (미개척)</span>
                                <span className="text-[11px] text-stone-500">{reqText}</span>
                              </div>
                            );
                          }

                          if (slot) {
                            const meta = BUILDING_META_MAP[slot.buildingType];
                            const isMax = slot.level >= EXTENDED_TERRITORY_BUILDING_MAX_LV;
                            const upCost = getExtendedTerritorySlotCost(slot.level, meta.upgradeCost);
                            return (
                              <div key={slotIdx} className="p-3.5 rounded-xl bg-[#0e0c0a] border-2 border-[#d4af37]/50 flex flex-col justify-between gap-3">
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-black text-[#f3e5c8]">{meta.name}</span>
                                    <span className="text-xs px-2 py-0.5 rounded bg-amber-950 text-amber-300 font-bold">Lv.{slot.level}/{EXTENDED_TERRITORY_BUILDING_MAX_LV}</span>
                                  </div>
                                  <p className="text-[11px] text-[#a89880]">{meta.shortDesc}</p>
                                  <div className="text-xs font-bold text-emerald-400">{meta.effectText(slot.level)}</div>
                                </div>
                                <div className="flex gap-1.5">
                                  <button
                                    disabled={isMax}
                                    onClick={() => store.upgradeTerritorySlot(r.id, slotIdx)}
                                    className="flex-1 py-2 rounded-lg bg-sky-800 hover:bg-sky-700 disabled:bg-stone-800 disabled:text-stone-500 text-white text-[11px] font-black cursor-pointer"
                                  >
                                    {isMax ? '최대 레벨' : `증축 (${upCost.gold.toLocaleString()}G · 목${upCost.wood} · 철${upCost.iron})`}
                                  </button>
                                  <button
                                    title="철거 (목재·철광 50% 회수)"
                                    onClick={() => store.demolishTerritorySlot(r.id, slotIdx)}
                                    className="px-2.5 py-2 rounded-lg bg-[#231d17] hover:bg-rose-950 border border-[#4a3b2c] text-rose-300 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div key={slotIdx} className="p-3 rounded-xl bg-[#0e0c0a] border border-emerald-500/50 space-y-2">
                              <div className="text-xs font-black text-emerald-300">건설 부지 {slotIdx + 1} (빈 땅 — 건물 선택)</div>
                              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                                {TERRITORY_BUILDINGS.map((b) => (
                                  <button
                                    key={b.type}
                                    onClick={() => store.buildTerritorySlot(r.id, slotIdx, b.type)}
                                    className="w-full p-2 rounded-lg bg-[#171310] hover:bg-[#261f19] border border-[#3a2e22] text-left flex items-center justify-between gap-2 cursor-pointer"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-black text-[#f3e5c8]">
                                        <span className={b.category === 'combat' ? 'text-rose-400 mr-1' : 'text-emerald-400 mr-1'}>
                                          [{b.category === 'combat' ? '전투' : '생산'}]
                                        </span>
                                        {b.name}
                                      </div>
                                      <div className="text-[10px] text-[#a89880] truncate">{b.effectText(1)}</div>
                                    </div>
                                    <div className="text-[10px] text-right text-amber-300 shrink-0 font-bold">
                                      <div>{b.buildCost.gold.toLocaleString()}G</div>
                                      <div className="text-lime-300">목{b.buildCost.wood} 철{b.buildCost.iron}</div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* 지역 특화 건물 & 영지 방어 시설(화살탑) & 영지 내정관 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className={`p-3.5 rounded-xl border space-y-2 ${unlocked.specialtyUnlocked ? 'bg-purple-950/20 border-purple-500/60' : 'bg-black/40 border-stone-800 opacity-70'}`}>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-black text-purple-300">★ 지역 특화: {spMeta.name}</span>
                            <span className="text-xs font-bold text-purple-200">Lv.{t.specialtyLv}/{EXTENDED_TERRITORY_SPECIALTY_MAX_LV}</span>
                          </div>
                          <p className="text-xs text-[#e8dcc4]">{spMeta.desc}</p>
                          <button
                            disabled={!unlocked.specialtyUnlocked || t.specialtyLv >= EXTENDED_TERRITORY_SPECIALTY_MAX_LV}
                            onClick={() => store.upgradeRegionSpecialty(r.id)}
                            className="w-full py-2 rounded-lg bg-purple-800 hover:bg-purple-700 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-black cursor-pointer"
                          >
                            {!unlocked.specialtyUnlocked
                              ? `이 권역 10거점 완전 점령 시 해금 (현재 ${cleared}/10)`
                              : t.specialtyLv >= EXTENDED_TERRITORY_SPECIALTY_MAX_LV
                              ? '최대 레벨'
                              : `특화 증축 (${spCost.gold.toLocaleString()}G · 목${spCost.wood} · 철${spCost.iron})`}
                          </button>
                        </div>

                        <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/50 space-y-2">
                          {(() => {
                            const defLv = t.defenseLv ?? 0;
                            const nextDefLv = defLv + 1;
                            const defCost = { gold: 1600 * nextDefLv, wood: 90 * nextDefLv, iron: 80 * nextDefLv };
                            return (
                              <>
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-black text-rose-300">🏰 방어 시설 · 화살탑</span>
                                  <span className="text-xs font-bold text-rose-200">Lv.{defLv}/{EXTENDED_DEFENSE_MAX_LV}</span>
                                </div>
                                <p className="text-xs text-[#e8dcc4]">
                                  긴급 방어전 시 적 전체 선제 포격 <strong className="text-amber-300">-{defLv * 6}%</strong> · 아군 보호막 <strong className="text-sky-300">+{defLv * 6}%</strong>
                                  {stewardInfo.generalName ? ' (+수비대장 보호막 +8%)' : ' (내정관 임명 시 수비대장 +8%)'}
                                </p>
                                <button
                                  disabled={defLv >= EXTENDED_DEFENSE_MAX_LV}
                                  onClick={() => store.upgradeRegionDefense(r.id)}
                                  className="w-full py-2 rounded-lg bg-rose-800 hover:bg-rose-700 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-black cursor-pointer"
                                >
                                  {defLv >= EXTENDED_DEFENSE_MAX_LV
                                    ? `화살탑 최대 레벨 (Lv.${EXTENDED_DEFENSE_MAX_LV})`
                                    : `화살탑 Lv.${nextDefLv} 증축 (${defCost.gold.toLocaleString()}G · 목${defCost.wood} · 철${defCost.iron})`}
                                </button>
                              </>
                            );
                          })()}
                        </div>

                        <div className="p-3.5 rounded-xl bg-[#0e0c0a] border border-[#3a2e22] space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-black text-[#facc15]">영지 내정관 (대기 장수 임명)</span>
                            <span className="text-[10px] text-emerald-300 font-bold">선호 태그(+50%): {r.bonusTags.map((tg) => `#${tg}`).join(' ')}</span>
                          </div>
                          {stewardInfo.generalName ? (
                            <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#1c1713] border border-emerald-500/50">
                              <div className="text-xs">
                                <div className="font-black text-[#f3e5c8]">
                                  {stewardInfo.generalName} {stewardInfo.tagMatched && <span className="text-amber-300">★태그 일치 +50%</span>}
                                </div>
                                <div className="text-[11px] text-emerald-300">
                                  생산 효율 ×{stewardInfo.mult.toFixed(2)} (등급 보너스 +{stewardInfo.gradeBonusPct}%)
                                </div>
                              </div>
                              <button onClick={() => store.unassignTerritorySteward(r.id)} className="px-3 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-xs font-bold cursor-pointer">
                                해임
                              </button>
                            </div>
                          ) : availableStewards.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                              {availableStewards.slice(0, 12).map((g) => {
                                const gm = GENERAL_MAP[g.masterId];
                                if (!gm) return null;
                                const match = gm.tags.some((tg) => r.bonusTags.includes(tg));
                                return (
                                  <button
                                    key={g.uid}
                                    onClick={() => store.assignTerritorySteward(r.id, g.uid)}
                                    className={`px-2 py-1 rounded border text-xs font-bold cursor-pointer ${
                                      match ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200' : 'bg-[#1c1713] border-[#4a3b2c] text-[#e8dcc4]'
                                    }`}
                                  >
                                    {gm.name}({g.grade}){match ? ' ★' : ''}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-xs text-[#a89880]">배치할 대기 장수가 없습니다. 소환으로 장수를 영입해 보세요!</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : mapSubView === 'dungeons' ? (
              <div className="space-y-4">
                <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-black text-[#facc15]">4대 특수 던전 — 필요한 성장 재료를 골라 파밍하세요</h2>
                      <p className="text-xs text-[#a89880]">단계를 올릴수록 적이 강해지고 보상량이 배로 늘어납니다.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs text-[#a89880]">
                        난이도 (적 스탯 ×{getDungeonEnemyStatScale(dungeonTier).toLocaleString()}{dungeonTier >= 11 ? ` · 초월+${Math.min(24, Math.floor((dungeonTier - 10) * 0.8) + 1)}` : ''}):
                      </span>
                      {Array.from({ length: DUNGEON_MAX_TIER }, (_, i) => i + 1).map((t) => (
                        <button
                          key={t}
                          onClick={() => setDungeonTier(t)}
                          className={`px-2 py-1 rounded text-xs font-black border cursor-pointer ${
                            dungeonTier === t
                              ? t >= 31
                                ? 'bg-gradient-to-r from-rose-600 via-fuchsia-600 to-amber-500 text-white border-yellow-200'
                                : t >= 21
                                ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white border-yellow-200'
                                : t >= 16
                                ? 'bg-cyan-600 text-white border-cyan-300'
                                : t >= 11
                                ? 'bg-purple-600 text-white border-purple-300'
                                : t >= 6
                                ? 'bg-rose-600 text-white border-rose-400'
                                : 'bg-[#d4af37] text-black border-[#facc15]'
                              : 'bg-[#0e0c0a] border-[#3a2e22] text-[#a89880] hover:text-white'
                          }`}
                        >
                          {t}단계
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {SPECIAL_DUNGEONS.map((d) => (
                      <div key={d.id} className={`p-4 rounded-xl bg-[#0e0c0a] border-2 flex flex-col justify-between gap-3 ${d.accent}`}>
                        <div className="space-y-1">
                          <div className="text-base font-black">{d.name}</div>
                          <p className="text-xs text-[#c8bba4]">{d.subtitle}</p>
                          <div className="text-[11px] font-bold text-[#f3e5c8] bg-black/50 px-2 py-1 rounded">
                            보상: {d.rewardLabel} (×{dungeonTier})
                          </div>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => store.startDungeonBattle(d.id, dungeonTier)}
                            className="flex-1 py-2 rounded-lg bg-[#991b1b] hover:bg-rose-700 text-white text-xs font-black cursor-pointer border border-[#d4af37]/60"
                          >
                            {dungeonTier}단계 입장
                          </button>
                          <button
                            disabled={dungeonTier > ((store.clearedDungeonMaxTier ?? {})[d.id] ?? 0)}
                            onClick={() => store.sweepDungeon(d.id, dungeonTier, 5)}
                            className="px-2.5 py-2 rounded-lg bg-amber-700 hover:bg-amber-600 disabled:bg-stone-800 disabled:text-stone-500 text-white text-[11px] font-black cursor-pointer"
                            title="1회 클리어 시 5회 즉시 소탕 해금"
                          >
                            ⚡ 5회 소탕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 시련의 탑 */}
                <div className="bg-gradient-to-r from-[#21152c] via-[#15111c] to-[#0e0c10] border-2 border-purple-500/70 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-purple-300">관직 승급 필수 관문 · 사내 랭킹 기록</span>
                    <h3 className="text-xl font-black text-white flex items-center gap-2">
                      <Mountain className="w-5 h-5 text-purple-300" /> 시련의 탑 · 현재 {store.towerFloor}층 (무한 · 적 스탯 ×{getTowerEnemyStatScale(store.towerFloor)})
                    </h3>
                    <p className="text-xs text-purple-200/80">
                      돌파 보상: 금화 +{(2200 + store.towerFloor * 380).toLocaleString()}G · 유물 조각 +{8 + store.towerFloor * 2} · 만능조각 +{store.towerFloor % 5 === 0 ? 15 : 5} · 병법P +{store.towerFloor % 2 === 1 ? 1 : 2}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={store.toggleAutoTower}
                      className={`px-3.5 py-3 rounded-xl border text-xs font-black cursor-pointer ${
                        store.autoTower
                          ? 'bg-emerald-800 border-emerald-400 text-white'
                          : 'bg-[#1a1612] border-purple-500/50 text-purple-200'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5 inline mr-1" />
                      자동 연속 등반 {store.autoTower ? 'ON' : 'OFF'}
                    </button>
                    <button
                      onClick={store.startTowerBattle}
                      className="px-6 py-3 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-black text-sm cursor-pointer border border-purple-400"
                    >
                      {store.towerFloor}층 도전하기
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* 5단계 월드 난이도 선택 바 */}
                <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black text-[#d4af37] mr-1">🔥 월드 난이도</span>
                    {WORLD_DIFFICULTY_META.map((d) => {
                      const unlocked = d.level <= effectiveUnlockedDiff;
                      const active = currentDiff === d.level;
                      const clearedCnt = d.level === 1 ? store.clearedNodeIds.length : (store.difficultyClearedNodes?.[d.level]?.length ?? 0);
                      return (
                        <button
                          key={d.level}
                          onClick={() => store.setWorldDifficulty(d.level)}
                          title={unlocked ? `${d.name}: ${d.desc} (보상 ×${d.rewardMult})` : `이전 난이도 80/80 정복 시 해금`}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-black transition cursor-pointer flex items-center gap-1 ${
                            active
                              ? 'bg-[#2a1d15] text-white shadow-md scale-[1.02]'
                              : unlocked
                              ? 'bg-[#0e0c0a] border-[#3a2e22] text-[#c8bba4] hover:border-[#d4af37]/70'
                              : 'bg-black/60 border-stone-800 text-stone-500 opacity-75'
                          }`}
                          style={active ? { borderColor: d.color, color: d.color } : undefined}
                        >
                          <span>{unlocked ? `${d.badge}. ${d.name}` : `🔒 ${d.badge}. ${d.name}`}</span>
                          {unlocked && <span className="text-[10px] opacity-80">({clearedCnt}/80)</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[11px] font-bold flex flex-wrap items-center gap-2" style={{ color: currentDiffMeta.color }}>
                    <span>{currentDiffMeta.desc}</span>
                    <span className="px-2 py-0.5 rounded bg-black/50 border border-[#3a2e22] text-amber-300">
                      보상 ×{currentDiffMeta.rewardMult}{currentDiffMeta.mythicChance > 0 ? ` · 신화 ${currentDiffMeta.mythicChance}%` : ''}{currentDiffMeta.ancientChance > 0 ? ` · 태고 ${currentDiffMeta.ancientChance}%` : ''}{currentDiffMeta.celestialChance > 0 ? ` · 천신 ${currentDiffMeta.celestialChance}%` : ''}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setMapRegionFilter('all')}
                    className={`px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer ${
                      mapRegionFilter === 'all' ? 'bg-[#d4af37] text-black border-[#facc15]' : 'bg-[#141210] border-[#3a2e22] text-[#c8bba4]'
                    }`}
                  >
                    전체 ({activeClearedIds.length}/80)
                  </button>
                  {REGIONS.map((r) => {
                    const regionCleared = NODES.filter((n) => n.regionId === r.id && activeClearedIds.includes(n.id)).length;
                    const gov = regionGovernors[r.id];
                    return (
                      <button
                        key={r.id}
                        onClick={() => setMapRegionFilter(r.id)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                          mapRegionFilter === r.id
                            ? 'bg-[#2a1f16] border-[#facc15] text-[#facc15]'
                            : 'bg-[#141210] border-[#3a2e22] text-[#e8dcc4]'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.accentColor }} />
                        <span>{r.shortName} ({regionCleared}/10)</span>
                        {gov && <span className="text-[10px] text-amber-300">👑{gov.nickname}</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-8 relative rounded-xl overflow-hidden border-2 border-[#4a3b2c] bg-[#161310] aspect-[16/9]">
                    <img src="/images/map_bg.webp" alt="중원 전략도" className="w-full h-full object-cover opacity-85" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/35 pointer-events-none" />
                    <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                      {visibleNodes.map((n) =>
                        n.neighbors.map((nbId) => {
                          if (!visibleNodeIds.has(nbId) || n.id > nbId) return null;
                          const nb = NODE_MAP[nbId];
                          const x1 = mapRegionFilter === 'all' ? n.x : n.rx;
                          const y1 = mapRegionFilter === 'all' ? n.y : n.ry;
                          const x2 = mapRegionFilter === 'all' ? nb.x : nb.rx;
                          const y2 = mapRegionFilter === 'all' ? nb.y : nb.ry;
                          return <line key={`${n.id}-${nb.id}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#d4af37" strokeOpacity="0.6" strokeWidth={mapRegionFilter === 'all' ? '0.28' : '0.45'} strokeDasharray="1.2 1" />;
                        })
                      )}
                    </svg>

                    {visibleNodes.map((n) => {
                      const unlocked = activeUnlockedIds.includes(n.id);
                      const cleared = activeClearedIds.includes(n.id);
                      const selected = store.selectedNodeId === n.id;
                      const hasDispatch = store.dispatches.some((d) => d.nodeId === n.id);
                      const left = mapRegionFilter === 'all' ? n.x : n.rx;
                      const top = mapRegionFilter === 'all' ? n.y : n.ry;
                      const badgeIcon = n.type === 'boss' ? '★' : n.type === 'tavern' ? '🍶' : n.type === 'dispatch' ? '🚩' : '';
                      const isCompact = mapRegionFilter === 'all';

                      return (
                        <button
                          key={n.id}
                          disabled={!unlocked}
                          title={`${n.name} (Tier ${n.tier})`}
                          onClick={() => store.setSelectedNode(n.id)}
                          style={{ left: `${left}%`, top: `${top}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-md border font-bold transition cursor-pointer ${
                            isCompact ? 'px-1.5 py-0.5 text-[9px]' : 'px-2 py-1 text-[11px]'
                          } ${
                            !unlocked
                              ? 'bg-black/75 border-stone-700 text-stone-500 cursor-not-allowed'
                              : selected
                              ? 'bg-[#991b1b] border-[#facc15] text-white scale-110 shadow-[0_0_14px_rgba(250,204,21,0.75)] z-20'
                              : n.type === 'boss'
                              ? 'bg-[#3b0d0c]/90 border-rose-500 text-rose-200 hover:scale-105 z-10'
                              : 'bg-[#1c1713]/90 border-[#d4af37]/80 text-[#f3e5c8] hover:scale-105 z-10'
                          }`}
                        >
                          {!unlocked
                            ? (isCompact ? '·' : '안개')
                            : isCompact
                            ? `${badgeIcon || '●'}${cleared ? '✓' : ''}`
                            : `${badgeIcon ? badgeIcon + ' ' : ''}${n.name}${hasDispatch ? ' [파견]' : ''}${cleared ? ' ✓' : ''}`}
                        </button>
                      );
                    })}
                  </div>

                  <div className="lg:col-span-4 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold" style={{ color: selectedRegion?.accentColor ?? '#d4af37' }}>
                            {selectedRegion?.name} · Tier {selectedNode?.tier}
                          </span>
                          {selectedRegion && regionGovernors[selectedRegion.id] && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 border border-amber-500/60 text-amber-300 font-bold">
                              👑 {regionGovernors[selectedRegion.id]!.nickname} ({isSoloMode ? 'AI 영토' : `위험도 ${regionGovernors[selectedRegion.id]!.risk}`})
                            </span>
                          )}
                        </div>
                        <h2 className="text-lg font-black text-[#f3e5c8]">{selectedNode?.name}</h2>
                        <p className="text-xs text-[#a89880] mt-0.5">{selectedRegion?.desc}</p>
                      </div>

                      {selectedNode?.type === 'tavern' && (
                        <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-600/60 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300"><Beer className="w-4 h-4" /> 객잔 주점 영입</div>
                          <button onClick={() => store.tavernRecruit(selectedNode.id)} className="w-full py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white text-xs font-black cursor-pointer">
                            주점 영입 ({TAVERN_COST.toLocaleString()}G)
                          </button>
                        </div>
                      )}

                      {selectedNode?.type === 'dispatch' && (
                        <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-600/60 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                            <span className="flex items-center gap-1.5"><Compass className="w-4 h-4" /> 방치 파견 (보옥가루·금화)</span>
                          </div>
                          {activeDispatch ? (
                            <button onClick={() => store.claimDispatch(selectedNode.id)} className="w-full py-1.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer">
                              누적 파견 보상 수령
                            </button>
                          ) : idleGenerals.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                              {idleGenerals.slice(0, 8).map((g) => {
                                const gm = GENERAL_MAP[g.masterId];
                                if (!gm) return null;
                                return (
                                  <button key={g.uid} onClick={() => store.assignDispatch(selectedNode.id, g.uid)} className="px-2 py-0.5 rounded bg-[#1d2b22] border border-emerald-500/60 text-xs cursor-pointer">
                                    {gm.name}
                                  </button>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-[11px] text-[#a89880]">대기 장수가 없습니다.</p>
                          )}
                        </div>
                      )}

                      <div className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e]">
                        <p className="text-xs font-bold text-[#d4af37] mb-1.5">출몰 적군 · [{currentDiffMeta.name} · {selectedNode ? getNodeEnemyGrade(selectedNode.tier, currentDiff) : 'N'}등급]</p>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedNode?.enemies.map((id, i) => {
                            const gm = GENERAL_MAP[id];
                            return (
                              <div key={i} className="flex items-center gap-1.5 text-xs px-1.5 py-1 rounded bg-[#231d17] border border-[#4a3b2c]">
                                {gm && <GeneralPortrait src={gm.image} name={gm.name} hanja={gm.hanja} grade={getNodeEnemyGrade(selectedNode.tier, currentDiff)} role={gm.role} className="w-6 h-6" />}
                                <span>{gm?.name}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="font-bold text-[#d4af37]">자율 난이도 군령</span>
                          <span className="text-rose-400 font-bold">위험도 {riskLevel}단계 (보상 +{riskLevel * 18}%)</span>
                        </div>
                        <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                          {DECREE_META.map((d) => {
                            const on = store.selectedDecrees.includes(d.id);
                            return (
                              <button
                                key={d.id}
                                onClick={() => store.toggleDecree(d.id)}
                                className={`w-full text-left px-2.5 py-1 rounded border text-xs flex justify-between items-center cursor-pointer ${
                                  on ? 'bg-rose-950/60 border-rose-500 text-rose-100' : 'bg-[#0e0c0a] border-[#2f261e] text-[#c8bba4]'
                                }`}
                              >
                                <span>{d.label} <span className="text-[10px] opacity-70">({d.desc})</span></span>
                                <span className="font-bold text-amber-400">+{d.risk}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <button
                        onClick={store.startNodeBattle}
                        className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#991b1b] to-[#b45309] hover:brightness-110 text-white font-black tracking-wide border border-[#d4af37] cursor-pointer"
                      >
                        [{currentDiffMeta.name}] 5인 파티 출진하기
                      </button>
                      {isSoloMode && selectedRegion && regionGovernors[selectedRegion.id] && !regionGovernors[selectedRegion.id]!.isMe && (
                        <button
                          onClick={() => store.startSoloSiegeBattle(selectedRegion.id)}
                          className="w-full py-2 rounded-lg bg-pink-700 hover:bg-pink-600 border border-pink-400 text-white text-xs font-black cursor-pointer"
                        >
                          ⚔️ 👑{regionGovernors[selectedRegion.id]!.nickname}의 [{selectedRegion.shortName}] 영토 빼앗기 (공성전)
                        </button>
                      )}
                      {selectedRegion && (
                        <button
                          onClick={() => {
                            setSelectedTerritoryRegion(selectedRegion.id);
                            setMapSubView('territory');
                          }}
                          className="w-full py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/60 text-emerald-200 text-xs font-bold cursor-pointer"
                        >
                          🏰 {selectedRegion.shortName} 영지 개발하기 (목재·철광 건설)
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* 2. 전장 탭 */}
        {store.activeTab === 'battle' && (
          <div className="space-y-4">
            {!store.activeBattle ? (
              <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-[#a89880]">진행 중인 전투가 없습니다. 전략도·4대 특수 던전·시련의 탑에서 출진하세요.</p>
                <div className="flex justify-center gap-2">
                  <button onClick={() => store.setActiveTab('map')} className="px-4 py-2 rounded bg-[#991b1b] text-white text-sm font-bold cursor-pointer">
                    전략·던전 이동
                  </button>
                  <button onClick={store.startTowerBattle} className="px-4 py-2 rounded bg-purple-800 text-white text-sm font-bold cursor-pointer">
                    시련의 탑 {store.towerFloor}층
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141210] border border-[#3a2e22] rounded-xl px-4 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() => {
                        if (store.battleMode === 'dungeon' || store.battleMode === 'tower') {
                          setMapSubView('dungeons');
                          store.setActiveTab('map');
                        } else if (store.battleMode === 'wave' || store.battleMode === 'world_boss') {
                          setMapSubView('contents');
                          store.setActiveTab('map');
                        } else if (store.battleMode === 'node') {
                          setMapSubView('world');
                          store.setActiveTab('map');
                        } else {
                          store.setActiveTab('social');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-black flex items-center gap-1 cursor-pointer transition ${
                        store.activeBattle.status !== 'ongoing'
                          ? 'bg-emerald-800 hover:bg-emerald-700 border-emerald-400 text-white'
                          : 'bg-[#231d17] hover:bg-[#32291f] border-[#4a3b2c] text-[#f3e5c8]'
                      }`}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      {store.battleMode === 'dungeon'
                        ? '던전으로'
                        : store.battleMode === 'tower'
                        ? '탑·던전으로'
                        : store.battleMode === 'wave' || store.battleMode === 'world_boss'
                        ? '원정·도전으로'
                        : store.battleMode === 'node'
                        ? '전략도로'
                        : isSoloMode
                        ? 'AI 리그로'
                        : '랭킹으로'}
                    </button>
                    <div className="text-sm font-bold">
                      라운드 {store.activeBattle.round} · 누적 딜량 <span className="text-amber-400">{store.activeBattle.totalAllyDamage.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {store.battleMode === 'node' && (
                      <button
                        onClick={store.toggleAutoFarm}
                        className={`px-3 py-1 rounded border text-xs font-bold flex items-center gap-1 cursor-pointer ${
                          store.autoFarm ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#231d17] border-[#4a3b2c] text-[#a89880]'
                        }`}
                      >
                        <Repeat className="w-3.5 h-3.5" /> 연속 파밍 {store.autoFarm ? 'ON' : 'OFF'}
                      </button>
                    )}
                    <button onClick={() => setAutoPlay((p) => !p)} className="px-3 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-xs flex items-center gap-1 cursor-pointer">
                      <Play className="w-3.5 h-3.5" /> {autoPlay ? '일시정지' : '자동재생'}
                    </button>
                    <button onClick={() => setSpeedMs((s) => (s === 500 ? 200 : 500))} className="px-3 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-xs cursor-pointer">
                      속도 {speedMs === 200 ? '2.5x' : '1x'}
                    </button>
                    <button
                      onClick={() => {
                        const fin = runFullBattle(store.activeBattle!);
                        store.setActiveBattle(fin);
                        store.finishBattle(fin);
                      }}
                      className="px-3 py-1 rounded bg-amber-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" /> 즉시 완료
                    </button>
                    {store.activeBattle.status !== 'ongoing' && store.battleMode === 'node' && (
                      <button onClick={store.startNodeBattle} className="px-3 py-1 rounded bg-[#991b1b] text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" /> 재도전
                      </button>
                    )}
                    {store.activeBattle.status !== 'ongoing' && store.battleMode === 'dungeon' && store.activeDungeon && (
                      <button onClick={() => store.startDungeonBattle(store.activeDungeon!.id, store.activeDungeon!.tier)} className="px-3 py-1 rounded bg-purple-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" /> 던전 재도전
                      </button>
                    )}
                    {store.activeBattle.status !== 'ongoing' && store.battleMode === 'siege' && store.activeSiegeRegion && (
                      <button onClick={() => store.startSoloSiegeBattle(store.activeSiegeRegion!)} className="px-3 py-1 rounded bg-pink-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer">
                        <RefreshCw className="w-3.5 h-3.5" /> 공성 재도전
                      </button>
                    )}
                    {store.battleMode === 'tower' && (
                      <button
                        onClick={store.toggleAutoTower}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer border ${
                          store.autoTower ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#231d17] border-[#4a3b2c] text-[#e8dcc4]'
                        }`}
                      >
                        연속 등반 {store.autoTower ? 'ON' : 'OFF'}
                      </button>
                    )}
                    {store.activeBattle.status === 'victory' && store.battleMode === 'tower' && (
                      <button onClick={store.startTowerBattle} className="px-3 py-1 rounded bg-purple-700 text-white text-xs font-bold cursor-pointer">
                        다음 {store.towerFloor}층 도전
                      </button>
                    )}
                    {store.battleMode === 'wave' && (
                      <button
                        onClick={store.toggleAutoWave}
                        className={`px-3 py-1 rounded text-xs font-bold cursor-pointer border ${
                          (store.autoWave ?? true) ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#231d17] border-[#4a3b2c] text-[#e8dcc4]'
                        }`}
                      >
                        연속 웨이브 {(store.autoWave ?? true) ? 'ON' : 'OFF'}
                      </button>
                    )}
                    {store.activeBattle.status === 'victory' && store.battleMode === 'wave' && (
                      <button onClick={() => store.startWaveBattle(store.activeWaveNumber)} className="px-3 py-1 rounded bg-rose-700 text-white text-xs font-bold cursor-pointer">
                        다음 {store.activeWaveNumber}웨이브
                      </button>
                    )}
                    {store.activeBattle.status !== 'ongoing' && store.battleMode === 'world_boss' && (
                      <button onClick={store.startWorldBossBattle} className="px-3 py-1 rounded bg-amber-700 text-white text-xs font-bold cursor-pointer">
                        마신 여포 재도전
                      </button>
                    )}
                  </div>
                </div>

                {store.activeBattle.lastEvent?.type === 'skill' && store.activeBattle.lastEvent.skillName && (
                  <div className="bg-gradient-to-r from-[#3b0d0c] via-[#7c1d1a] to-[#141210] border-2 border-[#facc15] rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-lg">
                    {store.activeBattle.lastEvent.actorImage && (
                      <img src={store.activeBattle.lastEvent.actorImage} alt="비기" className="w-12 h-12 rounded-lg border-2 border-[#facc15] object-cover" />
                    )}
                    <div>
                      <div className="text-[11px] text-amber-300 font-bold tracking-widest">秘技 발동</div>
                      <div className="text-base font-black text-white">
                        {store.activeBattle.lastEvent.actorName} — 「{store.activeBattle.lastEvent.skillName}」
                      </div>
                    </div>
                  </div>
                )}

                {isMobile ? (
                  <div className="space-y-2">
                    {(['enemy', 'ally'] as const).map((team) => (
                      <div key={team} className="bg-[#141210] border border-[#3a2e22] rounded-xl p-2 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] font-black">
                          <span className={team === 'ally' ? 'text-sky-400' : 'text-rose-400'}>
                            {team === 'ally' ? '🛡️ 아군 5인' : '⚔️ 적군 진형'}
                          </span>
                          <span className="text-[10px] text-[#a89880]">
                            생존 {store.activeBattle!.units.filter((u) => u.team === team && u.alive).length}/5
                          </span>
                        </div>
                        <div className="grid grid-cols-5 gap-1">
                          {store.activeBattle!.units.filter((u) => u.team === team).map((u) => {
                            const isTarget = store.activeBattle!.lastEvent?.targetUid === u.uid;
                            const hpPct = Math.max(0, Math.min(100, Math.round((u.currentHp / Math.max(1, u.maxHp)) * 100)));
                            return (
                              <div
                                key={u.uid}
                                className={`relative flex flex-col items-center p-1 rounded-lg border text-center transition ${
                                  !u.alive ? 'opacity-30 grayscale bg-black/60 border-stone-800' :
                                  isTarget ? 'bg-rose-950/50 border-rose-500 animate-shake' : 'bg-[#0e0c0a] border-[#2f261e]'
                                }`}
                              >
                                <GeneralPortrait src={u.image} name={u.name} hanja={u.hanja} grade={u.grade} role={u.master.role} className="w-10 h-10" />
                                <div className="text-[9px] font-black truncate w-full mt-0.5 leading-tight">{u.name}</div>
                                <div className="w-full h-1.5 bg-stone-800 rounded overflow-hidden mt-0.5">
                                  <div className={`h-full transition-all ${team === 'ally' ? 'bg-emerald-500' : 'bg-rose-500'}`} style={{ width: `${hpPct}%` }} />
                                </div>
                                <div className="w-full h-1 bg-stone-800 rounded overflow-hidden mt-0.5">
                                  <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, u.fury)}%` }} />
                                </div>
                                {isTarget && store.activeBattle!.lastEvent?.damage && (
                                  <span className="absolute -top-2 inset-x-0 font-black text-xs text-amber-300 drop-shadow animate-float-up pointer-events-none">
                                    -{store.activeBattle!.lastEvent.damage}{store.activeBattle!.lastEvent.isCrit ? '!' : ''}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(['ally', 'enemy'] as const).map((team) => (
                    <div key={team} className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2.5">
                      <h3 className={`text-xs font-bold ${team === 'ally' ? 'text-sky-400' : 'text-rose-400'}`}>
                        {team === 'ally' ? '아군 5인 진형' : '적군 진형'}
                      </h3>
                      {store.activeBattle!.units.filter((u) => u.team === team).map((u) => {
                        const isTarget = store.activeBattle!.lastEvent?.targetUid === u.uid;
                        const hpPct = Math.round((u.currentHp / u.maxHp) * 100);
                        return (
                          <div
                            key={u.uid}
                            className={`relative flex items-center gap-3 p-2 rounded-lg border transition ${
                              !u.alive ? 'opacity-35 grayscale bg-black/50 border-stone-800' :
                              isTarget ? 'bg-rose-950/40 border-rose-500 animate-shake' : 'bg-[#0e0c0a] border-[#2f261e]'
                            }`}
                          >
                            <GeneralPortrait src={u.image} name={u.name} hanja={u.hanja} grade={u.grade} role={u.master.role} className="w-12 h-12" />
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between text-xs font-bold">
                                <span className="truncate">{u.position === 'front' ? '[전]' : '[후]'} [{u.grade}] {u.name} {u.isBoss ? '★보스' : ''}</span>
                                <span>{u.currentHp}/{u.maxHp}{u.shield > 0 ? ` (+${u.shield})` : ''}</span>
                              </div>
                              <div className="w-full h-2 bg-stone-800 rounded overflow-hidden mt-1">
                                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${hpPct}%` }} />
                              </div>
                              <div className="flex gap-2 mt-1 items-center">
                                <div className="flex-1 h-1 bg-stone-800 rounded overflow-hidden">
                                  <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, u.fury)}%` }} />
                                </div>
                                <span className="text-[10px] text-amber-300">분노 {u.fury}</span>
                              </div>
                            </div>
                            {isTarget && store.activeBattle!.lastEvent?.damage && (
                              <span className="absolute right-3 -top-2 font-black text-lg text-amber-300 drop-shadow animate-float-up">
                                -{store.activeBattle!.lastEvent.damage}{store.activeBattle!.lastEvent.isCrit ? '!' : ''}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
                )}

                {/* 전투 결과 리포트 (딜량 · 탱킹 · 힐량 그래프 + MVP) */}
                {store.activeBattle.status !== 'ongoing' && (() => {
                  const allyList = store.activeBattle!.units.filter((u) => u.team === 'ally');
                  const maxDmg = Math.max(1, ...allyList.map((u) => u.damageDealt ?? 0));
                  const maxTaken = Math.max(1, ...allyList.map((u) => u.damageTaken ?? 0));
                  const maxHeal = Math.max(1, ...allyList.map((u) => u.healingDone ?? 0));
                  const mvpUnit = [...allyList].sort(
                    (a, b) =>
                      ((b.damageDealt ?? 0) + (b.healingDone ?? 0) * 1.15 + (b.damageTaken ?? 0) * 0.45) -
                      ((a.damageDealt ?? 0) + (a.healingDone ?? 0) * 1.15 + (a.damageTaken ?? 0) * 0.45)
                  )[0];
                  return (
                    <div className="bg-[#141210] border border-[#4a3b2c] rounded-xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-[#facc15] flex items-center gap-1.5">
                          <BarChart3 className="w-4 h-4" /> 전투 결과 리포트 (딜량 · 탱킹 · 힐량)
                        </h3>
                        {mvpUnit && (
                          <span className="text-xs px-2 py-0.5 rounded bg-amber-950 border border-amber-400 text-amber-300 font-black">
                            👑 MVP: {mvpUnit.name}
                          </span>
                        )}
                      </div>
                      <div className="space-y-2">
                        {allyList.map((u) => {
                          const dd = u.damageDealt ?? 0;
                          const dt = u.damageTaken ?? 0;
                          const hd = u.healingDone ?? 0;
                          const isMvp = mvpUnit?.uid === u.uid;
                          return (
                            <div key={u.uid} className={`p-2 rounded-lg border text-xs ${isMvp ? 'bg-amber-950/25 border-amber-500/60' : 'bg-[#0e0c0a] border-[#2f261e]'}`}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-black text-[#f3e5c8]">
                                  {isMvp ? '👑 ' : ''}{u.name} <span className="text-[10px] text-[#a89880]">({u.master.role})</span>
                                </span>
                                <div className="flex gap-3 text-[11px] font-bold">
                                  <span className="text-rose-300">⚔️ 딜 {dd.toLocaleString()}</span>
                                  <span className="text-sky-300">🛡️ 탱 {dt.toLocaleString()}</span>
                                  <span className="text-emerald-300">💚 힐 {hd.toLocaleString()}</span>
                                </div>
                              </div>
                              <div className="grid grid-cols-3 gap-2">
                                <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
                                  <div className="h-full bg-rose-500" style={{ width: `${Math.round((dd / maxDmg) * 100)}%` }} />
                                </div>
                                <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
                                  <div className="h-full bg-sky-500" style={{ width: `${Math.round((dt / maxTaken) * 100)}%` }} />
                                </div>
                                <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
                                  <div className="h-full bg-emerald-500" style={{ width: `${Math.round((hd / maxHeal) * 100)}%` }} />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {store.lastDrop && (
                  <div className="bg-[#1b1610] border-2 border-[#d4af37] rounded-xl p-4 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black text-[#facc15]">전투 승리! 획득 전리품 (신규 장비·장수는 도감 내실 자동 합산)</h3>
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span>금화 +{store.lastDrop.gold}</span>
                      <span>강화석 +{store.lastDrop.enhanceStone}</span>
                      <span>승급석 +{store.lastDrop.promoteStone}</span>
                      {store.lastDrop.capturedGeneral && (
                        <span className="text-emerald-400 font-bold">
                          포획: [{store.lastDrop.capturedGeneral.grade}] {store.lastDrop.capturedGeneral.name}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {store.lastDrop.droppedItems.map((it) => {
                        const im = ITEM_MAP[it.masterId];
                        return (
                          <div key={it.uid} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-bold ${GRADE_STYLE[it.grade]}`}>
                            <ItemIcon src={im.image} name={im.name} grade={it.grade} setId={im.setId} className="w-8 h-8" />
                            <span>[{SET_KR[im.setId]}] {im.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-3 max-h-36 overflow-y-auto font-mono text-xs space-y-1">
                  {[...store.activeBattle.logs].reverse().slice(0, 20).map((l, idx) => (
                    <div key={idx} className={l.type === 'skill' ? 'text-amber-300 font-bold' : l.type === 'gimmick' ? 'text-rose-400' : 'text-[#c8bba4]'}>
                      [R{l.round}] {l.message}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* 3. 도감·내실 탭 (장수/장비 수집 내실 + 10대 역사 인연 도감 + 일일 군령 + 영지 내정 + 병법서) */}
        {store.activeTab === 'codex' && (
          <div className="space-y-4">
            {/* 계정 영구 내실 요약 배너 */}
            <div className="bg-gradient-to-r from-[#231912] via-[#171310] to-[#111014] border-2 border-[#d4af37] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-[#facc15]">버려지는 장수·장비 없음 — 모을수록 계정 전체 영구 강해짐</span>
                <h2 className="text-lg font-black text-white">
                  내실 총합 전투력 +{powerBreakdown.codexAndBonds.toLocaleString()}
                </h2>
                <div className="flex flex-wrap gap-2 text-xs text-emerald-300 font-bold">
                  <span>장수 도감 {store.generals.length}/120</span>
                  <span>· 장비 도감 {store.discoveredItemIds.length}/{ITEMS.length}</span>
                  <span>· 역사 인연 {accountSummary.activeBonds.length}/{HISTORICAL_BONDS.length}</span>
                  <span>→ 전체 공+{accountSummary.buffs.atkPct}% / 체+{accountSummary.buffs.hpPct}% / 방+{accountSummary.buffs.defPct}%</span>
                </div>
              </div>
              <button
                disabled={claimableBondsCount === 0}
                onClick={store.claimAllBondRewards}
                className="px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-black cursor-pointer"
              >
                역사 인연 보상 일괄 수령 ({claimableBondsCount})
              </button>
            </div>

            {/* 10대 역사 인연 도감 */}
            <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-black text-[#facc15]">삼국지 10대 역사 인연 도감 (보유만 해도 영구 적용)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {HISTORICAL_BONDS.map((b) => {
                  const ownedCnt = b.requiredIds.filter((id) => ownedMasterSet.has(id)).length;
                  const unlocked = ownedCnt === b.requiredIds.length;
                  const claimed = store.claimedBondIds.includes(b.id);
                  const mastery = getBondMasteryInfo(b.requiredIds, store.generals);
                  const effMult = unlocked ? mastery.mult : 1;
                  return (
                    <div key={b.id} className={`p-3 rounded-xl border space-y-1.5 ${unlocked ? (mastery.tier >= 5 ? 'bg-fuchsia-950/30 border-amber-400/80' : 'bg-emerald-950/30 border-emerald-500/70') : 'bg-[#0e0c0a] border-[#2f261e]'}`}>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-[#f3e5c8] truncate">{b.name}</span>
                        <span className={`text-[10px] font-black shrink-0 ${unlocked ? 'text-emerald-300' : 'text-[#a89880]'}`}>
                          {unlocked ? `${mastery.label} (×${mastery.mult})` : `${ownedCnt}/${b.requiredIds.length}`}
                        </span>
                      </div>
                      <div className="text-[10px] text-[#c8bba4]">{b.desc}</div>
                      <div className="text-[10px] text-amber-300 font-bold">
                        공+{Math.round(b.atkPct * effMult)}% 체+{Math.round(b.hpPct * effMult)}% 방+{Math.round(b.defPct * effMult)}%
                      </div>
                      <div className="text-[10px] text-[#a89880]">
                        {unlocked
                          ? claimed
                            ? `▲ ${mastery.nextHint ?? '최고 인연'}`
                            : '🎁 상단에서 보상 수령!'
                          : `달성 보상: ${b.rewardGold.toLocaleString()}G`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 일일 군령 & 영지 내정 */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2.5">
                <h3 className="text-sm font-black text-[#facc15] flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> 오늘의 일일 군령</h3>
                {DAILY_MISSIONS.map((m) => {
                  const prog = Math.min(m.target, activeDaily.progress[m.id] ?? 0);
                  const done = prog >= m.target;
                  const claimed = activeDaily.claimed[m.id];
                  return (
                    <div key={m.id} className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">{m.title} ({prog}/{m.target})</div>
                        <div className="text-[10px] text-[#a89880]">{m.rewardText}</div>
                      </div>
                      <button
                        disabled={!done || claimed}
                        onClick={() => store.claimDailyQuest(m.id)}
                        className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${claimed ? 'bg-stone-800 text-stone-500' : done ? 'bg-emerald-700 text-white' : 'bg-[#231d17] text-[#a89880]'}`}
                      >
                        {claimed ? '완료' : done ? '수령' : '진행'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-7 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[#facc15] flex items-center gap-1.5"><Castle className="w-4 h-4" /> 영지 내정 4시설</h3>
                  <button onClick={store.claimMintGold} className="px-3 py-1 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-black cursor-pointer">
                    주조소 세금 (+{pendingMint.gold.toLocaleString()}G)
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CITADEL_META.map((b) => {
                    const lv = store.citadel[b.key];
                    const cost = getExtendedCitadelCost(lv, b.nextCost);
                    const isMax = lv >= EXTENDED_CITADEL_MAX_LV;
                    return (
                      <div key={b.key} className="p-3 rounded-lg bg-[#0e0c0a] border border-[#2f261e] flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex justify-between text-xs font-black">
                            <span>{b.name}</span>
                            <span className="text-amber-300">Lv.{lv}/{EXTENDED_CITADEL_MAX_LV}</span>
                          </div>
                          <div className="text-[11px] text-emerald-400 mt-0.5">{b.effectText(lv)}</div>
                        </div>
                        <button
                          disabled={isMax}
                          onClick={() => store.upgradeCitadelBuilding(b.key)}
                          className="w-full py-1.5 rounded bg-[#231d17] hover:bg-[#3a2e22] disabled:opacity-40 border border-[#d4af37]/50 text-[11px] font-bold cursor-pointer"
                        >
                          {isMax ? 'MAX' : `증축 (${cost.gold.toLocaleString()}G · 강화석 ${cost.enhanceStone})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 병법서 3갈래 */}
            <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-cyan-300 flex items-center gap-1.5"><BookOpen className="w-4 h-4" /> 병법서 3갈래 (보유 병법P: {store.resources.tacticsPoints})</h3>
                <button onClick={store.resetTactics} className="px-2.5 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-xs font-bold flex items-center gap-1 cursor-pointer">
                  <RotateCcw className="w-3.5 h-3.5" /> 초기화 ({TACTIC_RESET_GOLD.toLocaleString()}G)
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {TACTICS_META.map((t) => {
                  const lv = store.tactics[t.key];
                  const cost = t.nextCost(lv);
                  const isMax = lv >= TACTIC_MAX_LV;
                  return (
                    <div key={t.key} className="p-3 rounded-lg bg-[#0e0c0a] border border-cyan-900/60 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex justify-between text-xs font-black">
                          <span>{t.name}</span>
                          <span className="text-cyan-300">Lv.{lv}/{TACTIC_MAX_LV}</span>
                        </div>
                        <div className="text-[10px] text-[#a89880] mt-0.5">{t.whenToUse}</div>
                        <div className="text-[11px] text-cyan-300 font-bold mt-1">{lv > 0 ? t.effectText(lv) : `Lv.1: ${t.effectText(1)}`}</div>
                      </div>
                      <button
                        disabled={isMax}
                        onClick={() => store.upgradeTactic(t.key)}
                        className="w-full py-1.5 rounded bg-cyan-900/70 hover:bg-cyan-800 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        {isMax ? '완료' : `연구 (병법P ${cost.tacticsPoints} · ${cost.gold.toLocaleString()}G)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 무극 병법 (남는 병법P 무한 수련) */}
            <div className="bg-gradient-to-r from-[#1a1224] via-[#14121a] to-[#121010] border-2 border-fuchsia-500/70 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-fuchsia-300">
                    ♾️ 무극 병법 — 병법P 무한 수련 (보유 병법P: {store.resources.tacticsPoints.toLocaleString()})
                  </h3>
                  <p className="text-[11px] text-[#c8bba4]">
                    기본 병법서 3갈래를 마친 뒤 남는 병법P와 금화로 끝없이 계정 전체 능력치를 끌어올립니다. (레벨 상한 없음)
                  </p>
                </div>
                <button
                  onClick={store.autoTrainInfiniteTactics}
                  className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-fuchsia-700 to-amber-600 hover:brightness-110 border border-yellow-200 text-white text-xs font-black cursor-pointer"
                >
                  ⚡ 병법P 균등 일괄 수련
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {INFINITE_TACTICS_META.map((m) => {
                  const infState = store.infiniteTactics ?? DEFAULT_INFINITE_TACTICS;
                  const lv = infState[m.key] ?? 0;
                  const cost = getInfiniteTacticCost(lv);
                  return (
                    <div key={m.key} className="p-3 rounded-xl bg-[#0e0c0a] border border-fuchsia-500/40 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="flex justify-between text-xs font-black">
                          <span className="text-fuchsia-200">{m.name}</span>
                          <span className="text-amber-300">Lv.{lv}</span>
                        </div>
                        <div className="text-[10px] text-[#a89880] mt-0.5">{m.desc}</div>
                        <div className="text-xs text-emerald-300 font-black mt-1">{m.perLvLabel(lv)}</div>
                      </div>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => store.upgradeInfiniteTactic(m.key, 1)}
                          className="flex-1 py-1.5 rounded bg-fuchsia-800 hover:bg-fuchsia-700 text-white text-[11px] font-black cursor-pointer"
                        >
                          +1 (P{cost.tacticsPoints} · {(cost.gold / 1000).toFixed(0)}kG)
                        </button>
                        <button
                          onClick={() => store.upgradeInfiniteTactic(m.key, 10)}
                          className="px-2.5 py-1.5 rounded bg-amber-700 hover:bg-amber-600 text-white text-[11px] font-black cursor-pointer"
                        >
                          +10
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* 4. 신기·보옥·관직 탭 (관직 승급전 + 천하 신기 6종 + 보옥 각인/합성) */}
        {store.activeTab === 'relics' && (
          <div className="space-y-4">
            {/* 1) 관직 승급전 */}
            <div className="bg-gradient-to-r from-[#241612] via-[#1a1310] to-[#121010] border-2 border-[#d4af37] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2.5 py-0.5 rounded border font-black ${officeMeta.badgeColor}`}>현재 관직: {officeMeta.title}</span>
                    <span className="text-xs text-emerald-400 font-bold">전 능력치 +{officeMeta.allStatPct}% · 보옥 {officeMeta.gemSlotsUnlocked}/10슬롯 해금</span>
                  </div>
                  {nextOfficeMeta ? (
                    <div className="text-xs text-[#c8bba4]">
                      다음 관직 <strong className="text-[#facc15]">[{nextOfficeMeta.title}]</strong> 승급 조건:
                      <span className={powerBreakdown.total >= nextOfficeMeta.reqPower ? 'text-emerald-400 font-bold ml-1.5' : 'text-rose-400 ml-1.5'}>
                        전투력 {powerBreakdown.total.toLocaleString()}/{nextOfficeMeta.reqPower.toLocaleString()}
                      </span>
                      <span className={store.towerFloor >= nextOfficeMeta.reqTowerFloor ? 'text-emerald-400 font-bold ml-2' : 'text-rose-400 ml-2'}>
                        탑 {store.towerFloor}/{nextOfficeMeta.reqTowerFloor}층
                      </span>
                      <span className={store.generals.length >= nextOfficeMeta.reqGenerals ? 'text-emerald-400 font-bold ml-2' : 'text-rose-400 ml-2'}>
                        장수 {store.generals.length}/{nextOfficeMeta.reqGenerals}명
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-300 font-bold">최고 관직 [{OFFICE_RANKS[OFFICE_RANKS.length - 1].title}] 달성 완료!</div>
                  )}
                </div>
                {nextOfficeMeta && (
                  <button
                    disabled={!canPromoteOffice}
                    onClick={store.promoteOfficeRank}
                    className={`px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer border ${
                      canPromoteOffice
                        ? 'bg-gradient-to-r from-[#991b1b] to-amber-700 border-[#facc15] text-white animate-pulse'
                        : 'bg-stone-800 border-stone-700 text-stone-500 cursor-not-allowed'
                    }`}
                  >
                    [{nextOfficeMeta.title}] 승급하기 (+{nextOfficeMeta.rewardGold.toLocaleString()}G)
                  </button>
                )}
              </div>
            </div>

            {/* 2) 보옥 각인 & 합성 */}
            <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-emerald-300 flex items-center gap-1.5">
                    <Gem className="w-4 h-4" /> 보옥 각인 ({store.equippedGemUids.length}/{officeMeta.gemSlotsUnlocked}슬롯) & 합성
                  </h2>
                  <p className="text-[11px] text-[#a89880]">장비 분해·보옥 광산에서 얻은 가루로 보옥을 세공하고, 같은 보옥 3개를 합쳐 상위 등급(최대 8급 창세)으로 올리세요.</p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button onClick={store.craftGem} className="px-2.5 py-1.5 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
                    1회 세공 ({GEM_CRAFT_DUST_COST})
                  </button>
                  <button
                    disabled={store.resources.gemDust < GEM_CRAFT_DUST_COST}
                    onClick={store.craftAllGems}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-black cursor-pointer"
                  >
                    💎 일괄 세공 ({Math.floor(store.resources.gemDust / GEM_CRAFT_DUST_COST)}회)
                  </button>
                  <button
                    onClick={store.fullAutoGems}
                    className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-rose-700 to-amber-700 hover:brightness-110 border border-[#facc15]/80 text-white text-xs font-black cursor-pointer"
                  >
                    🔥 일괄 세공·합성·각인
                  </button>
                  <button onClick={store.autoEquipGems} className="px-2.5 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer">
                    ⚡ 자동 각인
                  </button>
                </div>
              </div>

              {/* 합성 가능 버튼 바 */}
              {synthesizableGemGroups.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-lg bg-purple-950/30 border border-purple-500/60">
                  <span className="text-xs font-black text-purple-300 mr-1">합성 가능 (3→1):</span>
                  <button
                    onClick={store.synthesizeAllGems}
                    className="px-2.5 py-1 rounded bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:brightness-110 border border-purple-300/70 text-white text-xs font-black cursor-pointer"
                  >
                    ⚡ 전부 일괄 합성
                  </button>
                  {synthesizableGemGroups.map((g) => (
                    <button
                      key={`${g.type}_${g.tier}`}
                      onClick={() => store.synthesizeGems(g.type, g.tier)}
                      className="px-2.5 py-1 rounded bg-purple-700 hover:bg-purple-600 text-white text-xs font-bold cursor-pointer"
                    >
                      {GEM_TIER_NAME[g.tier]} {GEM_TYPE_META[g.type].name} ({g.count}개) → {GEM_TIER_NAME[(g.tier + 1) as GemTier]}
                    </button>
                  ))}
                </div>
              )}

              {/* 장착 슬롯 10칸 (2줄 × 5칸) */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((slotIdx) => {
                  const locked = slotIdx >= officeMeta.gemSlotsUnlocked;
                  const gemUid = store.equippedGemUids[slotIdx];
                  const gem = gemUid ? store.gems.find((x) => x.uid === gemUid) : undefined;
                  return (
                    <div
                      key={slotIdx}
                      className={`p-2.5 rounded-lg border text-center ${
                        locked ? 'bg-black/60 border-stone-800 text-stone-600' : gem ? GEM_TYPE_META[gem.type].color : 'bg-[#0e0c0a] border-dashed border-[#4a3b2c]'
                      }`}
                    >
                      <div className="text-[10px] font-bold">보옥 슬롯 {slotIdx + 1}</div>
                      {locked ? (
                        <div className="text-[11px] mt-1">관직 승급 시 해금</div>
                      ) : gem ? (
                        <button onClick={() => store.toggleEquipGem(gem.uid)} className="w-full mt-1 cursor-pointer">
                          <div className="text-xs font-black">{GEM_TIER_NAME[gem.tier]} {GEM_TYPE_META[gem.type].name}</div>
                          <div className="text-[11px]">{GEM_TYPE_META[gem.type].statLabel} +{getGemStatValue(gem.type, gem.tier)}</div>
                        </button>
                      ) : (
                        <div className="text-[11px] text-[#a89880] mt-1">빈 슬롯</div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 보유 보옥 가방 */}
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                {store.gems.map((g) => {
                  const isEq = store.equippedGemUids.includes(g.uid);
                  return (
                    <button
                      key={g.uid}
                      onClick={() => store.toggleEquipGem(g.uid)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${GEM_TYPE_META[g.type].color} ${isEq ? 'ring-2 ring-[#facc15]' : 'opacity-80'}`}
                    >
                      {GEM_TIER_NAME[g.tier]} {GEM_TYPE_META[g.type].name} (+{getGemStatValue(g.type, g.tier)}) {isEq ? '✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2.5) 신수 동행 (6번째 슬롯 · 보유만 해도 영구 내실) */}
            <div className="bg-[#141210] border-2 border-cyan-500/60 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-black text-cyan-300">
                    🐲 신수 동행 (6번째 슬롯 · 보유 신수 영석: {(store.beastStones ?? 30).toLocaleString()}개)
                  </h2>
                  <p className="text-[11px] text-[#a89880]">
                    신수는 보유만 해도 아군 전체 능력치가 영구 상승하며, 동행 배치한 1마리는 모든 전투에서 2라운드마다 필살기를 자동 발동합니다.
                  </p>
                </div>
                {store.equippedBeastId && (
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-cyan-950 border border-cyan-400 text-cyan-200 font-black">
                    동행 중: {BEAST_MAP[store.equippedBeastId].emoji} {BEAST_MAP[store.equippedBeastId].name} Lv.{(store.beasts ?? {})[store.equippedBeastId] ?? 1}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {BEASTS_META.map((b) => {
                  const lv = (store.beasts ?? {})[b.id] ?? 0;
                  const isEq = store.equippedBeastId === b.id;
                  const cost = getBeastUpgradeCost(lv);
                  const isMax = lv >= BEAST_MAX_LV;
                  return (
                    <div key={b.id} className={`p-3 rounded-xl border-2 flex flex-col justify-between gap-2 ${b.accent} ${isEq ? 'ring-2 ring-[#facc15]' : ''}`}>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-black text-white">{b.emoji} {b.name}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/50 text-amber-300 font-black">
                            {lv > 0 ? `Lv.${lv}/${BEAST_MAX_LV}` : '미소환'}
                          </span>
                        </div>
                        <div className="text-[10px] text-cyan-200 font-bold">「{b.skillName}」</div>
                        <p className="text-[10px] text-[#d8ccb8] leading-snug">{b.skillDesc}</p>
                        <div className="text-[10px] text-emerald-300 font-bold">
                          보유 버프: 공+{Math.round(b.passiveAtkPctPerLv * Math.max(1, lv))}% 체+{Math.round(b.passiveHpPctPerLv * Math.max(1, lv))}% 방+{Math.round(b.passiveDefPctPerLv * Math.max(1, lv))}%
                        </div>
                      </div>
                      <div className="space-y-1">
                        {lv > 0 && (
                          <button
                            onClick={() => store.equipBeast(isEq ? null : b.id)}
                            className={`w-full py-1.5 rounded-lg text-[11px] font-black cursor-pointer ${
                              isEq ? 'bg-amber-600 text-black' : 'bg-[#231d17] hover:bg-[#32291f] border border-[#4a3b2c] text-white'
                            }`}
                          >
                            {isEq ? '✓ 동행 중 (해제)' : '동행 배치'}
                          </button>
                        )}
                        <button
                          disabled={isMax}
                          onClick={() => store.unlockOrUpgradeBeast(b.id)}
                          className="w-full py-1.5 rounded-lg bg-cyan-800 hover:bg-cyan-700 disabled:bg-stone-800 disabled:text-stone-500 text-white text-[11px] font-black cursor-pointer"
                        >
                          {isMax ? '최고 진화 완료' : `${lv === 0 ? '소환' : '진화'} (영석 ${cost.beastStones} · ${(cost.gold / 1000).toFixed(0)}kG)`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 3) 천하 신기 6종 */}
            <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-black text-purple-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> 천하 신기 6종 (공용 유물 · 보유 유물 조각: {store.resources.relicShards})
                  </h2>
                  <p className="text-[11px] text-[#a89880]">고대 유적 던전과 시련의 탑에서 얻는 유물 조각으로 강화해 아군 전체 전투력을 대폭 끌어올립니다.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {RELICS_META.map((r) => {
                  const lv = store.relicLevels[r.id] ?? 0;
                  const locked = store.officeRank < r.unlockOfficeRank;
                  const cost = getRelicUpgradeCost(lv);
                  const isMax = lv >= r.maxLv;
                  return (
                    <div key={r.id} className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${locked ? 'bg-black/50 border-stone-800 opacity-60' : 'bg-[#0e0c0a] border-purple-500/40'}`}>
                      <div className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-black text-[#f3e5c8]">{r.name}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-950 text-purple-300">Lv.{lv}/{r.maxLv}</span>
                        </div>
                        <p className="text-[11px] text-[#a89880]">{r.desc}</p>
                        <div className="text-[11px] text-amber-300 font-bold">
                          {r.atkPctPerLv > 0 && `공+${r.atkPctPerLv * Math.max(1, lv)}% `}
                          {r.hpPctPerLv > 0 && `체+${r.hpPctPerLv * Math.max(1, lv)}% `}
                          {r.defPctPerLv > 0 && `방+${r.defPctPerLv * Math.max(1, lv)}% `}
                          {r.critDmgPerLv > 0 && `치피+${r.critDmgPerLv * Math.max(1, lv)}%`}
                          {lv === 0 && ' (Lv.1 기준)'}
                        </div>
                      </div>
                      <button
                        disabled={locked || isMax}
                        onClick={() => store.upgradeRelic(r.id)}
                        className="w-full py-2 rounded-lg bg-purple-900/80 hover:bg-purple-800 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-bold cursor-pointer"
                      >
                        {locked
                          ? `${getOfficeMeta(r.unlockOfficeRank).title} 관직 시 해금`
                          : isMax
                          ? '최대 레벨'
                          : `강화 (유물 ${cost.relicShards} · ${cost.gold.toLocaleString()}G)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 5. 전체 120명 소환 탭 */}
        {store.activeTab === 'summon' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-[#231612] via-[#17120e] to-[#0f0d0c] border-2 border-[#d4af37] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#facc15] tracking-wider">천하 영웅 소환 · 꽝 없음 (뽑는 즉시 도감·인연 내실 상승!)</span>
                  <h2 className="text-2xl font-black text-[#f3e5c8]">고정 등급 없음 — 120명 전원 LR · 신화(MR) 육성</h2>
                  <p className="text-xs text-[#c8bba4] max-w-2xl leading-relaxed">
                    확률: <strong>N 66% · R 24% · SR 8.5% · SSR 1.5%</strong> (천장 {GACHA_PITY_LIMIT}회) — 안 쓰는 장수를 뽑아도 <strong>장수 도감 + 역사 인연 내실</strong>이 영구 상승합니다.
                  </p>
                </div>
                <div className="bg-[#0e0c0a] border border-[#4a3b2c] rounded-xl px-4 py-3 text-right min-w-[190px]">
                  <div className="text-[11px] text-[#a89880]">SSR 확정 천장</div>
                  <div className="text-xl font-black text-amber-300">{store.pityCount} / {GACHA_PITY_LIMIT}</div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden mt-1.5">
                    <div className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all" style={{ width: `${Math.min(100, Math.round((store.pityCount / GACHA_PITY_LIMIT) * 100))}%` }} />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button onClick={() => store.doSummonGenerals(1)} className="py-4 px-5 rounded-xl bg-[#231b14] hover:bg-[#31251b] border border-[#d4af37]/70 flex items-center justify-between cursor-pointer">
                  <div className="text-left">
                    <div className="text-base font-black text-[#f3e5c8]">1회 소환</div>
                    <div className="text-xs text-[#a89880]">전체 120명 중 1명 (N ~ SSR)</div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#0e0c0a] border border-amber-500/50 text-amber-300 font-black text-sm">{GACHA_COST_ONE.toLocaleString()} G</span>
                </button>
                <button onClick={() => store.doSummonGenerals(10)} className="py-4 px-5 rounded-xl bg-gradient-to-r from-[#991b1b] to-[#b45309] hover:brightness-110 border-2 border-[#facc15] flex items-center justify-between cursor-pointer shadow-lg">
                  <div className="text-left">
                    <div className="text-base font-black text-white">10회 연속 소환 (10% 할인)</div>
                    <div className="text-xs text-amber-100">R 등급 이상 최소 1명 확정</div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-black/40 border border-amber-300/70 text-[#facc15] font-black text-sm">{GACHA_COST_TEN.toLocaleString()} G</span>
                </button>
              </div>
            </div>

            {store.lastSummonResults && store.lastSummonResults.length > 0 && (
              <div className="bg-[#141210] border-2 border-[#d4af37] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#facc15]">소환 결과 ({store.lastSummonResults.length}명)</h3>
                  <button onClick={store.clearSummonResults} className="text-xs text-[#a89880] hover:text-white cursor-pointer">닫기</button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {store.lastSummonResults.map((r) => (
                    <div key={r.id} className={`p-3 rounded-xl border flex flex-col items-center text-center gap-1.5 ${GRADE_STYLE[r.pulledGrade]}`}>
                      <span className="text-[11px] font-black">[{r.pulledGrade}]</span>
                      <GeneralPortrait src={r.image} name={r.name} hanja={r.hanja} grade={r.pulledGrade} role={r.role} className="w-16 h-16" />
                      <div className="text-sm font-black text-[#f3e5c8]">{r.name}</div>
                      {r.outcome === 'new' && <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-600/80 text-white font-bold">신규 + 도감 UP!</span>}
                      {r.outcome === 'grade_up' && <span className="text-[10px] px-2 py-0.5 rounded bg-amber-600/90 text-white font-bold">{r.previousGrade}→{r.pulledGrade} 승급</span>}
                      {r.outcome === 'shards' && <span className="text-[10px] px-2 py-0.5 rounded bg-black/50 text-[#e8dcc4]">조각 +{r.shardsGained}</span>}
                      {r.outcome === 'universal_shards' && <span className="text-[10px] px-2 py-0.5 rounded bg-rose-700/80 text-white font-bold">만능 +{r.shardsGained}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. 장수·장비 통합 탭 */}
        {store.activeTab === 'roster' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setRosterSubView('generals')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black border cursor-pointer inline-flex items-center gap-1.5 ${rosterSubView === 'generals' ? 'bg-[#991b1b] border-[#facc15] text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'}`}
                >
                  <span>👤 장수 · 진형 ({store.generals.length}/120)</span>
                  {todoSummary.subCounts.generals > 0 && <CountBadge n={todoSummary.subCounts.generals} />}
                </button>
                <button
                  onClick={() => setRosterSubView('items')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black border cursor-pointer inline-flex items-center gap-1.5 ${rosterSubView === 'items' ? 'bg-[#991b1b] border-[#facc15] text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'}`}
                >
                  <span>🛡️ 장비 · 이식 ({store.items.length}개)</span>
                  {todoSummary.subCounts.items > 0 && <CountBadge n={todoSummary.subCounts.items} />}
                </button>
                <button
                  onClick={() => setRosterSubView('forge')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black border cursor-pointer inline-flex items-center gap-1.5 ${rosterSubView === 'forge' ? 'bg-amber-700 border-[#facc15] text-white' : 'bg-[#141210] border-[#3a2e22] text-[#a89880]'}`}
                >
                  <span>🔨 신장 대장간 (랜덤 주조)</span>
                </button>
              </div>
              <button
                onClick={store.autoOptimizeAll}
                className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-700 to-rose-800 border border-[#facc15] text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" /> 최강 5인·장비·보옥 한 번에 세팅
              </button>
            </div>

            {rosterSubView === 'generals' && selectedGen && (
              <div className="space-y-3">
                {/* 5인 진형 보드 & 시너지 */}
                <div className="bg-[#141210] border-2 border-[#4a3b2c] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-black text-[#facc15]">출전 진형 (전열 2 · 후열 3) — 자리 클릭 시 수동 교체</h2>
                    <div className="flex flex-wrap gap-1.5">
                      <button onClick={store.autoOptimizeParty} className="px-3 py-1 rounded-lg bg-[#231d17] hover:bg-[#32291f] border border-[#d4af37]/70 text-xs font-bold text-[#facc15] cursor-pointer">
                        ⚡ 최강 5인·위치 자동 배치
                      </button>
                      <button onClick={store.doFullAutoGeneralUpgrade} className="px-3 py-1 rounded-lg bg-gradient-to-r from-rose-700 to-amber-700 hover:brightness-110 border border-[#facc15]/80 text-white text-xs font-black cursor-pointer">
                        🔥 주력 5인 풀오토 강화·승급
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {partyGenerals.map((g, idx) => {
                      const m = GENERAL_MAP[g.masterId];
                      if (!m) return null;
                      const isFront = idx < 2;
                      const isSwapPicked = swapSlotIdx === idx;
                      return (
                        <button
                          key={g.uid}
                          onClick={() => {
                            if (swapSlotIdx === null) setSwapSlotIdx(idx);
                            else if (swapSlotIdx === idx) setSwapSlotIdx(null);
                            else {
                              store.swapPartySlot(swapSlotIdx, idx);
                              setSwapSlotIdx(null);
                            }
                          }}
                          className={`p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer ${
                            isSwapPicked ? 'bg-amber-950/60 border-[#facc15] ring-2 ring-[#facc15]' : isFront ? 'bg-sky-950/25 border-sky-500/50' : 'bg-[#0e0c0a] border-[#3a2e22]'
                          }`}
                        >
                          <GeneralPortrait src={m.image} name={m.name} hanja={m.hanja} grade={g.grade} role={m.role} className="w-10 h-10" />
                          <div className="min-w-0">
                            <div className={`text-[10px] font-black ${isFront ? 'text-sky-300' : 'text-amber-300'}`}>{isFront ? `전열 ${idx + 1}` : `후열 ${idx - 1}`} · {m.role}</div>
                            <div className="text-xs font-black truncate">{m.name} ({getGeneralDisplayTier(g.grade, g.step, g.transcendLv).code})</div>
                            <div className="text-[9px] text-[#a89880] truncate">{m.tags.map((t) => `#${t}`).join(' ')}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#2f261e]">
                    <span className="text-[11px] font-bold text-[#d4af37]">파티 시너지:</span>
                    {partySynergies.filter((s) => s.tier >= 2).map((s) => (
                      <span key={s.tag} className="text-[11px] px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/70 text-emerald-200 font-bold">
                        #{s.tag} ({s.count}명) — {s.desc}
                      </span>
                    ))}
                    {partySynergies.filter((s) => s.tier >= 2).length === 0 && <span className="text-[11px] text-[#a89880]">같은 태그 2명 이상 편성 시 활성</span>}
                  </div>
                </div>

                {/* 장수 목록 / 도감 */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141210] border border-[#3a2e22] rounded-xl p-2.5">
                  <div className="flex gap-1.5">
                    <button onClick={() => setGenViewMode('owned')} className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${genViewMode === 'owned' ? 'bg-[#991b1b] text-white' : 'bg-[#231d17] text-[#a89880]'}`}>보유 ({store.generals.length})</button>
                    <button onClick={() => setGenViewMode('codex')} className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${genViewMode === 'codex' ? 'bg-[#d4af37] text-black' : 'bg-[#231d17] text-[#a89880]'}`}>전체 도감 (120)</button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', '수호', '맹장', '기습', '책사', '지원', '변칙'] as const).map((r) => (
                      <button key={r} onClick={() => setGenRoleFilter(r)} className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${genRoleFilter === r ? 'bg-[#d4af37]/30 text-[#facc15] border border-[#d4af37]' : 'bg-[#0e0c0a] text-[#a89880]'}`}>
                        {r === 'all' ? '전체' : r}
                      </button>
                    ))}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-[#a89880]" />
                      <input value={genSearch} onChange={(e) => setGenSearch(e.target.value)} placeholder="장수 검색..." className="bg-[#0e0c0a] border border-[#4a3b2c] rounded pl-7 pr-2 py-1 text-xs w-28" />
                    </div>
                  </div>
                </div>

                {genViewMode === 'codex' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[460px] overflow-y-auto pr-1">
                    {filteredCodexGens.map((m) => {
                      const ownedGen = ownedByMaster[m.id];
                      return (
                        <div key={m.id} className={`p-2 rounded-xl border flex flex-col items-center text-center gap-1.5 ${ownedGen ? 'bg-[#1c1713] border-[#d4af37]/70' : 'bg-[#0e0c0a] border-stone-800 opacity-55 grayscale'}`}>
                          <GeneralPortrait src={m.image} name={m.name} hanja={m.hanja} grade={ownedGen ? ownedGen.grade : 'N'} role={m.role} className="w-14 h-14" />
                          <div className="text-xs font-black truncate w-full">{m.name}</div>
                          <div className="text-[10px] text-[#d4af37]">{ownedGen ? `${ownedGen.grade} 보유` : '미보유'} · {m.role}</div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2 content-start max-h-[440px] overflow-y-auto pr-1">
                      {filteredOwnedGens.map((g) => {
                        const m = GENERAL_MAP[g.masterId];
                        if (!m) return null;
                        const inParty = store.partyUids.includes(g.uid);
                        return (
                          <button key={g.uid} onClick={() => { setSelectedGenUid(g.uid); if (isMobile) setMobileGenSheetOpen(true); }} className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${selectedGen.uid === g.uid ? 'bg-[#231c15] border-[#d4af37]' : 'bg-[#141210] border-[#3a2e22]'}`}>
                            <GeneralPortrait src={m.image} name={m.name} hanja={m.hanja} grade={g.grade} role={m.role} className="w-12 h-12" />
                            <div className="min-w-0">
                              <div className="text-xs font-black truncate">{m.name}</div>
                              {(() => { const dt = getGeneralDisplayTier(g.grade, g.step, g.transcendLv); return <div className="text-[11px] text-[#d4af37]">{dt.isTranscend ? dt.label : dt.code} · {dt.step}/3</div>; })()}
                              <div className="text-[10px] text-[#a89880]">{inParty ? '출전' : '대기'} · 조각 {g.shards}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {(!isMobile || mobileGenSheetOpen) && (
                    <div className={isMobile ? 'fixed inset-0 bg-black/80 z-50 flex items-end justify-center p-2' : 'lg:col-span-5'}>
                    <div className={isMobile ? 'bg-[#141210] border-2 border-[#d4af37] rounded-2xl p-4 w-full max-h-[85dvh] overflow-y-auto space-y-3.5' : 'bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3.5'}>
                      {isMobile && (
                        <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
                          <span className="text-xs font-black text-[#facc15]">장수 상세 · 육성</span>
                          <button onClick={() => setMobileGenSheetOpen(false)} className="px-2.5 py-1 rounded bg-[#231d17] text-xs font-bold cursor-pointer">닫기</button>
                        </div>
                      )}
                      {(() => {
                        const m = GENERAL_MAP[selectedGen.masterId];
                        if (!m) return null;
                        const gIdx = GENERAL_GRADES.indexOf(selectedGen.grade);
                        const nextGrade = GENERAL_GRADES[gIdx + 1];
                        const stepCost = selectedGen.step < 3 ? STEP_COSTS[gIdx][selectedGen.step as 1 | 2] : null;
                        const promCost = gIdx < GENERAL_GRADES.length - 1 ? GENERAL_PROMOTE_COSTS[gIdx] : null;
                        const genTrCost = selectedGen.grade === 'MR' && selectedGen.step >= 3 ? getGeneralTranscendCost(selectedGen.transcendLv) : null;
                        const genDisp = getGeneralDisplayTier(selectedGen.grade, selectedGen.step, selectedGen.transcendLv);
                        const inParty = store.partyUids.includes(selectedGen.uid);
                        return (
                          <>
                            <div className="flex items-center gap-3">
                              <GeneralPortrait src={m.image} name={m.name} hanja={m.hanja} grade={selectedGen.grade} role={m.role} className="w-16 h-16" />
                              <div>
                                <span className={`text-[11px] px-2 py-0.5 rounded border font-bold ${genDisp.style ?? GRADE_STYLE[selectedGen.grade]}`}>
                                  {genDisp.isTranscend ? `${genDisp.label} · ${genDisp.step}단계` : `${GENERAL_GRADE_LABEL[selectedGen.grade] ?? selectedGen.grade} · ${selectedGen.step}단계`}
                                </span>
                                <h2 className="text-lg font-black mt-0.5">{m.name} <span className="text-xs text-[#a89880]">({m.role})</span></h2>
                                <p className="text-xs text-[#d4af37]">비기: {m.skill.name}</p>
                                {(selectedGen.lrBranchId || selectedGen.mrBranchId) && (
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {selectedGen.lrBranchId && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-400/70 text-cyan-200 font-bold">
                                        LR: {LR_TRANSCEND_BRANCHES.find((b) => b.id === selectedGen.lrBranchId)?.name ?? selectedGen.lrBranchId}
                                      </span>
                                    )}
                                    {selectedGen.mrBranchId && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950 border border-yellow-300/80 text-yellow-200 font-bold">
                                        MR: {MR_TRANSCEND_BRANCHES.find((b) => b.id === selectedGen.mrBranchId)?.name ?? selectedGen.mrBranchId}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => store.togglePartyMember(selectedGen.uid)} className="flex-1 py-2 rounded bg-[#231d17] border border-[#4a3b2c] text-xs font-bold cursor-pointer">
                                {inParty ? '출전 해제' : '파티 편성'}
                              </button>
                              {stepCost ? (
                                <button onClick={() => store.doUpgradeGeneralStep(selectedGen.uid)} className="flex-1 py-2 rounded bg-sky-800 text-white text-xs font-bold cursor-pointer">
                                  {selectedGen.step + 1}단계 강화 (강화석 {stepCost.enhanceStone})
                                </button>
                              ) : promCost ? (
                                <button
                                  onClick={() => {
                                    if (nextGrade === 'SR' || nextGrade === 'UR' || nextGrade === 'LR' || nextGrade === 'MR') setBranchModalUid(selectedGen.uid);
                                    else store.doPromoteGeneral(selectedGen.uid);
                                  }}
                                  className="flex-1 py-2 rounded bg-[#991b1b] text-white text-xs font-bold cursor-pointer"
                                >
                                  {GENERAL_GRADE_LABEL[nextGrade] ?? nextGrade} 승급 (조각 {promCost.shards} · 승급석 {promCost.promoteStone})
                                </button>
                              ) : genTrCost ? (
                                <button
                                  onClick={() => store.doTranscendGeneral(selectedGen.uid)}
                                  className="flex-1 py-2 rounded bg-gradient-to-r from-fuchsia-700 to-amber-600 hover:brightness-110 border border-yellow-200 text-white text-xs font-black cursor-pointer"
                                >
                                  ✨ {genTrCost.nextLabel} {genTrCost.nextStep}단 {genTrCost.isGradeBreak ? `돌파 (조각 ${genTrCost.shards} · 승급석 ${genTrCost.promoteStone})` : `강화 (강화석 ${genTrCost.enhanceStone})`}
                                </button>
                              ) : selectedGen.shards > 0 ? (
                                <button onClick={() => store.doConvertOverflowShards(selectedGen.uid)} className="flex-1 py-2 rounded bg-rose-800 text-white text-xs font-bold cursor-pointer">
                                  초과 조각 → 만능
                                </button>
                              ) : (
                                <span className="flex-1 py-2 text-center text-xs text-yellow-300 font-black">창세(GR) 완성</span>
                              )}
                            </div>
                            {/* 장수 전용 신물 제작 · 강화 */}
                            {(() => {
                              const exLv = selectedGen.exclusiveLv ?? 0;
                              const exMeta = getExclusiveRelicEffect(m, Math.max(1, exLv));
                              const exCost = getExclusiveUpgradeCost(exLv);
                              return (
                                <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/50 space-y-1.5 text-xs">
                                  <div className="flex items-center justify-between">
                                    <span className="font-black text-amber-300">✨ 전용 신물 · {exMeta.name}</span>
                                    <span className="text-[11px] font-bold text-amber-200">{exLv > 0 ? `Lv.${exLv}/${EXCLUSIVE_RELIC_MAX_LV}` : '미제작'}</span>
                                  </div>
                                  <p className="text-[11px] text-[#e8dcc4]">
                                    {exLv > 0
                                      ? `비기 배율 +${exMeta.skillMultPct}% · 비기 후 분노 +${exMeta.furyRefund} · ${exMeta.roleBonusLabel}`
                                      : `제작 시 비기 배율 +12% · 분노 환급 +5 · ${exMeta.roleBonusLabel}`}
                                  </p>
                                  <button
                                    disabled={exLv >= EXCLUSIVE_RELIC_MAX_LV}
                                    onClick={() => store.doUpgradeExclusiveRelic(selectedGen.uid)}
                                    className="w-full py-1.5 rounded bg-amber-700 hover:bg-amber-600 disabled:bg-stone-800 disabled:text-stone-500 text-white text-[11px] font-black cursor-pointer"
                                  >
                                    {exLv >= EXCLUSIVE_RELIC_MAX_LV
                                      ? '전용 신물 최고 단계 완성 (Lv.5)'
                                      : `${exLv === 0 ? '신물 제작' : `Lv.${exLv + 1} 강화`} (${exCost.gold.toLocaleString()}G · 목${exCost.wood} · 철${exCost.iron})`}
                                  </button>
                                </div>
                              );
                            })()}
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              {(['weapon', 'armor', 'horse', 'treasure'] as const).map((slot) => {
                                const iUid = selectedGen.equippedItems[slot];
                                const it = iUid ? store.items.find((x) => x.uid === iUid) : null;
                                const im = it ? ITEM_MAP[it.masterId] : null;
                                return (
                                  <div key={slot} className="p-2 rounded bg-[#0e0c0a] border border-[#2f261e] flex items-center gap-2">
                                    {it && im ? (
                                      <ItemIcon src={im.image} name={im.name} grade={it.grade} setId={im.setId} className="w-8 h-8" />
                                    ) : (
                                      <div className="w-8 h-8 rounded border border-dashed border-stone-700 flex items-center justify-center text-[10px] text-stone-600">{SLOT_KR[slot]}</div>
                                    )}
                                    <div className="min-w-0">
                                      <div className="text-[10px] text-[#a89880]">{SLOT_KR[slot]}</div>
                                      <div className="font-bold truncate">{im ? im.name : '미착용'}</div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                    </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {rosterSubView === 'forge' && (
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-[#241810] via-[#17120e] to-[#0f0d0c] border-2 border-amber-500/80 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <span className="text-xs font-black text-amber-300">영지 자원(목재 · 철광 · 금화) 소비처 · 완전 랜덤 장비 주조</span>
                      <h2 className="text-xl font-black text-white">🔨 신장 대장간 — 장비 랜덤 주조 & 10연차</h2>
                      <p className="text-xs text-[#c8bba4]">
                        보유 자원: 금화 <strong className="text-amber-300">{store.resources.gold.toLocaleString()}G</strong> · 목재 <strong className="text-lime-300">{store.resources.wood.toLocaleString()}</strong> · 철광 <strong className="text-slate-200">{store.resources.iron.toLocaleString()}</strong> (관직·대장간이 높을수록 신화~천신 및 ★황금 부옵션 확률 상승!)
                      </p>
                    </div>
                    <div className="bg-[#0e0c0a] border border-[#4a3b2c] rounded-xl px-4 py-2.5 text-right min-w-[180px]">
                      <div className="text-[11px] text-[#a89880]">신화~천신 확정 천장</div>
                      <div className="text-lg font-black text-amber-300">{store.forgePity ?? 0} / {FORGE_PITY_LIMIT}</div>
                      <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden mt-1">
                        <div className="h-full bg-gradient-to-r from-amber-500 to-rose-500" style={{ width: `${Math.min(100, Math.round(((store.forgePity ?? 0) / FORGE_PITY_LIMIT) * 100))}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => store.forgeRandomItems(1)}
                      className="py-4 px-5 rounded-xl bg-[#231b14] hover:bg-[#31251b] border border-amber-500/70 flex items-center justify-between cursor-pointer"
                    >
                      <div className="text-left">
                        <div className="text-base font-black text-[#f3e5c8]">1회 랜덤 주조</div>
                        <div className="text-xs text-[#a89880]">전체 장비 중 완전 랜덤 1개 (희귀 ~ 천신)</div>
                      </div>
                      <div className="text-right text-xs font-black text-amber-300">
                        <div>{FORGE_COST_ONE.gold.toLocaleString()}G</div>
                        <div className="text-lime-300 text-[11px]">목{FORGE_COST_ONE.wood} · 철{FORGE_COST_ONE.iron}</div>
                      </div>
                    </button>
                    <button
                      onClick={() => store.forgeRandomItems(10)}
                      className="py-4 px-5 rounded-xl bg-gradient-to-r from-[#991b1b] to-amber-700 hover:brightness-110 border-2 border-[#facc15] flex items-center justify-between cursor-pointer shadow-lg"
                    >
                      <div className="text-left">
                        <div className="text-base font-black text-white">10회 연속 주조 (10% 할인)</div>
                        <div className="text-xs text-amber-100">완전 랜덤 10개 · 영웅 이상 1개 확정</div>
                      </div>
                      <div className="text-right text-xs font-black text-[#facc15]">
                        <div>{FORGE_COST_TEN.gold.toLocaleString()}G</div>
                        <div className="text-lime-200 text-[11px]">목{FORGE_COST_TEN.wood} · 철{FORGE_COST_TEN.iron}</div>
                      </div>
                    </button>
                  </div>
                </div>

                {store.lastForgedItems && store.lastForgedItems.length > 0 && (
                  <div className="bg-[#141210] border-2 border-amber-500/70 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-[#facc15]">주조 결과 ({store.lastForgedItems.length}개 획득 — 도감 자동 등록)</h3>
                      <div className="flex gap-2">
                        <button onClick={() => setRosterSubView('items')} className="px-2.5 py-1 rounded bg-amber-700 text-white text-xs font-bold cursor-pointer">
                          장비함으로 이동
                        </button>
                        <button onClick={store.clearForgedResults} className="text-xs text-[#a89880] hover:text-white cursor-pointer">닫기</button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                      {store.lastForgedItems.map((it) => {
                        const im = ITEM_MAP[it.masterId];
                        if (!im) return null;
                        return (
                          <div key={it.uid} className={`p-2.5 rounded-xl border flex flex-col gap-1.5 ${GRADE_STYLE[it.grade]}`}>
                            <div className="flex items-center gap-2">
                              <ItemIcon src={im.image} name={im.name} grade={it.grade} setId={im.setId} className="w-10 h-10" />
                              <div className="min-w-0">
                                <div className="text-[10px] font-black">{ITEM_GRADE_LABEL[it.grade] ?? it.grade}</div>
                                <div className="text-xs font-black truncate">{im.name}</div>
                                <div className="text-[10px] opacity-80">[{SET_KR[im.setId]}]</div>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {it.substats.map((s, idx) => (
                                <span key={idx} className={`text-[10px] px-1 rounded ${s.tier === 'gold' ? 'bg-amber-500/30 text-amber-200 font-bold' : 'bg-black/40'}`}>
                                  {s.tier === 'gold' ? '★' : ''}{STAT_KR[s.stat]}+{s.value}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {rosterSubView === 'items' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141210] border border-[#3a2e22] rounded-xl p-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'unequipped', 'equipped'] as const).map((f) => (
                      <button key={f} onClick={() => setItemEquipFilter(f)} className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${itemEquipFilter === f ? 'bg-emerald-700 text-white' : 'bg-[#0e0c0a] text-[#a89880]'}`}>
                        {f === 'all' ? '전체' : f === 'unequipped' ? '미장착' : '장착 중'}
                      </button>
                    ))}
                    {(['all', 'weapon', 'armor', 'horse', 'treasure'] as const).map((sl) => (
                      <button key={sl} onClick={() => setItemSlotFilter(sl)} className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${itemSlotFilter === sl ? 'bg-[#991b1b] text-white' : 'bg-[#0e0c0a] text-[#a89880]'}`}>
                        {sl === 'all' ? '전부위' : SLOT_KR[sl]}
                      </button>
                    ))}
                    <select value={itemSetFilter} onChange={(e) => setItemSetFilter(e.target.value as 'all' | SetId)} className="bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1 text-[11px]">
                      <option value="all">8대 세트</option>
                      {(Object.keys(SET_KR) as SetId[]).map((sid) => <option key={sid} value={sid}>{SET_KR[sid]}</option>)}
                    </select>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button onClick={store.autoEquipParty} className="px-3 py-1 rounded bg-amber-700 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer">⚡ 최적 장비 자동 장착</button>
                    <button onClick={store.doFullAutoEquipUpgrade} className="px-3 py-1 rounded bg-gradient-to-r from-rose-700 to-amber-700 hover:brightness-110 border border-[#facc15]/80 text-white text-xs font-black cursor-pointer">🔥 풀오토 강화·승급·분해</button>
                    <button onClick={() => store.doDismantleByMaxGrade('COMMON')} className="px-2 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-[11px] font-bold cursor-pointer">일반 분해</button>
                    <button onClick={() => store.doDismantleByMaxGrade('RARE')} className="px-2 py-1 rounded bg-[#231d17] border border-sky-700/70 text-sky-200 text-[11px] font-bold cursor-pointer">희귀↓ 분해</button>
                    <button onClick={() => store.doDismantleByMaxGrade('EPIC')} className="px-2 py-1 rounded bg-[#231d17] border border-purple-700/70 text-purple-200 text-[11px] font-bold cursor-pointer">영웅↓ 분해</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[480px] overflow-y-auto pr-1 content-start">
                    {filteredItems.map((it) => {
                      const m = ITEM_MAP[it.masterId];
                      const wearerGen = it.equippedGeneralUid ? genByUid[it.equippedGeneralUid] : undefined;
                      const wearerName = wearerGen ? GENERAL_MAP[wearerGen.masterId]?.name : undefined;
                      const iDisp = getItemDisplayTier(it.grade, it.step, it.transcendLv);
                      return (
                        <button key={it.uid} onClick={() => { setSelectedItemUid(it.uid); if (isMobile) setMobileItemSheetOpen(true); }} className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 cursor-pointer ${selectedItem?.uid === it.uid ? 'ring-2 ring-[#d4af37]' : ''} ${iDisp.style ?? GRADE_STYLE[it.grade]}`}>
                          <ItemIcon src={m.image} name={m.name} grade={it.grade} setId={m.setId} className="w-11 h-11" />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-center gap-1 text-xs font-black">
                              <span className="truncate">{iDisp.isTranscend ? `[${iDisp.label}] ` : ''}{m.name} ({iDisp.step}/3)</span>
                              {wearerName ? <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-700 text-white shrink-0">착용:{wearerName}</span> : <span className="text-[10px] text-stone-400">미장착</span>}
                            </div>
                            <div className="text-[10px] opacity-80 truncate">[{SET_KR[m.setId]}] {m.uniqueEffect.desc}</div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {it.substats.map((s, idx) => (
                                <span key={idx} className={`text-[10px] px-1 rounded ${s.tier === 'gold' ? 'bg-amber-500/30 text-amber-200 font-bold' : 'bg-black/40'}`}>
                                  {s.tier === 'gold' ? '★' : ''}{STAT_KR[s.stat]}+{s.value}
                                </span>
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {selectedItem && (!isMobile || mobileItemSheetOpen) && (
                    <div className={isMobile ? 'fixed inset-0 bg-black/80 z-50 flex items-end justify-center p-2' : 'lg:col-span-5'}>
                    <div className={isMobile ? 'bg-[#141210] border-2 border-[#d4af37] rounded-2xl p-4 w-full max-h-[85dvh] overflow-y-auto space-y-3.5' : 'bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3.5'}>
                      {isMobile && (
                        <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
                          <span className="text-xs font-black text-[#facc15]">장비 상세 · 강화 · 재련</span>
                          <button onClick={() => setMobileItemSheetOpen(false)} className="px-2.5 py-1 rounded bg-[#231d17] text-xs font-bold cursor-pointer">닫기</button>
                        </div>
                      )}
                      {(() => {
                        const im = ITEM_MAP[selectedItem.masterId];
                        const iIdx = ITEM_GRADES.indexOf(selectedItem.grade);
                        const nextItemGrade = ITEM_GRADES[iIdx + 1];
                        const iPromCost = iIdx < ITEM_GRADES.length - 1 ? ITEM_PROMOTE_COSTS[iIdx] : null;
                        const itemTrCost = selectedItem.grade === 'CELESTIAL' && selectedItem.step >= 3
                          ? getItemTranscendCost(selectedItem.transcendLv, Math.min(48, store.citadel.forgeLv * 6))
                          : null;
                        const itemDisp = getItemDisplayTier(selectedItem.grade, selectedItem.step, selectedItem.transcendLv);
                        return (
                          <>
                            <div className="flex items-center gap-3">
                              <ItemIcon src={im.image} name={im.name} grade={selectedItem.grade} setId={im.setId} className="w-16 h-16" />
                              <div>
                                <span className={`text-[11px] px-2 py-0.5 rounded border font-bold ${itemDisp.style ?? GRADE_STYLE[selectedItem.grade]}`}>
                                  {SET_KR[im.setId]} · {itemDisp.isTranscend ? itemDisp.label : (ITEM_GRADE_LABEL[selectedItem.grade] ?? selectedItem.grade)} · {itemDisp.step}단계
                                </span>
                                <h2 className="text-lg font-black mt-0.5">{im.name}</h2>
                                <p className="text-xs text-[#a89880]">{im.uniqueEffect.desc}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {selectedItem.step < 3 ? (
                                <button onClick={() => store.doUpgradeItemStep(selectedItem.uid)} className="flex-1 py-2 rounded bg-sky-800 text-white text-xs font-bold cursor-pointer">
                                  {selectedItem.step + 1}단계 강화 (대장간 -{Math.min(48, store.citadel.forgeLv * 6)}%)
                                </button>
                              ) : iPromCost && nextItemGrade ? (
                                <button onClick={() => store.doPromoteItem(selectedItem.uid)} className="flex-1 py-2 rounded bg-[#991b1b] text-white text-xs font-bold cursor-pointer">
                                  {ITEM_GRADE_LABEL[nextItemGrade] ?? nextItemGrade} 승급 (재료 {iPromCost.fodderCount} · 승급석 {iPromCost.promoteStone})
                                </button>
                              ) : itemTrCost ? (
                                <button
                                  onClick={() => store.doTranscendItem(selectedItem.uid)}
                                  className="flex-1 py-2 rounded bg-gradient-to-r from-fuchsia-700 to-amber-600 hover:brightness-110 border border-yellow-200 text-white text-xs font-black cursor-pointer"
                                >
                                  ✨ {itemTrCost.nextLabel} {itemTrCost.nextStep}단 {itemTrCost.isGradeBreak ? `돌파 (재료 ${itemTrCost.fodderCount} · 승급석 ${itemTrCost.promoteStone})` : `강화 (강화석 ${itemTrCost.enhanceStone})`}
                                </button>
                              ) : (
                                <span className="flex-1 py-2 text-center text-xs text-yellow-300 font-black">창세(MAX) 완성</span>
                              )}
                              {selectedItem.equippedGeneralUid && (
                                <button onClick={() => store.unequipItem(selectedItem.uid)} className="px-3 py-2 rounded bg-[#231d17] border border-[#4a3b2c] text-xs font-bold cursor-pointer">
                                  해제
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {store.partyUids.map((uid) => {
                                const g = store.generals.find((x) => x.uid === uid);
                                if (!g) return null;
                                return (
                                  <button key={g.uid} onClick={() => store.doEquipItem(g.uid, selectedItem.uid)} className={`px-2.5 py-1 rounded border text-xs font-bold cursor-pointer ${selectedItem.equippedGeneralUid === g.uid ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#231d17] border-[#4a3b2c]'}`}>
                                    {GENERAL_MAP[g.masterId]?.name}
                                  </button>
                                );
                              })}
                            </div>
                            {selectedItem.substats.length > 0 && (
                              <div className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] space-y-1.5">
                                <p className="text-xs font-bold text-amber-300">🎲 부옵션 재련 · 리롤 (재련석 2 + 1,500G)</p>
                                <div className="space-y-1">
                                  {selectedItem.substats.map((sub, sIdx) => (
                                    <div key={sIdx} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#181410] border border-[#2f261e] text-xs">
                                      <span className={sub.tier === 'gold' ? 'text-amber-300 font-black' : 'text-[#e8dcc4]'}>
                                        {sub.tier === 'gold' ? '★황금 ' : ''}{STAT_KR[sub.stat]} +{sub.value}
                                      </span>
                                      <button
                                        onClick={() => store.doRerollSubstat(selectedItem.uid, sIdx)}
                                        className="px-2 py-0.5 rounded bg-amber-800 hover:bg-amber-700 text-white text-[10px] font-black cursor-pointer"
                                      >
                                        재련
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            {selectedItem.substats.length > 0 && (
                              <div className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] space-y-2">
                                <p className="text-xs font-bold text-emerald-400">옵션 이식 (재련석 3 + 3,000G)</p>
                                <select value={donorItemUid} onChange={(e) => setDonorItemUid(e.target.value)} className="w-full bg-[#1a1612] border border-[#4a3b2c] rounded px-2 py-1.5 text-xs">
                                  <option value="">미장착 재료 장비 선택</option>
                                  {store.items.filter((i) => i.uid !== selectedItem.uid && !i.equippedGeneralUid && i.substats.length > 0).map((i) => (
                                    <option key={i.uid} value={i.uid}>{ITEM_MAP[i.masterId].name} — {STAT_KR[i.substats[0].stat]} +{i.substats[0].value}</option>
                                  ))}
                                </select>
                                <button disabled={!donorItemUid} onClick={() => { store.doTransplant(selectedItem.uid, donorItemUid, 0, 0); setDonorItemUid(''); }} className="w-full py-1.5 rounded bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold cursor-pointer">
                                  1번 옵션 이식
                                </button>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. 사내 랭킹 / AI 솔로 리그 탭 */}
        {store.activeTab === 'social' && (
          <div className="space-y-4">
            <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 border ${isSoloMode ? 'bg-[#1a1118] border-pink-500/50' : 'bg-[#141210] border-[#3a2e22]'}`}>
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className={`px-2 py-0.5 rounded font-black ${isSoloMode ? 'bg-pink-700 text-white' : 'bg-[#991b1b] text-white'}`}>
                  {isSoloMode ? `🤖 AI 솔로 리그 (성장 Lv.${store.soloAiGrowthTick ?? 0} · 무제한)` : '👥 사내 멀티 실서버'}
                </span>
                <span className={`px-2 py-0.5 rounded border font-black ${officeMeta.badgeColor}`}>{officeMeta.title}</span>
                <span className="font-black text-[#facc15]">비무 {activePvpPoints}점 ({activePvpWins}승 {activePvpLosses}패)</span>
                <span className="text-emerald-400 font-bold">전투력 {powerBreakdown.total.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-1.5">
                {isSoloMode ? (
                  <button
                    onClick={store.advanceSoloAiLeague}
                    className="px-3 py-1.5 rounded-lg bg-pink-900/70 hover:bg-pink-800 border border-pink-400/60 text-pink-100 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> AI 턴 진행 (라이벌 성장)
                  </button>
                ) : (
                  <button
                    onClick={() => void store.syncMyProfileToServer().then(() => store.refreshServerLeaderboard())}
                    className="px-3 py-1.5 rounded-lg bg-[#231d17] hover:bg-[#32291f] border border-[#d4af37]/60 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> 실서버 순위 새로고침
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 space-y-4">
                <div className={`bg-[#141210] border-2 rounded-xl p-4 space-y-3 ${isSoloMode ? 'border-pink-500/60' : 'border-[#d4af37]/70'}`}>
                  <h2 className="text-sm font-black text-[#facc15] flex items-center gap-1.5">
                    <Crown className="w-4 h-4" />
                    {isSoloMode ? `AI 솔로 비무 랭킹 · 여자 아이돌 ${activeSoloAiCount}명 (실시간 연속 성장 · 미접속 최대 8시간 누적)` : '실서버 사내 비무 랭킹 (전투력 내역 비교 가능)'}
                  </h2>
                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                    {pvpRankingList.map((p, idx) => {
                      const isMe = p.id === myProfileId;
                      const pOffice = getOfficeMeta(p.officeRank ?? 0);
                      return (
                        <div key={p.id} className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${isMe ? 'bg-amber-950/30 border-amber-500/70' : 'bg-[#0e0c0a] border-[#2f261e]'}`}>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-sm font-black">
                              <span className={idx === 0 ? 'text-amber-300' : 'text-[#a89880]'}>{idx === 0 ? '👑 1위' : `${idx + 1}위`}</span>
                              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${pOffice.badgeColor}`}>{pOffice.title}</span>
                              <span className="truncate">{p.nickname}</span>
                              {p.styleTag && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-pink-950/60 border border-pink-500/40 text-pink-200 font-bold">
                                  {p.styleTag}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#a89880] mt-0.5">
                              비무 {p.pvpPoints}점 · 전투력 {p.power.toLocaleString()} · 탑 {p.towerFloor}층
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {p.powerBreakdown && (
                              <button
                                onClick={() => setPowerModalTarget({ nickname: p.nickname, breakdown: p.powerBreakdown! })}
                                className="px-2.5 py-1.5 rounded-lg bg-[#231d17] border border-[#4a3b2c] text-[11px] font-bold cursor-pointer"
                              >
                                내역 비교
                              </button>
                            )}
                            {!isMe && (
                              <button onClick={() => store.startPvpBattle(p)} className={`px-3 py-1.5 rounded-lg text-white text-xs font-black cursor-pointer ${isSoloMode ? 'bg-pink-700 hover:bg-pink-600' : 'bg-[#991b1b] hover:bg-rose-700'}`}>
                                도전
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-[#d4af37] flex items-center gap-1.5">
                      <ArrowLeftRight className="w-4 h-4" />
                      {isSoloMode
                        ? `8대 권역 직접 땅따먹기 (내 영토 ${myGovernorRegionIds.length}/8 · 권역당 공/체/방 +${TERRITORY_STAT_PCT_PER_REGION}% · 영지 생산 +30% · AI는 성장속도 +12%)`
                        : '8대 권역 태수(점령자) 쟁탈전'}
                    </h3>
                    {isSoloMode && (
                      <button
                        onClick={store.resetSoloRegionOwners}
                        className="px-2 py-0.5 rounded bg-[#231d17] border border-[#4a3b2c] text-[10px] font-bold text-[#c8bba4] hover:text-white cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" /> 영토 초기화
                      </button>
                    )}
                  </div>
                  {isSoloMode && (
                    <p className="text-[11px] text-[#a89880]">
                      각 권역을 클릭하면 현재 수비 중인 아이돌 라이벌의 5인 덱과 공성전을 치르고, 승리 시 즉시 영토를 빼앗습니다!
                    </p>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {REGIONS.map((r) => {
                      const gov = regionGovernors[r.id];
                      return (
                        <button
                          key={r.id}
                          onClick={() => {
                            if (isSoloMode) {
                              store.startSoloSiegeBattle(r.id);
                            } else {
                              setMapRegionFilter(r.id);
                              setMapSubView('world');
                              store.setActiveTab('map');
                            }
                          }}
                          className={`p-2.5 rounded-lg border text-left space-y-1 cursor-pointer transition ${
                            isSoloMode && gov?.isMe
                              ? 'bg-amber-950/35 border-amber-500/70'
                              : 'bg-[#0e0c0a] hover:bg-[#1f1a15] border-[#2f261e] hover:border-pink-500/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-xs font-black">
                            <span className="flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.accentColor }} />
                              <span>{r.shortName}</span>
                            </span>
                            {isSoloMode && (
                              <span className={`text-[9px] px-1 rounded font-black ${gov?.isMe ? 'bg-amber-600/80 text-white' : 'bg-pink-900/80 text-pink-200'}`}>
                                {gov?.isMe ? '내 영토' : '공성'}
                              </span>
                            )}
                          </div>
                          {gov ? (
                            <>
                              <div className={`text-xs font-bold truncate ${gov.isMe ? 'text-amber-300' : 'text-[#f3e5c8]'}`}>👑 {gov.nickname}</div>
                              <div className="text-[10px] text-[#a89880]">
                                {isSoloMode
                                  ? `전투력 ${(gov.power ?? 0).toLocaleString()}`
                                  : `위험도 ${gov.risk} · ${gov.rounds}R`}
                              </div>
                            </>
                          ) : (
                            <div className="text-[11px] text-stone-500">공석</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-4">
                <div className="bg-[#141210] border-2 border-[#991b1b] rounded-xl p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="text-xs text-rose-400 font-bold">{isSoloMode ? 'AI 리그 협동 · 딜량 랭킹' : '실서버 협동 · 딜량 랭킹'}</span>
                      <h2 className="text-base font-black">{activeRaidStage}단계 {isSoloMode ? '솔로 레이드 보스' : '사내 레이드 보스'}</h2>
                    </div>
                    <button onClick={store.startRaidBattle} className="px-3.5 py-2 rounded-lg bg-[#991b1b] text-white text-xs font-black border border-[#d4af37] cursor-pointer">레이드 도전</button>
                  </div>
                  <div className="w-full h-3 bg-stone-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-rose-600 to-amber-500" style={{ width: `${raidHpPercent}%` }} />
                  </div>
                  <div className="space-y-1 pt-2 border-t border-[#2f261e]">
                    {activeRaidEntries.slice(0, 5).map((e, i) => (
                      <div key={e.userId} className="flex justify-between text-xs">
                        <span>{i + 1}위 {e.nickname}</span>
                        <span className="font-bold text-amber-300">{e.maxDamage.toLocaleString()} 딜</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2.5">
                  <h3 className="text-sm font-black text-[#d4af37]">{isSoloMode ? 'AI 리그 실시간 전광판' : '사내 실시간 전광판'}</h3>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {activeFeed.map((f) => (
                      <div key={f.id} className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] space-y-1.5">
                        <p className="text-xs leading-relaxed">{f.text}</p>
                        <div className="flex gap-2">
                          <button onClick={() => store.reactFeed(f.id, 'clap')} className="px-2 py-0.5 rounded bg-[#231d17] text-[11px] cursor-pointer">👏 {f.clap}</button>
                          <button onClick={() => store.reactFeed(f.id, 'jealous')} className="px-2 py-0.5 rounded bg-[#231d17] text-[11px] cursor-pointer">😡 {f.jealous}</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 전투력 내역서 모달 (6대 성장 축 분석 & 동료 비교) */}
      {powerModalTarget && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-2xl p-5 max-w-lg w-full space-y-4">
            <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
              <div>
                <h3 className="text-base font-black text-[#facc15]">{powerModalTarget.nickname} — 전투력 내역서</h3>
                <p className="text-xs text-[#a89880]">총 전투력: <strong className="text-white">{powerModalTarget.breakdown.total.toLocaleString()}</strong></p>
              </div>
              <button onClick={() => setPowerModalTarget(null)} className="text-xs px-2.5 py-1 rounded bg-[#231d17] cursor-pointer">닫기</button>
            </div>
            {powerModalTarget.profile && (() => {
              const prof = powerModalTarget.profile!;
              const vs = (store.soloVsRecord ?? {})[prof.id] ?? { wins: 0, losses: 0 };
              const totalGames = vs.wins + vs.losses;
              const winPct = totalGames > 0 ? Math.round((vs.wins / totalGames) * 100) : 0;
              const ownedRegs = isSoloMode ? REGIONS.filter((r) => soloOwners[r.id] === prof.id) : [];
              return (
                <div className="p-3 rounded-xl bg-[#0e0c0a] border border-pink-500/40 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-black text-pink-300">상대 전적: </span>
                      <span className="font-bold text-white">{vs.wins}승 {vs.losses}패{totalGames > 0 ? ` (승률 ${winPct}%)` : ''}</span>
                    </div>
                    <button
                      onClick={() => {
                        setPowerModalTarget(null);
                        store.startPvpBattle(prof);
                      }}
                      className="px-3 py-1 rounded bg-[#991b1b] hover:bg-rose-700 text-white text-[11px] font-black cursor-pointer"
                    >
                      ⚔️ 바로 비무 도전
                    </button>
                  </div>
                  {ownedRegs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-[#a89880]">점령 영토:</span>
                      {ownedRegs.map((reg) => (
                        <button
                          key={reg.id}
                          onClick={() => {
                            setPowerModalTarget(null);
                            store.startSoloSiegeBattle(reg.id);
                          }}
                          className="px-2 py-0.5 rounded bg-pink-950/70 border border-pink-500/60 text-pink-200 text-[10px] font-bold hover:bg-pink-900 cursor-pointer"
                        >
                          👑 {reg.shortName} (공성)
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="text-[11px] text-[#a89880] font-bold">5인 방어 덱 미리보기</div>
                    <div className="grid grid-cols-5 gap-1.5">
                      {prof.deck.slice(0, 5).map((u, idx) => {
                        const gm = GENERAL_MAP[u.masterId];
                        if (!gm) return null;
                        return (
                          <div key={idx} className="p-1 rounded bg-[#181410] border border-[#2f261e] flex flex-col items-center text-center gap-0.5">
                            <GeneralPortrait src={gm.image} name={gm.name} hanja={gm.hanja} grade={u.grade} role={gm.role} className="w-10 h-10" />
                            <div className="text-[10px] font-bold truncate w-full">{gm.name}</div>
                            {(() => { const dt = getGeneralDisplayTier(u.grade, u.step, u.transcendLv); return <div className="text-[9px] text-amber-300">{dt.code} · {dt.step}단</div>; })()}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
            <div className="space-y-2.5">
              {([
                { label: '1. 주력 5인 장수', val: powerModalTarget.breakdown.generals, myVal: powerBreakdown.generals, tab: 'roster' as GameTab, color: 'bg-sky-500' },
                { label: '2. 장비 & 보옥 각인', val: powerModalTarget.breakdown.equipmentAndGems, myVal: powerBreakdown.equipmentAndGems, tab: 'relics' as GameTab, color: 'bg-emerald-500' },
                { label: '3. 도감 & 역사 인연 내실', val: powerModalTarget.breakdown.codexAndBonds, myVal: powerBreakdown.codexAndBonds, tab: 'codex' as GameTab, color: 'bg-amber-500' },
                { label: '4. 천하 신기 (6대 유물)', val: powerModalTarget.breakdown.relics, myVal: powerBreakdown.relics, tab: 'relics' as GameTab, color: 'bg-purple-500' },
                { label: '5. 8대 영지 개발 & 성채', val: powerModalTarget.breakdown.territory ?? 0, myVal: powerBreakdown.territory, tab: 'map' as GameTab, color: 'bg-lime-500' },
                { label: '6. 관직 계급 & 본성 내정', val: powerModalTarget.breakdown.officeAndCitadel, myVal: powerBreakdown.officeAndCitadel, tab: 'relics' as GameTab, color: 'bg-rose-500' },
                { label: '7. 병법서 연구', val: powerModalTarget.breakdown.tactics, myVal: powerBreakdown.tactics, tab: 'codex' as GameTab, color: 'bg-cyan-500' },
              ]).map((row) => {
                const pct = powerModalTarget.breakdown.total > 0 ? Math.round((row.val / powerModalTarget.breakdown.total) * 100) : 0;
                const isComparing = powerModalTarget.nickname !== store.nickname;
                const diff = row.myVal - row.val;
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-[#f3e5c8]">{row.label}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-amber-300">{row.val.toLocaleString()} ({pct}%)</span>
                        {isComparing && (
                          <span className={`text-[10px] font-bold ${diff >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                            {diff >= 0 ? `나 +${diff.toLocaleString()}` : `나 ${diff.toLocaleString()}`}
                          </span>
                        )}
                        {!isComparing && (
                          <button
                            onClick={() => {
                              store.setActiveTab(row.tab);
                              setPowerModalTarget(null);
                            }}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-[#231d17] border border-[#4a3b2c] cursor-pointer"
                          >
                            올리기
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
                      <div className={`h-full ${row.color}`} style={{ width: `${Math.min(100, pct)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 해야 할 일 통합 알림 모달 */}
      {todoOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-2xl p-5 max-w-md w-full space-y-3 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
              <h3 className="text-base font-black text-[#facc15] flex items-center gap-1.5">
                <Bell className="w-4 h-4" /> 지금 할 수 있는 일 ({todoSummary.total}건)
              </h3>
              <button onClick={() => setTodoOpen(false)} className="text-xs px-2.5 py-1 rounded bg-[#231d17] cursor-pointer">닫기</button>
            </div>
            {todoSummary.entries.length === 0 ? (
              <p className="text-xs text-[#a89880] py-6 text-center">지금 바로 처리할 항목이 없습니다. 전투나 던전을 돌아 자원을 모아보세요!</p>
            ) : (
              <div className="space-y-2">
                {todoSummary.entries.map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => {
                      store.setActiveTab(entry.tab);
                      if (entry.tab === 'map' && (entry.subView === 'world' || entry.subView === 'territory' || entry.subView === 'dungeons')) {
                        setMapSubView(entry.subView);
                      }
                      if (entry.tab === 'roster' && (entry.subView === 'generals' || entry.subView === 'items')) {
                        setRosterSubView(entry.subView);
                      }
                      if (entry.regionId) {
                        setSelectedTerritoryRegion(entry.regionId);
                      }
                      setTodoOpen(false);
                    }}
                    className="w-full p-3 rounded-xl bg-[#0e0c0a] hover:bg-[#231d17] border border-[#3a2e22] hover:border-[#d4af37] flex items-center justify-between gap-2 text-left cursor-pointer transition"
                  >
                    <span className="text-xs font-bold text-[#f3e5c8]">{entry.label}</span>
                    <span className="min-w-[24px] h-[20px] px-1.5 rounded-full bg-rose-600 text-white text-[11px] font-black inline-flex items-center justify-center shrink-0">
                      {entry.count > 99 ? '99+' : entry.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 쉬운 가이드 모달 */}
      {guideOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-2xl p-5 max-w-2xl w-full space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
              <h3 className="text-lg font-black text-[#facc15]">중원 혼돈기 v9 — 영지 개발 · 전투력 총력전 가이드</h3>
              <button onClick={() => setGuideOpen(false)} className="text-xs px-2.5 py-1 rounded bg-[#231d17] cursor-pointer">닫기</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
              <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22]">
                <div className="font-black text-amber-300 mb-1">1. 모든 성장이 전투력으로 합산!</div>
                <p className="text-[#c8bba4]">상단 <strong>[전투력]</strong> 버튼을 누르면 내 전투력이 6개 축에서 얼마나 나오는지 한눈에 보이고, 동료와 비교해 부족한 곳을 바로 키울 수 있습니다.</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22]">
                <div className="font-black text-emerald-300 mb-1">2. 도감·역사 인연 (꽝 없는 수집)</div>
                <p className="text-[#c8bba4]">안 쓰는 장수를 뽑거나 새 장비를 얻기만 해도 <strong>도감·내실</strong> 전투력이 영구 상승합니다. 도원결의·오호대장군 인연을 모으면 큰 보상이 열립니다.</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22]">
                <div className="font-black text-purple-300 mb-1">3. 4대 던전 → 보옥 · 천하 신기</div>
                <p className="text-[#c8bba4]"><strong>전략·던전</strong> 탭의 4대 특수 던전에서 보옥 가루·유물 조각·병법P를 캐서 <strong>신기·보옥</strong> 탭에서 합성·강화하세요.</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22]">
                <div className="font-black text-rose-300 mb-1">4. 8대 영지 개발 (목재·철광) & 관직 승급</div>
                <p className="text-[#c8bba4]">거점을 점령해 <strong>8대 영지 개발</strong>에서 목재·철광으로 건물을 올리고 <strong>목책→토성→석성→대도성</strong>으로 승격하세요! 실서버 태수(👑)를 차지하면 영지 생산량이 +30% 증가합니다.</p>
              </div>
            </div>
            <button onClick={() => setGuideOpen(false)} className="w-full py-2.5 rounded-lg bg-[#991b1b] text-white text-xs font-black cursor-pointer">
              바로 시작하기
            </button>
          </div>
        </div>
      )}

      {/* 게임 설정 & PC↔모바일 연동 & 초기화 모달 */}
      {settingsOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-2xl p-4 sm:p-5 max-w-md w-full max-h-[88vh] overflow-y-auto space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
              <h3 className="text-base font-black text-[#facc15] flex items-center gap-1.5">
                <Settings className="w-4 h-4" /> 게임 설정 및 초기화
              </h3>
              <button
                onClick={() => {
                  setSettingsOpen(false);
                  setResetConfirmStep(false);
                }}
                className="text-xs px-2.5 py-1 rounded bg-[#231d17] cursor-pointer"
              >
                닫기
              </button>
            </div>

            {/* PC ↔ 핸드폰 세이브 연동 (클라우드 저장/불러오기 + 오프라인 세이브 코드) */}
            <div className="p-3 rounded-xl bg-sky-950/25 border border-sky-500/60 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-sky-200">☁️ PC ↔ 핸드폰 세이브 연동</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/50 text-sky-300 font-bold">
                  {isCloudSyncConfigured() ? '클라우드 + 코드' : '세이브 코드'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  value={syncNick}
                  onChange={(e) => setSyncNick(e.target.value)}
                  placeholder="동기화 닉네임"
                  className="bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1.5 text-xs text-white"
                />
                <input
                  type="password"
                  value={syncPin}
                  onChange={(e) => setSyncPin(e.target.value)}
                  placeholder="PIN 4자리 이상"
                  className="bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1.5 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  disabled={syncBusy}
                  onClick={async () => {
                    setSyncBusy(true);
                    setSyncMsg('클라우드에 저장 중...');
                    const r = await uploadCloudSave(syncNick, syncPin);
                    setSyncMsg(r.message);
                    setSyncBusy(false);
                  }}
                  className="py-2 rounded-lg bg-sky-700 hover:bg-sky-600 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
                >
                  ☁️ 클라우드 저장
                </button>
                <button
                  disabled={syncBusy}
                  onClick={async () => {
                    setSyncBusy(true);
                    setSyncMsg('클라우드에서 불러오는 중...');
                    const r = await downloadCloudSave(syncNick, syncPin);
                    setSyncMsg(r.message);
                    setSyncBusy(false);
                    if (r.ok) setTimeout(() => window.location.reload(), 700);
                  }}
                  className="py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-black cursor-pointer"
                >
                  📥 클라우드 불러오기
                </button>
              </div>

              <div className="border-t border-sky-500/30 pt-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#c8bba4]">간편 이동 (카톡·메모장 복사/붙여넣기)</span>
                  <button
                    onClick={async () => {
                      const res = exportLocalSaveCode();
                      if (!res.ok) return setSyncMsg(res.message);
                      try {
                        await navigator.clipboard.writeText(res.code);
                        setSyncMsg('📋 세이브 코드가 복사되었습니다! 핸드폰에 붙여넣고 [코드 불러오기]를 누르세요.');
                      } catch {
                        setSaveCodeInput(res.code);
                        setSyncMsg('아래 입력창에 세이브 코드를 표시했습니다. 전체 선택해 복사해 주세요.');
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-amber-800 hover:bg-amber-700 text-white text-[10px] font-black cursor-pointer shrink-0"
                  >
                    📋 세이브 코드 복사
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    value={saveCodeInput}
                    onChange={(e) => setSaveCodeInput(e.target.value)}
                    placeholder="SG9:... 세이브 코드 붙여넣기"
                    className="flex-1 bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1 text-[11px] text-white"
                  />
                  <button
                    onClick={() => {
                      const res = importLocalSaveCode(saveCodeInput);
                      setSyncMsg(res.message);
                      if (res.ok) setTimeout(() => window.location.reload(), 700);
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-800 hover:bg-emerald-700 text-white text-[11px] font-black cursor-pointer shrink-0"
                  >
                    불러오기
                  </button>
                </div>
              </div>
              {syncMsg && <p className="text-[11px] text-amber-300 font-bold leading-relaxed">{syncMsg}</p>}
            </div>

            <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22] space-y-2">
              <div className="text-xs font-black text-[#f3e5c8]">플레이 모드 전환</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => store.setPlayMode('multi')}
                  className={`py-2 rounded-lg border text-xs font-black cursor-pointer ${
                    !isSoloMode ? 'bg-[#991b1b] border-[#facc15] text-white' : 'bg-[#1a1612] border-[#3a2e22] text-[#a89880]'
                  }`}
                >
                  👥 사내 멀티 모드
                </button>
                <button
                  onClick={() => store.setPlayMode('solo')}
                  className={`py-2 rounded-lg border text-xs font-black cursor-pointer ${
                    isSoloMode ? 'bg-pink-700 border-pink-400 text-white' : 'bg-[#1a1612] border-[#3a2e22] text-[#a89880]'
                  }`}
                >
                  🤖 AI 솔로 모드
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-pink-300">AI 솔로 상대 인원 설정</span>
                <span className="text-xs font-black text-amber-300">{activeSoloAiCount}명 / {SOLO_AI_MAX_COUNT}명</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 4, 6, 8, 12].map((n) => (
                  <button
                    key={n}
                    onClick={() => store.setSoloAiCount(n)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-black cursor-pointer ${
                      activeSoloAiCount === n
                        ? 'bg-pink-700 border-pink-400 text-white'
                        : 'bg-[#1a1612] border-[#3a2e22] text-[#c8bba4] hover:border-pink-500/60'
                    }`}
                  >
                    {n}명
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={SOLO_AI_MIN_COUNT}
                max={SOLO_AI_MAX_COUNT}
                value={activeSoloAiCount}
                onChange={(e) => store.setSoloAiCount(Number(e.target.value))}
                className="w-full accent-pink-500 cursor-pointer"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#0e0c0a] border border-[#3a2e22] space-y-2">
              <div className="text-xs font-black text-pink-300">AI 솔로 리그만 초기화</div>
              <p className="text-[11px] text-[#a89880] leading-relaxed">
                보유한 장수·장비·영지는 그대로 유지하고, 아이돌 라이벌 비무 점수·8대 권역 땅따먹기·솔로 레이드만 처음 상태로 되돌립니다.
              </p>
              <button
                onClick={() => {
                  store.resetSoloLeagueAll();
                  setSettingsOpen(false);
                }}
                className="w-full py-2 rounded-lg bg-pink-950/70 hover:bg-pink-900 border border-pink-500/60 text-pink-200 text-xs font-black cursor-pointer"
              >
                AI 솔로 리그 기록만 리셋
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-sky-950/20 border border-sky-500/60 space-y-2.5">
              <div className="text-xs font-black text-sky-300">모드별 세이브 완전 분리 · 개별 초기화</div>
              <p className="text-[11px] text-[#c8bba4] leading-relaxed">
                <strong>👥 사내 멀티</strong>와 <strong>🤖 AI 솔로</strong>는 장수·장비·영지·전투력이 완전히 별도 슬롯에 저장됩니다. 한쪽만 초기화해도 다른 모드 데이터는 100% 유지됩니다.
              </p>
              {!resetModeConfirm ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setResetModeConfirm('multi')}
                    className="py-2 rounded-lg bg-amber-950/70 hover:bg-amber-900 border border-amber-500/60 text-amber-200 text-xs font-black cursor-pointer"
                  >
                    👥 사내 멀티만 초기화
                  </button>
                  <button
                    onClick={() => setResetModeConfirm('solo')}
                    className="py-2 rounded-lg bg-pink-950/70 hover:bg-pink-900 border border-pink-500/60 text-pink-200 text-xs font-black cursor-pointer"
                  >
                    🤖 AI 솔로만 초기화
                  </button>
                </div>
              ) : (
                <div className="p-2.5 rounded-lg bg-black/60 border border-sky-400 space-y-2">
                  <div className="text-xs font-black text-sky-200 text-center">
                    [{resetModeConfirm === 'multi' ? '👥 사내 멀티' : '🤖 AI 솔로'}] 데이터만 초기화할까요?
                    <div className="text-[10px] text-emerald-300 font-normal mt-0.5">
                      ({resetModeConfirm === 'multi' ? 'AI 솔로' : '사내 멀티'} 세이브는 그대로 보존됩니다)
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const target = resetModeConfirm;
                        setResetModeConfirm(null);
                        store.resetModeSave(target);
                      }}
                      className="flex-1 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer"
                    >
                      예, 이 모드만 초기화
                    </button>
                    <button
                      onClick={() => setResetModeConfirm(null)}
                      className="px-4 py-2 rounded-lg bg-[#231d17] border border-[#4a3b2c] text-xs font-bold text-[#c8bba4] cursor-pointer"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-rose-950/25 border border-rose-500/60 space-y-2.5">
              <div className="text-xs font-black text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" /> 전체 게임 데이터 초기화 (두 모드 모두 삭제)
              </div>
              <p className="text-[11px] text-rose-200/80 leading-relaxed">
                현재 브라우저에 저장된 <strong>사내 멀티 + AI 솔로</strong> 두 모드의 모든 진행도가 <strong>영구 삭제</strong>되며 복구할 수 없습니다.
              </p>
              <p className="text-[10px] text-[#a89880] leading-relaxed">
                ※ 리셋 후 사내 멀티에서 기존 닉네임+PIN으로 다시 로그인하면 초기화된 덱이 서버 랭킹에 덮어씌워집니다. 새 계정으로 시작하려면 다른 닉네임으로 가입해 주세요.
              </p>

              {!resetConfirmStep ? (
                <button
                  onClick={() => setResetConfirmStep(true)}
                  className="w-full py-2 rounded-lg bg-rose-900/80 hover:bg-rose-800 border border-rose-500 text-white text-xs font-black cursor-pointer"
                >
                  두 모드 모두 초기화 (전체 삭제)
                </button>
              ) : (
                <div className="p-2.5 rounded-lg bg-black/60 border border-rose-500 space-y-2">
                  <div className="text-xs font-black text-rose-300 text-center">
                    정말 사내 멀티 + AI 솔로 데이터를 모두 삭제할까요?
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        try {
                          const toRemove: string[] = [];
                          for (let i = 0; i < localStorage.length; i++) {
                            const k = localStorage.key(i);
                            if (k && k.startsWith('samguk-web-v9')) toRemove.push(k);
                          }
                          toRemove.forEach((k) => localStorage.removeItem(k));
                        } finally {
                          window.location.reload();
                        }
                      }}
                      className="flex-1 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-black cursor-pointer"
                    >
                      예, 영구 삭제 후 재시작
                    </button>
                    <button
                      onClick={() => setResetConfirmStep(false)}
                      className="px-4 py-2 rounded-lg bg-[#231d17] border border-[#4a3b2c] text-xs font-bold text-[#c8bba4] cursor-pointer"
                    >
                      취소
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 로그인 모달 */}
      {loginOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-xl p-5 max-w-sm w-full space-y-3">
            <h3 className="text-base font-black text-[#facc15]">사내 간편 접속 (아이디별 스탯 완전 분리)</h3>
            <p className="text-xs text-[#a89880]">아이디(닉네임)마다 장수·장비·전투력·영지가 따로 저장됩니다. 다른 아이디로 입장하면 해당 아이디의 전용 세이브로 자동 전환됩니다.</p>
            {(() => {
              const savedIds = listSavedAccountNicknames(store.playMode ?? 'multi').filter(
                (n) => normalizeAccountKey(n) !== normalizeAccountKey(store.nickname)
              );
              if (savedIds.length === 0) return null;
              return (
                <div className="space-y-1">
                  <div className="text-[10px] text-[#a89880] font-bold">이 기기에 저장된 다른 아이디 (클릭 시 자동 입력):</div>
                  <div className="flex flex-wrap gap-1">
                    {savedIds.map((nick) => (
                      <button
                        key={nick}
                        type="button"
                        onClick={() => setLoginName(nick)}
                        className="px-2 py-0.5 rounded bg-[#231d17] hover:bg-[#32291f] border border-[#d4af37]/50 text-[11px] font-bold text-[#facc15] cursor-pointer"
                      >
                        {nick}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}
            <input type="text" placeholder="닉네임" value={loginName} onChange={(e) => setLoginName(e.target.value)} className="w-full bg-[#0e0c0a] border border-[#4a3b2c] rounded px-3 py-2 text-sm" />
            <input type="password" maxLength={4} placeholder="숫자 PIN 4자리" value={loginPin} onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))} className="w-full bg-[#0e0c0a] border border-[#4a3b2c] rounded px-3 py-2 text-sm tracking-widest" />
            {loginMsg && <p className="text-xs text-amber-300">{loginMsg}</p>}
            <div className="flex gap-2">
              <button onClick={handleLoginSubmit} className="flex-1 py-2 rounded bg-[#991b1b] text-white text-xs font-bold cursor-pointer">입장하기</button>
              <button onClick={() => setLoginOpen(false)} className="px-4 py-2 rounded bg-[#231d17] text-xs text-[#a89880] cursor-pointer">닫기</button>
            </div>
          </div>
        </div>
      )}

      {/* 천하 업적 & 칭호 모달 */}
      {achOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-purple-500 rounded-2xl p-5 max-w-2xl w-full max-h-[85vh] overflow-y-auto space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
              <div>
                <h3 className="text-base font-black text-purple-200">🏆 천하 업적 & 장착 칭호 ({(store.claimedAchievementIds ?? []).length}/{ACHIEVEMENTS.length})</h3>
                <p className="text-xs text-[#a89880]">업적을 수령하면 영구 스탯 버프가 누적되고 칭호를 헤더에 장착할 수 있습니다.</p>
              </div>
              <button onClick={() => setAchOpen(false)} className="text-xs px-2.5 py-1 rounded bg-[#231d17] cursor-pointer">닫기</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ACHIEVEMENTS.map((a) => {
                const claimed = (store.claimedAchievementIds ?? []).includes(a.id);
                const ready = !claimed && a.check(achievementCtx);
                const equipped = store.equippedTitleId === a.id;
                return (
                  <div key={a.id} className={`p-3 rounded-xl border space-y-1.5 ${claimed ? 'bg-purple-950/20 border-purple-500/60' : ready ? 'bg-amber-950/30 border-amber-400' : 'bg-[#0e0c0a] border-[#2f261e] opacity-80'}`}>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-black text-[#f3e5c8]">{a.name}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-black ${a.titleColor}`}>🏅 {a.title}</span>
                    </div>
                    <p className="text-[11px] text-[#c8bba4]">{a.desc}</p>
                    <p className="text-[11px] text-emerald-300 font-bold">영구 버프: {a.buffDesc}</p>
                    <p className="text-[10px] text-amber-300">보상: {a.reward.gold.toLocaleString()}G · 승급석 +{a.reward.promoteStone} · 만능 +{a.reward.universalShards}</p>
                    {claimed ? (
                      <button
                        onClick={() => store.equipTitle(equipped ? null : a.id)}
                        className={`w-full py-1.5 rounded text-[11px] font-black cursor-pointer ${
                          equipped ? 'bg-emerald-800 text-white' : 'bg-[#231d17] border border-[#4a3b2c] text-[#e8dcc4]'
                        }`}
                      >
                        {equipped ? '✓ 장착 중 (클릭 시 해제)' : '칭호 장착하기'}
                      </button>
                    ) : ready ? (
                      <button
                        onClick={() => store.claimAchievement(a.id)}
                        className="w-full py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-black text-[11px] font-black cursor-pointer"
                      >
                        🎁 업적 보상 & 칭호 수령
                      </button>
                    ) : (
                      <div className="text-center py-1 text-[10px] text-stone-500 font-bold">진행 중</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SR / UR / LR / MR 특성 · 초월 각성 모달 */}
      {branchGen && (() => {
        const isLR = branchGen.grade === 'UR';
        const isMR = branchGen.grade === 'LR';
        const options =
          branchGen.grade === 'R'
            ? GENERAL_MAP[branchGen.masterId].srBranches
            : branchGen.grade === 'SSR'
            ? GENERAL_MAP[branchGen.masterId].urBranches
            : isLR
            ? LR_TRANSCEND_BRANCHES
            : MR_TRANSCEND_BRANCHES;
        const modalTitle = isMR
          ? '신화(MR) 초월 각성 선택 (3택 1)'
          : isLR
          ? 'LR 초월 각성 선택 (3택 1)'
          : '승급 특성 분기 선택 (2택 1)';
        return (
          <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
            <div className="bg-[#181410] border-2 border-[#d4af37] rounded-xl p-5 max-w-md w-full space-y-3">
              <h3 className="text-base font-black text-[#facc15]">{modalTitle}</h3>
              <div className="space-y-2">
                {options.map((br) => (
                  <button key={br.id} onClick={() => { store.doPromoteGeneral(branchGen.uid, br.id); setBranchModalUid(null); }} className="w-full text-left p-3 rounded-lg bg-[#0e0c0a] hover:bg-[#2a2118] border border-[#4a3b2c] cursor-pointer">
                    <div className="text-sm font-bold text-[#f3e5c8]">{br.name}</div>
                    <div className="text-xs text-[#a89880] mt-0.5">{br.desc}</div>
                  </button>
                ))}
              </div>
              <button onClick={() => setBranchModalUid(null)} className="w-full py-1.5 text-xs text-[#a89880] cursor-pointer">취소</button>
            </div>
          </div>
        );
      })()}

      {/* 모바일 전용 ☰ 통합 메뉴 서랍 (자원 8종 · 모드 전환 · 업적 · 설정 · AI 현황) */}
      {isMobile && mobileMenuOpen && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-end justify-center p-2">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-2xl p-4 w-full max-h-[86dvh] overflow-y-auto space-y-3.5">
            <div className="flex items-center justify-between border-b border-[#3a2e22] pb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-[#facc15]">☰ 메뉴 · 자원 현황</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded border font-black ${officeMeta.badgeColor}`}>{officeMeta.title}</span>
                {equippedTitleMeta && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded border font-black ${equippedTitleMeta.titleColor}`}>🏅 {equippedTitleMeta.title}</span>
                )}
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded bg-[#231d17] text-[#c8bba4] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2 rounded-lg bg-[#0e0c0a] border border-[#3a2e22] text-[11px] text-[#d4af37] truncate">
              📢 {activeFeed[0]?.text ?? '중원 혼돈기 v9'}
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-xs">
              <Badge icon={<Coins className="w-3.5 h-3.5 text-amber-400" />} label="금화" val={store.resources.gold.toLocaleString()} />
              <Badge icon={<Trees className="w-3.5 h-3.5 text-lime-400" />} label="목재" val={store.resources.wood.toLocaleString()} />
              <Badge icon={<Pickaxe className="w-3.5 h-3.5 text-slate-300" />} label="철광" val={store.resources.iron.toLocaleString()} />
              <Badge icon={<Hammer className="w-3.5 h-3.5 text-sky-400" />} label="강화석" val={store.resources.enhanceStone} />
              <Badge icon={<Gem className="w-3.5 h-3.5 text-emerald-400" />} label="보옥가루" val={store.resources.gemDust} />
              <Badge icon={<Sparkles className="w-3.5 h-3.5 text-purple-400" />} label="유물조각" val={store.resources.relicShards} />
              <Badge icon={<Star className="w-3.5 h-3.5 text-rose-400" />} label="만능" val={store.resources.universalShards} />
              <Badge icon={<BookOpen className="w-3.5 h-3.5 text-cyan-400" />} label="병법P" val={store.resources.tacticsPoints} />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => store.setPlayMode('multi')}
                className={`py-2 rounded-lg border text-xs font-black cursor-pointer ${!isSoloMode ? 'bg-[#991b1b] border-[#facc15] text-white' : 'bg-[#0e0c0a] border-[#3a2e22] text-[#a89880]'}`}
              >
                👥 사내 멀티
              </button>
              <button
                onClick={() => store.setPlayMode('solo')}
                className={`py-2 rounded-lg border text-xs font-black cursor-pointer ${isSoloMode ? 'bg-pink-700 border-pink-400 text-white' : 'bg-[#0e0c0a] border-[#3a2e22] text-[#a89880]'}`}
              >
                🤖 AI 솔로
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-black">
              <button onClick={() => { setMobileMenuOpen(false); setAchOpen(true); }} className="py-2 rounded-lg bg-purple-950/80 border border-purple-500/70 text-purple-100 cursor-pointer">
                🏆 업적·칭호 {claimableAchCount > 0 ? `(${claimableAchCount})` : ''}
              </button>
              <button onClick={() => { setMobileMenuOpen(false); setResetConfirmStep(false); setSettingsOpen(true); }} className="py-2 rounded-lg bg-sky-950/80 border border-sky-500/70 text-sky-100 cursor-pointer">
                ⚙️ 설정 · ☁️ 연동
              </button>
              <button onClick={() => { setMobileMenuOpen(false); setLoginOpen(true); }} className="py-2 rounded-lg bg-[#231e18] border border-[#d4af37]/50 text-[#f3e5c8] cursor-pointer">
                🔑 {store.nickname} 로그인
              </button>
              <button onClick={() => { setMobileMenuOpen(false); setGuideOpen(true); }} className="py-2 rounded-lg bg-amber-950/70 border border-amber-500/60 text-amber-200 cursor-pointer">
                ❓ 가이드
              </button>
              <button onClick={() => { setMobileMenuOpen(false); store.toggleBossKey(); }} className="col-span-2 py-2 rounded-lg bg-[#231e18] border border-[#4a3b2c] text-[#e8dcc4] cursor-pointer">
                🕶️ 업무 위장 화면 켜기
              </button>
            </div>

            {isSoloMode && (
              <div className="p-2.5 rounded-xl bg-[#0e0c0a] border border-pink-500/40 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-black text-pink-300">📡 AI 실시간 순위 ({activeSoloAiCount}명)</span>
                  <span className={store.gamePaused ? 'text-sky-300 font-bold' : 'text-emerald-300 font-bold'}>
                    {store.gamePaused ? '⏸️ 정지됨' : '🟢 성장 중'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
                  {livePowerRanking.map((row, idx) => (
                    <button
                      key={row.id}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        if (row.isMe) setPowerModalTarget({ nickname: store.nickname, breakdown: powerBreakdown });
                        else if (row.profile?.powerBreakdown) setPowerModalTarget({ nickname: row.profile.nickname, breakdown: row.profile.powerBreakdown, profile: row.profile });
                      }}
                      className={`px-2 py-1 rounded border text-[11px] flex items-center justify-between cursor-pointer ${
                        row.isMe ? 'bg-amber-950/60 border-[#facc15] text-amber-200 font-black' : 'bg-[#181410] border-[#3a2e22] text-[#e8dcc4]'
                      }`}
                    >
                      <span className="truncate">{idx + 1}. {row.nickname}</span>
                      <span className="text-emerald-300 font-bold shrink-0">{row.power.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 하단 7탭 내비게이션 (모바일 하단 Safe-Area 및 터치 영역 최적화) */}
      <nav className="sticky bottom-0 z-30 bg-[#141210]/95 backdrop-blur border-t border-[#3a2e22] px-1 sm:px-1.5 pt-1.5 pb-[calc(0.45rem+env(safe-area-inset-bottom))]">
        <div className="max-w-5xl mx-auto grid grid-cols-7 gap-0.5 sm:gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => store.setActiveTab(item.id)}
              className={`relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 min-h-[46px] sm:min-h-0 py-1.5 sm:py-2 rounded-lg text-[10px] sm:text-xs font-bold transition cursor-pointer touch-manipulation ${
                store.activeTab === item.id
                  ? 'bg-[#991b1b]/30 text-[#facc15] border border-[#d4af37]/60'
                  : 'text-[#a89880] hover:bg-[#1f1a15]'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
              {item.count > 0 && (
                <span className="absolute -top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 border border-[#141210] text-white text-[10px] font-black flex items-center justify-center shadow-md">
                  {item.count > 99 ? '99+' : item.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Badge({ icon, label, val }: { icon: React.ReactNode; label: string; val: string | number }) {
  return (
    <div className="flex items-center gap-1 bg-[#0e0c0a] border border-[#3a2e22] px-2 py-1 rounded-lg shrink-0">
      {icon}
      <span className="text-[#a89880]">{label}</span>
      <span className="font-bold text-[#f3e5c8]">{val}</span>
    </div>
  );
}

function CountBadge({ n }: { n: number }) {
  return (
    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black inline-flex items-center justify-center">
      {n > 99 ? '99+' : n}
    </span>
  );
}
