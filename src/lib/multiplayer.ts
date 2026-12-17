import { isSupabaseConfigured, supabase } from './supabase';

export interface SimpleAuthResult {
  ok: boolean;
  userId?: string;
  nickname: string;
  mode: 'supabase' | 'local';
  message: string;
}

async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(`samguk_salt_${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** 닉네임 + 4자리 PIN 초간단 사내 로그인 (Supabase 미설정 시 로컬 자동 전환) */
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
      message: `${cleanName}님(로컬 모드)으로 입장했습니다. (Vercel 환경 변수 설정 시 실서버 연동)`,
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

/** 실시간 득템 전광판 기록 전송 */
export async function pushActivityFeed(userId: string | undefined, text: string): Promise<void> {
  const client = supabase;
  if (!isSupabaseConfigured || !client || !userId || userId.startsWith('local_')) return;
  await client.from('activity_feed').insert({
    type: 'drop',
    actor_id: userId,
    summary: { text },
  });
}

/** 실시간 전광판 구독 */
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
