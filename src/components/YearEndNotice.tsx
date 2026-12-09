/** 12월에만 보이는 문화누리카드 잔액 소멸 안내 (지역 페이지용) */
export default function YearEndNotice({ from }: { from: string }) {
  const now = new Date(Date.now() + 9 * 3600 * 1000); // KST
  if (now.getUTCMonth() !== 11) return null;
  const left = 31 - now.getUTCDate();
  return (
    <a className="yend" href={`/guide/culture-nuri-year-end?from=${from}`}>
      <span className="yend-d">{left > 0 ? `D-${left}` : 'D-DAY'}</span>
      <span className="yend-t">
        <b>올해 지원금은 12월 31일에 사라져요</b>
        <small>잔액 확인 · 연말 사용처 · 온라인 가맹점</small>
      </span>
      <span className="yend-a" aria-hidden>›</span>
    </a>
  );
}
