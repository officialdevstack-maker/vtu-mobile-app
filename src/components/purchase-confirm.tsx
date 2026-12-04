// src/components/purchase-confirm.tsx

import { router, usePreventRemove } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { errorMessage } from '@/api/errors';
import { Button } from '@/components/button';
import { PurchasePinModal } from '@/components/purchase-pin-modal';
import type { PurchaseFlowView } from '@/hooks/use-purchase-flow';
import { formatNaira } from '@/lib/format';
import { fontSize, radius, useColors } from '@/theme';

type CashbackOption = {
  available: number;
  value: boolean;
  onChange: (value: boolean) => void;
};

type PurchaseConfirmProps = {
  flow: PurchaseFlowView;
  recipientLabel: string;
  recipient: string;
  amount: number;
  amountLabel?: string;
  payLabel?: string;
  cashback: CashbackOption | null;
  missingPin: boolean;
  lowBalanceText: string | null;
  note?: string;
  onPay: () => void;
  onEdit: () => void;
  children: ReactNode;
};

export function PurchaseConfirm({
  flow,
  recipientLabel,
  recipient,
  amount,
  amountLabel = 'You pay',
  payLabel = `Pay ${formatNaira(amount)}`,
  cashback,
  missingPin,
  lowBalanceText,
  note,
  onPay,
  onEdit,
  children,
}: PurchaseConfirmProps) {
  const colors = useColors();
  const pinError = flow.showPinError && flow.pin.length !== 4 ? 'Enter your 4-digit PIN.' : null;
  const [leaving, setLeaving] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);

  usePreventRemove(flow.isPaying || (flow.unknown && !leaving), ({ repeat }) => {
    if (flow.isPaying) return;
    const message = 'We have not confirmed this purchase. Check History before buying again.';
    const leave = () => {
      setLeaving(true);
      repeat();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(message)) leave();
      return;
    }
    Alert.alert('Leave this purchase?', message, [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: leave },
    ]);
  });

  return (
    <>
      <View
        accessible
        accessibilityLabel={`${recipientLabel} ${recipient}. ${amountLabel} ${formatNaira(amount)}.`}
        style={styles.hero}>
        <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>{recipientLabel}</Text>
        <Text style={[styles.recipient, { color: colors.text }]}>{recipient}</Text>
        <Text style={[styles.heroLabel, styles.payLabel, { color: colors.textSecondary }]}>
          {amountLabel}
        </Text>
        <Text style={[styles.amount, { color: colors.text }]}>{formatNaira(amount)}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {children}
        {cashback ? (
          <View style={styles.switchRow}>
            <Text style={[styles.body, styles.flex, { color: colors.text }]}>
              Use cashback ({formatNaira(cashback.available)} available)
            </Text>
            <Switch
              accessibilityLabel="Use cashback"
              value={cashback.value}
              onValueChange={cashback.onChange}
              disabled={flow.isPaying || flow.unknown}
            />
          </View>
        ) : null}
        {note ? <Text style={[styles.note, { color: colors.textSecondary }]}>{note}</Text> : null}
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          The final amount is confirmed by our server when you pay.
        </Text>
      </View>

      {lowBalanceText ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.danger }]}>
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
            {lowBalanceText}
          </Text>
          <Button label="Add money" variant="secondary" onPress={() => router.push('/fund')} />
        </View>
      ) : null}

      {missingPin ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.body, { color: colors.text }]}>
            You need a transaction PIN before you can buy.
          </Text>
          <Button label="Set your PIN" onPress={() => router.push('/pin')} />
        </View>
      ) : flow.unknown ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
            We could not confirm whether your purchase went through. Check its status before trying again.
          </Text>
          {flow.checkError ? (
            <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
              {errorMessage(flow.checkError)}
            </Text>
          ) : null}
          <Button label="Check status" onPress={flow.checkStatus} loading={flow.checking} />
        </View>
      ) : (
        <>
          {flow.notice ? (
            <Text style={[styles.body, styles.center, { color: colors.textSecondary }]}>
              {flow.notice}
            </Text>
          ) : null}
          <View style={styles.pinBlock}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Enter transaction PIN"
              accessibilityHint="Opens the secure numeric keypad"
              disabled={flow.isPaying}
              onPress={() => setPinModalVisible(true)}
              style={({ pressed }) => [styles.pinEntry, pressed && styles.pressed]}>
              <View
                accessible
                accessibilityLabel={`Transaction PIN, ${flow.pin.length} of 4 digits entered`}
                style={styles.pinDots}>
                {Array.from({ length: 4 }, (_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.pinDot,
                      {
                        borderColor: pinError ? colors.danger : colors.text,
                        backgroundColor: index < flow.pin.length ? colors.text : 'transparent',
                      },
                    ]}
                  />
                ))}
              </View>
              <View style={styles.pinPrompt}>
                <SymbolView
                  tintColor={colors.textSecondary}
                  name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
                  size={14}
                />
                <Text style={[styles.body, { color: colors.textSecondary }]}>
                  Tap to enter your transaction PIN
                </Text>
              </View>
            </Pressable>
            {pinError ? (
              <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>
                {pinError}
              </Text>
            ) : null}
          </View>
          {flow.payError ? (
            <Text accessibilityRole="alert" style={[styles.error, styles.center, { color: colors.danger }]}>
              {errorMessage(flow.payError)}
            </Text>
          ) : null}
          {flow.networkMismatch ? (
            <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.body, { color: colors.text }]}>
                If this number was moved to another network, you can buy anyway. Check the number
                carefully before you continue.
              </Text>
              <Button
                label="Buy anyway"
                variant="secondary"
                onPress={flow.overrideNetworkCheck}
                disabled={flow.isPaying}
              />
            </View>
          ) : null}
          <Button
            label={payLabel}
            onPress={onPay}
            loading={flow.isPaying}
            disabled={flow.pin.length !== 4}
          />
        </>
      )}

      <PurchasePinModal
        visible={pinModalVisible}
        value={flow.pin}
        onChange={flow.setPin}
        onClose={() => setPinModalVisible(false)}
        disabled={flow.isPaying}
      />

      {flow.unknown || flow.isPaying ? null : (
        <Button label="Edit details" variant="secondary" onPress={onEdit} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: 2, paddingVertical: 8 },
  heroLabel: { fontSize: fontSize.base },
  payLabel: { marginTop: 12 },
  recipient: {
    fontSize: fontSize.xl,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  amount: { fontSize: 34, fontWeight: '700', fontVariant: ['tabular-nums'] },
  card: { borderRadius: radius + 4, borderWidth: 1, padding: 16, gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pinBlock: { alignItems: 'center', gap: 8, paddingVertical: 8 },
  pinEntry: { minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: 10 },
  pinDots: { flexDirection: 'row', gap: 16 },
  pinDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  pinPrompt: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pressed: { opacity: 0.75 },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  body: { fontSize: fontSize.base + 1, lineHeight: 22 },
  note: { fontSize: fontSize.sm + 1, lineHeight: 18 },
  error: { fontSize: fontSize.base, fontWeight: '600' },
});
