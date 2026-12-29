import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter, Routes, Route } from 'react-router-dom';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
// Telugu glyphs only (small), so the Telugu name renders well on every device
import '@fontsource/noto-serif-telugu/telugu-500.css';
import '@fontsource/noto-sans-telugu/telugu-400.css';
import './styles/global.css';
import { LangProvider } from './lib/i18n.jsx';
import Home from './pages/Home.jsx';

// The admin dashboard is a separate bundle, so devotees never download it.
// In the site-only build (APP_TARGET=site) __WITH_ADMIN__ is false and the admin code is not built at all.
const Admin = __WITH_ADMIN__ ? lazy(() => import('./admin/Admin.jsx')) : null;

// HashRouter keeps routing working on any static host and inside the Android app.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <LangProvider>
      <HashRouter>
        <Routes>
          {Admin && <Route path="/admin/*" element={<Suspense fallback={<div className="page-loading">Loading…</div>}><Admin /></Suspense>} />}
          <Route path="*" element={<Home />} />
        </Routes>
      </HashRouter>
    </LangProvider>
  </React.StrictMode>
);
