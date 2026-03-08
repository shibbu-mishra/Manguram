import { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Modal,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function RedeemScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();
  const router = useRouter();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(0);
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const headers = { Authorization: `Bearer ${token}` };

  const handleChange = (text: string, idx: number) => {
    const char = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const newCode = [...code];
    newCode[idx] = char;
    setCode(newCode);
    setError('');
    if (char && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !code[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleRedeem = async () => {
    const couponCode = code.join('');
    if (couponCode.length !== 6) {
      setError('Please enter a complete 6-character code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API}/api/coupons/redeem`, { coupon_code: couponCode }, { headers });
      setRewardAmount(res.data.reward_amount);
      setShowSuccess(true);
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Failed to redeem coupon');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setCode(['', '', '', '', '', '']);
    setShowSuccess(false);
    setRewardAmount(0);
    inputRefs.current[0]?.focus();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.iconWrap}>
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceHighlight }]}>
              <MaterialCommunityIcons name="ticket-confirmation" size={48} color={colors.primary} />
            </View>
          </View>
          <Text style={[styles.title, { color: colors.textMain }]}>Redeem Coupon</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>Enter the 6-character code found inside your Manguram spice packet</Text>

          <View style={styles.codeRow}>
            {code.map((char, idx) => (
              <TextInput
                key={idx}
                testID={`code-input-${idx}`}
                ref={(ref) => { inputRefs.current[idx] = ref; }}
                style={[styles.codeBox, {
                  backgroundColor: colors.surface,
                  borderColor: error ? colors.error : char ? colors.primary : colors.border,
                  color: colors.textMain,
                }]}
                maxLength={1}
                autoCapitalize="characters"
                value={char}
                onChangeText={(t) => handleChange(t, idx)}
                onKeyPress={(e) => handleKeyPress(e, idx)}
              />
            ))}
          </View>

          {error ? (
            <View style={styles.errorRow}>
              <MaterialCommunityIcons name="alert-circle" size={16} color={colors.error} />
              <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            testID="redeem-btn"
            style={[styles.redeemBtn, { backgroundColor: colors.primary }]}
            onPress={handleRedeem}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.redeemBtnText}>Redeem Code</Text>
            )}
          </TouchableOpacity>

          {/* How to find the code */}
          <View style={[styles.helpCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.helpTitle, { color: colors.textMain }]}>How to find the code</Text>
            {[
              { step: '1', icon: 'package-variant-closed' as const, text: 'Open the spice packet carefully' },
              { step: '2', icon: 'magnify' as const, text: 'Look for the printed coupon strip' },
              { step: '3', icon: 'numeric' as const, text: 'Find the 6 digit code inside' },
            ].map((item) => (
              <View key={item.step} style={styles.stepRow}>
                <View style={[styles.stepCircle, { backgroundColor: colors.surfaceHighlight }]}>
                  <MaterialCommunityIcons name={item.icon} size={18} color={colors.primary} />
                </View>
                <Text style={[styles.stepText, { color: colors.textMuted }]}>{item.text}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Success Modal */}
      <Modal visible={showSuccess} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modal, { backgroundColor: colors.surface }]}>
            <View style={[styles.successIcon, { backgroundColor: '#dcfce7' }]}>
              <MaterialCommunityIcons name="check-circle" size={56} color="#15803d" />
            </View>
            <Text style={[styles.modalTitle, { color: colors.textMain }]}>Coupon Redeemed!</Text>
            <Text style={[styles.modalAmount, { color: colors.success }]}>₹{rewardAmount} added to your wallet</Text>
            <TouchableOpacity
              testID="view-wallet-modal-btn"
              style={[styles.modalBtn, { backgroundColor: colors.primary }]}
              onPress={() => { setShowSuccess(false); router.push('/(tabs)/wallet'); }}
            >
              <Text style={styles.modalBtnText}>View Wallet</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="redeem-another-btn" style={styles.modalLinkBtn} onPress={resetForm}>
              <Text style={[styles.modalLinkText, { color: colors.primary }]}>Redeem Another</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, padding: 24, alignItems: 'center' },
  iconWrap: { marginTop: 24, marginBottom: 20 },
  iconCircle: { width: 96, height: 96, borderRadius: 48, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 8, textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', marginBottom: 32, lineHeight: 20, paddingHorizontal: 16 },
  codeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  codeBox: { width: 48, height: 60, borderWidth: 2, borderRadius: 12, textAlign: 'center', fontSize: 22, fontWeight: '700' },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  errorText: { fontSize: 13, fontWeight: '500' },
  redeemBtn: { width: '100%', height: 56, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 16 },
  redeemBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  helpCard: { borderRadius: 14, padding: 20, borderWidth: 1, marginTop: 32, width: '100%' },
  helpTitle: { fontSize: 16, fontWeight: '700', marginBottom: 16 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  stepCircle: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  stepText: { fontSize: 14, flex: 1 },
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  modal: { width: '100%', borderRadius: 20, padding: 32, alignItems: 'center' },
  successIcon: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 22, fontWeight: '700', marginBottom: 8 },
  modalAmount: { fontSize: 18, fontWeight: '600', marginBottom: 24 },
  modalBtn: { width: '100%', height: 52, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  modalBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  modalLinkBtn: { marginTop: 16, padding: 8 },
  modalLinkText: { fontSize: 15, fontWeight: '600' },
});
