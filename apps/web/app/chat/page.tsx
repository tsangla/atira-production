'use client';

import { useAuth } from '@/lib/auth/context';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

export default function ChatPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConvo, setSelectedConvo] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    if (!user) return;
    
    try {
      console.log('=== Loading Conversations ===');
      console.log('User ID:', user.id);
      
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Get conversation IDs where user is a participant
      console.log('Querying conversation_participants...');
      const { data: participantData, error: partError } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', user.id);

      if (partError) {
        console.error('❌ Participant query error:', partError);
        throw partError;
      }

      console.log('✅ Participant data:', participantData);
      console.log('Number of conversations:', participantData?.length || 0);

      if (!participantData || participantData.length === 0) {
        console.log('⚠️ User is not in any conversations yet');
        setLoadingConvos(false);
        return;
      }

      const conversationIds = participantData.map(p => p.conversation_id);
      console.log('Conversation IDs:', conversationIds);

      // Get the actual conversations
      console.log('Querying conversations table...');
      const { data, error } = await supabase
        .from('conversations')
        .select('*')
        .in('id', conversationIds)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('❌ Conversations query error:', error);
        throw error;
      }

      console.log('✅ Conversations loaded:', data?.length);
      console.log('Conversation data:', data);
      setConversations(data || []);
    } catch (err) {
      console.error('❌ Failed to load conversations:', err);
    } finally {
      setLoadingConvos(false);
    }
  }, [user]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/');
      return;
    }
    if (user) {
      loadConversations();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, loading]);

  const loadMessages = async (conversationId: string) => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;
      console.log('✅ Messages loaded:', data?.length);
      setMessages(data || []);
    } catch (err) {
      console.error('Failed to load messages:', err);
    }
  };

  const handleConvoClick = (convo: any) => {
    setSelectedConvo(convo);
    loadMessages(convo.id);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedConvo || !user) return;

    setSending(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase
        .from('messages')
        .insert({
          conversation_id: selectedConvo.id,
          sender_id: user.id,
          content: newMessage.trim(),
        });

      if (error) throw error;

      setNewMessage('');
      loadMessages(selectedConvo.id);
    } catch (err) {
      console.error('Failed to send message:', err);
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loading || !user) {
    return <div style={styles.loading}>Loading...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => router.push('/')} style={styles.backBtn}>← Back</button>
        <h1 style={styles.title}>💬 Messages</h1>
      </div>

      <div style={styles.chatContainer}>
        {/* Conversations List */}
        <div style={styles.convoList}>
          <h3 style={styles.convoTitle}>Conversations</h3>
          {loadingConvos ? (
            <div style={styles.loadingText}>Loading...</div>
          ) : conversations.length === 0 ? (
            <div style={styles.empty}>No conversations yet</div>
          ) : (
            conversations.map((convo) => (
              <div
                key={convo.id}
                style={{
                  ...styles.convoItem,
                  ...(selectedConvo?.id === convo.id ? styles.convoItemActive : {}),
                }}
                onClick={() => handleConvoClick(convo)}
              >
                <div style={styles.convoIcon}>💬</div>
                <div>
                  <div style={styles.convoName}>
                    {convo.title || (convo.is_group ? 'Group Chat' : 'Direct Message')}
                  </div>
                  <div style={styles.convoTime}>
                    {new Date(convo.updated_at).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Messages Area */}
        <div style={styles.messageArea}>
          {!selectedConvo ? (
            <div style={styles.emptyChat}>
              Select a conversation to view messages
            </div>
          ) : (
            <>
              <div style={styles.messagesContainer}>
                {messages.length === 0 ? (
                  <div style={styles.emptyChat}>No messages yet. Start the conversation!</div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        ...styles.message,
                        ...(msg.sender_id === user.id ? styles.messageOwn : styles.messageOther),
                      }}
                    >
                      <div style={styles.messageContent}>{msg.content}</div>
                      <div style={styles.messageTime}>
                        {new Date(msg.created_at).toLocaleTimeString()}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div style={styles.inputContainer}>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Type a message..."
                  style={styles.input}
                  disabled={sending}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={sending || !newMessage.trim()}
                  style={styles.sendBtn}
                >
                  {sending ? '⏳' : '📤'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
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
  chatContainer: {
    maxWidth: '1200px',
    margin: '0 auto',
    display: 'grid',
    gridTemplateColumns: '300px 1fr',
    gap: '20px',
    height: '600px',
  } as React.CSSProperties,
  convoList: {
    background: '#fff',
    borderRadius: '12px',
    padding: '20px',
    overflow: 'auto',
  } as React.CSSProperties,
  convoTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '16px',
    color: '#333',
  } as React.CSSProperties,
  loadingText: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '20px',
  } as React.CSSProperties,
  empty: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '40px 20px',
  } as React.CSSProperties,
  convoItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    borderRadius: '8px',
    cursor: 'pointer',
    marginBottom: '8px',
    transition: 'background 0.2s',
  } as React.CSSProperties,
  convoItemActive: {
    background: '#667eea',
    color: '#fff',
  } as React.CSSProperties,
  convoIcon: {
    fontSize: '24px',
  } as React.CSSProperties,
  convoName: {
    fontWeight: '600',
    fontSize: '14px',
  } as React.CSSProperties,
  convoTime: {
    fontSize: '12px',
    opacity: 0.7,
  } as React.CSSProperties,
  messageArea: {
    background: '#fff',
    borderRadius: '12px',
    display: 'flex',
    flexDirection: 'column' as const,
    overflow: 'hidden',
  } as React.CSSProperties,
  emptyChat: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    color: '#999',
    fontSize: '18px',
  } as React.CSSProperties,
  messagesContainer: {
    flex: 1,
    padding: '20px',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
  } as React.CSSProperties,
  message: {
    maxWidth: '70%',
    padding: '12px 16px',
    borderRadius: '12px',
  } as React.CSSProperties,
  messageOwn: {
    alignSelf: 'flex-end',
    background: '#667eea',
    color: '#fff',
  } as React.CSSProperties,
  messageOther: {
    alignSelf: 'flex-start',
    background: '#f0f0f0',
    color: '#333',
  } as React.CSSProperties,
  messageContent: {
    marginBottom: '4px',
  } as React.CSSProperties,
  messageTime: {
    fontSize: '11px',
    opacity: 0.7,
  } as React.CSSProperties,
  inputContainer: {
    display: 'flex',
    gap: '12px',
    padding: '20px',
    borderTop: '1px solid #eee',
  } as React.CSSProperties,
  input: {
    flex: 1,
    padding: '12px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    fontSize: '16px',
  } as React.CSSProperties,
  sendBtn: {
    padding: '12px 24px',
    background: '#667eea',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '20px',
  } as React.CSSProperties,
};
