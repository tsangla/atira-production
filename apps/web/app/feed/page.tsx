'use client';

import { useAuth } from '@/lib/auth/context';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import Comments from '@/components/Comments';
import TrendingEvents from '@/components/TrendingEvents';
import FeedFilters from '@/components/FeedFilters';

const CATEGORY_CONFIG = {
  community_service: { emoji: '🌱', label: 'Community Service', color: '#10b981' },
  fitness_wellness: { emoji: '🏃', label: 'Fitness & Wellness', color: '#f59e0b' },
  arts_culture: { emoji: '🎨', label: 'Arts & Culture', color: '#8b5cf6' },
  professional_development: { emoji: '💼', label: 'Professional', color: '#3b82f6' },
  gaming_entertainment: { emoji: '🎮', label: 'Gaming', color: '#ec4899' },
  food_dining: { emoji: '🍕', label: 'Food & Dining', color: '#ef4444' },
  education_learning: { emoji: '📚', label: 'Education', color: '#06b6d4' },
  social_recreational: { emoji: '🎉', label: 'Social', color: '#6366f1' },
};

export default function FeedPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState<any[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'following' | 'trending'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');


  useEffect(() => {
    loadPosts();
  }, [user]);

  const loadPosts = async () => {
  setLoadingPosts(true);
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    // Get posts
    const { data: postsData, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error loading posts:', error);
      throw error;
    }

    if (!postsData || postsData.length === 0) {
      setPosts([]);
      setLoadingPosts(false);
      return;
    }

    // Get authors
    const authorIds = [...new Set(postsData.map((p) => p.author_id))];
    const { data: authorsData } = await supabase
      .from('profiles')
      .select('user_id, username, display_name')
      .in('user_id', authorIds);

    // Get events for event posts
    const eventIds = postsData.filter((p) => p.event_id).map((p) => p.event_id);
    let eventsData: any[] = [];
    if (eventIds.length > 0) {
      const { data } = await supabase
        .from('events')
        .select('*')
        .in('id', eventIds);
      eventsData = data || [];
    }

    // Get likes
    const postIds = postsData.map((p) => p.id);
    let likesData: any[] = [];
    if (postIds.length > 0) {
      const { data, error: likesError } = await supabase
        .from('post_likes')
        .select('post_id, user_id')
        .in('post_id', postIds);
      
      if (likesError) {
        console.error('Error loading likes:', likesError);
      } else {
        likesData = data || [];
      }
    }

    // Get RSVPs
    let rsvpsData: any[] = [];
    if (eventIds.length > 0) {
      const { data, error: rsvpsError } = await supabase
        .from('event_rsvps')
        .select('event_id, user_id')
        .in('event_id', eventIds)
        .eq('status', 'going');
      
      if (rsvpsError) {
        console.error('Error loading RSVPs:', rsvpsError);
      } else {
        rsvpsData = data || [];
      }
    }

    // Enrich posts
    const enrichedPosts = postsData.map((post) => {
      const author = authorsData?.find((a) => a.user_id === post.author_id);
      const event = eventsData.find((e) => e.id === post.event_id);
      const postLikes = likesData.filter((l) => l.post_id === post.id);
      const eventRsvps = rsvpsData.filter((r) => r.event_id === post.event_id);

      return {
        ...post,
        author,
        event,
        like_count: postLikes.length,
        user_has_liked: user ? postLikes.some((l) => l.user_id === user.id) : false,
        rsvp_count: eventRsvps.length,
        user_has_rsvp: user ? eventRsvps.some((r) => r.user_id === user.id) : false,
      };
    });

    setPosts(enrichedPosts);
  } catch (err) {
    console.error('Failed to load posts:', err);
    setPosts([]); // Set empty array on error to prevent infinite loop
  } finally {
    setLoadingPosts(false);
  }
};


  const toggleLike = async (postId: string) => {
    if (!user) {
      alert('Please log in to like posts');
      return;
    }

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    const isLiked = post.user_has_liked;

    // Optimistic update
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              user_has_liked: !isLiked,
              like_count: isLiked ? p.like_count - 1 : p.like_count + 1,
            }
          : p
      )
    );

    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      if (isLiked) {
        const { error } = await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('post_likes')
          .insert({ post_id: postId, user_id: user.id });

        if (error) throw error;
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
      loadPosts();
    }
  };

  const handleRSVP = (eventId: string) => {
    router.push('/events');
  };

  if (loading) {
    return <div style={styles.loading}>Loading...</div>;
  }

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <button onClick={() => router.push('/')} style={styles.backBtn}>
          ← Back
        </button>
        <div style={{ flex: 1 }}>
          <h1 style={styles.title}>📰 Community Feed</h1>
          <p style={styles.subtitle}>See what's happening in your community</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} style={styles.createBtn}>
          + Create Post
        </button>
      </div>

      {/* Feed */}
      <div style={styles.feed}>
        {loadingPosts ? (
          <div style={styles.loadingText}>Loading posts...</div>
        ) : posts.length === 0 ? (
          <div style={styles.empty}>No posts yet. Be the first to post!</div>
        ) : (
          posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              userId={user?.id}
              onLike={() => toggleLike(post.id)}
              onRSVP={() => post.event_id && handleRSVP(post.event_id)}
              onViewEvent={() => post.event_id && router.push('/events')}
            />
          ))
        )}
      </div>

// Add this at the top of your feed page content, before the post list
<div style={{ display: 'grid', gridTemplateColumns: '1fr 350px', gap: '2rem' }}>
  {/* Main Feed Column */}
  <div>
    {/* Feed Filters */}
    <FeedFilters
      activeFilter={activeFilter}
      onFilterChange={setActiveFilter}
      selectedCategory={selectedCategory}
      onCategoryChange={setSelectedCategory}
    />

    {/* Your existing posts list goes here */}
    {/* ... existing post rendering code ... */}
  </div>

  {/* Sidebar Column */}
  <div>
    <TrendingEvents />
  </div>
</div>


      {/* Create Post Modal */}
      {showCreateModal && (
        <CreatePostModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            loadPosts();
          }}
          userId={user?.id}
        />
      )}
    </div>
  );
}

function PostCard({
  post,
  userId,
  onLike,
  onRSVP,
  onViewEvent,
}: {
  post: any;
  userId?: string;
  onLike: () => void;
  onRSVP: () => void;
  onViewEvent: () => void;
}) {
  const [showComments, setShowComments] = useState(false);
  const isEventPost = post.post_type === 'event_announcement' || post.post_type === 'event_rsvp';
  const category = post.event?.category
    ? CATEGORY_CONFIG[post.event.category as keyof typeof CATEGORY_CONFIG]
    : null;

  return (
    <div style={styles.postCard}>
      {/* Post Header */}
      <div style={styles.postHeader}>
        <div style={styles.authorAvatar}>
          {(post.author?.display_name || post.author?.username || 'U').charAt(0).toUpperCase()}
        </div>
        <div style={styles.postAuthorInfo}>
          <div style={styles.authorName}>
            {post.author?.display_name || post.author?.username || 'Unknown User'}
          </div>
          <div style={styles.postTime}>
            {new Date(post.created_at).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              hour: 'numeric',
              minute: '2-digit',
            })}
          </div>
        </div>
        {isEventPost && category && (
          <div
            style={{
              ...styles.postTypeBadge,
              background: category.color,
            }}
          >
            {category.emoji} Event
          </div>
        )}
      </div>

      {/* Post Content */}
      <div style={styles.postContent}>
        <p style={styles.postText}>{post.content}</p>
      </div>

      {/* Event Card (if event post) */}
      {post.event && (
        <div style={styles.eventCard}>
          <div style={styles.eventCardHeader}>
            {category && (
              <div
                style={{
                  ...styles.eventCategoryBadge,
                  background: category.color,
                }}
              >
                {category.emoji} {category.label}
              </div>
            )}
          </div>
          <h4 style={styles.eventCardTitle}>{post.event.title}</h4>
          <div style={styles.eventDetails}>
            <div style={styles.eventDetailItem}>
              📅{' '}
              {new Date(post.event.event_date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </div>
            <div style={styles.eventDetailItem}>📍 {post.event.location}</div>
            <div style={styles.eventDetailItem}>
              👥 {post.rsvp_count || 0}/{post.event.max_attendees} going
            </div>
          </div>
          <button onClick={onViewEvent} style={styles.viewEventBtn}>
            View Event Details →
          </button>
        </div>
      )}

      {/* Post Actions */}
      <div style={styles.postActions}>
        <button
          onClick={onLike}
          style={{
            ...styles.actionButton,
            ...(post.user_has_liked ? styles.actionButtonActive : {}),
          }}
        >
          {post.user_has_liked ? '❤️' : '🤍'} {post.like_count || 0}
        </button>

        {post.event_id && (
          <button
            onClick={onRSVP}
            style={{
              ...styles.actionButton,
              ...styles.rsvpButton,
              ...(post.user_has_rsvp ? styles.rsvpButtonActive : {}),
            }}
          >
            {post.user_has_rsvp ? '✓ Going' : 'RSVP'}
          </button>
        )}

        <button onClick={() => setShowComments(!showComments)} style={styles.actionButton}>
          💬 Comment {post.comment_count > 0 && `(${post.comment_count})`}
        </button>
        <button style={styles.actionButton}>📤 Share</button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div style={styles.commentsSection}>
          <Comments postId={post.id} userId={userId} />
        </div>
      )}
    </div>
  );
}

function CreatePostModal({
  onClose,
  onSuccess,
  userId,
}: {
  onClose: () => void;
  onSuccess: () => void;
  userId?: string;
}) {
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState('update');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      alert('Please log in to create posts');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase.from('posts').insert({
        author_id: userId,
        content: content.trim(),
        post_type: postType,
      });

      if (error) throw error;

      alert('✅ Post created successfully!');
      onSuccess();
    } catch (err) {
      console.error('Failed to create post:', err);
      alert('Failed to create post: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>Create Post</h2>
          <button onClick={onClose} style={styles.closeBtn}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Post Type</label>
            <select
              value={postType}
              onChange={(e) => setPostType(e.target.value)}
              style={styles.select}
            >
              <option value="update">📢 Community Update</option>
              <option value="question">❓ Question</option>
              <option value="discussion">💬 Discussion</option>
              <option value="announcement">📣 Announcement</option>
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Content *</label>
            <textarea
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What's on your mind?"
              style={styles.textarea}
              rows={5}
            />
          </div>

          <div style={styles.formActions}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} style={styles.submitBtn}>
              {submitting ? 'Posting...' : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(to bottom, #f0fdf4, #f5f5f5)',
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
    maxWidth: '800px',
    margin: '0 auto 32px',
    display: 'flex',
    alignItems: 'flex-start',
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
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  } as React.CSSProperties,
  createBtn: {
    padding: '12px 24px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 'bold',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  } as React.CSSProperties,
  title: {
    fontSize: '36px',
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: '4px',
  } as React.CSSProperties,
  subtitle: {
    fontSize: '18px',
    color: '#666',
  } as React.CSSProperties,
  feed: {
    maxWidth: '800px',
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '20px',
  } as React.CSSProperties,
  loadingText: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '40px',
  } as React.CSSProperties,
  empty: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '60px 20px',
    background: '#fff',
    borderRadius: '12px',
    fontSize: '18px',
  } as React.CSSProperties,
  postCard: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
  } as React.CSSProperties,
  postHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '16px',
  } as React.CSSProperties,
  authorAvatar: {
    width: '48px',
    height: '48px',
    borderRadius: '50%',
    background: '#10b981',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '20px',
    flexShrink: 0,
  } as React.CSSProperties,
  postAuthorInfo: {
    flex: 1,
  } as React.CSSProperties,
  authorName: {
    fontSize: '16px',
    fontWeight: 'bold',
    color: '#333',
  } as React.CSSProperties,
  postTime: {
    fontSize: '14px',
    color: '#999',
  } as React.CSSProperties,
  postTypeBadge: {
    padding: '4px 12px',
    borderRadius: '16px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#fff',
  } as React.CSSProperties,
  postContent: {
    marginBottom: '16px',
  } as React.CSSProperties,
  postText: {
    fontSize: '16px',
    lineHeight: '1.6',
    color: '#333',
    whiteSpace: 'pre-wrap' as const,
  } as React.CSSProperties,
  eventCard: {
    background: '#f9fafb',
    borderRadius: '8px',
    padding: '16px',
    marginBottom: '16px',
    border: '2px solid #e5e5e5',
  } as React.CSSProperties,
  eventCardHeader: {
    marginBottom: '12px',
  } as React.CSSProperties,
  eventCategoryBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '16px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#fff',
  } as React.CSSProperties,
  eventCardTitle: {
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '12px',
  } as React.CSSProperties,
  eventDetails: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
    marginBottom: '12px',
  } as React.CSSProperties,
  eventDetailItem: {
    fontSize: '14px',
    color: '#666',
  } as React.CSSProperties,
  viewEventBtn: {
    padding: '8px 16px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  } as React.CSSProperties,
  postActions: {
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap' as const,
  } as React.CSSProperties,
  actionButton: {
    padding: '8px 16px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
    color: '#666',
    transition: 'all 0.2s',
  } as React.CSSProperties,
  actionButtonActive: {
    background: '#fee2e2',
    color: '#ef4444',
  } as React.CSSProperties,
  rsvpButton: {
    background: '#10b981',
    color: '#fff',
  } as React.CSSProperties,
  rsvpButtonActive: {
    background: '#059669',
  } as React.CSSProperties,
  commentsSection: {
    marginTop: '16px',
    paddingTop: '16px',
    borderTop: '2px solid #f0f0f0',
  } as React.CSSProperties,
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
  } as React.CSSProperties,
  modalContent: {
    background: '#fff',
    borderRadius: '16px',
    maxWidth: '600px',
    width: '90%',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  } as React.CSSProperties,
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '24px',
    borderBottom: '2px solid #f0f0f0',
  } as React.CSSProperties,
  modalTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    margin: 0,
  } as React.CSSProperties,
  closeBtn: {
    background: 'none',
    border: 'none',
    fontSize: '28px',
    cursor: 'pointer',
    color: '#999',
  } as React.CSSProperties,
  form: {
    padding: '24px',
  } as React.CSSProperties,
  formGroup: {
    marginBottom: '20px',
  } as React.CSSProperties,
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '8px',
  } as React.CSSProperties,
  select: {
    width: '100%',
    padding: '12px',
    border: '2px solid #e5e5e5',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box' as const,
    background: '#fff',
  } as React.CSSProperties,
  textarea: {
    width: '100%',
    padding: '12px',
    border: '2px solid #e5e5e5',
    borderRadius: '8px',
    fontSize: '16px',
    fontFamily: 'inherit',
    resize: 'vertical' as const,
    boxSizing: 'border-box' as const,
  } as React.CSSProperties,
  formActions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
  } as React.CSSProperties,
  cancelBtn: {
    padding: '12px 24px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
  } as React.CSSProperties,
  submitBtn: {
    padding: '12px 24px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
  } as React.CSSProperties,
};
