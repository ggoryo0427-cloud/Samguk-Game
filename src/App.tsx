import { useEffect, useState } from 'react';
import {
  Coins, Gem, Hammer, Map, Shield, Sparkles, Swords, Trophy, Users,
  EyeOff, FastForward, Play, RefreshCw, Beer, Compass, Repeat, LogIn,
  ArrowLeftRight, Search, BookOpen, Star, Flame
} from 'lucide-react';
import {
  GENERALS,
  GENERAL_MAP,
  ITEM_MAP,
  NODE_MAP,
  NODES,
  REGIONS,
  useGameStore,
  type GameTab,
} from './store/useGameStore';
import { runFullBattle, stepBattleTurn } from './engine/battleEngine';
import { calculateRiskLevel, DECREE_META } from './engine/dropSystem';
import {
  GACHA_COST_ONE,
  GACHA_COST_TEN,
  GACHA_PITY_LIMIT,
  GENERAL_GRADES,
  GENERAL_PROMOTE_COSTS,
  STEP_COSTS,
  TAVERN_COST,
} from './engine/upgradeSystem';
import { loginWithNicknamePin, subscribeActivityFeed } from './lib/multiplayer';
import { GeneralPortrait } from './components/GeneralPortrait';
import { ItemIcon } from './components/ItemIcon';
import type { GeneralRole, ItemSlot, RegionId, SetId } from './types/game';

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
  MYTHIC: 'text-rose-300 border-rose-500 bg-rose-950/70',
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

  const [mapRegionFilter, setMapRegionFilter] = useState<'all' | RegionId>('chibi_heat');
  const [genViewMode, setGenViewMode] = useState<'owned' | 'codex'>('owned');
  const [genRoleFilter, setGenRoleFilter] = useState<'all' | GeneralRole>('all');
  const [genSearch, setGenSearch] = useState('');
  const [itemSlotFilter, setItemSlotFilter] = useState<'all' | ItemSlot>('all');
  const [itemSetFilter, setItemSetFilter] = useState<'all' | SetId>('all');

  const [loginOpen, setLoginOpen] = useState(false);
  const [loginName, setLoginName] = useState(store.nickname);
  const [loginPin, setLoginPin] = useState('');
  const [loginMsg, setLoginMsg] = useState('');

  const [tradeItemUid, setTradeItemUid] = useState('');
  const [tradeGold, setTradeGold] = useState(5000);

  useEffect(() => {
    const unsub = subscribeActivityFeed((text) => store.pushExternalFeed(text));
    return unsub;
  }, []);

  useEffect(() => {
    if (!store.toast) return;
    const t = setTimeout(() => store.clearToast(), 3200);
    return () => clearTimeout(t);
  }, [store.toast]);

  useEffect(() => {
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
  }, [store.activeTab, store.activeBattle, autoPlay, speedMs, store.autoFarm, store.battleMode]);

  const handleLoginSubmit = async () => {
    const res = await loginWithNicknamePin(loginName, loginPin);
    setLoginMsg(res.message);
    if (res.ok) {
      store.setAuthUser(res.userId, res.nickname, res.mode);
      setTimeout(() => {
        setLoginOpen(false);
        setLoginMsg('');
        setLoginPin('');
      }, 800);
    }
  };

  if (store.bossKeyMode) {
    return (
      <div className="min-h-screen bg-white text-slate-800 p-6 font-sans">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center border-b pb-3 mb-4">
            <h1 className="text-lg font-bold">2026 Q4 핵심 과제 및 조직 지표 트래커 (v6.0)</h1>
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

  const selectedNode = NODE_MAP[store.selectedNodeId];
  const selectedRegion = REGIONS.find((r) => r.id === selectedNode?.regionId);
  const riskLevel = calculateRiskLevel(store.selectedDecrees);
  const totalRaidDmg = store.colleagues.reduce((s, c) => s + c.raidMaxDamage, 0) + store.myRaidBestDamage;
  const raidHpPercent = Math.max(0, Math.round(((store.raidMaxHp - totalRaidDmg) / store.raidMaxHp) * 100));

  const visibleNodes = mapRegionFilter === 'all' ? NODES : NODES.filter((n) => n.regionId === mapRegionFilter);
  const visibleNodeIds = new Set(visibleNodes.map((n) => n.id));

  const navItems: { id: GameTab; label: string; icon: React.ReactNode }[] = [
    { id: 'map', label: '8대 권역도', icon: <Map className="w-4 h-4" /> },
    { id: 'battle', label: '전장', icon: <Swords className="w-4 h-4" /> },
    { id: 'summon', label: '영웅 소환', icon: <Flame className="w-4 h-4" /> },
    { id: 'generals', label: `장수 (${store.generals.length}/120)`, icon: <Users className="w-4 h-4" /> },
    { id: 'items', label: `장비 (${store.items.length})`, icon: <Shield className="w-4 h-4" /> },
    { id: 'social', label: '사내 멀티', icon: <Trophy className="w-4 h-4" /> },
  ];

  const selectedGen = store.generals.find((g) => g.uid === selectedGenUid) ?? store.generals[0];
  const selectedItem = store.items.find((i) => i.uid === selectedItemUid) ?? store.items[0];
  const branchGen = branchModalUid ? store.generals.find((g) => g.uid === branchModalUid) : null;
  const activeDispatch = store.dispatches.find((d) => d.nodeId === selectedNode?.id);
  const idleGenerals = store.generals.filter(
    (g) => !store.partyUids.includes(g.uid) && !store.dispatches.some((d) => d.generalUid === g.uid)
  );

  const ownedByMaster = Object.fromEntries(store.generals.map((g) => [g.masterId, g]));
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
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0c0d10] text-[#e8dcc4] flex flex-col">
      {/* 상단 사내 전광판 */}
      <div className="bg-[#141210] border-b border-[#3a2e22] px-4 py-1.5 text-xs flex items-center justify-between gap-2">
        <div className="truncate text-[#d4af37]">
          [사내 전광판] {store.feed[0]?.text ?? '중원 혼돈기에 오신 것을 환영합니다.'}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setLoginOpen(true)}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#231e18] border border-[#d4af37]/50 text-[#f3e5c8] hover:bg-[#32291f] cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5 text-[#d4af37]" /> {store.nickname} ({store.authMode === 'supabase' ? '실서버' : '로컬'})
          </button>
          <button
            onClick={store.toggleBossKey}
            className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#231e18] border border-[#4a3b2c] text-[#e8dcc4]/80 hover:text-white cursor-pointer"
          >
            <EyeOff className="w-3.5 h-3.5" /> 업무용 위장
          </button>
        </div>
      </div>

      {/* 헤더 & 자원 바 */}
      <header className="bg-[#12100e]/90 border-b border-[#3a2e22] px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded bg-[#991b1b] border border-[#d4af37] flex items-center justify-center font-black text-[#e8dcc4]">亂</span>
            <div>
              <h1 className="text-lg font-black tracking-wide text-[#f3e5c8] leading-tight">
                중원 혼돈기 <span className="text-xs font-normal text-[#d4af37]">v6</span>
              </h1>
              <p className="text-[11px] text-[#a89880]">정통 삼국지 120명 · 전원 UR 승급 · 전체 장수 소환</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge icon={<Coins className="w-3.5 h-3.5 text-amber-400" />} label="금화" val={store.resources.gold.toLocaleString()} />
            <Badge icon={<Hammer className="w-3.5 h-3.5 text-sky-400" />} label="강화석" val={store.resources.enhanceStone} />
            <Badge icon={<Gem className="w-3.5 h-3.5 text-purple-400" />} label="승급석" val={store.resources.promoteStone} />
            <Badge icon={<Sparkles className="w-3.5 h-3.5 text-emerald-400" />} label="재련석" val={store.resources.reforgeStone} />
            <Badge icon={<Star className="w-3.5 h-3.5 text-rose-400" />} label="만능조각" val={store.resources.universalShards} />
          </div>
        </div>
      </header>

      {store.toast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#1f1914] border border-[#d4af37] text-[#f3e5c8] px-4 py-2 rounded-lg shadow-xl text-sm">
          {store.toast}
        </div>
      )}

      {/* 메인 콘텐츠 */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-4">
        {/* 1. 8대 권역 80거점 전략도 탭 */}
        {store.activeTab === 'map' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setMapRegionFilter('all')}
                className={`px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer ${
                  mapRegionFilter === 'all' ? 'bg-[#d4af37] text-black border-[#facc15]' : 'bg-[#141210] border-[#3a2e22] text-[#c8bba4]'
                }`}
              >
                전체 조감도 ({store.clearedNodeIds.length}/80)
              </button>
              {REGIONS.map((r) => {
                const regionCleared = NODES.filter((n) => n.regionId === r.id && store.clearedNodeIds.includes(n.id)).length;
                const regionUnlocked = NODES.some((n) => n.regionId === r.id && store.unlockedNodeIds.includes(n.id));
                return (
                  <button
                    key={r.id}
                    onClick={() => setMapRegionFilter(r.id)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                      mapRegionFilter === r.id
                        ? 'bg-[#2a1f16] border-[#facc15] text-[#facc15]'
                        : regionUnlocked
                        ? 'bg-[#141210] border-[#3a2e22] text-[#e8dcc4]'
                        : 'bg-[#0e0c0a] border-stone-800 text-stone-500'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: r.accentColor }} />
                    <span>{r.shortName} ({regionCleared}/10)</span>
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
                  const unlocked = store.unlockedNodeIds.includes(n.id);
                  const cleared = store.clearedNodeIds.includes(n.id);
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

              <div className="lg:col-span-4 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] font-bold" style={{ color: selectedRegion?.accentColor ?? '#d4af37' }}>
                      {selectedRegion?.name} · Tier {selectedNode?.tier}
                    </span>
                    <h2 className="text-lg font-black text-[#f3e5c8]">{selectedNode?.name}</h2>
                    <p className="text-xs text-[#a89880] mt-1">{selectedRegion?.desc}</p>
                  </div>

                  {selectedNode?.type === 'tavern' && (
                    <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-600/60 space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                        <Beer className="w-4 h-4" /> 객잔 주점 영입 (N~SR 등급 등장)
                      </div>
                      <button onClick={() => store.tavernRecruit(selectedNode.id)} className="w-full py-2 rounded bg-amber-700 hover:bg-amber-600 text-white text-xs font-black cursor-pointer">
                        주점 영입하기 (금화 {TAVERN_COST.toLocaleString()}G)
                      </button>
                    </div>
                  )}

                  {selectedNode?.type === 'dispatch' && (
                    <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-600/60 space-y-2">
                      <div className="flex items-center justify-between text-xs font-bold text-emerald-300">
                        <span className="flex items-center gap-1.5"><Compass className="w-4 h-4" /> 방치 파견</span>
                        <span className="text-[10px]">태그 +50%: {selectedRegion?.bonusTags.join(', ')}</span>
                      </div>
                      {activeDispatch ? (
                        <div className="space-y-2">
                          <div className="text-xs text-[#e8dcc4]">
                            파견 중: <strong>{GENERAL_MAP[store.generals.find((g) => g.uid === activeDispatch.generalUid)?.masterId ?? '']?.name}</strong>
                          </div>
                          <button onClick={() => store.claimDispatch(selectedNode.id)} className="w-full py-2 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-black cursor-pointer">
                            누적 파견 보상 수령
                          </button>
                        </div>
                      ) : idleGenerals.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                          {idleGenerals.slice(0, 8).map((g) => {
                            const gm = GENERAL_MAP[g.masterId];
                            if (!gm) return null;
                            const bonus = gm.tags.some((t) => selectedRegion?.bonusTags.includes(t));
                            return (
                              <button key={g.uid} onClick={() => store.assignDispatch(selectedNode.id, g.uid)} className="px-2 py-1 rounded bg-[#1d2b22] border border-emerald-500/60 text-xs cursor-pointer">
                                {gm.name}{bonus ? ' ★' : ''}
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
                    <p className="text-xs font-bold text-[#d4af37] mb-1.5">출몰 적군 (승리 시 포획 가능)</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedNode?.enemies.map((id, i) => {
                        const gm = GENERAL_MAP[id];
                        const tierGrade = selectedNode.tier >= 6 ? 'SSR' : selectedNode.tier >= 4 ? 'SR' : selectedNode.tier >= 2 ? 'R' : 'N';
                        return (
                          <div key={i} className="flex items-center gap-1.5 text-xs px-1.5 py-1 rounded bg-[#231d17] border border-[#4a3b2c]">
                            {gm && <GeneralPortrait src={gm.image} name={gm.name} hanja={gm.hanja} grade={tierGrade} role={gm.role} className="w-6 h-6" />}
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
                    <div className="space-y-1 max-h-32 overflow-y-auto pr-1">
                      {DECREE_META.map((d) => {
                        const on = store.selectedDecrees.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            onClick={() => store.toggleDecree(d.id)}
                            className={`w-full text-left px-2.5 py-1.5 rounded border text-xs flex justify-between items-center cursor-pointer ${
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

                <button
                  onClick={store.startNodeBattle}
                  className="w-full py-3 rounded-lg bg-gradient-to-r from-[#991b1b] to-[#b45309] hover:brightness-110 text-white font-black tracking-wide border border-[#d4af37] cursor-pointer"
                >
                  5인 파티 출진하기 (행동력 0)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. 전장 탭 */}
        {store.activeTab === 'battle' && (
          <div className="space-y-4">
            {!store.activeBattle ? (
              <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-10 text-center space-y-3">
                <p className="text-sm text-[#a89880]">진행 중인 전투가 없습니다. 8대 권역도에서 거점을 선택해 출진하세요.</p>
                <button onClick={() => store.setActiveTab('map')} className="px-4 py-2 rounded bg-[#991b1b] text-white text-sm font-bold cursor-pointer">
                  전략도로 이동
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141210] border border-[#3a2e22] rounded-xl px-4 py-2.5">
                  <div className="text-sm font-bold">
                    라운드 {store.activeBattle.round} · 누적 딜량 <span className="text-amber-400">{store.activeBattle.totalAllyDamage.toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={store.toggleAutoFarm}
                      className={`px-3 py-1 rounded border text-xs font-bold flex items-center gap-1 cursor-pointer ${
                        store.autoFarm ? 'bg-emerald-800 border-emerald-400 text-white' : 'bg-[#231d17] border-[#4a3b2c] text-[#a89880]'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" /> 연속 파밍 {store.autoFarm ? 'ON' : 'OFF'}
                    </button>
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(['ally', 'enemy'] as const).map((team) => (
                    <div key={team} className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2.5">
                      <h3 className={`text-xs font-bold ${team === 'ally' ? 'text-sky-400' : 'text-rose-400'}`}>
                        {team === 'ally' ? '아군 5인 진형 (전열 2 · 후열 3)' : '적군 진형'}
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

                {store.lastDrop && (
                  <div className="bg-[#1b1610] border-2 border-[#d4af37] rounded-xl p-4 space-y-2.5">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-black text-[#facc15]">전투 승리! 획득 전리품</h3>
                      {store.autoFarm && <span className="text-xs text-emerald-400 font-bold">1.5초 뒤 자동 재출진...</span>}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span>금화 +{store.lastDrop.gold}</span>
                      <span>강화석 +{store.lastDrop.enhanceStone}</span>
                      <span>승급석 +{store.lastDrop.promoteStone}</span>
                      {store.lastDrop.reforgeStone > 0 && <span>재련석 +{store.lastDrop.reforgeStone}</span>}
                      {store.lastDrop.capturedGeneral && (
                        <span className="text-emerald-400 font-bold">
                          장수 포획: [{store.lastDrop.capturedGeneral.grade}] {store.lastDrop.capturedGeneral.name}{' '}
                          {store.lastDrop.capturedGeneral.outcome === 'new'
                            ? '(신규 합류!)'
                            : store.lastDrop.capturedGeneral.outcome === 'grade_up'
                            ? `(${store.lastDrop.capturedGeneral.previousGrade} → ${store.lastDrop.capturedGeneral.grade} 자동 승급! 조각 +${store.lastDrop.capturedGeneral.shardsGained})`
                            : store.lastDrop.capturedGeneral.outcome === 'universal_shards'
                            ? `(UR 중복 → 만능 조각 +${store.lastDrop.capturedGeneral.shardsGained})`
                            : `(조각 +${store.lastDrop.capturedGeneral.shardsGained})`}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {store.lastDrop.droppedItems.map((it) => {
                        const im = ITEM_MAP[it.masterId];
                        return (
                          <div key={it.uid} className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-bold ${GRADE_STYLE[it.grade]}`}>
                            <ItemIcon src={im.image} name={im.name} grade={it.grade} setId={im.setId} className="w-8 h-8" />
                            <span>[{SET_KR[im.setId]}] {im.name} {it.substats.some((s) => s.tier === 'gold') ? '★금옵션' : ''}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-3 max-h-40 overflow-y-auto font-mono text-xs space-y-1">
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

        {/* 3. 전체 120명 영웅 소환(뽑기) 탭 */}
        {store.activeTab === 'summon' && (
          <div className="space-y-4">
            <div className="bg-gradient-to-br from-[#231612] via-[#17120e] to-[#0f0d0c] border-2 border-[#d4af37] rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold text-[#facc15] tracking-wider">천하 영웅 소환 · 전체 120명 동일 풀</span>
                  <h2 className="text-2xl font-black text-[#f3e5c8]">장수 고정 등급 없음 — 누구나 UR까지 육성</h2>
                  <p className="text-xs text-[#c8bba4] max-w-2xl leading-relaxed">
                    모든 장수 120명이 동일한 확률로 등장하며, 획득 등급(N 50% · R 30% · SR 15% · SSR 5%)이 독립적으로 결정됩니다.
                    낮은 등급으로 얻어도 조각(또는 만능 조각)을 모아 최상급 <strong>UR</strong>까지 승급할 수 있고, 더 높은 등급을 뽑으면 즉시 그 등급으로 자동 상승합니다.
                  </p>
                </div>
                <div className="bg-[#0e0c0a] border border-[#4a3b2c] rounded-xl px-4 py-3 text-right min-w-[190px]">
                  <div className="text-[11px] text-[#a89880]">SSR 확정 천장</div>
                  <div className="text-xl font-black text-amber-300">
                    {store.pityCount} / {GACHA_PITY_LIMIT}
                  </div>
                  <div className="w-full h-1.5 bg-stone-800 rounded-full overflow-hidden mt-1.5">
                    <div
                      className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all"
                      style={{ width: `${Math.min(100, Math.round((store.pityCount / GACHA_PITY_LIMIT) * 100))}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-[#a89880] mt-1">
                    {GACHA_PITY_LIMIT - store.pityCount}회 남음 (10회 소환 시 R+ 1명 확정)
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={() => store.doSummonGenerals(1)}
                  className="py-4 px-5 rounded-xl bg-[#231b14] hover:bg-[#31251b] border border-[#d4af37]/70 flex items-center justify-between cursor-pointer transition"
                >
                  <div className="text-left">
                    <div className="text-base font-black text-[#f3e5c8]">1회 소환</div>
                    <div className="text-xs text-[#a89880]">전체 120명 중 1명 (N ~ SSR)</div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-[#0e0c0a] border border-amber-500/50 text-amber-300 font-black text-sm">
                    {GACHA_COST_ONE.toLocaleString()} G
                  </span>
                </button>

                <button
                  onClick={() => store.doSummonGenerals(10)}
                  className="py-4 px-5 rounded-xl bg-gradient-to-r from-[#991b1b] to-[#b45309] hover:brightness-110 border-2 border-[#facc15] flex items-center justify-between cursor-pointer transition shadow-lg"
                >
                  <div className="text-left">
                    <div className="text-base font-black text-white">10회 연속 소환 (10% 할인)</div>
                    <div className="text-xs text-amber-100">R 등급 이상 최소 1명 확정</div>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-black/40 border border-amber-300/70 text-[#facc15] font-black text-sm">
                    {GACHA_COST_TEN.toLocaleString()} G
                  </span>
                </button>
              </div>
            </div>

            {/* 소환 결과 표시 영역 */}
            {store.lastSummonResults && store.lastSummonResults.length > 0 && (
              <div className="bg-[#141210] border-2 border-[#d4af37] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#facc15]">소환 결과 ({store.lastSummonResults.length}명)</h3>
                  <button onClick={store.clearSummonResults} className="text-xs text-[#a89880] hover:text-white cursor-pointer">
                    닫기
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {store.lastSummonResults.map((r) => (
                    <div key={r.id} className={`p-3 rounded-xl border flex flex-col items-center text-center gap-1.5 ${GRADE_STYLE[r.pulledGrade]}`}>
                      <span className="text-[11px] font-black tracking-wider">[{r.pulledGrade}]</span>
                      <GeneralPortrait src={r.image} name={r.name} hanja={r.hanja} grade={r.pulledGrade} role={r.role} className="w-16 h-16" />
                      <div className="text-sm font-black text-[#f3e5c8]">{r.name}</div>
                      <div className="text-[10px] opacity-80">{r.role}</div>
                      {r.outcome === 'new' && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-600/80 text-white font-bold">신규 합류!</span>
                      )}
                      {r.outcome === 'grade_up' && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-600/90 text-white font-bold">
                          {r.previousGrade}→{r.pulledGrade} 자동승급 (+{r.shardsGained})
                        </span>
                      )}
                      {r.outcome === 'shards' && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-black/50 text-[#e8dcc4]">조각 +{r.shardsGained}</span>
                      )}
                      {r.outcome === 'universal_shards' && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-rose-700/80 text-white font-bold">만능 조각 +{r.shardsGained}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 최근 소환 기록 */}
            {store.summonHistory.length > 0 && (
              <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-black text-[#d4af37]">최근 소환 기록 (최대 30건)</h3>
                <div className="flex flex-wrap gap-1.5">
                  {store.summonHistory.map((h) => (
                    <span key={h.id} className={`text-[11px] px-2 py-0.5 rounded border ${GRADE_STYLE[h.pulledGrade]}`}>
                      [{h.pulledGrade}] {h.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. 장수 육성 & 120명 전체 도감 탭 */}
        {store.activeTab === 'generals' && selectedGen && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141210] border border-[#3a2e22] rounded-xl p-2.5">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setGenViewMode('owned')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${genViewMode === 'owned' ? 'bg-[#991b1b] text-white' : 'bg-[#231d17] text-[#a89880]'}`}
                >
                  보유 장수 ({store.generals.length})
                </button>
                <button
                  onClick={() => setGenViewMode('codex')}
                  className={`px-3 py-1 rounded text-xs font-bold flex items-center gap-1 cursor-pointer ${genViewMode === 'codex' ? 'bg-[#d4af37] text-black' : 'bg-[#231d17] text-[#a89880]'}`}
                >
                  <BookOpen className="w-3.5 h-3.5" /> 전체 도감 (120명)
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', '수호', '맹장', '기습', '책사', '지원', '변칙'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setGenRoleFilter(r)}
                    className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${genRoleFilter === r ? 'bg-[#d4af37]/30 text-[#facc15] border border-[#d4af37]' : 'bg-[#0e0c0a] text-[#a89880]'}`}
                  >
                    {r === 'all' ? '전체' : r}
                  </button>
                ))}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-[#a89880]" />
                  <input
                    value={genSearch}
                    onChange={(e) => setGenSearch(e.target.value)}
                    placeholder="장수 검색..."
                    className="bg-[#0e0c0a] border border-[#4a3b2c] rounded pl-7 pr-2 py-1 text-xs w-32"
                  />
                </div>
              </div>
            </div>

            {genViewMode === 'codex' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-[560px] overflow-y-auto pr-1">
                {filteredCodexGens.map((m) => {
                  const ownedGen = ownedByMaster[m.id];
                  return (
                    <div
                      key={m.id}
                      className={`p-2 rounded-xl border flex flex-col items-center text-center gap-1.5 ${
                        ownedGen ? 'bg-[#1c1713] border-[#d4af37]/70' : 'bg-[#0e0c0a] border-stone-800 opacity-55 grayscale'
                      }`}
                    >
                      <GeneralPortrait
                        src={m.image}
                        name={m.name}
                        hanja={m.hanja}
                        grade={ownedGen ? ownedGen.grade : 'N'}
                        role={m.role}
                        className="w-14 h-14"
                      />
                      <div className="text-xs font-black truncate w-full">{m.name}</div>
                      <div className="text-[10px] text-[#d4af37]">
                        {ownedGen ? `${ownedGen.grade} 보유` : '미보유'} · {m.role}
                      </div>
                      <div className="text-[9px] text-[#a89880] truncate w-full">{m.skill.name}</div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start max-h-[540px] overflow-y-auto pr-1">
                  {filteredOwnedGens.map((g) => {
                    const m = GENERAL_MAP[g.masterId];
                    if (!m) return null;
                    const inParty = store.partyUids.includes(g.uid);
                    const isDispatched = store.dispatches.some((d) => d.generalUid === g.uid);
                    return (
                      <button
                        key={g.uid}
                        onClick={() => setSelectedGenUid(g.uid)}
                        className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                          selectedGen.uid === g.uid ? 'bg-[#231c15] border-[#d4af37]' : 'bg-[#141210] border-[#3a2e22]'
                        }`}
                      >
                        <GeneralPortrait src={m.image} name={m.name} hanja={m.hanja} grade={g.grade} role={m.role} className="w-12 h-12" />
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate">{m.name}</div>
                          <div className="text-[11px] text-[#d4af37]">{g.grade} · {g.step}/3단계</div>
                          <div className="text-[10px] text-[#a89880]">
                            {inParty ? '출전 중' : isDispatched ? '파견 중' : '대기'} · 조각 {g.shards}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-5 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-4">
                  {(() => {
                    const m = GENERAL_MAP[selectedGen.masterId];
                    if (!m) return null;
                    const gIdx = GENERAL_GRADES.indexOf(selectedGen.grade);
                    const nextGrade = GENERAL_GRADES[gIdx + 1];
                    const stepCost = selectedGen.step < 3 ? STEP_COSTS[gIdx][selectedGen.step as 1 | 2] : null;
                    const promCost = gIdx < 4 ? GENERAL_PROMOTE_COSTS[gIdx] : null;
                    const inParty = store.partyUids.includes(selectedGen.uid);
                    const combinedShards = selectedGen.shards + store.resources.universalShards;
                    return (
                      <>
                        <div className="flex items-center gap-3">
                          <GeneralPortrait src={m.image} name={m.name} hanja={m.hanja} grade={selectedGen.grade} role={m.role} className="w-20 h-20" />
                          <div>
                            <span className={`text-[11px] px-2 py-0.5 rounded border font-bold ${GRADE_STYLE[selectedGen.grade]}`}>{selectedGen.grade} · {selectedGen.step}단계</span>
                            <h2 className="text-xl font-black mt-1">{m.name} <span className="text-xs text-[#a89880]">({m.role})</span></h2>
                            <p className="text-xs text-[#d4af37]">비기: {m.skill.name}</p>
                            <div className="flex gap-1 mt-1">
                              {m.tags.map((t) => <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-[#231d17] text-[#c8bba4]">#{t}</span>)}
                            </div>
                          </div>
                        </div>

                        {/* 등급 승급 로드맵 표시 (N -> R -> SR -> SSR -> UR) */}
                        <div className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#a89880]">승급 단계 (전원 UR 가능)</span>
                            <span className="text-rose-300 font-bold">
                              보유 조각 {selectedGen.shards} + 만능 {store.resources.universalShards}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px]">
                            {GENERAL_GRADES.map((gr, idx) => (
                              <span
                                key={gr}
                                className={`flex-1 text-center py-0.5 rounded font-bold border ${
                                  idx === gIdx
                                    ? 'bg-[#991b1b] border-[#facc15] text-white'
                                    : idx < gIdx
                                    ? 'bg-[#2a2118] border-[#d4af37]/50 text-[#d4af37]'
                                    : 'bg-black/40 border-stone-800 text-stone-500'
                                }`}
                              >
                                {gr}
                              </span>
                            ))}
                          </div>
                          {promCost && (
                            <div className="text-[10px] text-[#a89880]">
                              {nextGrade} 승급 조건: 3단계 MAX + 승급석 {promCost.promoteStone} + 조각 {promCost.shards}개 (현재 합계 {combinedShards}개)
                            </div>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <button onClick={() => store.togglePartyMember(selectedGen.uid)} className="flex-1 py-2 rounded bg-[#231d17] border border-[#4a3b2c] text-xs font-bold cursor-pointer">
                            {inParty ? '출전 해제' : '5인 파티 편성'}
                          </button>
                          {stepCost ? (
                            <button onClick={() => store.doUpgradeGeneralStep(selectedGen.uid)} className="flex-1 py-2 rounded bg-sky-800 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer">
                              {selectedGen.step + 1}단계 강화 (강화석 {stepCost.enhanceStone})
                            </button>
                          ) : promCost ? (
                            <button
                              onClick={() => {
                                if (nextGrade === 'SR' || nextGrade === 'UR') setBranchModalUid(selectedGen.uid);
                                else store.doPromoteGeneral(selectedGen.uid);
                              }}
                              className="flex-1 py-2 rounded bg-[#991b1b] hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              {nextGrade} 등급 승급
                            </button>
                          ) : selectedGen.shards > 0 ? (
                            <button
                              onClick={() => store.doConvertOverflowShards(selectedGen.uid)}
                              className="flex-1 py-2 rounded bg-rose-800 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                            >
                              초과 조각 {selectedGen.shards} → 만능 조각
                            </button>
                          ) : (
                            <span className="flex-1 py-2 text-center text-xs text-rose-400 font-bold">UR 최종 완성</span>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-[#d4af37]">착용 장비 (장비 탭에서 교체)</p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            {(['weapon', 'armor', 'horse', 'treasure'] as const).map((slot) => {
                              const iUid = selectedGen.equippedItems[slot];
                              const it = iUid ? store.items.find((x) => x.uid === iUid) : null;
                              const im = it ? ITEM_MAP[it.masterId] : null;
                              return (
                                <div key={slot} className="p-2 rounded bg-[#0e0c0a] border border-[#2f261e] flex items-center gap-2">
                                  {it && im ? (
                                    <ItemIcon src={im.image} name={im.name} grade={it.grade} setId={im.setId} className="w-10 h-10" />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg border border-dashed border-stone-700 flex items-center justify-center text-[10px] text-stone-600 shrink-0">
                                      {SLOT_KR[slot]}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-[10px] text-[#a89880]">{SLOT_KR[slot]}</div>
                                    <div className="font-bold truncate">{im ? im.name : '미착용'}</div>
                                    {it && im && <div className="text-[10px] text-amber-300">{SET_KR[im.setId]} · {it.step}/3</div>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. 장비 200종(8세트) · 옵션 이식 탭 */}
        {store.activeTab === 'items' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-2.5">
              <div className="flex flex-wrap justify-between items-center gap-2 bg-[#141210] border border-[#3a2e22] rounded-xl p-2.5">
                <div className="flex flex-wrap gap-1">
                  {(['all', 'weapon', 'armor', 'horse', 'treasure'] as const).map((sl) => (
                    <button
                      key={sl}
                      onClick={() => setItemSlotFilter(sl)}
                      className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer ${itemSlotFilter === sl ? 'bg-[#991b1b] text-white' : 'bg-[#0e0c0a] text-[#a89880]'}`}
                    >
                      {sl === 'all' ? '전부위' : SLOT_KR[sl]}
                    </button>
                  ))}
                  <select
                    value={itemSetFilter}
                    onChange={(e) => setItemSetFilter(e.target.value as 'all' | SetId)}
                    className="bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1 text-[11px]"
                  >
                    <option value="all">8대 세트 전체</option>
                    {(Object.keys(SET_KR) as SetId[]).map((sid) => (
                      <option key={sid} value={sid}>{SET_KR[sid]} 세트</option>
                    ))}
                  </select>
                </div>
                <button onClick={store.doDismantleAllCommon} className="px-2.5 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-[11px] font-bold cursor-pointer">
                  일반/희귀 일괄 분해
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[520px] overflow-y-auto pr-1">
                {filteredItems.map((it) => {
                  const m = ITEM_MAP[it.masterId];
                  return (
                    <button
                      key={it.uid}
                      onClick={() => setSelectedItemUid(it.uid)}
                      className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 cursor-pointer ${
                        selectedItem?.uid === it.uid ? 'ring-2 ring-[#d4af37]' : ''
                      } ${GRADE_STYLE[it.grade]}`}
                    >
                      <ItemIcon src={m.image} name={m.name} grade={it.grade} setId={m.setId} className="w-12 h-12" />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between text-xs font-black">
                          <span className="truncate">{m.name} ({it.step}/3)</span>
                          <span className="text-[10px] opacity-85 ml-1 text-[#facc15]">{SET_KR[m.setId]}</span>
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5 truncate">{m.uniqueEffect.desc}</div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {it.substats.map((s, idx) => (
                            <span key={idx} className={`text-[10px] px-1.5 py-0.5 rounded ${s.tier === 'gold' ? 'bg-amber-500/30 text-amber-200 font-bold' : 'bg-black/40'}`}>
                              {s.tier === 'gold' ? '★' : ''}{STAT_KR[s.stat]} +{s.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedItem && (
              <div className="lg:col-span-5 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-4">
                <div className="flex items-center gap-3.5">
                  <ItemIcon
                    src={ITEM_MAP[selectedItem.masterId].image}
                    name={ITEM_MAP[selectedItem.masterId].name}
                    grade={selectedItem.grade}
                    setId={ITEM_MAP[selectedItem.masterId].setId}
                    className="w-20 h-20"
                  />
                  <div>
                    <span className={`text-[11px] px-2 py-0.5 rounded border font-bold ${GRADE_STYLE[selectedItem.grade]}`}>
                      {SET_KR[ITEM_MAP[selectedItem.masterId].setId]} · {selectedItem.grade} · {selectedItem.step}단계
                    </span>
                    <h2 className="text-lg font-black mt-1">{ITEM_MAP[selectedItem.masterId].name}</h2>
                    <p className="text-xs text-[#a89880]">{ITEM_MAP[selectedItem.masterId].uniqueEffect.desc}</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  {selectedItem.step < 3 ? (
                    <button onClick={() => store.doUpgradeItemStep(selectedItem.uid)} className="flex-1 py-2 rounded bg-sky-800 text-white text-xs font-bold cursor-pointer">
                      {selectedItem.step + 1}단계 강화
                    </button>
                  ) : (
                    <button onClick={() => store.doPromoteItem(selectedItem.uid)} className="flex-1 py-2 rounded bg-[#991b1b] text-white text-xs font-bold cursor-pointer">
                      등급 승급 (신규 옵션 개방)
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#d4af37]">파티 장수에게 장착하기</p>
                  <div className="flex flex-wrap gap-1.5">
                    {store.partyUids.map((uid) => {
                      const g = store.generals.find((x) => x.uid === uid);
                      if (!g) return null;
                      return (
                        <button key={g.uid} onClick={() => store.doEquipItem(g.uid, selectedItem.uid)} className="px-2 py-1 rounded bg-[#231d17] border border-[#4a3b2c] text-xs cursor-pointer">
                          {GENERAL_MAP[g.masterId]?.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedItem.substats.length > 0 && (
                  <div className="p-3 rounded-lg bg-[#0e0c0a] border border-[#2f261e] space-y-2">
                    <p className="text-xs font-bold text-emerald-400">옵션 이식 (재련석 3 + 금화 3,000)</p>
                    <select
                      value={donorItemUid}
                      onChange={(e) => setDonorItemUid(e.target.value)}
                      className="w-full bg-[#1a1612] border border-[#4a3b2c] rounded px-2 py-1.5 text-xs"
                    >
                      <option value="">재료 장비 선택 (1번 옵션을 이식)</option>
                      {store.items
                        .filter((i) => i.uid !== selectedItem.uid && !i.equippedGeneralUid && i.substats.length > 0)
                        .map((i) => (
                          <option key={i.uid} value={i.uid}>
                            {ITEM_MAP[i.masterId].name} — {STAT_KR[i.substats[0].stat]} +{i.substats[0].value}
                          </option>
                        ))}
                    </select>
                    <button
                      disabled={!donorItemUid}
                      onClick={() => {
                        store.doTransplant(selectedItem.uid, donorItemUid, 0, 0);
                        setDonorItemUid('');
                      }}
                      className="w-full py-1.5 rounded bg-emerald-800 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                    >
                      선택 장비 1번 옵션으로 덮어쓰기
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. 사내 멀티플레이 탭 */}
        {store.activeTab === 'social' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-[#141210] border-2 border-[#991b1b] rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <div>
                    <span className="text-xs text-rose-400 font-bold">사내 협동 · 최고 기록 합산제</span>
                    <h2 className="text-lg font-black">{store.raidStage}단계 공용 레이드 보스</h2>
                  </div>
                  <button onClick={store.startRaidBattle} className="px-4 py-2 rounded-lg bg-[#991b1b] text-white text-xs font-black border border-[#d4af37] cursor-pointer">
                    레이드 도전 (무제한)
                  </button>
                </div>
                <div className="w-full h-3 bg-stone-800 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-rose-600 to-amber-500 transition-all" style={{ width: `${raidHpPercent}%` }} />
                </div>
                <div className="flex justify-between text-xs text-[#a89880]">
                  <span>남은 HP: {Math.max(0, store.raidMaxHp - totalRaidDmg).toLocaleString()} / {store.raidMaxHp.toLocaleString()}</span>
                  <span className="text-amber-300 font-bold">내 최고 기록: {store.myRaidBestDamage.toLocaleString()}</span>
                </div>
              </div>

              <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#d4af37] flex items-center gap-1.5">
                    <ArrowLeftRight className="w-4 h-4" /> 사내 1:1 교환 게시판
                  </h3>
                  <span className="text-[11px] text-[#a89880]">동료 매물 즉시 거래</span>
                </div>
                <div className="flex gap-2">
                  <select value={tradeItemUid} onChange={(e) => setTradeItemUid(e.target.value)} className="flex-1 bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1.5 text-xs">
                    <option value="">내 미장착 장비 올리기...</option>
                    {store.items.filter((i) => !i.equippedGeneralUid).map((i) => (
                      <option key={i.uid} value={i.uid}>[{i.grade}] {ITEM_MAP[i.masterId].name}</option>
                    ))}
                  </select>
                  <input type="number" step={500} min={1000} value={tradeGold} onChange={(e) => setTradeGold(Number(e.target.value))} className="w-24 bg-[#0e0c0a] border border-[#4a3b2c] rounded px-2 py-1.5 text-xs" />
                  <button
                    disabled={!tradeItemUid}
                    onClick={() => {
                      store.postItemTrade(tradeItemUid, tradeGold);
                      setTradeItemUid('');
                    }}
                    className="px-3 py-1.5 rounded bg-amber-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                  >
                    등록
                  </button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {store.trades.filter((t) => t.status === 'open').map((t) => {
                    const im = t.itemMasterId ? ITEM_MAP[t.itemMasterId] : null;
                    const gm = t.generalMasterId ? GENERAL_MAP[t.generalMasterId] : null;
                    return (
                      <div key={t.id} className="p-2.5 rounded-lg bg-[#0e0c0a] border border-[#2f261e] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {im && t.itemGrade && <ItemIcon src={im.image} name={im.name} grade={t.itemGrade} setId={im.setId} className="w-9 h-9" />}
                          {gm && <GeneralPortrait src={gm.image} name={gm.name} hanja={gm.hanja} grade="SR" role={gm.role} className="w-9 h-9" />}
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">
                              {im ? `[${t.itemGrade}] ${im.name}` : `${gm?.name} 조각 ×${t.shardCount}`}
                            </div>
                            <div className="text-[11px] text-[#a89880]">판매자: {t.sellerNickname} · {t.wantGold.toLocaleString()}G</div>
                          </div>
                        </div>
                        <button
                          disabled={t.isMine}
                          onClick={() => store.buyTradeOffer(t.id)}
                          className="px-3 py-1 rounded bg-emerald-800 disabled:bg-stone-800 disabled:text-stone-500 text-white text-xs font-bold shrink-0 cursor-pointer"
                        >
                          {t.isMine ? '내 매물' : '교환'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2.5">
                <h3 className="text-sm font-black text-[#d4af37]">사내 동료 프로필 & 무제한 친선전</h3>
                {store.colleagues.map((c) => (
                  <div key={c.id} className="p-3 rounded-lg bg-[#0e0c0a] border border-[#2f261e] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{c.nickname} <span className="text-[11px] px-1.5 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-700/50">{c.title}</span></div>
                      <div className="text-xs text-[#a89880] mt-0.5">
                        대표 덱: {c.partyMasterIds.map((id) => GENERAL_MAP[id]?.name).join(', ')}
                      </div>
                    </div>
                    <button onClick={() => store.startFriendlyDuel(c.id)} className="px-3 py-1.5 rounded bg-[#231d17] hover:bg-[#3a2e22] border border-[#d4af37]/60 text-xs font-bold shrink-0 cursor-pointer">
                      친선전
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#141210] border border-[#3a2e22] rounded-xl p-4 space-y-2.5">
              <h3 className="text-sm font-black text-[#d4af37]">사내 실시간 득템 · 이변 중계</h3>
              {store.feed.map((f) => (
                <div key={f.id} className="p-3 rounded-lg bg-[#0e0c0a] border border-[#2f261e] space-y-2">
                  <p className="text-xs leading-relaxed">{f.text}</p>
                  <div className="flex gap-2">
                    <button onClick={() => store.reactFeed(f.id, 'clap')} className="px-2 py-0.5 rounded bg-[#231d17] text-xs cursor-pointer">👏 축하 {f.clap}</button>
                    <button onClick={() => store.reactFeed(f.id, 'jealous')} className="px-2 py-0.5 rounded bg-[#231d17] text-xs cursor-pointer">😡 배아픔 {f.jealous}</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* 사내 간편 로그인 모달 */}
      {loginOpen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-xl p-5 max-w-sm w-full space-y-3">
            <h3 className="text-base font-black text-[#facc15]">사내 간편 접속 (닉네임 + PIN 4자리)</h3>
            <p className="text-xs text-[#a89880]">이메일 없이 닉네임과 숫자 4자리만으로 바로 계정이 생성·동기화됩니다.</p>
            <input type="text" placeholder="닉네임 (예: 김대리)" value={loginName} onChange={(e) => setLoginName(e.target.value)} className="w-full bg-[#0e0c0a] border border-[#4a3b2c] rounded px-3 py-2 text-sm" />
            <input type="password" maxLength={4} placeholder="숫자 PIN 4자리" value={loginPin} onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, ''))} className="w-full bg-[#0e0c0a] border border-[#4a3b2c] rounded px-3 py-2 text-sm tracking-widest" />
            {loginMsg && <p className="text-xs text-amber-300">{loginMsg}</p>}
            <div className="flex gap-2">
              <button onClick={handleLoginSubmit} className="flex-1 py-2 rounded bg-[#991b1b] text-white text-xs font-bold cursor-pointer">입장하기</button>
              <button onClick={() => setLoginOpen(false)} className="px-4 py-2 rounded bg-[#231d17] text-xs text-[#a89880] cursor-pointer">닫기</button>
            </div>
          </div>
        </div>
      )}

      {/* SR/UR 특성 분기 선택 모달 */}
      {branchGen && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center p-4 z-50">
          <div className="bg-[#181410] border-2 border-[#d4af37] rounded-xl p-5 max-w-md w-full space-y-3">
            <h3 className="text-base font-black text-[#facc15]">승급 특성 분기 선택 (2택 1)</h3>
            <div className="space-y-2">
              {(branchGen.grade === 'R' ? GENERAL_MAP[branchGen.masterId].srBranches : GENERAL_MAP[branchGen.masterId].urBranches).map((br) => (
                <button
                  key={br.id}
                  onClick={() => {
                    store.doPromoteGeneral(branchGen.uid, br.id);
                    setBranchModalUid(null);
                  }}
                  className="w-full text-left p-3 rounded-lg bg-[#0e0c0a] hover:bg-[#2a2118] border border-[#4a3b2c] cursor-pointer"
                >
                  <div className="text-sm font-bold text-[#f3e5c8]">{br.name}</div>
                  <div className="text-xs text-[#a89880] mt-0.5">{br.desc}</div>
                </button>
              ))}
            </div>
            <button onClick={() => setBranchModalUid(null)} className="w-full py-1.5 text-xs text-[#a89880] cursor-pointer">취소</button>
          </div>
        </div>
      )}

      {/* 하단 내비게이션 (6탭) */}
      <nav className="sticky bottom-0 bg-[#141210] border-t border-[#3a2e22] px-2 py-2">
        <div className="max-w-4xl mx-auto grid grid-cols-6 gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => store.setActiveTab(item.id)}
              className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition cursor-pointer ${
                store.activeTab === item.id
                  ? 'bg-[#991b1b]/30 text-[#facc15] border border-[#d4af37]/60'
                  : 'text-[#a89880] hover:bg-[#1f1a15]'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

function Badge({ icon, label, val }: { icon: React.ReactNode; label: string; val: string | number }) {
  return (
    <div className="flex items-center gap-1.5 bg-[#0e0c0a] border border-[#3a2e22] px-2.5 py-1 rounded-lg">
      {icon}
      <span className="text-[#a89880]">{label}</span>
      <span className="font-bold text-[#f3e5c8]">{val}</span>
    </div>
  );
}
