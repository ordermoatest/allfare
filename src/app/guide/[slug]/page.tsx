import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Brand from '@/components/Brand';
import MoreBenefits from '@/components/MoreBenefits';
import AdSlot from '@/components/AdSlot';
import TrackLink from '@/components/TrackLink';
import { withMidAd } from '@/lib/midAd';
import Footer from '@/components/Footer';
import { GROUPS, GUIDES, guideBySlug } from '@/lib/guides';
import { ogImage } from '@/lib/og';
import ShareButton from '@/components/ShareButton';
import { SITE } from '@/lib/site';

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const g = guideBySlug(params.slug);
  if (!g) return { title: '올페어' };
  return {
    title: `${g.seoTitle} | 올페어`,
    description: g.desc,
    keywords: g.kw,
    alternates: { canonical: `/guide/${g.slug}` },
    openGraph: { title: g.title, description: g.desc, type: 'article', locale: 'ko_KR', siteName: '올페어', modifiedTime: g.updated,
      images: [ogImage({ t: g.title, s: (g.sub || '').split(' · ')[0], k: '복지 가이드' })] },
    twitter: { card: 'summary_large_image', title: g.title, description: g.desc },
  };
}

export default function GuidePage({ params }: { params: { slug: string } }) {
  const g = guideBySlug(params.slug);
  if (!g) notFound();
  // 같은 분야 글 먼저, 최대 6개
  const others = [...GUIDES.filter((x) => x.slug !== g.slug && x.group === g.group), ...GUIDES.filter((x) => x.group !== g.group)].slice(0, 6);
  const groupLabel = GROUPS.find((x) => x.key === g.group)?.label || '';
  const [y, m, d] = g.updated.split('-').map(Number);
  const url = `${SITE}/guide/${g.slug}`;
  const ld = [
    { '@context': 'https://schema.org', '@type': 'Article', headline: g.seoTitle, description: g.desc, datePublished: g.updated, dateModified: g.updated,
      mainEntityOfPage: url, inLanguage: 'ko-KR', image: `${SITE}${ogImage({ t: g.title, s: (g.sub || '').split(' · ')[0], k: '복지 가이드' }).url}`, keywords: g.kw?.join(', '),
      author: { '@type': 'Organization', '@id': `${SITE}/#org`, name: '올페어', url: `${SITE}/` }, publisher: { '@type': 'Organization', '@id': `${SITE}/#org`, name: '올페어', logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png` } } },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '올페어', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: '복지 가이드', item: `${SITE}/guide` },
      { '@type': 'ListItem', position: 3, name: g.title, item: url },
    ] },
    ...(g.faq?.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: g.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
  ];
  return (
    <main className="doc guide">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <Brand href="/" />
      <nav className="gcrumb"><a href="/guide">📘 복지 가이드</a>{groupLabel && <> › {groupLabel.replace(/^\S+\s/, '')}</>}</nav>
      <article>
        <h1><span aria-hidden>{g.emoji} </span>{g.title}</h1>
        {g.sub && <p className="gsubt">{g.sub}</p>}
        <div className="gmeta"><p className="gsmall">{y}년 {m}월 {d}일 기준 · 올페어</p><ShareButton title={g.title} text={g.sub || g.desc} from="guide_top" /></div>
        {withMidAd(g.body, 'guide', g.cta.href === '/?tab=my' ? <TrackLink className="gtop" href="/?tab=my" event="guide_top_cta" params={{ slug: g.slug }}>내 조건으로 받을 수 있는 혜택 확인하기 ›</TrackLink> : undefined)}
        {g.faq && g.faq.length > 0 && (
          <section className="gfaq">
            <h2>자주 묻는 질문</h2>
            {g.faq.map((f) => (
              <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
            ))}
          </section>
        )}
      </article>
      <ShareButton title={g.title} text={g.sub ? `${g.sub} · 올페어 복지 가이드` : '올페어 복지 가이드'} from="guide_bottom" big />
      <a className="gcta" href={g.cta.href}>{g.cta.label} →</a>
      <section className="gmore">
        <h2>다른 가이드도 읽어보세요</h2>
        <div className="glist">
          {others.map((x) => (
            <a key={x.slug} className="gitem" href={`/guide/${x.slug}`}>
              <span className="gemoji" aria-hidden>{x.emoji}</span><span><b>{x.title}</b></span>
            </a>
          ))}
        </div>
      </section>
      <AdSlot where="guide_end" size="mid" />
      <MoreBenefits from="guide" />
      <Footer notes={['가이드 내용은 작성 시점 기준이에요. 신청 전 공식 안내를 꼭 확인하세요.']} />
    </main>
  );
}
