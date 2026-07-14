-- Sparrow Budget App — Collaboration Schema
-- Run this AFTER supabase-schema.sql

-- 1. List sharing
CREATE TABLE IF NOT EXISTS list_shares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id UUID NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  shared_with_email TEXT NOT NULL,
  shared_with_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  shared_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission TEXT NOT NULL DEFAULT 'edit' CHECK (permission IN ('edit')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Edit history
CREATE TABLE IF NOT EXISTS edit_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id UUID NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  snapshot JSONB NOT NULL,
  diff JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS list_shares_list_id_idx ON list_shares(list_id);
CREATE INDEX IF NOT EXISTS list_shares_user_id_idx ON list_shares(shared_with_user_id);
CREATE INDEX IF NOT EXISTS edit_history_list_id_idx ON edit_history(list_id);

-- 3. RLS
ALTER TABLE list_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE edit_history ENABLE ROW LEVEL SECURITY;

-- list_shares policies: owner can manage, collaborators can read
CREATE POLICY "Owner can view shares"
  ON list_shares FOR SELECT
  USING (auth.uid() = shared_by_user_id OR auth.uid() = shared_with_user_id);
CREATE POLICY "Owner can insert shares"
  ON list_shares FOR INSERT
  WITH CHECK (auth.uid() = shared_by_user_id);
CREATE POLICY "Owner can delete shares"
  ON list_shares FOR DELETE
  USING (auth.uid() = shared_by_user_id);

-- edit_history policies: collaborators can read, any collaborator can insert
CREATE POLICY "Collaborators can view history"
  ON edit_history FOR SELECT
  USING (
    auth.uid() IN (
      SELECT shared_with_user_id FROM list_shares WHERE list_id = edit_history.list_id
      UNION
      SELECT shared_by_user_id FROM list_shares WHERE list_id = edit_history.list_id
      UNION
      SELECT user_id FROM lists WHERE id = edit_history.list_id
    )
  );
CREATE POLICY "Collaborators can insert history"
  ON edit_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- 4. Update existing RLS policies to include shared access

-- Lists: collaborators can SELECT and UPDATE shared lists
DROP POLICY IF EXISTS "Users can view own lists" ON lists;
CREATE POLICY "Users can view own lists"
  ON lists FOR SELECT
  USING (
    auth.uid() = user_id
    OR id IN (SELECT list_id FROM list_shares WHERE shared_with_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can update own lists" ON lists;
CREATE POLICY "Users can update own lists"
  ON lists FOR UPDATE
  USING (
    auth.uid() = user_id
    OR id IN (SELECT list_id FROM list_shares WHERE shared_with_user_id = auth.uid())
  );

-- Items: collaborators can SELECT, INSERT, UPDATE, DELETE items in shared lists
DROP POLICY IF EXISTS "Users can view own items" ON items;
CREATE POLICY "Users can view own items"
  ON items FOR SELECT
  USING (
    auth.uid() = user_id
    OR list_id IN (SELECT list_id FROM list_shares WHERE shared_with_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can insert own items" ON items;
CREATE POLICY "Users can insert own items"
  ON items FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    OR list_id IN (SELECT list_id FROM list_shares WHERE shared_with_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can update own items" ON items;
CREATE POLICY "Users can update own items"
  ON items FOR UPDATE
  USING (
    auth.uid() = user_id
    OR list_id IN (SELECT list_id FROM list_shares WHERE shared_with_user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Users can delete own items" ON items;
CREATE POLICY "Users can delete own items"
  ON items FOR DELETE
  USING (
    auth.uid() = user_id
    OR list_id IN (SELECT list_id FROM list_shares WHERE shared_with_user_id = auth.uid())
  );
