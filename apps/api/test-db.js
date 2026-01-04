import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Explicitly load .env from current directory
dotenv.config({ path: join(__dirname, '.env') });

console.log('Loading environment from:', join(__dirname, '.env'));

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing environment variables!');
  console.error('Please create apps/api/.env with:');
  console.error('  SUPABASE_URL=https://your-project.supabase.co');
  console.error('  SUPABASE_SERVICE_KEY=your-secret-key');
  process.exit(1);
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

async function testConnection() {
  console.log('Testing Supabase connection...\n');
  
  try {
    const { data: profiles, error: profileError } = await supabase
      .from('profiles')
      .select('count');
    
    if (profileError) throw profileError;
    console.log('✅ Profiles table accessible');

    const { data: posts, error: postError } = await supabase
      .from('posts')
      .select('count');
    
    if (postError) throw postError;
    console.log('✅ Posts table accessible');

    const { data: events, error: eventError } = await supabase
      .from('events')
      .select('count');
    
    if (eventError) throw eventError;
    console.log('✅ Events table accessible');

    console.log('\n🎉 Database connection successful!');
    console.log('Ready to seed demo data.');
    
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
  }
}

testConnection();
