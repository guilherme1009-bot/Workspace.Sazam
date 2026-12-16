/*
# Enhance documents for professional editor

## Overview
Adds columns to the existing `documents` table to support folders,
favorites, soft-delete (trash), word counting, and a new
`document_versions` table for version history tracking.

## Changes to `documents` table
1. `folder` (text, default 'meus') — categorizes documents into
   logical groups: meus, recentes, compartilhados, modelos, lixeira.
   Used by the sidebar navigation in the editor.
2. `favorite` (boolean, default false) — marks a document as favorited.
3. `deleted` (boolean, default false) — soft-delete flag for trash.
4. `word_count` (integer, default 0) — cached word count for display.
5. `last_edited_by` (uuid, nullable) — tracks who last edited (for sharing).

## New Tables
1. `document_versions` — stores snapshots of document content over time.
   - `id` (uuid, primary key)
   - `document_id` (uuid, FK to documents, ON DELETE CASCADE)
   - `user_id` (uuid, FK to auth.users, ON DELETE CASCADE)
   - `title` (text) — title at time of snapshot
   - `content` (text) — content at time of snapshot
   - `word_count` (integer) — word count at snapshot time
   - `created_at` (timestamptz)

## Security
- RLS enabled on `document_versions`.
- Four owner-scoped policies (SELECT/INSERT/UPDATE/DELETE) scoped to
  `TO authenticated` using `auth.uid() = user_id`.
- Existing `documents` policies already cover the new columns since
  they operate on the whole row.

## Notes
- All new columns have safe defaults so existing rows are unaffected.
- The `deleted` column allows trash functionality without data loss.
- `document_versions` is a child of `documents` with CASCADE delete.
*/

-- ============================================================
-- ADD COLUMNS TO documents
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'folder') THEN
    ALTER TABLE documents ADD COLUMN folder text NOT NULL DEFAULT 'meus';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'favorite') THEN
    ALTER TABLE documents ADD COLUMN favorite boolean NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'deleted') THEN
    ALTER TABLE documents ADD COLUMN deleted boolean NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'word_count') THEN
    ALTER TABLE documents ADD COLUMN word_count integer NOT NULL DEFAULT 0;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'last_edited_by') THEN
    ALTER TABLE documents ADD COLUMN last_edited_by uuid;
  END IF;
END $$;

-- Index for folder-based queries
CREATE INDEX IF NOT EXISTS idx_documents_folder ON documents(folder);
-- Index for soft-delete filtering
CREATE INDEX IF NOT EXISTS idx_documents_deleted ON documents(deleted);
-- Index for favorite filtering
CREATE INDEX IF NOT EXISTS idx_documents_favorite ON documents(favorite);

-- ============================================================
-- document_versions TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS document_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  word_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_doc_versions" ON document_versions;
CREATE POLICY "select_own_doc_versions" ON document_versions FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_doc_versions" ON document_versions;
CREATE POLICY "insert_own_doc_versions" ON document_versions FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_doc_versions" ON document_versions;
CREATE POLICY "update_own_doc_versions" ON document_versions FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_doc_versions" ON document_versions;
CREATE POLICY "delete_own_doc_versions" ON document_versions FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_doc_versions_document ON document_versions(document_id);
CREATE INDEX IF NOT EXISTS idx_doc_versions_user ON document_versions(user_id);
