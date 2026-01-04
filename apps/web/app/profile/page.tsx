'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@supabase/supabase-js';
import ActivityTimeline from '@/components/ActivityTimeline';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface ProfileData {
  user_id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
}

interface Stats {
  followerCount: number;
  followingCount: number;
  postsCount: number;
  eventsHosted: number;
  eventsAttended: number;
  tokenBalance: number;
  badgesCount: number;
}

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [stats, setStats] = useState<Stats>({
    followerCount: 0,
    followingCount: 0,
    postsCount: 0,
    eventsHosted: 0,
    eventsAttended: 0,
    tokenBalance: 0,
    badgesCount: 0,
  });
  const [badges, setBadges] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    display_name: '',
    bio: '',
  });

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchStats();
      fetchBadges();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (!error && data) {
      setProfile(data);
      setEditForm({
        display_name: data.display_name || '',
        bio: data.bio || '',
      });
    }
    setLoading(false);
  };

const startConversation = async (otherUserId: string) => {
  if (!user) return;

  try {
    const { data, error } = await supabase.rpc('get_or_create_conversation', {
      p_user_1_id: user.id,
      p_user_2_id: otherUserId,
    });

    if (!error && data) {
      window.location.href = `/messages?conversation=${data}`;
    } else {
      alert('Failed to start conversation');
    }
  } catch (error) {
    console.error('Error starting conversation:', error);
  }
};


  const fetchStats = async () => {
    if (!user) return;

    // Get follower/following counts
    const { data: followerData } = await supabase.rpc('get_follower_count', {
      p_user_id: user.id,
    });

    const { data: followingData } = await supabase.rpc('get_following_count', {
      p_user_id: user.id,
    });

    // Get posts count
    const { count: postsCount } = await supabase
      .from('posts')
      .select('*', { count: 'exact', head: true })
      .eq('author_id', user.id);

    // Get events hosted
    const { count: eventsHosted } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('host_id', user.id);

    // Get events attended
    const { count: eventsAttended } = await supabase
      .from('event_rsvps')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'going');

    // Get token balance
    const { data: tokenData } = await supabase
      .from('user_tokens')
      .select('balance')
      .eq('user_id', user.id)
      .single();

    // Get badges count
    const { count: badgesCount } = await supabase
      .from('user_badges')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id);

    setStats({
      followerCount: followerData || 0,
      followingCount: followingData || 0,
      postsCount: postsCount || 0,
      eventsHosted: eventsHosted || 0,
      eventsAttended: eventsAttended || 0,
      tokenBalance: tokenData?.balance || 0,
      badgesCount: badgesCount || 0,
    });
  };

  const fetchBadges = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_badges')
      .select(`
        id,
        earned_at,
        badges (
          name,
          description,
          icon,
          tier
        )
      `)
      .eq('user_id', user.id)
      .order('earned_at', { ascending: false });

    setBadges(data || []);
  };

  const handleUpdateProfile = async () => {
    if (!user || !profile) return;

    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: editForm.display_name,
        bio: editForm.bio,
      })
      .eq('user_id', user.id);

    if (!error) {
      setProfile({ ...profile, ...editForm });
      setEditing(false);
      alert('✅ Profile updated!');
    } else {
      alert('Failed to update profile');
    }
  };

  if (!user) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2>Please log in to view your profile</h2>
        <a href="/" style={{ color: '#667eea', textDecoration: 'underline' }}>
          Go to login
        </a>
      </div>
    );
  }

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading profile...</div>;
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '3rem 2rem',
          borderRadius: '12px',
          color: 'white',
          marginBottom: '2rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
          <div>
            <div
              style={{
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '3rem',
                marginBottom: '1rem',
              }}
            >
              👤
            </div>
            {editing ? (
              <div style={{ marginBottom: '1rem' }}>
                <input
                  type="text"
                  value={editForm.display_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, display_name: e.target.value })
                  }
                  style={{
                    padding: '0.5rem',
                    fontSize: '1.5rem',
                    fontWeight: '700',
                    marginBottom: '0.5rem',
                    width: '100%',
                    maxWidth: '400px',
                    borderRadius: '6px',
                    border: 'none',
                  }}
                  placeholder="Display Name"
                />
                <textarea
                  value={editForm.bio}
                  onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                  style={{
                    padding: '0.5rem',
                    fontSize: '1rem',
                    width: '100%',
                    maxWidth: '400px',
                    borderRadius: '6px',
                    border: 'none',
                    minHeight: '80px',
                  }}
                  placeholder="Bio"
                />
              </div>
            ) : (
              <>
                <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
                  {profile?.display_name}
                </h1>
                <div style={{ fontSize: '1.1rem', opacity: 0.9, marginBottom: '0.5rem' }}>
                  @{profile?.username}
                </div>
                {profile?.bio && (
                  <p style={{ fontSize: '1rem', opacity: 0.9, maxWidth: '600px' }}>
                    {profile.bio}
                  </p>
                )}
              </>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {editing ? (
              <>
                <button
                  onClick={handleUpdateProfile}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: 'white',
                    color: '#667eea',
                    border: 'none',
                    borderRadius: '6px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  ✅ Save
                </button>
                <button
                  onClick={() => setEditing(false)}
                  style={{
                    padding: '0.6rem 1.25rem',
                    background: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    border: '1px solid white',
                    borderRadius: '6px',
                    fontWeight: '600',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                onClick={() => setEditing(true)}
                style={{
                  padding: '0.6rem 1.25rem',
                  background: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  border: '1px solid white',
                  borderRadius: '6px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                ✏️ Edit Profile
              </button>
            )}
{/* Add this button next to Edit Profile */}
{user && user.id !== profileUserId && (
  <button
    onClick={() => startConversation(profileUserId)}
    style={{
      padding: '0.6rem 1.25rem',
      background: 'white',
      color: '#667eea',
      border: 'none',
      borderRadius: '6px',
      fontWeight: '600',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
    }}
  >
    💬 Message
  </button>
)}


          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '1rem',
          marginBottom: '2rem',
        }}
      >
        {[
          { label: 'Followers', value: stats.followerCount, icon: '👥' },
          { label: 'Following', value: stats.followingCount, icon: '🔗' },
          { label: 'Posts', value: stats.postsCount, icon: '📝' },
          { label: 'Events Hosted', value: stats.eventsHosted, icon: '🎉' },
          { label: 'Events Attended', value: stats.eventsAttended, icon: '✅' },
          { label: 'Tokens', value: stats.tokenBalance, icon: '🪙' },
          { label: 'Badges', value: stats.badgesCount, icon: '🏅' },
        ].map((stat) => (
          <div
            key={stat.label}
            style={{
              padding: '1.5rem',
              background: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{stat.icon}</div>
            <div style={{ fontSize: '1.8rem', fontWeight: '700', marginBottom: '0.25rem' }}>
              {stat.value.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.9rem', color: '#6b7280' }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Badges Section */}
      {badges.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>🏅 Earned Badges</h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
              gap: '1rem',
            }}
          >
            {badges.map((userBadge: any) => {
              const badge = userBadge.badges;
              return (
                <div
                  key={userBadge.id}
                  style={{
                    padding: '1.5rem',
                    border: '2px solid #fbbf24',
                    borderRadius: '8px',
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
                  }}
                >
                  <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>{badge.icon}</div>
                  <div style={{ fontWeight: '700', marginBottom: '0.25rem' }}>
                    {badge.name}
                  </div>
                  <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                    {badge.description}
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      color: '#9ca3af',
                      marginTop: '0.5rem',
                      textTransform: 'uppercase',
                    }}
                  >
                    {badge.tier}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Activity Timeline */}
      <ActivityTimeline userId={user.id} limit={20} />
    </div>
  );
}
