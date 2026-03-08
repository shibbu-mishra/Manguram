import { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/contexts/ThemeContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;

const FAQS = [
  { q: 'How do I find a coupon code?', a: 'Open any Manguram spice packet and look for the coupon slip inside. The 6-character code is printed on it.' },
  { q: 'How long does withdrawal take?', a: 'Withdrawals are usually processed within 24-48 hours to your bank account or UPI.' },
  { q: 'Can I redeem the same coupon twice?', a: 'No, each coupon code can only be redeemed once.' },
  { q: 'Is there a minimum withdrawal amount?', a: 'The minimum withdrawal amount is ₹10.' },
];

export default function OffersScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOffer, setExpandedOffer] = useState<string | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(`${API}/api/offers`);
        setOffers(res.data);
      } catch (e) { /* silent */ }
      finally { setLoading(false); }
    })();
  }, []);

  const spiceIcons: Record<string, string> = {
    spices: 'food-variant',
    turmeric: 'leaf',
    chilli: 'chili-hot',
    coriander: 'spa',
    masala: 'silverware-spoon',
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity testID="offers-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textMain} />
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: colors.textMain }]}>Latest Offers</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Hero Banner */}
        <View style={[styles.hero, { backgroundColor: colors.primary }]}>
          <MaterialCommunityIcons name="star-circle" size={48} color="rgba(255,255,255,0.3)" />
          <Text style={styles.heroTitle}>Spice Rewards Season</Text>
          <Text style={styles.heroSub}>Discover hidden coupons inside every pack</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <>
            {/* Offers */}
            {offers.map((offer) => (
              <View key={offer.offer_id} style={[styles.offerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <TouchableOpacity
                  testID={`expand-offer-${offer.offer_id}`}
                  style={styles.offerHeader}
                  onPress={() => setExpandedOffer(expandedOffer === offer.offer_id ? null : offer.offer_id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.offerIconWrap, { backgroundColor: colors.surfaceHighlight }]}>
                    <MaterialCommunityIcons
                      name={(spiceIcons[offer.image_url] || 'food-variant') as any}
                      size={28}
                      color={colors.primary}
                    />
                  </View>
                  <View style={styles.offerInfo}>
                    <Text style={[styles.offerTitle, { color: colors.textMain }]}>{offer.title}</Text>
                    <Text style={[styles.offerPack, { color: colors.textMuted }]}>{offer.pack_size}</Text>
                  </View>
                  <View style={[styles.valueBadge, { backgroundColor: colors.secondary }]}>
                    <Text style={styles.valueBadgeText}>₹{offer.coupon_value}</Text>
                  </View>
                  <MaterialCommunityIcons
                    name={expandedOffer === offer.offer_id ? 'chevron-up' : 'chevron-down'}
                    size={22}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
                {expandedOffer === offer.offer_id && (
                  <View style={[styles.offerExpanded, { borderTopColor: colors.border }]}>
                    <Text style={[styles.offerDesc, { color: colors.textMain }]}>{offer.description}</Text>
                    <Text style={[styles.howToTitle, { color: colors.primary }]}>How to Redeem:</Text>
                    <Text style={[styles.howToText, { color: colors.textMuted }]}>{offer.how_to_redeem}</Text>
                    <TouchableOpacity
                      testID={`redeem-from-offer-${offer.offer_id}`}
                      style={[styles.redeemBtn, { backgroundColor: colors.primary }]}
                      onPress={() => router.push('/(tabs)/redeem')}
                    >
                      <Text style={styles.redeemBtnText}>Redeem Now</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}

            {/* FAQ */}
            <View style={styles.faqSection}>
              <Text style={[styles.faqTitle, { color: colors.textMain }]}>Frequently Asked Questions</Text>
              {FAQS.map((faq, idx) => (
                <TouchableOpacity
                  key={idx}
                  testID={`faq-${idx}`}
                  style={[styles.faqCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  activeOpacity={0.7}
                >
                  <View style={styles.faqHeader}>
                    <Text style={[styles.faqQ, { color: colors.textMain }]}>{faq.q}</Text>
                    <MaterialCommunityIcons
                      name={expandedFaq === idx ? 'chevron-up' : 'chevron-down'}
                      size={20}
                      color={colors.textMuted}
                    />
                  </View>
                  {expandedFaq === idx && (
                    <Text style={[styles.faqA, { color: colors.textMuted }]}>{faq.a}</Text>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 12 },
  backBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  screenTitle: { fontSize: 20, fontWeight: '700' },
  hero: { marginHorizontal: 20, borderRadius: 16, padding: 24, alignItems: 'center', marginBottom: 20 },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '700', marginTop: 8 },
  heroSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },
  offerCard: { marginHorizontal: 20, borderRadius: 14, borderWidth: 1, marginBottom: 12, overflow: 'hidden' },
  offerHeader: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  offerIconWrap: { width: 48, height: 48, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  offerInfo: { flex: 1 },
  offerTitle: { fontSize: 15, fontWeight: '600' },
  offerPack: { fontSize: 12, marginTop: 2 },
  valueBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  valueBadgeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  offerExpanded: { padding: 16, paddingTop: 12, borderTopWidth: 1 },
  offerDesc: { fontSize: 14, lineHeight: 20, marginBottom: 12 },
  howToTitle: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  howToText: { fontSize: 13, lineHeight: 20, marginBottom: 16 },
  redeemBtn: { height: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  redeemBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  faqSection: { paddingHorizontal: 20, marginTop: 16 },
  faqTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  faqCard: { borderRadius: 12, borderWidth: 1, padding: 16, marginBottom: 8 },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { fontSize: 14, fontWeight: '600', flex: 1, paddingRight: 8 },
  faqA: { fontSize: 13, lineHeight: 20, marginTop: 10 },
});
