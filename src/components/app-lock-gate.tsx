// src/components/app-lock-gate.tsx

import { useCallback, useEffect, useState } from 'react';
import { AppState, Modal, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { StateView } from '@/components/state-view';
import { reportError } from '@/lib/report-error';
import {
  confirmIdentity,
  isPrompting,
  loadAppLock,
  lockApp,
  saveAppLock,
  unlockApp,
  useAppLock,
} from '@/security/app-lock';
import { useColors } from '@/theme';

const RELOCK_AFTER_MS = 30_000;

export function AppLockGate({ active }: { active: boolean }) {
  const colors = useColors();
  const { signOut } = useSession();
  const { loaded, locked } = useAppLock();
  const [failed, setFailed] = useState(false);

  const unlock = useCallback(async () => {
    try {
      const success = await confirmIdentity('Unlock Spur VTU');
      if (success) unlockApp();
      setFailed(!success);
    } catch {
      reportError({ source: 'app_lock.unlock' });
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void loadAppLock();
  }, []);

  useEffect(() => {
    let leftAt: number | null = null;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'background' && !isPrompting()) leftAt = Date.now();
      if (next === 'active') {
        if (leftAt !== null && Date.now() - leftAt > RELOCK_AFTER_MS) lockApp();
        leftAt = null;
      }
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!active || !locked) return;
    const timer = setTimeout(() => void unlock(), 0);
    return () => clearTimeout(timer);
  }, [active, locked, unlock]);

  async function leave() {
    try {
      await saveAppLock(false);
    } catch {
      reportError({ source: 'app_lock.reset' });
    }
    await signOut();
  }

  return (
    <Modal visible={active && (!loaded || locked)} animationType="none" onRequestClose={() => {}}>
      <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
        {loaded ? (
          <StateView
            icon={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
            title="Spur VTU is locked"
            message={
              failed
                ? 'We could not confirm it is you. Try again, or sign out.'
                : 'Use your fingerprint, face or device passcode to continue.'
            }
            actionLabel="Unlock"
            onAction={() => void unlock()}
            secondaryLabel="Sign out"
            onSecondary={() => void leave()}
          />
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', padding: 16 },
});
