-- ============================================================
-- Product SEO fields migration
-- Date: 2026-12-13
-- Status: generated for review — NOT executed by the audit
-- ============================================================
--
-- Purpose:
--   Add optional SEO keyword + metadata columns to the products table.
--   All columns are nullable with harmless defaults so the existing
--   116 products keep rendering exactly as before (read path falls back
--   to name / description when a manual value is empty).
--
-- Safety:
--   - ADD COLUMN IF NOT EXISTS -> idempotent, safe to re-run.
--   - No existing column is dropped, renamed or retyped.
--   - No existing row is modified.
--   - ON DELETE / constraints: none added.
--
-- Naming convention:
--   The app writes camelCase fields and data-store.ts converts them to
--   snake_case via camelToSnake() before hitting PostgREST. These column
--   names are the snake_case targets:
--     primaryKeyword      -> primary_keyword
--     secondaryKeywords   -> secondary_keywords
--     longTailKeywords    -> long_tail_keywords
--     searchIntent        -> search_intent
--     targetCustomer      -> target_customer
--     mainApplication     -> main_application
--     keywordNotes        -> keyword_notes
--     seoTitle            -> seo_title
--     metaDescription     -> meta_description
--     h1                  -> h1
--     imageAltOverride    -> image_alt_override
--
-- Before running:
--   1. Back up the table (STEP 0).
--   2. Run in the Supabase SQL Editor.
--   3. After running, deploy the code changes that add these columns to
--      src/lib/data-store.ts TABLE_COLUMNS.products and src/lib/types.ts.
--      Writes made before the code change will not persist new fields
--      because toTableRow() drops columns outside the whitelist.
-- ============================================================

-- STEP 0: backup (run first, confirm success)
CREATE TABLE IF NOT EXISTS products_backup_pre_seo_20261213 AS
SELECT * FROM products;

-- STEP 1: add columns
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS primary_keyword TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS secondary_keywords JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS long_tail_keywords JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS search_intent TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS target_customer TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS main_application TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS keyword_notes TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS seo_title TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS meta_description TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS h1 TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_alt_override JSONB DEFAULT '[]'::jsonb;

-- STEP 2: verify the new columns exist
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'products'
  AND column_name IN (
    'primary_keyword','secondary_keywords','long_tail_keywords',
    'search_intent','target_customer','main_application','keyword_notes',
    'seo_title','meta_description','h1','image_alt_override'
  )
ORDER BY column_name;

-- STEP 3: confirm existing rows are untouched (should still be 116)
SELECT count(*) AS product_count FROM products;

-- ============================================================
-- Notes
-- - Defaults are '' / [] rather than NULL so reading code can use a
--   simple truthiness fallback: seo_title || name, etc.
-- - Existing rows receive the defaults automatically in PostgreSQL 11+.
-- - No index is added: these fields are edited in the admin and read on
--   a single slug lookup, not queried/filtered at scale.
-- ============================================================
