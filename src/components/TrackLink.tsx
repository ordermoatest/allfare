'use client';
import type { ReactNode } from 'react';

type Gtag = (...args: unknown[]) => void;

/** 누르면 바로 다른 페이지로 넘어가는 링크 — GA 이벤트를 보낸 뒤(최대 0.4초) 이동해서 기록이 빠지지 않게 함 */
export default function TrackLink({ href, event, params = {}, className, children }: { href: string; event: string; params?: Record<string, unknown>; className?: string; children: ReactNode }) {
  const click = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const g = (window as unknown as { gtag?: Gtag }).gtag;
    if (!g || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) { try { g?.('event', event, params); } catch { /* */ } return; }
    e.preventDefault();
    let done = false;
    const go = () => { if (done) return; done = true; window.location.href = href; };
    try { g('event', event, { ...params, transport_type: 'beacon', event_callback: go, event_timeout: 400 }); } catch { go(); }
    setTimeout(go, 450);
  };
  return <a href={href} className={className} onClick={click}>{children}</a>;
}
