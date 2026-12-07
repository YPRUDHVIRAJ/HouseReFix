import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { BottomNav } from '../components/BottomNav';
import { Button, colors, Page, ui } from '../components/ui';
import { useAuth } from '../providers/AuthProvider';

export default function AccountScreen() {
  const router = useRouter();
  const { profile, session, isDemo, signOut } = useAuth();
  const isSignedIn = Boolean(session || isDemo);
  const isOwner = profile?.role === 'owner' || profile?.role === 'superadmin';
  const ownerPhone = process.env.EXPO_PUBLIC_OWNER_WHATSAPP?.replace(/\D/g, '');

  const contactOwner = async () => {
    if (!ownerPhone) {
      Alert.alert('Contact HouseReFix', 'The owner contact number has not been configured yet.');
      return;
    }

    try {
      await Linking.openURL(`https://wa.me/${ownerPhone}?text=${encodeURIComponent('Hello HouseReFix, I need help with a service booking.')}`);
    } catch (caught) {
      Alert.alert('Could not open WhatsApp', caught instanceof Error ? caught.message : 'Please try again.');
    }
  };

  const exitAccount = async () => {
    try {
      await signOut();
      router.replace('/');
    } catch (caught) {
      Alert.alert('Sign out failed', caught instanceof Error ? caught.message : 'Please try again.');
    }
  };

  return (
    <View style={styles.flex}>
      <Page>
        <Text style={styles.eyebrow}>YOUR SPACE</Text>
        <Text style={styles.title}>Account</Text>
        {!isSignedIn ? (
          <View style={styles.guestPrompt}>
            <Text style={styles.guestTitle}>Sign in to book a service</Text>
            <Text style={styles.guestBody}>Create an account to request services and keep track of your appointments.</Text>
            <Button title="Sign in or create account" onPress={() => router.push('/login')} />
          </View>
        ) : null}
        {isDemo ? (
          <View style={styles.demoBanner}>
            <Text style={styles.demoBannerText}>PREVIEW MODE · Account details are examples</Text>
          </View>
        ) : null}
        {isSignedIn ? (
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{profile?.full_name?.trim().charAt(0).toUpperCase() || 'H'}</Text>
            </View>
            <View style={styles.profileCopy}>
              <Text style={styles.name}>{profile?.full_name || 'HouseReFix customer'}</Text>
              <Text style={styles.phone}>{profile?.phone || 'Add a phone number to your profile'}</Text>
              <View style={styles.rolePill}>
                <Text style={styles.roleText}>{isOwner ? 'SERVICE OWNER' : 'CUSTOMER'}</Text>
              </View>
            </View>
            <Text style={styles.chevron}>›</Text>
          </View>
        ) : null}

        <Text style={styles.sectionLabel}>YOUR HOUSE REFIX</Text>
        <View style={ui.card}>
          {isSignedIn ? (
            <AccountRow
              icon="▤"
              title="My bookings"
              subtitle="Check appointment status and details"
              onPress={() => router.push('/bookings')}
            />
          ) : (
            <AccountRow
              icon="⌂"
              title="Browse services"
              subtitle="Explore home care and repairs"
              onPress={() => router.replace('/')}
            />
          )}
          {isOwner ? (
            <AccountRow
              icon="▦"
              title="Owner dashboard"
              subtitle="Manage service requests"
              onPress={() => router.push('/owner')}
              separator
            />
          ) : null}
        </View>

        <Text style={styles.sectionLabel}>HELP & PAYMENT</Text>
        <View style={ui.card}>
          <AccountRow
            icon="?"
            title="Contact HouseReFix"
            subtitle="Chat with us on WhatsApp"
            onPress={() => void contactOwner()}
          />
          <View style={styles.paymentRow}>
            <View style={styles.rowIcon}><Text style={styles.rowIconText}>₹</Text></View>
            <View style={styles.rowCopy}>
              <Text style={styles.rowTitle}>Cash after service</Text>
              <Text style={styles.rowSubtitle}>No online payment needed</Text>
            </View>
            <Text style={styles.cashTag}>CASH</Text>
          </View>
        </View>

        <View style={styles.promiseCard}>
          <Text style={styles.promiseIcon}>✦</Text>
          <View style={styles.rowCopy}>
            <Text style={styles.promiseTitle}>A home that feels taken care of</Text>
            <Text style={styles.promiseSubtitle}>Our team is here whenever you need a hand.</Text>
          </View>
        </View>
        {isSignedIn ? (
          <Button
            title={isDemo ? 'Exit preview' : 'Sign out'}
            secondary
            onPress={() => void exitAccount()}
          />
        ) : null}
      </Page>
      <BottomNav />
    </View>
  );
}

function AccountRow({
  icon,
  title,
  subtitle,
  onPress,
  separator = false,
}: {
  icon: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  separator?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.accountRow, separator && styles.separator]}
    >
      <View style={styles.rowIcon}><Text style={styles.rowIconText}>{icon}</Text></View>
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSubtitle}>{subtitle}</Text>
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '800', letterSpacing: -0.7 },
  demoBanner: { backgroundColor: '#FFF2DE', borderRadius: 12, paddingVertical: 9, paddingHorizontal: 12 },
  guestPrompt: { backgroundColor: colors.greenDark, borderRadius: 19, padding: 18, gap: 11 },
  guestTitle: { color: colors.white, fontSize: 17, fontWeight: '800' },
  guestBody: { color: '#D5E7DE', fontSize: 12, lineHeight: 18 },
  demoBannerText: { color: '#895C23', fontSize: 10, fontWeight: '800', textAlign: 'center' },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: colors.greenDark, borderRadius: 21, padding: 18 },
  avatar: { width: 52, height: 52, borderRadius: 18, backgroundColor: '#D5E7DE', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.greenDark, fontSize: 21, fontWeight: '900' },
  profileCopy: { flex: 1, gap: 4 },
  name: { color: colors.white, fontSize: 16, fontWeight: '800' },
  phone: { color: '#C8DFD3', fontSize: 12 },
  rolePill: { alignSelf: 'flex-start', marginTop: 4, backgroundColor: '#23644A', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  roleText: { color: '#D5E7DE', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  sectionLabel: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.1, marginBottom: -11 },
  accountRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12 },
  separator: { borderTopWidth: 1, borderTopColor: colors.line, marginTop: 8, paddingTop: 8 },
  rowIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.greenLight, alignItems: 'center', justifyContent: 'center' },
  rowIconText: { color: colors.green, fontSize: 16, fontWeight: '800' },
  rowCopy: { flex: 1, gap: 4 },
  rowTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  rowSubtitle: { color: colors.muted, fontSize: 11 },
  chevron: { color: colors.muted, fontSize: 22, fontWeight: '400' },
  paymentRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.line, marginTop: 8, paddingTop: 8 },
  cashTag: { color: colors.green, backgroundColor: colors.greenLight, fontSize: 9, fontWeight: '900', letterSpacing: 0.6, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 6 },
  promiseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFF2DE', borderRadius: 17, padding: 16 },
  promiseIcon: { color: '#C17830', fontSize: 22 },
  promiseTitle: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  promiseSubtitle: { color: colors.muted, fontSize: 11, lineHeight: 16 },
});
