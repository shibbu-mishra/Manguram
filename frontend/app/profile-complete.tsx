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

export default function ProfileCompleteScreen() {
  const { colors } = useTheme();
  const { token, setAuth, user } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [dob, setDob] = useState('');
  const [loading, setLoading] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/profile/complete`, {
        email, address, city, pincode, dob,
      }, { headers });
      await setAuth(token, res.data);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)');
  };

  const fields = [
    { key: 'email', label: 'Email Address', value: email, set: setEmail, placeholder: 'your@email.com', keyboard: 'email-address' as const },
    { key: 'address', label: 'Address', value: address, set: setAddress, placeholder: 'Street address', keyboard: 'default' as const },
    { key: 'city', label: 'City', value: city, set: setCity, placeholder: 'City name', keyboard: 'default' as const },
    { key: 'pincode', label: 'Pincode', value: pincode, set: setPincode, placeholder: '6-digit pincode', keyboard: 'numeric' as const },
    { key: 'dob', label: 'Date of Birth', value: dob, set: setDob, placeholder: 'DD/MM/YYYY', keyboard: 'default' as const },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={[styles.iconCircle, { backgroundColor: colors.surfaceHighlight }]}>
              <MaterialCommunityIcons name="account-check" size={40} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.textMain }]}>Complete Your Profile</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Help us personalize your experience</Text>
          </View>

          <View style={styles.form}>
            {/* Avatar placeholder */}
            <TouchableOpacity testID="upload-avatar-btn" style={[styles.avatarBtn, { borderColor: colors.border }]}>
              <View style={[styles.avatarPlaceholder, { backgroundColor: colors.primary }]}>
                <Text style={styles.avatarInitial}>{(user?.name || 'U')[0].toUpperCase()}</Text>
              </View>
              <View style={[styles.cameraBadge, { backgroundColor: colors.secondary }]}>
                <MaterialCommunityIcons name="camera" size={14} color="#fff" />
              </View>
            </TouchableOpacity>

            {fields.map((f) => (
              <View key={f.key} style={styles.fieldWrap}>
                <Text style={[styles.label, { color: colors.textMain }]}>{f.label}</Text>
                <TextInput
                  testID={`profile-${f.key}-input`}
                  style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                  placeholder={f.placeholder}
                  placeholderTextColor={colors.textMuted}
                  keyboardType={f.keyboard}
                  value={f.value}
                  onChangeText={f.set}
                  autoCapitalize={f.key === 'email' ? 'none' : 'words'}
                />
              </View>
            ))}

            <TouchableOpacity
              testID="profile-submit-btn"
              style={[styles.submitBtn, { backgroundColor: colors.primary }]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Submit</Text>}
            </TouchableOpacity>

            <TouchableOpacity testID="profile-skip-btn" style={styles.skipBtn} onPress={handleSkip}>
              <Text style={[styles.skipText, { color: colors.textMuted }]}>Skip for now</Text>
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
  header: { alignItems: 'center', paddingTop: 32, paddingBottom: 24 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '700' },
  subtitle: { fontSize: 14, marginTop: 4 },
  form: { paddingHorizontal: 24, paddingBottom: 40 },
  avatarBtn: { alignSelf: 'center', marginBottom: 24, position: 'relative' },
  avatarPlaceholder: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  avatarInitial: { color: '#fff', fontSize: 32, fontWeight: '700' },
  cameraBadge: { position: 'absolute', bottom: 0, right: 0, width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  fieldWrap: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 16 },
  submitBtn: { height: 56, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  submitBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  skipBtn: { alignItems: 'center', marginTop: 16, padding: 12 },
  skipText: { fontSize: 15, fontWeight: '500' },
});
