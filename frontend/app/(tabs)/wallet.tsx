import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, TextInput,
  Modal, ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function WalletScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const router = useRouter();
  const [wallet, setWallet] = useState({ balance: 0, lifetime_earnings: 0 });
  const [payoutMethods, setPayoutMethods] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<any>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [lastTxnId, setLastTxnId] = useState('');

  const headers = { Authorization: `Bearer ${token}` };

  const fetchData = useCallback(async () => {
    try {
      const [walletRes, methodsRes, txnRes] = await Promise.all([
        axios.get(`${API}/api/wallet`, { headers }),
        axios.get(`${API}/api/wallet/payout-methods`, { headers }),
        axios.get(`${API}/api/wallet/transactions?type=withdrawal`, { headers }),
      ]);
      setWallet(walletRes.data);
      setPayoutMethods(methodsRes.data);
      setWithdrawals(txnRes.data);
    } catch (e) { /* silent */ }
    finally { setLoading(false); setRefreshing(false); }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = () => { setRefreshing(true); fetchData(); };

  const handleWithdraw = () => {
    const amt = parseFloat(withdrawAmount);
    if (!amt || amt <= 0) {
      Alert.alert('Error', 'Enter a valid amount');
      return;
    }
    if (amt > wallet.balance) {
      Alert.alert('Error', 'Insufficient balance');
      return;
    }
    if (payoutMethods.length === 0) {
      Alert.alert('No Payout Method', 'Add a bank account or UPI ID first', [
        { text: 'Add Now', onPress: () => router.push('/add-payout') },
        { text: 'Cancel' },
      ]);
      return;
    }
    setSelectedMethod(payoutMethods[0]);
    setShowWithdrawModal(true);
  };

  const confirmWithdraw = async () => {
    if (!selectedMethod) return;
    setWithdrawing(true);
    try {
      const res = await axios.post(`${API}/api/wallet/withdraw`, {
        amount: parseFloat(withdrawAmount),
        payout_method_id: selectedMethod.method_id,
      }, { headers });
      setLastTxnId(res.data.transaction_id);
      setShowWithdrawModal(false);
      setShowSuccessModal(true);
      setWithdrawAmount('');
      fetchData();
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Withdrawal failed');
    } finally {
      setWithdrawing(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Wallet</Text>

        {/* Balance Card */}
        <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.balanceLabel}>Available Balance</Text>
          <Text style={styles.balanceAmount}>₹{wallet.balance.toLocaleString('en-IN')}</Text>
          <View style={styles.balanceDivider} />
          <View style={styles.earningsRow}>
            <MaterialCommunityIcons name="trending-up" size={18} color="rgba(255,255,255,0.8)" />
            <Text style={styles.earningsText}>Lifetime: ₹{wallet.lifetime_earnings.toLocaleString('en-IN')}</Text>
          </View>
        </View>

        {/* Withdraw Section */}
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.textMain }]}>Withdraw Funds</Text>
          <View style={[styles.amountInput, { borderColor: colors.border, backgroundColor: colors.background }]}>
            <Text style={[styles.rupee, { color: colors.textMuted }]}>₹</Text>
            <TextInput
              testID="withdraw-amount-input"
              style={[styles.amountField, { color: colors.textMain }]}
              placeholder="Enter amount"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={withdrawAmount}
              onChangeText={setWithdrawAmount}
            />
          </View>
          <TouchableOpacity
            testID="withdraw-btn"
            style={[styles.withdrawBtn, { backgroundColor: colors.primary }]}
            onPress={handleWithdraw}
            activeOpacity={0.8}
          >
            <Text style={styles.withdrawBtnText}>Withdraw</Text>
          </TouchableOpacity>
        </View>

        {/* Saved Accounts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Saved Accounts</Text>
            <TouchableOpacity testID="add-payout-btn" onPress={() => router.push('/add-payout')}>
              <MaterialCommunityIcons name="plus-circle" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
          {payoutMethods.length === 0 ? (
            <TouchableOpacity
              testID="add-payout-card"
              style={[styles.addCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={() => router.push('/add-payout')}
            >
              <MaterialCommunityIcons name="bank-plus" size={32} color={colors.textMuted} />
              <Text style={[styles.addCardText, { color: colors.textMuted }]}>Add bank account or UPI ID</Text>
            </TouchableOpacity>
          ) : (
            payoutMethods.map((m) => (
              <View key={m.method_id} testID={`payout-${m.method_id}`} style={[styles.methodCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <MaterialCommunityIcons
                  name={m.type === 'bank' ? 'bank' : 'cellphone'}
                  size={24}
                  color={colors.primary}
                />
                <View style={styles.methodInfo}>
                  <Text style={[styles.methodName, { color: colors.textMain }]}>
                    {m.type === 'bank' ? m.bank_name : 'UPI'}
                  </Text>
                  <Text style={[styles.methodDetail, { color: colors.textMuted }]}>
                    {m.type === 'bank' ? `XXXX ${m.account_number.slice(-4)}` : m.upi_id}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Withdrawal History */}
        <View style={[styles.section, { marginBottom: 32 }]}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Withdrawal History</Text>
          {withdrawals.length === 0 ? (
            <Text style={[styles.noData, { color: colors.textMuted }]}>No withdrawals yet</Text>
          ) : (
            withdrawals.map((w) => (
              <View key={w.txn_id} testID={`wdrl-${w.txn_id}`} style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.historyLeft}>
                  <Text style={[styles.historyTitle, { color: colors.textMain }]}>{w.title}</Text>
                  <Text style={[styles.historyDate, { color: colors.textMuted }]}>{new Date(w.date).toLocaleDateString('en-IN')}</Text>
                </View>
                <View style={styles.historyRight}>
                  <Text style={[styles.historyAmount, { color: colors.error }]}>-₹{w.amount}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: w.status === 'success' ? '#dcfce7' : '#fef3c7' }]}>
                    <Text style={[styles.statusText, { color: w.status === 'success' ? '#15803d' : '#d97706' }]}>
                      {w.status === 'success' ? 'Completed' : 'Processing'}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Withdraw Confirmation Modal */}
      <Modal visible={showWithdrawModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <Text style={[styles.modalTitle, { color: colors.textMain }]}>Confirm Withdrawal</Text>
            <Text style={[styles.modalAmount, { color: colors.primary }]}>₹{withdrawAmount}</Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>Select payout method:</Text>
            {payoutMethods.map((m) => (
              <TouchableOpacity
                key={m.method_id}
                testID={`select-method-${m.method_id}`}
                style={[styles.methodOption, {
                  borderColor: selectedMethod?.method_id === m.method_id ? colors.primary : colors.border,
                  backgroundColor: selectedMethod?.method_id === m.method_id ? colors.surfaceHighlight : 'transparent',
                }]}
                onPress={() => setSelectedMethod(m)}
              >
                <MaterialCommunityIcons name={m.type === 'bank' ? 'bank' : 'cellphone'} size={20} color={colors.primary} />
                <Text style={[styles.methodOptionText, { color: colors.textMain }]}>
                  {m.type === 'bank' ? `${m.bank_name} - XXXX${m.account_number.slice(-4)}` : m.upi_id}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              testID="confirm-withdraw-btn"
              style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
              onPress={confirmWithdraw}
              disabled={withdrawing}
            >
              {withdrawing ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmBtnText}>Confirm</Text>}
            </TouchableOpacity>
            <TouchableOpacity testID="cancel-withdraw-btn" onPress={() => setShowWithdrawModal(false)} style={styles.cancelBtn}>
              <Text style={[styles.cancelText, { color: colors.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Success Modal */}
      <Modal visible={showSuccessModal} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <View style={[styles.successCircle, { backgroundColor: '#dcfce7' }]}>
              <MaterialCommunityIcons name="check-circle" size={56} color="#15803d" />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textMain }]}>Withdrawal Successful</Text>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>Transaction ID: {lastTxnId}</Text>
            <TouchableOpacity
              testID="success-ok-btn"
              style={[styles.confirmBtn, { backgroundColor: colors.primary }]}
              onPress={() => setShowSuccessModal(false)}
            >
              <Text style={styles.confirmBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center' },
  screenTitle: { fontSize: 24, fontWeight: '700', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  balanceCard: { marginHorizontal: 20, borderRadius: 16, padding: 24, marginBottom: 20 },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 4 },
  balanceAmount: { color: '#fff', fontSize: 36, fontWeight: '700' },
  balanceDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 16 },
  earningsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  earningsText: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  card: { marginHorizontal: 20, borderRadius: 16, padding: 20, borderWidth: 1, marginBottom: 20 },
  cardTitle: { fontSize: 16, fontWeight: '700', marginBottom: 12 },
  amountInput: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 12, height: 52, paddingHorizontal: 16 },
  rupee: { fontSize: 20, fontWeight: '600', marginRight: 4 },
  amountField: { flex: 1, fontSize: 18, height: '100%' },
  withdrawBtn: { height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  withdrawBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  section: { paddingHorizontal: 20, marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  addCard: { borderRadius: 12, padding: 24, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', gap: 8, marginBottom: 16 },
  addCardText: { fontSize: 14 },
  methodCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 16, borderWidth: 1, marginBottom: 8, gap: 12 },
  methodInfo: { flex: 1 },
  methodName: { fontSize: 14, fontWeight: '600' },
  methodDetail: { fontSize: 12, marginTop: 2 },
  noData: { fontSize: 14, textAlign: 'center', paddingVertical: 16 },
  historyCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 8 },
  historyLeft: { flex: 1 },
  historyTitle: { fontSize: 14, fontWeight: '600' },
  historyDate: { fontSize: 12, marginTop: 2 },
  historyRight: { alignItems: 'flex-end' },
  historyAmount: { fontSize: 15, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, marginTop: 4 },
  statusText: { fontSize: 10, fontWeight: '600' },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  modal: { width: '100%', borderRadius: 20, padding: 24, alignItems: 'center' },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  modalAmount: { fontSize: 32, fontWeight: '700', marginBottom: 16 },
  modalSub: { fontSize: 14, marginBottom: 16 },
  methodOption: { flexDirection: 'row', alignItems: 'center', width: '100%', padding: 14, borderRadius: 12, borderWidth: 1.5, marginBottom: 8, gap: 10 },
  methodOptionText: { fontSize: 14, fontWeight: '500' },
  confirmBtn: { width: '100%', height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 12 },
  confirmBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  cancelBtn: { marginTop: 12, padding: 8 },
  cancelText: { fontSize: 14 },
  successCircle: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
});
