import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, FlatList, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;
const FILTERS = ['all', 'redeem', 'withdrawal', 'reward'];
const FILTER_LABELS: Record<string, string> = { all: 'All', redeem: 'Redemptions', withdrawal: 'Withdrawals', reward: 'Rewards' };

export default function ActivityScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const [filter, setFilter] = useState('all');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchTxns = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/api/wallet/transactions`, { headers, params: { type: filter } });
      setTransactions(res.data);
    } catch (e) { /* silent */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [token, filter]);

  useEffect(() => { setLoading(true); fetchTxns(); }, [fetchTxns]);

  const onRefresh = () => { setRefreshing(true); fetchTxns(); };

  const groupByDate = (txns: any[]) => {
    const groups: Record<string, any[]> = {};
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    txns.forEach((t) => {
      const d = new Date(t.date).toDateString();
      const label = d === today ? 'Today' : d === yesterday ? 'Yesterday' : new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      if (!groups[label]) groups[label] = [];
      groups[label].push(t);
    });
    return Object.entries(groups);
  };

  const grouped = groupByDate(transactions);

  const renderTxn = (txn: any) => (
    <View key={txn.txn_id} testID={`activity-txn-${txn.txn_id}`} style={[styles.txnCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.txnIcon, { backgroundColor: txn.type === 'redeem' ? '#dcfce7' : txn.type === 'withdrawal' ? '#fef3c7' : '#dbeafe' }]}>
        <MaterialCommunityIcons
          name={txn.type === 'redeem' ? 'ticket-confirmation' : txn.type === 'withdrawal' ? 'bank-transfer-out' : 'gift'}
          size={20}
          color={txn.type === 'redeem' ? '#15803d' : txn.type === 'withdrawal' ? '#d97706' : '#2563eb'}
        />
      </View>
      <View style={styles.txnInfo}>
        <Text style={[styles.txnTitle, { color: colors.textMain }]} numberOfLines={1}>{txn.title}</Text>
        <Text style={[styles.txnSub, { color: colors.textMuted }]}>
          {new Date(txn.date).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} • {txn.txn_id}
        </Text>
      </View>
      <View style={styles.txnRight}>
        <Text style={[styles.txnAmount, { color: txn.type === 'withdrawal' ? colors.error : colors.success }]}>
          {txn.type === 'withdrawal' ? '-' : '+'}₹{txn.amount}
        </Text>
        <View style={[styles.statusBadge, { backgroundColor: txn.status === 'success' ? '#dcfce7' : '#fef3c7' }]}>
          <Text style={[styles.statusText, { color: txn.status === 'success' ? '#15803d' : '#d97706' }]}>
            {txn.status === 'success' ? 'Success' : 'Processing'}
          </Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <Text style={[styles.screenTitle, { color: colors.textMain }]}>Recent Activity</Text>
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f}
            testID={`filter-${f}`}
            style={[styles.filterChip, { backgroundColor: filter === f ? colors.primary : colors.surface, borderColor: filter === f ? colors.primary : colors.border }]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.filterText, { color: filter === f ? '#fff' : colors.textMuted }]}>{FILTER_LABELS[f]}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      ) : transactions.length === 0 ? (
        <View style={styles.emptyState}>
          <MaterialCommunityIcons name="history" size={56} color={colors.textMuted} />
          <Text style={[styles.emptyTitle, { color: colors.textMain }]}>No transactions</Text>
          <Text style={[styles.emptySub, { color: colors.textMuted }]}>Your transaction history will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={grouped}
          keyExtractor={([label]) => label}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          renderItem={({ item: [label, txns] }) => (
            <View style={styles.group}>
              <Text style={[styles.groupLabel, { color: colors.textMuted }]}>{label}</Text>
              {txns.map(renderTxn)}
            </View>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  screenTitle: { fontSize: 24, fontWeight: '700', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 16 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  filterText: { fontSize: 13, fontWeight: '600' },
  loader: { flex: 1, justifyContent: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  emptyTitle: { fontSize: 18, fontWeight: '600', marginTop: 16 },
  emptySub: { fontSize: 14, marginTop: 4 },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },
  group: { marginBottom: 20 },
  groupLabel: { fontSize: 13, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase' },
  txnCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 8 },
  txnIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  txnInfo: { flex: 1 },
  txnTitle: { fontSize: 14, fontWeight: '600' },
  txnSub: { fontSize: 11, marginTop: 2 },
  txnRight: { alignItems: 'flex-end' },
  txnAmount: { fontSize: 15, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 4 },
  statusText: { fontSize: 10, fontWeight: '600' },
});
