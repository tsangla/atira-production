export interface User { 
  id: string; 
  email: string; 
  username: string | null; 
  created_at: string; 
} 
 
export interface Profile { 
  user_id: string; 
  username: string | null; 
  display_name: string | null; 
  bio: string | null; 
  avatar_url: string | null; 
  token_balance: number; 
  created_at: string; 
  updated_at: string; 
} 
