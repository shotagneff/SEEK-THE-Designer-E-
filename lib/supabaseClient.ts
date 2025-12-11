import { createClient } from '@supabase/supabase-js'

// 開発中は env が読めなくても動くようにフォールバック
const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'https://snuvjploznxvnkvlmhag.supabase.co'
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNudXZqcGxvem54dm5rdmxtaGFnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3NDk0NDMsImV4cCI6MjA4MDMyNTQ0M30.mPUyV_jlPpWbXaKOppxfs1oDazENNzJVyFFBX5q2w0M'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)