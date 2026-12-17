export type GeneralGrade = 'N' | 'R' | 'SR' | 'SSR' | 'UR';
export type ItemGrade = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
export type StepLevel = 1 | 2 | 3;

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
  initialGrade: GeneralGrade;
  tags: TraitTag[];
  image: string; // empty string uses rich ink-seal portrait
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
  x: number; // world map %
  y: number; // world map %
  rx: number; // region-focused map %
  ry: number; // region-focused map %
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
  dispatchedNodeId?: string;
  equippedItems: Partial<Record<ItemSlot, string>>;
}

export interface UserItem {
  uid: string;
  masterId: string;
  grade: ItemGrade;
  step: StepLevel;
  substats: Substat[];
  equippedGeneralUid?: string;
  isLocked: boolean;
}

export interface DispatchSlot {
  nodeId: string;
  generalUid: string;
  startedAt: number;
}

export interface TradeOffer {
  id: string;
  sellerNickname: string;
  isMine: boolean;
  offerType: 'item' | 'shards';
  itemMasterId?: string;
  itemGrade?: ItemGrade;
  itemUid?: string;
  generalMasterId?: string;
  shardCount?: number;
  wantGold: number;
  status: 'open' | 'completed';
  createdAt: number;
}
