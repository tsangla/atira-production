'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

interface CommentsProps {
  postId?: string;
  eventId?: string;
  userId?: string;
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  author_id: string;
  parent_comment_id: string | null;
  author?: {
    username: string;
    display_name: string;
  };
  like_count: number;
  user_has_liked: boolean;
  replies?: Comment[];
}

export default function Comments({ postId, eventId, userId }: CommentsProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadComments();
  }, [postId, eventId]);

  const loadComments = async () => {
    setLoading(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      // Build query based on target
      let query = supabase
        .from('comments')
        .select('*')
        .order('created_at', { ascending: true });

      if (postId) {
        query = query.eq('post_id', postId).is('parent_comment_id', null);
      } else if (eventId) {
        query = query.eq('event_id', eventId).is('parent_comment_id', null);
      }

      const { data: commentsData, error } = await query;

      if (error) throw error;

      // Get authors
      const authorIds = [...new Set(commentsData?.map(c => c.author_id) || [])];
      const { data: authorsData } = await supabase
        .from('profiles')
        .select('user_id, username, display_name')
        .in('user_id', authorIds);

      // Get likes
      const commentIds = commentsData?.map(c => c.id) || [];
      const { data: likesData } = await supabase
        .from('comment_likes')
        .select('comment_id, user_id')
        .in('comment_id', commentIds);

      // Get replies for each comment
      const { data: repliesData } = await supabase
        .from('comments')
        .select('*')
        .in('parent_comment_id', commentIds)
        .order('created_at', { ascending: true });

      // Get authors for replies
      const replyAuthorIds = [...new Set(repliesData?.map(r => r.author_id) || [])];
      const { data: replyAuthorsData } = await supabase
        .from('profiles')
        .select('user_id, username, display_name')
        .in('user_id', replyAuthorIds);

      // Get likes for replies
      const replyIds = repliesData?.map(r => r.id) || [];
      const { data: replyLikesData } = await supabase
        .from('comment_likes')
        .select('comment_id, user_id')
        .in('comment_id', replyIds);

      // Enrich comments
      const enrichedComments = commentsData?.map(comment => {
        const author = authorsData?.find(a => a.user_id === comment.author_id);
        const commentLikes = likesData?.filter(l => l.comment_id === comment.id) || [];
        
        // Enrich replies
        const replies = repliesData
          ?.filter(r => r.parent_comment_id === comment.id)
          .map(reply => {
            const replyAuthor = replyAuthorsData?.find(a => a.user_id === reply.author_id);
            const replyLikes = replyLikesData?.filter(l => l.comment_id === reply.id) || [];
            return {
              ...reply,
              author: replyAuthor,
              like_count: replyLikes.length,
              user_has_liked: userId ? replyLikes.some(l => l.user_id === userId) : false,
            };
          }) || [];

        return {
          ...comment,
          author,
          like_count: commentLikes.length,
          user_has_liked: userId ? commentLikes.some(l => l.user_id === userId) : false,
          replies,
        };
      }) || [];

      setComments(enrichedComments);
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !userId) return;

    setSubmitting(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase.from('comments').insert({
        author_id: userId,
        post_id: postId || null,
        event_id: eventId || null,
        content: newComment.trim(),
      });

      if (error) throw error;

      setNewComment('');
      loadComments();
    } catch (err) {
      console.error('Failed to post comment:', err);
      alert('Failed to post comment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReply = async (parentId: string) => {
    if (!replyContent.trim() || !userId) return;

    setSubmitting(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase.from('comments').insert({
        author_id: userId,
        post_id: postId || null,
        event_id: eventId || null,
        parent_comment_id: parentId,
        content: replyContent.trim(),
      });

      if (error) throw error;

      setReplyContent('');
      setReplyingTo(null);
      loadComments();
    } catch (err) {
      console.error('Failed to post reply:', err);
      alert('Failed to post reply');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleLike = async (commentId: string, isLiked: boolean) => {
    if (!userId) {
      alert('Please log in to like comments');
      return;
    }

    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      if (isLiked) {
        const { error } = await supabase
          .from('comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('comment_likes')
          .insert({ comment_id: commentId, user_id: userId });

        if (error) throw error;
      }

      loadComments();
    } catch (err) {
      console.error('Failed to toggle like:', err);
    }
  };

  const formatTime = (date: string) => {
    const now = new Date();
    const commentDate = new Date(date);
    const diffMs = now.getTime() - commentDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return commentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Comments ({comments.length})</h3>

      {/* New Comment Form */}
      {userId && (
        <form onSubmit={handleSubmitComment} style={styles.form}>
          <textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            style={styles.textarea}
            rows={3}
          />
          <button type="submit" disabled={submitting || !newComment.trim()} style={styles.submitBtn}>
            {submitting ? 'Posting...' : 'Post Comment'}
          </button>
        </form>
      )}

      {/* Comments List */}
      <div style={styles.commentsList}>
        {loading ? (
          <div style={styles.loading}>Loading comments...</div>
        ) : comments.length === 0 ? (
          <div style={styles.empty}>No comments yet. Be the first to comment!</div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} style={styles.comment}>
              {/* Comment Header */}
              <div style={styles.commentHeader}>
                <div style={styles.avatar}>
                  {(comment.author?.display_name || comment.author?.username || 'U')
                    .charAt(0)
                    .toUpperCase()}
                </div>
                <div style={styles.commentMeta}>
                  <div style={styles.authorName}>
                    {comment.author?.display_name || comment.author?.username || 'Unknown'}
                  </div>
                  <div style={styles.commentTime}>{formatTime(comment.created_at)}</div>
                </div>
              </div>

              {/* Comment Content */}
              <div style={styles.commentContent}>{comment.content}</div>

              {/* Comment Actions */}
              <div style={styles.commentActions}>
                <button
                  onClick={() => toggleLike(comment.id, comment.user_has_liked)}
                  style={{
                    ...styles.actionBtn,
                    ...(comment.user_has_liked ? styles.actionBtnLiked : {}),
                  }}
                >
                  {comment.user_has_liked ? '❤️' : '🤍'} {comment.like_count}
                </button>
                {userId && (
                  <button
                    onClick={() => setReplyingTo(comment.id)}
                    style={styles.actionBtn}
                  >
                    💬 Reply
                  </button>
                )}
              </div>

              {/* Reply Form */}
              {replyingTo === comment.id && (
                <div style={styles.replyForm}>
                  <textarea
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Write a reply..."
                    style={styles.replyTextarea}
                    rows={2}
                    autoFocus
                  />
                  <div style={styles.replyActions}>
                    <button
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyContent('');
                      }}
                      style={styles.cancelBtn}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSubmitReply(comment.id)}
                      disabled={submitting || !replyContent.trim()}
                      style={styles.replyBtn}
                    >
                      {submitting ? 'Posting...' : 'Reply'}
                    </button>
                  </div>
                </div>
              )}

              {/* Replies */}
              {comment.replies && comment.replies.length > 0 && (
                <div style={styles.replies}>
                  {comment.replies.map((reply) => (
                    <div key={reply.id} style={styles.reply}>
                      <div style={styles.commentHeader}>
                        <div style={styles.avatarSmall}>
                          {(reply.author?.display_name || reply.author?.username || 'U')
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <div style={styles.commentMeta}>
                          <div style={styles.authorName}>
                            {reply.author?.display_name || reply.author?.username || 'Unknown'}
                          </div>
                          <div style={styles.commentTime}>{formatTime(reply.created_at)}</div>
                        </div>
                      </div>
                      <div style={styles.commentContent}>{reply.content}</div>
                      <div style={styles.commentActions}>
                        <button
                          onClick={() => toggleLike(reply.id, reply.user_has_liked)}
                          style={{
                            ...styles.actionBtn,
                            ...(reply.user_has_liked ? styles.actionBtnLiked : {}),
                          }}
                        >
                          {reply.user_has_liked ? '❤️' : '🤍'} {reply.like_count}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    marginTop: '24px',
  } as React.CSSProperties,
  title: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '20px',
  } as React.CSSProperties,
  form: {
    marginBottom: '24px',
  } as React.CSSProperties,
  textarea: {
    width: '100%',
    padding: '12px',
    border: '2px solid #e5e5e5',
    borderRadius: '8px',
    fontSize: '15px',
    fontFamily: 'inherit',
    resize: 'vertical' as const,
    marginBottom: '12px',
    boxSizing: 'border-box' as const,
  } as React.CSSProperties,
  submitBtn: {
    padding: '10px 20px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 'bold',
    cursor: 'pointer',
  } as React.CSSProperties,
  commentsList: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '16px',
  } as React.CSSProperties,
  loading: {
    textAlign: 'center' as const,
    padding: '40px',
    color: '#999',
  } as React.CSSProperties,
  empty: {
    textAlign: 'center' as const,
    padding: '40px',
    color: '#999',
    background: '#f9fafb',
    borderRadius: '8px',
  } as React.CSSProperties,
  comment: {
    background: '#fff',
    border: '1px solid #e5e5e5',
    borderRadius: '8px',
    padding: '16px',
  } as React.CSSProperties,
  commentHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginBottom: '12px',
  } as React.CSSProperties,
  avatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: '#10b981',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '16px',
    flexShrink: 0,
  } as React.CSSProperties,
  avatarSmall: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: '#10b981',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '14px',
    flexShrink: 0,
  } as React.CSSProperties,
  commentMeta: {
    flex: 1,
  } as React.CSSProperties,
  authorName: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#333',
  } as React.CSSProperties,
  commentTime: {
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  commentContent: {
    fontSize: '15px',
    lineHeight: '1.5',
    color: '#333',
    marginBottom: '12px',
    whiteSpace: 'pre-wrap' as const,
  } as React.CSSProperties,
  commentActions: {
    display: 'flex',
    gap: '12px',
  } as React.CSSProperties,
  actionBtn: {
    padding: '6px 12px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    color: '#666',
  } as React.CSSProperties,
  actionBtnLiked: {
    background: '#fee2e2',
    color: '#ef4444',
  } as React.CSSProperties,
  replyForm: {
    marginTop: '12px',
    paddingLeft: '52px',
  } as React.CSSProperties,
  replyTextarea: {
    width: '100%',
    padding: '10px',
    border: '2px solid #e5e5e5',
    borderRadius: '6px',
    fontSize: '14px',
    fontFamily: 'inherit',
    resize: 'vertical' as const,
    marginBottom: '8px',
    boxSizing: 'border-box' as const,
  } as React.CSSProperties,
  replyActions: {
    display: 'flex',
    gap: '8px',
    justifyContent: 'flex-end',
  } as React.CSSProperties,
  cancelBtn: {
    padding: '8px 16px',
    background: '#f5f5f5',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    color: '#666',
  } as React.CSSProperties,
  replyBtn: {
    padding: '8px 16px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
  } as React.CSSProperties,
  replies: {
    marginTop: '16px',
    paddingLeft: '52px',
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '12px',
  } as React.CSSProperties,
  reply: {
    padding: '12px',
    background: '#f9fafb',
    borderRadius: '6px',
  } as React.CSSProperties,
};
