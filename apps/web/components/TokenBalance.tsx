'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function TokenBalance() {
  const { user } = useAuth();
  const [balance, setBalance] = useState<number>(0);

  useEffect(() => {
    if (user) {
      fetchBalance();
      
      // Real-time subscription to balance changes
      const channel = supabase
        .channel('token_balance')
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

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  const fetchBalance = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_tokens')
      .select('balance')
      .eq('user_id', user.id)
      .single();

    setBalance(data?.balance || 0);
  };

  if (!user) return null;

  return (
    <a
      href="/tokens"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0.5rem 1rem',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        color: 'white',
        textDecoration: 'none',
        borderRadius: '20px',
        fontWeight: '600',
        fontSize: '0.9rem',
        transition: 'transform 0.2s',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
    >
      <span>🪙</span>
      <span>{balance.toLocaleString()}</span>
    </a>
  );
}
