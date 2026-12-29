import { useEffect, useState } from 'react';

// In-app confirmation dialog (browser confirm() is blocked inside some app/webview frames).
let push = null;
export function ask(message, { ok = 'Yes, continue', danger = true } = {}) {
  return new Promise((resolve) => {
    if (!push) { resolve(true); return; }
    push({ message, ok, danger, resolve });
  });
}

export function ConfirmHost() {
  const [q, setQ] = useState(null);
  useEffect(() => { push = setQ; return () => { push = null; }; }, []);
  useEffect(() => {
    if (!q) return;
    const k = (e) => { if (e.key === 'Escape') done(false); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const done = (v) => { q?.resolve(v); setQ(null); };
  if (!q) return null;
  return (
    <div className="lightbox" style={{ zIndex: 300 }} role="alertdialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && done(false)}>
      <div className="card glass" style={{ width: 'min(380px, 100%)', textAlign: 'center' }}>
        <p style={{ fontSize: '1.05rem', margin: '6px 0 18px' }}>{q.message}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn" onClick={() => done(false)} autoFocus>Cancel</button>
          <button className="btn btn--gold" style={q.danger ? { background: 'linear-gradient(135deg,#ff8b9b,#d9344f)', color: '#fff' } : undefined} onClick={() => done(true)}>{q.ok}</button>
        </div>
      </div>
    </div>
  );
}
