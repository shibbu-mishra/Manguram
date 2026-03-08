import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { useAuth } from '../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

const NOTIF_ICONS: Record<string, string> = {
  coupon: 'ticket-confirmation',
  withdrawal: 'bank-transfer-out',
  offer: 'tag-heart',
  general: 'bell',
};
const NOTIF_COLORS: Record<string, string> = {
  coupon: '#dcfce7',
  withdrawal: '#fef3c7',
  offer: '#dbeafe',
  general: '#f3e8ff',
};
const NOTIF_ICON_COLORS: Record<string, string> = {
  coupon: '#15803d',
  withdrawal: '#d97706',
  offer: '#2563eb',
  general: '#7c3aed',
};

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/notifications`, { headers });
      setNotifications(res.data.notifications);
    } catch (e) {}
    finally { setLoading(false); setRefreshing(false); }
  }, [token]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const markRead = async (id: string) => {
    try {
      await axios.post(`${API}/api/notifications/read/${id}`, {}, { headers });
      setNotifications((prev) => prev.map((n) => n.notification_id === id ? { ...n, read: true } : n));
    } catch (e) {}
  };

  const markAllRead = async () => {
    try {
      await axios.post(`${API}/api/notifications/read-all`, {}, { headers });
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (e) {}
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity testID="notif-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Notifications</Text>
        <TouchableOpacity testID="mark-all-read-btn" onPress={markAllRead}>
          <Text style={[styles.markAll, { color: colors.primary }]}>Read All</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : notifications.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="bell-off-outline" size={56} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.textMain }]}>No notifications</Text>
          <Text style={[styles.emptySub, { color: colors.textMuted }]}>You're all caught up!</Text>
        </View>
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.notification_id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifications(); }} tintColor={colors.primary} />}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`notif-${item.notification_id}`}
              style={[styles.notifCard, {
                backgroundColor: item.read ? colors.surface : colors.surfaceHighlight,
                borderColor: colors.border,
              }]}
              onPress={() => markRead(item.notification_id)}
              activeOpacity={0.7}
            >
              <View style={[styles.notifIcon, { backgroundColor: NOTIF_COLORS[item.type] || NOTIF_COLORS.general }]}>
                <MaterialCommunityIcons
                  name={(NOTIF_ICONS[item.type] || 'bell') as any}
                  size={20}
                  color={NOTIF_ICON_COLORS[item.type] || NOTIF_ICON_COLORS.general}
                />
              </View>
              <View style={styles.notifContent}>
                <Text style={[styles.notifTitle, { color: colors.textMain }]}>{item.title}</Text>
                <Text style={[styles.notifDesc, { color: colors.textMuted }]} numberOfLines={2}>{item.description}</Text>
                <Text style={[styles.notifTime, { color: colors.textMuted }]}>
                  {new Date(item.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
              {!item.read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '700' },
  markAll: { fontSize: 13, fontWeight: '600' },
  loader: { flex: 1, justifyContent: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  emptySub: { fontSize: 14, marginTop: 4 },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  notifCard: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 8, gap: 12 },
  notifIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  notifContent: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: '600' },
  notifDesc: { fontSize: 13, marginTop: 2, lineHeight: 18 },
  notifTime: { fontSize: 11, marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
