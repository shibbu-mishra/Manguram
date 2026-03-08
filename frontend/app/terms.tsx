import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';

const TERMS = `Terms of Service

Last updated: January 2026

1. Acceptance of Terms
By downloading, installing, or using the Manguram Halwai Rewards App ("App"), you agree to be bound by these Terms of Service.

2. Eligibility
You must be at least 18 years old and a resident of India to use the App.

3. Account Registration
- You must provide a valid Indian mobile number.
- One account per mobile number.
- You are responsible for maintaining the confidentiality of your account.

4. Coupon Redemption
- Coupon codes are found inside Manguram brand spice packets.
- Each coupon code can be redeemed only once by any user.
- Coupon values are predetermined and non-negotiable.
- Fraudulent or counterfeit coupons will result in account suspension.

5. Wallet
- The in-app wallet stores your earned rewards.
- Wallet balance is in Indian Rupees (₹).
- Manguram reserves the right to reverse fraudulent transactions.

6. Withdrawals
- Minimum withdrawal amount is ₹10.
- Withdrawals are processed within 24-48 business hours.
- Withdrawal to bank accounts and UPI IDs registered in your name only.
- Manguram is not responsible for delays caused by banking systems.

7. Prohibited Activities
- Creating multiple accounts.
- Using fake or stolen coupon codes.
- Attempting to exploit any vulnerability in the App.

8. Termination
Manguram may suspend or terminate your account for violation of these terms.

9. Limitation of Liability
The App is provided "as is". Manguram shall not be liable for any indirect damages.

10. Governing Law
These terms are governed by the laws of India.

11. Contact
For questions about these terms, contact support@manguram.app.`;

export default function TermsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity testID="terms-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Terms & Conditions</Text>
        <View style={{ width: 44 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.termsText, { color: colors.textMain }]}>{TERMS}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '700' },
  content: { paddingHorizontal: 24, paddingBottom: 40 },
  termsText: { fontSize: 14, lineHeight: 22 },
});
