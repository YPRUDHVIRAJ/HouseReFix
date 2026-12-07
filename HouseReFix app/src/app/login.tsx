import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Button, colors, ErrorMessage, Field, Page, SectionTitle, ui } from '../components/ui';
import { isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../providers/AuthProvider';

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ returnTo?: string | string[]; service?: string | string[] }>();
  const { signIn, signUp, startDemo, isDemo } = useAuth();
  const returnTo = firstParam(params.returnTo);
  const service = firstParam(params.service);
  const [registering, setRegistering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmationMessage, setConfirmationMessage] = useState('');

  const continueAfterLogin = () => {
    if (returnTo === 'booking' && service) {
      router.replace({ pathname: '/booking', params: { service } });
      return;
    }
    if (returnTo === 'bookings') {
      router.replace('/bookings');
      return;
    }
    router.replace('/');
  };

  const submitAuth = async () => {
    setFormError('');
    setConfirmationMessage('');
    if (!email.trim() || !password) {
      setFormError('Enter your email and password to continue.');
      return;
    }
    if (registering && (!name.trim() || !phone.trim())) {
      setFormError('Add your name and phone number to create an account.');
      return;
    }

    setBusy(true);
    try {
      if (registering) {
        const signedIn = await signUp(name.trim(), phone.trim(), email.trim(), password);
        if (signedIn) {
          continueAfterLogin();
        } else {
          setConfirmationMessage('Account created. Confirm your email, then sign in to continue.');
        }
      } else {
        await signIn(email.trim(), password);
        continueAfterLogin();
      }
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Could not continue. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const enterDemo = (role: 'customer' | 'owner') => {
    startDemo(role);
    if (role === 'customer' && returnTo === 'booking' && service) {
      router.replace({ pathname: '/booking', params: { service } });
    } else if (role === 'customer' && returnTo === 'bookings') {
      router.replace('/bookings');
    } else {
      router.replace('/');
    }
  };

  return (
    <Page>
      <Pressable onPress={() => router.back()}><Text style={styles.back}>← Back</Text></Pressable>
      <View style={styles.intro}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>H</Text></View>
        <Text style={styles.eyebrow}>YOUR HOME, IN GOOD HANDS</Text>
        <Text style={styles.title}>{registering ? 'Create your account' : 'Welcome to HouseReFix'}</Text>
        <Text style={styles.subtitle}>
          {returnTo === 'booking'
            ? `Sign in or join us to book ${service || 'a service'} and manage your appointment.`
            : 'Sign in or create an account to book services and keep track of your home appointments.'}
        </Text>
      </View>

      <View style={[ui.card, styles.form]}>
        <SectionTitle
          title={registering ? 'Join HouseReFix' : 'Sign in'}
          subtitle={registering ? 'It only takes a minute.' : 'Use your HouseReFix account to continue.'}
        />
        {registering ? (
          <>
            <Field label="Your name" value={name} onChangeText={setName} placeholder="Full name" autoCapitalize="words" />
            <Field label="Phone number" value={phone} onChangeText={setPhone} placeholder="+91 98765 43210" keyboardType="phone-pad" />
          </>
        ) : null}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          placeholder={registering ? 'At least 6 characters' : 'Your password'}
          secureTextEntry
        />
        {formError ? <ErrorMessage message={formError} /> : null}
        {confirmationMessage ? <Text style={styles.confirmation}>{confirmationMessage}</Text> : null}
        <Button
          title={registering ? 'Create account' : 'Sign in'}
          onPress={() => void submitAuth()}
          loading={busy}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setRegistering(!registering);
            setFormError('');
            setConfirmationMessage('');
          }}
        >
          <Text style={styles.switchText}>
            {registering ? 'Already have an account? Sign in' : 'New to HouseReFix? Create an account'}
          </Text>
        </Pressable>
      </View>

      {!isSupabaseConfigured || isDemo ? (
        <View style={styles.previewCard}>
          <Text style={styles.previewTitle}>Just exploring?</Text>
          <Text style={styles.previewBody}>
            Preview accounts are for trying the interface only. Sample bookings are not real service requests.
          </Text>
          <Button
            title={isDemo ? 'Continue as preview customer' : 'Try customer preview'}
            secondary
            onPress={() => enterDemo('customer')}
          />
          {!isSupabaseConfigured ? (
            <Button title="Preview owner dashboard" secondary onPress={() => enterDemo('owner')} />
          ) : null}
        </View>
      ) : null}
      <Text style={styles.privacyNote}>Your account keeps your service requests and appointment details in one place.</Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  back: { color: colors.green, fontWeight: '700', fontSize: 14 },
  intro: { gap: 10, marginTop: 4 },
  brandMark: { width: 44, height: 44, borderRadius: 15, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  brandMarkText: { color: colors.white, fontSize: 24, fontWeight: '900' },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: colors.ink, fontSize: 29, fontWeight: '800', letterSpacing: -0.7 },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  form: { gap: 16 },
  switchText: { textAlign: 'center', color: colors.green, fontWeight: '700', fontSize: 13, paddingVertical: 6 },
  confirmation: { color: colors.greenDark, backgroundColor: colors.greenLight, padding: 12, borderRadius: 12, fontSize: 13, lineHeight: 19 },
  previewCard: { gap: 11, backgroundColor: '#FFF5E9', borderRadius: 18, padding: 16 },
  previewTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  previewBody: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  privacyNote: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
});
