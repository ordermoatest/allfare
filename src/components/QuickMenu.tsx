'use client';
import TrackLink from './TrackLink';
import { useEffect, useRef, useState } from 'react';

// 선 아이콘 (24 그리드)
const P: Record<string, JSX.Element> = {
  pin: <><path d="M12 21s-6-5.5-6-10a6 6 0 1 1 12 0c0 4.5-6 10-6 10z" /><circle cx="12" cy="11" r="2.2" /></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4.5" cy="6" r="1" /><circle cx="4.5" cy="12" r="1" /><circle cx="4.5" cy="18" r="1" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  cal: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 9.5h16M9 3v4M15 3v4" /></>,
  baby: <><circle cx="12" cy="9" r="5" /><path d="M10 9h.01M14 9h.01M10.5 11.3c1 .6 2 .6 3 0M7 20.5c1.4-2 3-3 5-3s3.6 1 5 3" /></>,
  senior: <><circle cx="12" cy="6.5" r="3" /><path d="M8 21v-6a4 4 0 0 1 8 0v6M17.5 13v8" /></>,
  work: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M9 7V5h6v2M3 12.5h18" /></>,
  calc: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11.5h2M14 11.5h2M8 15.5h2M14 15.5h2" /></>,
  home: <><path d="M4 11l8-6 8 6v9H4z" /><path d="M10 20v-5h4v5" /></>,
};

type Item = { k: string; t: string; href: string; badge?: string };

/** 시즌 칸: 12월 잔액 소멸 → 1월 2027 금액 → 2~11월 신청 안내 */
function season(): Item {
  const n = new Date(Date.now() + 9 * 3600000);
  const m = n.getUTCMonth() + 1;
  if (m === 12) return { k: 'clock', t: '잔액 쓰는 곳', href: '/guide/culture-nuri-year-end', badge: `D-${Math.max(0, 31 - n.getUTCDate())}` };
  if (m === 1) return { k: 'clock', t: '2027 문화누리', href: '/guide/culture-nuri-2027' };
  return { k: 'clock', t: '문화누리 신청', href: '/guide/culture-nuri-card' };
}

const BASE: Item[] = [
  { k: 'pin', t: '내 주변 사용처', href: '/?tab=culture' },
  { k: 'list', t: '지역별 사용처', href: '/culture' },
  { k: 'cal', t: '2027 복지', href: '/guide/2027-welfare-changes' },
  { k: 'baby', t: '아동수당 계산', href: '/guide/child-money-calc' },
  { k: 'senior', t: '기초연금 계산', href: '/guide/basic-pension-calc' },
  { k: 'work', t: '근로장려금', href: '/guide/work-incentive-calc' },
  { k: 'calc', t: '중위소득 계산', href: '/guide/median-income' },
  { k: 'home', t: '세대주 확인', href: '/guide/household-head' },
];

/** 홈 검색창 아래 퀵메뉴 — 폰은 밀어서, PC는 좌우 화살표로 넘김 */
export default function QuickMenu() {
  const [items, setItems] = useState<Item[]>(() => [BASE[0], BASE[1], ...BASE.slice(2)]);
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ l: true, r: false });
  useEffect(() => { setItems([BASE[0], BASE[1], season(), ...BASE.slice(2)]); }, []);
  const upd = () => { const el = ref.current; if (!el) return; setEdge({ l: el.scrollLeft < 12, r: el.scrollLeft + el.clientWidth > el.scrollWidth - 12 }); };
  useEffect(() => { upd(); }, [items]);
  const move = (d: number) => { const el = ref.current; if (el) el.scrollBy({ left: d * el.clientWidth * 0.8, behavior: 'smooth' }); };
  return (
    <nav className="qm" aria-label="자주 찾는 메뉴">
      {!edge.l && <button className="qmarr l" onClick={() => move(-1)} aria-label="이전 메뉴">‹</button>}
      <div className="qmrow" ref={ref} onScroll={upd}>
        {items.map((it) => (
          <TrackLink key={it.href} href={it.href} event="quick_menu" params={{ to: it.href }}>
            <span className="qmi">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>{P[it.k]}</svg>
              {it.badge && <em>{it.badge}</em>}
            </span>
            <span className="qmt">{it.t}</span>
          </TrackLink>
        ))}
      </div>
      {!edge.r && <button className="qmarr r" onClick={() => move(1)} aria-label="다음 메뉴">›</button>}
    </nav>
  );
}
