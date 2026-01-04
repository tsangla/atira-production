'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth/context';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Conversation {
  conversation_id: string;
  participant_1_id: string;
  participant_2_id: string;
  participant_1_name: string;
  participant_2_name: string;
  participant_1_username: string;
  participant_2_username: string;
  last_message_content: string | null;
  last_message_at: string;
}

interface Message {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  useEffect(() => {
    if (selectedConversation && user) {
      fetchMessages(selectedConversation);
      subscribeToMessages(selectedConversation);
    }
  }, [selectedConversation]);

  const fetchConversations = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('conversation_list_view')
      .select('*')
      .or(`participant_1_id.eq.${user.id},participant_2_id.eq.${user.id}`)
      .order('last_message_at', { ascending: false });

    if (!error && data) {
      setConversations(data);
      if (!selectedConversation && data.length > 0) {
        setSelectedConversation(data[0].conversation_id);
      }
    }
    setLoading(false);
  };

  const fetchMessages = async (conversationId: string) => {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (data) {
      setMessages(data);
      setTimeout(() => {
        const chatWindow = document.getElementById('chat-window');
        if (chatWindow) chatWindow.scrollTop = chatWindow.scrollHeight;
      }, 100);
    }
  };

  const subscribeToMessages = (conversationId: string) => {
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
          setTimeout(() => {
            const chatWindow = document.getElementById('chat-window');
            if (chatWindow) chatWindow.scrollTop = chatWindow.scrollHeight;
          }, 100);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendMessage = async () => {
    if (!user || !selectedConversation || !messageInput.trim() || sending) return;

    setSending(true);
    const { error } = await supabase.from('messages').insert({
      conversation_id: selectedConversation,
      sender_id: user.id,
      content: messageInput.trim(),
    });

    if (!error) {
      setMessageInput('');
      fetchConversations();
    } else {
      alert('Failed to send message');
    }
    setSending(false);
  };

  const getOtherParticipant = (conv: Conversation) => {
    if (user?.id === conv.participant_1_id) {
      return {
        name: conv.participant_2_name,
        username: conv.participant_2_username,
      };
    }
    return {
      name: conv.participant_1_name,
      username: conv.participant_1_username,
    };
  };

  if (!user) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Please log in to view messages</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <p>Loading conversations...</p>
      </div>
    );
  }

  const selectedConv = conversations.find((c) => c.conversation_id === selectedConversation);
  const otherUser = selectedConv ? getOtherParticipant(selectedConv) : null;

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 70px)', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Sidebar */}
      <div style={{ width: '350px', borderRight: '1px solid #e5e7eb', overflowY: 'auto', background: '#f9fafb' }}>
        <div style={{ padding: '1.5rem', borderBottom: '1px solid #e5e7eb', background: 'white' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: '700' }}>💬 Messages</h2>
        </div>

        {conversations.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: '#6b7280' }}>
            <p>No conversations yet</p>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>Create a test conversation below</p>
          </div>
        ) : (
          conversations.map((conv) => {
            const other = getOtherParticipant(conv);
            const isSelected = conv.conversation_id === selectedConversation;
            return (
              <div
                key={conv.conversation_id}
                onClick={() => setSelectedConversation(conv.conversation_id)}
                style={{
                  padding: '1rem',
                  borderBottom: '1px solid #e5e7eb',
                  cursor: 'pointer',
                  background: isSelected ? '#e0e7ff' : 'white',
                }}
              >
                <div style={{ fontWeight: '600' }}>{other.name}</div>
                <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>
                  {conv.last_message_content || 'No messages yet'}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Chat Window */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedConversation && otherUser ? (
          <>
            <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #e5e7eb', background: 'white' }}>
              <div style={{ fontWeight: '600', fontSize: '1.1rem' }}>{otherUser.name}</div>
              <div style={{ fontSize: '0.85rem', color: '#6b7280' }}>@{otherUser.username}</div>
            </div>

            <div id="chat-window" style={{ flex: 1, overflowY: 'auto', padding: '1.5rem', background: '#f9fafb' }}>
              {messages.map((msg) => {
                const isOwn = msg.sender_id === user.id;
                return (
                  <div key={msg.id} style={{ display: 'flex', justifyContent: isOwn ? 'flex-end' : 'flex-start', marginBottom: '1rem' }}>
                    <div
                      style={{
                        maxWidth: '70%',
                        padding: '0.75rem 1rem',
                        borderRadius: '12px',
                        background: isOwn ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'white',
                        color: isOwn ? 'white' : '#1f2937',
                        border: isOwn ? 'none' : '1px solid #e5e7eb',
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })}
            </div>

            <div style={{ padding: '1rem 1.5rem', borderTop: '1px solid #e5e7eb', background: 'white', display: 'flex', gap: '0.75rem' }}>
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') sendMessage();
                }}
                placeholder="Type a message..."
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                  fontSize: '0.95rem',
                }}
              />
              <button
                onClick={sendMessage}
                disabled={!messageInput.trim() || sending}
                style={{
                  padding: '0.75rem 1.5rem',
                  background: '#667eea',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: messageInput.trim() && !sending ? 'pointer' : 'not-allowed',
                  opacity: messageInput.trim() && !sending ? 1 : 0.5,
                }}
              >
                Send
              </button>
            </div>
          </>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#6b7280' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>💬</div>
              <p>No conversations yet. Create one using SQL below.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
