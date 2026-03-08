import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Image,
  RefreshControl, ActivityIndicator, Dimensions, FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../src/contexts/ThemeContext';
import { useAuth } from '../../src/contexts/AuthContext';
import axios from 'axios';

const API = process.env.EXPO_PUBLIC_BACKEND_URL;
const { width } = Dimensions.get('window');
const BANNER_WIDTH = width - 40;

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { token, user } = useAuth();
  const router = useRouter();
  const [wallet, setWallet] = useState({ balance: 0, lifetime_earnings: 0 });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [banners, setBanners] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeBanner, setActiveBanner] = useState(0);
  const bannerRef = useRef<FlatList>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const headers = { Authorization: `Bearer ${token}` };

  const fetchData = useCallback(async () => {
    try {
      const [walletRes, txnRes, offersRes, bannersRes, notifRes] = await Promise.all([
        axios.get(`${API}/api/wallet`, { headers }),
        axios.get(`${API}/api/wallet/transactions`, { headers }),
        axios.get(`${API}/api/offers`),
        axios.get(`${API}/api/banners`),
        axios.get(`${API}/api/notifications`, { headers }),
      ]);
      setWallet(walletRes.data);
      setTransactions(txnRes.data.slice(0, 5));
      setOffers(offersRes.data.slice(0, 3));
      setBanners(bannersRes.data);
      setUnreadCount(notifRes.data.unread_count);
    } catch (e) {}
    finally { setLoading(false); setRefreshing(false); }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Auto-scroll banners
  useEffect(() => {
    if (banners.length <= 1) return;
    timerRef.current = setInterval(() => {
      setActiveBanner((prev) => {
        const next = (prev + 1) % banners.length;
        bannerRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 4000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [banners.length]);

  const onRefresh = () => { setRefreshing(true); fetchData(); };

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
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Image source={require('../../assets/images/logo.png')} style={styles.headerLogo} />
            <Text style={[styles.brandName, { color: colors.primary }]}>Manguram</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity testID="notification-btn" style={[styles.iconBtn, { backgroundColor: colors.surface }]} onPress={() => router.push('/notifications')}>
              <MaterialCommunityIcons name="bell-outline" size={22} color={colors.textMain} />
              {unreadCount > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.error }]}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity testID="profile-avatar-btn" style={[styles.avatarBtn, { backgroundColor: colors.primary }]} onPress={() => router.push('/(tabs)/profile')}>
              <Text style={styles.avatarText}>{(user?.name || 'U')[0].toUpperCase()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Banner Carousel */}
        {banners.length > 0 && (
          <View style={styles.bannerSection}>
            <FlatList
              ref={bannerRef}
              data={banners}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(item) => item.banner_id}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / BANNER_WIDTH);
                setActiveBanner(idx);
              }}
              renderItem={({ item }) => (
                <View style={[styles.bannerCard, { backgroundColor: item.color, width: BANNER_WIDTH }]}>
                  <MaterialCommunityIcons name="gift" size={36} color="rgba(255,255,255,0.3)" />
                  <View style={styles.bannerContent}>
                    <Text style={styles.bannerTitle}>{item.title}</Text>
                    <Text style={styles.bannerSub}>{item.subtitle}</Text>
                  </View>
                </View>
              )}
              getItemLayout={(_, index) => ({ length: BANNER_WIDTH, offset: BANNER_WIDTH * index, index })}
            />
            <View style={styles.dotsRow}>
              {banners.map((_, idx) => (
                <View key={idx} style={[styles.dot, { backgroundColor: idx === activeBanner ? colors.primary : colors.border }]} />
              ))}
            </View>
          </View>
        )}

        {/* Welcome */}
        <View style={styles.welcomeSection}>
          <Text style={[styles.welcomeText, { color: colors.textMain }]}>Namaste, {user?.name || 'User'}</Text>
          <Text style={[styles.welcomeSub, { color: colors.textMuted }]}>Ready to redeem your rewards today?</Text>
        </View>

        {/* Wallet Card */}
        <TouchableOpacity
          testID="wallet-card"
          style={[styles.walletCard, { backgroundColor: isDark ? colors.surface : '#1a1a2e' }]}
          onPress={() => router.push('/(tabs)/activity')}
          activeOpacity={0.9}
        >
          <View style={styles.walletRow}>
            <View>
              <Text style={styles.walletLabel}>Available Balance</Text>
              <Text style={styles.walletAmount}>₹{wallet.balance.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.walletDivider} />
            <View>
              <Text style={styles.walletLabel}>Lifetime Earnings</Text>
              <Text style={[styles.walletAmount, { fontSize: 20 }]}>₹{wallet.lifetime_earnings.toLocaleString('en-IN')}</Text>
            </View>
          </View>
          <TouchableOpacity testID="view-wallet-btn" style={styles.walletBtn} onPress={() => router.push('/(tabs)/activity')}>
            <Text style={styles.walletBtnText}>View Details</Text>
            <MaterialCommunityIcons name="chevron-right" size={18} color="#fff" />
          </TouchableOpacity>
        </TouchableOpacity>

        {/* Redeem CTA */}
        <TouchableOpacity
          testID="redeem-cta"
          style={[styles.redeemCta, { backgroundColor: colors.secondary }]}
          onPress={() => router.push('/(tabs)/redeem')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="ticket-confirmation" size={28} color="#fff" />
          <Text style={styles.redeemCtaText}>Redeem Coupon Now</Text>
          <MaterialCommunityIcons name="arrow-right" size={24} color="#fff" />
        </TouchableOpacity>

        {/* Latest Offers */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Latest Offers</Text>
            <TouchableOpacity testID="view-all-offers" onPress={() => router.push('/offers')}>
              <Text style={[styles.viewAll, { color: colors.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.offersScroll}>
            {offers.map((offer) => (
              <TouchableOpacity
                key={offer.offer_id}
                testID={`offer-card-${offer.offer_id}`}
                style={[styles.offerCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                activeOpacity={0.8}
                onPress={() => router.push('/offers')}
              >
                <View style={[styles.offerBadge, { backgroundColor: colors.secondary }]}>
                  <Text style={styles.offerBadgeText}>₹{offer.coupon_value}</Text>
                </View>
                <Text style={[styles.offerTitle, { color: colors.textMain }]} numberOfLines={1}>{offer.title}</Text>
                <Text style={[styles.offerPack, { color: colors.textMuted }]}>{offer.pack_size} pack</Text>
                <Text style={[styles.offerDesc, { color: colors.textMuted }]} numberOfLines={2}>{offer.description}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Recent Activity */}
        <View style={[styles.section, { marginBottom: 32 }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Recent Activity</Text>
            <TouchableOpacity testID="view-all-activity" onPress={() => router.push('/(tabs)/activity')}>
              <Text style={[styles.viewAll, { color: colors.primary }]}>View All</Text>
            </TouchableOpacity>
          </View>
          {transactions.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.surface }]}>
              <MaterialCommunityIcons name="history" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>No transactions yet</Text>
              <Text style={[styles.emptySubtext, { color: colors.textMuted }]}>Redeem your first coupon to get started!</Text>
            </View>
          ) : (
            transactions.map((txn) => (
              <View key={txn.txn_id} testID={`txn-${txn.txn_id}`} style={[styles.txnCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.txnIcon, { backgroundColor: txn.type === 'redeem' ? '#dcfce7' : '#fef3c7' }]}>
                  <MaterialCommunityIcons
                    name={txn.type === 'redeem' ? 'ticket-confirmation' : 'bank-transfer-out'}
                    size={20}
                    color={txn.type === 'redeem' ? '#15803d' : '#d97706'}
                  />
                </View>
                <View style={styles.txnInfo}>
                  <Text style={[styles.txnTitle, { color: colors.textMain }]} numberOfLines={1}>{txn.title}</Text>
                  <Text style={[styles.txnDate, { color: colors.textMuted }]}>{new Date(txn.date).toLocaleDateString('en-IN')}</Text>
                </View>
                <Text style={[styles.txnAmount, { color: txn.type === 'redeem' ? colors.success : colors.error }]}>
                  {txn.type === 'redeem' ? '+' : '-'}₹{txn.amount}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  loader: { flex: 1, justifyContent: 'center' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerLogo: { width: 40, height: 40, borderRadius: 10 },
  brandName: { fontSize: 20, fontWeight: '700' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center', position: 'relative' },
  badge: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  avatarBtn: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  bannerSection: { paddingHorizontal: 20, marginBottom: 8 },
  bannerCard: { borderRadius: 16, padding: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bannerContent: { flex: 1, marginLeft: 12 },
  bannerTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 4 },
  bannerSub: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  welcomeSection: { paddingHorizontal: 20, paddingVertical: 12 },
  welcomeText: { fontSize: 22, fontWeight: '700' },
  welcomeSub: { fontSize: 14, marginTop: 2 },
  walletCard: { marginHorizontal: 20, borderRadius: 16, padding: 20, marginBottom: 16 },
  walletRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginBottom: 16 },
  walletLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginBottom: 4 },
  walletAmount: { color: '#fff', fontSize: 28, fontWeight: '700' },
  walletDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.2)' },
  walletBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 10, paddingVertical: 10, gap: 4 },
  walletBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  redeemCta: { marginHorizontal: 20, borderRadius: 14, padding: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 24 },
  redeemCtaText: { color: '#fff', fontSize: 17, fontWeight: '700', flex: 1 },
  section: { paddingHorizontal: 20 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  viewAll: { fontSize: 14, fontWeight: '600' },
  offersScroll: { gap: 12, paddingRight: 20 },
  offerCard: { width: width * 0.55, borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 16 },
  offerBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, marginBottom: 10 },
  offerBadgeText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  offerTitle: { fontSize: 15, fontWeight: '600', marginBottom: 2 },
  offerPack: { fontSize: 12, marginBottom: 6 },
  offerDesc: { fontSize: 12, lineHeight: 16 },
  emptyCard: { borderRadius: 14, padding: 32, alignItems: 'center', marginBottom: 16 },
  emptyText: { fontSize: 16, fontWeight: '600', marginTop: 12 },
  emptySubtext: { fontSize: 13, marginTop: 4, textAlign: 'center' },
  txnCard: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 14, borderWidth: 1, marginBottom: 8 },
  txnIcon: { width: 40, height: 40, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  txnInfo: { flex: 1 },
  txnTitle: { fontSize: 14, fontWeight: '600' },
  txnDate: { fontSize: 12, marginTop: 2 },
  txnAmount: { fontSize: 16, fontWeight: '700' },
});
