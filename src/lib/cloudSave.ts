const STORAGE_KEY = 'samguk-web-v9';
const CODE_PREFIX = 'SG9:';

function getSupabaseRestConfig(): { url: string; anonKey: string } | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const url = (env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const anonKey = (env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isCloudSyncConfigured(): boolean {
  return Boolean(getSupabaseRestConfig());
}

/** 닉네임 + PIN 조합으로 안전한 동기화 키 생성 */
export function buildSyncKey(nickname: string, pin: string): string {
  const cleanName = nickname.trim().toLowerCase().replace(/\s+/g, '_');
  const cleanPin = pin.trim();
  return `${cleanName}::${cleanPin}`;
}

/** 현재 브라우저 세이브 데이터를 텍스트 코드(SG9:...)로 내보내기 */
export function exportLocalSaveCode(): { ok: true; code: string } | { ok: false; message: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ok: false, message: '저장된 게임 데이터가 없습니다.' };
    const bytes = new TextEncoder().encode(raw);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin);
    return { ok: true, code: `${CODE_PREFIX}${b64}` };
  } catch {
    return { ok: false, message: '세이브 코드 생성 중 오류가 발생했습니다.' };
  }
}

/** 텍스트 세이브 코드(SG9:... 또는 순수 JSON) 검증 후 localStorage에 복원 */
export function importLocalSaveCode(input: string): { ok: true; message: string } | { ok: false; message: string } {
  try {
    const trimmed = input.trim();
    if (!trimmed) return { ok: false, message: '세이브 코드를 입력해 주세요.' };
    let rawJson = trimmed;
    if (trimmed.startsWith(CODE_PREFIX)) {
      const b64 = trimmed.slice(CODE_PREFIX.length).replace(/\s+/g, '');
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      rawJson = new TextDecoder().decode(bytes);
    }
    const parsed = JSON.parse(rawJson) as { state?: { generals?: unknown[]; resources?: unknown } };
    if (!parsed || typeof parsed !== 'object' || !parsed.state || !Array.isArray(parsed.state.generals)) {
      return { ok: false, message: '올바른 중원 혼돈기 세이브 코드가 아닙니다.' };
    }
    localStorage.setItem(STORAGE_KEY, rawJson);
    return { ok: true, message: '세이브 데이터를 불러왔습니다! 화면을 새로고침합니다.' };
  } catch {
    return { ok: false, message: '세이브 코드 형식이 손상되었거나 올바르지 않습니다.' };
  }
}

/** Supabase cloud_saves 테이블에 전체 세이브 업로드 (PC → 핸드폰) */
export async function uploadCloudSave(
  nickname: string,
  pin: string
): Promise<{ ok: boolean; message: string; updatedAt?: string }> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) {
    return { ok: false, message: '클라우드 환경변수(VITE_SUPABASE_URL)가 없어 오프라인 세이브 코드를 사용해 주세요.' };
  }
  if (!nickname.trim() || pin.trim().length < 4) {
    return { ok: false, message: '닉네임과 PIN 4자리 이상을 입력해 주세요.' };
  }
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { ok: false, message: '저장할 게임 데이터가 없습니다.' };

  try {
    const payloadObj = JSON.parse(raw);
    const syncKey = buildSyncKey(nickname, pin);
    const updatedAt = new Date().toISOString();
    const res = await fetch(`${cfg.url}/rest/v1/cloud_saves?on_conflict=sync_key`, {
      method: 'POST',
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        sync_key: syncKey,
        nickname: nickname.trim(),
        payload: payloadObj,
        updated_at: updatedAt,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      if (res.status === 404 || errText.includes('cloud_saves')) {
        return {
          ok: false,
          message: 'Supabase에 cloud_saves 테이블이 아직 없습니다. 안내된 SQL 1회 실행 후 다시 눌러주시거나, 아래 [세이브 코드 복사]를 이용해 주세요.',
        };
      }
      return { ok: false, message: `클라우드 저장 실패 (${res.status}). 잠시 후 다시 시도해 주세요.` };
    }
    return { ok: true, message: `☁️ 클라우드 저장 완료! (${nickname.trim()}) 이제 다른 기기에서 불러올 수 있습니다.`, updatedAt };
  } catch {
    return { ok: false, message: '네트워크 오류로 클라우드 저장에 실패했습니다.' };
  }
}

/** Supabase cloud_saves 테이블에서 전체 세이브 다운로드 (핸드폰 ← PC) */
export async function downloadCloudSave(
  nickname: string,
  pin: string
): Promise<{ ok: boolean; message: string }> {
  const cfg = getSupabaseRestConfig();
  if (!cfg) {
    return { ok: false, message: '클라우드 환경변수가 설정되지 않아 오프라인 세이브 코드를 사용해 주세요.' };
  }
  if (!nickname.trim() || pin.trim().length < 4) {
    return { ok: false, message: '저장할 때 사용한 닉네임과 PIN 4자리 이상을 입력해 주세요.' };
  }
  try {
    const syncKey = buildSyncKey(nickname, pin);
    const res = await fetch(
      `${cfg.url}/rest/v1/cloud_saves?sync_key=eq.${encodeURIComponent(syncKey)}&select=payload,updated_at&limit=1`,
      {
        headers: {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
        },
      }
    );
    if (!res.ok) {
      if (res.status === 404) {
        return { ok: false, message: 'Supabase에 cloud_saves 테이블이 아직 없습니다. SQL 1회 실행 후 이용해 주세요.' };
      }
      return { ok: false, message: `클라우드 불러오기 실패 (${res.status}).` };
    }
    const rows = (await res.json()) as { payload?: unknown; updated_at?: string }[];
    if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.payload) {
      return { ok: false, message: '일치하는 클라우드 세이브가 없습니다. 닉네임과 PIN을 확인해 주세요.' };
    }
    const serialized = typeof rows[0].payload === 'string' ? rows[0].payload : JSON.stringify(rows[0].payload);
    const parsed = JSON.parse(serialized) as { state?: { generals?: unknown[] } };
    if (!parsed?.state || !Array.isArray(parsed.state.generals)) {
      return { ok: false, message: '클라우드 세이브 데이터가 손상되었습니다.' };
    }
    localStorage.setItem(STORAGE_KEY, serialized);
    return { ok: true, message: '☁️ 클라우드 세이브 불러오기 성공! 화면을 새로고침합니다.' };
  } catch {
    return { ok: false, message: '네트워크 오류로 클라우드 불러오기에 실패했습니다.' };
  }
}
