import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

// Demo users data
const demoUsers = [
  { email: 'alice@atira.demo', username: 'alice', display_name: 'Alice Johnson', bio: 'Community enthusiast 🌟', tokens: 245 },
  { email: 'bob@atira.demo', username: 'bob', display_name: 'Bob Smith', bio: 'Event organizer extraordinaire', tokens: 180 },
  { email: 'charlie@atira.demo', username: 'charlie', display_name: 'Charlie Brown', bio: 'Content creator & photographer 📸', tokens: 156 },
  { email: 'diana@atira.demo', username: 'diana', display_name: 'Diana Prince', bio: 'Fitness coach | Wellness advocate', tokens: 198 },
  { email: 'evan@atira.demo', username: 'evan', display_name: 'Evan Williams', bio: 'Tech enthusiast | Gamer 🎮', tokens: 142 },
  { email: 'fiona@atira.demo', username: 'fiona', display_name: 'Fiona Apple', bio: 'Book lover | Coffee addict ☕', tokens: 167 },
  { email: 'george@atira.demo', username: 'george', display_name: 'George Martin', bio: 'Musician & producer 🎵', tokens: 133 },
];

const password = 'demo123456';

async function seedDemoData() {
  console.log('🌱 Starting demo data seeding...\n');

  try {
    // Create demo users
    console.log('Creating demo users...');
    const userIds: { [key: string]: string } = {};

    for (const user of demoUsers) {
      // Create auth user
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email: user.email,
        password: password,
        email_confirm: true,
      });

      if (authError && !authError.message.includes('already registered')) {
        console.error(`Failed to create user ${user.email}:`, authError);
        continue;
      }

      const userId = authData?.user?.id;
      if (userId) {
        userIds[user.username] = userId;

        // Create profile
        await supabase.from('profiles').upsert({
          user_id: userId,
          username: user.username,
          display_name: user.display_name,
          bio: user.bio,
          token_balance: user.tokens,
        });

        console.log(`✅ Created user: ${user.email}`);
      }
    }

    // Create posts
    console.log('\nCreating posts...');
    const posts = [
      { author: 'alice', content: 'Just joined Atira! Excited to connect with this amazing community! 🎉', media_url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c' },
      { author: 'bob', content: 'Planning an awesome event for next week. Who\'s interested in a community meetup? 🤝', media_url: 'https://images.unsplash.com/photo-1511578314322-379afb476865' },
      { author: 'charlie', content: 'Captured this beautiful sunset today. Nature never disappoints! 🌅', media_url: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869' },
      { author: 'diana', content: 'Morning workout complete! Remember: consistency is key to reaching your goals 💪', media_url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b' },
      { author: 'evan', content: 'Just finished an epic gaming session. Any other gamers in the community? 🎮', media_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e' },
      { author: 'fiona', content: 'Reading is my escape. What book are you currently reading? 📚', media_url: 'https://images.unsplash.com/photo-1512820790803-83ca734da794' },
      { author: 'george', content: 'Working on some new music. Can\'t wait to share it with you all! 🎵', media_url: 'https://images.unsplash.com/photo-1511379938547-c1f69419868d' },
    ];

    const postIds: string[] = [];

    for (const post of posts) {
      const { data, error } = await supabase.from('posts').insert({
        author_id: userIds[post.author],
        content: post.content,
        media_url: post.media_url,
        media_type: 'image',
      }).select().single();

      if (!error && data) {
        postIds.push(data.id);
      }
    }

    console.log(`✅ Created ${postIds.length} posts`);

    // Create comments
    console.log('\nCreating comments...');
    let commentCount = 0;
    const commentTemplates = [
      'This is awesome!',
      'Love this! 😍',
      'Great post!',
      'Totally agree!',
      'Thanks for sharing!',
      'Inspiring! 🙌',
      'Count me in!',
      'Amazing content!',
      'Can\'t wait!',
      'This made my day!',
    ];

    for (const postId of postIds) {
      const numComments = Math.floor(Math.random() * 8) + 3;
      for (let i = 0; i < numComments; i++) {
        const randomUser = demoUsers[Math.floor(Math.random() * demoUsers.length)];
        await supabase.from('comments').insert({
          post_id: postId,
          author_id: userIds[randomUser.username],
          content: commentTemplates[Math.floor(Math.random() * commentTemplates.length)],
        });
        commentCount++;
      }
    }

    console.log(`✅ Created ${commentCount} comments`);

    // Create events
    console.log('\nCreating events...');
    const events = [
      { host: 'bob', title: 'Community Meetup', description: 'Join us for coffee and networking!', location: '123 Main St, Downtown', date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), max: 25, image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b' },
      { host: 'diana', title: 'Fitness Bootcamp', description: 'High-intensity workout session for all levels', location: 'Central Park', date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), max: 15, image: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438' },
      { host: 'charlie', title: 'Photography Workshop', description: 'Learn the basics of portrait photography', location: 'Studio A, Arts District', date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), max: 10, image: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d' },
      { host: 'fiona', title: 'Book Club Meeting', description: 'Discussing "The Great Gatsby" this month', location: 'Local Library', date: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), max: 20, image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66' },
      { host: 'evan', title: 'Gaming Tournament', description: 'Compete in our monthly esports tournament', location: 'Gaming Lounge', date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), max: 32, image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420' },
      { host: 'george', title: 'Live Music Night', description: 'Local artists performing original music', location: 'The Blue Room', date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000), max: 50, image: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4' },
    ];

    const eventIds: string[] = [];

    for (const event of events) {
      const { data, error } = await supabase.from('events').insert({
        host_id: userIds[event.host],
        title: event.title,
        description: event.description,
        location: event.location,
        event_date: event.date.toISOString(),
        max_attendees: event.max,
        image_url: event.image,
      }).select().single();

      if (!error && data) {
        eventIds.push(data.id);
      }
    }

    console.log(`✅ Created ${eventIds.length} events`);

    // Create event RSVPs
    console.log('\nCreating event RSVPs...');
    let rsvpCount = 0;
    const statuses = ['attending', 'maybe', 'declined'];

    for (const eventId of eventIds) {
      const numRsvps = Math.floor(Math.random() * 5) + 3;
      const usedUsers = new Set<string>();

      for (let i = 0; i < numRsvps; i++) {
        const randomUser = demoUsers[Math.floor(Math.random() * demoUsers.length)];
        if (usedUsers.has(randomUser.username)) continue;

        await supabase.from('event_rsvps').insert({
          event_id: eventId,
          user_id: userIds[randomUser.username],
          status: statuses[Math.floor(Math.random() * statuses.length)],
        });

        usedUsers.add(randomUser.username);
        rsvpCount++;
      }
    }

    console.log(`✅ Created ${rsvpCount} RSVPs`);

    // Create sponsors
    console.log('\nCreating sponsors...');
    const sponsors = [
      { user: 'bob', name: 'Tech Solutions Inc', description: 'Innovative software solutions for businesses', website: 'https://techsolutions.example.com', logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623' },
      { user: 'diana', name: 'FitLife Gym', description: 'Your fitness journey starts here', website: 'https://fitlife.example.com', logo: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48' },
      { user: 'fiona', name: 'BookWorm Cafe', description: 'Coffee, books, and community', website: 'https://bookworm.example.com', logo: 'https://images.unsplash.com/photo-1521017432531-fbd92d768814' },
      { user: 'george', name: 'Sound Studios', description: 'Professional music recording and production', website: 'https://soundstudios.example.com', logo: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04' },
    ];

    for (const sponsor of sponsors) {
      await supabase.from('sponsors').insert({
        user_id: userIds[sponsor.user],
        name: sponsor.name,
        description: sponsor.description,
        website_url: sponsor.website,
        logo_url: sponsor.logo,
        views_count: Math.floor(Math.random() * 500) + 100,
        clicks_count: Math.floor(Math.random() * 50) + 10,
      });
    }

    console.log(`✅ Created ${sponsors.length} sponsors`);

    // Create token transactions
    console.log('\nCreating token transactions...');
    const reasons = ['post_created', 'comment_created', 'event_rsvp', 'daily_login'];
    const amounts = { post_created: 10, comment_created: 5, event_rsvp: 15, daily_login: 3 };
    let txCount = 0;

    for (const user of demoUsers) {
      const numTx = Math.floor(Math.random() * 15) + 8;
      for (let i = 0; i < numTx; i++) {
        const reason = reasons[Math.floor(Math.random() * reasons.length)] as keyof typeof amounts;
        await supabase.from('token_transactions').insert({
          user_id: userIds[user.username],
          amount: amounts[reason],
          reason: reason,
          description: `${reason.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}`,
          created_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        });
        txCount++;
      }
    }

    console.log(`✅ Created ${txCount} token transactions`);

    console.log('\n🎉 Demo data seeded successfully!\n');
    console.log('Test accounts (all use password: demo123456):');
    demoUsers.forEach(u => console.log(`- ${u.email} (${u.tokens} tokens)`));

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

seedDemoData();
