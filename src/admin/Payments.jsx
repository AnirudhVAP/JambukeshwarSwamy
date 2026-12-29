import { useEffect, useMemo, useState } from 'react';
import * as api from '../lib/api.js';
import { fmtDateTime, fmtDate, inr } from '../lib/time.js';
import { tel, wa } from '../lib/links.js';
import { ask } from '../lib/confirm.jsx';

const STATUSES = ['all', 'pending', 'verified', 'rejected'];

export default function Payments({ onChange }) {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [purpose, setPurpose] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);

  const load = () => api.list('payments').then(setRows).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const purposes = useMemo(() => ['all', ...new Set((rows || []).map((r) => r.purpose))], [rows]);
  const shown = useMemo(() => (rows || []).filter((r) => {
    if (status !== 'all' && r.status !== status) return false;
    if (purpose !== 'all' && r.purpose !== purpose) return false;
    const d = new Date(r.paid_at || r.created_at);
    if (from && d < new Date(from)) return false;
    if (to && d > new Date(to + 'T23:59:59')) return false;
    if (q) {
      const s = q.toLowerCase();
      return [r.payer_name, r.phone, r.txn_ref, r.ref, r.gotram, r.email].some((x) => x && String(x).toLowerCase().includes(s));
    }
    return true;
  }), [rows, q, status, purpose, from, to]);
  const total = shown.filter((r) => r.status !== 'rejected').reduce((a, r) => a + Number(r.amount), 0);

  const exportCsv = () => {
    const cols = ['ref', 'status', 'payer_name', 'phone', 'email', 'gotram', 'amount', 'purpose', 'method', 'txn_ref', 'paid_at', 'pooja_date', 'note', 'admin_note', 'created_at'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [cols.join(','), ...shown.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `temple-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <>
      <div className="adm-top">
        <h1>Payments</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn" onClick={exportCsv} disabled={!shown.length}>⬇ Export CSV</button>
          <button className="btn btn--gold" onClick={() => setAdding(true)}>＋ Record payment</button>
        </div>
      </div>
      <div className="toolbar">
        <input className="input" placeholder="Search name, phone, UTR, ref…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>)}</select>
        <select className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)}>{purposes.map((s) => <option key={s} value={s}>{s === 'all' ? 'All purposes' : s}</option>)}</select>
        <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>
      <p className="muted" style={{ fontSize: '.9rem' }}>{shown.length} payments · {inr(total)} (excluding rejected)</p>
      {err && <p className="error">{err}</p>}
      <div className="rows">
        {shown.map((r) => (
          <div key={r.id} className="row glass" role="button" tabIndex={0} onClick={() => setOpen(r)} onKeyDown={(e) => e.key === 'Enter' && setOpen(r)}>
            <div style={{ minWidth: 0 }}>
              <div className="t">{r.payer_name} <span className={`st ${r.status}`}>{r.status}</span></div>
              <div className="s">{r.purpose} · {r.method}{r.txn_ref && ` · ${r.txn_ref}`} · {fmtDateTime(r.paid_at || r.created_at)}</div>
            </div>
            <div className="r"><div className="amt">{inr(r.amount)}</div><small className="muted">{r.ref}</small></div>
          </div>
        ))}
        {rows && !shown.length && <p className="muted">No payments match.</p>}
        {!rows && !err && <p className="muted">Loading…</p>}
      </div>
      {open && <Detail p={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); onChange?.(); }} />}
      {adding && <Record onClose={() => setAdding(false)} onSaved={() => { setAdding(false); load(); onChange?.(); }} />}
    </>
  );
}

function Detail({ p, onClose, onSaved }) {
  const [note, setNote] = useState(p.admin_note || '');
  const [img, setImg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { api.proofUrl(p.screenshot_path).then(setImg); }, [p]);

  const update = async (status) => {
    setBusy(true); setErr('');
    try { await api.save('payments', { id: p.id, status, admin_note: note || null }); onSaved(); }
    catch (x) { setErr(x.message); setBusy(false); }
  };
  const del = async () => {
    if (!(await ask('Delete this payment record permanently?', { ok: 'Delete' }))) return;
    setBusy(true);
    try { await api.remove('payments', p.id); onSaved(); } catch (x) { setErr(x.message); setBusy(false); }
  };
  const thank = `Namaskaram ${p.payer_name} garu. We have received your offering of ${inr(p.amount)} for ${p.purpose}. Reference: ${p.ref}. Om Namah Shivaya 🙏`;

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <div className="drawer glass" role="dialog" aria-modal="true">
        <div className="adm-top"><h2 style={{ margin: 0 }}>{inr(p.amount)} <span className={`st ${p.status}`}>{p.status}</span></h2><button className="btn btn--sm" onClick={onClose}>✕</button></div>
        <dl className="kv">
          <dt>Reference</dt><dd><code>{p.ref}</code></dd>
          <dt>Payer</dt><dd><b>{p.payer_name}</b></dd>
          <dt>Phone</dt><dd><a href={tel(p.phone)}>{p.phone}</a></dd>
          {p.email && <><dt>Email</dt><dd>{p.email}</dd></>}
          {p.gotram && <><dt>Gotram</dt><dd>{p.gotram}</dd></>}
          <dt>Purpose</dt><dd>{p.purpose}</dd>
          <dt>Paid via</dt><dd>{p.method}</dd>
          <dt>UPI txn / UTR</dt><dd>{p.txn_ref || <span className="muted">not given</span>}</dd>
          <dt>Paid on</dt><dd>{fmtDateTime(p.paid_at)}</dd>
          {p.pooja_date && <><dt>Pooja date</dt><dd>{fmtDate(p.pooja_date)}</dd></>}
          {p.note && <><dt>Message</dt><dd style={{ whiteSpace: 'pre-line' }}>{p.note}</dd></>}
          <dt>Submitted</dt><dd>{fmtDateTime(p.created_at)}</dd>
        </dl>
        {p.screenshot_path && (img ? <a href={img} target="_blank" rel="noreferrer"><img className="proof" src={img} alt="Payment screenshot" /></a> : <p className="muted">Loading screenshot…</p>)}
        <p className="muted" style={{ fontSize: '.85rem' }}>Check your bank / UPI app for this transaction ID and amount, then mark it verified.</p>
        <label className="f"><span>Admin note (private)</span><textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} /></label>
        {err && <p className="error">{err}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          <button className="btn btn--gold" disabled={busy} onClick={() => update('verified')}>✓ Verified</button>
          <button className="btn" disabled={busy} onClick={() => update('rejected')}>✕ Reject</button>
          {p.status !== 'pending' && <button className="btn" disabled={busy} onClick={() => update('pending')}>↺ Pending</button>}
          <a className="btn" href={wa(p.phone.length === 10 ? '91' + p.phone : p.phone, thank)} target="_blank" rel="noreferrer">💬 Thank on WhatsApp</a>
          <button className="btn" disabled={busy} onClick={del} style={{ color: '#ff8b9b', marginLeft: 'auto' }}>🗑</button>
        </div>
      </div>
    </>
  );
}

// For cash or payments received outside the website.
function Record({ onClose, onSaved }) {
  const [f, setF] = useState({ payer_name: '', phone: '', amount: '', purpose: 'General Donation', method: 'Cash', txn_ref: '', paid_at: '', gotram: '', note: '' });
  const [poojas, setPoojas] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { api.list('poojas').then(setPoojas).catch(() => {}); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const ref = await api.submitPayment(f, null);
      const all = await api.list('payments');
      const row = all.find((r) => r.ref === ref);
      if (row) await api.save('payments', { id: row.id, status: 'verified', admin_note: 'Recorded by admin' });
      onSaved();
    } catch (x) { setErr(x.message); setBusy(false); }
  };
  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <form className="drawer glass" onSubmit={go}>
        <div className="adm-top"><h2 style={{ margin: 0 }}>Record payment</h2><button type="button" className="btn btn--sm" onClick={onClose}>✕</button></div>
        <div className="form">
          <label className="f"><span className="req">Name</span><input required value={f.payer_name} onChange={set('payer_name')} /></label>
          <label className="f"><span className="req">Phone</span><input required value={f.phone} onChange={set('phone')} /></label>
          <label className="f"><span className="req">Amount (₹)</span><input required type="number" min="1" value={f.amount} onChange={set('amount')} /></label>
          <label className="f"><span>Purpose</span><select value={f.purpose} onChange={set('purpose')}>{['General Donation', ...poojas.map((p) => p.name)].map((p) => <option key={p}>{p}</option>)}</select></label>
          <label className="f"><span>Method</span><select value={f.method} onChange={set('method')}>{['Cash', 'UPI', 'QR', 'Bank Transfer'].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="f"><span>Txn ID / UTR</span><input value={f.txn_ref} onChange={set('txn_ref')} /></label>
          <label className="f"><span>Paid on</span><input type="datetime-local" value={f.paid_at} onChange={set('paid_at')} /></label>
          <label className="f"><span>Gotram</span><input value={f.gotram} onChange={set('gotram')} /></label>
          <label className="f full"><span>Note</span><textarea value={f.note} onChange={set('note')} /></label>
        </div>
        {err && <p className="error">{err}</p>}
        <button className="btn btn--gold" disabled={busy} style={{ marginTop: 16, width: '100%' }}>{busy ? 'Saving…' : 'Save as verified'}</button>
      </form>
    </>
  );
}
