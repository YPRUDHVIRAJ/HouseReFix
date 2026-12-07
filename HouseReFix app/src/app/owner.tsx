import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BottomNav } from '../components/BottomNav';
import { Button, colors, ErrorMessage, Page, ui } from '../components/ui';
import { formatStatus } from '../lib/catalog';
import { Booking, BookingCustomer, BookingStatus, supabase } from '../lib/supabase';
import { useAuth } from '../providers/AuthProvider';

type OwnerBooking = Booking & { customer: BookingCustomer | undefined };
type BookingFilter = 'all' | 'pending' | 'active' | 'completed';

const filters: { label: string; value: BookingFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'New', value: 'pending' },
  { label: 'Active', value: 'active' },
  { label: 'Completed', value: 'completed' },
];

export default function OwnerScreen() {
  const router = useRouter();
  const { profile, isDemo, demoBookings, updateDemoBookingStatus } = useAuth();
  const [bookings, setBookings] = useState<OwnerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<BookingFilter>('all');

  const fetchBookings = useCallback(async () => {
    if (!supabase) return [];
    const { data, error: queryError } = await supabase
      .from('bookings')
      .select('id, customer_id, service_name, scheduled_at, address, notes, payment_method, status, created_at')
      .order('created_at', { ascending: false });
    if (queryError) throw queryError;
    const customerIds = [...new Set(data.map((booking) => booking.customer_id))];
    const { data: customers, error: customerError } = customerIds.length
      ? await supabase.from('profiles').select('id, full_name, phone').in('id', customerIds)
      : { data: [], error: null };
    if (customerError) throw customerError;
    const byId = new Map(customers.map((customer) => [customer.id, customer]));
    return data.map((booking) => ({ ...booking, customer: byId.get(booking.customer_id) }));
  }, []);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setBookings(await fetchBookings());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load bookings.');
    } finally {
      setLoading(false);
    }
  }, [fetchBookings]);

  useEffect(() => {
    if (profile?.role !== 'owner' && profile?.role !== 'superadmin') {
      return;
    }
    if (isDemo) return;
    let active = true;
    const client = supabase;
    if (!client) return;
    void fetchBookings()
      .then((data) => { if (active) setBookings(data); })
      .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : 'Could not load bookings.'); })
      .finally(() => { if (active) setLoading(false); });
    const channel = client
      .channel('owner-bookings-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        void fetchBookings()
          .then((data) => { if (active) setBookings(data); })
          .catch((caught: unknown) => { if (active) setError(caught instanceof Error ? caught.message : 'Could not refresh bookings.'); });
      })
      .subscribe();
    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [fetchBookings, profile?.role, isDemo]);

  const updateStatus = async (bookingId: string, status: BookingStatus) => {
    if (isDemo) {
      updateDemoBookingStatus(bookingId, status);
      return;
    }
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', bookingId);
    if (updateError) Alert.alert('Could not update booking', updateError.message);
    else void loadBookings();
  };

  if (profile?.role !== 'owner' && profile?.role !== 'superadmin') {
    return (
      <Page>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>← Home</Text></Pressable>
        <View style={[ui.card, styles.denied]}>
          <Text style={styles.title}>Owner access only</Text>
          <Text style={styles.muted}>Ask your HouseReFix administrator to grant your account owner access.</Text>
          <Button title="Back to home" onPress={() => router.replace('/')} />
        </View>
      </Page>
    );
  }

  const visibleBookings: OwnerBooking[] = isDemo
    ? demoBookings.map((booking) => ({
        ...booking,
        customer: { id: 'demo-customer', full_name: 'Asha Menon', phone: '+91 98765 43210' },
      }))
    : bookings;
  const pendingCount = visibleBookings.filter((booking) => booking.status === 'pending').length;
  const confirmedCount = visibleBookings.filter((booking) => booking.status === 'confirmed' || booking.status === 'in_progress').length;
  const completedCount = visibleBookings.filter((booking) => booking.status === 'completed').length;
  const filteredBookings = visibleBookings.filter((booking) =>
    filter === 'all'
      ? true
      : filter === 'active'
        ? booking.status === 'confirmed' || booking.status === 'in_progress'
        : booking.status === filter,
  );

  return (
    <View style={styles.flex}>
    <Page>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>HOUSEREFIX BUSINESS</Text>
        <Text style={styles.title}>Good morning, {profile?.full_name?.split(' ')[0] || 'Owner'}</Text>
        <Text style={styles.muted}>Here&apos;s what&apos;s happening with your services today.</Text>
      </View>
      {isDemo ? (
        <View style={styles.demoBanner}>
          <Text style={styles.demoBannerText}>PREVIEW MODE · Status changes are not saved</Text>
        </View>
      ) : null}
      <View style={styles.summary}>
        <Text style={styles.summaryEyebrow}>NEW REQUESTS</Text>
        <Text style={styles.summaryCount}>{String(pendingCount).padStart(2, '0')}</Text>
        <Text style={styles.summaryText}>Need your attention</Text>
        <View style={styles.summaryDot}><Text style={styles.summaryDotText}>●</Text></View>
      </View>
      <View style={styles.metricRow}>
        <View style={[ui.card, styles.metricCard]}>
          <Text style={styles.metricIcon}>◷</Text>
          <Text style={styles.metricCount}>{confirmedCount}</Text>
          <Text style={styles.metricLabel}>Active jobs</Text>
        </View>
        <View style={[ui.card, styles.metricCard]}>
          <Text style={styles.metricIcon}>✓</Text>
          <Text style={styles.metricCount}>{completedCount}</Text>
          <Text style={styles.metricLabel}>Completed</Text>
        </View>
      </View>
      <View style={styles.filterHeader}>
        <Text style={styles.sectionTitle}>Service requests</Text>
        <Text style={styles.muted}>{visibleBookings.length} total</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterList}>
        {filters.map((item) => (
          <Pressable
            key={item.value}
            accessibilityRole="button"
            onPress={() => setFilter(item.value)}
            style={[styles.filterChip, filter === item.value && styles.filterChipActive]}
          >
            <Text style={[styles.filterText, filter === item.value && styles.filterTextActive]}>
              {item.label}{item.value === 'pending' ? ` ${pendingCount}` : ''}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      {error ? <ErrorMessage message={error} /> : null}
      {loading && !isDemo ? <Text style={styles.muted}>Loading bookings…</Text> : null}
      {!loading && filteredBookings.length === 0 ? (
        <View style={[ui.card, styles.empty]}>
          <Text style={styles.emptyTitle}>{visibleBookings.length ? 'No requests in this category' : 'No service requests yet'}</Text>
          <Text style={styles.muted}>{visibleBookings.length ? 'Choose another filter to see more bookings.' : 'New customer bookings will show up here.'}</Text>
        </View>
      ) : null}
      {filteredBookings.map((booking) => (
        <View key={booking.id} style={[ui.card, styles.bookingCard]}>
          <View style={styles.row}>
            <Text style={styles.service}>{booking.service_name}</Text>
            <Text style={styles.status}>{formatStatus(booking.status)}</Text>
          </View>
          <Text style={styles.detail}>📅 {new Date(booking.scheduled_at).toLocaleString('en-IN')}</Text>
          <Text style={styles.detail}>📍 {booking.address}</Text>
          <Text style={styles.detail}>Customer: {booking.customer?.full_name || 'HouseReFix customer'}</Text>
          {booking.customer?.phone ? <Text style={styles.detail}>Phone: {booking.customer.phone}</Text> : null}
          {booking.notes ? <Text style={styles.notes}>Note: {booking.notes}</Text> : null}
          <Text style={styles.cash}>Payment: cash</Text>
          {booking.status === 'pending' ? (
            <View style={styles.actions}>
              <View style={styles.actionButton}><Button title="Confirm" onPress={() => void updateStatus(booking.id, 'confirmed')} /></View>
              <Pressable onPress={() => void updateStatus(booking.id, 'cancelled')} style={styles.cancelButton}>
                <Text style={styles.cancelText}>Decline</Text>
              </Pressable>
            </View>
          ) : booking.status === 'confirmed' || booking.status === 'in_progress' ? (
            <Button
              title={booking.status === 'confirmed' ? 'Mark in progress' : 'Mark completed'}
              onPress={() => void updateStatus(booking.id, booking.status === 'confirmed' ? 'in_progress' : 'completed')}
            />
          ) : null}
        </View>
      ))}
      {!isDemo ? (
        <Button title="Refresh bookings" secondary onPress={() => void loadBookings()} loading={loading && bookings.length > 0} />
      ) : null}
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
  heading: { gap: 6 },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '800', letterSpacing: -0.7 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  denied: { marginTop: 30, gap: 14 },
  summary: { position: 'relative', backgroundColor: colors.greenDark, borderRadius: 20, padding: 20, minHeight: 140, overflow: 'hidden', justifyContent: 'center', gap: 3 },
  summaryEyebrow: { color: '#C8DFD3', fontSize: 9, fontWeight: '800', letterSpacing: 1.2 },
  summaryCount: { color: colors.white, fontSize: 42, fontWeight: '800', lineHeight: 48 },
  summaryText: { color: '#C8DFD3', fontSize: 12 },
  summaryDot: { position: 'absolute', right: -20, bottom: -34, width: 140, height: 140, borderRadius: 70, backgroundColor: '#23644A', alignItems: 'center', justifyContent: 'center' },
  summaryDotText: { color: colors.orange, fontSize: 48, opacity: 0.9 },
  metricRow: { flexDirection: 'row', gap: 11 },
  metricCard: { flex: 1, minWidth: 0, gap: 6 },
  metricIcon: { color: colors.green, fontSize: 16, fontWeight: '800' },
  metricCount: { color: colors.ink, fontSize: 23, fontWeight: '800' },
  metricLabel: { color: colors.muted, fontSize: 11 },
  filterHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800' },
  filterList: { gap: 8, paddingRight: 10 },
  filterChip: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 18, paddingHorizontal: 13, paddingVertical: 9 },
  filterChipActive: { backgroundColor: colors.green, borderColor: colors.green },
  filterText: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  filterTextActive: { color: colors.white },
  empty: { gap: 8 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: '800' },
  bookingCard: { gap: 11 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  service: { color: colors.ink, fontSize: 16, fontWeight: '800', flex: 1 },
  status: { color: colors.green, fontSize: 11, fontWeight: '800' },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  notes: { color: colors.ink, backgroundColor: colors.cream, padding: 10, borderRadius: 10, fontSize: 12, lineHeight: 18 },
  cash: { color: colors.green, fontSize: 12, fontWeight: '700' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 2 },
  actionButton: { flex: 1 },
  cancelButton: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 18, backgroundColor: '#FBECEB', borderRadius: 15 },
  cancelText: { color: colors.red, fontSize: 13, fontWeight: '800' },
});
