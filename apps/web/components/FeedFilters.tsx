'use client';

interface FeedFiltersProps {
  activeFilter: 'all' | 'following' | 'trending';
  onFilterChange: (filter: 'all' | 'following' | 'trending') => void;
  selectedCategory?: string;
  onCategoryChange?: (category: string) => void;
}

const CATEGORIES = [
  { value: 'all', label: 'All Categories', emoji: '📋' },
  { value: 'community_service', label: 'Community Service', emoji: '🌱' },
  { value: 'fitness_wellness', label: 'Fitness & Wellness', emoji: '🏃' },
  { value: 'arts_culture', label: 'Arts & Culture', emoji: '🎨' },
  { value: 'professional_development', label: 'Professional', emoji: '💼' },
  { value: 'gaming_entertainment', label: 'Gaming', emoji: '🎮' },
  { value: 'food_dining', label: 'Food & Dining', emoji: '🍕' },
  { value: 'education_learning', label: 'Education', emoji: '📚' },
  { value: 'social_recreational', label: 'Social', emoji: '🎉' },
];

export default function FeedFilters({
  activeFilter,
  onFilterChange,
  selectedCategory = 'all',
  onCategoryChange,
}: FeedFiltersProps) {
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      {/* Filter Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '0.75rem',
          marginBottom: '1rem',
          borderBottom: '2px solid #e5e7eb',
          paddingBottom: '0.5rem',
        }}
      >
        {(['all', 'following', 'trending'] as const).map((filter) => (
          <button
            key={filter}
            onClick={() => onFilterChange(filter)}
            style={{
              padding: '0.5rem 1rem',
              background: activeFilter === filter ? '#667eea' : 'transparent',
              color: activeFilter === filter ? 'white' : '#6b7280',
              border: 'none',
              borderRadius: '6px',
              fontWeight: activeFilter === filter ? '600' : '500',
              cursor: 'pointer',
              textTransform: 'capitalize',
              transition: 'all 0.2s',
            }}
          >
            {filter === 'all' && '📋 All Posts'}
            {filter === 'following' && '👥 Following'}
            {filter === 'trending' && '🔥 Trending'}
          </button>
        ))}
      </div>

      {/* Category Filter */}
      {onCategoryChange && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => onCategoryChange(cat.value)}
              style={{
                padding: '0.4rem 0.75rem',
                background: selectedCategory === cat.value ? '#f3f4f6' : 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '20px',
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.25rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#667eea';
              }}
              onMouseLeave={(e) => {
                if (selectedCategory !== cat.value) {
                  e.currentTarget.style.borderColor = '#e5e7eb';
                }
              }}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
