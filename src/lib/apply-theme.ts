// src/lib/apply-theme.ts

import { Appearance, Platform } from 'react-native';

import type { ThemeSetting } from '@/api/types';

export function applyTheme(theme: ThemeSetting): void {
  if (Platform.OS === 'web') return;
  Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme);
}
