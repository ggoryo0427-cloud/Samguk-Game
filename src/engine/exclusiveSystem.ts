import type { GeneralMaster, GeneralRole, UserGeneral } from '../types/game';

export const EXCLUSIVE_RELIC_MAX_LV = 5;

const FAMOUS_EXCLUSIVE_NAMES: Record<string, string> = {
  gen_lubu: '방천화극',
  gen_guanyu: '청룡언월도',
  gen_zhangfei: '장팔사모',
  gen_zhaoyun: '용담애각창',
  gen_zhugeliang: '백우선',
  gen_caocao: '의천검',
  gen_liubei: '자웅일대검',
  gen_zhouyu: '고정검',
  gen_sunce: '패왕창',
  gen_sunquan: '백벽보검',
  gen_machao: '호두담금창',
  gen_huangzhong: '양유기궁',
  gen_xiahoudun: '기린아도',
  gen_zhangliao: '황룡구겸도',
  gen_simayi: '낭고병법권',
  gen_guojia: '귀모옥패',
  gen_huatuo: '청낭서',
  gen_diaochan: '폐월비파',
  gen_zuoci: '둔갑천서',
  gen_ganning: '패령대도',
  gen_taishici: '쌍철극',
  gen_sunshangxiang: '효희장궁',
  gen_luxun: '화계병법서',
  gen_weiyan: '광골대도',
  gen_jiangwei: '구벌장창',
  gen_pangtong: '봉추우산',
  gen_xunyu: '왕좌옥인',
  gen_dianwei: '쌍철극',
  gen_xuchu: '호치대추',
  gen_daqiao: '강동옥적',
  gen_xiaoqiao: '적벽금선',
  gen_jiaxu: '독모비록',
  gen_huanggai: '고육철편',
  gen_lusu: '동오외교첩',
  gen_menghuo: '남만수왕부',
  gen_zhurong: '화신비도',
  gen_caoren: '팔문금쇄방패',
  gen_xiahouyuan: '질풍속사궁',
  gen_xushu: '효심보검',
  gen_dengai: '음평도행창',
  gen_nanhua: '태평요술서',
  gen_yanliang: '하북참마도',
  gen_wenchou: '하북쌍극',
  gen_zhanghe: '교변장창',
  gen_zhoutai: '불굴호위도',
};

const ROLE_RELIC_SUFFIX: Record<GeneralRole, string> = {
  수호: '철벽보패',
  맹장: '파군신병',
  기습: '질풍비검',
  책사: '비전병서',
  지원: '성광옥패',
  변칙: '기문비보',
};

export interface ExclusiveRelicMeta {
  name: string;
  skillMultPct: number;
  furyRefund: number;
  roleBonusLabel: string;
  roleBonusKey: 'dmg_reduction' | 'atk_pct' | 'crit_dmg' | 'dot_pct' | 'heal_pct' | 'eff_hit';
  roleBonusVal: number;
}

export function getExclusiveRelicName(master: GeneralMaster): string {
  return FAMOUS_EXCLUSIVE_NAMES[master.id] ?? `${master.name}의 ${ROLE_RELIC_SUFFIX[master.role]}`;
}

export function getExclusiveRelicEffect(master: GeneralMaster, level: number): ExclusiveRelicMeta {
  const lv = Math.max(0, Math.min(EXCLUSIVE_RELIC_MAX_LV, Math.floor(level)));
  const name = getExclusiveRelicName(master);
  const skillMultPct = lv * 12;
  const furyRefund = lv * 5;

  switch (master.role) {
    case '수호':
      return { name, skillMultPct, furyRefund, roleBonusKey: 'dmg_reduction', roleBonusVal: lv * 3, roleBonusLabel: `피해감소 +${lv * 3}%` };
    case '맹장':
      return { name, skillMultPct, furyRefund, roleBonusKey: 'atk_pct', roleBonusVal: lv * 5, roleBonusLabel: `공격력 +${lv * 5}%` };
    case '기습':
      return { name, skillMultPct, furyRefund, roleBonusKey: 'crit_dmg', roleBonusVal: lv * 8, roleBonusLabel: `치명피해 +${lv * 8}%` };
    case '책사':
      return { name, skillMultPct, furyRefund, roleBonusKey: 'dot_pct', roleBonusVal: lv * 8, roleBonusLabel: `화상/독 +${lv * 8}%` };
    case '지원':
      return { name, skillMultPct, furyRefund, roleBonusKey: 'heal_pct', roleBonusVal: lv * 8, roleBonusLabel: `회복량 +${lv * 8}%` };
    case '변칙':
    default:
      return { name, skillMultPct, furyRefund, roleBonusKey: 'eff_hit', roleBonusVal: lv * 6, roleBonusLabel: `효과적중 +${lv * 6}%` };
  }
}

export function getExclusiveUpgradeCost(currentLv: number): { gold: number; wood: number; iron: number } {
  const nextLv = Math.max(1, Math.min(EXCLUSIVE_RELIC_MAX_LV, Math.floor(currentLv) + 1));
  return {
    gold: 2500 * nextLv * nextLv,
    wood: 120 * nextLv * nextLv,
    iron: 100 * nextLv * nextLv,
  };
}

export function countCraftedExclusiveRelics(generals: UserGeneral[]): number {
  return generals.filter((g) => (g.exclusiveLv ?? 0) > 0).length;
}
