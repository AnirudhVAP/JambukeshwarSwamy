# Sri Jambukeswara Swamy Sivalayam: Website + Android App + Admin Dashboard

One codebase that runs as:

1. **The public temple website**: divine intro animation, live timings, today's poojas, festival countdown, events, gallery, YouTube (automatic) and pinned posts, donations via UPI/QR/bank, map and contact. 4 languages: English, Telugu, Hindi, Tamil.
2. **The admin dashboard**, a separate app at `admin.html` (also reachable at `/#/admin`): payments (verify, reject, export), events, poojas and prices, timings, gallery uploads, posts (any link), and all settings (contact, map, UPI, QR, YouTube).
3. **The Android app**: the same site packaged as an APK with Capacitor.

Everything shown on the website comes from the dashboard, so nothing is hard-coded.

---

## 1. Run it locally

```bash
npm install
npm run dev
```

Open http://localhost:5173 (admin: http://localhost:5173/#/admin, login ID `ADMIN`, or an admin's email). It uses the live Supabase project set in `src/lib/config.js`, the same data as the deployed site.

To experiment without touching live data, run `VITE_DEMO=true npm run dev`: sample data kept only in that browser (admin password `demo`). Demo mode never appears in deployed builds or the APK.

---

## 2. Go live with Supabase (free tier)

1. Create a free project at https://supabase.com (region: Mumbai).
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.
   This creates the tables, the security rules and the two storage buckets (`media` public, `payment-proofs` private).
3. **Authentication → Users → Add user**: create the committee's admin login (email + password).
4. Back in the SQL Editor, make that user an admin:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'committee@example.com';
   ```
   Repeat for each admin. Only users in this table can open the dashboard.
5. **Project Settings → API**: copy the Project URL and the `anon` public key. Copy `.env.example` to `.env` and fill them in:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
6. `npm run build` → `dist/` now holds both apps: `index.html` (public site) and `admin.html` (dashboard). Upload the `dist/` folder to any static host (Netlify, Vercel, Cloudflare Pages, or the current hosting for mangalamshivalayam.org).
7. Sign in at `https://yourdomain/admin.html` → **Settings**: fill in UPI ID, bank details, map location, phone, YouTube channel and so on.

### Security in short
- The public can **read** temple content and **submit** payments, nothing else.
- Payments, screenshots and all editing are visible only to users in the `admins` table (enforced in the database, not just the UI).
- Payment screenshots sit in a private bucket and are shown to admins through 10-minute signed links.

### Storage stays tiny
Photos are resized to at most 1600px and converted to WebP in the browser before upload (usually 100–250 KB each). Screenshots are shrunk the same way. The 1 GB free storage fits thousands of photos.

---

## 3. How payments work (no gateway, no fees)

1. Devotee scans the QR, taps **Pay with UPI app** (opens GPay/PhonePe/Paytm with amount and note pre-filled), or uses the bank details.
2. Devotee fills in **"After paying, tell us"**: name, phone, purpose, amount, UPI transaction ID/UTR, optional screenshot, gotram, pooja date.
3. They get a reference number (e.g. `SJS-261202-K3P9`) and can send it on WhatsApp.
4. The admin sees it under **Payments → Pending**, checks the bank or UPI app for that UTR and amount, then taps **Verified** (or **Reject**). One tap sends a WhatsApp thank-you.
5. Cash or offline payments: **Payments → Record payment**.
6. **Export CSV** for the accounts, filtered by date, purpose or status.

> UPI money goes straight to the temple's account, so the app cannot detect payments automatically. That is why the devotee confirms and the admin verifies. If no QR image is uploaded, the site generates a UPI QR from the UPI ID automatically, including the chosen amount.

---

## 4. YouTube: latest and most-liked videos (automatic)

1. Get a free API key: Google Cloud Console → enable **YouTube Data API v3** → Credentials → API key.
2. Install the Supabase CLI, then:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set YOUTUBE_API_KEY=your_key
   supabase functions deploy youtube-feed --no-verify-jwt
   ```
3. Admin → Settings → **YouTube channel ID** (starts with `UC…`; find it at youtube.com/account_advanced while signed in to the channel) → Save → **Refresh YouTube videos now**.

The function picks the 4 newest uploads and the 4 most-liked of the last 50 uploads, and caches them for 6 hours (very little API quota). A small "New on YouTube" card appears once per visit.

## 5. Posts (pin any link)
Admin → Posts → paste a link and give it a title. YouTube videos, Shorts and live streams play on the site; Instagram posts and reels show as embeds; any other link (Facebook, WhatsApp channel, news) shows as a card. The newest 9 active posts appear under "Latest Posts & Updates". Use this to highlight specific videos (e.g. a festival recap) on top of the automatic YouTube feed.

---

## 6. Android app (APK)

Requirements: Android Studio (includes the SDK and Java).

```bash
npm run android:sync     # builds the site and copies it into /android
npm run android:open     # opens Android Studio
```
In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK** for testing, or **Generate Signed Bundle** for the Play Store.

- App id: `org.mangalamshivalayam.app` (change in `capacitor.config.json` **before** the first Play Store upload).
- Run `npm run android:sync` again after every change to the code. Content changes made in the dashboard appear in the app instantly, with no rebuild.
- `upi://`, `tel:` and WhatsApp links open the phone's own apps.
- App icon: replace the files in `android/app/src/main/res/mipmap-*` (or use `npx @capacitor/assets generate`).

The website can also be installed from Chrome as an app (**Add to Home screen**) via the included web manifest.

**Phone download:** the public site serves the APK at `/download/sivalayam.apk` (e.g. https://jambukeshwaraswami.vercel.app/download/sivalayam.apk). To publish a new build, copy it over `release/sivalayam.apk` and push. It is a debug-signed test build, not a Play Store release.

---

## 6b. Hosting on Vercel: website and admin at separate URLs

One repository, two Vercel projects. Both import this same GitHub repo; the `APP_TARGET` environment variable picks which app each one builds. `vercel.json` already sets the build command, output folder and caching, so leave Vercel's build settings at their defaults.

| | Website project | Admin project |
|---|---|---|
| Suggested name | `jambukeshwaraswamy` | `jambukeshwaraswamy-admin` |
| `APP_TARGET` | `site` | `admin` |
| `VITE_ADMIN_URL` | the admin project's URL (footer "Admin" link; leave out to hide the link) | — |
| `VITE_SITE_URL` | — | the website project's URL ("View website" link) |

1. Vercel → **Add New → Project** → import this repo. Name it, open **Environment Variables**, add the website column, then **Deploy**.
2. Repeat for the admin project, with the admin column.
3. Once both have URLs, fill in `VITE_ADMIN_URL` and `VITE_SITE_URL`, then **Deployments → ⋯ → Redeploy** on each. `VITE_` values are baked in at build time, so a change needs a redeploy.

The live Supabase project is already in `src/lib/config.js`, so no Supabase variables are needed (set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` only to use a different project). Never set `VITE_DEMO` on Vercel.

Every push to `main` then redeploys both. The website build contains no admin code at all; the admin build is marked `noindex` so search engines skip it. Never add the `service_role` key to Vercel; the anon key is the only one the apps need.

Build locally the same way: `APP_TARGET=site npm run build` or `APP_TARGET=admin npm run build` (output in `dist/`). With no `APP_TARGET`, both are built together, which is what `npm run android:sync` uses.

---

## 7. Project map

```
src/
  main.jsx               routes: "/" website, "/admin/*" dashboard (separate bundle)
  components/Intro.jsx   opening animation: lingam → third eye → zoom → cosmic Tandava → glow
  components/Nataraja.jsx, Linga.jsx   SVG artwork
  pages/Home.jsx         header, hero, live strip
  pages/Sections.jsx     about, timings, poojas, events, gallery, videos, posts, donate, location
  admin/                 dashboard screens
  lib/api.js             all data access (Supabase; demo only with VITE_DEMO=true)
  lib/i18n.jsx           EN / TE / HI / TA interface text
  styles/global.css      glass + 3D theme, intro timeline
supabase/schema.sql      database, security rules, storage
supabase/functions/youtube-feed/   YouTube edge function
android/                 Capacitor Android project
```

### Customising
- **Swamy photos**: the intro uses the temple's own lingam (`public/images/temple-lingam.webp`); its painted third eye is at `--eye-x` / `--eye-y` on `.intro__linga` in `global.css`, so update those if you swap the photo. The home-page card cycles through `public/images/temple/hero-*.webp` (list and timing in `src/lib/images.js`: `HERO_SLIDES`, `SLIDE_MS`). The cosmic Tandava artwork (`shiva-tandava.webp`, edges faded to transparent) appears inside the intro and on the donation thank-you.
- **Intro**: timing is in `styles/global.css` (`.intro__*` rules); total length is `TOTAL` in `Intro.jsx`. It plays once per visit, has a Skip button, and is replaced by a short fade on devices set to reduce motion. 
- **3D tilt** runs only with a real mouse. Phones get no pop-up or tilt effects.
- **Colours** are CSS variables at the top of `global.css`.
- **Languages**: add or edit strings in `lib/i18n.jsx`.

### Photo credits
- Swamy and temple photos: shared by the temple.
- Cosmic Tandava artwork: supplied by the temple.
