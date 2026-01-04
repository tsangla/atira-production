-- =============================================
-- ATIRA - COMPLETE DATABASE SETUP
-- =============================================
-- Run this entire file in Supabase SQL Editor
-- This sets up all tables, functions, triggers, and policies
-- 
-- Estimated time: 30-60 seconds
-- Safe to run multiple times (uses CREATE OR REPLACE where possible)
-- =============================================

-- =============================================
-- PART 1: CORE USER PROFILES
-- =============================================

CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  location TEXT,
  website TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON profiles;
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = user_id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION trigger_create_profile_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (user_id, username, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'display_name', SPLIT_PART(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION trigger_create_profile_on_signup();

-- =============================================
-- PART 2: EVENTS SYSTEM
-- =============================================

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  host_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  event_date TIMESTAMPTZ NOT NULL,
  location TEXT,
  category TEXT,
  image_url TEXT,
  max_attendees INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_host ON events(host_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_category ON events(category);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view events" ON events;
CREATE POLICY "Anyone can view events"
  ON events FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can create events" ON events;
CREATE POLICY "Users can create events"
  ON events FOR INSERT WITH CHECK (auth.uid() = host_id);

DROP POLICY IF EXISTS "Hosts can update own events" ON events;
CREATE POLICY "Hosts can update own events"
  ON events FOR UPDATE USING (auth.uid() = host_id);

DROP POLICY IF EXISTS "Hosts can delete own events" ON events;
CREATE POLICY "Hosts can delete own events"
  ON events FOR DELETE USING (auth.uid() = host_id);

-- Event RSVPs
CREATE TABLE IF NOT EXISTS event_rsvps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('going', 'interested', 'not_going')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_rsvps_event ON event_rsvps(event_id);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_user ON event_rsvps(user_id);

ALTER TABLE event_rsvps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view RSVPs" ON event_rsvps;
CREATE POLICY "Anyone can view RSVPs"
  ON event_rsvps FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage own RSVPs" ON event_rsvps;
CREATE POLICY "Users can manage own RSVPs"
  ON event_rsvps FOR ALL USING (auth.uid() = user_id);

-- Event Likes
CREATE TABLE IF NOT EXISTS event_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_event_likes_event ON event_likes(event_id);
CREATE INDEX IF NOT EXISTS idx_event_likes_user ON event_likes(user_id);

ALTER TABLE event_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view likes" ON event_likes;
CREATE POLICY "Anyone can view likes"
  ON event_likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage own likes" ON event_likes;
CREATE POLICY "Users can manage own likes"
  ON event_likes FOR ALL USING (auth.uid() = user_id);

-- =============================================
-- PART 3: SOCIAL FEED (Posts & Comments)
-- =============================================

CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  event_id UUID REFERENCES events(id) ON DELETE SET NULL,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_author ON posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_event ON posts(event_id);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);

ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view posts" ON posts;
CREATE POLICY "Anyone can view posts"
  ON posts FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can create posts" ON posts;
CREATE POLICY "Users can create posts"
  ON posts FOR INSERT WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can update own posts" ON posts;
CREATE POLICY "Users can update own posts"
  ON posts FOR UPDATE USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can delete own posts" ON posts;
CREATE POLICY "Users can delete own posts"
  ON posts FOR DELETE USING (auth.uid() = author_id);

-- Comments
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_author ON comments(author_id);
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_created ON comments(created_at DESC);

ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view comments" ON comments;
CREATE POLICY "Anyone can view comments"
  ON comments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can create comments" ON comments;
CREATE POLICY "Users can create comments"
  ON comments FOR INSERT WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can update own comments" ON comments;
CREATE POLICY "Users can update own comments"
  ON comments FOR UPDATE USING (auth.uid() = author_id);

DROP POLICY IF EXISTS "Users can delete own comments" ON comments;
CREATE POLICY "Users can delete own comments"
  ON comments FOR DELETE USING (auth.uid() = author_id);

-- Post Likes
CREATE TABLE IF NOT EXISTS post_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_post_likes_post ON post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user ON post_likes(user_id);

ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view post likes" ON post_likes;
CREATE POLICY "Anyone can view post likes"
  ON post_likes FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can manage own post likes" ON post_likes;
CREATE POLICY "Users can manage own post likes"
  ON post_likes FOR ALL USING (auth.uid() = user_id);

-- =============================================
-- PART 4: NOTIFICATIONS
-- =============================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  action_url TEXT,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, read) WHERE read = false;

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own notifications" ON notifications;
CREATE POLICY "Users can delete own notifications"
  ON notifications FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can create notifications" ON notifications;
CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT WITH CHECK (true);

-- =============================================
-- PART 5: TOKEN ECONOMY
-- =============================================

-- User Tokens
CREATE TABLE IF NOT EXISTS user_tokens (
  user_id UUID PRIMARY KEY REFERENCES profiles(user_id) ON DELETE CASCADE,
  balance INTEGER DEFAULT 0 CHECK (balance >= 0),
  lifetime_earned INTEGER DEFAULT 0,
  lifetime_spent INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_tokens_balance ON user_tokens(balance DESC);

ALTER TABLE user_tokens ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own tokens" ON user_tokens;
CREATE POLICY "Users can view own tokens"
  ON user_tokens FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view token balances" ON user_tokens;
CREATE POLICY "Anyone can view token balances"
  ON user_tokens FOR SELECT USING (true);

-- Token Transactions
CREATE TABLE IF NOT EXISTS token_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('earn', 'spend')),
  source TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_token_transactions_user ON token_transactions(user_id, created_at DESC);

ALTER TABLE token_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own transactions" ON token_transactions;
CREATE POLICY "Users can view own transactions"
  ON token_transactions FOR SELECT USING (auth.uid() = user_id);

-- Token Award Function
CREATE OR REPLACE FUNCTION award_tokens(
  p_user_id UUID,
  p_amount INTEGER,
  p_source TEXT,
  p_description TEXT
)
RETURNS void AS $$
BEGIN
  INSERT INTO user_tokens (user_id, balance, lifetime_earned)
  VALUES (p_user_id, p_amount, p_amount)
  ON CONFLICT (user_id) DO UPDATE
  SET 
    balance = user_tokens.balance + p_amount,
    lifetime_earned = user_tokens.lifetime_earned + p_amount,
    updated_at = NOW();

  INSERT INTO token_transactions (user_id, amount, transaction_type, source, description)
  VALUES (p_user_id, p_amount, 'earn', p_source, p_description);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Spend Tokens Function
CREATE OR REPLACE FUNCTION spend_tokens(
  p_user_id UUID,
  p_amount INTEGER,
  p_description TEXT
)
RETURNS void AS $$
DECLARE
  current_balance INTEGER;
BEGIN
  SELECT balance INTO current_balance FROM user_tokens WHERE user_id = p_user_id;
  
  IF current_balance IS NULL THEN
    RAISE EXCEPTION 'User token record not found';
  END IF;
  
  IF current_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient token balance';
  END IF;

  UPDATE user_tokens
  SET 
    balance = balance - p_amount,
    lifetime_spent = lifetime_spent + p_amount,
    updated_at = NOW()
  WHERE user_id = p_user_id;

  INSERT INTO token_transactions (user_id, amount, transaction_type, source, description)
  VALUES (p_user_id, p_amount, 'spend', 'reward_redemption', p_description);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Auto-award tokens for event creation
CREATE OR REPLACE FUNCTION trigger_award_event_creation_tokens()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM award_tokens(
    NEW.host_id,
    50,
    'event_creation',
    'Created event: ' || NEW.title
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_event_created ON events;
CREATE TRIGGER on_event_created
  AFTER INSERT ON events
  FOR EACH ROW EXECUTE FUNCTION trigger_award_event_creation_tokens();

-- Auto-award tokens for posts
CREATE OR REPLACE FUNCTION trigger_award_post_tokens()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM award_tokens(
    NEW.author_id,
    10,
    'post',
    'Created post'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_post_created ON posts;
CREATE TRIGGER on_post_created
  AFTER INSERT ON posts
  FOR EACH ROW EXECUTE FUNCTION trigger_award_post_tokens();

-- Auto-award tokens for comments
CREATE OR REPLACE FUNCTION trigger_award_comment_tokens()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM award_tokens(
    NEW.author_id,
    5,
    'comment',
    'Posted comment'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_comment_created ON comments;
CREATE TRIGGER on_comment_created
  AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION trigger_award_comment_tokens();

-- Badges
CREATE TABLE IF NOT EXISTS badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('bronze', 'silver', 'gold', 'diamond')),
  criteria_type TEXT NOT NULL,
  criteria_value INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view badges" ON badges;
CREATE POLICY "Anyone can view badges"
  ON badges FOR SELECT USING (true);

-- User Badges
CREATE TABLE IF NOT EXISTS user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  badge_id UUID NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
  earned_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, badge_id)
);

CREATE INDEX IF NOT EXISTS idx_user_badges_user ON user_badges(user_id);

ALTER TABLE user_badges ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view user badges" ON user_badges;
CREATE POLICY "Anyone can view user badges"
  ON user_badges FOR SELECT USING (true);

-- Rewards Catalog
CREATE TABLE IF NOT EXISTS rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  cost INTEGER NOT NULL CHECK (cost > 0),
  icon TEXT NOT NULL,
  category TEXT NOT NULL,
  available BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE rewards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view rewards" ON rewards;
CREATE POLICY "Anyone can view rewards"
  ON rewards FOR SELECT USING (true);

-- Leaderboard Materialized View
CREATE MATERIALIZED VIEW IF NOT EXISTS leaderboard_rankings AS
SELECT 
  ut.user_id,
  p.username,
  p.display_name,
  p.avatar_url,
  ut.lifetime_earned,
  ROW_NUMBER() OVER (ORDER BY ut.lifetime_earned DESC) as rank,
  COUNT(DISTINCT ub.badge_id) as badge_count,
  COUNT(DISTINCT er.id) FILTER (WHERE er.status = 'going') as events_attended
FROM user_tokens ut
JOIN profiles p ON ut.user_id = p.user_id
LEFT JOIN user_badges ub ON ut.user_id = ub.user_id
LEFT JOIN event_rsvps er ON ut.user_id = er.user_id
WHERE ut.lifetime_earned > 0
GROUP BY ut.user_id, p.username, p.display_name, p.avatar_url, ut.lifetime_earned
ORDER BY ut.lifetime_earned DESC
LIMIT 100;

CREATE UNIQUE INDEX IF NOT EXISTS idx_leaderboard_user ON leaderboard_rankings(user_id);

CREATE OR REPLACE FUNCTION refresh_leaderboard()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_rankings;
END;
$$ LANGUAGE plpgsql;

-- Seed Badges
INSERT INTO badges (name, description, icon, tier, criteria_type, criteria_value)
VALUES
  ('Early Adopter', 'One of the first members', '🌟', 'bronze', 'join_date', 1),
  ('Event Host', 'Created your first event', '🎪', 'bronze', 'events_created', 1),
  ('Social Butterfly', 'Made 10 posts', '🦋', 'bronze', 'posts_created', 10),
  ('Community Builder', 'Attended 5 events', '🏗️', 'silver', 'events_attended', 5),
  ('Token Collector', 'Earned 1000 tokens', '🪙', 'silver', 'tokens_earned', 1000),
  ('Super Host', 'Hosted 10 events', '⭐', 'gold', 'events_created', 10),
  ('Networking Pro', 'Follow 50 users', '🤝', 'gold', 'following_count', 50),
  ('Influencer', 'Get 100 followers', '👑', 'gold', 'follower_count', 100),
  ('Token Millionaire', 'Earned 10,000 tokens', '💎', 'diamond', 'tokens_earned', 10000),
  ('Legend', 'Top 10 on leaderboard', '🏆', 'diamond', 'leaderboard_rank', 10)
ON CONFLICT (name) DO NOTHING;

-- Seed Rewards
INSERT INTO rewards (name, description, cost, icon, category, available)
VALUES
  ('Thank You Note', 'Send a personalized thank you', 50, '💌', 'social', true),
  ('Profile Badge', 'Display a special badge on your profile', 100, '🏅', 'cosmetic', true),
  ('Event Boost', 'Feature your event on the homepage', 200, '🚀', 'promotion', true),
  ('Custom Theme', 'Unlock a custom profile theme', 300, '🎨', 'cosmetic', true),
  ('Priority Support', '1 month of priority customer support', 500, '🎯', 'service', true),
  ('Verified Badge', 'Get a verified checkmark', 1000, '✅', 'status', true),
  ('VIP Access', 'Early access to new features', 1500, '👑', 'premium', true),
  ('Gift Tokens', 'Send 500 tokens to another user', 500, '🎁', 'social', true)
ON CONFLICT DO NOTHING;

-- =============================================
-- PART 6: FOLLOWING SYSTEM
-- =============================================

CREATE TABLE IF NOT EXISTS user_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_follows_unique 
ON user_follows (LEAST(follower_id, following_id), GREATEST(follower_id, following_id));

CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id);

ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view follows" ON user_follows;
CREATE POLICY "Anyone can view follows"
  ON user_follows FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can follow others" ON user_follows;
CREATE POLICY "Users can follow others"
  ON user_follows FOR INSERT WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "Users can unfollow" ON user_follows;
CREATE POLICY "Users can unfollow"
  ON user_follows FOR DELETE USING (auth.uid() = follower_id);

-- Following Helper Functions
CREATE OR REPLACE FUNCTION get_follower_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM user_follows WHERE following_id = p_user_id);
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION get_following_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (SELECT COUNT(*) FROM user_follows WHERE follower_id = p_user_id);
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION is_following(p_follower_id UUID, p_following_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS(
    SELECT 1 FROM user_follows 
    WHERE follower_id = p_follower_id 
    AND following_id = p_following_id
  );
END;
$$ LANGUAGE plpgsql STABLE;

-- Trending Events View
CREATE MATERIALIZED VIEW IF NOT EXISTS trending_events AS
SELECT 
  e.id,
  e.title,
  e.description,
  e.category,
  e.location,
  e.event_date,
  e.host_id,
  e.image_url,
  e.created_at,
  COUNT(DISTINCT el.user_id) as like_count,
  COUNT(DISTINCT er.user_id) FILTER (WHERE er.status = 'going') as rsvp_count,
  0 as comment_count,
  (
    (COUNT(DISTINCT el.user_id) * 2) +
    (COUNT(DISTINCT er.user_id) FILTER (WHERE er.status = 'going') * 3) -
    (EXTRACT(EPOCH FROM (NOW() - e.created_at)) / 3600)
  ) as trending_score
FROM events e
LEFT JOIN event_likes el ON e.id = el.event_id
LEFT JOIN event_rsvps er ON e.id = er.event_id
WHERE e.event_date >= NOW()
GROUP BY e.id;

CREATE UNIQUE INDEX IF NOT EXISTS idx_trending_events_id ON trending_events(id);

CREATE OR REPLACE FUNCTION refresh_trending_events()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY trending_events;
END;
$$ LANGUAGE plpgsql;

-- Activity Timeline View
CREATE OR REPLACE VIEW user_activity_timeline AS
SELECT 
  'post'::TEXT as activity_type,
  p.id::TEXT as activity_id,
  p.author_id as user_id,
  p.content as description,
  p.created_at,
  p.event_id as related_event_id
FROM posts p

UNION ALL

SELECT 
  'comment'::TEXT as activity_type,
  c.id::TEXT as activity_id,
  c.author_id as user_id,
  c.content as description,
  c.created_at,
  NULL::UUID as related_event_id
FROM comments c

UNION ALL

SELECT 
  'rsvp'::TEXT as activity_type,
  er.id::TEXT as activity_id,
  er.user_id,
  e.title as description,
  er.created_at,
  er.event_id as related_event_id
FROM event_rsvps er
JOIN events e ON er.event_id = e.id
WHERE er.status = 'going'

UNION ALL

SELECT 
  'event_hosted'::TEXT as activity_type,
  e.id::TEXT as activity_id,
  e.host_id as user_id,
  e.title as description,
  e.created_at,
  e.id as related_event_id
FROM events e;

-- =============================================
-- PART 7: MESSAGING SYSTEM
-- =============================================

CREATE TABLE IF NOT EXISTS conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_1_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  participant_2_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (participant_1_id != participant_2_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_conversations_unique_participants 
ON conversations (LEAST(participant_1_id, participant_2_id), GREATEST(participant_1_id, participant_2_id));

CREATE INDEX IF NOT EXISTS idx_conversations_participant_1 ON conversations(participant_1_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_participant_2 ON conversations(participant_2_id, last_message_at DESC);

ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own conversations" ON conversations;
CREATE POLICY "Users can view own conversations"
  ON conversations FOR SELECT
  USING (auth.uid() = participant_1_id OR auth.uid() = participant_2_id);

DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
CREATE POLICY "Users can create conversations"
  ON conversations FOR INSERT
  WITH CHECK (auth.uid() = participant_1_id OR auth.uid() = participant_2_id);

-- Messages
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON messages(conversation_id, read) WHERE read = false;

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view messages in conversations" ON messages;
CREATE POLICY "Users can view messages in conversations"
  ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = messages.conversation_id 
      AND (participant_1_id = auth.uid() OR participant_2_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can send messages" ON messages;
CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = messages.conversation_id 
      AND (participant_1_id = auth.uid() OR participant_2_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can update messages in conversations" ON messages;
CREATE POLICY "Users can update messages in conversations"
  ON messages FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM conversations 
      WHERE id = messages.conversation_id 
      AND (participant_1_id = auth.uid() OR participant_2_id = auth.uid())
    )
  );

-- Messaging Helper Functions
CREATE OR REPLACE FUNCTION get_or_create_conversation(
  p_user_1_id UUID,
  p_user_2_id UUID
)
RETURNS UUID AS $$
DECLARE
  v_conversation_id UUID;
  v_participant_1 UUID;
  v_participant_2 UUID;
BEGIN
  IF p_user_1_id < p_user_2_id THEN
    v_participant_1 := p_user_1_id;
    v_participant_2 := p_user_2_id;
  ELSE
    v_participant_1 := p_user_2_id;
    v_participant_2 := p_user_1_id;
  END IF;

  SELECT id INTO v_conversation_id
  FROM conversations
  WHERE (participant_1_id = v_participant_1 AND participant_2_id = v_participant_2)
     OR (participant_1_id = v_participant_2 AND participant_2_id = v_participant_1);

  IF v_conversation_id IS NULL THEN
    INSERT INTO conversations (participant_1_id, participant_2_id)
    VALUES (v_participant_1, v_participant_2)
    RETURNING id INTO v_conversation_id;
  END IF;

  RETURN v_conversation_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION get_unread_message_count(p_user_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM messages m
    JOIN conversations c ON m.conversation_id = c.id
    WHERE (c.participant_1_id = p_user_id OR c.participant_2_id = p_user_id)
    AND m.sender_id != p_user_id
    AND m.read = false
  );
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION get_conversation_unread_count(
  p_conversation_id UUID,
  p_user_id UUID
)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM messages
    WHERE conversation_id = p_conversation_id
    AND sender_id != p_user_id
    AND read = false
  );
END;
$$ LANGUAGE plpgsql STABLE;

CREATE OR REPLACE FUNCTION mark_conversation_as_read(
  p_conversation_id UUID,
  p_user_id UUID
)
RETURNS void AS $$
BEGIN
  UPDATE messages
  SET read = true, updated_at = NOW()
  WHERE conversation_id = p_conversation_id
  AND sender_id != p_user_id
  AND read = false;
END;
$$ LANGUAGE plpgsql;

-- Update conversation timestamp on new message
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE conversations
  SET last_message_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_conversation_timestamp ON messages;
CREATE TRIGGER trigger_update_conversation_timestamp
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION update_conversation_timestamp();

-- Conversation List View
CREATE OR REPLACE VIEW conversation_list_view AS
SELECT 
  c.id as conversation_id,
  c.participant_1_id,
  c.participant_2_id,
  c.last_message_at,
  c.created_at,
  p1.username as participant_1_username,
  p1.display_name as participant_1_name,
  p1.avatar_url as participant_1_avatar,
  p2.username as participant_2_username,
  p2.display_name as participant_2_name,
  p2.avatar_url as participant_2_avatar,
  (
    SELECT content 
    FROM messages 
    WHERE conversation_id = c.id 
    ORDER BY created_at DESC 
    LIMIT 1
  ) as last_message_content,
  (
    SELECT sender_id 
    FROM messages 
    WHERE conversation_id = c.id 
    ORDER BY created_at DESC 
    LIMIT 1
  ) as last_message_sender_id
FROM conversations c
JOIN profiles p1 ON c.participant_1_id = p1.user_id
JOIN profiles p2 ON c.participant_2_id = p2.user_id
ORDER BY c.last_message_at DESC;

-- =============================================
-- PART 8: TRIGGERS FOR NOTIFICATIONS
-- =============================================

-- Notify on new follower
CREATE OR REPLACE FUNCTION notify_new_follower()
RETURNS TRIGGER AS $$
DECLARE
  follower_name TEXT;
BEGIN
  SELECT display_name INTO follower_name 
  FROM profiles 
  WHERE user_id = NEW.follower_id;
  
  INSERT INTO notifications (
    user_id, 
    type, 
    title, 
    message, 
    action_url
  ) VALUES (
    NEW.following_id,
    'new_follower',
    'New Follower',
    COALESCE(follower_name, 'Someone') || ' started following you',
    '/profile'
  );
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_new_follower ON user_follows;
CREATE TRIGGER trigger_notify_new_follower
AFTER INSERT ON user_follows
FOR EACH ROW
EXECUTE FUNCTION notify_new_follower();

-- Notify on new message
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
DECLARE
  recipient_id UUID;
  sender_name TEXT;
BEGIN
  SELECT 
    CASE 
      WHEN participant_1_id = NEW.sender_id THEN participant_2_id
      ELSE participant_1_id
    END INTO recipient_id
  FROM conversations
  WHERE id = NEW.conversation_id;

  SELECT display_name INTO sender_name
  FROM profiles
  WHERE user_id = NEW.sender_id;

  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    action_url
  ) VALUES (
    recipient_id,
    'new_message',
    'New Message',
    sender_name || ': ' || LEFT(NEW.content, 50) || CASE WHEN LENGTH(NEW.content) > 50 THEN '...' ELSE '' END,
    '/messages?conversation=' || NEW.conversation_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_new_message ON messages;
CREATE TRIGGER trigger_notify_new_message
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION notify_new_message();

-- =============================================
-- PART 9: INITIAL DATA & SETUP
-- =============================================

-- Create token records for all existing users
INSERT INTO user_tokens (user_id, balance, lifetime_earned, lifetime_spent)
SELECT 
  p.user_id,
  0, 0, 0
FROM profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM user_tokens ut WHERE ut.user_id = p.user_id
)
ON CONFLICT (user_id) DO NOTHING;

-- Refresh materialized views
SELECT refresh_leaderboard();
SELECT refresh_trending_events();

-- =============================================
-- SETUP COMPLETE
-- =============================================

SELECT '✅ Database setup complete! All tables, functions, and triggers created.' AS status;
SELECT 'Next steps: Create your first user account in the app!' AS next_step;
