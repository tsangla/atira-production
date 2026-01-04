'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface FollowButtonProps {
  targetUserId: string;
  targetUsername?: string;
}

export default function FollowButton({ targetUserId, targetUsername }: FollowButtonProps) {
  const { user } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);

  useEffect(() => {
    if (user) {
      checkFollowStatus();
      fetchFollowerCount();
    }
  }, [user, targetUserId]);

  const checkFollowStatus = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_follows')
      .select('id')
      .eq('follower_id', user.id)
      .eq('following_id', targetUserId)
      .single();

    setIsFollowing(!!data);
  };

  const fetchFollowerCount = async () => {
    const { data, error } = await supabase.rpc('get_follower_count', {
      p_user_id: targetUserId,
    });

    if (!error && data !== null) {
      setFollowerCount(data);
    }
  };

  const handleFollow = async () => {
    if (!user) {
      alert('Please log in to follow users');
      return;
    }

    setLoading(true);

    try {
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('user_follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', targetUserId);

        if (error) throw error;
        setIsFollowing(false);
        setFollowerCount((prev) => prev - 1);
      } else {
        // Follow
        const { error } = await supabase
          .from('user_follows')
          .insert({
            follower_id: user.id,
            following_id: targetUserId,
          });

        if (error) throw error;
        setIsFollowing(true);
        setFollowerCount((prev) => prev + 1);
      }
    } catch (error) {
      console.error('Follow error:', error);
      alert('Failed to update follow status');
    } finally {
      setLoading(false);
    }
  };

  if (!user || user.id === targetUserId) {
    return (
      <div style={{ fontSize: '0.9rem', color: '#6b7280' }}>
        {followerCount} {followerCount === 1 ? 'follower' : 'followers'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <button
        onClick={handleFollow}
        disabled={loading}
        style={{
          padding: '0.5rem 1.25rem',
          background: isFollowing ? 'white' : '#667eea',
          color: isFollowing ? '#667eea' : 'white',
          border: isFollowing ? '2px solid #667eea' : 'none',
          borderRadius: '6px',
          fontWeight: '600',
          cursor: loading ? 'not-allowed' : 'pointer',
          opacity: loading ? 0.6 : 1,
          transition: 'all 0.2s',
        }}
      >
        {loading ? '...' : isFollowing ? 'Following' : '+ Follow'}
      </button>
      <div style={{ fontSize: '0.9rem', color: '#6b7280' }}>
        {followerCount} {followerCount === 1 ? 'follower' : 'followers'}
      </div>
    </div>
  );
}
