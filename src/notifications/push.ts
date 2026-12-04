import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { registerDevice } from '@/api/account';
import { reportError } from '@/lib/report-error';
import { brand } from '@/theme';

const CHANNEL_ID = 'default';

export async function sendPushToken(token: string): Promise<void> {
  await registerDevice({ kind: 'fcm', token });
}

export async function registerForPush(prompt: boolean): Promise<boolean> {
  if (Platform.OS !== 'android') return false;

  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Orders and wallet',
    importance: AndroidImportance.HIGH,
    lightColor: brand.marigold,
  });

  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && prompt && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) return false;

  const token = await Notifications.getDevicePushTokenAsync();
  if (typeof token.data !== 'string') return false;
  await sendPushToken(token.data);
  return true;
}

export async function disablePush(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.unregisterForNotificationsAsync();
  } catch {
    reportError({ source: 'push.unregister' });
  }
}
