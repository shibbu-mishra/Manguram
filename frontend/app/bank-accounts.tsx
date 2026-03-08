import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { useAuth } from '../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function BankAccountsScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const router = useRouter();
  const [methods, setMethods] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchMethods = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/wallet/payout-methods`, { headers });
      setMethods(res.data);
    } catch (e) {}
    finally { setLoading(false); setRefreshing(false); }
  }, [token]);

  useEffect(() => { fetchMethods(); }, [fetchMethods]);

  const handleDelete = (id: string, name: string) => {
    Alert.alert('Remove Account', `Remove ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: async () => {
          try {
            await axios.delete(`${API}/api/wallet/payout-methods/${id}`, { headers });
            setMethods((prev) => prev.filter((m) => m.method_id !== id));
          } catch (e) { Alert.alert('Error', 'Failed to remove'); }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity testID="bank-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Bank Details</Text>
        <TouchableOpacity testID="add-bank-btn" onPress={() => router.push('/add-payout')}>
          <MaterialCommunityIcons name="plus-circle" size={28} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : (
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchMethods(); }} tintColor={colors.primary} />}
          contentContainerStyle={styles.list}
        >
          {methods.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="bank-off" size={56} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.textMain }]}>No accounts saved</Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>Add a bank account or UPI to withdraw</Text>
              <TouchableOpacity testID="empty-add-btn" style={[styles.addBtn, { backgroundColor: colors.primary }]} onPress={() => router.push('/add-payout')}>
                <Text style={styles.addBtnText}>Add Account</Text>
              </TouchableOpacity>
            </View>
          ) : (
            methods.map((m) => (
              <View key={m.method_id} testID={`bank-card-${m.method_id}`} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.iconWrap, { backgroundColor: colors.surfaceHighlight }]}>
                  <MaterialCommunityIcons name={m.type === 'bank' ? 'bank' : 'cellphone'} size={24} color={colors.primary} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.cardName, { color: colors.textMain }]}>{m.type === 'bank' ? m.bank_name : 'UPI'}</Text>
                  <Text style={[styles.cardDetail, { color: colors.textMuted }]}>
                    {m.type === 'bank' ? `${m.account_holder} • XXXX ${m.account_number.slice(-4)}` : m.upi_id}
                  </Text>
                  {m.type === 'bank' && m.ifsc ? <Text style={[styles.cardIfsc, { color: colors.textMuted }]}>IFSC: {m.ifsc}</Text> : null}
                </View>
                <TouchableOpacity testID={`delete-${m.method_id}`} onPress={() => handleDelete(m.method_id, m.type === 'bank' ? m.bank_name : m.upi_id)} style={styles.deleteBtn}>
                  <MaterialCommunityIcons name="delete-outline" size={22} color={colors.error} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '700' },
  loader: { flex: 1, justifyContent: 'center' },
  list: { paddingHorizontal: 20, paddingBottom: 32 },
  emptyState: { alignItems: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  emptySub: { fontSize: 14, marginTop: 4, marginBottom: 24 },
  addBtn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  addBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 12, gap: 12 },
  iconWrap: { width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '600' },
  cardDetail: { fontSize: 13, marginTop: 2 },
  cardIfsc: { fontSize: 11, marginTop: 2 },
  deleteBtn: { padding: 8 },
});
