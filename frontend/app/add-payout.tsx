import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Alert,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import { useAuth } from '../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Punjab National Bank', 'Bank of Baroda', 'Axis Bank', 'Kotak Mahindra Bank'];

export default function AddPayoutScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const router = useRouter();
  const [tab, setTab] = useState<'bank' | 'upi'>('bank');
  const [loading, setLoading] = useState(false);
  const [showBankList, setShowBankList] = useState(false);

  // Bank fields
  const [bankName, setBankName] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifsc, setIfsc] = useState('');

  // UPI fields
  const [upiId, setUpiId] = useState('');

  const headers = { Authorization: `Bearer ${token}` };

  const handleSave = async () => {
    if (tab === 'bank') {
      if (!bankName || !accountHolder || !accountNumber || !ifsc) {
        Alert.alert('Error', 'Please fill all bank details');
        return;
      }
    } else {
      if (!upiId || !upiId.includes('@')) {
        Alert.alert('Error', 'Enter a valid UPI ID (e.g., name@upi)');
        return;
      }
    }

    setLoading(true);
    try {
      const payload = tab === 'bank'
        ? { type: 'bank', bank_name: bankName, account_holder: accountHolder, account_number: accountNumber, ifsc }
        : { type: 'upi', upi_id: upiId };
      await axios.post(`${API}/api/wallet/payout-methods`, payload, { headers });
      Alert.alert('Success', 'Payout method added successfully', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to add payout method');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled">
          {/* Header */}
          <View style={styles.headerRow}>
            <TouchableOpacity testID="payout-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
              <MaterialCommunityIcons name="close" size={22} color={colors.textMain} />
            </TouchableOpacity>
            <Text style={[styles.screenTitle, { color: colors.textMain }]}>Add Payout Method</Text>
            <View style={{ width: 44 }} />
          </View>

          {/* Tabs */}
          <View style={[styles.tabRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity
              testID="tab-bank"
              style={[styles.tab, tab === 'bank' && { backgroundColor: colors.primary }]}
              onPress={() => setTab('bank')}
            >
              <MaterialCommunityIcons name="bank" size={18} color={tab === 'bank' ? '#fff' : colors.textMuted} />
              <Text style={[styles.tabText, { color: tab === 'bank' ? '#fff' : colors.textMuted }]}>Bank Account</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="tab-upi"
              style={[styles.tab, tab === 'upi' && { backgroundColor: colors.primary }]}
              onPress={() => setTab('upi')}
            >
              <MaterialCommunityIcons name="cellphone" size={18} color={tab === 'upi' ? '#fff' : colors.textMuted} />
              <Text style={[styles.tabText, { color: tab === 'upi' ? '#fff' : colors.textMuted }]}>UPI ID</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            {tab === 'bank' ? (
              <>
                <Text style={[styles.label, { color: colors.textMain }]}>Select Bank</Text>
                <TouchableOpacity
                  testID="select-bank-btn"
                  style={[styles.selectInput, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => setShowBankList(!showBankList)}
                >
                  <Text style={[styles.selectText, { color: bankName ? colors.textMain : colors.textMuted }]}>
                    {bankName || 'Choose your bank'}
                  </Text>
                  <MaterialCommunityIcons name="chevron-down" size={20} color={colors.textMuted} />
                </TouchableOpacity>
                {showBankList && (
                  <View style={[styles.bankList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {BANKS.map((b) => (
                      <TouchableOpacity
                        key={b}
                        testID={`bank-option-${b.replace(/\s/g, '-')}`}
                        style={[styles.bankOption, { borderBottomColor: colors.border }]}
                        onPress={() => { setBankName(b); setShowBankList(false); }}
                      >
                        <Text style={[styles.bankOptionText, { color: colors.textMain }]}>{b}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text style={[styles.label, { color: colors.textMain }]}>Account Holder Name</Text>
                <TextInput
                  testID="account-holder-input"
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                  placeholder="Enter account holder name"
                  placeholderTextColor={colors.textMuted}
                  value={accountHolder}
                  onChangeText={setAccountHolder}
                />

                <Text style={[styles.label, { color: colors.textMain }]}>Account Number</Text>
                <TextInput
                  testID="account-number-input"
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                  placeholder="Enter account number"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="numeric"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                />

                <Text style={[styles.label, { color: colors.textMain }]}>IFSC Code</Text>
                <TextInput
                  testID="ifsc-input"
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                  placeholder="Enter IFSC code"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  value={ifsc}
                  onChangeText={setIfsc}
                />
              </>
            ) : (
              <>
                <Text style={[styles.label, { color: colors.textMain }]}>UPI ID</Text>
                <TextInput
                  testID="upi-id-input"
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                  placeholder="e.g., yourname@oksbi"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  value={upiId}
                  onChangeText={setUpiId}
                />
                <View style={[styles.infoBox, { backgroundColor: colors.surfaceHighlight }]}>
                  <MaterialCommunityIcons name="information-outline" size={18} color={colors.textMuted} />
                  <Text style={[styles.infoText, { color: colors.textMuted }]}>
                    Enter your UPI ID linked to your bank account. Funds will be transferred directly.
                  </Text>
                </View>
              </>
            )}

            <TouchableOpacity
              testID="save-payout-btn"
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              onPress={handleSave}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '700' },
  tabRow: { flexDirection: 'row', marginHorizontal: 20, borderRadius: 12, borderWidth: 1, overflow: 'hidden', marginBottom: 24 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  tabText: { fontSize: 14, fontWeight: '600' },
  form: { paddingHorizontal: 20 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8, marginTop: 16 },
  input: { height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 16 },
  selectInput: { height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectText: { fontSize: 16 },
  bankList: { borderWidth: 1, borderRadius: 12, overflow: 'hidden', marginBottom: 8 },
  bankOption: { padding: 14, borderBottomWidth: 1 },
  bankOptionText: { fontSize: 15 },
  infoBox: { flexDirection: 'row', borderRadius: 10, padding: 12, marginTop: 12, gap: 8, alignItems: 'flex-start' },
  infoText: { fontSize: 13, lineHeight: 18, flex: 1 },
  saveBtn: { height: 56, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 32 },
  saveBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
