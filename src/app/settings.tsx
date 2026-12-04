// src/app/settings.tsx

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { updateProfile } from '@/api/account';
import { getMe } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { Me, ThemeSetting, UserSettings } from '@/api/types';
import { Button } from '@/components/button';
import { FilterChip } from '@/components/filter-chip';
import { ErrorState, LoadingState, SuccessState } from '@/components/states';
import { TextField } from '@/components/text-field';
import { MaxContentWidth } from '@/constants/theme';
import { useSlowLoading } from '@/hooks/use-slow-loading';
import { applyTheme } from '@/lib/apply-theme';
import { isValidPhone, normalizePhone } from '@/lib/format';
import { reportError } from '@/lib/report-error';
import { canUseDeviceLock, confirmIdentity, saveAppLock, useAppLock } from '@/security/app-lock';
import { MIN_TOUCH, fontSize, radius, useColors } from '@/theme';

type ToggleKey = Exclude<keyof UserSettings, 'theme' | 'confirmPurchases'>;

const TOGGLES: { key: ToggleKey; label: string }[] = [
  { key: 'useCashbackDefault', label: 'Use cashback by default' },
  { key: 'notifyPush', label: 'Push notifications' },
  { key: 'notifyEmail', label: 'Email notifications' },
  { key: 'notifySms', label: 'SMS notifications' },
  { key: 'notifyTransactions', label: 'Transaction updates' },
  { key: 'notifyPromotions', label: 'Promotions' },
  { key: 'loginAlerts', label: 'Login alerts' },
];

const THEMES: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export default function SettingsScreen() {
  const colors = useColors();
  const me = useQuery({ queryKey: ['me'], queryFn: getMe });
  const slow = useSlowLoading(me.isLoading);

  let profile;
  if (me.isLoading) {
    profile = <LoadingState compact slow={slow} />;
  } else if (me.isError || !me.data) {
    profile = <ErrorState compact error={me.error} onRetry={() => void me.refetch()} />;
  } else if (!me.data.settings) {
    profile = (
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Profile and notification settings are not available yet.
      </Text>
    );
  } else {
    profile = <ProfileForm me={me.data} settings={me.data.settings} />;
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets>
        <View style={styles.content}>
          {Platform.OS === 'web' ? null : <AppLockCard />}
          {profile}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function AppLockCard() {
  const colors = useColors();
  const { loaded, enabled } = useAppLock();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(next: boolean) {
    setBusy(true);
    setError(null);
    try {
      if (next && !(await canUseDeviceLock())) {
        setError('Set up a screen lock, fingerprint or face on your phone first.');
      } else if (await confirmIdentity(next ? 'Turn on app lock' : 'Turn off app lock')) {
        await saveAppLock(next);
      }
    } catch {
      reportError({ source: 'app_lock.save' });
      setError('We could not update app lock. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ToggleRow
        label="Biometric app lock"
        value={enabled}
        disabled={!loaded || busy}
        onChange={(next) => void toggle(next)}
      />
      <Text style={[styles.note, { color: colors.textSecondary }]}>
        Ask for your fingerprint, face or passcode when you open the app.
      </Text>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

function ProfileForm({ me, settings }: { me: Me; settings: UserSettings }) {
  const colors = useColors();
  const queryClient = useQueryClient();
  const [phone, setPhone] = useState(me.phone ?? '');
  const [values, setValues] = useState<UserSettings>(settings);
  const [showErrors, setShowErrors] = useState(false);
  const phoneOk = phone === '' || isValidPhone(phone);

  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: (_result, input) => {
      applyTheme(input.settings.theme);
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    },
  });

  function submit() {
    setShowErrors(true);
    if (!phoneOk || save.isPending) return;
    save.mutate({ phone: phone === '' ? null : normalizePhone(phone), settings: values });
  }

  if (save.isSuccess) {
    return <SuccessState compact title="Settings saved" onAction={() => router.back()} />;
  }

  return (
    <>
      <TextField
        label="Phone number"
        value={phone}
        onChangeText={(text) => setPhone(text.replace(/[^\d+]/g, '').slice(0, 14))}
        keyboardType="phone-pad"
        placeholder="08031234567"
        editable={!save.isPending}
        error={showErrors && !phoneOk ? 'Enter a valid 11-digit Nigerian number.' : null}
      />
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {TOGGLES.map((item) => (
          <ToggleRow
            key={item.key}
            label={item.label}
            value={values[item.key]}
            disabled={save.isPending}
            onChange={(next) => setValues((current) => ({ ...current, [item.key]: next }))}
          />
        ))}
      </View>
      <Text accessibilityRole="header" style={[styles.label, { color: colors.text }]}>
        Theme
      </Text>
      <View style={styles.chips}>
        {THEMES.map((item) => (
          <FilterChip
            key={item.value}
            label={item.label}
            selected={values.theme === item.value}
            disabled={save.isPending}
            onPress={() => setValues((current) => ({ ...current, theme: item.value }))}
          />
        ))}
      </View>
      {save.isError ? (
        <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
          {errorMessage(save.error)}
        </Text>
      ) : null}
      <Button label="Save changes" onPress={submit} loading={save.isPending} />
    </>
  );
}

function ToggleRow({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      <Switch accessibilityLabel={label} value={value} disabled={disabled} onValueChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { alignItems: 'center', padding: 16 },
  content: { width: '100%', maxWidth: MaxContentWidth, gap: 12 },
  card: { borderRadius: radius + 4, borderWidth: 1, padding: 16, gap: 8 },
  row: { minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowLabel: { flex: 1, fontSize: fontSize.base + 1, fontWeight: '600' },
  label: { fontSize: fontSize.base + 1, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  note: { fontSize: fontSize.sm + 1, lineHeight: 18 },
  error: { fontSize: fontSize.base, fontWeight: '600' },
});
