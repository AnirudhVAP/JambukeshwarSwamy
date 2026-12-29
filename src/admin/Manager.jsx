import { useEffect, useState } from 'react';
import * as api from '../lib/api.js';
import { DAYS } from '../lib/time.js';
import { ask } from '../lib/confirm.jsx';

// Local <-> ISO helpers for datetime-local inputs
const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const fromLocal = (v) => (v ? new Date(v).toISOString() : null);

// Generic "list + edit drawer" screen driven by a field schema.
export default function Manager({ table, title, fields, render, templates, hint, validate }) {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [err, setErr] = useState('');
  const load = () => api.list(table).then(setRows).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [table]); // eslint-disable-line react-hooks/exhaustive-deps

  const blank = (extra = {}) => {
    const r = {};
    fields.forEach((f) => { r[f.k] = f.def ?? (f.type === 'bool' ? false : ''); });
    return { ...r, ...extra };
  };

  return (
    <>
      <div className="adm-top">
        <h1>{title}</h1>
        <button className="btn btn--gold" onClick={() => setEdit(blank())}>＋ Add new</button>
      </div>
      {hint && <p className="muted">{hint}</p>}
      {templates && (
        <div className="templates">
          <span className="muted" style={{ alignSelf: 'center', fontSize: '.85rem' }}>Quick add:</span>
          {templates.map((tp) => <button key={tp.title} className="chip" onClick={() => setEdit(blank(tp))}>{tp.title}</button>)}
        </div>
      )}
      {err && <p className="error">{err}</p>}
      <div className="rows">
        {rows?.map((r) => {
          const v = render(r);
          return (
            <div key={r.id} className="row glass" onClick={() => setEdit({ ...r })} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setEdit({ ...r })}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
                {v.img && <img className="th" src={v.img} alt="" />}
                <div style={{ minWidth: 0 }}><div className="t">{v.t}</div><div className="s" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.s}</div></div>
              </div>
              <div className="r">{v.right}</div>
            </div>
          );
        })}
        {rows && !rows.length && <p className="muted">Nothing here yet. Click “Add new”.</p>}
        {!rows && !err && <p className="muted">Loading…</p>}
      </div>
      {edit && <Editor row={edit} fields={fields} table={table} validate={validate} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
    </>
  );
}

function Editor({ row, fields, table, validate, onClose, onSaved }) {
  const [r, setR] = useState(() => {
    const c = { ...row };
    fields.forEach((f) => {
      if (f.type === 'datetime') c[f.k] = toLocal(c[f.k]);
      if (f.type === 'time' && c[f.k]) c[f.k] = String(c[f.k]).slice(0, 5);
    });
    return c;
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k, v) => setR((o) => ({ ...o, [k]: v }));

  const save = async (e) => {
    e.preventDefault(); setErr('');
    const out = { ...r };
    fields.forEach((f) => {
      if (f.type === 'datetime') out[f.k] = fromLocal(out[f.k]);
      if (f.type === 'number') out[f.k] = out[f.k] === '' || out[f.k] == null ? null : Number(out[f.k]);
      if (f.type !== 'bool' && f.type !== 'days' && f.type !== 'number' && out[f.k] === '') out[f.k] = null;
    });
    const v = validate?.(out); if (v) return setErr(v);
    setBusy(true);
    try { await api.save(table, out); onSaved(); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const del = async () => {
    if (!(await ask('Delete this item permanently?', { ok: 'Delete' }))) return;
    setBusy(true);
    try { await api.remove(table, row.id); onSaved(); } catch (x) { setErr(x.message); setBusy(false); }
  };

  return (
    <>
      <div className="drawer-bg" onClick={onClose} />
      <form className="drawer glass" onSubmit={save}>
        <div className="adm-top"><h2 style={{ margin: 0 }}>{row.id ? 'Edit' : 'Add'}</h2><button type="button" className="btn btn--sm" onClick={onClose}>✕</button></div>
        <div className="form">
          {fields.map((f) => <Field key={f.k} f={f} v={r[f.k]} set={(v) => set(f.k, v)} />)}
        </div>
        {err && <p className="error">{err}</p>}
        <div style={{ display: 'flex', gap: 10, marginTop: 20, justifyContent: 'space-between' }}>
          {row.id ? <button type="button" className="btn" onClick={del} disabled={busy} style={{ color: '#ff8b9b' }}>🗑 Delete</button> : <span />}
          <button className="btn btn--gold" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </>
  );
}

export function Field({ f, v, set }) {
  const cls = `f ${f.full ? 'full' : ''}`;
  const lab = <span className={f.req ? 'req' : ''}>{f.label}</span>;
  if (f.type === 'bool') return <label className={`check ${f.full !== false ? 'full' : ''}`}><input type="checkbox" checked={!!v} onChange={(e) => set(e.target.checked)} />{f.label}</label>;
  if (f.type === 'textarea') return <label className={cls}>{lab}<textarea value={v || ''} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} rows={f.rows || 4} /></label>;
  if (f.type === 'days') {
    const arr = v || [];
    const toggle = (d) => set(arr.includes(d) ? arr.filter((x) => x !== d) : [...arr, d].sort());
    return (
      <div className={cls}>{lab}
        <div className="days-pick">
          {DAYS.map((d, i) => <button type="button" key={d} className={`chip ${arr.includes(i) ? 'on' : ''}`} onClick={() => toggle(i)}>{d}</button>)}
          <button type="button" className="chip" onClick={() => set(arr.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6])}>{arr.length === 7 ? 'None' : 'All'}</button>
        </div>
      </div>
    );
  }
  if (f.type === 'select') return <label className={cls}>{lab}<select className="input" value={v ?? f.def ?? ''} onChange={(e) => set(e.target.value)}>{f.options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}</select></label>;
  if (f.type === 'image') return <ImageField f={f} v={v} set={set} />;
  const type = { datetime: 'datetime-local', time: 'time', number: 'number', date: 'date' }[f.type] || 'text';
  return <label className={cls}>{lab}<input type={type} required={f.req} value={v ?? ''} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} step={f.type === 'number' ? 'any' : undefined} /></label>;
}

export function ImageField({ f, v, set, folder = 'events' }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const up = async (file) => {
    if (!file) return; setBusy(true); setErr('');
    try { set(await api.uploadMedia(file, folder)); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className={`f ${f.full ? 'full' : ''}`}><span>{f.label}</span>
      <div className="img-field">
        {v && <img src={v} alt="" />}
        <label className="btn btn--sm" style={{ cursor: 'pointer' }}>{busy ? 'Uploading…' : v ? 'Replace' : 'Upload image'}
          <input type="file" accept="image/*" hidden onChange={(e) => up(e.target.files[0])} />
        </label>
        {v && <button type="button" className="btn btn--sm" onClick={() => set('')}>Remove</button>}
      </div>
      {err && <span className="error">{err}</span>}
    </div>
  );
}
