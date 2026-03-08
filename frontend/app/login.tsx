import { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Image, Modal,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../src/contexts/AuthContext';
import { useTheme } from '../src/contexts/ThemeContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

const TERMS_CONTENT = `Terms of Service\n\nLast updated: January 2026\n\n1. Acceptance of Terms\nBy using the Manguram Halwai Rewards App, you agree to these terms.\n\n2. Eligibility\nYou must be 18+ years old and an Indian resident.\n\n3. Coupon Redemption\n- Each coupon code can be redeemed only once.\n- Coupons are non-transferable.\n- Manguram reserves the right to invalidate fraudulent coupons.\n\n4. Wallet & Withdrawals\n- Minimum withdrawal amount is ₹10.\n- Withdrawals are processed within 24-48 hours.\n- Bank details must match the registered user.\n\n5. Privacy\nWe collect phone number, name, and transaction data solely for app functionality.\n\n6. Liability\nManguram is not liable for delays in withdrawal processing by banks.\n\n7. Changes\nWe may update these terms. Continued use implies acceptance.`;

const PRIVACY_CONTENT = `Privacy Policy\n\nLast updated: January 2026\n\n1. Information We Collect\n- Phone number for authentication\n- Name and profile information\n- Bank/UPI details for withdrawals\n- Transaction history\n\n2. How We Use Your Information\n- To verify your identity\n- To process coupon redemptions and withdrawals\n- To send notifications about your account\n\n3. Data Security\nWe use encryption and secure storage for all sensitive data.\n\n4. Data Sharing\nWe do not sell or share your data with third parties except as required by law.\n\n5. Your Rights\nYou can request deletion of your account and data.\n\n6. Contact\nEmail: support@manguram.app`;

export default function LoginScreen() {
  const { colors } = useTheme();
  const { setAuth } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [mockOtp, setMockOtp] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  const sendOTP = async () => {
    if (phone.length < 10) {
      Alert.alert('Error', 'Enter a valid 10-digit phone number');
      return;
    }
    if (!agreed) {
      Alert.alert('Error', 'Please agree to the Terms of Service and Privacy Policy');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/auth/send-otp`, { phone });
      if (res.data.otp_for_testing) setMockOtp(res.data.otp_for_testing);
      setStep('otp');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const verifyOTP = async () => {
    const code = otp.join('');
    if (code.length !== 6) {
      Alert.alert('Error', 'Enter the complete 6-digit OTP');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/auth/verify-otp`, { phone, otp: code, name: name || undefined });
      await setAuth(res.data.token, res.data.user);
      if (res.data.is_new_user) {
        router.replace('/profile-complete');
      } else {
        router.replace('/(tabs)');
      }
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (text: string, idx: number) => {
    const newOtp = [...otp];
    newOtp[idx] = text.toUpperCase();
    setOtp(newOtp);
    if (text && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKeyPress = (e: any, idx: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[idx] && idx > 0) otpRefs.current[idx - 1]?.focus();
  };

  const renderLegalModal = (visible: boolean, onClose: () => void, content: string, title: string) => (
    <Modal visible={visible} transparent animationType="slide">
      <View style={[styles.legalOverlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.legalModal, { backgroundColor: colors.surface }]}>
          <View style={styles.legalHeader}>
            <Text style={[styles.legalTitle, { color: colors.textMain }]}>{title}</Text>
            <TouchableOpacity testID={`close-${title.toLowerCase().replace(/\s/g, '-')}`} onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={colors.textMain} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.legalScroll} showsVerticalScrollIndicator={false}>
            <Text style={[styles.legalText, { color: colors.textMuted }]}>{content}</Text>
          </ScrollView>
          <TouchableOpacity style={[styles.legalBtn, { backgroundColor: colors.primary }]} onPress={onClose}>
            <Text style={styles.legalBtnText}>I Understand</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.logoWrap}>
            <Image source={require('../assets/images/logo.png')} style={styles.logo} />
            <Text style={[styles.appName, { color: colors.primary }]}>Manguram Halwai</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Spice Rewards Program</Text>
          </View>

          {step === 'phone' ? (
            <View style={styles.form}>
              <Text style={[styles.label, { color: colors.textMain }]}>Your Name</Text>
              <TextInput
                testID="name-input"
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                placeholder="Enter your name"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
              />
              <Text style={[styles.label, { color: colors.textMain, marginTop: 16 }]}>Mobile Number</Text>
              <View style={[styles.phoneRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.countryCode, { color: colors.textMuted }]}>+91</Text>
                <TextInput
                  testID="phone-input"
                  style={[styles.phoneInput, { color: colors.textMain }]}
                  placeholder="Enter 10-digit number"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>

              {/* Terms Checkbox */}
              <TouchableOpacity testID="agree-checkbox" style={styles.checkRow} onPress={() => setAgreed(!agreed)} activeOpacity={0.7}>
                <MaterialCommunityIcons
                  name={agreed ? 'checkbox-marked' : 'checkbox-blank-outline'}
                  size={22}
                  color={agreed ? colors.primary : colors.textMuted}
                />
                <Text style={[styles.checkText, { color: colors.textMuted }]}>
                  I agree to the{' '}
                  <Text style={{ color: colors.primary, fontWeight: '600' }} onPress={() => setShowTerms(true)}>Terms of Service</Text>
                  {' '}and{' '}
                  <Text style={{ color: colors.primary, fontWeight: '600' }} onPress={() => setShowPrivacy(true)}>Privacy Policy</Text>
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                testID="send-otp-btn"
                style={[styles.btn, { backgroundColor: agreed ? colors.primary : colors.textMuted }]}
                onPress={sendOTP}
                disabled={loading || !agreed}
                activeOpacity={0.8}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Login / Sign In</Text>}
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.form}>
              <Text style={[styles.label, { color: colors.textMain }]}>Enter OTP sent to +91 {phone}</Text>
              {mockOtp ? (
                <View style={[styles.mockOtpBanner, { backgroundColor: colors.surfaceHighlight, borderColor: colors.secondary }]}>
                  <Text style={[styles.mockOtpLabel, { color: colors.secondary }]}>Test Mode - Your OTP:</Text>
                  <Text style={[styles.mockOtpCode, { color: colors.primary }]}>{mockOtp}</Text>
                </View>
              ) : null}
              <View style={styles.otpRow}>
                {otp.map((digit, idx) => (
                  <TextInput
                    key={idx}
                    testID={`otp-input-${idx}`}
                    ref={(ref) => { otpRefs.current[idx] = ref; }}
                    style={[styles.otpBox, {
                      backgroundColor: colors.surface,
                      borderColor: digit ? colors.primary : colors.border,
                      color: colors.textMain,
                    }]}
                    maxLength={1}
                    keyboardType="number-pad"
                    value={digit}
                    onChangeText={(t) => handleOtpChange(t, idx)}
                    onKeyPress={(e) => handleOtpKeyPress(e, idx)}
                  />
                ))}
              </View>
              <TouchableOpacity
                testID="verify-otp-btn"
                style={[styles.btn, { backgroundColor: colors.primary }]}
                onPress={verifyOTP}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Verify & Login</Text>}
              </TouchableOpacity>
              <TouchableOpacity testID="change-number-btn" onPress={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); setMockOtp(''); }} style={styles.linkBtn}>
                <Text style={[styles.linkText, { color: colors.primary }]}>Change Number</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {renderLegalModal(showTerms, () => setShowTerms(false), TERMS_CONTENT, 'Terms of Service')}
      {renderLegalModal(showPrivacy, () => setShowPrivacy(false), PRIVACY_CONTENT, 'Privacy Policy')}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoWrap: { alignItems: 'center', marginBottom: 40 },
  logo: { width: 100, height: 100, borderRadius: 20, marginBottom: 16 },
  appName: { fontSize: 28, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 4 },
  form: { width: '100%' },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 8 },
  input: { height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 16 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16 },
  countryCode: { fontSize: 16, fontWeight: '600', marginRight: 8 },
  phoneInput: { flex: 1, fontSize: 16, height: '100%' },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 16, gap: 8 },
  checkText: { flex: 1, fontSize: 13, lineHeight: 20 },
  btn: { height: 56, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  otpBox: { width: 48, height: 56, borderWidth: 2, borderRadius: 12, textAlign: 'center', fontSize: 20, fontWeight: '700' },
  linkBtn: { alignItems: 'center', marginTop: 16, padding: 8 },
  linkText: { fontSize: 14, fontWeight: '600' },
  mockOtpBanner: { borderWidth: 1.5, borderRadius: 12, padding: 14, alignItems: 'center', marginBottom: 20, borderStyle: 'dashed' },
  mockOtpLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  mockOtpCode: { fontSize: 28, fontWeight: '700', letterSpacing: 6 },
  legalOverlay: { flex: 1, justifyContent: 'flex-end' },
  legalModal: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '80%' },
  legalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  legalTitle: { fontSize: 20, fontWeight: '700' },
  legalScroll: { marginBottom: 16 },
  legalText: { fontSize: 14, lineHeight: 22 },
  legalBtn: { height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  legalBtnText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
