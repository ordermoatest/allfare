import Brand from './Brand';
import ShareButton from './ShareButton';
import MoreBenefits from './MoreBenefits';
import Footer from './Footer';
import YearEndNotice from './YearEndNotice';
import type { RegionStore } from '@/lib/server/regionStores';
import { SITE } from '@/lib/site';
import { fmtAsOf } from '@/lib/types';

const PER_CAT = 30;

/** 지역별 문화누리카드 사용처 (서버에서 그리는 검색용 페이지) */
export default function RegionStores({ sidoShort, sidoFull, sgg, stores, siblings, asOf }: {
  sidoShort: string; sidoFull: string; sgg?: string; stores: RegionStore[]; siblings: { label: string; href: string }[]; asOf?: string | null;
}) {
  const place = sgg ? `${sidoShort} ${sgg}` : sidoShort;
  const cats = new Map<string, RegionStore[]>();
  stores.forEach((s) => { const c = s.category || '기타'; cats.set(c, [...(cats.get(c) || []), s]); });
  const catList = Array.from(cats.entries()).sort((a, b) => b[1].length - a[1].length);
  const geo = stores.filter((s) => s.lat && s.lng);
  const center = geo.length ? { lat: geo.reduce((a, s) => a + (s.lat || 0), 0) / geo.length, lng: geo.reduce((a, s) => a + (s.lng || 0), 0) / geo.length } : null;
  const mapHref = center ? `/?tab=culture&lat=${center.lat.toFixed(5)}&lng=${center.lng.toFixed(5)}&at=${encodeURIComponent(place)}` : '/?tab=culture';
  const crumbs = [
    { name: '올페어', item: `${SITE}/` },
    { name: '문화누리카드 사용처', item: `${SITE}/culture` },
    { name: sidoShort, item: `${SITE}/culture/${encodeURIComponent(sidoShort)}` },
    ...(sgg ? [{ name: sgg, item: `${SITE}/culture/${encodeURIComponent(sidoShort)}/${encodeURIComponent(sgg)}` }] : []),
  ];
  const n = (x: number) => x.toLocaleString();
  const eg = (l: RegionStore[]) => l.slice(0, 2).map((s) => s.name).join(', ');
  // AI·검색엔진이 그대로 인용하기 좋은 질문·답 (화면과 구조화 데이터 둘 다)
  const faq = stores.length ? [
    { q: `${place}에서 문화누리카드 어디서 쓸 수 있나요?`, a: `${sidoFull}${sgg ? ` ${sgg}` : ''}에는 문화누리카드 가맹점이 ${n(stores.length)}곳 있어요. ${catList.slice(0, 3).map(([c, l]) => `${c} ${n(l.length)}곳(${eg(l)} 등)`).join(', ')} 순으로 많아요.` },
    { q: '2026년 문화누리카드는 얼마이고 언제까지 써야 하나요?', a: '1인당 연 15만원(13~18세·60~64세는 16만원)이에요. 12월 31일이 지나면 남은 금액은 사라지고 다음 해로 넘어가지 않아요. 올해 3만원 이상 쓰고 자격이 유지되면 2027년에는 신청 없이 자동으로 충전돼요.' },
    { q: '문화누리카드로 안 되는 곳은 어디인가요?', a: '음식점, 카페, 편의점, 다이소, 옷가게, 가전 매장에서는 쓸 수 없어요. 서점·영화관·공연·전시·체육시설·여행처럼 문화·여행·체육 분야 가맹점에서만 결제돼요. 가맹점이라도 결제 전 가게에 확인하는 게 좋아요.' },
    { q: '가까운 가맹점이 없으면 온라인으로도 쓸 수 있나요?', a: '네. 교보문고·예스24·알라딘 같은 온라인 서점, 영화 예매, OTT, 여행 예약 사이트 중 가맹점으로 등록된 곳에서 쓸 수 있어요. 처음 온라인에서 쓰려면 문화누리 누리집에서 인터넷 사용 등록을 하세요.' },
  ] : [];
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })) },
    ...(faq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
  ];

  return (
    <main className="doc guide">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Brand href="/" />
      <nav className="gcrumb"><a href="/culture">🎫 지역별 문화누리카드 사용처</a> › <a href={`/culture/${encodeURIComponent(sidoShort)}`}>{sidoShort}</a>{sgg && <> › {sgg}</>}</nav>
      <div className="gtitle"><h1>{place} 문화누리카드 사용처</h1><ShareButton title={`${place} 문화누리카드 사용처`} text={stores.length ? `가맹점 ${stores.length.toLocaleString()}곳 · 올페어` : '올페어'} from="region_top" /></div>
      {stores.length ? (
        <p>{sidoFull}{sgg ? ` ${sgg}` : ''}에서 문화누리카드를 쓸 수 있는 가맹점은 <b>{stores.length.toLocaleString()}곳</b>이에요.
          {catList.length > 0 && <> {catList.slice(0, 3).map(([c, l]) => `${c} ${l.length}곳`).join(', ')} 순으로 많아요.</>} 2026년 지원금(1인 15만원)은 <b>12월 31일</b>까지 써야 해요.</p>
      ) : (
        <p>아직 {place}의 가맹점 정보를 정리하고 있어요. 올페어 지도에서 가까운 사용처를 찾아보세요.</p>
      )}
      <YearEndNotice from="region" />
      <a className="gcta" href={mapHref}>📍 {place} 사용처 지도로 보기 →</a>

      {catList.length > 0 && (
        <div className="rchips">
          {catList.map(([c, l]) => <a key={c} href={`#c-${encodeURIComponent(c)}`} className="rchip">{c} <i>{l.length}</i></a>)}
        </div>
      )}

      {catList.map(([c, l]) => (
        <section key={c} id={`c-${encodeURIComponent(c)}`} className="rsec">
          <h2>{c} <span className="gsmall">{l.length}곳</span></h2>
          <ul className="rlist">
            {l.slice(0, PER_CAT).map((s) => (
              <li key={s.id}>
                <b>{s.name}{s.reviews ? <em className="rrv"> 후기 {s.reviews}</em> : null}</b>
                <span>{s.address}</span>
                {s.phone && <a href={`tel:${s.phone.replace(/[^0-9]/g, '')}`}>{s.phone}</a>}
              </li>
            ))}
          </ul>
          {l.length > PER_CAT && <a className="plink" href={mapHref}>{c} {(l.length - PER_CAT).toLocaleString()}곳 더 보기 (지도) →</a>}
        </section>
      ))}

      {faq.length > 0 ? (
        <section className="gfaq">
          <h2>{place} 문화누리카드 자주 묻는 질문</h2>
          {faq.map((f, i) => <details key={f.q} open={i === 0}><summary>{f.q}</summary><p>{f.a}</p></details>)}
        </section>
      ) : (
        <>
          <h2>문화누리카드, 이것만 알아두세요</h2>
          <ul>
            <li>2026년 문화누리카드는 1인당 연 15만원(13~18세·60~64세는 16만원)이에요.</li>
            <li>기초생활수급자·차상위계층 중 만 6세 이상이면 받을 수 있어요.</li>
            <li>가맹점 목록은 공개 자료 기준이라 실제와 다를 수 있어요. 방문 전에 가게에 결제 가능 여부를 확인해 보세요.</li>
          </ul>
        </>
      )}
      <a className="plink" href="/guide/culture-nuri-card">문화누리카드 신청 방법 자세히 보기 →</a>
      <ShareButton title={`${place} 문화누리카드 사용처`} text="우리 동네 문화누리카드 사용처 · 올페어" from="region_bottom" big label="이 지역 사용처 공유하기" />

      {siblings.length > 0 && (
        <section className="rsec">
          <h2>{sgg ? `${sidoShort} 다른 지역` : `${sidoShort} 시·군·구별 사용처`}</h2>
          <div className="rchips">{siblings.map((x) => <a key={x.href} href={x.href} className="rchip">{x.label}</a>)}</div>
        </section>
      )}
      <a className="gbanner bguide" href={sgg ? `/local/${encodeURIComponent(sidoShort)}/${encodeURIComponent(sgg)}` : `/local/${encodeURIComponent(sidoShort)}`}><span><b>{place} 복지 혜택·지원금</b><small>우리 동네에서 받을 수 있는 혜택 모음</small></span><span aria-hidden>›</span></a>
      <MoreBenefits from="region" />
      <Footer notes={[`가맹점 목록은 한국문화예술위원회 공개 자료${fmtAsOf(asOf) ? ` ${fmtAsOf(asOf)}` : ''} 기준이에요.`, '방문 전 문화누리카드 결제 가능 여부를 가게에 확인하세요.']} />
    </main>
  );
}
