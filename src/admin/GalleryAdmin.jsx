import { useEffect, useState } from 'react';
import * as api from '../lib/api.js';
import { ask } from '../lib/confirm.jsx';

const CATS = ['Temple', 'Daily Pooja', 'Festivals', 'Annadanam'];

export default function GalleryAdmin() {
  const [rows, setRows] = useState(null);
  const [cat, setCat] = useState('Temple');
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const load = () => api.list('gallery').then(setRows).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const upload = async (files) => {
    setErr('');
    const arr = [...files];
    for (let i = 0; i < arr.length; i++) {
      setBusy(`Uploading ${i + 1} of ${arr.length}…`);
      try {
        const url = await api.uploadMedia(arr[i], 'gallery');
        await api.save('gallery', { image_url: url, caption: arr[i].name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '), category: cat, sort: (rows?.length || 0) + i });
      } catch (x) { setErr(x.message); }
    }
    setBusy(''); load();
  };
  const patch = async (r, p) => { await api.save('gallery', { id: r.id, ...p }); load(); };
  const del = async (r) => { if (await ask('Delete this photo?', { ok: 'Delete' })) { await api.remove('gallery', r.id); load(); } };

  return (
    <>
      <div className="adm-top"><h1>Gallery</h1></div>
      <div className="section-card glass">
        <h3>Upload photos</h3>
        <p className="muted" style={{ fontSize: '.9rem' }}>Photos are resized and compressed automatically before upload, so storage stays small. You can pick many at once.</p>
        <div className="toolbar">
          <select className="input" value={cat} onChange={(e) => setCat(e.target.value)} style={{ flex: '0 1 200px' }}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <label className="btn btn--gold" style={{ cursor: 'pointer' }}>{busy || '＋ Choose photos'}
            <input type="file" accept="image/*" multiple hidden disabled={!!busy} onChange={(e) => upload(e.target.files)} />
          </label>
        </div>
        {err && <p className="error">{err}</p>}
      </div>
      <div className="gal-admin">
        {rows?.map((r) => (
          <div key={r.id} className="it glass">
            <img src={r.image_url} alt="" />
            <input className="input" defaultValue={r.caption || ''} placeholder="Caption" onBlur={(e) => e.target.value !== (r.caption || '') && patch(r, { caption: e.target.value })} />
            <div style={{ display: 'flex', gap: 6 }}>
              <select className="input" value={r.category} onChange={(e) => patch(r, { category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
              <button className="btn btn--sm" onClick={() => del(r)} aria-label="Delete">🗑</button>
            </div>
          </div>
        ))}
      </div>
      {rows && !rows.length && <p className="muted">No photos yet.</p>}
    </>
  );
}
