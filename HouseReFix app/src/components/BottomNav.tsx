import { usePathname, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../providers/AuthProvider';
import { colors } from './ui';

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, session, isDemo } = useAuth();
  const isOwner = profile?.role === 'owner' || profile?.role === 'superadmin';
  const isSignedIn = Boolean(session || isDemo);
  const items = [
    { label: 'Home', path: '/', icon: '⌂' },
    {
      label: isOwner ? 'Dashboard' : isSignedIn ? 'Bookings' : 'Sign in',
      path: isOwner ? '/owner' : isSignedIn ? '/bookings' : '/login',
      icon: isOwner ? '▦' : isSignedIn ? '▤' : '→',
    },
    { label: isSignedIn ? 'Account' : 'Help', path: '/account', icon: '○' },
  ];

  return (
    <View style={styles.bar}>
      {items.map((item) => {
        const active = pathname === item.path;
        return (
          <Pressable
            accessibilityRole="button"
            key={item.path}
            onPress={() => router.replace(item.path)}
            style={styles.item}
          >
            <Text style={[styles.icon, active && styles.active]}>{item.icon}</Text>
            <Text style={[styles.label, active && styles.active]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 12,
    paddingBottom: 10,
  },
  item: { alignItems: 'center', gap: 3, minWidth: 84 },
  icon: { color: colors.muted, fontSize: 19, fontWeight: '700' },
  label: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  active: { color: colors.green },
});
