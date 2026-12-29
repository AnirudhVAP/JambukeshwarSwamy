// Supabase Edge Function: youtube-feed
// Returns { latest: [...4], popular: [...4] } for the temple's channel.
// "popular" = most liked among the channel's last 50 uploads.
// Results are cached in the youtube_cache table for 6 hours, so the YouTube API quota is barely used.
//
// Deploy:  supabase functions deploy youtube-feed --no-verify-jwt
// Secret:  supabase secrets set YOUTUBE_API_KEY=your_key
import { createClient } from 'npm:@supabase/supabase-js@2';

const CACHE_HOURS = 6;
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// ISO 8601 duration → seconds (to spot Shorts)
const secs = (d = '') => {
  const m = d.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || [];
  return (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  let refresh = false;
  try { refresh = !!(await req.json())?.refresh; } catch { /* no body */ }

  const { data: cache } = await db.from('youtube_cache').select('*').eq('id', 1).maybeSingle();
  const fresh = cache?.fetched_at && Date.now() - new Date(cache.fetched_at).getTime() < CACHE_HOURS * 3600e3;
  if (fresh && !refresh) return json(cache.data);

  // Only admins may force a refresh (protects the API quota).
  if (refresh) {
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '');
    const { data: u } = await db.auth.getUser(auth || '');
    const { data: adm } = u?.user ? await db.from('admins').select('user_id').eq('user_id', u.user.id).maybeSingle() : { data: null };
    if (!adm) return json({ error: 'Only admins can refresh.' }, 403);
  }

  const key = Deno.env.get('YOUTUBE_API_KEY');
  const { data: s } = await db.from('site_settings').select('youtube_channel_id').eq('id', 1).single();
  const channel = s?.youtube_channel_id?.trim();
  if (!key || !channel) return json(cache?.data || { latest: [], popular: [], note: 'YouTube not configured' });

  try {
    // Every channel's uploads playlist id is the channel id with "UC" → "UU".
    const uploads = 'UU' + channel.slice(2);
    const pl = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}&key=${key}`).then((r) => r.json());
    if (pl.error) throw new Error(pl.error.message);
    const ids = (pl.items || []).map((i: any) => i.contentDetails.videoId).join(',');
    if (!ids) return json({ latest: [], popular: [] });

    const vs = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,contentDetails&id=${ids}&key=${key}`).then((r) => r.json());
    if (vs.error) throw new Error(vs.error.message);
    const videos = (vs.items || []).map((v: any) => ({
      id: v.id,
      title: v.snippet.title,
      thumb: (v.snippet.thumbnails.maxres || v.snippet.thumbnails.high || v.snippet.thumbnails.medium).url,
      published: v.snippet.publishedAt,
      likes: Number(v.statistics.likeCount || 0),
      views: Number(v.statistics.viewCount || 0),
      short: secs(v.contentDetails.duration) <= 60,
    }));

    const latest = [...videos].sort((a, b) => +new Date(b.published) - +new Date(a.published)).slice(0, 4);
    const popular = [...videos].sort((a, b) => b.likes - a.likes).slice(0, 4);
    const data = { latest, popular, updated: new Date().toISOString() };
    await db.from('youtube_cache').upsert({ id: 1, data, fetched_at: new Date().toISOString() });
    return json(data);
  } catch (e) {
    // On any YouTube error, keep serving the last good cache.
    return json(cache?.data || { latest: [], popular: [], error: String(e) }, cache?.data ? 200 : 502);
  }
});
