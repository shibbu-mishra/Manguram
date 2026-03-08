import { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';

const FAQS = [
  { q: 'How do I find a coupon code?', a: 'Open any Manguram spice packet and look for the coupon slip inside. The 6-character code is printed on it.' },
  { q: 'How long does withdrawal take?', a: 'Withdrawals are usually processed within 24-48 hours to your bank account or UPI.' },
  { q: 'Can I redeem the same coupon twice?', a: 'No, each coupon code can only be redeemed once.' },
  { q: 'Is there a minimum withdrawal amount?', a: 'The minimum withdrawal amount is ₹10.' },
  { q: 'What if my withdrawal is stuck?', a: 'If your withdrawal is processing for more than 48 hours, please contact our support team.' },
  { q: 'How do I change my bank details?', a: 'Go to Profile > Bank Details to add, edit, or remove your saved accounts.' },
];

export default function HelpSupportScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.headerRow}>
        <TouchableOpacity testID="help-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textMain} />
        </TouchableOpacity>
        <Text style={[styles.screenTitle, { color: colors.textMain }]}>Help & Support</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Contact Card */}
        <View style={[styles.contactCard, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="headset" size={36} color="rgba(255,255,255,0.8)" />
          <Text style={styles.contactTitle}>Need Help?</Text>
          <Text style={styles.contactSub}>We are here to assist you</Text>
        </View>

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="email-outline" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Email</Text>
              <Text style={[styles.infoValue, { color: colors.textMain }]}>support@manguram.app</Text>
            </View>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="phone-outline" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Phone</Text>
              <Text style={[styles.infoValue, { color: colors.textMain }]}>+91 1800-123-4567</Text>
            </View>
          </View>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <View style={styles.infoRow}>
            <MaterialCommunityIcons name="clock-outline" size={20} color={colors.primary} />
            <View>
              <Text style={[styles.infoLabel, { color: colors.textMuted }]}>Hours</Text>
              <Text style={[styles.infoValue, { color: colors.textMain }]}>Mon-Sat, 9 AM - 6 PM</Text>
            </View>
          </View>
        </View>

        {/* FAQ */}
        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Frequently Asked Questions</Text>
        {FAQS.map((faq, idx) => (
          <TouchableOpacity
            key={idx}
            testID={`help-faq-${idx}`}
            style={[styles.faqCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setExpanded(expanded === idx ? null : idx)}
            activeOpacity={0.7}
          >
            <View style={styles.faqHeader}>
              <Text style={[styles.faqQ, { color: colors.textMain }]}>{faq.q}</Text>
              <MaterialCommunityIcons name={expanded === idx ? 'chevron-up' : 'chevron-down'} size={20} color={colors.textMuted} />
            </View>
            {expanded === idx && <Text style={[styles.faqA, { color: colors.textMuted }]}>{faq.a}</Text>}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '700' },
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  contactCard: { borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 16 },
  contactTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 8 },
  contactSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
  infoCard: { borderRadius: 14, borderWidth: 1, padding: 16, marginBottom: 24 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  infoLabel: { fontSize: 12 },
  infoValue: { fontSize: 15, fontWeight: '600' },
  divider: { height: 1, marginVertical: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  faqCard: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 8 },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { fontSize: 14, fontWeight: '600', flex: 1, paddingRight: 8 },
  faqA: { fontSize: 13, lineHeight: 20, marginTop: 10 },
});
