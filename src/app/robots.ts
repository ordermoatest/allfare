import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

// 유입이 없는 SEO·데이터 수집 봇은 막아서 서버 사용량을 줄임
// (구글·네이버·빙·다음, ChatGPT 검색 봇은 그대로 허용)
const BLOCK = ['AhrefsBot', 'SemrushBot', 'MJ12bot', 'DotBot', 'PetalBot', 'Bytespider', 'DataForSeoBot', 'BLEXBot', 'serpstatbot', 'Barkrowler', 'CCBot', 'meta-externalagent', 'Amazonbot', 'ImagesiftBot', 'Timpibot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // /?b=혜택ID 는 홈에서 혜택 창을 여는 앱 주소(홈과 같은 페이지)라 크롤링하지 않게 함
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/?b='] },
      { userAgent: BLOCK, disallow: '/' },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
