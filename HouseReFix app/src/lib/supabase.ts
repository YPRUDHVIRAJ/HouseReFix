import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;

export type AppRole = 'customer' | 'owner' | 'superadmin';

export type UserProfile = {
  id: string;
  full_name: string;
  phone: string;
  role: AppRole;
};

export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type Booking = {
  id: string;
  customer_id: string;
  service_name: string;
  scheduled_at: string;
  address: string;
  notes: string;
  payment_method: 'cash';
  status: BookingStatus;
  created_at: string;
};

export type BookingCustomer = {
  id: string;
  full_name: string;
  phone: string;
};
