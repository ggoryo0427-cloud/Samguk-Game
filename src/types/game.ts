export type GeneralGrade = 'N' | 'R' | 'SR' | 'SSR' | 'UR' | 'LR' | 'MR';
export type ItemGrade = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC' | 'ANCIENT' | 'CELESTIAL';
export type StepLevel = 1 | 2 | 3;
export type WorldDifficulty = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type PlayMode = 'multi' | 'solo';

export type GeneralRole = '수호' | '맹장' | '기습' | '책사' | '지원' | '변칙';
export type TraitTag = '야심' | '의리' | '광기' | '지략' | '기인' | '풍류' | '대식가' | '노장';
export type ItemSlot = 'weapon' | 'armor' | 'horse' | 'treasure';
export type SetId =
  | 'flame'
  | 'gale'
  | 'ironwall'
  | 'veteran'
  | 'frost'
  | 'shadow'
  | 'radiance'
  | 'berserk';

export type RegionId =
  | 'chibi_heat'
  | 'xiliang_gale'
  | 'hanzhong_fog'
  | 'nanman_swamp'
  | 'youzhou_frost'
  | 'guandu_wall'
  | 'jingzhou_rain'
  | 'luoyang_night';

export type NodeType = 'battle' | 'tavern' | 'dispatch' | 'boss';

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  critDmg: number;
  effHit: number;
  effRes: number;
}

export type StatKey = keyof Stats;

export interface BranchOption {
  id: string;
  name: string;
  desc: string;
  effectKey: string;
  value: number;
}

export interface GeneralMaster {
  id: string;
  name: string;
  hanja: string;
  role: GeneralRole;
  tags: TraitTag[];
  image: string;
  baseStats: Stats;
  skill: {
    name: string;
    target: 'single' | 'front' | 'back' | 'all' | 'ally_all';
    multiplier: number;
    status?: 'burn' | 'poison' | 'stun' | 'def_down' | 'shield' | 'spd_up' | 'reflect';
    statusChance?: number;
  };
  srBranches: [BranchOption, BranchOption];
  urBranches: [BranchOption, BranchOption];
}

export interface ItemMaster {
  id: string;
  name: string;
  slot: ItemSlot;
  setId: SetId;
  image: string;
  mainStat: StatKey;
  baseValue: number;
  uniqueEffect: {
    key: string;
    desc: string;
    lv1Value: number;
    lv2Value: number;
    mythicBonus: string;
  };
}

export interface Substat {
  stat: StatKey;
  value: number;
  tier: 'common' | 'high' | 'gold';
}

export interface RegionEnv {
  id: RegionId;
  name: string;
  shortName: string;
  desc: string;
  bonusTags: TraitTag[];
  accentColor: string;
}

export interface NodeMaster {
  id: string;
  regionId: RegionId;
  name: string;
  type: NodeType;
  tier: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
  neighbors: string[];
  enemies: string[];
  bossGimmick?: 'iron_shield' | 'lightning_cc' | 'blood_reflect' | 'back_snipe' | 'speed_frenzy';
}

export interface UserGeneral {
  uid: string;
  masterId: string;
  grade: GeneralGrade;
  step: StepLevel;
  shards: number;
  srBranchId?: string;
  urBranchId?: string;
  lrBranchId?: string;
  mrBranchId?: string;
  transcendLv?: number;
  exclusiveLv?: number;
  dispatchedNodeId?: string;
  equippedItems: Partial<Record<ItemSlot, string>>;
}

export interface UserItem {
  uid: string;
  masterId: string;
  grade: ItemGrade;
  step: StepLevel;
  substats: Substat[];
  transcendLv?: number;
  equippedGeneralUid?: string;
  isLocked: boolean;
}

export interface DispatchSlot {
  nodeId: string;
  generalUid: string;
  startedAt: number;
}

export interface SummonResultEntry {
  id: string;
  masterId: string;
  name: string;
  hanja: string;
  role: GeneralRole;
  image: string;
  pulledGrade: GeneralGrade;
  outcome: 'new' | 'grade_up' | 'shards' | 'universal_shards';
  previousGrade?: GeneralGrade;
  shardsGained: number;
}

export type CitadelBuildingKey = 'mintLv' | 'barracksLv' | 'forgeLv' | 'warRoomLv';

export interface CitadelState {
  mintLv: number;
  barracksLv: number;
  forgeLv: number;
  warRoomLv: number;
  lastMintClaimAt: number;
}

export type TacticKey = 'galeLv' | 'ironLv' | 'flameLv';

export interface TacticsState {
  galeLv: number;
  ironLv: number;
  flameLv: number;
}

export type DailyMissionId = 'win_battles' | 'upgrade_item' | 'pvp_duel';

export interface DailyQuestState {
  dateKey: string;
  progress: Record<DailyMissionId, number>;
  claimed: Record<DailyMissionId, boolean>;
}

export interface RegionRecord {
  risk: number;
  rounds: number;
  updatedAt: number;
}

export interface RemoteDeckUnit {
  masterId: string;
  grade: GeneralGrade;
  step: StepLevel;
  srBranchId?: string;
  urBranchId?: string;
  lrBranchId?: string;
  mrBranchId?: string;
  transcendLv?: number;
}

// ── v8 5대 전투력 파이프라인 타입
export type GemType = 'atk' | 'hp' | 'def' | 'spd' | 'crit';
export type GemTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface UserGem {
  uid: string;
  type: GemType;
  tier: GemTier;
}

export type RelicId = 'imperial_seal' | 'azure_dragon' | 'vermilion_bird' | 'black_tortoise' | 'white_tiger' | 'taiping_scroll';

export type DungeonId = 'gold_convoy' | 'gem_mine' | 'ancient_ruins' | 'tactics_academy';

export type TerritoryBuildingType =
  | 'lumber_mill'
  | 'iron_mine'
  | 'market'
  | 'gem_quarry'
  | 'relic_dig'
  | 'training_ground'
  | 'fortress_wall';

export interface TerritorySlot {
  buildingType: TerritoryBuildingType;
  level: number;
}

export interface RegionTerritoryState {
  slots: (TerritorySlot | null)[];
  specialtyLv: number;
  stewardGeneralUid?: string;
  defenseLv?: number; // 성벽·화살탑 방어 시설 Lv.0~5
}

export interface PendingInvasion {
  id: string;
  regionId: RegionId;
  attackerId: string;
  attackerName: string;
  attackerPower: number;
  createdAt: number;
  expiresAt: number;
}

export type TerritoriesMap = Record<RegionId, RegionTerritoryState>;

export interface PowerBreakdown {
  total: number;
  generals: number;
  equipmentAndGems: number;
  codexAndBonds: number;
  relics: number;
  officeAndCitadel: number;
  territory: number;
  tactics: number;
}

export interface AccountBuffs {
  atkPct: number;
  hpPct: number;
  defPct: number;
  flatAtk: number;
  flatHp: number;
  flatDef: number;
  flatSpd: number;
  flatCritRate: number;
  flatCritDmg: number;
}

export interface RemotePlayerProfile {
  id: string;
  nickname: string;
  isBot?: boolean;
  styleTag?: string;
  officeRank: number;
  power: number;
  powerBreakdown?: PowerBreakdown;
  pvpPoints: number;
  pvpWins: number;
  pvpLosses: number;
  towerFloor: number;
  deck: RemoteDeckUnit[];
  regionRecords: Partial<Record<RegionId, RegionRecord>>;
  updatedAt: number;
}

export interface RemoteRaidEntry {
  userId: string;
  nickname: string;
  maxDamage: number;
  isBot?: boolean;
}

// ── v9.29 신수 동행 · 보물 지도 원정대 타입
export type BeastId = 'qinglong' | 'baihu' | 'zhuque' | 'xuanwu' | 'qilin';

export type TreasureMapTier = 'common' | 'rare' | 'mythic';

export interface TreasureExpedition {
  id: string;
  tier: TreasureMapTier;
  generalUids: string[];
  startedAt: number;
  durationMs: number;
}

// ── v9.31 영지·내실 엔드게임 팩 타입 (무극 병법)
export type InfiniteTacticKey = 'atkLv' | 'hpLv' | 'defLv' | 'critDmgLv';

export interface InfiniteTacticsState {
  atkLv: number;
  hpLv: number;
  defLv: number;
  critDmgLv: number;
}
