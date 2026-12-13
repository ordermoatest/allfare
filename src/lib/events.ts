// PC 왼쪽 '놓치면 안 되는 일정' (지난 일정은 자동으로 빠져요)
// date: 정확한 날짜(YYYY-MM-DD) / month: 날짜가 안 정해졌으면 '2026-12'처럼 월만
export type Ev = { date?: string; month?: string; title: string; sub: string; slug: string };

export const EVENTS: Ev[] = [
  { date: '2026-10-25', title: '작년 등유·LPG 추가지원 잔액 소멸', sub: '에너지바우처 추가지원 카드 잔액', slug: 'energy-voucher' },
  { date: '2026-11-30', title: '문화누리카드 신청 마감', sub: '1인 15만원 · 주민센터·누리집', slug: 'culture-nuri-card' },
  { date: '2026-12-01', title: '근로·자녀장려금 기한 후 신청 마감', sub: '홈택스·손택스, 금액의 95%', slug: 'work-incentive' },
  { date: '2026-11-16', title: '청년미래적금 2차 계좌 개설 시작', sub: '11.16~27 · 심사 통과자만', slug: 'youth-future-savings' },
  { date: '2026-11-27', title: '청년미래적금 2차 계좌 개설 마감', sub: '기간 넘기면 가입 안 돼요', slug: 'youth-future-savings' },
  { date: '2026-12-09', title: '등유·LPG 가구 난방비 추가 지급', sub: '14만 7천원 · 국민행복카드로', slug: 'energy-voucher' },
  { date: '2026-12-11', title: '농식품바우처 신청 마감', sub: '생계급여 가구 · 누리집·주민센터', slug: 'basic-livelihood-2027' },
  { date: '2026-12-17', title: '근로장려금 상반기분 지급', sub: '9월 신청분 · 산정액의 35% 먼저', slug: 'work-incentive' },
  { date: '2026-12-24', title: '2027 노인일자리 참여자 모집 마감', sub: '지역별로 더 빠를 수 있어요 · 1544-3388', slug: 'basic-pension' },
  { date: '2026-12-24', title: '생리용품 바우처 신청 마감', sub: '9~24세 · 1년치 16만 8천원', slug: 'near-poverty' },
  { date: '2026-12-31', title: '에너지바우처 신청 마감', sub: '복지로·주민센터', slug: 'energy-voucher' },
  { date: '2026-12-31', title: '문화누리카드 잔액 소멸', sub: '남은 금액은 다음 해로 안 넘어가요', slug: 'culture-nuri-year-end' },
  { month: '2026-12', title: 'K-패스 시차시간 추가 환급 종료', sub: '출퇴근 피해 타면 30%p 더 · 12월까지', slug: 'k-pass' },
];

const kstToday = () => { const n = new Date(Date.now() + 9 * 3600000); return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate()); };

/** 오늘 기준으로 남은 일정만, 가까운 순 */
export function upcoming(limit = 5) {
  const today = kstToday();
  return EVENTS.map((e) => {
    if (e.date) {
      const [y, m, d] = e.date.split('-').map(Number);
      const t = Date.UTC(y, m - 1, d);
      const dd = Math.round((t - today) / 86400000);
      return { ...e, sort: t, label: `${m}.${String(d).padStart(2, '0')}`, dday: dd === 0 ? 'D-DAY' : `D-${dd}`, hot: dd <= 50, past: dd < 0 };
    }
    const [y, m] = (e.month || '').split('-').map(Number);
    const end = Date.UTC(y, m, 0);
    return { ...e, sort: Date.UTC(y, m - 1, 15), label: `${m}월`, dday: '예정', hot: false, past: end < today };
  }).filter((e) => !e.past).sort((a, b) => a.sort - b.sort).slice(0, limit);
}
