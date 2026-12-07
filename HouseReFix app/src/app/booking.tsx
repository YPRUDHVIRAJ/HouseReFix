import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { Button, colors, ErrorMessage, Field, Page, SectionTitle, ui } from '../components/ui';
import { services } from '../lib/catalog';
import { supabase } from '../lib/supabase';
import { useAuth } from '../providers/AuthProvider';

const slots = ['09:00', '11:00', '13:00', '15:00', '17:00'];

function getNextDates() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index + 1);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return {
      key: dateKey,
      weekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
      day: date.getDate(),
      month: date.toLocaleDateString('en-IN', { month: 'short' }),
    };
  });
}

export default function BookingScreen() {
  const { service: serviceParam } = useLocalSearchParams<{ service?: string }>();
  const router = useRouter();
  const { session, profile, isDemo, createDemoBooking } = useAuth();
  const dates = useMemo(() => getNextDates(), []);
  const [service, setService] = useState(
    services.find((item) => item.name === serviceParam)?.name ?? services[0].name,
  );
  const [date, setDate] = useState(dates[0].key);
  const [slot, setSlot] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!session && !isDemo) {
    return (
      <Page>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>← Back to services</Text></Pressable>
        <View style={styles.authGate}>
          <View style={styles.lockIcon}><Text style={styles.lockText}>⌑</Text></View>
          <Text style={styles.gateTitle}>Sign in to book</Text>
          <Text style={styles.gateBody}>
            Create an account or sign in to choose your appointment time and request {service.toLowerCase()} service.
          </Text>
          <Button
            title="Sign in or create account"
            onPress={() => router.push({ pathname: '/login', params: { returnTo: 'booking', service } })}
          />
          <Text style={styles.gateFootnote}>Your booking details stay linked to your account.</Text>
        </View>
      </Page>
    );
  }

  const submitBooking = async () => {
    setError('');
    if ((!supabase || !session) && !isDemo) {
      setError('Sign in before placing a booking.');
      return;
    }
    if (!slot || !address.trim()) {
      setError('Choose a time and enter your service address.');
      return;
    }
    setBusy(true);
    try {
      const scheduledAt = new Date(`${date}T${slot}:00`).toISOString();
      if (isDemo) {
        createDemoBooking({
          service_name: service,
          scheduled_at: scheduledAt,
          address: address.trim(),
          notes: notes.trim(),
          payment_method: 'cash',
        });
        router.replace('/bookings');
        return;
      }

      if (!supabase || !session) {
        throw new Error('Sign in before placing a booking.');
      }

      const { data, error: bookingError } = await supabase
        .from('bookings')
        .insert({
          customer_id: session.user.id,
          service_name: service,
          scheduled_at: scheduledAt,
          address: address.trim(),
          notes: notes.trim(),
          payment_method: 'cash',
        })
        .select('id, service_name, scheduled_at, address, notes, status')
        .single();

      if (bookingError) throw bookingError;

      const ownerPhone = process.env.EXPO_PUBLIC_OWNER_WHATSAPP?.replace(/\D/g, '');
      if (ownerPhone) {
        const message = [
          'New HouseReFix booking',
          `Customer: ${profile?.full_name || 'Customer'}`,
          `Phone: ${profile?.phone || 'Not provided'}`,
          `Service: ${data.service_name}`,
          `Slot: ${new Date(data.scheduled_at).toLocaleString('en-IN')}`,
          `Address: ${data.address}`,
          data.notes ? `Notes: ${data.notes}` : '',
          'Payment: Cash',
        ].filter(Boolean).join('\n');

        try {
          await Linking.openURL(`https://wa.me/${ownerPhone}?text=${encodeURIComponent(message)}`);
        } catch {
          Alert.alert(
            'Booking confirmed',
            'The owner can see your booking in the app, but WhatsApp could not be opened on this device.',
          );
        }
      } else {
        Alert.alert(
          'Booking confirmed',
          'The owner can see your booking in the app. Add EXPO_PUBLIC_OWNER_WHATSAPP to enable the WhatsApp handoff.',
        );
      }
      router.replace('/bookings');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not place your booking. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <Pressable onPress={() => router.back()}><Text style={styles.back}>← Back</Text></Pressable>
      {isDemo ? (
        <View style={styles.demoBanner}>
          <Text style={styles.demoBannerText}>PREVIEW MODE · This booking stays on this device</Text>
        </View>
      ) : null}
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>BOOK A SERVICE</Text>
        <Text style={styles.title}>Let&apos;s find a time.</Text>
        <Text style={styles.subtitle}>Choose a service and a convenient slot.</Text>
      </View>
      <View style={ui.card}>
        <SectionTitle title="What do you need?" subtitle="Select one service." />
        <View style={styles.chips}>
          {services.map((item) => (
            <Pressable
              key={item.name}
              onPress={() => setService(item.name)}
              style={[styles.chip, service === item.name && styles.selectedChip]}
            >
              <Text style={[styles.chipText, service === item.name && styles.selectedChipText]}>{item.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={ui.card}>
        <SectionTitle title="Pick a day" subtitle="Available appointments for the next 7 days." />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dateList}>
          {dates.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => setDate(item.key)}
              style={[styles.dateChip, date === item.key && styles.selectedChip]}
            >
              <Text style={[styles.dateWeekday, date === item.key && styles.selectedChipText]}>{item.weekday}</Text>
              <Text style={[styles.dateDay, date === item.key && styles.selectedChipText]}>{item.day}</Text>
              <Text style={[styles.dateMonth, date === item.key && styles.selectedChipText]}>{item.month}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      <View style={ui.card}>
        <SectionTitle title="Choose a time" />
        <View style={styles.chips}>
          {slots.map((item) => (
            <Pressable
              key={item}
              onPress={() => setSlot(item)}
              style={[styles.slot, slot === item && styles.selectedChip]}
            >
              <Text style={[styles.chipText, slot === item && styles.selectedChipText]}>{item}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View style={ui.card}>
        <SectionTitle title="Service address" subtitle="Where should our professional meet you?" />
        <Field label="Full address" value={address} onChangeText={setAddress} placeholder="House / flat, street, area" multiline />
        <Field label="Anything we should know? (optional)" value={notes} onChangeText={setNotes} placeholder="Share a few details about the work" multiline />
      </View>
      <View style={styles.paymentCard}>
        <View style={styles.paymentBadge}><Text style={styles.cashIcon}>₹</Text></View>
        <View style={styles.paymentCopy}>
          <Text style={styles.paymentTitle}>Pay by cash</Text>
          <Text style={styles.subtitle}>Pay the professional after the service is complete.</Text>
        </View>
        <Text style={styles.check}>✓</Text>
      </View>
      <View style={styles.reviewCard}>
        <Text style={styles.reviewLabel}>YOUR APPOINTMENT</Text>
        <Text style={styles.reviewTitle}>{service}</Text>
        <Text style={styles.subtitle}>
          {new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
          {slot ? ` · ${slot}` : ' · Choose a time'}
        </Text>
      </View>
      {error ? <ErrorMessage message={error} /> : null}
      <Button title="Confirm booking" onPress={() => void submitBooking()} loading={busy} />
      <Text style={styles.disclaimer}>
        {isDemo
          ? 'Preview bookings use sample data only and are not sent to a service professional.'
          : 'WhatsApp opens with your booking details for you to send to the owner. The owner can also view new requests in the app.'}
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  back: { color: colors.green, fontWeight: '700', fontSize: 14 },
  authGate: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 22, padding: 22, marginTop: 32, gap: 14 },
  lockIcon: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.greenLight, alignItems: 'center', justifyContent: 'center' },
  lockText: { color: colors.green, fontSize: 27, fontWeight: '800' },
  gateTitle: { color: colors.ink, fontSize: 23, fontWeight: '800' },
  gateBody: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  gateFootnote: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  demoBanner: { backgroundColor: '#FFF2DE', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  demoBannerText: { color: '#895C23', fontSize: 10, fontWeight: '800', textAlign: 'center' },
  heading: { gap: 6 },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginTop: 8 },
  chip: { paddingVertical: 10, paddingHorizontal: 13, borderRadius: 13, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  selectedChip: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  selectedChipText: { color: colors.white },
  dateList: { gap: 9, paddingTop: 10 },
  dateChip: { width: 65, minHeight: 80, alignItems: 'center', justifyContent: 'center', gap: 2, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  dateWeekday: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  dateDay: { color: colors.ink, fontSize: 19, fontWeight: '800' },
  dateMonth: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  slot: { minWidth: 74, alignItems: 'center', paddingVertical: 11, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  paymentCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.greenLight, borderRadius: 17, padding: 16 },
  paymentBadge: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  cashIcon: { color: colors.green, fontSize: 18, fontWeight: '800' },
  paymentCopy: { flex: 1, gap: 3 },
  paymentTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  check: { color: colors.green, fontSize: 18, fontWeight: '900' },
  reviewCard: { backgroundColor: colors.ink, borderRadius: 18, padding: 18, gap: 6 },
  reviewLabel: { color: '#A8C9B6', fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  reviewTitle: { color: colors.white, fontSize: 17, fontWeight: '800' },
  disclaimer: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
});
