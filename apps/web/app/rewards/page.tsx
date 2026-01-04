'use client';

import { useAuth } from '@/lib/auth/context';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

export default function TokensPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
      return;
    }
    if (user) {
      loadTokenData();
    }
  }, [user, loading, router]);

  const loadTokenData = async () => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Load user profile for token balance
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user!.id)
        .single();

      setProfile(profileData);

      // Load transaction history
      const { data: txData } = await supabase
        .from('token_transactions')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(20);

      setTransactions(txData || []);

      // Load leaderboard
      const { data: leaderData } = await supabase
        .from('profiles')
        .select('user_id, username, display_name, token_balance')
        .order('token_balance', { ascending: false })
        .limit(10);

      setLeaderboard(leaderData || []);

      console.log('✅ Token data loaded');
    } catch (err) {
      console.error('Failed to load token data:', err);
    } finally {
      setLoadingData(false);
    }
  };

  const getReasonEmoji = (reason: string) => {
    const emojis: any = {
      post_created: '📝',
      comment_created: '💬',
      event_rsvp: '🎉',
      event_attended: '✅',
      daily_login: '🌅',
      profile_completed: '👤',
      sponsor_click: '🏢',
      referral: '👥',
    };
    return emojis[reason] || '🪙';
  };

  if (loading || !user) {
    return <div style={styles.loading}>Loading...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => router.push('/')} style={styles.backBtn}>← Back</button>
        <h1 style={styles.title}>🪙 Token System</h1>
      </div>

      {loadingData ? (
        <div style={styles.loadingText}>Loading token data...</div>
      ) : (
        <div style={styles.grid}>
          {/* Left Column */}
          <div style={styles.leftCol}>
            {/* Balance Card */}
            <div style={styles.balanceCard}>
              <div style={styles.balanceIcon}>🪙</div>
              <div style={styles.balanceLabel}>Your Balance</div>
              <div style={styles.balanceValue}>{profile?.token_balance || 0}</div>
              <div style={styles.balanceSubtext}>Tokens</div>
            </div>

            {/* Earn Tokens Info */}
            <div style={styles.infoCard}>
              <h3 style={styles.infoTitle}>Earn Tokens By:</h3>
              <div style={styles.rewardsList}>
                <div style={styles.reward}>
                  <span>📝 Creating a post</span>
                  <span style={styles.rewardAmount}>+10</span>
                </div>
                <div style={styles.reward}>
                  <span>💬 Adding a comment</span>
                  <span style={styles.rewardAmount}>+5</span>
                </div>
                <div style={styles.reward}>
                  <span>🎉 Event RSVP</span>
                  <span style={styles.rewardAmount}>+15</span>
                </div>
                <div style={styles.reward}>
                  <span>🌅 Daily login</span>
                  <span style={styles.rewardAmount}>+3</span>
                </div>
                <div style={styles.reward}>
                  <span>👤 Complete profile</span>
                  <span style={styles.rewardAmount}>+50</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div style={styles.rightCol}>
            {/* Transaction History */}
            <div style={styles.historyCard}>
              <h3 style={styles.historyTitle}>Transaction History</h3>
              {transactions.length === 0 ? (
                <div style={styles.empty}>No transactions yet</div>
              ) : (
                <div style={styles.txList}>
                  {transactions.map((tx) => (
                    <div key={tx.id} style={styles.tx}>
                      <div style={styles.txLeft}>
                        <div style={styles.txEmoji}>{getReasonEmoji(tx.reason)}</div>
                        <div>
                          <div style={styles.txReason}>
                            {tx.description || tx.reason.replace(/_/g, ' ')}
                          </div>
                          <div style={styles.txTime}>
                            {new Date(tx.created_at).toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <div style={{
                        ...styles.txAmount,
                        color: tx.amount > 0 ? '#48bb78' : '#f56565',
                      }}>
                        {tx.amount > 0 ? '+' : ''}{tx.amount}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Leaderboard */}
            <div style={styles.leaderboardCard}>
              <h3 style={styles.leaderboardTitle}>🏆 Top Token Earners</h3>
              {leaderboard.map((entry, index) => (
                <div key={entry.user_id} style={styles.leaderItem}>
                  <div style={styles.leaderRank}>
                    {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`}
                  </div>
                  <div style={styles.leaderName}>
                    {entry.display_name || entry.username || 'User'}
                  </div>
                  <div style={styles.leaderTokens}>
                    🪙 {entry.token_balance}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: '#f5f5f5',
    padding: '20px',
  } as React.CSSProperties,
  loading: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    fontSize: '24px',
    color: '#666',
  } as React.CSSProperties,
  header: {
    maxWidth: '1400px',
    margin: '0 auto 24px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  } as React.CSSProperties,
  backBtn: {
    padding: '10px 20px',
    background: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: '600',
  } as React.CSSProperties,
  title: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#333',
  } as React.CSSProperties,
  loadingText: {
    textAlign: 'center' as const,
    padding: '40px',
    color: '#666',
  } as React.CSSProperties,
  grid: {
    maxWidth: '1400px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: '400px 1fr',
    gap: '20px',
  } as React.CSSProperties,
  leftCol: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
  },
  rightCol: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
  },
  balanceCard: {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    borderRadius: '12px',
    padding: '40px',
    textAlign: 'center' as const,
    color: '#fff',
    boxShadow: '0 4px 12px rgba(102, 126, 234, 0.3)',
  } as React.CSSProperties,
  balanceIcon: {
    fontSize: '64px',
    marginBottom: '16px',
  } as React.CSSProperties,
  balanceLabel: {
    fontSize: '14px',
    opacity: 0.9,
    marginBottom: '8px',
  } as React.CSSProperties,
  balanceValue: {
    fontSize: '56px',
    fontWeight: 'bold',
    marginBottom: '4px',
  } as React.CSSProperties,
  balanceSubtext: {
    fontSize: '16px',
    opacity: 0.9,
  } as React.CSSProperties,
  infoCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
  } as React.CSSProperties,
  infoTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#333',
  } as React.CSSProperties,
  rewardsList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
  },
  reward: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    background: '#f7fafc',
    borderRadius: '8px',
  } as React.CSSProperties,
  rewardAmount: {
    fontWeight: 'bold',
    color: '#48bb78',
    fontSize: '16px',
  } as React.CSSProperties,
  historyCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
  } as React.CSSProperties,
  historyTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#333',
  } as React.CSSProperties,
  empty: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '40px 20px',
  } as React.CSSProperties,
  txList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
  },
  tx: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px',
    background: '#f7fafc',
    borderRadius: '8px',
  } as React.CSSProperties,
  txLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  } as React.CSSProperties,
  txEmoji: {
    fontSize: '24px',
  } as React.CSSProperties,
  txReason: {
    fontWeight: '600',
    color: '#333',
    textTransform: 'capitalize' as const,
  } as React.CSSProperties,
  txTime: {
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  txAmount: {
    fontSize: '20px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  leaderboardCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
  } as React.CSSProperties,
  leaderboardTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#333',
  } as React.CSSProperties,
  leaderItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    background: '#f7fafc',
    borderRadius: '8px',
    marginBottom: '8px',
  } as React.CSSProperties,
  leaderRank: {
    fontSize: '20px',
    minWidth: '40px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  leaderName: {
    flex: 1,
    fontWeight: '600',
    color: '#333',
  } as React.CSSProperties,
  leaderTokens: {
    fontWeight: 'bold',
    color: '#667eea',
  } as React.CSSProperties,
};
