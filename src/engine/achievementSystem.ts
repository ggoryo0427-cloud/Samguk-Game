import type { AccountBuffs, RegionId, UserGeneral } from '../types/game';
import { countCraftedExclusiveRelics } from './exclusiveSystem';

export interface AchievementDef {
  id: string;
  name: string;
  title: string;
  titleColor: string;
  desc: string;
  buffDesc: string;
  buff: Partial<AccountBuffs>;
  reward: { gold: number; promoteStone: number; universalShards: number };
  check: (ctx: AchievementCheckContext) => boolean;
}

export interface AchievementCheckContext {
  generals: UserGeneral[];
  towerFloor: number;
  soloOwnedCount: number;
  totalPvpWins: number;
  defenseWins: number;
}

const hasGradeOrAbove = (generals: UserGeneral[], minGrades: string[]) =>
  generals.some((g) => minGrades.includes(g.grade));

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_sr',
    name: '일기당천의 서막',
    title: '일기당천',
    titleColor: 'text-purple-200 border-purple-400/70 bg-purple-950/70',
    desc: 'SR 등급 이상 장수 1명 보유',
    buffDesc: '전체 공격력 +3%',
    buff: { atkPct: 3 },
    reward: { gold: 3000, promoteStone: 5, universalShards: 10 },
    check: (c) => hasGradeOrAbove(c.generals, ['SR', 'SSR', 'UR', 'LR', 'MR']),
  },
  {
    id: 'first_ur',
    name: '난세의 효웅',
    title: '난세의 효웅',
    titleColor: 'text-rose-200 border-rose-400/70 bg-rose-950/70',
    desc: 'UR 등급 이상 장수 1명 보유',
    buffDesc: '공격력 +4% · 체력 +4%',
    buff: { atkPct: 4, hpPct: 4 },
    reward: { gold: 6000, promoteStone: 12, universalShards: 20 },
    check: (c) => hasGradeOrAbove(c.generals, ['UR', 'LR', 'MR']),
  },
  {
    id: 'first_lr',
    name: '초월의 경지',
    title: '초월의 무신',
    titleColor: 'text-cyan-200 border-cyan-400 bg-cyan-950/80',
    desc: 'LR 초월 등급 장수 1명 달성',
    buffDesc: '공/체/방 +6%',
    buff: { atkPct: 6, hpPct: 6, defPct: 6 },
    reward: { gold: 15000, promoteStone: 25, universalShards: 40 },
    check: (c) => hasGradeOrAbove(c.generals, ['LR', 'MR']),
  },
  {
    id: 'first_mr',
    name: '신화의 강림',
    title: '천하무쌍',
    titleColor: 'text-yellow-100 border-yellow-300 bg-gradient-to-r from-fuchsia-950 via-rose-950 to-amber-950',
    desc: '신화(MR) 등급 장수 1명 달성',
    buffDesc: '공/체/방 +10%',
    buff: { atkPct: 10, hpPct: 10, defPct: 10 },
    reward: { gold: 30000, promoteStone: 50, universalShards: 80 },
    check: (c) => hasGradeOrAbove(c.generals, ['MR']),
  },
  {
    id: 'tower_30',
    name: '등탑의 패자',
    title: '등탑의 패자',
    titleColor: 'text-sky-200 border-sky-400/70 bg-sky-950/70',
    desc: '시련의 탑 30층 돌파',
    buffDesc: '전체 체력 +5%',
    buff: { hpPct: 5 },
    reward: { gold: 5000, promoteStone: 10, universalShards: 15 },
    check: (c) => c.towerFloor > 30,
  },
  {
    id: 'tower_60',
    name: '구천의 정복자',
    title: '구천의 정복자',
    titleColor: 'text-indigo-200 border-indigo-400/70 bg-indigo-950/70',
    desc: '시련의 탑 60층 돌파',
    buffDesc: '공격력 +6% · 체력 +6%',
    buff: { atkPct: 6, hpPct: 6 },
    reward: { gold: 12000, promoteStone: 22, universalShards: 35 },
    check: (c) => c.towerFloor > 60,
  },
  {
    id: 'tower_100',
    name: '불멸의 선인',
    title: '불멸의 선인',
    titleColor: 'text-amber-200 border-amber-300 bg-amber-950/80',
    desc: '시련의 탑 100층 돌파',
    buffDesc: '공/체/방 +10%',
    buff: { atkPct: 10, hpPct: 10, defPct: 10 },
    reward: { gold: 35000, promoteStone: 60, universalShards: 100 },
    check: (c) => c.towerFloor > 100,
  },
  {
    id: 'siege_3',
    name: '중원의 패주',
    title: '중원의 패주',
    titleColor: 'text-amber-200 border-amber-500/70 bg-amber-950/70',
    desc: '8대 권역 3곳 이상 동시 점령',
    buffDesc: '전체 공격력 +5%',
    buff: { atkPct: 5 },
    reward: { gold: 8000, promoteStone: 12, universalShards: 20 },
    check: (c) => c.soloOwnedCount >= 3,
  },
  {
    id: 'unify_8',
    name: '천하통일 대업',
    title: '천하통일 황제',
    titleColor: 'text-yellow-200 border-yellow-400 bg-gradient-to-r from-amber-950 via-red-950 to-amber-950',
    desc: '8대 권역 모두(8/8) 동시 점령',
    buffDesc: '공/체/방 +12%',
    buff: { atkPct: 12, hpPct: 12, defPct: 12 },
    reward: { gold: 40000, promoteStone: 60, universalShards: 100 },
    check: (c) => c.soloOwnedCount >= 8,
  },
  {
    id: 'pvp_10',
    name: '무패의 검성',
    title: '무패의 검성',
    titleColor: 'text-rose-200 border-rose-500/70 bg-rose-950/70',
    desc: '비무 누적 10승 달성',
    buffDesc: '치명타율 +4%',
    buff: { flatCritRate: 4 },
    reward: { gold: 7000, promoteStone: 12, universalShards: 20 },
    check: (c) => c.totalPvpWins >= 10,
  },
  {
    id: 'defense_3',
    name: '철벽의 수호자',
    title: '철벽의 수호자',
    titleColor: 'text-emerald-200 border-emerald-400/70 bg-emerald-950/70',
    desc: '긴급 영토 방어전 3회 승리',
    buffDesc: '방어력 +6% · 체력 +6%',
    buff: { defPct: 6, hpPct: 6 },
    reward: { gold: 9000, promoteStone: 15, universalShards: 25 },
    check: (c) => c.defenseWins >= 3,
  },
  {
    id: 'exclusive_3',
    name: '명장 대장장이',
    title: '명장 대장장이',
    titleColor: 'text-orange-200 border-orange-400/70 bg-orange-950/70',
    desc: '장수 전용 신물 3종 이상 제작',
    buffDesc: '공격력 +4% · 치명피해 +10%',
    buff: { atkPct: 4, flatCritDmg: 10 },
    reward: { gold: 10000, promoteStone: 18, universalShards: 30 },
    check: (c) => countCraftedExclusiveRelics(c.generals) >= 3,
  },
];

export const ACHIEVEMENT_MAP: Record<string, AchievementDef> = Object.fromEntries(
  ACHIEVEMENTS.map((a) => [a.id, a])
);

export function computeAchievementBuffs(claimedIds: string[]): Partial<AccountBuffs> {
  const out: Required<Pick<AccountBuffs, 'atkPct' | 'hpPct' | 'defPct' | 'flatCritRate' | 'flatCritDmg'>> = {
    atkPct: 0,
    hpPct: 0,
    defPct: 0,
    flatCritRate: 0,
    flatCritDmg: 0,
  };
  for (const id of claimedIds) {
    const a = ACHIEVEMENT_MAP[id];
    if (!a) continue;
    out.atkPct += a.buff.atkPct ?? 0;
    out.hpPct += a.buff.hpPct ?? 0;
    out.defPct += a.buff.defPct ?? 0;
    out.flatCritRate += a.buff.flatCritRate ?? 0;
    out.flatCritDmg += a.buff.flatCritDmg ?? 0;
  }
  return out;
}

export function countSoloOwned(owners?: Partial<Record<RegionId, string>>): number {
  if (!owners) return 0;
  return Object.values(owners).filter((v) => v === 'me').length;
}
