import { db } from './supabase';

// 데이터 기준일: 마지막으로 성공한 동기화 시각 (10분 메모리 캐시)
// fresh=true(API·크론): Next 데이터 캐시를 거치지 않고 DB에서 바로 읽음
//   → 예전에 저장된 값이 계속 보이던 문제(11/2 고정) 방지
// fresh=false(ISR 페이지): 페이지가 하루 한 번만 다시 만들어지도록 기본 캐시 사용
const cache: Record<string, { at: number; v: string | null }> = {};
type Kind = 'benefits' | 'stores_import';

async function readFresh(kind: Kind): Promise<string | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  const q = `${url}/rest/v1/sync_log?select=started_at&kind=eq.${kind}&ok=eq.true&order=started_at.desc&limit=1`;
  const r = await fetch(q, { headers: { apikey: key, Authorization: `Bearer ${key}` }, cache: 'no-store' });
  if (!r.ok) return null;
  const j = (await r.json()) as { started_at?: string }[];
  return j[0]?.started_at ?? null;
}

export async function lastSync(kind: Kind, opts: { fresh?: boolean } = {}): Promise<string | null> {
  const ck = `${kind}:${opts.fresh ? 1 : 0}`;
  const c = cache[ck];
  if (c && Date.now() - c.at < 600000) return c.v;
  try {
    let v: string | null;
    if (opts.fresh) v = await readFresh(kind);
    else {
      const { data } = await db().from('sync_log').select('started_at').eq('kind', kind).eq('ok', true).order('started_at', { ascending: false }).limit(1);
      v = (data?.[0]?.started_at as string | undefined) ?? null;
    }
    cache[ck] = { at: Date.now(), v };
    return v;
  } catch { return null; }
}
