import { useEffect, useState } from 'react';
import * as api from '../lib/api.js';
import { Field, ImageField } from './Manager.jsx';
import { mapEmbed } from '../lib/links.js';

const GROUPS = [
  ['🛕 Temple', [
    { k: 'temple_name', label: 'Temple name' }, { k: 'temple_name_te', label: 'Temple name (Telugu)' },
    { k: 'tagline', label: 'Hero heading' }, { k: 'village', label: 'Village / town' },
    { k: 'devotees_count', label: 'Devotees count (shown on site)' },
    { k: 'about_history', label: 'History', type: 'textarea', full: true, rows: 6 },
    { k: 'about_features', label: 'Special features (one per line)', type: 'textarea', full: true, rows: 5 },
    { k: 'notice', label: 'Important notice (shown under features)', type: 'textarea', full: true, rows: 2 },
  ]],
  ['📞 Contact', [
    { k: 'phone', label: 'Phone' }, { k: 'whatsapp', label: 'WhatsApp number (with country code, e.g. +91…)' },
    { k: 'email', label: 'Email' }, { k: 'address', label: 'Address', type: 'textarea', full: true, rows: 3 },
  ]],
  ['💰 Payments (UPI / bank)', [
    { k: 'upi_id', label: 'UPI ID (e.g. templename@sbi)' }, { k: 'payee_name', label: 'Account holder / payee name' },
    { k: 'bank_details', label: 'Bank details (shown as written)', type: 'textarea', full: true, rows: 5 },
    { k: 'donation_note', label: 'Line shown above the donate section', full: true },
  ]],
  ['▶ Social', [
    { k: 'youtube_channel_id', label: 'YouTube channel ID (starts with UC…)' }, { k: 'youtube_channel_url', label: 'YouTube channel link' },
    { k: 'instagram_url', label: 'Instagram profile link' }, { k: 'facebook_url', label: 'Facebook page link' },
  ]],
];

// Pull coordinates out of a pasted Google Maps link.
function parseMapLink(url) {
  const m = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || url.match(/[?&](?:q|query|destination|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/)
    || url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || url.match(/^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/);
  return m ? { map_lat: Number(m[1]), map_lng: Number(m[2]) } : null;
}

export default function Settings() {
  const [s, setS] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [link, setLink] = useState('');
  const [yt, setYt] = useState('');
  useEffect(() => { api.getSettings().then(setS).catch((e) => setErr(e.message)); }, []);
  if (!s) return err ? <p className="error">{err}</p> : <p className="muted">Loading…</p>;

  const set = (k) => (v) => setS((o) => ({ ...o, [k]: v }));
  const save = async (e) => {
    e?.preventDefault(); setBusy(true); setMsg(''); setErr('');
    const { id, updated_at, ...rest } = s; // eslint-disable-line no-unused-vars
    rest.map_lat = rest.map_lat === '' || rest.map_lat == null ? null : Number(rest.map_lat);
    rest.map_lng = rest.map_lng === '' || rest.map_lng == null ? null : Number(rest.map_lng);
    try { setS(await api.saveSettings(rest)); setMsg('✓ Saved. The website updates immediately.'); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const applyLink = () => {
    const c = parseMapLink(link);
    if (!c) return setErr('Could not find coordinates in that link. In Google Maps, right-click (or long-press) the temple, tap the coordinates to copy them, and paste here.');
    setErr(''); setS({ ...s, ...c }); setLink('');
  };
  const refreshYt = async () => {
    setYt('Refreshing…');
    try { const d = await api.getYouTube(true); setYt(`✓ ${d.latest?.length || 0} latest and ${d.popular?.length || 0} most-liked videos loaded.`); }
    catch (x) { setYt(`✕ ${x.message}`); }
  };
  const embed = mapEmbed(s);

  return (
    <form onSubmit={save}>
      <div className="adm-top">
        <h1>Settings</h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>{msg && <span className="saved">{msg}</span>}<button className="btn btn--gold" disabled={busy}>{busy ? 'Saving…' : 'Save all'}</button></div>
      </div>
      {err && <p className="error">{err}</p>}

      {GROUPS.map(([title, fields]) => (
        <div key={title} className="section-card glass">
          <h3>{title}</h3>
          <div className="form">{fields.map((f) => <Field key={f.k} f={f} v={s[f.k]} set={set(f.k)} />)}</div>
          {title.includes('Payments') && (
            <div style={{ marginTop: 14 }}>
              <ImageField f={{ label: 'QR code image (optional: if empty, a UPI QR is generated from the UPI ID automatically)', full: true }} v={s.qr_image_url} set={set('qr_image_url')} folder="qr" />
            </div>
          )}
          {title.includes('Social') && (
            <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn--sm" onClick={refreshYt} disabled={api.DEMO}>↻ Refresh YouTube videos now</button>
              <span className="muted" style={{ fontSize: '.85rem' }}>{yt || (api.DEMO ? 'Available after connecting Supabase.' : 'Videos refresh automatically every 6 hours. Save first after changing the channel ID.')}</span>
            </div>
          )}
        </div>
      ))}

      <div className="section-card glass">
        <h3>📍 Map location</h3>
        <div className="toolbar">
          <input className="input" placeholder="Paste a Google Maps link or coordinates (13.65, 79.42)" value={link} onChange={(e) => setLink(e.target.value)} />
          <button type="button" className="btn btn--sm" onClick={applyLink} disabled={!link}>Use this location</button>
        </div>
        <div className="form">
          <Field f={{ k: 'map_lat', label: 'Latitude', type: 'number' }} v={s.map_lat} set={set('map_lat')} />
          <Field f={{ k: 'map_lng', label: 'Longitude', type: 'number' }} v={s.map_lng} set={set('map_lng')} />
        </div>
        {embed && <iframe className="map" src={embed} title="Map preview" style={{ marginTop: 14, height: 280, minHeight: 280 }} loading="lazy" />}
      </div>

      <button className="btn btn--gold" disabled={busy} style={{ width: '100%' }}>{busy ? 'Saving…' : 'Save all settings'}</button>
    </form>
  );
}
