-- BLACK VECTOR — Optional PostgreSQL Cloud Save Schema
-- Studio: TEAM HIRUSA | Creator: HIRANYA UDAKARA
-- Compatible with Neon, Supabase, RDS, or any PostgreSQL 14+ database.

CREATE TABLE IF NOT EXISTS campaign_saves (
  user_id VARCHAR(128) PRIMARY KEY,
  schema_version INTEGER NOT NULL DEFAULT 1,
  save_data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaign_saves_updated_at
  ON campaign_saves (updated_at DESC);

-- Optional trigger to keep updated_at current automatically
CREATE OR REPLACE FUNCTION touch_campaign_saves_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_campaign_saves_updated_at ON campaign_saves;
CREATE TRIGGER trg_campaign_saves_updated_at
  BEFORE UPDATE ON campaign_saves
  FOR EACH ROW
  EXECUTE FUNCTION touch_campaign_saves_updated_at();
