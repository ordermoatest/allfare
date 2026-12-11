'use client';
import { useEffect, useState } from 'react';
import { GUIDES } from '@/lib/guides';
import { NEWS } from '@/lib/news';
import { upcoming } from '@/lib/events';
import { track } from '@/lib/client';
import { Logo } from './Brand';
import { IcShare } from './icons';

type Tab = 'home' | 'culture' | 'explore' | 'my';
export type PcActive = 'home' | 'culture' | 'region' | 'guide' | 'news' | 'my' | '';
// 가이드 게시판: 위 2개는 고정(추천), 아래는 최근 고친 순
const PIN_GUIDES = ['2027-welfare-changes', 'culture-nuri-2027'];

/**
 * PC(넓은 화면) 상단 메뉴바 — 폰에서는 숨김
 * 메인(/)에서는 go로 탭만 바꾸고, 다른 페이지에서는 주소로 이동
 */
export function PcTop({ active, go, onShare, hasProfile }: { active: PcActive; go?: (t: Tab) => void; onShare: () => void; hasProfile: boolean }) {
  const [open, setOpen] = useState(false);
  const to = (t: Tab, href: string) => () => { track('pc_menu', { to: t }); if (go) go(t); else location.href = href; };
  const culture = active === 'culture' || active === 'region';
  return (
    <header className="pctop">
      <div className="pctopin">
        <button className="pclogo" onClick={to('home', '/')} aria-label="올페어 처음으로"><Logo size={34} /><b>올페어</b><small>All <i>wel</i>Fare</small></button>
        <nav className="pcmenu" aria-label="메인 메뉴">
          <button className={active === 'home' ? 'on' : ''} onClick={to('home', '/')}>맞춤 혜택</button>
          <div className={`pcdrop ${open ? 'open' : ''}`} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
            <button className={culture ? 'on' : ''} onClick={to('culture', '/?tab=culture')} aria-haspopup="true" aria-expanded={open}
              onFocus={() => setOpen(true)}>문화누리 사용처 <span className="caret" aria-hidden>▾</span></button>
            <div className="pcdmenu" role="menu">
              <button role="menuitem" onClick={to('culture', '/?tab=culture')}><b>내 주변 지도로 찾기</b><small>가까운 가맹점과 결제 후기</small></button>
              <a role="menuitem" href="/culture" onClick={() => track('pc_menu', { to: 'region' })}><b>지역별 목록으로 찾기</b><small>시·도, 시·군·구별 가맹점</small></a>
            </div>
          </div>
          <a className={active === 'guide' ? 'on' : ''} href={go ? undefined : '/guide'} onClick={(e) => { if (go) { e.preventDefault(); go('explore'); } track('pc_menu', { to: 'guide' }); }} role={go ? 'button' : undefined} style={{ cursor: 'pointer' }}>복지 가이드</a>
          <a className={active === 'news' ? 'on' : ''} href="/news" onClick={() => track('pc_menu', { to: 'news' })}>복지 소식</a>
        </nav>
        <div className="pctopr">
          <button className="pcbtn" onClick={onShare}><IcShare size={16} />공유</button>
          <button className={`pcbtn pri ${active === 'my' ? 'on' : ''}`} onClick={to('my', '/?tab=my')}>{hasProfile ? '내 조건 수정' : '내 조건 입력하기'}</button>
        </div>
      </div>
    </header>
  );
}

/** PC(넓은 화면)에서만 보이는 양옆 — 왼쪽: 소개·일정·QR / 오른쪽: 바로가기·인기 소식·가이드·공유 */
export default function PcSide({ onShare, onMy }: { onShare: () => void; onMy: () => void }) {
  const pinG = PIN_GUIDES.map((s) => GUIDES.find((g) => g.slug === s)).filter(Boolean) as typeof GUIDES;
  const restG = GUIDES.filter((g) => !PIN_GUIDES.includes(g.slug)).sort((a, b) => b.updated.localeCompare(a.updated)).slice(0, 3);
  // 소식 게시판: 최근 45일 인기 2개 고정 + 최신순
  const [hotN, setHotN] = useState<string[]>([]);
  useEffect(() => {
    fetch('/api/news/popular').then((r) => r.json()).then((j: { items?: { slug: string }[] }) => {
      const cut = new Date(Date.now() - 45 * 86400000).toISOString().slice(0, 10);
      setHotN((j.items || []).map((x) => x.slug).filter((sl) => NEWS.some((n) => n.slug === sl && String(n.date) >= cut)).slice(0, 2));
    }).catch(() => {});
  }, []);
  const newsRows = [...hotN.map((sl) => NEWS.find((n) => n.slug === sl)!), ...NEWS.filter((n) => !hotN.includes(n.slug))].slice(0, 5);
  // 날짜 계산은 브라우저에서 (서버와 하루 차이 방지)
  const [evs, setEvs] = useState<ReturnType<typeof upcoming>>([]);
  const [today, setToday] = useState('');
  useEffect(() => {
    setEvs(upcoming(5));
    const n = new Date(Date.now() + 9 * 3600000);
    setToday(`${n.getUTCMonth() + 1}월 ${n.getUTCDate()}일 기준`);
  }, []);

  return (
    <>
      <aside className="pcside left" aria-label="올페어 소개와 일정">
        <div className="pcintro">
          <h2><span>내가 받을 수 있는</span> <span>복지 혜택,</span> <span>1분이면 찾아요</span></h2>
        </div>
        {evs.length > 0 && (
          <section>
            <p className="pcbh"><b>놓치면 안 되는 일정</b>{today && <small>{today}</small>}</p>
            <div className="pcbd">
              {evs.map((e) => (
                <a key={e.title} href={`/guide/${e.slug}`} onClick={() => track('pc_event', { slug: e.slug })}>
                  <span className="t">{e.title}</span><em className={e.hot ? 'hot' : ''}>{e.dday}</em>
                </a>
              ))}
            </div>
          </section>
        )}
        <div className="pcqr">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/qr.svg" alt="올페어 바로가기 QR코드" width={72} height={72} />
          <div><b>폰으로 보면 더 편해요</b><small>카메라로 비추면 바로 열려요</small></div>
        </div>
      </aside>

      <aside className="pcside right" aria-label="바로가기">
        <section>
          <p className="pcbh"><b>복지 가이드</b><a href="/guide">더보기 ›</a></p>
          <div className="pcbd">
            {[...pinG, ...restG].map((g, i) => (
              <a key={g.slug} className={i < pinG.length ? 'pin' : ''} href={`/guide/${g.slug}`} onClick={() => track('pc_side', { to: g.slug })}>{i < pinG.length && <i className="pcbadge">추천</i>}<span className="t">{g.title}</span><em>{g.updated.slice(5).replace('-', '.')}</em></a>
            ))}
          </div>
        </section>
        <section>
          <p className="pcbh"><b>복지 소식</b><a href="/news">더보기 ›</a></p>
          <div className="pcbd">
            {newsRows.map((n) => (
              <a key={n.slug} className={hotN.includes(n.slug) ? 'pin' : ''} href={`/news/${n.slug}`} onClick={() => track('pc_side', { to: 'news_' + n.slug })}>{hotN.includes(n.slug) && <i className="pcbadge hot">인기</i>}<span className="t">{n.title}</span><em>{String(n.date).slice(5).replace('-', '.')}</em></a>
            ))}
          </div>
        </section>
      </aside>
    </>
  );
}
