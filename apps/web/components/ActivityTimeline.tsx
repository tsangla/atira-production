'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Activity {
  activity_type: string;
  activity_id: string;
  description: string;
  created_at: string;
  related_event_id: string | null;
}

interface ActivityTimelineProps {
  userId: string;
  limit?: number;
}

export default function ActivityTimeline({ userId, limit = 20 }: ActivityTimelineProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [userId]);

  const fetchActivities = async () => {
    const { data, error } = await supabase
      .from('user_activity_timeline')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (!error && data) {
      setActivities(data);
    }
    setLoading(false);
  };

  const getActivityIcon = (type: string) => {
    const icons: Record<string, string> = {
      post: '📝',
      comment: '💬',
      rsvp: '✅',
      event_hosted: '🎉',
    };
    return icons[type] || '📌';
  };

  const getActivityLabel = (type: string) => {
    const labels: Record<string, string> = {
      post: 'created a post',
      comment: 'commented',
      rsvp: 'RSVP\'d to',
      event_hosted: 'hosted an event',
    };
    return labels[type] || 'activity';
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

  if (loading) return <div>Loading activity...</div>;

  if (activities.length === 0) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
        No activity yet
      </div>
    );
  }

  return (
    <div>
      <h3 style={{ fontSize: '1.3rem', fontWeight: '600', marginBottom: '1rem' }}>
        Recent Activity
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {activities.map((activity) => (
          <div
            key={`${activity.activity_type}-${activity.activity_id}`}
            style={{
              display: 'flex',
              gap: '1rem',
              padding: '1rem',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
            }}
          >
            <div style={{ fontSize: '1.5rem' }}>{getActivityIcon(activity.activity_type)}</div>
            <div style={{ flex: 1 }}>
              <div style={{ marginBottom: '0.25rem' }}>
                <span style={{ fontWeight: '600' }}>{getActivityLabel(activity.activity_type)}</span>
              </div>
              <div style={{ fontSize: '0.9rem', color: '#6b7280', marginBottom: '0.5rem' }}>
                {activity.description.substring(0, 100)}
                {activity.description.length > 100 && '...'}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#9ca3af' }}>
                {formatDate(activity.created_at)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
