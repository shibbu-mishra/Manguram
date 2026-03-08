import { useEffect, useState, useCallback } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeContext, lightColors, darkColors, ThemeMode } from '../src/contexts/ThemeContext';
import { AuthContext } from '../src/contexts/AuthContext';

export default function RootLayout() {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isDark = themeMode === 'system' ? systemScheme === 'dark' : themeMode === 'dark';
  const colors = isDark ? darkColors : lightColors;

  useEffect(() => {
    (async () => {
      try {
        const savedTheme = await AsyncStorage.getItem('theme_mode');
        if (savedTheme) setThemeModeState(savedTheme as ThemeMode);
        const savedToken = await AsyncStorage.getItem('auth_token');
        const savedUser = await AsyncStorage.getItem('auth_user');
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
        }
      } catch (e) {}
      finally { setIsLoading(false); }
    })();
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    setThemeModeState(mode);
    await AsyncStorage.setItem('theme_mode', mode);
  }, []);

  const setAuth = useCallback(async (t: string | null, u: any) => {
    setToken(t);
    setUser(u);
    if (t && u) {
      await AsyncStorage.setItem('auth_token', t);
      await AsyncStorage.setItem('auth_user', JSON.stringify(u));
    }
  }, []);

  const logout = useCallback(async () => {
    setToken(null);
    setUser(null);
    await AsyncStorage.removeItem('auth_token');
    await AsyncStorage.removeItem('auth_user');
  }, []);

  return (
    <ThemeContext.Provider value={{ colors, isDark, themeMode, setThemeMode }}>
      <AuthContext.Provider value={{ token, user, setAuth, logout, isLoading }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="profile-complete" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="offers" />
          <Stack.Screen name="add-payout" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="personal-info" />
          <Stack.Screen name="bank-accounts" />
          <Stack.Screen name="help-support" />
          <Stack.Screen name="terms" />
        </Stack>
      </AuthContext.Provider>
    </ThemeContext.Provider>
  );
}
