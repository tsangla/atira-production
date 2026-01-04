'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface TokenBalance {
  balance: number;
  lifetime_earned: number;
  lifetime_spent: number;
}

interface Transaction {
  id: string;
  amount: number;
  transaction_type: string;
  source: string;
  description: string;
  created_at: string;
}

interface LeaderboardEntry {
  user_id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  lifetime_earned: number;
  rank: number;
  badge_count: number;
  events_attended: number;
}

interface UserProfile {
  username: string;
  display_name: string;
  avatar_url: string | null;
}

export default function TokensPage() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<TokenBalance | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'wallet' | 'history' | 'leaderboard'>('wallet');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchTokenData();
      fetchProfile();
      fetchLeaderboard();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('profiles')
      .select('username, display_name, avatar_url')
      .eq('user_id', user.id)
      .single();

    setProfile(data);
  };

  const fetchTokenData = async () => {
    if (!user) return;

    // Fetch balance
    const { data: balanceData } = await supabase
      .from('user_tokens')
      .select('*')
      .eq('user_id', user.id)
      .single();

    setBalance(balanceData || { balance: 0, lifetime_earned: 0, lifetime_spent: 0 });

    // Fetch transactions
    const { data: transactionsData } = await supabase
      .from('token_transactions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    setTransactions(transactionsData || []);
    setLoading(false);
  };

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from('leaderboard_rankings')
      .select('*')
      .order('rank', { ascending: true })
      .limit(100);

    setLeaderboard(data || []);
  };

  const getSourceEmoji = (source: string) => {
    const map: Record<string, string> = {
      event_creation: '🎉',
      event_attendance: '✅',
      post: '📝',
      comment: '💬',
      reward_redemption: '🎁',
      manual: '⚙️',
    };
    return map[source] || '💰';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getAvatarDisplay = (avatarUrl: string | null, displayName: string) => {
    if (avatarUrl) {
      return (
        <img
          src={avatarUrl}
          alt={displayName}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: '50%',
          }}
        />
      );
    }
    // Default avatar with first letter of display name
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: '700',
          fontSize: '1.2rem',
        }}
      >
        {displayName.charAt(0).toUpperCase()}
      </div>
    );
  };

  if (!user) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Please log in to view your tokens.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Loading...</p>
      </div>
    );
  }

  const myRank = leaderboard.find((entry) => entry.user_id === user.id)?.rank || null;

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
        {/* User Avatar */}
        <div style={{ width: '60px', height: '60px' }}>
          {getAvatarDisplay(profile?.avatar_url || null, profile?.display_name || 'User')}
        </div>
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>🪙 Token Wallet</h1>
          <div style={{ color: '#6b7280', fontSize: '0.95rem' }}>
            {profile?.display_name} (@{profile?.username})
          </div>
        </div>
      </div>

      {/* Balance Card */}
      <div
        style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          padding: '2rem',
          borderRadius: '12px',
          marginBottom: '2rem',
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: '0.5rem' }}>
          Current Balance
        </div>
        <div style={{ fontSize: '3rem', fontWeight: 'bold', marginBottom: '1rem' }}>
          {balance?.balance.toLocaleString()} 🪙
        </div>
        <div style={{ display: 'flex', gap: '2rem', fontSize: '0.9rem' }}>
          <div>
            <div style={{ opacity: 0.8 }}>Lifetime Earned</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '600' }}>
              {balance?.lifetime_earned.toLocaleString()}
            </div>
          </div>
          <div>
            <div style={{ opacity: 0.8 }}>Lifetime Spent</div>
            <div style={{ fontSize: '1.2rem', fontWeight: '600' }}>
              {balance?.lifetime_spent.toLocaleString()}
            </div>
          </div>
          {myRank && (
            <div>
              <div style={{ opacity: 0.8 }}>Your Rank</div>
              <div style={{ fontSize: '1.2rem', fontWeight: '600' }}>#{myRank}</div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', borderBottom: '2px solid #e5e7eb' }}>
        {(['wallet', 'history', 'leaderboard'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid #667eea' : '2px solid transparent',
              color: activeTab === tab ? '#667eea' : '#6b7280',
              fontWeight: activeTab === tab ? '600' : '400',
              cursor: 'pointer',
              textTransform: 'capitalize',
              marginBottom: '-2px',
            }}
          >
            {tab === 'wallet' && '💰 Wallet'}
            {tab === 'history' && '📜 History'}
            {tab === 'leaderboard' && '🏆 Leaderboard'}
          </button>
        ))}
      </div>

      {/* Wallet Tab */}
      {activeTab === 'wallet' && (
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>💡 How to Earn Tokens</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
            {[
              { icon: '🎉', title: 'Create Event', tokens: '50 tokens' },
              { icon: '✅', title: 'Attend Event', tokens: '25-75 tokens' },
              { icon: '📝', title: 'Create Post', tokens: '10 tokens' },
              { icon: '💬', title: 'Post Comment', tokens: '5 tokens' },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  padding: '1.5rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{item.icon}</div>
                <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{item.title}</div>
                <div style={{ color: '#10b981', fontSize: '0.9rem' }}>{item.tokens}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '2rem' }}>
            <a
              href="/rewards"
              style={{
                display: 'inline-block',
                padding: '0.75rem 1.5rem',
                background: '#667eea',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '8px',
                fontWeight: '600',
              }}
            >
              🎁 View Rewards Catalog
            </a>
          </div>
        </div>
      )}

      {/* History Tab */}
      {activeTab === 'history' && (
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Transaction History</h2>
          {transactions.length === 0 ? (
            <p style={{ color: '#6b7280' }}>No transactions yet. Start earning tokens!</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>{getSourceEmoji(tx.source)}</span>
                    <div>
                      <div style={{ fontWeight: '600' }}>{tx.description}</div>
                      <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                        {formatDate(tx.created_at)}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontWeight: '700',
                      fontSize: '1.1rem',
                      color: tx.transaction_type === 'earn' ? '#10b981' : '#ef4444',
                    }}
                  >
                    {tx.transaction_type === 'earn' ? '+' : '-'}
                    {tx.amount}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Leaderboard Tab */}
      {activeTab === 'leaderboard' && (
        <div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>🏆 Top Token Earners</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {leaderboard.slice(0, 50).map((entry) => {
              const isCurrentUser = entry.user_id === user.id;
              return (
                <div
                  key={entry.user_id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '1rem',
                    border: isCurrentUser ? '2px solid #667eea' : '1px solid #e5e7eb',
                    borderRadius: '8px',
                    background: isCurrentUser ? '#f3f4f6' : 'white',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {/* Rank */}
                    <div
                      style={{
                        fontSize: '1.2rem',
                        fontWeight: '700',
                        width: '40px',
                        textAlign: 'center',
                        color: entry.rank <= 3 ? '#f59e0b' : '#6b7280',
                      }}
                    >
                      {entry.rank <= 3 ? ['🥇', '🥈', '🥉'][entry.rank - 1] : `#${entry.rank}`}
                    </div>
                    {/* Avatar */}
                    <div style={{ width: '50px', height: '50px' }}>
                      {getAvatarDisplay(entry.avatar_url, entry.display_name)}
                    </div>
                    {/* User Info */}
                    <div>
                      <div style={{ fontWeight: '600' }}>
                        {entry.display_name}
                        {isCurrentUser && (
                          <span style={{ marginLeft: '0.5rem', color: '#667eea', fontSize: '0.85rem' }}>
                            (You)
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                        @{entry.username} • {entry.events_attended} events • {entry.badge_count} badges
                      </div>
                    </div>
                  </div>
                  <div style={{ fontWeight: '700', fontSize: '1.1rem', color: '#667eea' }}>
                    {entry.lifetime_earned.toLocaleString()} 🪙
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
