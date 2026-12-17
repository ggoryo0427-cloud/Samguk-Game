-- 중원 혼돈기 Phase 2: 사내 멀티플레이 Supabase DB 스키마 (7개 테이블)

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nickname TEXT UNIQUE NOT NULL,
  pin_hash TEXT NOT NULL,
  gold INTEGER DEFAULT 18000,
  materials JSONB DEFAULT '{"enhanceStone":60,"promoteStone":18,"reforgeStone":12}'::jsonb,
  unlocked_nodes JSONB DEFAULT '["chibi_1"]'::jsonb,
  defense_deck JSONB DEFAULT '[]'::jsonb,
  titles JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_generals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  master_id TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'N',
  step SMALLINT NOT NULL DEFAULT 1,
  shards INTEGER NOT NULL DEFAULT 0,
  branch_choices JSONB DEFAULT '{}'::jsonb,
  dispatched_node_id TEXT
);

CREATE TABLE IF NOT EXISTS user_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  master_id TEXT NOT NULL,
  grade TEXT NOT NULL DEFAULT 'COMMON',
  step SMALLINT NOT NULL DEFAULT 1,
  substats JSONB DEFAULT '[]'::jsonb,
  equipped_general_id UUID REFERENCES user_generals(id) ON DELETE SET NULL,
  is_locked BOOLEAN DEFAULT false
);

CREATE TABLE IF NOT EXISTS raid_boss (
  week_id TEXT NOT NULL,
  stage_level INTEGER NOT NULL DEFAULT 1,
  boss_master_id TEXT NOT NULL,
  env_id TEXT NOT NULL,
  gimmick_id TEXT NOT NULL,
  max_hp BIGINT NOT NULL,
  last_hitter_id UUID REFERENCES users(id),
  PRIMARY KEY (week_id, stage_level)
);

CREATE TABLE IF NOT EXISTS raid_records (
  week_id TEXT NOT NULL,
  stage_level INTEGER NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  max_damage BIGINT NOT NULL DEFAULT 0,
  used_deck_snapshot JSONB DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (week_id, stage_level, user_id)
);

CREATE TABLE IF NOT EXISTS trade_board (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID REFERENCES users(id) ON DELETE CASCADE,
  offer_type TEXT NOT NULL,
  offer_payload JSONB NOT NULL,
  want_condition JSONB NOT NULL,
  target_user_id UUID REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS activity_feed (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  actor_id UUID REFERENCES users(id) ON DELETE CASCADE,
  target_id UUID REFERENCES users(id),
  summary JSONB NOT NULL,
  reactions JSONB DEFAULT '{"clap":0,"jealous":0}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 실시간 전광판 활성화
ALTER PUBLICATION supabase_realtime ADD TABLE activity_feed, raid_records;
