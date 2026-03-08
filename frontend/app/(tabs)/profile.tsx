import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface MenuItem {
  icon: IconName;
  label: string;
  route: string;
}

export default function ProfileScreen() {
  const { colors, isDark, themeMode, setThemeMode } = useTheme();
  const { user, logout } = useAuth();
  const router = useRouter();
  const [showThemeOptions, setShowThemeOptions] = useState(false);

  const menuItems: MenuItem[] = [
    { icon: 'account-circle-outline', label: 'Personal Information', route: '/personal-info' },
    { icon: 'bank-outline', label: 'Bank Details', route: '/bank-accounts' },
    { icon: 'translate', label: 'Language Preferences', route: 'language' },
    { icon: 'help-circle-outline', label: 'Help & Support', route: '/help-support' },
    { icon: 'file-document-outline', label: 'Terms & Conditions', route: '/terms' },
    { icon: 'share-variant-outline', label: 'Share App', route: 'share' },
  ];

  const handleMenuPress = (route: string) => {
    if (route === 'share') {
      Share.share({
        message: 'Download Manguram Rewards App and start earning rewards from your spice packets! https://manguram.app/download',
      });
    } else if (route === 'language') {
      Alert.alert('Language', 'Select your preferred language', [
        { text: 'English', onPress: () => Alert.alert('Language set to English') },
        { text: 'हिंदी', onPress: () => Alert.alert('भाषा हिंदी में सेट की गई') },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      router.push(route as any);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => { logout(); router.replace('/login'); } },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Profile</Text>

        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={styles.avatarText}>{(user?.name || 'U')[0].toUpperCase()}</Text>
          </View>
          <Text style={[styles.profileName, { color: colors.textMain }]}>{user?.name || 'User'}</Text>
          <Text style={[styles.profilePhone, { color: colors.textMuted }]}>+91 {user?.phone}</Text>
          <View style={[styles.memberBadge, { backgroundColor: colors.surfaceHighlight }]}>
            <MaterialCommunityIcons name="star" size={14} color={colors.secondary} />
            <Text style={[styles.badgeText, { color: colors.secondary }]}>{user?.membership || 'Standard Member'}</Text>
          </View>
          <Text style={[styles.memberSince, { color: colors.textMuted }]}>Member since {user?.member_since || 'N/A'}</Text>
        </View>

        {/* Dark Mode */}
        <View style={[styles.themeCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.themeRow}>
            <MaterialCommunityIcons name="theme-light-dark" size={22} color={colors.textMain} />
            <Text style={[styles.themeLabel, { color: colors.textMain }]}>Dark Mode</Text>
            <Switch
              testID="dark-mode-switch"
              value={isDark}
              onValueChange={(v) => setThemeMode(v ? 'dark' : 'light')}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor="#fff"
            />
          </View>
          <TouchableOpacity testID="theme-options-btn" onPress={() => setShowThemeOptions(!showThemeOptions)} style={styles.themeToggle}>
            <Text style={[styles.themeOptionLabel, { color: colors.textMuted }]}>
              Theme: {themeMode === 'system' ? 'System' : themeMode === 'dark' ? 'Dark' : 'Light'}
            </Text>
            <MaterialCommunityIcons name={showThemeOptions ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
          </TouchableOpacity>
          {showThemeOptions && (
            <View style={styles.themeOptions}>
              {(['light', 'dark', 'system'] as const).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  testID={`theme-${mode}`}
                  style={[styles.themeOptionBtn, { backgroundColor: themeMode === mode ? colors.surfaceHighlight : 'transparent', borderColor: themeMode === mode ? colors.primary : colors.border }]}
                  onPress={() => { setThemeMode(mode); setShowThemeOptions(false); }}
                >
                  <MaterialCommunityIcons
                    name={mode === 'light' ? 'white-balance-sunny' : mode === 'dark' ? 'moon-waning-crescent' : 'cellphone'}
                    size={18}
                    color={themeMode === mode ? colors.primary : colors.textMuted}
                  />
                  <Text style={[styles.themeOptionText, { color: themeMode === mode ? colors.primary : colors.textMain }]}>
                    {mode.charAt(0).toUpperCase() + mode.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Menu */}
        <View style={[styles.menuCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {menuItems.map((item, idx) => (
            <TouchableOpacity
              key={item.label}
              testID={`menu-${item.route.replace(/\//g, '')}`}
              style={[styles.menuItem, idx < menuItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}
              onPress={() => handleMenuPress(item.route)}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name={item.icon} size={22} color={colors.textMuted} />
              <Text style={[styles.menuLabel, { color: colors.textMain }]}>{item.label}</Text>
              <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Logout */}
        <TouchableOpacity testID="logout-btn" style={[styles.logoutBtn, { borderColor: colors.error }]} onPress={handleLogout}>
          <MaterialCommunityIcons name="logout" size={20} color={colors.error} />
          <Text style={[styles.logoutText, { color: colors.error }]}>Logout</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  screenTitle: { fontSize: 24, fontWeight: '700', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  profileCard: { marginHorizontal: 20, borderRadius: 16, padding: 24, borderWidth: 1, alignItems: 'center', marginBottom: 16 },
  avatar: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { color: '#fff', fontSize: 28, fontWeight: '700' },
  profileName: { fontSize: 20, fontWeight: '700' },
  profilePhone: { fontSize: 14, marginTop: 4 },
  memberBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 12, gap: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  memberSince: { fontSize: 12, marginTop: 8 },
  themeCard: { marginHorizontal: 20, borderRadius: 16, padding: 16, borderWidth: 1, marginBottom: 16 },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  themeLabel: { flex: 1, fontSize: 16, fontWeight: '600' },
  themeToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 8 },
  themeOptionLabel: { fontSize: 13 },
  themeOptions: { marginTop: 12, gap: 8 },
  themeOptionBtn: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, borderWidth: 1, gap: 10 },
  themeOptionText: { fontSize: 14, fontWeight: '500' },
  menuCard: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, overflow: 'hidden', marginBottom: 16 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  menuLabel: { flex: 1, fontSize: 15, fontWeight: '500' },
  logoutBtn: { marginHorizontal: 20, borderRadius: 12, borderWidth: 1.5, padding: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  logoutText: { fontSize: 16, fontWeight: '600' },
});
