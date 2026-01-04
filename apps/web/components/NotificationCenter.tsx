'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';

interface NotificationCenterProps {
  userId: string;
}

export default function NotificationCenter({ userId }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    loadNotifications();
    
    // Set up real-time subscription
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          console.log('New notification:', payload);
          setNotifications(prev => [payload.new, ...prev]);
          setUnreadCount(prev => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      setNotifications(data || []);
      setUnreadCount(data?.filter(n => !n.read).length || 0);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications(prev =>
        prev.map(n => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', userId)
        .eq('read', false);

      if (error) throw error;

      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleNotificationClick = (notification: any) => {
    markAsRead(notification.id);
    if (notification.action_url) {
      router.push(notification.action_url);
    }
    setIsOpen(false);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'event_reminder':
        return '⏰';
      case 'rsvp_confirmation':
        return '✓';
      case 'new_event':
        return '🌱';
      case 'event_shared':
        return '📤';
      case 'new_rsvp':
        return '👥';
      case 'comment_reply':
        return '💬';
      case 'event_update':
        return '📢';
      default:
        return '🔔';
    }
  };

  const formatTime = (date: string) => {
    const now = new Date();
    const notifDate = new Date(date);
    const diffMs = now.getTime() - notifDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return notifDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div style={styles.container}>
      {/* Notification Bell */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={styles.bellButton}
      >
        🔔
        {unreadCount > 0 && (
          <span style={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {/* Notification Dropdown */}
      {isOpen && (
        <>
          <div style={styles.overlay} onClick={() => setIsOpen(false)} />
          <div style={styles.dropdown}>
            <div style={styles.header}>
              <h3 style={styles.title}>Notifications</h3>
              {unreadCount > 0 && (
                <button onClick={markAllAsRead} style={styles.markAllBtn}>
                  Mark all read
                </button>
              )}
            </div>

            <div style={styles.list}>
              {loading ? (
                <div style={styles.loading}>Loading...</div>
              ) : notifications.length === 0 ? (
                <div style={styles.empty}>
                  <div style={{ fontSize: '48px', marginBottom: '8px' }}>🔔</div>
                  <div>No notifications yet</div>
                </div>
              ) : (
                notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    style={{
                      ...styles.notificationItem,
                      ...(notification.read ? {} : styles.notificationItemUnread),
                    }}
                  >
                    <div style={styles.notificationIcon}>
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div style={styles.notificationContent}>
                      <div style={styles.notificationTitle}>{notification.title}</div>
                      <div style={styles.notificationMessage}>{notification.message}</div>
                      <div style={styles.notificationTime}>
                        {formatTime(notification.created_at)}
                      </div>
                    </div>
                    {!notification.read && <div style={styles.unreadDot} />}
                  </div>
                ))
              )}
            </div>

            {notifications.length > 0 && (
              <div style={styles.footer}>
                <button
                  onClick={() => {
                    setIsOpen(false);
                    router.push('/notifications');
                  }}
                  style={styles.viewAllBtn}
                >
                  View All Notifications
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const styles = {
  container: {
    position: 'relative' as const,
  },
  bellButton: {
    position: 'relative' as const,
    padding: '10px',
    background: '#fff',
    border: '2px solid #e5e5e5',
    borderRadius: '50%',
    cursor: 'pointer',
    fontSize: '24px',
    width: '48px',
    height: '48px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
  } as React.CSSProperties,
  badge: {
    position: 'absolute' as const,
    top: '-4px',
    right: '-4px',
    background: '#ef4444',
    color: '#fff',
    borderRadius: '12px',
    padding: '2px 6px',
    fontSize: '11px',
    fontWeight: 'bold',
    minWidth: '20px',
    textAlign: 'center' as const,
  } as React.CSSProperties,
  overlay: {
    position: 'fixed' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'transparent',
    zIndex: 999,
  } as React.CSSProperties,
  dropdown: {
    position: 'absolute' as const,
    top: '60px',
    right: 0,
    width: '400px',
    maxWidth: '90vw',
    background: '#fff',
    borderRadius: '12px',
    boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
    zIndex: 1000,
    maxHeight: '600px',
    display: 'flex',
    flexDirection: 'column' as const,
  } as React.CSSProperties,
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '2px solid #f0f0f0',
  } as React.CSSProperties,
  title: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    margin: 0,
  } as React.CSSProperties,
  markAllBtn: {
    background: 'none',
    border: 'none',
    color: '#10b981',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  } as React.CSSProperties,
  list: {
    flex: 1,
    overflow: 'auto',
  } as React.CSSProperties,
  loading: {
    textAlign: 'center' as const,
    padding: '40px',
    color: '#999',
  } as React.CSSProperties,
  empty: {
    textAlign: 'center' as const,
    padding: '60px 20px',
    color: '#999',
  } as React.CSSProperties,
  notificationItem: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '16px 20px',
    borderBottom: '1px solid #f0f0f0',
    cursor: 'pointer',
    transition: 'background 0.2s',
    position: 'relative' as const,
  } as React.CSSProperties,
  notificationItemUnread: {
    background: '#f0fdf4',
  } as React.CSSProperties,
  notificationIcon: {
    fontSize: '24px',
    flexShrink: 0,
  } as React.CSSProperties,
  notificationContent: {
    flex: 1,
    minWidth: 0,
  } as React.CSSProperties,
  notificationTitle: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '4px',
  } as React.CSSProperties,
  notificationMessage: {
    fontSize: '13px',
    color: '#666',
    lineHeight: '1.4',
    marginBottom: '4px',
  } as React.CSSProperties,
  notificationTime: {
    fontSize: '11px',
    color: '#999',
  } as React.CSSProperties,
  unreadDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: '#10b981',
    flexShrink: 0,
    marginTop: '4px',
  } as React.CSSProperties,
  footer: {
    padding: '12px 20px',
    borderTop: '2px solid #f0f0f0',
  } as React.CSSProperties,
  viewAllBtn: {
    width: '100%',
    padding: '10px',
    background: '#f9fafb',
    border: 'none',
    borderRadius: '8px',
    color: '#10b981',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  } as React.CSSProperties,
};
