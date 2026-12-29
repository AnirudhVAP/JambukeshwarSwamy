import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as api from '../lib/api.js';
import { inr, fmtDateTime, fmtDate, upcoming } from '../lib/time.js';

export default function Overview() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    Promise.all([api.list('payments'), api.list('events'), api.list('gallery')])
      .then(([payments, events, gallery]) => setD({ payments, events, gallery }))
      .catch((e) => setErr(e.message));
  }, []);
  if (err) return <p className="error">{err}</p>;
  if (!d) return <p className="muted">Loading…</p>;

  const now = new Date();
  const month = d.payments.filter((p) => { const x = new Date(p.paid_at || p.created_at); return x.getMonth() === now.getMonth() && x.getFullYear() === now.getFullYear(); });
  const sum = (a) => a.filter((p) => p.status === 'verified').reduce((s, p) => s + Number(p.amount), 0);
  const pending = d.payments.filter((p) => p.status === 'pending');
  const ups = upcoming(d.events);

  // Totals by purpose (verified, this month)
  const byPurpose = {};
  month.filter((p) => p.status === 'verified').forEach((p) => { byPurpose[p.purpose] = (byPurpose[p.purpose] || 0) + Number(p.amount); });
  const max = Math.max(1, ...Object.values(byPurpose));

  return (
    <>
      <div className="adm-top"><h1>Namaskaram 🙏</h1><span className="muted">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></div>
      <div className="kpis">
        <Link to="/admin/payments" className="kpi glass" style={{ color: 'inherit' }}><small>Awaiting verification</small><b>{pending.length}</b><span className="muted">{inr(pending.reduce((s, p) => s + Number(p.amount), 0))}</span></Link>
        <div className="kpi glass"><small>Verified this month</small><b>{inr(sum(month))}</b><span className="muted">{month.filter((p) => p.status === 'verified').length} offerings</span></div>
        <div className="kpi glass"><small>Verified all time</small><b>{inr(sum(d.payments))}</b></div>
        <Link to="/admin/events" className="kpi glass" style={{ color: 'inherit' }}><small>Upcoming events</small><b>{ups.length}</b><span className="muted">{ups[0] ? `Next: ${ups[0].title}` : 'None scheduled'}</span></Link>
      </div>
      <div className="grid g2">
        <div className="section-card glass">
          <h3>Latest payments</h3>
          <div className="rows">
            {d.payments.slice(0, 6).map((p) => (
              <Link key={p.id} to="/admin/payments" className="row glass" style={{ color: 'inherit' }}>
                <div><div className="t">{p.payer_name} <span className={`st ${p.status}`}>{p.status}</span></div><div className="s">{p.purpose} · {fmtDateTime(p.created_at)}</div></div>
                <div className="amt">{inr(p.amount)}</div>
              </Link>
            ))}
            {!d.payments.length && <p className="muted">No payments yet.</p>}
          </div>
        </div>
        <div>
          <div className="section-card glass">
            <h3>This month by purpose (verified)</h3>
            {Object.keys(byPurpose).length ? Object.entries(byPurpose).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <div key={k} style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.9rem' }}><span>{k}</span><b>{inr(v)}</b></div>
                <div style={{ height: 8, borderRadius: 8, background: 'rgba(255,255,255,.08)', overflow: 'hidden' }}>
                  <div style={{ width: `${(v / max) * 100}%`, height: '100%', background: 'linear-gradient(90deg, var(--gold-2), var(--saffron))' }} />
                </div>
              </div>
            )) : <p className="muted">No verified payments this month yet.</p>}
          </div>
          <div className="section-card glass">
            <h3>Coming up</h3>
            {ups.slice(0, 5).map((e) => <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed rgba(255,255,255,.08)' }}><span>{e.title}</span><span className="muted">{fmtDate(e.starts_at)}</span></div>)}
            {!ups.length && <p className="muted">No upcoming events. <Link to="/admin/events">Add one</Link></p>}
          </div>
        </div>
      </div>
    </>
  );
}
