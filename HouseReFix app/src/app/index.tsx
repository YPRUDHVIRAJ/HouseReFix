import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';
import { BottomNav } from '../components/BottomNav';
import { Button, colors, ErrorMessage, Field, Page, SectionTitle } from '../components/ui';
import { services } from '../lib/catalog';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../providers/AuthProvider';

export default function HomeScreen() {
  const { session, profile, loading, error, isDemo, signOut } = useAuth();
  const [serviceQuery, setServiceQuery] = useState('');

  if (loading) {
    return (
      <Page>
        <View style={styles.loadingPage}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>H</Text></View>
          <Text style={styles.bodyText}>Loading HouseReFix…</Text>
        </View>
      </Page>
    );
  }

  return (
    <View style={styles.flex}>
      <Page>
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>H</Text></View>
            <Text style={styles.brandName}>HouseReFix</Text>
          </View>
          {session || isDemo ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => void signOut()
                .then(() => { if (isDemo) router.replace('/'); })
                .catch((caught: unknown) => Alert.alert('Sign out failed', String(caught)))}
            >
              <Text style={styles.logout}>{isDemo ? 'Exit preview' : 'Sign out'}</Text>
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => router.push('/login')}>
              <Text style={styles.loginLink}>Sign in</Text>
            </Pressable>
          )}
        </View>
        {isDemo || !isSupabaseConfigured ? (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>
              {isDemo ? 'PREVIEW MODE · Sample data only' : 'BROWSE MODE · Sign in to book a service'}
            </Text>
          </View>
        ) : null}
        {error ? <ErrorMessage message={error} /> : null}
        <View style={styles.homeHero}>
          <Text style={styles.eyebrowLight}>YOUR HOME, IN GOOD HANDS</Text>
          <Text style={styles.homeHeroTitle}>
            {session || isDemo ? `Hi, ${profile?.full_name?.split(' ')[0] || 'there'} 👋` : 'A better home starts here.'}
          </Text>
          <Text style={styles.homeHeroBody}>What can we help you fix today?</Text>
          <View style={styles.heroDecor}><Text style={styles.heroDecorText}>⌂</Text></View>
        </View>
        <View style={styles.sectionHeader}>
          <SectionTitle title="Services" subtitle="Reliable help for every corner of home." />
        </View>
        <Field
          label="Find a service"
          value={serviceQuery}
          onChangeText={setServiceQuery}
          placeholder="Try plumbing or cleaning"
          autoCapitalize="none"
        />
        <View style={styles.serviceGrid}>
          {services
            .filter((service) =>
              `${service.name} ${service.description}`.toLowerCase().includes(serviceQuery.trim().toLowerCase()),
            )
            .map((service) => (
            <Pressable
              key={service.name}
              onPress={() => router.push({ pathname: '/booking', params: { service: service.name } })}
              style={({ pressed }) => [styles.serviceCard, pressed && styles.pressed]}
            >
              <View style={styles.serviceIcon}><Text style={styles.serviceIconText}>{service.icon}</Text></View>
              <Text style={styles.serviceName}>{service.name}</Text>
              <Text style={styles.serviceDescription}>{service.description}</Text>
              <Text style={styles.servicePrice}>{service.price}</Text>
            </Pressable>
          ))}
          {services.every((service) =>
            !`${service.name} ${service.description}`.toLowerCase().includes(serviceQuery.trim().toLowerCase()),
          ) ? (
            <Text style={styles.noServices}>No services match that search. Try another word.</Text>
          ) : null}
        </View>
        {!session && !isDemo ? (
          <View style={styles.loginPrompt}>
            <View style={styles.loginPromptCopy}>
              <Text style={styles.loginPromptTitle}>Ready to book?</Text>
              <Text style={styles.loginPromptBody}>Sign in or create an account to request a service.</Text>
            </View>
            <Button title="Sign in to book" onPress={() => router.push('/login')} />
          </View>
        ) : null}
        {profile?.role === 'owner' || profile?.role === 'superadmin' ? (
          <Link href="/owner" asChild>
            <Pressable style={styles.ownerLink}>
              <Text style={styles.ownerLinkTitle}>Owner dashboard</Text>
              <Text style={styles.ownerLinkBody}>View bookings and manage service requests →</Text>
            </Pressable>
          </Link>
        ) : null}
        <View style={styles.trustCard}>
          <Text style={styles.trustTitle}>Simple, transparent service</Text>
          <Text style={styles.trustBody}>Choose your slot, pay cash after the work is done.</Text>
        </View>
      </Page>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  loadingPage: { minHeight: 250, alignItems: 'center', justifyContent: 'center', gap: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandMark: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: colors.white, fontSize: 20, fontWeight: '900' },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.5 },
  demoBanner: { backgroundColor: '#FFF2DE', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  demoBannerText: { color: '#895C23', fontSize: 10, fontWeight: '800', letterSpacing: 0.6, textAlign: 'center' },
  bodyText: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  loginLink: { color: colors.green, fontSize: 13, fontWeight: '800' },
  loginPrompt: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 18, padding: 16, gap: 12 },
  loginPromptCopy: { gap: 4 },
  loginPromptTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  loginPromptBody: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logout: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  homeHero: { backgroundColor: colors.greenDark, borderRadius: 24, padding: 22, minHeight: 174, overflow: 'hidden', justifyContent: 'center', gap: 9 },
  eyebrowLight: { color: '#B6D7C8', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  homeHeroTitle: { color: colors.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  homeHeroBody: { color: '#D5E7DE', fontSize: 14 },
  heroDecor: { position: 'absolute', right: -10, bottom: -27, opacity: 0.14 },
  heroDecorText: { color: colors.white, fontSize: 150, fontWeight: '900' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  serviceGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  serviceCard: { flexBasis: '45%', flexGrow: 1, minWidth: 140, minHeight: 160, backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: 14 },
  noServices: { color: colors.muted, fontSize: 13, paddingVertical: 12 },
  pressed: { opacity: 0.85 },
  serviceIcon: { width: 37, height: 37, borderRadius: 13, backgroundColor: colors.greenLight, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  serviceIconText: { color: colors.green, fontSize: 20, fontWeight: '800' },
  serviceName: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  serviceDescription: { color: colors.muted, fontSize: 11, marginTop: 4, minHeight: 30 },
  servicePrice: { color: colors.green, fontSize: 11, fontWeight: '700', marginTop: 7 },
  ownerLink: { backgroundColor: '#FFF5E9', padding: 18, borderRadius: 17, gap: 5 },
  ownerLinkTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  ownerLinkBody: { color: colors.muted, fontSize: 12 },
  trustCard: { backgroundColor: colors.greenLight, borderRadius: 17, padding: 17, gap: 5 },
  trustTitle: { color: colors.greenDark, fontSize: 14, fontWeight: '800' },
  trustBody: { color: colors.green, fontSize: 12, lineHeight: 18 },
});
