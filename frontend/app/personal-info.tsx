import { useState, useEffect } from 'react';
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

export default function PersonalInfoScreen() {
  const { colors } = useTheme();
  const { token, user, setAuth } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [address, setAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [dob, setDob] = useState(user?.dob || '');
  const [loading, setLoading] = useState(false);

  const headers = { Authorization: `Bearer ${token}` };

  const handleUpdate = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API}/api/profile/update`, {
        name, email, address, city, pincode, dob,
      }, { headers });
      await setAuth(token, res.data);
      Alert.alert('Success', 'Profile updated successfully');
    } catch (e: any) {
      Alert.alert('Error', e.response?.data?.detail || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { key: 'name', label: 'Name', value: name, set: setName, placeholder: 'Your name' },
    { key: 'email', label: 'Email Address', value: email, set: setEmail, placeholder: 'your@email.com', keyboard: 'email-address' as const },
    { key: 'address', label: 'Address', value: address, set: setAddress, placeholder: 'Street address' },
    { key: 'city', label: 'City', value: city, set: setCity, placeholder: 'City name' },
    { key: 'pincode', label: 'Pincode', value: pincode, set: setPincode, placeholder: '6-digit pincode', keyboard: 'numeric' as const },
    { key: 'dob', label: 'Date of Birth', value: dob, set: setDob, placeholder: 'DD/MM/YYYY' },
  ];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <View style={styles.headerRow}>
          <TouchableOpacity testID="personal-back-btn" onPress={() => router.back()} style={[styles.backBtn, { backgroundColor: colors.surface }]}>
            <MaterialCommunityIcons name="arrow-left" size={22} color={colors.textMain} />
          </TouchableOpacity>
          <Text style={[styles.screenTitle, { color: colors.textMain }]}>Personal Information</Text>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
          {fields.map((f) => (
            <View key={f.key} style={styles.fieldWrap}>
              <Text style={[styles.label, { color: colors.textMain }]}>{f.label}</Text>
              <TextInput
                testID={`edit-${f.key}-input`}
                style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.textMain }]}
                placeholder={f.placeholder}
                placeholderTextColor={colors.textMuted}
                keyboardType={f.keyboard || 'default'}
                value={f.value}
                onChangeText={f.set}
                autoCapitalize={f.key === 'email' ? 'none' : 'words'}
              />
            </View>
          ))}
          <TouchableOpacity
            testID="update-details-btn"
            style={[styles.submitBtn, { backgroundColor: colors.primary }]}
            onPress={handleUpdate}
            disabled={loading}
            activeOpacity={0.8}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnText}>Update Details</Text>}
          </TouchableOpacity>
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
  form: { paddingHorizontal: 24, paddingBottom: 40 },
  fieldWrap: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { height: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 16, fontSize: 16 },
  submitBtn: { height: 56, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  submitBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
