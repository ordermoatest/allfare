// 가맹점 정보 수동 정정 (가게에서 직접 정정 요청이 온 경우)
// 전화번호는 카카오 장소 검색으로 자동으로 채워서 다른 가게 번호가 붙기도 하고,
// 원본 가맹점 목록의 주소가 옛 주소로 남아 있기도 해요.
// 매주 동기화가 DB를 다시 덮어써도 유지되도록 여기서 화면에 보내기 직전에 고쳐요.
// phone / newAddress 를 지정한 항목만 바꿔요 (undefined 면 그대로 둠).

type Fix = { name: RegExp; address?: RegExp; phone?: string | null; newAddress?: string; placeUrl?: null };

const FIXES: Fix[] = [
  // 2026-12-08 정정 요청: 광양 중마(동광양) 버스터미널. 1688-8309는 온리비커피 대표번호 (출처: 광양시청 시외·고속버스 안내)
  { name: /중마/, address: /광양시.*공영로\s*91/, phone: '1844-1689', placeUrl: null },
  // 2026-12-14 정정 요청(가게 대표): 오산 가족사진연구소. 원본 목록 주소 '내삼미로 110 1809-203'은 옛 주소, 원본에도 변경 신청함
  { name: /가족사진연구소/, address: /오산시/, newAddress: '경기도 오산시 내삼미로 93 백현프라자 401호' },
];

// 다른 회사 번호로 확인된 번호: 어느 가게에 붙어 있어도 보여주지 않아요
const WRONG_PHONES = new Set(['16888309']);

const digits = (p: string | null | undefined) => (p || '').replace(/[^0-9]/g, '');

export function fixStore<T extends { name?: string | null; address?: string | null; phone?: string | null; place_url?: string | null }>(s: T): T {
  const f = FIXES.find((x) => x.name.test(s.name || '') && (!x.address || x.address.test(s.address || '')));
  if (f) {
    const o = { ...s };
    if (f.phone !== undefined) o.phone = f.phone;
    if (f.newAddress) o.address = f.newAddress;
    if (f.placeUrl === null && 'place_url' in o) o.place_url = null;
    return o;
  }
  if (s.phone && WRONG_PHONES.has(digits(s.phone))) return { ...s, phone: null, ...('place_url' in s ? { place_url: null } : {}) };
  return s;
}
