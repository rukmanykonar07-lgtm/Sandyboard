import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { secureAuthStorage } from './secure-auth-storage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Expo SecureStore is native-only. The browser build exists for local preview
// and Playwright, so keep preview sessions in memory and never persist tokens
// to browser storage. Native sessions use the encrypted SecureStore adapter.
const previewSession = new Map<string, string>();
const previewAuthStorage = {
  getItem: async (key: string) => previewSession.get(key) ?? null,
  setItem: async (key: string, value: string) => { previewSession.set(key, value); },
  removeItem: async (key: string) => { previewSession.delete(key); },
};

export const supabase =
  url && publishableKey
    ? createClient<Database>(url, publishableKey, {
        auth: {
          storage: Platform.OS === 'web' ? previewAuthStorage : secureAuthStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export const isSupabaseConfigured = supabase !== null;
