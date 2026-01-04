'use client';

import { useAuth } from '@/lib/auth/context';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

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

export default function EventsPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showSponsorModal, setShowSponsorModal] = useState(false);
  const [showRSVPModal, setShowRSVPModal] = useState(false);
  const [showCancelRSVPModal, setShowCancelRSVPModal] = useState(false);
  const [selectedEventToShare, setSelectedEventToShare] = useState<any>(null);
  const [selectedEventToSponsor, setSelectedEventToSponsor] = useState<any>(null);
  const [selectedEventForRSVP, setSelectedEventForRSVP] = useState<any>(null);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [userLikes, setUserLikes] = useState<Set<string>>(new Set());
  const [rsvpCounts, setRsvpCounts] = useState<Record<string, number>>({});
  const [userRsvps, setUserRsvps] = useState<Set<string>>(new Set());
  const [sponsors, setSponsors] = useState<Record<string, any[]>>({});

  useEffect(() => {
    loadEvents();
    if (user) {
      loadUserLikes();
      loadUserRsvps();
    }
  }, [user]);

  const loadEvents = async () => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('event_date', { ascending: true });

      if (error) throw error;
      setEvents(data || []);
      
      // Load like counts
      const { data: likesData } = await supabase
        .from('event_likes')
        .select('event_id');
      
      const counts: Record<string, number> = {};
      likesData?.forEach((like) => {
        counts[like.event_id] = (counts[like.event_id] || 0) + 1;
      });
      setLikeCounts(counts);

      // Load RSVP counts
      const { data: rsvpsData } = await supabase
        .from('event_rsvps')
        .select('event_id')
        .eq('status', 'going');
      
      const rsvpCountsMap: Record<string, number> = {};
      rsvpsData?.forEach((rsvp) => {
        rsvpCountsMap[rsvp.event_id] = (rsvpCountsMap[rsvp.event_id] || 0) + 1;
      });
      setRsvpCounts(rsvpCountsMap);

      // Load sponsors
      const { data: sponsorsData } = await supabase
        .from('event_sponsors')
        .select('*')
        .eq('approved', true);
      
      const sponsorsMap: Record<string, any[]> = {};
      sponsorsData?.forEach((sponsor) => {
        if (!sponsorsMap[sponsor.event_id]) {
          sponsorsMap[sponsor.event_id] = [];
        }
        sponsorsMap[sponsor.event_id].push(sponsor);
      });
      setSponsors(sponsorsMap);
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoadingEvents(false);
    }
  };

  const loadUserLikes = async () => {
    if (!user) return;
    
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('event_likes')
        .select('event_id')
        .eq('user_id', user.id);

      if (error) throw error;
      setUserLikes(new Set(data?.map(l => l.event_id) || []));
    } catch (err) {
      console.error('Failed to load user likes:', err);
    }
  };

  const loadUserRsvps = async () => {
    if (!user) return;
    
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('event_rsvps')
        .select('event_id')
        .eq('user_id', user.id)
        .eq('status', 'going');

      if (error) throw error;
      setUserRsvps(new Set(data?.map(r => r.event_id) || []));
    } catch (err) {
      console.error('Failed to load user RSVPs:', err);
    }
  };

  const toggleLike = async (eventId: string) => {
    if (!user) {
      alert('Please log in to like events');
      return;
    }

    const isLiked = userLikes.has(eventId);

    // Optimistic update
    if (isLiked) {
      setUserLikes(prev => {
        const newSet = new Set(prev);
        newSet.delete(eventId);
        return newSet;
      });
      setLikeCounts(prev => ({
        ...prev,
        [eventId]: Math.max(0, (prev[eventId] || 1) - 1),
      }));
    } else {
      setUserLikes(prev => new Set([...prev, eventId]));
      setLikeCounts(prev => ({
        ...prev,
        [eventId]: (prev[eventId] || 0) + 1,
      }));
    }

    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      if (isLiked) {
        const { error } = await supabase
          .from('event_likes')
          .delete()
          .eq('event_id', eventId)
          .eq('user_id', user.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('event_likes')
          .insert({ event_id: eventId, user_id: user.id });

        if (error) throw error;
      }
    } catch (err) {
      console.error('Failed to toggle like:', err);
      // Revert on error
      loadUserLikes();
      loadEvents();
    }
  };

  const handleRSVP = (event: any, hasRsvp: boolean) => {
    if (!user) {
      alert('Please log in to RSVP');
      return;
    }

    setSelectedEventForRSVP(event);
    if (hasRsvp) {
      setShowCancelRSVPModal(true);
    } else {
      setShowRSVPModal(true);
    }
  };

  const handleShare = (event: any) => {
    setSelectedEventToShare(event);
    setShowShareModal(true);
  };

  const handleSponsor = (event: any) => {
    setSelectedEventToSponsor(event);
    setShowSponsorModal(true);
  };

  const filteredEvents = selectedCategory === 'all' 
    ? events 
    : events.filter(e => e.category === selectedCategory);

  const communityServiceEvents = events.filter(e => e.category === 'community_service');

  if (loading) {
    return <div style={styles.loading}>Loading...</div>;
  }

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <button onClick={() => router.push('/')} style={styles.backBtn}>← Back</button>
        <div style={{ flex: 1 }}>
          <h1 style={styles.title}>🌱 Community Events</h1>
          <p style={styles.subtitle}>Make an impact. Join local initiatives.</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} style={styles.createBtn}>
          + Create Event
        </button>
      </div>

      {/* Category Filters */}
      <div style={styles.filterContainer}>
        <button
          onClick={() => setSelectedCategory('all')}
          style={{
            ...styles.filterBtn,
            ...(selectedCategory === 'all' ? styles.filterBtnActive : {}),
          }}
        >
          All Events ({events.length})
        </button>
        {Object.entries(CATEGORY_CONFIG).map(([key, config]) => {
          const count = events.filter(e => e.category === key).length;
          if (count === 0) return null;
          return (
            <button
              key={key}
              onClick={() => setSelectedCategory(key)}
              style={{
                ...styles.filterBtn,
                ...(selectedCategory === key ? styles.filterBtnActive : {}),
              }}
            >
              {config.emoji} {config.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Featured Community Service Section */}
      {selectedCategory === 'all' && communityServiceEvents.length > 0 && (
        <div style={styles.featuredSection}>
          <div style={styles.featuredHeader}>
            <h2 style={styles.featuredTitle}>🌱 Featured Community Service</h2>
            <p style={styles.featuredSubtitle}>
              Make a real difference in your community
            </p>
          </div>
          <div style={styles.eventGrid}>
            {communityServiceEvents.slice(0, 3).map((event) => (
              <EventCard 
                key={event.id} 
                event={event} 
                featured 
                likeCount={likeCounts[event.id] || 0}
                isLiked={userLikes.has(event.id)}
                rsvpCount={rsvpCounts[event.id] || 0}
                hasRsvp={userRsvps.has(event.id)}
                sponsors={sponsors[event.id] || []}
                onToggleLike={() => toggleLike(event.id)}
                onToggleRsvp={() => handleRSVP(event, userRsvps.has(event.id))}
                onShare={() => handleShare(event)}
                onSponsor={() => handleSponsor(event)}
              />
            ))}
          </div>
        </div>
      )}

      {/* All Events Grid */}
      <div style={styles.allEventsSection}>
        <h2 style={styles.sectionTitle}>
          {selectedCategory === 'all' 
            ? 'All Events' 
            : `${CATEGORY_CONFIG[selectedCategory as keyof typeof CATEGORY_CONFIG]?.emoji} ${CATEGORY_CONFIG[selectedCategory as keyof typeof CATEGORY_CONFIG]?.label}`}
        </h2>
        {loadingEvents ? (
          <div style={styles.loadingText}>Loading events...</div>
        ) : filteredEvents.length === 0 ? (
          <div style={styles.empty}>No events found</div>
        ) : (
          <div style={styles.eventGrid}>
            {filteredEvents.map((event) => (
              <EventCard 
                key={event.id} 
                event={event}
                likeCount={likeCounts[event.id] || 0}
                isLiked={userLikes.has(event.id)}
                rsvpCount={rsvpCounts[event.id] || 0}
                hasRsvp={userRsvps.has(event.id)}
                sponsors={sponsors[event.id] || []}
                onToggleLike={() => toggleLike(event.id)}
                onToggleRsvp={() => handleRSVP(event, userRsvps.has(event.id))}
                onShare={() => handleShare(event)}
                onSponsor={() => handleSponsor(event)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Create Event Modal */}
      {showCreateModal && (
        <CreateEventModal 
          onClose={() => setShowCreateModal(false)} 
          onSuccess={() => {
            setShowCreateModal(false);
            loadEvents();
          }}
          userId={user?.id}
        />
      )}

      {/* Share Event Modal */}
      {showShareModal && selectedEventToShare && (
        <ShareEventModal
          event={selectedEventToShare}
          userId={user?.id}
          onClose={() => {
            setShowShareModal(false);
            setSelectedEventToShare(null);
          }}
        />
      )}

      {/* Sponsor Event Modal */}
      {showSponsorModal && selectedEventToSponsor && (
        <SponsorEventModal
          event={selectedEventToSponsor}
          userId={user?.id}
          onClose={() => {
            setShowSponsorModal(false);
            setSelectedEventToSponsor(null);
          }}
          onSuccess={() => {
            setShowSponsorModal(false);
            setSelectedEventToSponsor(null);
            loadEvents();
          }}
        />
      )}

      {/* RSVP Modal */}
      {showRSVPModal && selectedEventForRSVP && user && (
        <RSVPModal
          event={selectedEventForRSVP}
          userId={user.id}
          onClose={() => {
            setShowRSVPModal(false);
            setSelectedEventForRSVP(null);
          }}
          onSuccess={() => {
            setShowRSVPModal(false);
            setSelectedEventForRSVP(null);
            loadEvents();
          }}
        />
      )}

      {/* Cancel RSVP Modal */}
      {showCancelRSVPModal && selectedEventForRSVP && user && (
        <CancelRSVPModal
          event={selectedEventForRSVP}
          userId={user.id}
          onClose={() => {
            setShowCancelRSVPModal(false);
            setSelectedEventForRSVP(null);
          }}
          onSuccess={() => {
            setShowCancelRSVPModal(false);
            setSelectedEventForRSVP(null);
            loadEvents();
          }}
        />
      )}
    </div>
  );
}

function EventCard({ 
  event, 
  featured = false,
  likeCount = 0,
  isLiked = false,
  rsvpCount = 0,
  hasRsvp = false,
  sponsors = [],
  onToggleLike,
  onToggleRsvp,
  onShare,
  onSponsor,
}: { 
  event: any; 
  featured?: boolean;
  likeCount: number;
  isLiked: boolean;
  rsvpCount: number;
  hasRsvp: boolean;
  sponsors: any[];
  onToggleLike: () => void;
  onToggleRsvp: () => void;
  onShare: () => void;
  onSponsor: () => void;
}) {
  const category = CATEGORY_CONFIG[event.category as keyof typeof CATEGORY_CONFIG] || 
    CATEGORY_CONFIG.social_recreational;

  const hours = Math.floor(event.duration_minutes / 60);
  const minutes = event.duration_minutes % 60;
  const durationText = hours > 0 
    ? `${hours}h${minutes > 0 ? ` ${minutes}m` : ''}`
    : `${minutes}m`;

  return (
    <div style={{
      ...styles.card,
      ...(featured ? styles.cardFeatured : {}),
    }}>
      {/* Event Image */}
      <div style={styles.cardImage}>
        <img 
          src={event.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87'} 
          alt={event.title}
          style={styles.image}
        />
        {featured && (
          <div style={styles.featuredBadge}>⭐ Featured</div>
        )}
        {/* Action Buttons Overlay */}
        <div style={styles.imageActions}>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike();
            }}
            style={{
              ...styles.actionBtn,
              ...(isLiked ? styles.actionBtnLiked : {}),
            }}
          >
            {isLiked ? '❤️' : '🤍'} {likeCount}
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onShare();
            }}
            style={styles.actionBtn}
          >
            📤
          </button>
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onSponsor();
            }}
            style={styles.actionBtn}
            title="Sponsor this event"
          >
            💰
          </button>
        </div>
      </div>

      {/* Event Content */}
      <div style={styles.cardContent}>
        {/* Category Badge */}
        <div 
          style={{
            ...styles.categoryBadge,
            background: category.color,
          }}
        >
          {category.emoji} {category.label}
        </div>

        <h3 style={styles.cardTitle}>{event.title}</h3>
        <p style={styles.cardDescription}>{event.description}</p>

        {/* Sponsors */}
        {sponsors.length > 0 && (
          <div style={styles.sponsorsSection}>
            <div style={styles.sponsorLabel}>💼 Sponsored by:</div>
            {sponsors.map((sponsor) => (
              <div key={sponsor.id} style={styles.sponsorTag}>
                {sponsor.sponsor_name}
                <span style={styles.sponsorType}>
                  {sponsor.contribution_type === 'refreshments' && '🍕'}
                  {sponsor.contribution_type === 'equipment' && '🛠️'}
                  {sponsor.contribution_type === 'supplies' && '📦'}
                  {sponsor.contribution_type === 'venue' && '🏢'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Event Details */}
        <div style={styles.cardDetails}>
          <div style={styles.detailItem}>
            <span style={styles.detailIcon}>📅</span>
            <span style={styles.detailText}>
              {new Date(event.event_date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </span>
          </div>
          <div style={styles.detailItem}>
            <span style={styles.detailIcon}>⏱️</span>
            <span style={styles.detailText}>{durationText}</span>
          </div>
          <div style={styles.detailItem}>
            <span style={styles.detailIcon}>📍</span>
            <span style={styles.detailText}>{event.location}</span>
          </div>
          <div style={styles.detailItem}>
            <span style={styles.detailIcon}>👥</span>
            <span style={styles.detailText}>
              {rsvpCount}/{event.max_attendees} going
            </span>
          </div>
        </div>

        {/* RSVP Button */}
        <button 
          onClick={onToggleRsvp}
          style={{
            ...styles.rsvpBtn,
            ...(hasRsvp ? styles.rsvpBtnActive : {}),
          }}
        >
          {hasRsvp ? '✓ You\'re Going!' : 'RSVP to Event'}
        </button>
      </div>
    </div>
  );
}

function RSVPModal({ event, userId, onClose, onSuccess }: { event: any; userId: string; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    confirmation_method: 'in_app',
    reminder_enabled: true,
    reminder_time: 60,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase
        .from('event_rsvps')
        .insert({
          event_id: event.id,
          user_id: userId,
          status: 'going',
          confirmation_method: formData.confirmation_method,
          reminder_enabled: formData.reminder_enabled,
          reminder_time: formData.reminder_time,
          notes: formData.notes.trim() || null,
        });

      if (error) throw error;

      alert(`✅ RSVP confirmed! ${
        formData.confirmation_method === 'email' ? 'Check your email for confirmation.' :
        formData.confirmation_method === 'sms' ? 'You\'ll receive an SMS confirmation.' :
        formData.confirmation_method === 'in_app' ? 'Confirmation saved to your account.' :
        ''
      }`);
      
      onSuccess();
    } catch (err) {
      console.error('Failed to RSVP:', err);
      alert('Failed to RSVP: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const addToCalendar = () => {
    const startDate = new Date(event.event_date);
    const endDate = new Date(startDate.getTime() + event.duration_minutes * 60000);
    
    const formatDate = (date: Date) => {
      return date.toISOString().replace(/-|:|\.\d\d\d/g, '');
    };

    const calendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${formatDate(startDate)}/${formatDate(endDate)}&details=${encodeURIComponent(event.description)}&location=${encodeURIComponent(event.location)}`;
    
    window.open(calendarUrl, '_blank');
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>RSVP to Event</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {/* Event Preview */}
          <div style={styles.eventPreview}>
            <strong style={{ fontSize: '18px' }}>{event.title}</strong>
            <p style={{ fontSize: '14px', color: '#666', margin: '8px 0 0 0' }}>
              📅 {new Date(event.event_date).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
            <p style={{ fontSize: '14px', color: '#666', margin: '4px 0 0 0' }}>
              📍 {event.location}
            </p>
            <p style={{ fontSize: '14px', color: '#666', margin: '4px 0 0 0' }}>
              ⏱️ Duration: {Math.floor(event.duration_minutes / 60)}h {event.duration_minutes % 60}m
            </p>
          </div>

          {/* Confirmation Method */}
          <div style={styles.formGroup}>
            <label style={styles.label}>📬 How would you like to receive confirmation?</label>
            <select
              value={formData.confirmation_method}
              onChange={(e) => setFormData({ ...formData, confirmation_method: e.target.value })}
              style={styles.select}
            >
              <option value="in_app">📱 In-App Notification</option>
              <option value="email">📧 Email</option>
              <option value="sms">💬 SMS/Text Message</option>
              <option value="none">🔕 No Confirmation Needed</option>
            </select>
          </div>

          {/* Reminder Settings */}
          <div style={styles.formGroup}>
            <label style={styles.checkboxLabel}>
              <input
                type="checkbox"
                checked={formData.reminder_enabled}
                onChange={(e) => setFormData({ ...formData, reminder_enabled: e.target.checked })}
                style={styles.checkbox}
              />
              <span>⏰ Send me a reminder before the event</span>
            </label>
          </div>

          {formData.reminder_enabled && (
            <div style={styles.formGroup}>
              <label style={styles.label}>Reminder Time</label>
              <select
                value={formData.reminder_time}
                onChange={(e) => setFormData({ ...formData, reminder_time: parseInt(e.target.value) })}
                style={styles.select}
              >
                <option value="15">15 minutes before</option>
                <option value="30">30 minutes before</option>
                <option value="60">1 hour before</option>
                <option value="120">2 hours before</option>
                <option value="1440">1 day before</option>
                <option value="2880">2 days before</option>
              </select>
            </div>
          )}

          {/* Add to Calendar */}
          <div style={styles.calendarSection}>
            <button
              type="button"
              onClick={addToCalendar}
              style={styles.calendarBtn}
            >
              📅 Add to Google Calendar
            </button>
          </div>

          {/* Notes */}
          <div style={styles.formGroup}>
            <label style={styles.label}>Notes (optional)</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Any special requirements or questions?"
              style={styles.textarea}
              rows={3}
            />
          </div>

          {/* Actions */}
          <div style={styles.formActions}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} style={styles.submitBtn}>
              {submitting ? 'Confirming...' : '✓ Confirm RSVP'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CancelRSVPModal({ event, userId, onClose, onSuccess }: { event: any; userId: string; onClose: () => void; onSuccess: () => void }) {
  const [reason, setReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const handleCancel = async () => {
    setCancelling(true);

    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase
        .from('event_rsvps')
        .delete()
        .eq('event_id', event.id)
        .eq('user_id', userId);

      if (error) throw error;

      alert('✅ RSVP cancelled successfully.');
      onSuccess();
    } catch (err) {
      console.error('Failed to cancel RSVP:', err);
      alert('Failed to cancel RSVP: ' + (err as Error).message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={{ ...styles.modalContent, maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>Cancel RSVP</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <div style={styles.form}>
          <div style={styles.eventPreview}>
            <strong>{event.title}</strong>
            <p style={{ fontSize: '14px', color: '#666', margin: '4px 0 0 0' }}>
              Are you sure you want to cancel your RSVP?
            </p>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Reason (optional)</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Let the host know why you can't make it..."
              style={styles.textarea}
              rows={3}
            />
          </div>

          <div style={styles.formActions}>
            <button onClick={onClose} style={styles.cancelBtn}>
              Keep RSVP
            </button>
            <button 
              onClick={handleCancel}
              disabled={cancelling}
              style={{ ...styles.submitBtn, background: '#ef4444' }}
            >
              {cancelling ? 'Cancelling...' : 'Yes, Cancel RSVP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Keep all the other modal components (CreateEventModal, ShareEventModal, SponsorEventModal)
// from the previous code - they remain unchanged

function CreateEventModal({ onClose, onSuccess, userId }: { onClose: () => void; onSuccess: () => void; userId?: string }) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'community_service',
    location: '',
    event_date: '',
    event_time: '',
    duration_minutes: 120,
    max_attendees: 25,
    image_url: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      alert('Please log in to create events');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const eventDateTime = `${formData.event_date}T${formData.event_time}:00`;

      const { data, error } = await supabase
        .from('events')
        .insert({
          host_id: userId,
          title: formData.title,
          description: formData.description,
          category: formData.category,
          location: formData.location,
          event_date: eventDateTime,
          duration_minutes: formData.duration_minutes,
          max_attendees: formData.max_attendees,
          image_url: formData.image_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
        })
        .select()
        .single();

      if (error) throw error;

      alert('✅ Event created successfully!');
      onSuccess();
    } catch (err) {
      console.error('Failed to create event:', err);
      alert('Failed to create event: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const hours = Math.floor(formData.duration_minutes / 60);
  const minutes = formData.duration_minutes % 60;
  const tokenEstimate = Math.ceil(formData.duration_minutes / 15) * 5;

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>Create New Event</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Event Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g., River Cleanup Initiative"
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Category *</label>
            <select
              required
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              style={styles.select}
            >
              {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.emoji} {config.label}
                </option>
              ))}
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Description *</label>
            <textarea
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe your event..."
              style={styles.textarea}
              rows={3}
            />
          </div>

          <div style={styles.formRow}>
            <div style={styles.formGroup}>
              <label style={styles.label}>Date *</label>
              <input
                type="date"
                required
                value={formData.event_date}
                onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                style={styles.input}
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Time *</label>
              <input
                type="time"
                required
                value={formData.event_time}
                onChange={(e) => setFormData({ ...formData, event_time: e.target.value })}
                style={styles.input}
              />
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>
              Duration: {hours}h {minutes}m → Earn ~{tokenEstimate} tokens 🪙
            </label>
            <input
              type="range"
              min="15"
              max="480"
              step="15"
              value={formData.duration_minutes}
              onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
              style={styles.slider}
            />
            <div style={styles.sliderLabels}>
              <span>15min</span>
              <span>8hrs</span>
            </div>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Location *</label>
            <input
              type="text"
              required
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g., Central Park"
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Max Attendees</label>
            <input
              type="number"
              min="1"
              value={formData.max_attendees}
              onChange={(e) => setFormData({ ...formData, max_attendees: parseInt(e.target.value) })}
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Image URL (optional)</label>
            <input
              type="url"
              value={formData.image_url}
              onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
              placeholder="https://images.unsplash.com/..."
              style={styles.input}
            />
          </div>

          <div style={styles.formActions}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} style={styles.submitBtn}>
              {submitting ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ShareEventModal({ event, userId, onClose }: { event: any; userId?: string; onClose: () => void }) {
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (searchQuery.trim() === '') {
      setFilteredUsers(users);
    } else {
      const query = searchQuery.toLowerCase();
      setFilteredUsers(
        users.filter(u => 
          u.username.toLowerCase().includes(query) ||
          (u.display_name || '').toLowerCase().includes(query)
        )
      );
    }
  }, [searchQuery, users]);

  const loadUsers = async () => {
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, username, display_name')
        .neq('user_id', userId || '')
        .limit(50);

      if (error) throw error;
      setUsers(data || []);
      setFilteredUsers(data || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const toggleUser = (userId: string) => {
    setSelectedUsers(prev => {
      const newSet = new Set(prev);
      if (newSet.has(userId)) {
        newSet.delete(userId);
      } else {
        newSet.add(userId);
      }
      return newSet;
    });
  };

  const handleShare = async () => {
    if (selectedUsers.size === 0) {
      alert('Please select at least one user');
      return;
    }

    setSending(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const shares = Array.from(selectedUsers).map(sharedWith => ({
        event_id: event.id,
        shared_by: userId!,
        shared_with: sharedWith,
        message: message.trim() || `Check out this event: ${event.title}`,
      }));

      const { error } = await supabase
        .from('event_shares')
        .insert(shares);

      if (error) throw error;

      alert(`✅ Event shared with ${selectedUsers.size} user(s)!`);
      onClose();
    } catch (err) {
      console.error('Failed to share event:', err);
      alert('Failed to share event. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>Share Event</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <div style={styles.shareContent}>
          <div style={styles.eventPreview}>
            <strong>{event.title}</strong>
            <p style={{ fontSize: '14px', color: '#666', margin: '4px 0 0 0' }}>
              {new Date(event.event_date).toLocaleDateString()}
            </p>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Add a message (optional)</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hey! I thought you might be interested in this event..."
              style={styles.textarea}
              rows={2}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>
              Search and select users ({selectedUsers.size} selected)
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or username..."
              style={styles.searchInput}
            />
            <div style={styles.userList}>
              {filteredUsers.length === 0 ? (
                <div style={styles.noResults}>No users found</div>
              ) : (
                filteredUsers.map(user => (
                  <div
                    key={user.user_id}
                    onClick={() => toggleUser(user.user_id)}
                    style={{
                      ...styles.userItem,
                      ...(selectedUsers.has(user.user_id) ? styles.userItemSelected : {}),
                    }}
                  >
                    <div style={styles.userAvatar}>
                      {(user.display_name || user.username).charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={styles.userName}>{user.display_name || user.username}</div>
                      <div style={styles.userUsername}>@{user.username}</div>
                    </div>
                    {selectedUsers.has(user.user_id) && (
                      <div style={styles.checkmark}>✓</div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={styles.formActions}>
            <button onClick={onClose} style={styles.cancelBtn}>
              Cancel
            </button>
            <button 
              onClick={handleShare}
              disabled={sending || selectedUsers.size === 0}
              style={styles.submitBtn}
            >
              {sending ? 'Sharing...' : `Share with ${selectedUsers.size} user(s)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SponsorEventModal({ event, userId, onClose, onSuccess }: { event: any; userId?: string; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    sponsor_name: '',
    sponsor_type: 'business',
    contribution_type: 'refreshments',
    contribution_description: '',
    sponsor_logo_url: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      alert('Please log in to sponsor events');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      );

      const { error } = await supabase
        .from('event_sponsors')
        .insert({
          event_id: event.id,
          sponsor_id: userId,
          ...formData,
          approved: false, // Requires host approval
        });

      if (error) throw error;

      alert('✅ Sponsorship request submitted! Awaiting host approval.');
      onSuccess();
    } catch (err) {
      console.error('Failed to submit sponsorship:', err);
      alert('Failed to submit sponsorship: ' + (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h2 style={styles.modalTitle}>💰 Sponsor Event</h2>
          <button onClick={onClose} style={styles.closeBtn}>✕</button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.eventPreview}>
            <strong>{event.title}</strong>
            <p style={{ fontSize: '14px', color: '#666', margin: '4px 0 0 0' }}>
              {new Date(event.event_date).toLocaleDateString()}
            </p>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Sponsor Name *</label>
            <input
              type="text"
              required
              value={formData.sponsor_name}
              onChange={(e) => setFormData({ ...formData, sponsor_name: e.target.value })}
              placeholder="e.g., Green Earth Initiative, Your Business Name"
              style={styles.input}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Sponsor Type *</label>
            <select
              required
              value={formData.sponsor_type}
              onChange={(e) => setFormData({ ...formData, sponsor_type: e.target.value })}
              style={styles.select}
            >
              <option value="business">🏢 Business</option>
              <option value="organization">🤝 Organization</option>
              <option value="individual">👤 Individual</option>
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>What will you provide? *</label>
            <select
              required
              value={formData.contribution_type}
              onChange={(e) => setFormData({ ...formData, contribution_type: e.target.value })}
              style={styles.select}
            >
              <option value="refreshments">🍕 Refreshments / Food</option>
              <option value="equipment">🛠️ Equipment / Gear</option>
              <option value="supplies">📦 Supplies / Materials</option>
              <option value="venue">🏢 Venue / Space</option>
              <option value="other">💡 Other</option>
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Description *</label>
            <textarea
              required
              value={formData.contribution_description}
              onChange={(e) => setFormData({ ...formData, contribution_description: e.target.value })}
              placeholder="Describe what you'll provide..."
              style={styles.textarea}
              rows={3}
            />
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Logo URL (optional)</label>
            <input
              type="url"
              value={formData.sponsor_logo_url}
              onChange={(e) => setFormData({ ...formData, sponsor_logo_url: e.target.value })}
              placeholder="https://..."
              style={styles.input}
            />
          </div>

          <div style={styles.formActions}>
            <button type="button" onClick={onClose} style={styles.cancelBtn}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} style={styles.submitBtn}>
              {submitting ? 'Submitting...' : 'Submit Sponsorship'}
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
    maxWidth: '1200px',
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
  filterContainer: {
    maxWidth: '1200px',
    margin: '0 auto 32px',
    display: 'flex',
    gap: '12px',
    flexWrap: 'wrap' as const,
  } as React.CSSProperties,
  filterBtn: {
    padding: '10px 20px',
    background: '#fff',
    border: '2px solid #e5e5e5',
    borderRadius: '24px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '600',
    transition: 'all 0.2s',
  } as React.CSSProperties,
  filterBtnActive: {
    background: '#10b981',
    color: '#fff',
    borderColor: '#10b981',
  } as React.CSSProperties,
  featuredSection: {
    maxWidth: '1200px',
    margin: '0 auto 48px',
  } as React.CSSProperties,
  featuredHeader: {
    marginBottom: '24px',
  } as React.CSSProperties,
  featuredTitle: {
    fontSize: '28px',
    fontWeight: 'bold',
    color: '#10b981',
    marginBottom: '8px',
  } as React.CSSProperties,
  featuredSubtitle: {
    fontSize: '16px',
    color: '#666',
  } as React.CSSProperties,
  allEventsSection: {
    maxWidth: '1200px',
    margin: '0 auto',
  } as React.CSSProperties,
  sectionTitle: {
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '24px',
  } as React.CSSProperties,
  loadingText: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '40px',
  } as React.CSSProperties,
  empty: {
    textAlign: 'center' as const,
    color: '#999',
    padding: '40px',
    fontSize: '18px',
  } as React.CSSProperties,
  eventGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
    gap: '24px',
  } as React.CSSProperties,
  card: {
    background: '#fff',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
    transition: 'transform 0.2s, box-shadow 0.2s',
  } as React.CSSProperties,
  cardFeatured: {
    border: '3px solid #10b981',
    boxShadow: '0 4px 16px rgba(16, 185, 129, 0.2)',
  } as React.CSSProperties,
  cardImage: {
    position: 'relative' as const,
    height: '200px',
    overflow: 'hidden',
  } as React.CSSProperties,
  image: {
    width: '100%',
    height: '100%',
    objectFit: 'cover' as const,
  } as React.CSSProperties,
  featuredBadge: {
    position: 'absolute' as const,
    top: '12px',
    right: '12px',
    background: '#10b981',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: '20px',
    fontSize: '12px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  imageActions: {
    position: 'absolute' as const,
    bottom: '12px',
    left: '12px',
    right: '12px',
    display: 'flex',
    gap: '8px',
  } as React.CSSProperties,
  actionBtn: {
    background: 'rgba(255, 255, 255, 0.95)',
    border: '2px solid #e5e5e5',
    borderRadius: '20px',
    padding: '6px 12px',
    fontSize: '13px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'all 0.2s',
    flex: 1,
  } as React.CSSProperties,
  actionBtnLiked: {
    background: '#fee2e2',
    borderColor: '#f87171',
  } as React.CSSProperties,
  cardContent: {
    padding: '20px',
  } as React.CSSProperties,
  categoryBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    borderRadius: '16px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: '12px',
  } as React.CSSProperties,
  cardTitle: {
    fontSize: '20px',
    fontWeight: 'bold',
    color: '#333',
    marginBottom: '8px',
  } as React.CSSProperties,
  cardDescription: {
    fontSize: '14px',
    color: '#666',
    marginBottom: '16px',
    lineHeight: '1.5',
  } as React.CSSProperties,
  sponsorsSection: {
    marginBottom: '16px',
    padding: '12px',
    background: '#f9fafb',
    borderRadius: '8px',
  } as React.CSSProperties,
  sponsorLabel: {
    fontSize: '12px',
    fontWeight: 'bold',
    color: '#666',
    marginBottom: '8px',
  } as React.CSSProperties,
  sponsorTag: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 10px',
    background: '#fff',
    border: '1px solid #e5e5e5',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#333',
    marginRight: '6px',
    marginBottom: '6px',
  } as React.CSSProperties,
  sponsorType: {
    fontSize: '14px',
  } as React.CSSProperties,
  cardDetails: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: '8px',
    marginBottom: '16px',
  } as React.CSSProperties,
  detailItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  } as React.CSSProperties,
  detailIcon: {
    fontSize: '16px',
  } as React.CSSProperties,
  detailText: {
    fontSize: '14px',
    color: '#666',
  } as React.CSSProperties,
  rsvpBtn: {
    width: '100%',
    padding: '12px',
    background: '#10b981',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '16px',
    fontWeight: 'bold',
    cursor: 'pointer',
    transition: 'background 0.2s',
  } as React.CSSProperties,
  rsvpBtnActive: {
    background: '#059669',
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
    maxHeight: '90vh',
    overflow: 'auto',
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
  shareContent: {
    padding: '24px',
  } as React.CSSProperties,
  eventPreview: {
    padding: '16px',
    background: '#f9fafb',
    borderRadius: '8px',
    marginBottom: '20px',
  } as React.CSSProperties,
  formGroup: {
    marginBottom: '20px',
  } as React.CSSProperties,
  formRow: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
  } as React.CSSProperties,
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '600',
    color: '#333',
    marginBottom: '8px',
  } as React.CSSProperties,
  input: {
    width: '100%',
    padding: '12px',
    border: '2px solid #e5e5e5',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box' as const,
  } as React.CSSProperties,
  searchInput: {
    width: '100%',
    padding: '12px',
    border: '2px solid #10b981',
    borderRadius: '8px',
    fontSize: '16px',
    boxSizing: 'border-box' as const,
    marginBottom: '12px',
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
  slider: {
    width: '100%',
    height: '8px',
    borderRadius: '4px',
    outline: 'none',
    cursor: 'pointer',
  } as React.CSSProperties,
  sliderLabels: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '12px',
    color: '#999',
    marginTop: '4px',
  } as React.CSSProperties,
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '15px',
    cursor: 'pointer',
  } as React.CSSProperties,
  checkbox: {
    width: '18px',
    height: '18px',
    cursor: 'pointer',
  } as React.CSSProperties,
  calendarSection: {
    padding: '16px',
    background: '#f0fdf4',
    borderRadius: '8px',
    marginBottom: '20px',
  } as React.CSSProperties,
  calendarBtn: {
    width: '100%',
    padding: '12px',
    background: '#fff',
    border: '2px solid #10b981',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '15px',
    fontWeight: 'bold',
    color: '#10b981',
    transition: 'all 0.2s',
  } as React.CSSProperties,
  userList: {
    maxHeight: '300px',
    overflow: 'auto',
    border: '2px solid #e5e5e5',
    borderRadius: '8px',
    padding: '8px',
  } as React.CSSProperties,
  noResults: {
    textAlign: 'center' as const,
    padding: '20px',
    color: '#999',
  } as React.CSSProperties,
  userItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    borderRadius: '8px',
    cursor: 'pointer',
    transition: 'background 0.2s',
    position: 'relative' as const,
  } as React.CSSProperties,
  userItemSelected: {
    background: '#e6f7f1',
  } as React.CSSProperties,
  userAvatar: {
    width: '40px',
    height: '40px',
    borderRadius: '50%',
    background: '#10b981',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '18px',
    flexShrink: 0,
  } as React.CSSProperties,
  userName: {
    fontWeight: '600',
    fontSize: '14px',
    color: '#333',
  } as React.CSSProperties,
  userUsername: {
    fontSize: '12px',
    color: '#999',
  } as React.CSSProperties,
  checkmark: {
    fontSize: '20px',
    color: '#10b981',
    fontWeight: 'bold',
  } as React.CSSProperties,
  formActions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'flex-end',
    marginTop: '24px',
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
