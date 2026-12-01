import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

// 유입이 없는 SEO·데이터 수집 봇은 막아서 서버 사용량을 줄임
// (구글·네이버·빙·다음, ChatGPT 검색 봇은 그대로 허용)
const BLOCK = ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'PetalBot', 'Bytespider', 'DataForSeoBot', 'BLEXBot', 'serpstatbot', 'Barkrowler', 'CCBot', 'meta-externalagent', 'Amazonbot', 'ImagesiftBot', 'Timpibot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] },
      { userAgent: BLOCK, disallow: '/' },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
