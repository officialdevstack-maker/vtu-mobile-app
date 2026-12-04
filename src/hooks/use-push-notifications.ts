import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { isLookupReference } from '@/api/endpoints';
import { reportError } from '@/lib/report-error';
import { registerForPush, sendPushToken } from '@/notifications/push';

const REFRESH_KEYS = ['notifications', 'me', 'balance', 'transactions', 'order'];

export function usePushNotifications(enabled: boolean): void {
  const queryClient = useQueryClient();
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!enabled || Platform.OS !== 'android') return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    let registered = false;
    let busy = false;

    async function register(prompt: boolean): Promise<void> {
      if (registered || busy) return;
      busy = true;
      try {
        registered = await registerForPush(prompt);
      } catch {
        reportError({ source: 'push.register' });
      } finally {
        busy = false;
      }
    }

    void register(true);

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void register(false);
    });
    const tokenChange = Notifications.addPushTokenListener((token) => {
      if (typeof token.data !== 'string') return;
      void sendPushToken(token.data).catch(() => {
        reportError({ source: 'push.token_update' });
      });
    });

    return () => {
      appState.remove();
      tokenChange.remove();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const subscription = Notifications.addNotificationReceivedListener(() => {
      for (const key of REFRESH_KEYS) {
        void queryClient.invalidateQueries({ queryKey: [key] });
      }
    });
    return () => subscription.remove();
  }, [enabled, queryClient]);

  useEffect(() => {
    if (!enabled || !response) return;
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;

    const reference = response.notification.request.content.data?.reference;
    for (const key of REFRESH_KEYS) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
    if (
      typeof reference === 'string' &&
      (isLookupReference(reference) || reference.startsWith('flw-'))
    ) {
      router.push({ pathname: '/order/[reference]', params: { reference } });
    } else {
      router.push('/notifications');
    }
    Notifications.clearLastNotificationResponse();
  }, [enabled, response, queryClient]);
}
