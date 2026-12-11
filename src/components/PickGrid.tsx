'use client';
import { useEffect, useMemo, useState } from 'react';
import AdSlot from './AdSlot';
import { BItem } from '@/lib/types';
import { daysLeft } from '@/lib/deadline';
import { track } from '@/lib/client';
import { CATEGORY_ORDER } from '@/lib/categories';

// 분야별 색·아이콘 (24 그리드 선 아이콘)
const CAT: Record<string, [string, JSX.Element]> = {
  '생활': ['#22a06b', <><path d="M5 9h14l-1.2 10H6.2z" /><path d="M9 9V7a3 3 0 0 1 6 0v2" /></>],
  '주거': ['#3d7be0', <><path d="M4 11l8-6 8 6v9H4z" /><path d="M10 20v-5h4v5" /></>],
  '육아·교육': ['#ec8a1c', <><circle cx="12" cy="9" r="5" /><path d="M10 9h.01M14 9h.01M10.5 11.3c1 .6 2 .6 3 0M7 20.5c1.4-2 3-3 5-3s3.6 1 5 3" /></>],
  '임신·출산': ['#e0559b', <><circle cx="12" cy="6" r="2.5" /><path d="M9 21v-6l-1-4a4 4 0 0 1 8 1c0 2-1 3-2 3v6" /></>],
  '의료': ['#e5533d', <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>],
  '돌봄': ['#c2702a', <><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></>],
  '일자리': ['#7a5cdb', <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5h6v2M3 12.5h18" /></>],
  '문화·환경': ['#d6489b', <><path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 0 0-4V5H4z" /><path d="M14 5v11" /></>],
  '농림어업': ['#6b9e2f', <><path d="M12 21V10M12 10c0-4 3-6 7-6 0 4-3 6-7 6zM12 13c0-3-2.5-5-6-5 0 3 2.5 5 6 5z" /></>],
  '행정·안전': ['#5b6b80', <><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" /></>],
};
const DEF: [string, JSX.Element] = ['#5b6b80', <><circle cx="12" cy="12" r="8" /><path d="M12 8v5M12 16h.01" /></>];

/** 설명에서 금액 한 덩어리 뽑기 ("월 최대 20만원", "최대 500만원", "1인 15만원") */
function amountOf(s: string): string | null {
  const m = s.match(/((?:월|연|1인당?|1회|가구당|1인)\s*)?(?:최대\s*)?[0-9][0-9,.]*\s*(?:~\s*[0-9][0-9,.]*\s*)?(?:억|천만|백만|만)?\s*원/);
  if (!m) return null;
  const t = m[0].replace(/\s+/g, ' ').trim();
  return /^[0-9,]+원$/.test(t.replace(/\s/g, '')) && Number(t.replace(/[^0-9]/g, '')) < 1000 ? null : t;
}
function due(b: BItem): { t: string; k: 'hot' | 'al' | '' } {
  if (b.dk === 'dated' && b.de) {
    const n = daysLeft(b.de)!;
    if (n === 0) return { t: '오늘 마감', k: 'hot' };
    return { t: `D-${n}`, k: n <= 30 ? 'hot' : '' };
  }
  if (b.dk === 'always') return { t: '상시신청', k: 'al' };
  if (b.dk === 'no_application') return { t: '신청 불필요', k: 'al' };
  return { t: '기한 확인', k: '' };
}
const ended = (b: BItem) => b.dk === 'dated' && !!b.de && (daysLeft(b.de) ?? 0) < 0;
const orgOf = (o: string | null) => { if (!o) return ''; const p = o.split(/\s+/); return p.length > 1 && /(특별시|광역시|특별자치시|특별자치도|도|통합특별시)$/.test(p[0]) ? p.slice(1).join(' ') : o; };
const Heart = ({ on }: { on: boolean }) => <svg viewBox="0 0 24 24" width="18" height="18" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.8} aria-hidden><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>;

/** 혜택 카드 한 장 (추천·전체 목록 공용) — chip.k: '' 금액·조건 / 'q' 확인 필요 / 'x' 안 맞는 이유 */
export function BenefitCard({ b, liked, chip, onOpen, dim }: { b: BItem; liked: boolean; chip?: { t: string; k: '' | 'q' | 'x' }; onOpen: (id: string) => void; dim?: boolean }) {
  const [col, ic] = CAT[b.c] || DEF;
  const d = due(b);
  return (
    <button className={`pc ${dim ? 'dim' : ''} ${ended(b) ? 'end' : ''}`} style={{ '--c': col } as React.CSSProperties} onClick={() => { track('card_open', { id: b.id }); onOpen(b.id); }}>
      <span className="pct">
        <span className="pccat">{b.c}</span>
        <span className="pcr"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="pcic">{ic}</svg><span className={`pclk ${liked ? 'on' : ''}`}><Heart on={liked} /></span></span>
      </span>
      <b>{b.n}</b>
      {b.s && <span className="pcs">{b.s}</span>}
      <span className="pcm">{orgOf(b.o)}<em className={ended(b) ? '' : d.k}>{ended(b) ? '신청 종료' : d.t}</em></span>
      {chip?.t && <span className={`pcchip ${chip.k}`}>{chip.k === 'q' ? '? ' : chip.k === 'x' ? '✕ ' : ''}{chip.t}</span>}
    </button>
  );
}
export { amountOf };

/** 내 조건에 꼭 맞는 혜택 4개를 카드로 (2×2) + 아래 '더보기'로 전체 목록 */
export default function PickGrid({ items, liked, fallback, onOpen, onAll, cond, onEdit }: {
  items: BItem[]; liked: Record<string, true>; fallback: (b: BItem) => string | null; cond?: string; onEdit?: () => void;
  onOpen: (id: string) => void; onAll: (cat: string) => void;
}) {
  const per = 4; // 폰·PC 모두 2×2, 나머지는 '더보기'로 전체 목록
  const [cat, setCat] = useState('전체');
  // 광고 위치: 폰은 카드 첫 줄 다음, PC는 '더보기' 아래 (화면 크기로 한 곳만 그림)
  const [pc, setPc] = useState<boolean | null>(null);
  useEffect(() => { setPc(window.matchMedia('(min-width: 1120px)').matches); }, []);
  // 마감 지난 건 빼고, 많이 본 순
  const base = useMemo(() => items.filter((b) => !ended(b)).sort((a, b) => b.v - a.v), [items]);
  const cats = useMemo(() => {
    const m = new Map<string, number>(); base.forEach((b) => m.set(b.c, (m.get(b.c) || 0) + 1));
    return CATEGORY_ORDER.filter((c) => c === '전체' || m.get(c)).map((c) => ({ c, n: c === '전체' ? base.length : m.get(c)! }));
  }, [base]);
  const list = useMemo(() => base.filter((b) => cat === '전체' || b.c === cat), [base, cat]);
  const shown = list.slice(0, per);

  return (
    <section className="pg" aria-label="나에게 꼭 맞는 혜택">
      <div className="pgh">
        <b>나에게 꼭 맞는 혜택</b>
      </div>
      {cond && <button className="pgcond" onClick={onEdit}><span>{cond}</span><em>수정 ›</em></button>}
      {cats.length > 2 && (
        <div className="pgcat" role="tablist">
          {cats.map((x) => <button key={x.c} role="tab" aria-selected={cat === x.c} className={cat === x.c ? 'on' : ''} onClick={() => { setCat(x.c); track('pick_cat', { cat: x.c }); }}>{x.c} <i>{x.n}</i></button>)}
        </div>
      )}
      <div className="pgw">
        {shown.map((b, i) => [<BenefitCard key={b.id} b={b} liked={!!liked[b.id]} chip={{ t: amountOf(b.s || '') || fallback(b) || '', k: '' }} onOpen={onOpen} />, i === 1 && pc === false && shown.length > 2 ? <div key="ad" className="pgad"><AdSlot where="pick_m" size="banner" /></div> : null])}
      </div>
      <button className="pgmore" onClick={() => { track('pick_all', { cat }); onAll(cat); }}>{cat === '전체' ? '꼭 맞는 혜택' : cat} {list.length.toLocaleString()}개 더보기 ›</button>
      {pc && <div className="pgad2"><AdSlot where="pick_pc" size="banner" /></div>}
    </section>
  );
}
