'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface TrendingEvent {
  id: string;
  title: string;
  category: string;
  event_date: string;
  like_count: number;
  rsvp_count: number;
  trending_score: number;
}

export default function TrendingEvents() {
  const [events, setEvents] = useState<TrendingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTrendingEvents();
  }, []);

  const fetchTrendingEvents = async () => {
    const { data, error } = await supabase
      .from('trending_events')
      .select('*')
      .limit(5);

    if (!error && data) {
      setEvents(data);
    }
    setLoading(false);
  };

  if (loading) return <div>Loading trending events...</div>;

  if (events.length === 0) {
    return (
      <div style={{ padding: '1rem', textAlign: 'center', color: '#6b7280' }}>
        No trending events yet
      </div>
    );
  }

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
        padding: '1.5rem',
        borderRadius: '12px',
        marginBottom: '1.5rem',
        color: 'white',
      }}
    >
      <h3 style={{ fontSize: '1.3rem', fontWeight: '700', marginBottom: '1rem' }}>
        🔥 Trending Events
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {events.map((event, index) => (
          <a
            key={event.id}
            href={`/events`}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '0.75rem',
              background: 'rgba(255,255,255,0.2)',
              borderRadius: '8px',
              textDecoration: 'none',
              color: 'white',
              transition: 'all 0.2s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  fontWeight: '700',
                  fontSize: '1.2rem',
                  opacity: 0.8,
                  minWidth: '30px',
                }}
              >
                #{index + 1}
              </div>
              <div>
                <div style={{ fontWeight: '600' }}>{event.title}</div>
                <div style={{ fontSize: '0.85rem', opacity: 0.9 }}>
                  {event.rsvp_count} going • {event.like_count} likes
                </div>
              </div>
            </div>
            <div style={{ fontSize: '1.5rem' }}>→</div>
          </a>
        ))}
      </div>
    </div>
  );
}
