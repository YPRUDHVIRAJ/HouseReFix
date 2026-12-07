import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BottomNav } from '../components/BottomNav';
import { Button, colors, Page, SectionTitle, ui } from '../components/ui';
import { formatStatus } from '../lib/catalog';
import { Booking, supabase } from '../lib/supabase';
import { useAuth } from '../providers/AuthProvider';

export default function BookingsScreen() {
  const router = useRouter();
  const { session, isDemo, demoBookings, updateDemoBookingStatus } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBookings = useCallback(async () => {
    if (isDemo) return demoBookings;
    if (!supabase || !session) return [];
    const { data, error: queryError } = await supabase
      .from('bookings')
      .select('id, customer_id, service_name, scheduled_at, address, notes, payment_method, status, created_at')
      .eq('customer_id', session.user.id)
      .order('scheduled_at', { ascending: false });
    if (queryError) throw queryError;
    return data;
  }, [session, isDemo, demoBookings]);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setBookings(await fetchBookings());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load your bookings.');
    } finally {
      setLoading(false);
    }
  }, [fetchBookings]);

  useEffect(() => {
    void fetchBookings()
      .then(setBookings)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : 'Could not load your bookings.'))
      .finally(() => setLoading(false));
  }, [fetchBookings]);

  const cancelBooking = async (bookingId: string) => {
    if (isDemo) {
      updateDemoBookingStatus(bookingId, 'cancelled');
      return;
    }
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', bookingId)
      .eq('customer_id', session?.user.id ?? '')
      .eq('status', 'pending');
    if (updateError) Alert.alert('Could not cancel', updateError.message);
    else void loadBookings();
  };

  return (
    <View style={styles.flex}>
      <Page>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>← Home</Text></Pressable>
        <SectionTitle title="My bookings" subtitle="Track your upcoming home services." />
        {!session && !isDemo ? (
          <View style={[ui.card, styles.empty]}>
            <Text style={styles.emptyIcon}>○</Text>
            <Text style={styles.emptyTitle}>Sign in to view bookings</Text>
            <Text style={styles.muted}>Your appointments are private and available after you sign in.</Text>
            <Button title="Sign in" onPress={() => router.push({ pathname: '/login', params: { returnTo: 'bookings' } })} />
          </View>
        ) : null}
        {isDemo ? (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>PREVIEW MODE · Sample bookings only</Text>
          </View>
        ) : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {session && loading ? <Text style={styles.muted}>Loading your bookings…</Text> : null}
        {session && !loading && bookings.length === 0 ? (
          <View style={[ui.card, styles.empty]}>
            <Text style={styles.emptyIcon}>⌂</Text>
            <Text style={styles.emptyTitle}>No bookings yet</Text>
            <Text style={styles.muted}>Your home-care appointments will appear here.</Text>
            <Button title="Explore services" onPress={() => router.replace('/')} />
          </View>
        ) : null}
        {session || isDemo ? bookings.map((booking) => (
          <View style={[ui.card, styles.bookingCard]} key={booking.id}>
            <View style={styles.row}>
              <Text style={styles.service}>{booking.service_name}</Text>
              <View style={styles.statusPill}><Text style={styles.statusText}>{formatStatus(booking.status)}</Text></View>
            </View>
            <Text style={styles.detail}>{new Date(booking.scheduled_at).toLocaleString('en-IN')}</Text>
            <Text style={styles.detail}>{booking.address}</Text>
            <Text style={styles.cash}>Cash payment after service</Text>
            {booking.status === 'pending' ? (
              <Pressable onPress={() => void cancelBooking(booking.id)}>
                <Text style={styles.cancel}>Cancel request</Text>
              </Pressable>
            ) : null}
          </View>
        )) : null}
        {session || isDemo ? <Button title="Book a service" onPress={() => router.push('/')} /> : null}
      </Page>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  back: { color: colors.green, fontSize: 14, fontWeight: '700' },
  demoBanner: { backgroundColor: '#FFF2DE', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  demoBannerText: { color: '#895C23', fontSize: 10, fontWeight: '800', textAlign: 'center' },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  error: { color: colors.red, fontSize: 13 },
  empty: { gap: 13, alignItems: 'flex-start', marginTop: 20 },
  emptyIcon: { color: colors.green, fontSize: 34, fontWeight: '800' },
  emptyTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  bookingCard: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  service: { color: colors.ink, fontSize: 16, fontWeight: '800', flex: 1 },
  statusPill: { backgroundColor: colors.greenLight, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  statusText: { color: colors.greenDark, fontSize: 10, fontWeight: '800' },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  cash: { color: colors.green, fontSize: 12, fontWeight: '700' },
  cancel: { color: colors.red, fontSize: 12, fontWeight: '700', paddingTop: 4 },
});
