import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AppRole,
  Booking,
  BookingStatus,
  isSupabaseConfigured,
  supabase,
  UserProfile,
} from '../lib/supabase';

type AuthContextValue = {
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  isDemo: boolean;
  demoBookings: Booking[];
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, phone: string, email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  reloadProfile: () => Promise<void>;
  startDemo: (role: 'customer' | 'owner') => void;
  createDemoBooking: (booking: Omit<Booking, 'id' | 'created_at' | 'customer_id' | 'status'>) => void;
  updateDemoBookingStatus: (bookingId: string, status: BookingStatus) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function getDemoBooking(): Booking {
  const scheduledAt = new Date();
  scheduledAt.setDate(scheduledAt.getDate() + 1);
  scheduledAt.setHours(11, 0, 0, 0);

  return {
    id: 'demo-booking-1',
    customer_id: 'demo-customer',
    service_name: 'Plumbing',
    scheduled_at: scheduledAt.toISOString(),
    address: '24 Green Park, Bengaluru',
    notes: 'Kitchen tap is leaking.',
    payment_method: 'cash',
    status: 'pending',
    created_at: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [demoRole, setDemoRole] = useState<Extract<AppRole, 'customer' | 'owner'> | null>(null);
  const [demoBookings, setDemoBookings] = useState<Booking[]>([getDemoBooking()]);

  const isDemo = !session && demoRole !== null;
  const visibleProfile = useMemo(
    () => profile ?? (
      isDemo
        ? {
            id: 'demo-customer',
            full_name: demoRole === 'owner' ? 'Kiran Rao' : 'Asha Menon',
            phone: demoRole === 'owner' ? '+91 90000 12345' : '+91 98765 43210',
            role: demoRole,
          }
        : null
    ),
    [profile, isDemo, demoRole],
  );

  const loadProfile = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role')
      .eq('id', userId)
      .single();

    if (profileError) throw profileError;
    setProfile(data);
  }, []);

  const reloadProfile = useCallback(async () => {
    if (!session) return;
    try {
      await loadProfile(session.user.id);
      setError(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load your profile.');
    }
  }, [loadProfile, session]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let active = true;
    const initialize = async () => {
      const { data, error: sessionError } = await client.auth.getSession();
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      if (data.session) {
        try {
          await loadProfile(data.session.user.id);
        } catch (caught) {
          setError(caught instanceof Error ? caught.message : 'Could not load your profile.');
        }
      }
      setLoading(false);
    };

    void initialize();
    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setError(null);
        setLoading(false);
        return;
      }
      void loadProfile(nextSession.user.id).catch((caught: unknown) => {
        setError(caught instanceof Error ? caught.message : 'Could not load your profile.');
      });
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase has not been configured.');
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) throw authError;
    setDemoRole(null);
  }, []);

  const signUp = useCallback(
    async (name: string, phone: string, email: string, password: string) => {
      if (!supabase) throw new Error('Supabase has not been configured.');
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name, phone } },
      });
      if (authError) throw authError;
      setDemoRole(null);
      return Boolean(data.session);
    },
    [],
  );

  const signOut = useCallback(async () => {
    setDemoRole(null);
    if (supabase && session) {
      const { error: authError } = await supabase.auth.signOut();
      if (authError) throw authError;
    }
  }, [session]);

  const startDemo = useCallback((role: 'customer' | 'owner') => {
    setProfile(null);
    setDemoRole(role);
  }, []);

  const createDemoBooking = useCallback(
    (booking: Omit<Booking, 'id' | 'created_at' | 'customer_id' | 'status'>) => {
      setDemoBookings((current) => [
        {
          ...booking,
          id: `demo-booking-${Date.now()}`,
          customer_id: 'demo-customer',
          status: 'pending',
          created_at: new Date().toISOString(),
        },
        ...current,
      ]);
    },
    [],
  );

  const updateDemoBookingStatus = useCallback((bookingId: string, status: BookingStatus) => {
    setDemoBookings((current) =>
      current.map((booking) => booking.id === bookingId ? { ...booking, status } : booking),
    );
  }, []);

  const value = useMemo(
    () => ({
      session,
      profile: visibleProfile,
      loading,
      error,
      isDemo,
      demoBookings,
      signIn,
      signUp,
      signOut,
      reloadProfile,
      startDemo,
      createDemoBooking,
      updateDemoBookingStatus,
    }),
    [
      session,
      visibleProfile,
      loading,
      error,
      isDemo,
      demoBookings,
      signIn,
      signUp,
      signOut,
      reloadProfile,
      startDemo,
      createDemoBooking,
      updateDemoBookingStatus,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used within AuthProvider.');
  return value;
}
