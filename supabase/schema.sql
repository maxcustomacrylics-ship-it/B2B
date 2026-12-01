-- Supabase Schema for Acrylic B2B
-- Run this in Supabase SQL Editor: https://app.supabase.com/project/_/sql

-- 1. Products
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT DEFAULT '',
  long_description TEXT DEFAULT '',
  specs JSONB DEFAULT '[]'::jsonb,
  applications JSONB DEFAULT '[]'::jsonb,
  images JSONB DEFAULT '[]'::jsonb,
  featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Services
CREATE TABLE IF NOT EXISTS services (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  icon TEXT DEFAULT 'package',
  description TEXT DEFAULT '',
  long_description TEXT DEFAULT '',
  features JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Case Studies
CREATE TABLE IF NOT EXISTS case_studies (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  client TEXT DEFAULT '',
  industry TEXT DEFAULT '',
  challenge TEXT DEFAULT '',
  solution TEXT DEFAULT '',
  results TEXT DEFAULT '',
  image TEXT DEFAULT '',
  featured BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 4. Project page documents
--
-- The long-form body of a project page (the narrative sections, the
-- manufacturing parameter table, the internal-link lists and the show/hide
-- switch of every section) used to live only in src/data/case-details.json.
-- That file ships with the repository and the server filesystem is read-only
-- in production, so the admin area could not save it.
--
-- The image is a separate column so that the listing pages can fetch it
-- without pulling the whole document.
CREATE TABLE IF NOT EXISTS case_documents (
  slug       TEXT PRIMARY KEY,
  content    JSONB NOT NULL DEFAULT '{}'::jsonb,
  image      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- 5. Blog Posts
CREATE TABLE IF NOT EXISTS blog_posts (
  id BIGSERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  excerpt TEXT DEFAULT '',
  content TEXT DEFAULT '',
  category TEXT DEFAULT '',
  author TEXT DEFAULT 'Admin',
  date TEXT DEFAULT to_char(now(), 'YYYY-MM-DD'),
  image TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Testimonials
CREATE TABLE IF NOT EXISTS testimonials (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  company TEXT DEFAULT '',
  role TEXT DEFAULT '',
  content TEXT DEFAULT '',
  rating INTEGER DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Settings (key-value)
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Messages (i18n)
CREATE TABLE IF NOT EXISTS messages (
  locale TEXT NOT NULL DEFAULT 'en',
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Enquiries (durable store for contact/quote submissions)
-- The site's only copy of an enquiry used to be an email. The domain has no
-- MX record, so nothing could be delivered to info@maxcustomacrylics.com and
-- every enquiry was lost. Enquiries are now written here first; the email
-- notification is a copy of the record, not the record itself.
CREATE TABLE IF NOT EXISTS enquiries (
  id                BIGSERIAL PRIMARY KEY,
  source            TEXT NOT NULL DEFAULT 'contact',   -- 'contact' | 'quote'
  name              TEXT NOT NULL DEFAULT '',
  email             TEXT NOT NULL DEFAULT '',
  company           TEXT NOT NULL DEFAULT '',
  phone             TEXT NOT NULL DEFAULT '',
  message           TEXT NOT NULL DEFAULT '',
  product_interest  TEXT NOT NULL DEFAULT '',
  product_slug      TEXT NOT NULL DEFAULT '',
  specs             JSONB NOT NULL DEFAULT '{}'::jsonb,
  quote             JSONB NOT NULL DEFAULT '{}'::jsonb,
  drawing_name      TEXT NOT NULL DEFAULT '',
  drawing_path      TEXT NOT NULL DEFAULT '',
  email_delivered   BOOLEAN NOT NULL DEFAULT false,
  email_error       TEXT NOT NULL DEFAULT '',
  status            TEXT NOT NULL DEFAULT 'new',       -- 'new' | 'read' | 'handled'
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS enquiries_created_at_idx ON enquiries (created_at DESC);
CREATE INDEX IF NOT EXISTS enquiries_status_idx ON enquiries (status);

-- Enable Row Level Security (safe: all operations are server-side via API routes)
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_studies ENABLE ROW LEVEL SECURITY;
ALTER TABLE blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE case_documents ENABLE ROW LEVEL SECURITY;

-- Enquiries hold customer contact details, so no public read/write policy.
-- All access goes through server-side API routes using the service-role key.
ALTER TABLE enquiries ENABLE ROW LEVEL SECURITY;

-- Public read-only. Writes go through the service-role key, which bypasses RLS.
--
-- ⚠️ 2026-11-30 security fix: these used to be
--     CREATE POLICY "Allow all" ... FOR ALL USING (true) WITH CHECK (true)
-- which ALSO applied to the `anon` role — and the anon key is public (it ships
-- in the client bundle). Anyone could therefore read and rewrite the whole
-- database directly via PostgREST, bypassing the /en/admin login check.
-- The admin API routes use service_role, which bypasses RLS, so tightening
-- these policies does NOT affect admin writes.
--
-- Applied to production on 2026-11-30 (see SEO-Management/fix-admin-writes.sql).
CREATE POLICY "Public read" ON products FOR SELECT USING (true);
CREATE POLICY "Public read" ON services FOR SELECT USING (true);
CREATE POLICY "Public read" ON case_studies FOR SELECT USING (true);
CREATE POLICY "Public read" ON blog_posts FOR SELECT USING (true);
CREATE POLICY "Public read" ON testimonials FOR SELECT USING (true);
CREATE POLICY "Public read" ON settings FOR SELECT USING (true);
CREATE POLICY "Public read" ON messages FOR SELECT USING (true);
CREATE POLICY "Public read" ON case_documents FOR SELECT USING (true);
