import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { MIN_TOUCH, fontSize, radius, useColors } from '@/theme';

const KEYS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['', '0', 'delete'],
] as const;

type PurchasePinModalProps = {
  visible: boolean;
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  disabled?: boolean;
};

export function PurchasePinModal({
  visible,
  value,
  onChange,
  onClose,
  disabled = false,
}: PurchasePinModalProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  function addDigit(digit: string) {
    if (!disabled && value.length < 4) onChange(`${value}${digit}`);
  }

  function deleteDigit() {
    if (!disabled && value.length > 0) onChange(value.slice(0, -1));
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close PIN keyboard"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 24),
            },
          ]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <View style={styles.heading}>
            <View style={styles.headingText}>
              <Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>
                Enter your transaction PIN
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Your PIN stays private and secure.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close PIN entry"
              onPress={onClose}
              style={({ pressed }) => [
                styles.close,
                { borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <SymbolView
                tintColor={colors.text}
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={18}
              />
            </Pressable>
          </View>

          <View
            accessible
            accessibilityLabel={`Transaction PIN, ${value.length} of 4 digits entered`}
            accessibilityLiveRegion="polite"
            style={styles.dots}>
            {Array.from({ length: 4 }, (_, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    borderColor: colors.text,
                    backgroundColor: index < value.length ? colors.text : 'transparent',
                  },
                ]}
              />
            ))}
          </View>

          <View style={styles.keypad}>
            {KEYS.map((row, rowIndex) => (
              <View key={rowIndex} style={styles.keyRow}>
                {row.map((key, keyIndex) => {
                  if (key === '') {
                    return <View key="empty" style={styles.key} importantForAccessibility="no" />;
                  }
                  if (key === 'delete') {
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityLabel="Delete last digit"
                        disabled={disabled || value.length === 0}
                        onPress={deleteDigit}
                        style={({ pressed }) => [
                          styles.key,
                          styles.keyButton,
                          { backgroundColor: colors.background, borderColor: colors.border },
                          pressed && styles.pressed,
                          (disabled || value.length === 0) && styles.disabled,
                        ]}>
                        <SymbolView
                          tintColor={colors.text}
                          name={{ ios: 'delete.left', android: 'backspace', web: 'backspace' }}
                          size={22}
                        />
                      </Pressable>
                    );
                  }
                  return (
                    <Pressable
                      key={keyIndex}
                      accessibilityRole="button"
                      accessibilityLabel={key}
                      disabled={disabled || value.length === 4}
                      onPress={() => addDigit(key)}
                      style={({ pressed }) => [
                        styles.key,
                        styles.keyButton,
                        { backgroundColor: colors.background, borderColor: colors.border },
                        pressed && styles.pressed,
                        (disabled || value.length === 4) && styles.disabled,
                      ]}>
                      <Text style={[styles.digit, { color: colors.text }]}>{key}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
          <Button label="Done" onPress={onClose} disabled={disabled || value.length !== 4} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 20,
  },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headingText: { flex: 1, gap: 4 },
  title: { fontSize: fontSize.lg, fontWeight: '700' },
  subtitle: { fontSize: fontSize.base },
  close: {
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius,
  },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  keypad: { gap: 8 },
  keyRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  key: { width: '31%', height: MIN_TOUCH + 8 },
  keyButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius,
  },
  digit: { fontSize: 24, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
});
