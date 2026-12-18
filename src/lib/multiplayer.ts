import { isSupabaseConfigured, supabase } from './supabase';
import type { PowerBreakdown, RegionId, RegionRecord, RemoteDeckUnit, RemotePlayerProfile, RemoteRaidEntry } from '../types/game';

export interface SimpleAuthResult {
  ok: boolean;
  userId?: string;
  nickname: string;
  mode: 'supabase' | 'local';
  message: string;
}

export function getCurrentWeekId(): string {
  const d = new Date();
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - jan1.getTime()) / 86400000);
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`samguk_salt_${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function loginWithNicknamePin(nickname: string, pin: string): Promise<SimpleAuthResult> {
  const cleanName = nickname.trim();
  if (cleanName.length < 2 || !/^\d{4}$/.test(pin)) {
    return { ok: false, nickname: cleanName, mode: 'local', message: '닉네임 2글자 이상과 숫자 4자리 PIN을 입력하세요.' };
  }

  const client = supabase;
  if (!isSupabaseConfigured || !client) {
    return {
      ok: true,
      userId: `local_${cleanName}`,
      nickname: cleanName,
      mode: 'local',
      message: `${cleanName}님(로컬 모드)으로 입장했습니다.`,
    };
  }

  const pinHash = await hashPin(pin);
  const { data: existing, error: fetchErr } = await client
    .from('users')
    .select('id, nickname, pin_hash')
    .eq('nickname', cleanName)
    .maybeSingle();

  if (fetchErr) {
    return { ok: false, nickname: cleanName, mode: 'supabase', message: `DB 오류: ${fetchErr.message}` };
  }

  if (existing) {
    if (existing.pin_hash !== pinHash) {
      return { ok: false, nickname: cleanName, mode: 'supabase', message: 'PIN 번호가 일치하지 않습니다.' };
    }
    return { ok: true, userId: existing.id, nickname: existing.nickname, mode: 'supabase', message: `${existing.nickname}님 다시 오셨군요!` };
  }

  const { data: created, error: createErr } = await client
    .from('users')
    .insert({ nickname: cleanName, pin_hash: pinHash })
    .select('id, nickname')
    .single();

  if (createErr || !created) {
    return { ok: false, nickname: cleanName, mode: 'supabase', message: `가입 실패: ${createErr?.message ?? '알 수 없는 오류'}` };
  }

  return { ok: true, userId: created.id, nickname: created.nickname, mode: 'supabase', message: `${created.nickname}님 사내 서버 신규 등록 완료!` };
}

/** 내 방어 덱 · 전투력 · 비무 점수 · 시련의 탑 · 8대 권역 태수 기록을 users.defense_deck JSONB에 동기화 */
export async function syncUserSnapshot(
  userId: string | undefined,
  snapshot: {
    officeRank: number;
    power: number;
    powerBreakdown: PowerBreakdown;
    pvpPoints: number;
    pvpWins: number;
    pvpLosses: number;
    towerFloor: number;
    deck: RemoteDeckUnit[];
    regionRecords: Partial<Record<RegionId, RegionRecord>>;
  }
): Promise<void> {
  const client = supabase;
  if (!isSupabaseConfigured || !client || !userId || userId.startsWith('local_')) return;
  await client
    .from('users')
    .update({
      defense_deck: { ...snapshot, updatedAt: Date.now() },
    })
    .eq('id', userId);
}

/** 실제 가입된 전체 사내 동료 프로필 & PvP 랭킹 불러오기 */
export async function fetchAllColleagueProfiles(): Promise<RemotePlayerProfile[]> {
  const client = supabase;
  if (!isSupabaseConfigured || !client) return [];
  const { data, error } = await client
    .from('users')
    .select('id, nickname, defense_deck');

  if (error || !data) return [];

  const list: RemotePlayerProfile[] = [];
  for (const row of data) {
    const raw = row.defense_deck as Partial<RemotePlayerProfile> | null;
    if (!raw || !Array.isArray(raw.deck) || raw.deck.length === 0) continue;
    list.push({
      id: row.id as string,
      nickname: row.nickname as string,
      isBot: false,
      officeRank: typeof raw.officeRank === 'number' ? raw.officeRank : 0,
      power: typeof raw.power === 'number' ? raw.power : 3000,
      powerBreakdown: raw.powerBreakdown,
      pvpPoints: typeof raw.pvpPoints === 'number' ? raw.pvpPoints : 1000,
      pvpWins: typeof raw.pvpWins === 'number' ? raw.pvpWins : 0,
      pvpLosses: typeof raw.pvpLosses === 'number' ? raw.pvpLosses : 0,
      towerFloor: typeof raw.towerFloor === 'number' ? raw.towerFloor : 0,
      deck: raw.deck,
      regionRecords: raw.regionRecords ?? {},
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    });
  }
  return list.sort((a, b) => b.pvpPoints - a.pvpPoints || b.power - a.power);
}

/** 주간 레이드 최고 기록 서버 저장 */
export async function syncRaidDamage(
  userId: string | undefined,
  stageLevel: number,
  maxDamage: number,
  deck: RemoteDeckUnit[]
): Promise<void> {
  const client = supabase;
  if (!isSupabaseConfigured || !client || !userId || userId.startsWith('local_')) return;
  await client.from('raid_records').upsert(
    {
      week_id: getCurrentWeekId(),
      stage_level: stageLevel,
      user_id: userId,
      max_damage: maxDamage,
      used_deck_snapshot: deck,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'week_id,stage_level,user_id' }
  );
}

/** 주간 레이드 실서버 딜량 랭킹 불러오기 */
export async function fetchRaidLeaderboard(stageLevel: number): Promise<RemoteRaidEntry[]> {
  const client = supabase;
  if (!isSupabaseConfigured || !client) return [];

  const [{ data: recs }, { data: users }] = await Promise.all([
    client
      .from('raid_records')
      .select('user_id, max_damage')
      .eq('week_id', getCurrentWeekId())
      .eq('stage_level', stageLevel),
    client.from('users').select('id, nickname'),
  ]);

  if (!recs) return [];
  const nameMap = new Map<string, string>((users ?? []).map((u) => [u.id as string, u.nickname as string]));

  return recs
    .map((r) => ({
      userId: r.user_id as string,
      nickname: nameMap.get(r.user_id as string) ?? '사내군주',
      maxDamage: Number(r.max_damage ?? 0),
      isBot: false,
    }))
    .sort((a, b) => b.maxDamage - a.maxDamage);
}

/** 최근 전광판 12개 불러오기 */
export async function fetchRecentActivityFeed(): Promise<string[]> {
  const client = supabase;
  if (!isSupabaseConfigured || !client) return [];
  const { data } = await client
    .from('activity_feed')
    .select('summary')
    .order('created_at', { ascending: false })
    .limit(12);

  if (!data) return [];
  return data
    .map((r) => (r.summary as { text?: string } | null)?.text)
    .filter((t): t is string => Boolean(t));
}

export async function pushActivityFeed(userId: string | undefined, text: string): Promise<void> {
  const client = supabase;
  if (!isSupabaseConfigured || !client || !userId || userId.startsWith('local_')) return;
  await client.from('activity_feed').insert({
    type: 'drop',
    actor_id: userId,
    summary: { text },
  });
}

export function subscribeActivityFeed(onNewFeed: (text: string) => void): () => void {
  const client = supabase;
  if (!isSupabaseConfigured || !client) return () => {};
  const channel = client
    .channel('samguk-activity-feed')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'activity_feed' },
      (payload) => {
        const summary = payload.new?.summary as { text?: string } | undefined;
        if (summary?.text) onNewFeed(summary.text);
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
