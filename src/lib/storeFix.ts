// 가맹점 정보 수동 정정
// 전화번호는 카카오 장소 검색으로 자동으로 채워서, 다른 가게 번호가 잘못 붙는 경우가 있어요.
// 매주 동기화가 DB를 다시 덮어써도 유지되도록 여기서 화면에 보내기 직전에 고쳐요.

type Fix = { name: RegExp; address?: RegExp; phone: string | null; placeUrl?: null };

const FIXES: Fix[] = [
  // 2026-12-08 정정 요청: 광양 중마(동광양) 버스터미널. 1688-8309는 온리비커피 대표번호 (출처: 광양시청 시외·고속버스 안내)
  { name: /중마/, address: /광양시.*공영로\s*91/, phone: '1844-1689', placeUrl: null },
];

// 다른 회사 번호로 확인된 번호: 어느 가게에 붙어 있어도 보여주지 않아요
const WRONG_PHONES = new Set(['16888309']);

const digits = (p: string | null | undefined) => (p || '').replace(/[^0-9]/g, '');

export function fixStore<T extends { name?: string | null; address?: string | null; phone?: string | null; place_url?: string | null }>(s: T): T {
  const f = FIXES.find((x) => x.name.test(s.name || '') && (!x.address || x.address.test(s.address || '')));
  if (f) {
    const o = { ...s, phone: f.phone };
    if (f.placeUrl === null && 'place_url' in o) o.place_url = null;
    return o;
  }
  if (s.phone && WRONG_PHONES.has(digits(s.phone))) return { ...s, phone: null, ...('place_url' in s ? { place_url: null } : {}) };
  return s;
}
