'use client';

import { useAuth } from '@/lib/auth/context';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

export default function SponsorsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [sponsors, setSponsors] = useState<any[]>([]);
  const [loadingSponsors, setLoadingSponsors] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
      return;
    }
    if (user) {
      loadSponsors();
    }
  }, [user, loading, router]);

  const loadSponsors = async () => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('sponsors')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      console.log('✅ Sponsors loaded:', data?.length);
      setSponsors(data || []);
    } catch (err) {
      console.error('Failed to load sponsors:', err);
    } finally {
      setLoadingSponsors(false);
    }
  };

  const handleSponsorClick = async (sponsor: any) => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Track click
      await supabase
        .from('sponsors')
        .update({ clicks_count: sponsor.clicks_count + 1 })
        .eq('id', sponsor.id);

      // Open website
      if (sponsor.website_url) {
        window.open(sponsor.website_url, '_blank');
      }
    } catch (err) {
      console.error('Failed to track click:', err);
    }
  };

  if (loading || !user) {
    return <div style={styles.loading}>Loading...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => router.push('/')} style={styles.backBtn}>← Back</button>
        <h1 style={styles.title}>🏢 Our Sponsors</h1>
      </div>

      {loadingSponsors ? (
        <div style={styles.loadingText}>Loading sponsors...</div>
      ) : sponsors.length === 0 ? (
        <div style={styles.empty}>No sponsors yet. Be the first to support the community!</div>
      ) : (
        <div style={styles.grid}>
          {sponsors.map((sponsor) => (
            <div key={sponsor.id} style={styles.card}>
              {sponsor.logo_url && (
                <img
                  src={sponsor.logo_url}
                  alt={sponsor.name}
                  style={styles.logo}
                />
              )}
              <div style={styles.content}>
                <h3 style={styles.name}>{sponsor.name}</h3>
                <p style={styles.description}>{sponsor.description}</p>
                
                <div style={styles.stats}>
                  <div style={styles.stat}>
                    <div style={styles.statValue}>{sponsor.views_count}</div>
                    <div style={styles.statLabel}>Views</div>
                  </div>
                  <div style={styles.stat}>
                    <div style={styles.statValue}>{sponsor.clicks_count}</div>
                    <div style={styles.statLabel}>Clicks</div>
                  </div>
                  <div style={styles.stat}>
                    <div style={styles.statValue}>
                      {sponsor.views_count > 0 
                        ? ((sponsor.clicks_count / sponsor.views_count) * 100).toFixed(1)
                        : '0'}%
                    </div>
                    <div style={styles.statLabel}>CTR</div>
                  </div>
                </div>

                {sponsor.website_url && (
                  <button
                    onClick={() => handleSponsorClick(sponsor)}
                    style={styles.visitBtn}
                  >
                    🔗 Visit Website
                  </button>
                )}
              </div>
            </div>
          ))}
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
    maxWidth: '1200px',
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
  empty: {
    textAlign: 'center' as const,
    padding: '60px 20px',
    background: '#fff',
    borderRadius: '12px',
    maxWidth: '800px',
    margin: '0 auto',
    color: '#999',
  } as React.CSSProperties,
  grid: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
    gap: '20px',
  } as React.CSSProperties,
  card: {
    background: '#fff',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    transition: 'transform 0.2s',
    cursor: 'pointer',
  } as React.CSSProperties,
  logo: {
    width: '100%',
    height: '200px',
    objectFit: 'cover' as const,
  } as React.CSSProperties,
  content: {
    padding: '20px',
  } as React.CSSProperties,
  name: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px',
  } as React.CSSProperties,
  description: {
    fontSize: '14px',
    color: '#666',
    lineHeight: '1.6',
    marginBottom: '16px',
  } as React.CSSProperties,
  stats: {
    display: 'flex',
    gap: '20px',
    marginBottom: '16px',
    paddingTop: '16px',
    borderTop: '1px solid #eee',
  } as React.CSSProperties,
  stat: {
    textAlign: 'center' as const,
  } as React.CSSProperties,
  statValue: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#667eea',
  } as React.CSSProperties,
  statLabel: {
    fontSize: '12px',
    color: '#999',
    textTransform: 'uppercase' as const,
  } as React.CSSProperties,
  visitBtn: {
    width: '100%',
    padding: '12px',
    background: '#667eea',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  } as React.CSSProperties,
};
