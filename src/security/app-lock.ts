// src/security/app-lock.ts

import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { reportError } from '@/lib/report-error';

const KEY = 'spur_app_lock';

type AppLockState = { loaded: boolean; enabled: boolean; locked: boolean };

let state: AppLockState = { loaded: false, enabled: false, locked: false };
let started = false;
let prompting = false;
const listeners = new Set<() => void>();

function setState(next: Partial<AppLockState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;

export function useAppLock(): AppLockState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export const isPrompting = () => prompting;

export async function loadAppLock(): Promise<void> {
  if (started) return;
  started = true;
  if (Platform.OS === 'web') {
    setState({ loaded: true });
    return;
  }
  try {
    const enabled = (await SecureStore.getItemAsync(KEY)) === '1';
    setState({ loaded: true, enabled, locked: enabled });
  } catch {
    reportError({ source: 'app_lock.load' });
    setState({ loaded: true, enabled: true, locked: true });
  }
}

export async function canUseDeviceLock(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const level = await LocalAuthentication.getEnrolledLevelAsync();
  return level !== LocalAuthentication.SecurityLevel.NONE;
}

export async function confirmIdentity(promptMessage: string): Promise<boolean> {
  if (prompting) return false;
  prompting = true;
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
    });
    return result.success;
  } finally {
    prompting = false;
  }
}

export async function saveAppLock(enabled: boolean): Promise<void> {
  if (enabled) await SecureStore.setItemAsync(KEY, '1');
  else await SecureStore.deleteItemAsync(KEY);
  setState({ enabled, locked: false });
}

export function lockApp(): void {
  if (state.enabled) setState({ locked: true });
}

export function unlockApp(): void {
  setState({ locked: false });
}
