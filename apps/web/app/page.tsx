'use client';

import { useAuth } from '@/lib/auth/context';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import NotificationCenter from '@/components/NotificationCenter';
import TokenBalance from '@/components/TokenBalance';

export default function Home() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const router = useRouter();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authData, setAuthData] = useState({
    email: '',
    password: '',
    username: '',
  });
  const [authLoading, setAuthLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);

    try {
      if (authMode === 'signin') {
        await signIn(authData.email, authData.password);
      } else {
        await signUp(authData.email, authData.password, authData.username);
      }
      setShowAuthModal(false);
      setAuthData({ email: '', password: '', username: '' });
    } catch (error) {
      console.error('Auth error:', error);
    } finally {
      setAuthLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.loader}>🌱</div>
        <p>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={styles.landingContainer}>
        <div style={styles.landingContent}>
          <h1 style={styles.landingTitle}>🌱 Welcome to atira</h1>
          <p style={styles.landingSubtitle}>
            Join local events, make an impact, and earn rewards
          </p>
          <div style={styles.landingButtons}>
            <button
              onClick={() => {
                setAuthMode('signup');
                setShowAuthModal(true);
              }}
              style={styles.primaryBtn}
            >
              Sign Up
            </button>
            <button
              onClick={() => {
                setAuthMode('signin');
                setShowAuthModal(true);
              }}
              style={styles.secondaryBtn}
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Auth Modal */}
        {showAuthModal && (
          <div style={styles.modalOverlay} onClick={() => setShowAuthModal(false)}>
            <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <h2 style={styles.modalTitle}>
                  {authMode === 'signin' ? 'Sign In' : 'Create Account'}
                </h2>
                <button onClick={() => setShowAuthModal(false)} style={styles.closeBtn}>
                  ✕
                </button>
              </div>

              <form onSubmit={handleAuth} style={styles.authForm}>
                {authMode === 'signup' && (
                  <div style={styles.formGroup}>
                    <label style={styles.label}>Username</label>
                    <input
                      type="text"
                      required
                      value={authData.username}
                      onChange={(e) =>
                        setAuthData({ ...authData, username: e.target.value })
                      }
                      style={styles.input}
                      placeholder="johndoe"
                    />
                  </div>
                )}

                <div style={styles.formGroup}>
                  <label style={styles.label}>Email</label>
                  <input
                    type="email"
                    required
                    value={authData.email}
                    onChange={(e) => setAuthData({ ...authData, email: e.target.value })}
                    style={styles.input}
                    placeholder="you@example.com"
                  />
                </div>

                <div style={styles.formGroup}>
                  <label style={styles.label}>Password</label>
                  <input
                    type="password"
                    required
                    value={authData.password}
                    onChange={(e) =>
                      setAuthData({ ...authData, password: e.target.value })
                    }
                    style={styles.input}
                    placeholder="••••••••"
                  />
                </div>

                <button type="submit" disabled={authLoading} style={styles.submitBtn}>
                  {authLoading
                    ? 'Please wait...'
                    : authMode === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
                </button>

                <p style={styles.switchMode}>
                  {authMode === 'signin' ? (
                    <>
                      Don't have an account?{' '}
                      <button
                        type="button"
                        onClick={() => setAuthMode('signup')}
                        style={styles.linkBtn}
                      >
                        Sign Up
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{' '}
                      <button
                        type="button"
                        onClick={() => setAuthMode('signin')}
                        style={styles.linkBtn}
                      >
                        Sign In
                      </button>
                    </>
                  )}
                </p>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div style={styles.dashboard}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.headerContent}>
          <h1 style={styles.logo}>🌱 atira</h1>
          <div style={styles.headerRight}>
            {user && <NotificationCenter userId={user.id} />}
            <div style={styles.userMenu}>
              <span style={styles.userName}>{user.email}</span>
              <button onClick={signOut} style={styles.signOutBtn}>
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main style={styles.main}>
        <div style={styles.welcomeSection}>
          <h2 style={styles.welcomeTitle}>Welcome back! 👋</h2>
          <p style={styles.welcomeSubtitle}>
            Ready to make a difference in your community?
          </p>
        </div>

        {/* Quick Actions */}
        <div style={styles.quickActions}>
          <button
            onClick={() => router.push('/events')}
            style={{ ...styles.actionCard, ...styles.actionCardPrimary }}
          >
            <div style={styles.actionIcon}>🌱</div>
            <h3 style={styles.actionTitle}>Browse Events</h3>
            <p style={styles.actionDesc}>Find local events and make an impact</p>
          </button>

          <button
            onClick={() => router.push('/feed')}
            style={{ ...styles.actionCard, ...styles.actionCardSecondary }}
          >
            <div style={styles.actionIcon}>📰</div>
            <h3 style={styles.actionTitle}>Community Feed</h3>
            <p style={styles.actionDesc}>See what's happening in your area</p>
          </button>

          <button
            onClick={() => router.push('/profile')}
            style={{ ...styles.actionCard, ...styles.actionCardTertiary }}
          >
            <div style={styles.actionIcon}>👤</div>
            <h3 style={styles.actionTitle}>Your Profile</h3>
            <p style={styles.actionDesc}>View your events and activity</p>
          </button>

          <button
            onClick={() => router.push('/tokens')}
            style={{ ...styles.actionCard, ...styles.actionCardGold }}
          >
            <div style={styles.actionIcon}>🪙</div>
            <h3 style={styles.actionTitle}>Your Tokens</h3>
            <p style={styles.actionDesc}>Check your rewards and leaderboard</p>
          </button>
        </div>

        {/* Stats Section */}
        <div style={styles.statsSection}>
          <div style={styles.statCard}>
            <div style={styles.statIcon}>🎯</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>0</div>
              <div style={styles.statLabel}>Events Attended</div>
            </div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statIcon}>🪙</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>0</div>
              <div style={styles.statLabel}>Tokens Earned</div>
            </div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statIcon}>⭐</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>0</div>
              <div style={styles.statLabel}>Impact Points</div>
            </div>
          </div>

          <div style={styles.statCard}>
            <div style={styles.statIcon}>🏆</div>
            <div style={styles.statContent}>
              <div style={styles.statValue}>-</div>
              <div style={styles.statLabel}>Rank</div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

const styles = {
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(to bottom, #f0fdf4, #ffffff)',
  },
  loader: {
    fontSize: '64px',
    animation: 'pulse 2s infinite',
  },
  landingContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(to bottom, #f0fdf4, #ffffff)',
    padding: '20px',
  },
  landingContent: {
    textAlign: 'center' as const,
    maxWidth: '600px',
  },
  landingTitle: {
    fontSize: '48px',
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: '16px',
  },
  landingSubtitle: {
    fontSize: '20px',
    color: '#666',
    marginBottom: '32px',
  },
  landingButtons: {
    display: 'flex',
    gap: '16px',
    justifyContent: 'center',
  },
  primaryBtn: {
    padding: '14px 32px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '18px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'transform 0.2s',
  },
  secondaryBtn: {
    padding: '14px 32px',
    background: '#fff',
    color: '#10b981',
    border: '2px solid #10b981',
    borderRadius: '8px',
    fontSize: '18px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'transform 0.2s',
  },
  modalOverlay: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalContent: {
    background: '#fff',
    borderRadius: '16px',
    maxWidth: '450px',
    width: '90%',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '24px',
    borderBottom: '2px solid #f0f0f0',
  },
  modalTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    margin: 0,
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '28px',
    cursor: 'pointer',
    color: '#999',
  },
  authForm: {
    padding: '24px',
  },
  formGroup: {
    marginBottom: '20px',
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '8px',
  },
  input: {
    width: '100%',
    padding: '12px',
    border: '2px solid #e5e5e5',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box' as const,
  },
  submitBtn: {
    width: '100%',
    padding: '14px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginBottom: '16px',
  },
  switchMode: {
    textAlign: 'center' as const,
    fontSize: '14px',
    color: '#666',
  },
  linkBtn: {
    background: 'none',
    border: 'none',
    color: '#10b981',
    fontWeight: '600',
    cursor: 'pointer',
    textDecoration: 'underline',
  },
  dashboard: {
    minHeight: '100vh',
    background: '#f5f5f5',
  },
  header: {
    background: '#fff',
    borderBottom: '2px solid #e5e5e5',
    padding: '16px 0',
    position: 'sticky' as const,
    top: 0,
    zIndex: 100,
  },
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#10b981',
    margin: 0,
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
  },
  userMenu: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  userName: {
    fontSize: '14px',
    color: '#666',
  },
  signOutBtn: {
    padding: '8px 16px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    color: '#666',
  },
  main: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '40px 20px',
  },
  welcomeSection: {
    marginBottom: '40px',
  },
  welcomeTitle: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px',
  },
  welcomeSubtitle: {
    fontSize: '18px',
    color: '#666',
  },
  quickActions: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
    gap: '20px',
    marginBottom: '40px',
  },
  actionCard: {
    background: '#fff',
    border: 'none',
    borderRadius: '12px',
    padding: '24px',
    textAlign: 'left' as const,
    cursor: 'pointer',
    transition: 'transform 0.2s, box-shadow 0.2s',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  actionCardPrimary: {
    borderLeft: '4px solid #10b981',
  },
  actionCardSecondary: {
    borderLeft: '4px solid #3b82f6',
  },
  actionCardTertiary: {
    borderLeft: '4px solid #8b5cf6',
  },
  actionCardGold: {
    borderLeft: '4px solid #f59e0b',
  },
  actionIcon: {
    fontSize: '40px',
    marginBottom: '12px',
  },
  actionTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px',
  },
  actionDesc: {
    fontSize: '14px',
    color: '#666',
    lineHeight: '1.5',
  },
  statsSection: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
  },
  statCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  },
  statIcon: {
    fontSize: '36px',
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: '32px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '4px',
  },
  statLabel: {
    fontSize: '14px',
    color: '#666',
  },
};
