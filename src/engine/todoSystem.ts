import type {
  CitadelState,
  DailyQuestState,
  DispatchSlot,
  GemTier,
  GemType,
  ItemMaster,
  ItemSlot,
  NodeMaster,
  RegionEnv,
  RegionId,
  RelicId,
  TacticsState,
  TerritoriesMap,
  UserGem,
  UserGeneral,
  UserItem,
} from '../types/game';
import type { GameTab } from '../store/useGameStore';
import {
  GACHA_COST_TEN,
  GENERAL_GRADES,
  GENERAL_PROMOTE_COSTS,
  ITEM_GRADES,
  ITEM_PROMOTE_COSTS,
  STEP_COSTS,
  type PlayerResources,
} from './upgradeSystem';
import {
  CITADEL_MAX_LV,
  CITADEL_META,
  DAILY_MISSIONS,
  getPendingMintGold,
  getTodayDateKey,
  TACTIC_MAX_LV,
  TACTICS_META,
} from './progressionSystem';
import {
  GEM_CRAFT_DUST_COST,
  getOfficeMeta,
  getRelicUpgradeCost,
  HISTORICAL_BONDS,
  OFFICE_RANKS,
  RELICS_META,
} from './powerSystem';
import {
  BUILDING_META_MAP,
  getRegionClearedCount,
  getSpecialtyUpgradeCost,
  getUnlockedTerritorySlots,
  TERRITORY_BUILDING_MAX_LV,
  TERRITORY_BUILDINGS,
  TERRITORY_SPECIALTY_MAX_LV,
} from './territorySystem';

export interface TodoEntry {
  id: string;
  label: string;
  count: number;
  tab: GameTab;
  subView?: 'world' | 'territory' | 'dungeons' | 'generals' | 'items';
  regionId?: RegionId;
}

export interface TodoSummary {
  total: number;
  byTab: Record<GameTab, number>;
  subCounts: {
    worldDispatch: number;
    territory: number;
    generals: number;
    items: number;
  };
  byRegionTerritory: Record<RegionId, number>;
  entries: TodoEntry[];
}

export function computeTodoSummary(params: {
  resources: PlayerResources;
  generals: UserGeneral[];
  partyUids: string[];
  items: UserItem[];
  itemMap: Record<string, ItemMaster>;
  dispatches: DispatchSlot[];
  clearedNodeIds: string[];
  nodes: NodeMaster[];
  regions: RegionEnv[];
  territories: TerritoriesMap;
  pendingTerritoryAny: number;
  citadel: CitadelState;
  tactics: TacticsState;
  dailyQuests: DailyQuestState;
  claimedBondIds: string[];
  gems: UserGem[];
  equippedGemUids: string[];
  relicLevels: Record<RelicId, number>;
  officeRank: number;
  totalPower: number;
  towerFloor: number;
}): TodoSummary {
  const {
    resources, generals, partyUids, items, itemMap, dispatches,
    clearedNodeIds, nodes, regions, territories, pendingTerritoryAny,
    citadel, tactics, dailyQuests, claimedBondIds, gems, equippedGemUids,
    relicLevels, officeRank, totalPower, towerFloor,
  } = params;

  const entries: TodoEntry[] = [];
  const byRegionTerritory = {} as Record<RegionId, number>;
  for (const r of regions) byRegionTerritory[r.id] = 0;

  // ── 1. 전략·던전 (map): 8대 영지 개발 + 거점 파견 수령
  let territoryCount = 0;
  if (pendingTerritoryAny > 0) {
    territoryCount += 1;
    entries.push({ id: 'terr_yield', label: '8대 영지 누적 자원 수령 가능', count: 1, tab: 'map', subView: 'territory' });
  }

  const minBuildGold = Math.min(...TERRITORY_BUILDINGS.map((b) => b.buildCost.gold));
  const minBuildWood = Math.min(...TERRITORY_BUILDINGS.map((b) => b.buildCost.wood));
  const minBuildIron = Math.min(...TERRITORY_BUILDINGS.map((b) => b.buildCost.iron));
  const canAffordAnyBuild = resources.gold >= minBuildGold && resources.wood >= minBuildWood && resources.iron >= minBuildIron;

  const busyStewards = new Set(
    (Object.values(territories) as { stewardGeneralUid?: string }[])
      .map((t) => t.stewardGeneralUid)
      .filter((id): id is string => Boolean(id))
  );
  const availableStewardCount = generals.filter(
    (g) => !partyUids.includes(g.uid) && !dispatches.some((d) => d.generalUid === g.uid) && !busyStewards.has(g.uid)
  ).length;

  let emptyBuildSlotsTotal = 0;
  let upgradeableBuildingsTotal = 0;
  let emptyStewardRegions = 0;
  let firstTerrRegion: RegionId | undefined;

  for (const r of regions) {
    const t = territories[r.id];
    const cleared = getRegionClearedCount(r.id, clearedNodeIds, nodes);
    const unlocked = getUnlockedTerritorySlots(r.id, cleared);
    if (unlocked.slots <= 0) continue;

    let regCnt = 0;
    for (let i = 0; i < unlocked.slots; i++) {
      const sl = t.slots[i];
      if (!sl) {
        if (canAffordAnyBuild) {
          emptyBuildSlotsTotal += 1;
          regCnt += 1;
        }
      } else if (sl.level < TERRITORY_BUILDING_MAX_LV) {
        const up = BUILDING_META_MAP[sl.buildingType].upgradeCost(sl.level);
        if (resources.gold >= up.gold && resources.wood >= up.wood && resources.iron >= up.iron) {
          upgradeableBuildingsTotal += 1;
          regCnt += 1;
        }
      }
    }

    if (unlocked.specialtyUnlocked && t.specialtyLv < TERRITORY_SPECIALTY_MAX_LV) {
      const sp = getSpecialtyUpgradeCost(t.specialtyLv);
      if (resources.gold >= sp.gold && resources.wood >= sp.wood && resources.iron >= sp.iron) {
        upgradeableBuildingsTotal += 1;
        regCnt += 1;
      }
    }

    if (!t.stewardGeneralUid && availableStewardCount > emptyStewardRegions) {
      emptyStewardRegions += 1;
      regCnt += 1;
    }

    byRegionTerritory[r.id] = regCnt;
    if (regCnt > 0 && !firstTerrRegion) firstTerrRegion = r.id;
  }

  if (emptyBuildSlotsTotal > 0) {
    territoryCount += emptyBuildSlotsTotal;
    entries.push({ id: 'terr_build', label: '영지 빈 부지에 건물 건설 가능', count: emptyBuildSlotsTotal, tab: 'map', subView: 'territory', regionId: firstTerrRegion });
  }
  if (upgradeableBuildingsTotal > 0) {
    territoryCount += upgradeableBuildingsTotal;
    entries.push({ id: 'terr_up', label: '영지 건물·특화건물 증축 가능', count: upgradeableBuildingsTotal, tab: 'map', subView: 'territory', regionId: firstTerrRegion });
  }
  if (emptyStewardRegions > 0) {
    territoryCount += emptyStewardRegions;
    entries.push({ id: 'terr_steward', label: '영지 내정관 임명 가능', count: emptyStewardRegions, tab: 'map', subView: 'territory', regionId: firstTerrRegion });
  }

  const now = Date.now();
  const worldDispatch = dispatches.filter((d) => now - d.startedAt >= 60000).length;
  if (worldDispatch > 0) {
    entries.push({ id: 'world_disp', label: '거점 방치 파견 보상 수령', count: worldDispatch, tab: 'map', subView: 'world' });
  }

  const mapCount = territoryCount + worldDispatch;

  // ── 2. 도감·내실 (codex): 역사 인연 보상 + 일일 군령 + 주조소 + 본성 4시설 + 병법서
  let codexCount = 0;
  const ownedMasterSet = new Set(generals.map((g) => g.masterId));
  const claimableBonds = HISTORICAL_BONDS.filter(
    (b) => !claimedBondIds.includes(b.id) && b.requiredIds.every((id) => ownedMasterSet.has(id))
  ).length;
  if (claimableBonds > 0) {
    codexCount += claimableBonds;
    entries.push({ id: 'codex_bonds', label: '역사 인연 달성 보상 수령', count: claimableBonds, tab: 'codex' });
  }

  const today = getTodayDateKey();
  const activeDaily = dailyQuests.dateKey === today
    ? dailyQuests
    : { dateKey: today, progress: { win_battles: 0, upgrade_item: 0, pvp_duel: 0 }, claimed: { win_battles: false, upgrade_item: false, pvp_duel: false } };
  const claimableDaily = DAILY_MISSIONS.filter(
    (m) => !activeDaily.claimed[m.id] && (activeDaily.progress[m.id] ?? 0) >= m.target
  ).length;
  if (claimableDaily > 0) {
    codexCount += claimableDaily;
    entries.push({ id: 'codex_daily', label: '일일 군령 완료 보상 수령', count: claimableDaily, tab: 'codex' });
  }

  const pendingMint = getPendingMintGold(citadel);
  if (pendingMint.gold > 0) {
    codexCount += 1;
    entries.push({ id: 'codex_mint', label: '주조소 누적 세금 수령', count: 1, tab: 'codex' });
  }

  const upgradeableCitadel = CITADEL_META.filter((b) => {
    const lv = citadel[b.key];
    if (lv >= CITADEL_MAX_LV) return false;
    const cost = b.nextCost(lv);
    return resources.gold >= cost.gold && resources.enhanceStone >= cost.enhanceStone;
  }).length;
  if (upgradeableCitadel > 0) {
    codexCount += upgradeableCitadel;
    entries.push({ id: 'codex_citadel', label: '본성 내정 시설 증축 가능', count: upgradeableCitadel, tab: 'codex' });
  }

  const researchableTactics = resources.tacticsPoints > 0
    ? TACTICS_META.filter((t) => {
        const lv = tactics[t.key];
        if (lv >= TACTIC_MAX_LV) return false;
        const cost = t.nextCost(lv);
        return resources.tacticsPoints >= cost.tacticsPoints && resources.gold >= cost.gold;
      }).length
    : 0;
  if (researchableTactics > 0) {
    codexCount += researchableTactics;
    entries.push({ id: 'codex_tactics', label: '병법서 연구 가능', count: researchableTactics, tab: 'codex' });
  }

  // ── 3. 신기·보옥 (relics): 관직 승급 + 보옥 합성 + 보옥 세공 + 빈 보옥 슬롯 + 천하 신기 강화
  let relicsCount = 0;
  const nextOffice = officeRank < OFFICE_RANKS.length - 1 ? OFFICE_RANKS[officeRank + 1] : null;
  if (
    nextOffice &&
    totalPower >= nextOffice.reqPower &&
    towerFloor >= nextOffice.reqTowerFloor &&
    generals.length >= nextOffice.reqGenerals
  ) {
    relicsCount += 1;
    entries.push({ id: 'relic_office', label: `[${nextOffice.title}] 관직 승급 가능`, count: 1, tab: 'relics' });
  }

  const gemGroupCounts: Record<string, { type: GemType; tier: GemTier; count: number }> = {};
  for (const g of gems) {
    if (g.tier >= 5) continue;
    const k = `${g.type}_${g.tier}`;
    if (!gemGroupCounts[k]) gemGroupCounts[k] = { type: g.type, tier: g.tier, count: 0 };
    gemGroupCounts[k].count += 1;
  }
  const synthCount = Object.values(gemGroupCounts).filter((x) => x.count >= 3).length;
  if (synthCount > 0) {
    relicsCount += synthCount;
    entries.push({ id: 'relic_synth', label: '보옥 3→1 상위 합성 가능', count: synthCount, tab: 'relics' });
  }

  if (resources.gemDust >= GEM_CRAFT_DUST_COST) {
    relicsCount += 1;
    entries.push({ id: 'relic_craft', label: '보옥 가루로 보옥 세공 가능', count: 1, tab: 'relics' });
  }

  const maxGemSlots = getOfficeMeta(officeRank).gemSlotsUnlocked;
  const emptyGemSlots = Math.max(0, maxGemSlots - equippedGemUids.length);
  const unequippedGems = gems.filter((g) => !equippedGemUids.includes(g.uid)).length;
  const equippableGems = Math.min(emptyGemSlots, unequippedGems);
  if (equippableGems > 0) {
    relicsCount += equippableGems;
    entries.push({ id: 'relic_gem_eq', label: '빈 보옥 슬롯에 각인 가능', count: equippableGems, tab: 'relics' });
  }

  const upgradeableRelics = RELICS_META.filter((r) => {
    if (officeRank < r.unlockOfficeRank) return false;
    const lv = relicLevels[r.id] ?? 0;
    if (lv >= r.maxLv) return false;
    const cost = getRelicUpgradeCost(lv);
    return resources.relicShards >= cost.relicShards && resources.gold >= cost.gold;
  }).length;
  if (upgradeableRelics > 0) {
    relicsCount += upgradeableRelics;
    entries.push({ id: 'relic_up', label: '천하 신기 강화 가능', count: upgradeableRelics, tab: 'relics' });
  }

  // ── 4. 소환 (summon): 10회 연속 소환 가능 횟수
  const summonCount = Math.floor(resources.gold / GACHA_COST_TEN);
  if (summonCount > 0) {
    entries.push({ id: 'summon_10', label: '영웅 10회 연속 소환 가능', count: summonCount, tab: 'summon' });
  }

  // ── 5. 장수·장비 (roster)
  const partyGens = partyUids
    .map((uid) => generals.find((g) => g.uid === uid))
    .filter((g): g is UserGeneral => Boolean(g));

  let upgradeablePartyGens = 0;
  for (const g of partyGens) {
    const gIdx = GENERAL_GRADES.indexOf(g.grade);
    if (g.step < 3) {
      const c = STEP_COSTS[gIdx][g.step as 1 | 2];
      if (resources.enhanceStone >= c.enhanceStone && resources.gold >= c.gold) upgradeablePartyGens += 1;
    } else if (gIdx < GENERAL_GRADES.length - 1) {
      const p = GENERAL_PROMOTE_COSTS[gIdx];
      if (resources.promoteStone >= p.promoteStone && g.shards + resources.universalShards >= p.shards) {
        upgradeablePartyGens += 1;
      }
    }
  }
  const maxOverflowCount = generals.filter((g) => g.grade === 'MR' && g.shards > 0).length;
  const generalsSubCount = upgradeablePartyGens + maxOverflowCount;
  if (upgradeablePartyGens > 0) {
    entries.push({ id: 'roster_gen', label: '출전 장수 강화·승급 가능', count: upgradeablePartyGens, tab: 'roster', subView: 'generals' });
  }
  if (maxOverflowCount > 0) {
    entries.push({ id: 'roster_ur', label: '신화(MR) 초과 조각 → 만능 전환', count: maxOverflowCount, tab: 'roster', subView: 'generals' });
  }

  // 장비 서브탭: 빈 슬롯 장착 가능 + 장착 장비 강화/승급 가능 + 분해 5개 이상
  const slots: ItemSlot[] = ['weapon', 'armor', 'horse', 'treasure'];
  const unequippedBySlot: Record<ItemSlot, number> = { weapon: 0, armor: 0, horse: 0, treasure: 0 };
  for (const it of items) {
    if (!it.equippedGeneralUid && itemMap[it.masterId]) {
      unequippedBySlot[itemMap[it.masterId].slot] += 1;
    }
  }
  let emptyEquipFillable = 0;
  for (const sl of slots) {
    const emptyCnt = partyGens.filter((g) => !g.equippedItems[sl]).length;
    emptyEquipFillable += Math.min(emptyCnt, unequippedBySlot[sl]);
  }

  const forgeDiscount = Math.min(48, citadel.forgeLv * 6);
  let upgradeableEquippedItems = 0;
  for (const g of partyGens) {
    for (const iUid of Object.values(g.equippedItems)) {
      const it = items.find((x) => x.uid === iUid);
      if (!it) continue;
      const idx = ITEM_GRADES.indexOf(it.grade);
      if (it.step < 3) {
        const raw = STEP_COSTS[idx][it.step as 1 | 2];
        const goldCost = Math.max(100, Math.round(raw.gold * (1 - forgeDiscount / 100)));
        if (resources.enhanceStone >= raw.enhanceStone && resources.gold >= goldCost) {
          upgradeableEquippedItems += 1;
        }
      } else if (idx < ITEM_GRADES.length - 1) {
        const p = ITEM_PROMOTE_COSTS[idx];
        const sl = itemMap[it.masterId]?.slot;
        const fodderAvail = items.filter((f) => f.uid !== it.uid && !f.isLocked && !f.equippedGeneralUid && itemMap[f.masterId]?.slot === sl).length;
        if (resources.promoteStone >= p.promoteStone && fodderAvail >= p.fodderCount) {
          upgradeableEquippedItems += 1;
        }
      }
    }
  }

  const dismantlableCount = items.filter(
    (i) => (i.grade === 'COMMON' || i.grade === 'RARE') && !i.equippedGeneralUid && !i.isLocked && !i.substats.some((s) => s.tier === 'gold')
  ).length;
  const dismantleFlag = dismantlableCount >= 5 ? 1 : 0;

  const itemsSubCount = emptyEquipFillable + upgradeableEquippedItems + dismantleFlag;
  if (emptyEquipFillable > 0) {
    entries.push({ id: 'roster_eq_empty', label: '파티 빈 칸에 장비 장착 가능', count: emptyEquipFillable, tab: 'roster', subView: 'items' });
  }
  if (upgradeableEquippedItems > 0) {
    entries.push({ id: 'roster_eq_up', label: '장착 장비 강화·승급 가능', count: upgradeableEquippedItems, tab: 'roster', subView: 'items' });
  }
  if (dismantleFlag > 0) {
    entries.push({ id: 'roster_dismantle', label: `미장착 일반/희귀 장비 ${dismantlableCount}개 분해 가능`, count: 1, tab: 'roster', subView: 'items' });
  }

  const rosterCount = generalsSubCount + itemsSubCount;

  const byTab: Record<GameTab, number> = {
    map: mapCount,
    battle: 0,
    codex: codexCount,
    relics: relicsCount,
    summon: summonCount,
    roster: rosterCount,
    social: 0,
  };

  const total = mapCount + codexCount + relicsCount + summonCount + rosterCount;

  return {
    total,
    byTab,
    subCounts: {
      worldDispatch,
      territory: territoryCount,
      generals: generalsSubCount,
      items: itemsSubCount,
    },
    byRegionTerritory,
    entries,
  };
}
