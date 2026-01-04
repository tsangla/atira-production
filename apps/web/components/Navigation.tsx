'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Navigation() {
  const { user, signOut } = useAuth();
  const [balance, setBalance] = useState<number>(0);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);

  useEffect(() => {
    if (user) {
      fetchBalance();
      fetchUnreadCount();
      fetchNotifications();

      // Real-time balance subscription
      const balanceChannel = supabase
        .channel('token_balance_nav')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'user_tokens',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            if (payload.new && 'balance' in payload.new) {
              setBalance((payload.new as any).balance);
            }
          }
        )
        .subscribe();

      // Real-time unread messages subscription
      const messagesChannel = supabase
        .channel('unread_messages_nav')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
          },
          () => {
            fetchUnreadCount();
          }
        )
        .subscribe();

      // Real-time notifications subscription
      const notificationsChannel = supabase
        .channel('notifications_nav')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          () => {
            fetchNotifications();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(balanceChannel);
        supabase.removeChannel(messagesChannel);
        supabase.removeChannel(notificationsChannel);
      };
    }
  }, [user]);

  const fetchBalance = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('user_tokens')
      .select('balance')
      .eq('user_id', user.id)
      .maybeSingle(); // ✅ Fixed: won't error if no row exists

    if (!error && data) {
      setBalance(data.balance);
    } else {
      setBalance(0); // Default to 0 if no record
    }
  };

  const fetchUnreadCount = async () => {
    if (!user) return;

    const { data } = await supabase.rpc('get_unread_message_count', {
      p_user_id: user.id,
    });

    setUnreadCount(data || 0);
  };

  const fetchNotifications = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    setNotifications(data || []);
    setUnreadNotifCount(data?.filter((n) => !n.read).length || 0);
  };

  const markNotificationAsRead = async (notificationId: string) => {
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);

    fetchNotifications();
  };

  const markAllNotificationsAsRead = async () => {
    if (!user) return;

    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', user.id)
      .eq('read', false);

    fetchNotifications();
  };

  const navLinks = [
    { href: '/', label: 'Home', icon: '🏠' },
    { href: '/events', label: 'Events', icon: '📅' },
    { href: '/feed', label: 'Feed', icon: '📰' },
    { href: '/messages', label: 'Messages', icon: '💬', badge: user ? unreadCount : null },
    { href: '/tokens', label: 'Tokens', icon: '🪙', badge: user ? balance : null },
    { href: '/rewards', label: 'Rewards', icon: '🎁' },
  ];

  return (
    <nav
      style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '1rem 2rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        position: 'sticky',
        top: 0,
        zIndex: 1000,
      }}
    >
      <div
        style={{
          maxWidth: '1400px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        {/* Logo */}
        <a
          href="/"
          style={{
            color: 'white',
            fontSize: '1.5rem',
            fontWeight: '700',
            textDecoration: 'none',
          }}
        >
          🎉 Atira
        </a>

        {/* Nav Links */}
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              style={{
                color: 'white',
                textDecoration: 'none',
                fontWeight: '500',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                transition: 'all 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                position: 'relative',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255,255,255,0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <span>{link.icon}</span>
              <span>{link.label}</span>
              {link.badge !== null && link.badge > 0 && (
                <span
                  style={{
                    background: '#fbbf24',
                    color: '#1f2937',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    padding: '0.125rem 0.5rem',
                    borderRadius: '999px',
                    minWidth: '20px',
                    textAlign: 'center',
                  }}
                >
                  {link.badge}
                </span>
              )}
            </a>
          ))}

          {/* Notifications Bell */}
          {user && (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowUserMenu(false);
                }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  padding: '0.5rem',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  fontSize: '1.25rem',
                  width: '40px',
                  height: '40px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                }}
              >
                🔔
                {unreadNotifCount > 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '-4px',
                      right: '-4px',
                      background: '#ef4444',
                      color: 'white',
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      padding: '0.125rem 0.4rem',
                      borderRadius: '999px',
                      minWidth: '18px',
                      textAlign: 'center',
                    }}
                  >
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div
                  style={{
                    position: 'absolute',
                    top: '110%',
                    right: 0,
                    background: 'white',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    minWidth: '320px',
                    maxWidth: '400px',
                    maxHeight: '500px',
                    overflowY: 'auto',
                    zIndex: 1001,
                  }}
                >
                  <div
                    style={{
                      padding: '1rem',
                      borderBottom: '1px solid #e5e7eb',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <h3 style={{ fontSize: '1rem', fontWeight: '600' }}>
                      Notifications
                    </h3>
                    {unreadNotifCount > 0 && (
                      <button
                        onClick={markAllNotificationsAsRead}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#667eea',
                          fontSize: '0.85rem',
                          cursor: 'pointer',
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div
                      style={{
                        padding: '2rem',
                        textAlign: 'center',
                        color: '#6b7280',
                      }}
                    >
                      No notifications yet
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <a
                        key={notif.id}
                        href={notif.action_url || '#'}
                        onClick={() => markNotificationAsRead(notif.id)}
                        style={{
                          display: 'block',
                          padding: '0.75rem 1rem',
                          borderBottom: '1px solid #e5e7eb',
                          textDecoration: 'none',
                          color: '#1f2937',
                          background: notif.read ? 'white' : '#f3f4f6',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#e5e7eb';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = notif.read
                            ? 'white'
                            : '#f3f4f6';
                        }}
                      >
                        <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>
                          {notif.title}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                          {notif.message}
                        </div>
                      </a>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* User Menu */}
          {user ? (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  setShowUserMenu(!showUserMenu);
                  setShowNotifications(false);
                }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: 'white',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500',
                }}
              >
                👤 Account
              </button>

              {showUserMenu && (
                <div
                  style={{
                    position: 'absolute',
                    top: '110%',
                    right: 0,
                    background: 'white',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                    minWidth: '200px',
                    zIndex: 1001,
                  }}
                >
                  <a
                    href="/profile"
                    style={{
                      display: 'block',
                      padding: '0.75rem 1rem',
                      color: '#1f2937',
                      textDecoration: 'none',
                      borderBottom: '1px solid #e5e7eb',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#f3f4f6';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'white';
                    }}
                  >
                    👤 My Profile
                  </a>
                  <button
                    onClick={signOut}
                    style={{
                      width: '100%',
                      padding: '0.75rem 1rem',
                      background: 'none',
                      border: 'none',
                      color: '#ef4444',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontWeight: '500',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = '#f3f4f6';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'white';
                    }}
                  >
                    🚪 Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <a
              href="/"
              style={{
                background: 'white',
                color: '#667eea',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                textDecoration: 'none',
                fontWeight: '600',
              }}
            >
              Login
            </a>
          )}
        </div>
      </div>
    </nav>
  );
}
