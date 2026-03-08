import { createContext, useContext } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeColors {
  primary: string;
  primaryForeground: string;
  secondary: string;
  background: string;
  surface: string;
  surfaceHighlight: string;
  textMain: string;
  textMuted: string;
  border: string;
  success: string;
  error: string;
  overlay: string;
}

export interface ThemeContextType {
  colors: ThemeColors;
  isDark: boolean;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
}

export const lightColors: ThemeColors = {
  primary: '#b42222',
  primaryForeground: '#ffffff',
  secondary: '#f97316',
  background: '#f8f6f6',
  surface: '#ffffff',
  surfaceHighlight: '#fff1f2',
  textMain: '#1f2937',
  textMuted: '#6b7280',
  border: '#e5e7eb',
  success: '#15803d',
  error: '#ef4444',
  overlay: 'rgba(0,0,0,0.5)',
};

export const darkColors: ThemeColors = {
  primary: '#dc2626',
  primaryForeground: '#ffffff',
  secondary: '#fb923c',
  background: '#201212',
  surface: '#2d1b1b',
  surfaceHighlight: '#3f2525',
  textMain: '#f3f4f6',
  textMuted: '#9ca3af',
  border: '#451a1a',
  success: '#22c55e',
  error: '#f87171',
  overlay: 'rgba(0,0,0,0.7)',
};

export const ThemeContext = createContext<ThemeContextType>({
  colors: lightColors,
  isDark: false,
  themeMode: 'system',
  setThemeMode: () => {},
});

export const useTheme = () => useContext(ThemeContext);
