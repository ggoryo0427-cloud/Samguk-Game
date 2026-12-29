import type {
  AccountBuffs,
  BeastId,
  CitadelState,
  GeneralGrade,
  TacticsState,
  GeneralMaster,
  ItemGrade,
  ItemMaster,
  NodeMaster,
  RegionId,
  SetId,
  Stats,
  StepLevel,
  UserGeneral,
  UserItem,
  WorldDifficulty,
} from '../types/game';
import { getWorldDifficultyMeta } from './dropSystem';
import { getExclusiveRelicEffect } from './exclusiveSystem';
import { LR_TRANSCEND_BRANCHES, MR_TRANSCEND_BRANCHES } from './upgradeSystem';
import { evaluatePartySynergies, type EvaluatedSynergy } from './progressionSystem';
import { BEAST_MAP } from './extraContentSystem';
import { clampTranscendLv, getTranscendStatMult } from './transcendSystem';

export type DecreeId =
  | 'enemy_atk_up'
  | 'heal_down'
  | 'turn_limit_10'
  | 'enemy_res_up'
  | 'front_def_down'
  | 'crit_dmg_half';

export interface StatusEffect {
  type: 'burn' | 'poison' | 'stun' | 'def_down' | 'spd_up' | 'reflect';
  duration: number;
  sourceAtk: number;
}

export interface ActiveItemEffect {
  key: string;
  value: number;
  isMythic: boolean;
}

export interface BattleUnit {
  uid: string;
  masterId: string;
  name: string;
  hanja: string;
  image: string;
  team: 'ally' | 'enemy';
  position: 'front' | 'back';
  slotIndex: number;
  grade: GeneralGrade;
  transcendLv: number;
  isBoss: boolean;
  master: GeneralMaster;
  stats: Stats;
  maxHp: number;
  currentHp: number;
  shield: number;
  gauge: number;
  fury: number;
  alive: boolean;
  activeSets: Partial<Record<SetId, number>>;
  itemEffects: ActiveItemEffect[];
  activeBranchKeys: string[]; // resolved effectKeys from srBranchId & urBranchId
  statuses: StatusEffect[];
  surviveUsed: boolean;
  veteranStacks: number;
  critAtkStacks: number;
  synergyLifestealPct: number;
  synergyRegenPct: number;
  synergyOldTimerPct: number;
  tacticBackBonusPct: number;
  tacticReflectPct: number;
  tacticDotBonusPct: number;
  hitImmuneCharges: number;
  frostSlowDebuff: boolean;
  exclusiveLv: number;
  indomitableStacks: number;
  damageDealt: number;
  damageTaken: number;
  healingDone: number;
}

export interface BattleLogEntry {
  round: number;
  actorUid?: string;
  targetUid?: string;
  actorName: string;
  actorImage?: string;
  message: string;
  damage?: number;
  isCrit?: boolean;
  skillName?: string;
  type: 'attack' | 'skill' | 'dot' | 'gimmick' | 'system';
}

export interface BattleState {
  round: number;
  tickCount: number;
  regionId: RegionId;
  bossGimmick?: NodeMaster['bossGimmick'];
  decrees: DecreeId[];
  units: BattleUnit[];
  logs: BattleLogEntry[];
  lastEvent?: BattleLogEntry;
  status: 'ongoing' | 'victory' | 'defeat';
  totalAllyDamage: number;
  allyBeast?: { id: BeastId; level: number };
  isImmortalBoss?: boolean;
  maxRounds?: number;
  towerFloor?: number;
  dungeonTier?: number;
}

const GENERAL_GRADE_MULT: Record<GeneralGrade, number> = { N: 1.0, R: 1.35, SR: 1.8, SSR: 2.4, UR: 3.2, LR: 4.5, MR: 6.5 };
const ITEM_GRADE_MULT: Record<ItemGrade, number> = { COMMON: 1.0, RARE: 1.35, EPIC: 1.8, LEGENDARY: 2.4, MYTHIC: 3.2, ANCIENT: 4.5, CELESTIAL: 6.5 };
const STEP_MULT: Record<StepLevel, number> = { 1: 1.0, 2: 1.1, 3: 1.22 };

const REGION_LABEL: Record<RegionId, string> = {
  chibi_heat: '적벽 열기',
  xiliang_gale: '서량 광풍',
  hanzhong_fog: '한중 안개',
  nanman_swamp: '남만 독기',
  youzhou_frost: '유주 한파',
  guandu_wall: '관도 공성',
  jingzhou_rain: '형주 강우',
  luoyang_night: '낙양 야습',
};

export function calculateUnitStats(
  master: GeneralMaster,
  userGen: Pick<UserGeneral, 'grade' | 'step' | 'transcendLv'>,
  equippedItems: { instance: UserItem; master: ItemMaster }[]
): { stats: Stats; activeSets: Partial<Record<SetId, number>>; itemEffects: ActiveItemEffect[] } {
  const trLv = userGen.grade === 'MR' ? clampTranscendLv(userGen.transcendLv) : 0;
  const gradeMult = GENERAL_GRADE_MULT[userGen.grade];
  const stepMult = STEP_MULT[userGen.step];
  const totalMult = gradeMult * stepMult * getTranscendStatMult(trLv);

  const stats: Stats = {
    hp: Math.round(master.baseStats.hp * totalMult),
    atk: Math.round(master.baseStats.atk * totalMult),
    def: Math.round(master.baseStats.def * totalMult),
    spd: Math.round(master.baseStats.spd + (gradeMult - 1) * 8 + trLv * 3),
    critRate: Math.min(100, master.baseStats.critRate + trLv * 2),
    critDmg: master.baseStats.critDmg + trLv * 8,
    effHit: master.baseStats.effHit + trLv * 4,
    effRes: master.baseStats.effRes + trLv * 4,
  };

  const setCounts: Partial<Record<SetId, number>> = {};
  const itemEffects: ActiveItemEffect[] = [];

  for (const { instance, master: itemMaster } of equippedItems) {
    const iTrLv = instance.grade === 'CELESTIAL' ? clampTranscendLv(instance.transcendLv) : 0;
    const itemMult = ITEM_GRADE_MULT[instance.grade] * STEP_MULT[instance.step] * getTranscendStatMult(iTrLv);
    stats[itemMaster.mainStat] += Math.round(itemMaster.baseValue * itemMult);
    for (const sub of instance.substats) stats[sub.stat] += sub.value;
    setCounts[itemMaster.setId] = (setCounts[itemMaster.setId] ?? 0) + 1;

    const isHigh = instance.grade === 'LEGENDARY' || instance.grade === 'MYTHIC' || instance.grade === 'ANCIENT' || instance.grade === 'CELESTIAL';
    const baseTierBoost = instance.grade === 'CELESTIAL' ? 1.5 : instance.grade === 'ANCIENT' ? 1.25 : 1.0;
    const tierBoost = baseTierBoost * (1 + iTrLv * 0.08);
    itemEffects.push({
      key: itemMaster.uniqueEffect.key,
      value: Math.round((isHigh ? itemMaster.uniqueEffect.lv2Value : itemMaster.uniqueEffect.lv1Value) * tierBoost),
      isMythic: instance.grade === 'MYTHIC' || instance.grade === 'ANCIENT' || instance.grade === 'CELESTIAL',
    });
  }

  for (const eff of itemEffects) {
    if (eff.key === 'spd_to_atk') stats.atk += Math.round((stats.spd * eff.value) / 100);
    if (eff.key === 'crit_cdmg_up') stats.critDmg += eff.value;
    if (eff.key === 'cc_resist_aura') stats.effRes += eff.value;
  }

  // 8대 세트 2세트 효과
  if ((setCounts.flame ?? 0) >= 2) stats.effHit += 20;
  if ((setCounts.gale ?? 0) >= 2) stats.spd += 15;
  if ((setCounts.ironwall ?? 0) >= 2) {
    stats.hp = Math.round(stats.hp * 1.18);
    stats.def = Math.round(stats.def * 1.18);
  }
  if ((setCounts.veteran ?? 0) >= 2) stats.atk = Math.round(stats.atk * 1.15);
  if ((setCounts.frost ?? 0) >= 2) {
    stats.def = Math.round(stats.def * 1.15);
    stats.effHit += 15;
  }
  if ((setCounts.shadow ?? 0) >= 2) stats.critRate += 15;
  if ((setCounts.radiance ?? 0) >= 2) {
    stats.hp = Math.round(stats.hp * 1.15);
    stats.effRes += 20;
  }
  if ((setCounts.berserk ?? 0) >= 2) stats.critDmg += 25;

  return { stats, activeSets: setCounts, itemEffects };
}

export interface UnitSetupInput {
  uid: string;
  master: GeneralMaster;
  grade: GeneralGrade;
  step: StepLevel;
  srBranchId?: string;
  urBranchId?: string;
  lrBranchId?: string;
  mrBranchId?: string;
  transcendLv?: number;
  exclusiveLv?: number;
  equippedItems?: { instance: UserItem; master: ItemMaster }[];
  isBoss?: boolean;
}

const getEffectVal = (u: BattleUnit, key: string) =>
  u.itemEffects.filter((e) => e.key === key).reduce((s, e) => s + e.value, 0);
const hasBranch = (u: BattleUnit, key: string) => u.activeBranchKeys.includes(key);

const ROLE_VIRTUAL_SET: Record<GeneralMaster['role'], SetId> = {
  수호: 'ironwall',
  맹장: 'veteran',
  기습: 'gale',
  책사: 'flame',
  지원: 'radiance',
  변칙: 'shadow',
};

const GRADE_TIER_IDX: Record<GeneralGrade, number> = {
  N: 0, R: 1, SR: 2, SSR: 3, UR: 4, LR: 5, MR: 6,
};

/** AI/PvP 상대 장수의 역할·등급에 맞춘 가상 4부위 장비 고유 옵션 생성 */
function buildVirtualItemEffects(
  role: GeneralMaster['role'],
  grade: GeneralGrade
): { key: string; value: number; isMythic: boolean }[] {
  const idx = GRADE_TIER_IDX[grade] ?? 0;
  // N(0.45) → R(0.6) → SR(0.75) → SSR(0.95) → UR(1.15) → LR(1.35) → MR(1.55)
  const mult = [0.45, 0.6, 0.75, 0.95, 1.15, 1.35, 1.55][idx] ?? 1.0;
  const isMythic = idx >= 4;
  const v = (base: number) => Math.max(1, Math.round(base * mult));

  switch (role) {
    case '수호':
      return [
        { key: 'dmg_reduction', value: Math.min(28, v(16)), isMythic },
        { key: 'crit_dmg_reduce', value: Math.min(35, v(20)), isMythic },
        { key: 'thorns', value: Math.min(26, v(16)), isMythic },
        { key: 'start_shield', value: Math.min(28, v(15)), isMythic },
      ];
    case '맹장':
      return [
        { key: 'lifesteal', value: Math.min(24, v(14)), isMythic },
        { key: 'basic_boost', value: Math.min(40, v(24)), isMythic },
        { key: 'shield_dmg', value: Math.min(55, v(32)), isMythic },
        { key: 'dmg_reduction', value: Math.min(18, v(10)), isMythic },
      ];
    case '기습':
      return [
        { key: 'first_turn_boost', value: Math.min(28, v(16)), isMythic },
        { key: 'shield_dmg', value: Math.min(55, v(32)), isMythic },
        { key: 'lifesteal', value: Math.min(20, v(12)), isMythic },
        { key: 'crit_dmg_reduce', value: Math.min(20, v(12)), isMythic },
      ];
    case '책사':
      return [
        { key: 'hit_burn', value: Math.min(45, v(26)), isMythic },
        { key: 'skill_cd_down', value: Math.min(25, v(14)), isMythic },
        { key: 'dmg_reduction', value: Math.min(18, v(10)), isMythic },
        { key: 'turn_heal', value: Math.min(12, v(7)), isMythic },
      ];
    case '지원':
      return [
        { key: 'heal_power', value: Math.min(42, v(24)), isMythic },
        { key: 'turn_heal', value: Math.min(15, v(9)), isMythic },
        { key: 'dmg_reduction', value: Math.min(20, v(12)), isMythic },
        ...(idx >= 3 ? [{ key: 'revive_once', value: Math.min(50, v(30)), isMythic }] : []),
      ];
    case '변칙':
    default:
      return [
        { key: 'hit_attacker_burn', value: Math.min(45, v(26)), isMythic },
        { key: 'crit_dmg_reduce', value: Math.min(30, v(18)), isMythic },
        { key: 'dmg_reduction', value: Math.min(20, v(12)), isMythic },
        { key: 'turn_heal', value: Math.min(12, v(7)), isMythic },
      ];
  }
}

const applyRegionEnv = (
  u: BattleUnit,
  regionId: RegionId
) => {
  if (regionId === 'xiliang_gale' && u.stats.spd >= 130) {
    u.stats.atk = Math.round(u.stats.atk * 1.25);
    u.stats.critRate = Math.min(100, u.stats.critRate + 15);
  } else if (regionId === 'nanman_swamp') {
    u.stats.effHit += 25;
  } else if (regionId === 'youzhou_frost') {
    u.stats.spd = Math.max(60, Math.round(u.stats.spd * 0.85));
    u.stats.def = Math.round(u.stats.def * 1.2);
  } else if (regionId === 'guandu_wall' && u.position === 'front') {
    u.stats.def = Math.round(u.stats.def * 1.35);
    u.shield += Math.round(u.maxHp * 0.15);
  } else if (regionId === 'luoyang_night') {
    u.stats.critRate = Math.min(100, u.stats.critRate + 20);
    u.stats.critDmg += 30;
    if (u.position === 'back') u.stats.atk = Math.round(u.stats.atk * 1.2);
  }
};

export function createBattleState(params: {
  allies: UnitSetupInput[];
  enemies: UnitSetupInput[];
  regionId: RegionId;
  bossGimmick?: NodeMaster['bossGimmick'];
  decrees: DecreeId[];
  allyCitadel?: CitadelState;
  allyTactics?: TacticsState;
  allyAccountBuffs?: AccountBuffs;
  worldDifficulty?: WorldDifficulty;
  enemyStatScale?: number;
  enemyCritBonus?: number;
  enemyCritDmgBonus?: number;
  enemyEffResBonus?: number;
  enemyPowerRatioToAlly?: number;
  allyDefenseSupport?: { towerLv: number; hasSteward: boolean };
  allyBeast?: { id: BeastId; level: number };
  isImmortalBoss?: boolean;
  maxRounds?: number;
  towerFloor?: number;
  dungeonTier?: number;
}): BattleState {
  const isPowerMatch = typeof params.enemyPowerRatioToAlly === 'number' && params.enemyPowerRatioToAlly > 0;
  const buildUnits = (list: UnitSetupInput[], team: 'ally' | 'enemy'): BattleUnit[] => {
    const teamMasters = list.slice(0, 5).map((x) => x.master);
    const activeSyns: EvaluatedSynergy[] = evaluatePartySynergies(teamMasters).filter((s) => s.tier >= 2);
    const synTier = (tag: string) => activeSyns.find((s) => s.tag === tag)?.tier ?? 0;
    const cit = team === 'ally' ? params.allyCitadel : undefined;
    const tac = team === 'ally' ? params.allyTactics : undefined;
    const acc = team === 'ally' ? params.allyAccountBuffs : undefined;
    const rawUnits = list.slice(0, 5).map((input, idx) => {
      const { stats, activeSets, itemEffects } = calculateUnitStats(
        input.master,
        { grade: input.grade, step: input.step, transcendLv: input.transcendLv },
        input.equippedItems ?? []
      );
      const position: 'front' | 'back' = idx < 2 ? 'front' : 'back';

      const activeBranchKeys: string[] = [];
      if (input.srBranchId) {
        const b = input.master.srBranches.find((x) => x.id === input.srBranchId);
        if (b) activeBranchKeys.push(b.effectKey);
      }
      if (input.urBranchId) {
        const b = input.master.urBranches.find((x) => x.id === input.urBranchId);
        if (b) activeBranchKeys.push(b.effectKey);
      }
      if (input.lrBranchId) {
        const b = LR_TRANSCEND_BRANCHES.find((x) => x.id === input.lrBranchId);
        if (b) activeBranchKeys.push(b.effectKey);
      }
      if (input.mrBranchId) {
        const b = MR_TRANSCEND_BRANCHES.find((x) => x.id === input.mrBranchId);
        if (b) activeBranchKeys.push(b.effectKey);
      }

      if (activeBranchKeys.includes('start_spd')) stats.spd += 25;
      if (activeBranchKeys.includes('start_crit')) stats.critRate += 25;

      // 장수 전용 신물 역할 보너스 적용
      const exLv = Math.max(0, Math.min(5, Math.floor(input.exclusiveLv ?? 0)));
      if (exLv > 0) {
        const ex = getExclusiveRelicEffect(input.master, exLv);
        if (ex.roleBonusKey === 'atk_pct') stats.atk = Math.round(stats.atk * (1 + ex.roleBonusVal / 100));
        if (ex.roleBonusKey === 'crit_dmg') stats.critDmg += ex.roleBonusVal;
        if (ex.roleBonusKey === 'eff_hit') stats.effHit += ex.roleBonusVal;
      }

      // PvE 던전 · 탑 · 레이드 적군 스탯 스케일 보정 (전력 동기화 PvP/공성전 시에는 아래 동기화 블록 사용)
      if (!isPowerMatch && team === 'enemy' && params.enemyStatScale && params.enemyStatScale !== 1) {
        const sc = params.enemyStatScale;
        stats.hp = Math.round(stats.hp * sc);
        stats.atk = Math.round(stats.atk * sc);
        stats.def = Math.round(stats.def * sc);
        stats.spd = Math.round(stats.spd + Math.min(60, Math.max(0, sc - 1) * 6));
      }

      // PvE 추가 치명타 · 치피 · 저항 보정
      if (!isPowerMatch && team === 'enemy') {
        if (params.enemyCritBonus) stats.critRate = Math.min(90, stats.critRate + params.enemyCritBonus);
        if (params.enemyCritDmgBonus) stats.critDmg += params.enemyCritDmgBonus;
        if (params.enemyEffResBonus) stats.effRes = Math.min(90, stats.effRes + params.enemyEffResBonus);
      }

      // 5단계 월드 난이도 적군 스탯 보정
      if (!isPowerMatch && team === 'enemy' && params.worldDifficulty && params.worldDifficulty > 1) {
        const diffMeta = getWorldDifficultyMeta(params.worldDifficulty);
        stats.hp = Math.round(stats.hp * diffMeta.statMult);
        stats.atk = Math.round(stats.atk * diffMeta.statMult);
        stats.def = Math.round(stats.def * diffMeta.statMult);
        stats.spd = Math.round(stats.spd + diffMeta.spdBonus);
        stats.critRate = Math.min(85, stats.critRate + diffMeta.critBonus);
        stats.critDmg += diffMeta.critDmgBonus;
        stats.effRes = Math.min(90, stats.effRes + diffMeta.effResBonus);
      }

      // 군령 제약
      if (team === 'enemy') {
        if (params.decrees.includes('enemy_atk_up')) stats.atk = Math.round(stats.atk * 1.25);
        if (params.decrees.includes('enemy_res_up')) stats.effRes += 50;
        if (input.isBoss) {
          stats.hp = Math.round(stats.hp * 2.5);
          if (params.bossGimmick === 'speed_frenzy') stats.spd = Math.round(stats.spd * 1.45);
        }
      } else {
        if (params.decrees.includes('front_def_down') && position === 'front') stats.def = Math.round(stats.def * 0.65);
        if (params.decrees.includes('crit_dmg_half')) stats.critDmg = Math.max(110, Math.round(stats.critDmg * 0.5));
      }

      // 8대 전장 환경은 전력 동기화(PvP/공성전) 완료 후 양 팀에 동일하게 적용
      const envShield = 0;

      const startShieldPct = itemEffects.filter((e) => e.key === 'start_shield').reduce((s, e) => s + e.value, 0);
      const startGaugeBonus =
        ((activeSets.gale ?? 0) >= 4 ? 300 : 0) +
        itemEffects.filter((e) => e.key === 'first_turn_boost').reduce((s, e) => s + e.value * 10, 0);

      // 계정 영구 내실(도감·인연·보옥·천하신기·관직) 실전 적용
      if (acc) {
        stats.atk = Math.round((stats.atk + acc.flatAtk) * (1 + acc.atkPct / 100));
        stats.hp = Math.round((stats.hp + acc.flatHp) * (1 + acc.hpPct / 100));
        stats.def = Math.round((stats.def + acc.flatDef) * (1 + acc.defPct / 100));
        stats.spd += acc.flatSpd;
        stats.critRate = Math.min(100, stats.critRate + acc.flatCritRate);
        stats.critDmg += acc.flatCritDmg;
      }

      // 본성 병영(공/체 영구 보너스)
      if (cit && cit.barracksLv > 0) {
        stats.atk = Math.round(stats.atk * (1 + cit.barracksLv * 0.05));
        stats.hp = Math.round(stats.hp * (1 + cit.barracksLv * 0.05));
      }

      // 병법서 3갈래 효과
      let tacticStartGauge = 0;
      let tacticStartShield = 0;
      let tacticStartFury = 0;
      let tacticBackBonusPct = 0;
      let tacticReflectPct = 0;
      let tacticDotBonusPct = 0;
      if (tac) {
        if (tac.galeLv > 0) {
          tacticStartGauge += tac.galeLv * 35;
          stats.spd += tac.galeLv * 4;
          tacticBackBonusPct += tac.galeLv * 5;
        }
        if (tac.ironLv > 0) {
          if (position === 'front') stats.def = Math.round(stats.def * (1 + tac.ironLv * 0.07));
          tacticStartShield += Math.round((stats.hp * tac.ironLv * 4) / 100);
          tacticReflectPct += tac.ironLv * 3;
        }
        if (tac.flameLv > 0) {
          tacticDotBonusPct += tac.flameLv * 10;
          stats.effHit += tac.flameLv * 5;
          tacticStartFury += tac.flameLv * 7;
        }
      }

      // 8대 장수 태그 시너지
      let synShield = 0;
      let synFury = 0;
      let synLifesteal = 0;
      let synRegen = 0;
      let synOldTimer = 0;
      if (synTier('의리') > 0) {
        const t3 = synTier('의리') === 3;
        synShield += Math.round(stats.hp * (t3 ? 0.2 : 0.1));
        stats.def = Math.round(stats.def * (t3 ? 1.16 : 1.08));
      }
      if (synTier('지략') > 0) {
        const t3 = synTier('지략') === 3;
        synFury += t3 ? 35 : 15;
        stats.effHit += t3 ? 30 : 15;
      }
      if (synTier('광기') > 0) {
        const t3 = synTier('광기') === 3;
        stats.critDmg += t3 ? 40 : 20;
        synLifesteal += t3 ? 10 : 5;
      }
      if (synTier('야심') > 0) {
        const t3 = synTier('야심') === 3;
        stats.atk = Math.round(stats.atk * (t3 ? 1.2 : 1.1));
      }
      if (synTier('풍류') > 0) {
        const t3 = synTier('풍류') === 3;
        stats.spd += t3 ? 16 : 8;
        stats.critRate += t3 ? 16 : 8;
      }
      if (synTier('노장') > 0) {
        synOldTimer = synTier('노장') === 3 ? 7 : 4;
      }
      if (synTier('기인') > 0) {
        const t3 = synTier('기인') === 3;
        stats.effHit += t3 ? 30 : 15;
        stats.effRes += t3 ? 30 : 15;
      }
      if (synTier('대식가') > 0) {
        const t3 = synTier('대식가') === 3;
        stats.hp = Math.round(stats.hp * (t3 ? 1.24 : 1.12));
        synRegen += t3 ? 6 : 3;
      }

      return {
        uid: input.uid,
        masterId: input.master.id,
        name: input.master.name,
        hanja: input.master.hanja,
        image: input.master.image,
        team,
        position,
        slotIndex: idx,
        grade: input.grade,
        transcendLv: input.grade === 'MR' ? clampTranscendLv(input.transcendLv) : 0,
        isBoss: Boolean(input.isBoss),
        master: input.master,
        stats,
        maxHp: stats.hp,
        currentHp: stats.hp,
        shield: envShield + tacticStartShield + synShield + (startShieldPct > 0 ? Math.round((stats.hp * startShieldPct) / 100) : 0),
        gauge: startGaugeBonus + tacticStartGauge,
        fury: Math.min(100, tacticStartFury + synFury),
        alive: true,
        activeSets,
        itemEffects,
        activeBranchKeys,
        statuses: [],
        surviveUsed: false,
        veteranStacks: 0,
        critAtkStacks: 0,
        synergyLifestealPct: synLifesteal,
        synergyRegenPct: synRegen,
        synergyOldTimerPct: synOldTimer,
        tacticBackBonusPct,
        tacticReflectPct,
        tacticDotBonusPct,
        hitImmuneCharges: activeBranchKeys.includes('hit_immune') ? 2 : 0,
        frostSlowDebuff: false,
        exclusiveLv: exLv,
        indomitableStacks: 0,
        damageDealt: 0,
        damageTaken: 0,
        healingDone: 0,
      };
    });

    const teamAtkBonus =
      (rawUnits.some((u) => hasBranch(u, 'aura_atk')) ? 15 : 0) +
      rawUnits.reduce((s, u) => s + getEffectVal(u, 'team_atk_buff'), 0);
    const teamEffResBonus =
      (rawUnits.some((u) => hasBranch(u, 'team_eff_res')) ? 25 : 0) +
      (rawUnits.some((u) => hasBranch(u, 'mr_celestial_aegis')) ? 25 : 0);
    const teamCritDmgBonus = rawUnits.some((u) => hasBranch(u, 'lr_overlord_crit')) ? 35 : 0;
    const hasCelestialAegis = rawUnits.some((u) => hasBranch(u, 'mr_celestial_aegis'));

    if (teamAtkBonus > 0 || teamEffResBonus > 0 || teamCritDmgBonus > 0 || hasCelestialAegis) {
      for (const u of rawUnits) {
        if (teamAtkBonus > 0) u.stats.atk = Math.round(u.stats.atk * (1 + teamAtkBonus / 100));
        if (teamEffResBonus > 0) u.stats.effRes += teamEffResBonus;
        if (teamCritDmgBonus > 0) u.stats.critDmg += teamCritDmgBonus;
        if (hasCelestialAegis) u.shield += Math.round(u.maxHp * 0.2);
      }
    }

    return rawUnits;
  };

  const allyUnits = buildUnits(params.allies, 'ally');
  const enemyUnits = buildUnits(params.enemies, 'enemy');

  const logs: BattleLogEntry[] = [{
    round: 1,
    actorName: '전령',
    message: `전투 개시! [${REGION_LABEL[params.regionId]}]${params.worldDifficulty ? ` [${getWorldDifficultyMeta(params.worldDifficulty).name}]` : ''} 군령 ${params.decrees.length}종 적용`,
    type: 'system',
  }];

  // PvP · 공성전 실전 전투력 완전 동기화 (가상 4세트 · 장비 고유 옵션 · SR/UR 각성 분기 · 강화된 보정 지수 반영)
  if (isPowerMatch && allyUnits.length > 0 && enemyUnits.length > 0) {
    const pRatio = clamp(params.enemyPowerRatioToAlly!, 0.25, 25);
    const statFactor = clamp(Math.pow(pRatio, 0.70), 0.4, 20);
    const avg = (arr: BattleUnit[], pick: (u: BattleUnit) => number) =>
      arr.reduce((s, u) => s + pick(u), 0) / arr.length;

    const aHp = Math.max(1, avg(allyUnits, (u) => u.maxHp));
    const aAtk = Math.max(1, avg(allyUnits, (u) => u.stats.atk));
    const aDef = Math.max(1, avg(allyUnits, (u) => u.stats.def));
    const aSpd = Math.max(60, avg(allyUnits, (u) => u.stats.spd));
    const aCr = avg(allyUnits, (u) => u.stats.critRate);
    const aCd = avg(allyUnits, (u) => u.stats.critDmg);
    const aEh = avg(allyUnits, (u) => u.stats.effHit);
    const aEr = avg(allyUnits, (u) => u.stats.effRes);
    const aShieldRatio = avg(allyUnits, (u) => u.shield / Math.max(1, u.maxHp));
    const aFury = avg(allyUnits, (u) => u.fury);
    const aGauge = avg(allyUnits, (u) => u.gauge);
    const aBackBonus = avg(allyUnits, (u) => u.tacticBackBonusPct);
    const aReflect = avg(allyUnits, (u) => u.tacticReflectPct);
    const aDotBonus = avg(allyUnits, (u) => u.tacticDotBonusPct);
    const aExLv = avg(allyUnits, (u) => u.exclusiveLv ?? 0);
    const aMaxSetPieces = avg(allyUnits, (u) => Math.max(0, ...Object.values(u.activeSets).map((v) => v ?? 0)));
    const aItemFxCnt = avg(allyUnits, (u) => u.itemEffects.length);

    const eHp = Math.max(1, avg(enemyUnits, (u) => u.maxHp));
    const eAtk = Math.max(1, avg(enemyUnits, (u) => u.stats.atk));
    const eDef = Math.max(1, avg(enemyUnits, (u) => u.stats.def));
    const eSpd = Math.max(60, avg(enemyUnits, (u) => u.stats.spd));

    const critMult = clamp(0.84 + 0.16 * statFactor, 0.65, 1.35);
    const cdMult = clamp(0.86 + 0.14 * statFactor, 0.72, 1.35);
    const spdMult = clamp(0.88 + 0.12 * statFactor, 0.80, 1.28);

    let grantedBranchCount = 0;
    let totalEnemyExLv = 0;

    for (const u of enemyUnits) {
      // 1) 역할별 원본 비율을 유지하면서 총체급을 표기 전력비(pRatio^0.70)로 동기화
      u.stats.hp = Math.max(1, Math.round((u.maxHp / eHp) * aHp * statFactor));
      u.maxHp = u.stats.hp;
      u.currentHp = u.stats.hp;
      u.stats.atk = Math.max(1, Math.round((u.stats.atk / eAtk) * aAtk * statFactor));
      u.stats.def = Math.max(1, Math.round((u.stats.def / eDef) * aDef * statFactor));
      u.stats.spd = Math.max(60, Math.round((u.stats.spd / eSpd) * aSpd * spdMult));
      u.stats.critRate = clamp(Math.round(aCr * critMult), 15, 95);
      u.stats.critDmg = clamp(Math.round(aCd * cdMult), 150, 380);
      u.stats.effHit = clamp(Math.round(aEh * critMult), 15, 120);
      u.stats.effRes = clamp(Math.round(aEr * critMult), 10, 110);

      // 2) 아군 장비 완성도에 비례한 가상 세트(2/4세트) + 고유 옵션 부여
      const roleSet = ROLE_VIRTUAL_SET[u.master.role];
      const virtualSetPieces = aMaxSetPieces >= 3 ? 4 : aMaxSetPieces >= 1.5 ? 2 : 0;
      if (virtualSetPieces > 0) {
        u.activeSets = { ...u.activeSets, [roleSet]: virtualSetPieces };
      }
      const virtualEffects = buildVirtualItemEffects(u.master.role, u.grade);
      if (u.itemEffects.length === 0 && aItemFxCnt > 0) {
        const fxLimit = clamp(Math.round(aItemFxCnt * clamp(statFactor, 0.8, 1.15)), 1, virtualEffects.length);
        u.itemEffects = virtualEffects.slice(0, fxLimit);
      }

      // 3) 등급에 맞는 SR / UR 각성 분기 자동 활성화 (방어무시·2회 무효화·선턴치명 등)
      const gIdx = GRADE_TIER_IDX[u.grade] ?? 0;
      if (u.activeBranchKeys.length === 0) {
        const autoBranches: string[] = [];
        if (gIdx >= 2 && u.master.srBranches.length > 0) {
          autoBranches.push(u.master.srBranches[u.slotIndex % u.master.srBranches.length].effectKey);
        }
        if (gIdx >= 4 && u.master.urBranches.length > 0) {
          autoBranches.push(u.master.urBranches[u.slotIndex % u.master.urBranches.length].effectKey);
        }
        if (gIdx >= 5) {
          autoBranches.push(LR_TRANSCEND_BRANCHES[u.slotIndex % LR_TRANSCEND_BRANCHES.length].effectKey);
        }
        if (gIdx >= 6) {
          autoBranches.push(MR_TRANSCEND_BRANCHES[u.slotIndex % MR_TRANSCEND_BRANCHES.length].effectKey);
        }
        if (autoBranches.length > 0) {
          u.activeBranchKeys = autoBranches;
          grantedBranchCount += autoBranches.length;
          if (autoBranches.includes('start_spd')) u.stats.spd += 25;
          if (autoBranches.includes('start_crit')) u.stats.critRate = Math.min(100, u.stats.critRate + 25);
          if (autoBranches.includes('hit_immune')) u.hitImmuneCharges = 2;
        }
      }

      // 3.5) AI 장수 전용 신물(Lv.0~5) 동등 부여 (아군 평균 신물 레벨 기준 동기화 — 초반 불공정 격차 방지)
      if (u.exclusiveLv === 0) {
        const syncedExLv = aExLv > 0
          ? clamp(Math.round(aExLv * clamp(statFactor, 0.85, 1.2)), 0, 5)
          : (pRatio >= 1.35 && gIdx >= 3 ? 1 : 0);
        u.exclusiveLv = syncedExLv;
        const extraLv = Math.max(0, syncedExLv - Math.round(aExLv));
        if (extraLv > 0) {
          const exExtra = getExclusiveRelicEffect(u.master, extraLv);
          if (exExtra.roleBonusKey === 'atk_pct') u.stats.atk = Math.round(u.stats.atk * (1 + exExtra.roleBonusVal / 100));
          if (exExtra.roleBonusKey === 'crit_dmg') u.stats.critDmg += exExtra.roleBonusVal;
          if (exExtra.roleBonusKey === 'eff_hit') u.stats.effHit += exExtra.roleBonusVal;
        }
      }
      totalEnemyExLv += u.exclusiveLv;

      // 4) 가상 장비 시작 보호막 · 선턴 게이지 · 분노 · 병법 보너스 동기화
      const virtualShieldPct = u.itemEffects.filter((e) => e.key === 'start_shield').reduce((s, e) => s + e.value, 0);
      const virtualGaugeBonus = u.itemEffects.filter((e) => e.key === 'first_turn_boost').reduce((s, e) => s + e.value * 10, 0);
      const shieldPct = Math.max(clamp(aShieldRatio * statFactor, 0.04, 0.45), virtualShieldPct / 100);
      u.shield = Math.max(u.shield, Math.round(u.maxHp * shieldPct));
      u.fury = Math.min(100, Math.max(u.fury, Math.round(aFury * clamp(statFactor, 0.75, 1.25))));
      u.gauge = Math.max(
        u.gauge,
        Math.round(aGauge * clamp(statFactor, 0.85, 1.15)) + (virtualSetPieces >= 4 && roleSet === 'gale' ? 160 : 0) + Math.round(virtualGaugeBonus * 0.65)
      );
      u.tacticBackBonusPct = Math.round(aBackBonus * clamp(statFactor, 0.75, 1.25));
      u.tacticReflectPct = Math.round(aReflect * clamp(statFactor, 0.75, 1.25));
      u.tacticDotBonusPct = Math.round(aDotBonus * clamp(statFactor, 0.75, 1.25));
    }

    // 5) 적군 팀 오라 각성(team_eff_res / lr_overlord_crit / mr_celestial_aegis) 반영
    const enemyResAura =
      (enemyUnits.some((u) => hasBranch(u, 'team_eff_res')) ? 25 : 0) +
      (enemyUnits.some((u) => hasBranch(u, 'mr_celestial_aegis')) ? 25 : 0);
    const enemyCdAura = enemyUnits.some((u) => hasBranch(u, 'lr_overlord_crit')) ? 35 : 0;
    const enemyAegis = enemyUnits.some((u) => hasBranch(u, 'mr_celestial_aegis'));
    for (const u of enemyUnits) {
      if (enemyResAura > 0) u.stats.effRes = Math.min(120, u.stats.effRes + enemyResAura);
      if (enemyCdAura > 0) u.stats.critDmg += enemyCdAura;
      if (enemyAegis) u.shield += Math.round(u.maxHp * 0.2);
    }

    const avgEnemyExLv = (totalEnemyExLv / enemyUnits.length).toFixed(1);
    logs.push({
      round: 1,
      actorName: '전령',
      message: `[전력 동기화] 상대 전력비 ${Math.round(pRatio * 100)}% → 실전 보정 ×${statFactor.toFixed(2)} (가상 4세트 · 고유옵션 · 각성 ${grantedBranchCount}종 · 전용신물 Lv.${avgEnemyExLv})`,
      type: 'system',
    });
  }

  // 8대 전장 환경 양 팀 공통 적용
  for (const u of allyUnits) applyRegionEnv(u, params.regionId);
  for (const u of enemyUnits) applyRegionEnv(u, params.regionId);

  // 긴급 영토 방어전: 성벽·화살탑 선제 포격 & 아군 수비 보호막
  if (params.allyDefenseSupport) {
    const { towerLv, hasSteward } = params.allyDefenseSupport;
    const shieldPct = towerLv * 6 + (hasSteward ? 8 : 0);
    if (shieldPct > 0) {
      for (const a of allyUnits) {
        a.shield += Math.round((a.maxHp * shieldPct) / 100);
      }
    }
    const barragePct = towerLv * 6;
    if (barragePct > 0) {
      for (const e of enemyUnits) {
        const dmg = Math.max(1, Math.round((e.maxHp * barragePct) / 100));
        e.currentHp = Math.max(1, e.currentHp - dmg);
        e.damageTaken += dmg;
      }
    }
    if (shieldPct > 0 || barragePct > 0) {
      logs.push({
        round: 1,
        actorName: '성채 방어',
        message: `🏰 [영지 방어 지원] 화살탑 Lv.${towerLv}${hasSteward ? ' + 수비대장' : ''} — 적 전체 선제 포격 -${barragePct}% · 아군 보호막 +${shieldPct}%!`,
        type: 'gimmick',
      });
    }
  }

  return {
    round: 1,
    tickCount: 0,
    regionId: params.regionId,
    bossGimmick: params.bossGimmick,
    decrees: params.decrees,
    units: [...allyUnits, ...enemyUnits],
    logs,
    status: 'ongoing',
    totalAllyDamage: 0,
    allyBeast: params.allyBeast,
    isImmortalBoss: params.isImmortalBoss,
    maxRounds: params.maxRounds,
    towerFloor: params.towerFloor,
    dungeonTier: params.dungeonTier,
  };
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const getEffectiveSpd = (u: BattleUnit) => {
  const spdUp = u.statuses.some((s) => s.type === 'spd_up') ? 1.25 : 1.0;
  const frostSlow = u.frostSlowDebuff ? 0.8 : 1.0;
  return Math.round(u.stats.spd * spdUp * frostSlow);
};
const getEffectiveAtk = (u: BattleUnit) => {
  const berserkBonus = (u.activeSets.berserk ?? 0) >= 4 ? ((1 - u.currentHp / u.maxHp) * 0.8) : 0;
  return Math.round(u.stats.atk * (1 + u.veteranStacks * (0.08 + u.synergyOldTimerPct / 100) + u.critAtkStacks * 0.1 + u.indomitableStacks * 0.1 + berserkBonus));
};
const getEffectiveDef = (u: BattleUnit) =>
  Math.round(u.stats.def * (1 + u.veteranStacks * 0.08) * (u.statuses.some((s) => s.type === 'def_down') ? 0.7 : 1));

function computeDamage(
  state: BattleState,
  attacker: BattleUnit,
  defender: BattleUnit,
  skillMult: number,
  opts?: { isFirstTurn?: boolean; isBasic?: boolean; isSkill?: boolean }
) {
  const atk = getEffectiveAtk(attacker);
  const forceCrit = Boolean(opts?.isFirstTurn && hasBranch(attacker, 'first_turn_crit'));
  const isCrit = forceCrit || Math.random() * 100 < attacker.stats.critRate;

  // 방어 무시 (일도양단 40% / 암습 4세트 25% / 신벌 처형 20%)
  let defPen = hasBranch(attacker, 'def_pen') ? 0.4 : 0;
  if ((attacker.activeSets.shadow ?? 0) >= 4 && (isCrit || defender.position === 'back')) {
    defPen = Math.min(0.75, defPen + 0.25);
  }
  const isExecuteTarget = hasBranch(attacker, 'mr_divine_execute') && defender.currentHp / Math.max(1, defender.maxHp) <= 0.45;
  if (isExecuteTarget) {
    defPen = Math.min(0.85, defPen + 0.2);
  }
  const effDef = getEffectiveDef(defender) * (1 - defPen);
  const defK = Math.max(300, Math.round(atk * 0.42));
  const defFactor = defK / (defK + Math.max(0, effDef));

  let critMult = isCrit ? attacker.stats.critDmg / 100 : 1.0;
  if (isCrit) {
    const critRed = getEffectVal(defender, 'crit_dmg_reduce');
    if (critRed > 0) critMult = Math.max(1.1, critMult * (1 - critRed / 100));
  }

  const galeMult = opts?.isFirstTurn && (attacker.activeSets.gale ?? 0) >= 4 ? 1.25 : 1.0;
  // 한중 협곡(안개): 필살기 피해 +30%
  const fogSkillMult = opts?.isSkill && state.regionId === 'hanzhong_fog' ? 1.3 : 1.0;

  let shieldMult = 1.0;
  if (defender.shield > 0) {
    if (hasBranch(attacker, 'shield_breaker')) shieldMult += 1.0;
    shieldMult += getEffectVal(attacker, 'shield_dmg') / 100;
  }

  let basicMult = 1.0;
  if (opts?.isBasic) {
    if (hasBranch(attacker, 'basic_dmg_up')) basicMult += 0.6;
    basicMult += getEffectVal(attacker, 'basic_boost') / 100;
  }

  let condMult = 1.0;
  if (hasBranch(attacker, 'spd_diff_dmg') && getEffectiveSpd(attacker) > getEffectiveSpd(defender)) condMult += 0.3;
  if (hasBranch(attacker, 'dmg_vs_debuff') && defender.statuses.length > 0) condMult += 0.35;
  if (hasBranch(attacker, 'dot_bonus_dmg') && defender.statuses.some((s) => s.type === 'burn' || s.type === 'poison')) condMult += 0.5;
  if (defender.position === 'back' && attacker.tacticBackBonusPct > 0) condMult += attacker.tacticBackBonusPct / 100;
  if (isExecuteTarget) condMult += 0.45;

  const exDefRed = defender.exclusiveLv > 0 && defender.master.role === '수호' ? defender.exclusiveLv * 3 : 0;
  const indomRed = hasBranch(defender, 'lr_indomitable') ? 12 : 0;
  const dmgRed = getEffectVal(defender, 'dmg_reduction') + exDefRed + indomRed;
  const redMult = Math.max(0.45, 1 - dmgRed / 100);

  const raw = atk * skillMult * defFactor * critMult * galeMult * fogSkillMult * shieldMult * basicMult * condMult * redMult;
  return { damage: Math.max(1, Math.round(raw)), isCrit };
}

function tryApplyStatus(state: BattleState, caster: BattleUnit, target: BattleUnit, type: StatusEffect['type'], baseChance: number, duration = 2) {
  const frostStunBonus = state.regionId === 'youzhou_frost' && type === 'stun' ? 20 : 0;
  const prob = clamp((baseChance + frostStunBonus) * (1 + (caster.stats.effHit - target.stats.effRes) / 100), 5, 100);
  if (Math.random() * 100 < prob) {
    target.statuses.push({ type, duration, sourceAtk: getEffectiveAtk(caster) });
    return true;
  }
  return false;
}

function applyDamage(state: BattleState, attacker: BattleUnit | null, target: BattleUnit, amount: number) {
  if (target.hitImmuneCharges > 0 && attacker) {
    target.hitImmuneCharges -= 1;
    state.logs.push({ round: state.round, actorName: target.name, message: `${target.name} [환영 분신] 피해 무효화!`, type: 'gimmick' });
    return;
  }

  let remaining = amount;
  if (target.shield > 0) {
    const towerShieldBreak =
      state.towerFloor && state.towerFloor >= 150 && attacker?.team === 'enemy'
        ? Math.min(0.65, 0.18 + (state.towerFloor - 150) * 0.003)
        : 0;
    const dungeonShieldBreak =
      state.dungeonTier && state.dungeonTier >= 15 && attacker?.team === 'enemy'
        ? Math.min(0.7, 0.2 + (state.dungeonTier - 15) * 0.02)
        : 0;
    const pveShieldBreak = Math.max(towerShieldBreak, dungeonShieldBreak);
    const shieldHit = pveShieldBreak > 0 ? Math.round(remaining * (1 + pveShieldBreak)) : remaining;
    const absorbed = Math.min(target.shield, shieldHit);
    target.shield -= absorbed;
    const leftover = Math.max(0, remaining - absorbed);
    const pierceDmg = pveShieldBreak > 0 ? Math.round(remaining * (pveShieldBreak * 0.45)) : 0;
    remaining = Math.max(leftover, pierceDmg);
  }
  target.currentHp = state.isImmortalBoss && target.team === 'enemy' ? Math.max(1, target.currentHp - remaining) : Math.max(0, target.currentHp - remaining);
  target.damageTaken += amount;
  if (attacker) attacker.damageDealt += amount;
  if (attacker?.team === 'ally') state.totalAllyDamage += amount;

  if (attacker && attacker.alive) {
    const lsPct = getEffectVal(attacker, 'lifesteal') + (hasBranch(attacker, 'lifesteal') ? 25 : 0) + attacker.synergyLifestealPct;
    if (lsPct > 0) {
      const healed = Math.round((amount * lsPct) / 100);
      attacker.currentHp = Math.min(attacker.maxHp, attacker.currentHp + healed);
      attacker.healingDone += healed;
    }
  }

  const revivePct = getEffectVal(target, 'revive_once');
  if (target.currentHp <= 0 && !target.surviveUsed && (hasBranch(target, 'survive_once') || revivePct > 0)) {
    target.surviveUsed = true;
    const pct = hasBranch(target, 'survive_once') ? 30 : revivePct;
    target.currentHp = Math.round((target.maxHp * pct) / 100);
    state.logs.push({ round: state.round, actorName: target.name, message: `${target.name} 불사 발동! 체력 ${pct}%로 복귀`, type: 'gimmick' });
  } else if (target.currentHp <= 0) {
    target.alive = false;
    // LR 초월 각성: 옥쇄 폭발 (사망 시 적 전체에 공격력 220% 폭발 피해)
    if (hasBranch(target, 'lr_martyr_boom')) {
      const boomDmg = Math.max(1, Math.round(getEffectiveAtk(target) * 2.2));
      for (const foe of state.units.filter((u) => u.alive && u.team !== target.team)) {
        let rem = boomDmg;
        if (foe.shield > 0) {
          const abs = Math.min(foe.shield, rem);
          foe.shield -= abs;
          rem -= abs;
        }
        foe.currentHp = Math.max(0, foe.currentHp - rem);
        foe.damageTaken += boomDmg;
        target.damageDealt += boomDmg;
        if (target.team === 'ally') state.totalAllyDamage += boomDmg;
        if (foe.currentHp <= 0) foe.alive = false;
      }
      state.logs.push({ round: state.round, actorName: target.name, message: `💥 [LR 옥쇄 폭발] ${target.name} 사망 폭발! 적 전체 -${boomDmg}`, type: 'gimmick' });
    }
  }
}

function selectTargets(actor: BattleUnit, units: BattleUnit[], targetType: GeneralMaster['skill']['target'], bossGimmick?: NodeMaster['bossGimmick']) {
  const allies = units.filter((u) => u.alive && u.team === actor.team);
  const enemies = units.filter((u) => u.alive && u.team !== actor.team);
  if (targetType === 'ally_all') return allies;
  if (enemies.length === 0) return [];
  if (actor.isBoss && bossGimmick === 'back_snipe') {
    const back = enemies.filter((u) => u.position === 'back');
    return [(back.length > 0 ? back : enemies).sort((a, b) => b.stats.atk - a.stats.atk)[0]];
  }
  if (targetType === 'all') return enemies;
  if (targetType === 'front') {
    const front = enemies.filter((u) => u.position === 'front');
    return front.length > 0 ? front : [enemies[0]];
  }
  if (targetType === 'back') {
    const back = enemies.filter((u) => u.position === 'back');
    return back.length > 0 ? back : [enemies[0]];
  }
  const front = enemies.filter((u) => u.position === 'front');
  return [front.length > 0 ? front[0] : enemies[0]];
}

export function stepBattleTurn(prev: BattleState): BattleState {
  if (prev.status !== 'ongoing') return prev;
  const state: BattleState = {
    ...prev,
    units: prev.units.map((u) => ({ ...u, statuses: u.statuses.map((s) => ({ ...s })) })),
    logs: [...prev.logs],
  };

  const aliveUnits = state.units.filter((u) => u.alive);
  if (!aliveUnits.some((u) => u.team === 'enemy')) {
    state.status = 'victory';
    state.logs.push({ round: state.round, actorName: '전령', message: '승리! 모든 적을 격파했습니다.', type: 'system' });
    return state;
  }
  if (!aliveUnits.some((u) => u.team === 'ally')) {
    state.status = 'defeat';
    state.logs.push({ round: state.round, actorName: '전령', message: '패배... 아군이 전멸했습니다.', type: 'system' });
    return state;
  }

  let minTicks = Infinity;
  for (const u of aliveUnits) {
    const needed = Math.max(0, (1000 - u.gauge) / Math.max(1, getEffectiveSpd(u)));
    if (needed < minTicks) minTicks = needed;
  }
  for (const u of aliveUnits) u.gauge += getEffectiveSpd(u) * minTicks;

  const actor = [...aliveUnits].sort((a, b) => b.gauge - a.gauge)[0];
  actor.gauge = Math.max(0, actor.gauge - 1000);
  state.tickCount += 1;

  const nextRound = Math.floor(state.tickCount / 5) + 1;
  if (nextRound > state.round) {
    state.round = nextRound;
    if (state.maxRounds && state.round > state.maxRounds) {
      state.status = 'victory';
      state.logs.push({ round: state.maxRounds, actorName: '전령', message: `⏱️ ${state.maxRounds}라운드 종료! 총 누적 딜량 ${state.totalAllyDamage.toLocaleString()} 달성!`, type: 'system' });
      return state;
    }
    if (state.decrees.includes('turn_limit_10') && state.round > 10) {
      state.status = 'defeat';
      state.logs.push({ round: state.round, actorName: '전령', message: '군령 [10라운드 제한] 초과로 패배했습니다.', type: 'system' });
      return state;
    }
    // 신수 동행 필살기 (2라운드마다 자동 발동)
    if (state.allyBeast && state.allyBeast.level > 0 && state.round % 2 === 0) {
      const bMeta = BEAST_MAP[state.allyBeast.id];
      const liveAllies = state.units.filter((u) => u.alive && u.team === 'ally');
      const liveEnemies = state.units.filter((u) => u.alive && u.team === 'enemy');
      if (bMeta && liveAllies.length > 0 && liveEnemies.length > 0) {
        const avgAllyAtk = liveAllies.reduce((s, u) => s + u.stats.atk, 0) / liveAllies.length;
        const lvMult = 1 + (state.allyBeast.level - 1) * 0.22;
        const beastId = state.allyBeast.id;
        let totalBeastDmg = 0;

        if (beastId === 'qinglong') {
          const dmg = Math.max(1, Math.round(avgAllyAtk * 1.15 * lvMult));
          for (const foe of liveEnemies) {
            applyDamage(state, liveAllies[0], foe, dmg);
            totalBeastDmg += dmg;
            if (foe.alive) {
              foe.statuses.push({ type: 'def_down', duration: 2, sourceAtk: dmg });
              if (Math.random() < 0.35) foe.statuses.push({ type: 'stun', duration: 1, sourceAtk: dmg });
            }
          }
        } else if (beastId === 'baihu') {
          const targets = [...liveEnemies].sort((a, b) => a.currentHp - b.currentHp).slice(0, 2);
          const dmg = Math.max(1, Math.round(avgAllyAtk * 1.85 * lvMult));
          for (const foe of targets) {
            applyDamage(state, liveAllies[0], foe, dmg);
            totalBeastDmg += dmg;
          }
          for (const al of liveAllies) al.fury = Math.min(100, al.fury + 15);
        } else if (beastId === 'zhuque') {
          const dmg = Math.max(1, Math.round(avgAllyAtk * 1.25 * lvMult));
          for (const foe of liveEnemies) {
            applyDamage(state, liveAllies[0], foe, dmg);
            totalBeastDmg += dmg;
            if (foe.alive) foe.statuses.push({ type: 'burn', duration: 2, sourceAtk: Math.round(avgAllyAtk * lvMult) });
          }
        } else if (beastId === 'xuanwu') {
          for (const al of liveAllies) {
            const shieldAmt = Math.round(al.maxHp * Math.min(0.32, 0.14 + state.allyBeast.level * 0.018));
            const healAmt = Math.round(al.maxHp * Math.min(0.24, 0.1 + state.allyBeast.level * 0.014));
            al.shield += shieldAmt;
            al.currentHp = Math.min(al.maxHp, al.currentHp + healAmt);
            al.healingDone += healAmt;
            al.statuses.push({ type: 'reflect', duration: 2, sourceAtk: 0 });
          }
        } else if (beastId === 'qilin') {
          const dmg = Math.max(1, Math.round(avgAllyAtk * 0.95 * lvMult));
          for (const foe of liveEnemies) {
            applyDamage(state, liveAllies[0], foe, dmg);
            totalBeastDmg += dmg;
          }
          for (const al of liveAllies) {
            const healAmt = Math.round(al.maxHp * Math.min(0.22, 0.08 + state.allyBeast.level * 0.014));
            al.currentHp = Math.min(al.maxHp, al.currentHp + healAmt);
            al.healingDone += healAmt;
            al.fury = Math.min(100, al.fury + 20);
            al.statuses.push({ type: 'spd_up', duration: 2, sourceAtk: 0 });
          }
        }

        const bLog: BattleLogEntry = {
          round: state.round,
          actorName: `${bMeta.emoji} 신수 ${bMeta.name}`,
          skillName: bMeta.skillName,
          damage: totalBeastDmg > 0 ? totalBeastDmg : undefined,
          message: `${bMeta.emoji} [신수 동행 · ${bMeta.name} Lv.${state.allyBeast.level}] 「${bMeta.skillName}」 발동!${totalBeastDmg > 0 ? ` (총 ${totalBeastDmg.toLocaleString()} 피해)` : ' (아군 전체 가호)'}`,
          type: 'skill',
        };
        state.logs.push(bLog);
        state.lastEvent = bLog;
        if (!state.units.some((u) => u.alive && u.team === 'enemy')) {
          state.status = 'victory';
          return state;
        }
      }
    }
    for (const u of state.units.filter((x) => x.alive)) {
      if ((u.activeSets.veteran ?? 0) >= 4 || u.synergyOldTimerPct > 0) u.veteranStacks = Math.min(10, u.veteranStacks + 1);
      if (hasBranch(u, 'lr_indomitable')) u.indomitableStacks = Math.min(5, u.indomitableStacks + 1);
      // 남만 독늪: 매 라운드 전체 독 피해 4%
      if (state.regionId === 'nanman_swamp') {
        applyDamage(state, null, u, Math.max(1, Math.round(u.maxHp * 0.04)));
      }
      // 형주 수로(강우): 매 라운드 분노 +10
      if (state.regionId === 'jingzhou_rain') {
        u.fury = Math.min(100, u.fury + 10);
      }
    }
  }

  // 성광 4세트: 턴 시작 시 아군 전체 최대 체력 6% 회복
  if ((actor.activeSets.radiance ?? 0) >= 4) {
    for (const ally of state.units.filter((u) => u.alive && u.team === actor.team)) {
      const h = Math.round(ally.maxHp * 0.06);
      ally.currentHp = Math.min(ally.maxHp, ally.currentHp + h);
      actor.healingDone += h;
    }
  }

  const regenPct = (hasBranch(actor, 'regen_turn') ? 12 : 0) + getEffectVal(actor, 'turn_heal') + actor.synergyRegenPct;
  if (regenPct > 0 && actor.currentHp < actor.maxHp) {
    const h = Math.round((actor.maxHp * regenPct) / 100);
    actor.currentHp = Math.min(actor.maxHp, actor.currentHp + h);
    actor.healingDone += h;
  }

  // 턴 시작 도트 피해
  for (const dot of actor.statuses.filter((s) => s.type === 'burn' || s.type === 'poison')) {
    let envMult = 1.0;
    if (state.regionId === 'chibi_heat') envMult = 1.5;
    if (state.regionId === 'jingzhou_rain' && dot.type === 'burn') envMult = 0.7;
    const dotDmg = Math.round(dot.sourceAtk * 0.45 * envMult);
    applyDamage(state, null, actor, dotDmg);
    const entry: BattleLogEntry = { round: state.round, targetUid: actor.uid, actorName: actor.name, damage: dotDmg, message: `${actor.name} ${dot.type === 'burn' ? '화상' : '독'} 피해 -${dotDmg}`, type: 'dot' };
    state.logs.push(entry);
    state.lastEvent = entry;
  }

  if (!actor.alive) return checkEnd(state);

  const isStunned = actor.statuses.some((s) => s.type === 'stun');
  actor.statuses = actor.statuses.map((s) => ({ ...s, duration: s.duration - 1 })).filter((s) => s.duration > 0);
  if (isStunned) {
    const entry: BattleLogEntry = { round: state.round, actorUid: actor.uid, actorName: actor.name, message: `${actor.name} 기절로 행동 불가!`, type: 'gimmick' };
    state.logs.push(entry);
    state.lastEvent = entry;
    return state;
  }

  // 보스 기믹: iron_shield (매 3라운드 보호막) / lightning_cc (매 2라운드 아군 전체 감전 기절 시도)
  if (actor.isBoss && state.bossGimmick === 'iron_shield' && state.round % 3 === 0 && actor.shield === 0) {
    actor.shield = Math.round(actor.maxHp * 0.4);
    state.logs.push({ round: state.round, actorName: actor.name, message: `[보스 기믹] ${actor.name} 철옹성 보호막(${actor.shield}) 전개!`, type: 'gimmick' });
  }
  if (actor.isBoss && state.bossGimmick === 'lightning_cc' && state.round % 2 === 0) {
    for (const t of state.units.filter((u) => u.alive && u.team === 'ally')) {
      tryApplyStatus(state, actor, t, 'stun', 40, 1);
    }
    state.logs.push({ round: state.round, actorName: actor.name, message: `[보스 기믹] ${actor.name} 뇌명 진동 발동!`, type: 'gimmick' });
  }

  const useSkill = actor.fury >= 100;
  const skill = actor.master.skill;

  if (useSkill) {
    const exEffect = actor.exclusiveLv > 0 ? getExclusiveRelicEffect(actor.master, actor.exclusiveLv) : null;
    const exSkillMult = exEffect ? 1 + exEffect.skillMultPct / 100 : 1.0;
    actor.fury = Math.min(90, getEffectVal(actor, 'skill_cd_down') + (exEffect?.furyRefund ?? 0));
    // MR 초월 각성: 천명 연쇄 (비기 발동 시 아군 전체 분노 +20 · 게이지 +150)
    if (hasBranch(actor, 'mr_heaven_chain')) {
      for (const ally of state.units.filter((u) => u.alive && u.team === actor.team && u.uid !== actor.uid)) {
        ally.fury = Math.min(100, ally.fury + 20);
        ally.gauge += 150;
      }
    }
    const targets = selectTargets(actor, state.units, skill.target, state.bossGimmick);
    if (skill.target === 'ally_all') {
      const exHealRolePct = exEffect && exEffect.roleBonusKey === 'heal_pct' ? exEffect.roleBonusVal : 0;
      const healBoost = 1 + (getEffectVal(actor, 'heal_power') + exHealRolePct) / 100;
      const envHealMult = state.regionId === 'chibi_heat' ? 0.7 : state.regionId === 'jingzhou_rain' ? 1.3 : 1.0;
      const healAmt = Math.round(
        getEffectiveAtk(actor) *
          skill.multiplier *
          exSkillMult *
          healBoost *
          envHealMult *
          (actor.team === 'ally' && state.decrees.includes('heal_down') ? 0.4 : 1.0)
      );
      for (const ally of targets) {
        ally.currentHp = Math.min(ally.maxHp, ally.currentHp + healAmt);
        actor.healingDone += healAmt;
        if (skill.status === 'shield') ally.shield += Math.round(healAmt * 0.6);
        if (skill.status === 'spd_up') ally.statuses.push({ type: 'spd_up', duration: 2, sourceAtk: 0 });
        if (hasBranch(actor, 'cleanse_all')) ally.statuses = ally.statuses.filter((s) => s.type === 'spd_up' || s.type === 'reflect');
      }
      const entry: BattleLogEntry = {
        round: state.round,
        actorUid: actor.uid,
        actorName: actor.name,
        actorImage: actor.image,
        skillName: skill.name,
        message: `[비기] ${actor.name}의 ${skill.name}! 아군 전체 회복 +${healAmt}`,
        type: 'skill',
      };
      state.logs.push(entry);
      state.lastEvent = entry;
    } else {
      const exDotPct = exEffect && exEffect.roleBonusKey === 'dot_pct' ? exEffect.roleBonusVal : 0;
      const flameMult = ((actor.activeSets.flame ?? 0) >= 4 ? 1.45 : 1.0) * (1 + exDotPct / 100);
      for (const target of targets) {
        const { damage, isCrit } = computeDamage(state, actor, target, skill.multiplier * exSkillMult, { isFirstTurn: state.round === 1, isSkill: true });
        if (isCrit && hasBranch(attackerOr(actor), 'stack_atk_crit')) actor.critAtkStacks = Math.min(5, actor.critAtkStacks + 1);
        if (isCrit && hasBranch(actor, 'crit_gauge')) actor.gauge += 300;

        applyDamage(state, actor, target, damage);
        target.fury = Math.min(100, target.fury + 20);

        if (skill.status && skill.status !== 'shield') {
          const applied = tryApplyStatus(state, actor, target, skill.status, skill.statusChance ?? 60);
          if (applied && (skill.status === 'burn' || skill.status === 'poison')) {
            const dotMult = flameMult * (1 + actor.tacticDotBonusPct / 100);
            if (dotMult > 1) target.statuses[target.statuses.length - 1].sourceAtk = Math.round(getEffectiveAtk(actor) * dotMult);
          }
        }
        handleOnHitEffects(state, actor, target, damage);
        const entry: BattleLogEntry = {
          round: state.round,
          actorUid: actor.uid,
          targetUid: target.uid,
          actorName: actor.name,
          actorImage: actor.image,
          skillName: skill.name,
          damage,
          isCrit,
          message: `[비기] ${actor.name} → ${target.name} ${skill.name}! ${damage}${isCrit ? ' (치명타!)' : ''}`,
          type: 'skill',
        };
        state.logs.push(entry);
        state.lastEvent = entry;
      }
    }
  } else {
    const [target] = selectTargets(actor, state.units, 'single', state.bossGimmick);
    if (target) {
      // 한중 협곡(안개): 평타 20% 빗나감
      if (state.regionId === 'hanzhong_fog' && Math.random() < 0.2) {
        actor.fury = Math.min(100, actor.fury + 25);
        const entry: BattleLogEntry = { round: state.round, actorUid: actor.uid, targetUid: target.uid, actorName: actor.name, message: `[안개] ${actor.name}의 공격이 빗나갔습니다!`, type: 'gimmick' };
        state.logs.push(entry);
        state.lastEvent = entry;
        return checkEnd(state);
      }

      const { damage, isCrit } = computeDamage(state, actor, target, 1.0, { isFirstTurn: state.round === 1, isBasic: true });
      if (isCrit && hasBranch(actor, 'stack_atk_crit')) actor.critAtkStacks = Math.min(5, actor.critAtkStacks + 1);
      if (isCrit && hasBranch(actor, 'crit_gauge')) actor.gauge += 300;

      applyDamage(state, actor, target, damage);
      actor.fury = Math.min(100, actor.fury + 35);
      target.fury = Math.min(100, target.fury + 20);

      const hitBurn = getEffectVal(actor, 'hit_burn');
      if (hitBurn > 0) tryApplyStatus(state, actor, target, 'burn', hitBurn);

      handleOnHitEffects(state, actor, target, damage);
      const entry: BattleLogEntry = {
        round: state.round,
        actorUid: actor.uid,
        targetUid: target.uid,
        actorName: actor.name,
        damage,
        isCrit,
        message: `${actor.name} → ${target.name} 일반 공격 (${damage}${isCrit ? ' 치명타!' : ''})`,
        type: 'attack',
      };
      state.logs.push(entry);
      state.lastEvent = entry;
    }
  }

  return checkEnd(state);
}

const attackerOr = (u: BattleUnit) => u;

function handleOnHitEffects(state: BattleState, attacker: BattleUnit, defender: BattleUnit, damage: number) {
  let reflectRate = (getEffectVal(defender, 'thorns') + defender.tacticReflectPct) / 100;
  if ((defender.activeSets.ironwall ?? 0) >= 4) reflectRate += 0.25;
  if (defender.statuses.some((s) => s.type === 'reflect')) reflectRate += 0.3;
  if (defender.isBoss && state.bossGimmick === 'blood_reflect') reflectRate += 0.5;
  if (reflectRate > 0 && attacker.alive) {
    const reflected = Math.max(1, Math.round(damage * reflectRate));
    applyDamage(state, null, attacker, reflected);
    state.logs.push({ round: state.round, actorName: defender.name, message: `[반사] ${defender.name} → ${attacker.name} ${reflected} 반사 피해!`, type: 'gimmick' });
  }
  const burnBack = getEffectVal(defender, 'hit_attacker_burn');
  if (burnBack > 0 && attacker.alive) tryApplyStatus(state, defender, attacker, 'burn', burnBack);

  // 빙결 4세트: 피격 시 공격자 속도 -20% & 15% 확률 기절
  if ((defender.activeSets.frost ?? 0) >= 4 && attacker.alive) {
    attacker.frostSlowDebuff = true;
    tryApplyStatus(state, defender, attacker, 'stun', 15, 1);
  }
}

function checkEnd(state: BattleState): BattleState {
  if (!state.units.some((u) => u.alive && u.team === 'enemy')) state.status = 'victory';
  else if (!state.units.some((u) => u.alive && u.team === 'ally')) state.status = 'defeat';
  return state;
}

export function runFullBattle(initialState: BattleState, maxSteps = 200): BattleState {
  let cur = initialState;
  for (let i = 0; i < maxSteps && cur.status === 'ongoing'; i++) cur = stepBattleTurn(cur);
  if (cur.status === 'ongoing') {
    cur.status = 'defeat';
    cur.logs.push({ round: cur.round, actorName: '전령', message: '최대 턴 초과로 전투가 종료되었습니다.', type: 'system' });
  }
  return cur;
}
