'use client';
import AdSlot from './AdSlot';
import QuickMenu from './QuickMenu';
import PickGrid, { BenefitCard, amountOf } from './PickGrid';
import { useMemo, useState } from 'react';
import Footer from './Footer';
import PopularNews from './PopularNews';
import { IcHeartFill, IcSearch } from './icons';
import { BItem } from '@/lib/types';
import { Profile, kidAges, manAge, regionLabel } from '@/lib/profile';
import { Check, Cond, Tier, explain, tierOf } from '@/lib/match';
import { CATEGORY_ORDER } from '@/lib/categories';
import { daysLeft } from '@/lib/deadline';
import { track } from '@/lib/client';
import { fmtAsOf } from '@/lib/types';

const SORTS = { dl: '마감 임박순', new: '최신순', like: '좋아요순', view: '조회순' } as const;
type SortKey = keyof typeof SORTS;
const PAGE = 20;

const SECTIONS: { tier: Tier; title: string; name: string; desc: string; badge: [string, string] }[] = [
  { tier: 'fit', title: '나에게 꼭 맞는 혜택', name: '꼭 맞음', desc: '내 조건을 콕 집은 혜택', badge: ['ok', '꼭 맞음'] },
  { tier: 'maybe', title: '받을 수도 있는 혜택', name: '확인 필요', desc: '신청처에 확인이 필요해요', badge: ['check', '확인 필요'] },
  { tier: 'all', title: '누구나 받는 혜택', name: '누구나', desc: '조건이 거의 없어요', badge: ['all', '누구나'] },
  { tier: 'no', title: '조건이 안 맞는 혜택', name: '안 맞음', desc: '왜 안 맞는지 보여드려요', badge: ['no', '안 맞음'] },
];

/** 기관 배지: 지역 기관은 시·도 이름을 떼서 짧게 */
function orgShort(o: string | null): string {
  if (!o) return '';
  const parts = o.split(/\s+/);
  const t = parts.length > 1 && /(특별시|광역시|특별자치시|특별자치도|도|통합특별시)$/.test(parts[0]) ? parts.slice(1).join(' ') : o;
  return t.length > 12 ? t.slice(0, 11) + '…' : t;
}

const condOf = (b: BItem): Cond => ({ lo: b.lo, hi: b.hi, codes: b.k, hint: b.h });

/** 카드 오른쪽 위 신청 기간 (30일 이내 마감은 주황) */
function dueOf(b: BItem): { text: string; hot: boolean; ended: boolean } {
  if (b.dk === 'dated' && b.de) {
    const n = daysLeft(b.de)!;
    if (n < 0) return { text: '신청 종료', hot: false, ended: true };
    if (n === 0) return { text: '오늘 마감', hot: true, ended: false };
    return { text: `마감 D-${n}`, hot: n <= 30, ended: false };
  }
  if (b.dk === 'always') return { text: '상시 신청', hot: false, ended: false };
  if (b.dk === 'no_application') return { text: '신청 불필요', hot: false, ended: false };
  return { text: '기한 확인', hot: false, ended: false };
}

/** 조건 한 줄을 칩 글자로 ("만 19~34세 대상 · 현재 만 39세" → "만 19~34세") */
const chipText = (c: Check) => {
  const t = (c.status === 'ok' && c.short) || c.detail.split(' · ')[0].replace(/\s*대상.*$/, '').replace(/\s*\(설명 기준\)/, '');
  return /^\d/.test(t) && c.label === '소득' ? `중위소득 ${t}` : t; // "51~75%" → "중위소득 51~75%"
};
type Chip = { k: 'ok' | 'q' | 'x' | 'any'; t: string };
/** 카드 조건 칩: 꼭 맞음=✓만 / 확인 필요=✓+? / 누구나=조건 없음 / 안 맞음=✕ 먼저 */
function chipsOf(b: BItem, t: Tier, p: Profile): Chip[] {
  if (!p.set) return [];
  const cs = explain(condOf(b), p);
  const ok: Chip[] = cs.filter((c) => c.status === 'ok').sort((a, z) => Number(!!z.specific) - Number(!!a.specific)).map((c) => ({ k: 'ok', t: chipText(c) }));
  if (b.lc && (t === 'fit' || t === 'maybe')) ok.unshift({ k: 'ok', t: p.sgg || regionLabel(p) });
  const q: Chip[] = cs.filter((c) => c.status === 'unknown').map((c) => ({ k: 'q', t: chipText(c) }));
  if (b.rg) q.unshift({ k: 'q', t: '해당 지역 주민' });
  const x: Chip[] = cs.filter((c) => c.status === 'no').map((c) => ({ k: 'x', t: chipText(c) + (/(만|이상|이하|이내)$/.test(chipText(c)) ? '' : '만') }));
  const out = t === 'fit' ? ok : t === 'maybe' ? [...ok, ...q] : t === 'no' ? [...x, ...ok] : ok.length ? ok : [{ k: 'any' as const, t: '조건 없이 신청' }];
  return out.slice(0, 4);
}


export default function BenefitsTab({ profile, items, error, region, asOf, liked, likeCounts, onOpen, goMy, onRetry, sharePrompt, onSharePrompt, onClosePrompt }: {
  profile: Profile; items: BItem[] | null; error: string | null; region: string; asOf?: string | null;
  liked: Record<string, true>; likeCounts: Record<string, number>;
  onOpen: (id: string) => void; goMy: () => void; onRetry: () => void;
  sharePrompt?: boolean; onSharePrompt?: () => void; onClosePrompt?: () => void;
}) {
  const [cat, setCat] = useState('전체');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('dl');
  const [picked, setPicked] = useState<Tier | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const [full, setFull] = useState(false); // 카드 추천 대신 전체 목록 보기

  const likesOf = (b: BItem) => likeCounts[b.id] ?? b.l;

  // 판정은 목록·내 조건이 바뀔 때만
  // 조건 입력 전엔 '전국 공통'만 보여주므로 특정 지역 주민 대상으로 보이는 혜택은 빼고,
  // 입력 후엔 지역을 확인할 수 없으니 '꼭 맞음·누구나' 대신 '확인 필요'로 둠
  const judged = useMemo(() => (items || [])
    .filter((b) => profile.set || !b.rg)
    .map((b) => {
      const t = tierOf(condOf(b), profile);
      return { b, t: b.rg && (t === 'fit' || t === 'all') ? ('maybe' as Tier) : t };
    }), [items, profile]);

  const query = q.trim().replace(/\s+/g, '');
  const visible = useMemo(() => {
    const base = judged;
    if (!query) return base;
    return base.filter(({ b }) => (b.n + b.s + (b.o || '') + b.c).replace(/\s+/g, '').includes(query));
  }, [judged, query]);

  // 분야를 고른 상태의 4칸 숫자
  const inCat = useMemo(() => visible.filter(({ b }) => cat === '전체' || b.c === cat), [visible, cat]);
  const total = useMemo(() => {
    const c: Record<Tier, number> = { fit: 0, maybe: 0, all: 0, no: 0 };
    inCat.forEach((x) => c[x.t]++);
    return c;
  }, [inCat]);
  // 고른 칸이 없으면: 꼭 맞음 → 확인 필요 → 누구나 → 안 맞음 중 처음으로 혜택이 있는 칸
  const pick: Tier = !profile.set ? 'maybe' : picked ?? (['fit', 'maybe', 'all', 'no'] as Tier[]).find((t) => total[t] > 0) ?? 'fit';
  const inTier = useMemo(() => visible.filter((x) => x.t === pick), [visible, pick]);

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    inTier.forEach(({ b }) => m.set(b.c, (m.get(b.c) || 0) + 1));
    return CATEGORY_ORDER.filter((c) => c === '전체' || c === cat || m.get(c)).map((c) => ({ key: c, count: c === '전체' ? inTier.length : m.get(c) || 0 }));
  }, [inTier, cat]);

  const sorted = useMemo(() => {
    const cmp: Record<SortKey, (a: BItem, b: BItem) => number> = {
      dl: (a, b) => Number(dueOf(a).ended) - Number(dueOf(b).ended) || (a.de || '9999').localeCompare(b.de || '9999') || b.v - a.v, // 신청 종료는 맨 뒤로
      new: (a, b) => (b.r || '').localeCompare(a.r || ''),
      like: (a, b) => likesOf(b) - likesOf(a) || b.v - a.v,
      view: (a, b) => b.v - a.v,
    };
    return inTier.filter(({ b }) => cat === '전체' || b.c === cat).sort((x, y) => cmp[sort](x.b, y.b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inTier, cat, sort, likeCounts]);

  const all = useMemo(() => {
    const c: Record<Tier, number> = { fit: 0, maybe: 0, all: 0, no: 0 };
    judged.forEach((x) => c[x.t]++);
    return c;
  }, [judged]);

  const age = manAge(profile.birth);
  const kids = kidAges(profile);
  const nothing = profile.set && all.fit + all.maybe + all.all === 0;
  const choose = (t: Tier) => { setPicked(t); setLimit(PAGE); track('pick_tier', { tier: t }); };

  const card = (b: BItem, t: Tier) => {
    const d = dueOf(b);
    const on = !!liked[b.id];
    const n = likesOf(b);
    const chips = chipsOf(b, t, profile);
    return (
      <button key={b.id} className={`item ${t === 'no' ? 'dimx' : ''} ${d.ended ? 'ended' : ''}`} onClick={() => onOpen(b.id)}>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <span className="tags">
            <span className="tag">{b.c}</span>
            {b.o && <span className={`org ${b.lc ? 'local' : ''}`}>{orgShort(b.o)}</span>}
          </span>
          <span className={`due ${d.hot ? 'hot' : ''} ${d.ended ? 'end' : ''}`}>{d.text}</span>
        </div>
        <strong>{b.n}</strong>
        {b.s && <span className="sum">{b.s}</span>}
        {chips.length > 0 && <span className="cchips">{chips.map((c, i) => <span key={i} className={c.k}>{c.k === 'ok' ? '✓ ' : c.k === 'q' ? '? ' : c.k === 'x' ? '✕ ' : ''}{c.t}</span>)}</span>}
        {(n > 0 || on) && <div className="row" style={{ justifyContent: 'flex-end' }}><span className={`lk ${on ? 'on' : ''}`}><IcHeartFill />{n.toLocaleString()}</span></div>}
      </button>
    );
  };

  const sortSel = <label className="sortsel"><span className="sr">정렬</span><select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{(Object.keys(SORTS) as SortKey[]).map((k) => <option key={k} value={k}>{SORTS[k]}</option>)}</select></label>;
  const pickCat = (k: string) => { setCat(k); setLimit(PAGE); track('pick_category', { cat: k }); };
  const asOfLine = [profile.set ? region : '', fmtAsOf(asOf) ? `${fmtAsOf(asOf)} 정부24 기준` : ''].filter(Boolean).join(' · ');
  // 카드 아래 칩: 꼭 맞음·누구나=금액(없으면 맞은 조건) / 확인 필요=확인할 조건 / 안 맞음=안 맞는 이유
  const chipFor = (b: BItem, t: Tier): { t: string; k: '' | 'q' | 'x' } => {
    const cs = chipsOf(b, t, profile);
    if (t === 'no') { const x = cs.find((c) => c.k === 'x'); if (x) return { t: x.t, k: 'x' }; }
    if (t === 'maybe') { const q = cs.find((c) => c.k === 'q'); if (q) return { t: q.t, k: 'q' }; }
    return { t: amountOf(b.s || '') || cs.find((c) => c.k === 'ok')?.t || '', k: '' };
  };
  const list = (
    <>
      {sorted.length === 0 && <div className="empty" style={{ padding: '14px 8px' }}>{query || cat !== '전체' ? '이 조건으로 찾은 혜택이 없어요' : '해당하는 혜택이 없어요'}</div>}
      <div className="pgw">
        {sorted.slice(0, limit).map(({ b }, i) => [
          <BenefitCard key={b.id} b={b} liked={!!liked[b.id]} chip={chipFor(b, pick)} onOpen={onOpen} dim={pick === 'no'} />,
          (i === 3 || (i > 3 && (i - 3) % 16 === 0)) ? <div key={`ad${i}`} className="pgad"><AdSlot where="benefits" size="banner" /></div> : null,
        ])}
      </div>
      {sorted.length > limit && <button className="morebtn" onClick={() => setLimit((l) => l + PAGE)}>더보기 ({(sorted.length - limit).toLocaleString()}개 남음)</button>}
    </>
  );

  const condLine = [
              age !== null ? `만 ${age}세` : null,
              regionLabel(profile),
              profile.inc ? `중위 ${profile.inc}` : null,
              kids.length ? `자녀 ${kids.length}명` : null,
              profile.head === 'Y' ? '세대주' : null,
              profile.marry === 'M' ? '기혼' : profile.marry === 'P' ? '결혼 예정' : null,
              ...profile.tags.filter((t) => t !== '해당 없음'),
            ].filter(Boolean).join(' · ');
  const quiet = !!items && items.length > 0 && !nothing; // 목록이 보이면 '내 조건' 줄은 카드 제목 아래로
  return (
    <>
      <label className="search"><span style={{ color: 'var(--mute)' }}><IcSearch /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} onBlur={() => query && track('search_benefit', { q: query })} placeholder="월세, 육아, 교통비로 찾아보세요" aria-label="혜택 검색" enterKeyHint="search" />
      </label>
      {!query && <QuickMenu />}

      {!profile.set ? (
        <section className="hero">
          <span className="pill">1분이면 끝나요</span>
          <b>내 조건을 먼저 입력해 주세요</b>
          <span style={{ fontSize: 14, lineHeight: 1.55 }}>생년월일, 사는 곳, 소득, 자녀를 알려주시면 받을 수 있는 혜택만 골라 드려요.</span>
          <button onClick={goMy}>내 조건 입력하기</button>
        </section>
      ) : !quiet ? (
        <section className="herox">
          <button className="hsum" onClick={goMy} aria-label="내 조건 바꾸기">
            <span className="hsum-l">내 조건</span>
            <span className="hsum-t">{condLine}</span>
            <span className="hsum-e" aria-hidden>수정 ›</span>
          </button>
          {<b className="hxt">{!items ? '내 조건에 맞는 혜택을 찾는 중이에요' : items.length === 0 ? '혜택 정보를 준비하고 있어요' : '지금 조건에 맞는 혜택이 없어요'}</b>}
        </section>
      ) : null}

      {sharePrompt && profile.set && (
        <div className="sprompt" role="status">
          <span aria-hidden>👨‍👩‍👧</span>
          <p><b>가족도 받을 수 있는 혜택이 있을지 몰라요</b><small>부모님·형제에게 올페어를 알려주세요</small></p>
          <button className="sbtn" onClick={onSharePrompt}>알려주기</button>
          <button className="sx" aria-label="닫기" onClick={onClosePrompt}>✕</button>
        </div>
      )}

      {error ? (
        <div className="empty">{error}<br /><button className="linkbtn" onClick={onRetry}>다시 불러오기</button></div>
      ) : !items ? (
        <div className="list" aria-busy="true"><div className="skel" /><div className="skel" /><div className="skel" /></div>
      ) : items.length === 0 ? (
        <div className="notice"><b>혜택 정보를 준비하고 있어요</b><span>정부24 혜택 목록을 받아오는 중이에요. 잠시 후 다시 열어주세요.</span><button className="linkbtn" onClick={onRetry}>다시 불러오기</button></div>
      ) : (
        <>
          {nothing && (
            <div className="notice">
              <b>입력한 조건에 맞는 혜택이 없어요</b>
              <span>아래 &lsquo;안 맞음&rsquo; 칸을 누르면 혜택마다 어떤 조건이 다른지, 어떻게 되면 받을 수 있는지 볼 수 있어요.</span>
              <button className="linkbtn" onClick={goMy}>내 조건 다시 확인하기</button>
            </div>
          )}
          {profile.set && !full && !query && !nothing && all.fit > 0 ? (
            <PickGrid
              items={judged.filter((x) => x.t === 'fit').map((x) => x.b)} liked={liked}
              fallback={(b) => chipsOf(b, 'fit', profile)[0]?.t || null}
              cond={condLine} onEdit={goMy}
              onOpen={onOpen} onAll={(c) => { setFull(true); setPicked('fit'); setCat(c); setLimit(PAGE); }}
            />
          ) : profile.set ? (
            <>
              <div className="pgtop">
                {all.fit > 0 && !query ? <button className="pgback" onClick={() => { setFull(false); track('pick_back', {}); }} aria-label="추천 카드로 돌아가기">‹ 전체 혜택</button> : <b className="pgttl">전체 혜택</b>}
                {sortSel}
              </div>
              <button className="pgcond" onClick={goMy}><span>{condLine}</span><em>수정 ›</em></button>
              <div className="tline" role="tablist" aria-label="혜택 분류">
                {SECTIONS.map((x) => (
                  <button key={x.tier} role="tab" aria-selected={pick === x.tier} className={`${x.tier} ${pick === x.tier ? 'on' : ''}`} onClick={() => choose(x.tier)}>
                    {x.name}<i>{total[x.tier].toLocaleString()}</i>
                  </button>
                ))}
              </div>
              <div className="pgcat" role="tablist" aria-label="혜택 분야">
                {counts.map((x) => <button key={x.key} role="tab" aria-selected={cat === x.key} className={cat === x.key ? 'on' : ''} onClick={() => pickCat(x.key)}>{x.key} <i>{x.count}</i></button>)}
              </div>
            </>
          ) : (
            <>
              <div className="pgtop"><span className="pgsub">전국 공통 혜택 {sorted.length.toLocaleString()}개</span>{sortSel}</div>
              <div className="pgcat" role="tablist" aria-label="혜택 분야">
                {counts.map((x) => <button key={x.key} role="tab" aria-selected={cat === x.key} className={cat === x.key ? 'on' : ''} onClick={() => pickCat(x.key)}>{x.key} <i>{x.count}</i></button>)}
              </div>
            </>
          )}
          {!(profile.set && !full && !query && !nothing && all.fit > 0) && list}
          {asOfLine && <p className="cap asofline">{asOfLine}</p>}
        </>
      )}
      <PopularNews variant="card" from="home" />
      <section className="seointro v2" aria-label="올페어 소개">
        <h2>올페어로 할 수 있는 것</h2>
        <div className="sigrid">
          <a href="/?tab=my"><i className="ic1"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" /></svg></i><b>내 혜택 찾기</b><small>1만여 개 중 맞춤 추천</small></a>
          <a href="/culture"><i className="ic2"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21s-6-5.5-6-10a6 6 0 1 1 12 0c0 4.5-6 10-6 10z" /><circle cx="12" cy="11" r="2.2" /></svg></i><b>문화누리 사용처</b><small>시·군·구별 가맹점·지도</small></a>
          <a href="/guide/median-income"><i className="ic3"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11.5h2M14 11.5h2M8 15.5h2M14 15.5h2" /></svg></i><b>지원금 계산기</b><small>중위소득·아동수당·연금</small></a>
          <a href="/guide"><i className="ic4"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z" /></svg></i><b>복지 가이드</b><small>헷갈리는 기준 한눈에</small></a>
        </div>
        <div className="sitags"><span>많이 찾는 가이드</span><div className="sitrow"><a href="/guide/youth-rent">청년월세</a><a href="/guide/parent-benefit">부모급여</a><a href="/guide/child-allowance">아동수당</a><a href="/guide/basic-pension">기초연금</a><a href="/guide/work-incentive">근로장려금</a></div></div>
      </section>
      <Footer notes={['꼭 맞음·확인 필요 표시는 공개된 조건만 비교한 참고 정보예요.', '정확한 지원 조건과 선정 여부는 신청처에서 꼭 확인하세요.']} />
    </>
  );
}
