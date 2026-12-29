// Live Supabase project used by the deployed website, the admin dashboard and the Android app.
// These two values are PUBLIC by design (the anon key ships inside every page and APK). The data is
// protected by Row Level Security in supabase/schema.sql, not by keeping this key secret.
// Never put the service_role key or the database password here.
// VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (in .env or on Vercel) override these if set.
export const SUPABASE_URL = "https://gxkydnyoznkytlbmpsau.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd4a3lkbnlvem5reXRsYm1wc2F1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYyMTA1OTgsImV4cCI6MjExMTc4NjU5OH0.ExyK8PEhJeirydXIlv5n1j8L1Qq5Zd3jJVS9FONteeY";

// Admin login ID "ADMIN" (any case) signs in to this Supabase account, chosen by the temple.
// Supabase requires 6+ character passwords, so the typed password gets this fixed suffix.
// NOTE: like everything in this file, this is visible to anyone who reads the page source.
export const ADMIN_LOGIN_ID = 'admin';
export const ADMIN_LOGIN_EMAIL = 'admin@sivalayam-mangalam.invalid';
export const ADMIN_PASSWORD_SUFFIX = '#sjs-mangalam';
