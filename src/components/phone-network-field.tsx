// src/components/phone-network-field.tsx

import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FilterChip } from '@/components/filter-chip';
import { NetworkLogo } from '@/components/network-logo';
import { TextField } from '@/components/text-field';
import { groupPhone, isValidPhone, normalizePhone } from '@/lib/format';
import { detectPhoneNetwork, type NetworkOption } from '@/lib/network';
import { MIN_TOUCH, fontSize, radius, useColors } from '@/theme';

type PhoneNetworkFieldProps = {
  phone: string;
  onPhoneChange: (phone: string) => void;
  networks: NetworkOption[];
  network: NetworkOption;
  onNetworkChange: (networkId: string) => void;
  myNumber?: string | null;
  error?: string | null;
};

export function PhoneNetworkField({
  phone,
  onPhoneChange,
  networks,
  network,
  onNetworkChange,
  myNumber,
  error,
}: PhoneNetworkFieldProps) {
  const colors = useColors();
  const [open, setOpen] = useState(false);
  const detected = detectPhoneNetwork(phone, networks);
  const mismatch = !!detected && detected.id !== network.id;

  function changePhone(text: string) {
    const next = text.replace(/[^\d+]/g, '').slice(0, 14);
    const nextDetected = detectPhoneNetwork(next, networks);
    onPhoneChange(next);
    // Only switch when the detected network changes, so a manual choice is kept while typing.
    if (nextDetected && nextDetected.id !== detected?.id && nextDetected.id !== network.id) {
      onNetworkChange(nextDetected.id);
    }
  }

  function choose(id: string) {
    setOpen(false);
    if (id !== network.id) onNetworkChange(id);
  }

  const hint = mismatch
    ? `This number looks like ${detected.name}, but ${network.name} is selected.`
    : isValidPhone(phone)
      ? `${groupPhone(phone)} · ${network.name}`
      : `${network.name} selected. Tap the logo to change.`;

  return (
    <View style={styles.wrap}>
      <TextField
        label="Phone number"
        value={phone}
        onChangeText={changePhone}
        onFocus={() => setOpen(false)}
        placeholder="08031234567"
        keyboardType="phone-pad"
        autoComplete="off"
        autoCorrect={false}
        error={error}
        hint={hint}
        leading={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Network: ${network.name}. Change network`}
            accessibilityState={{ expanded: open }}
            hitSlop={8}
            onPress={() => setOpen((value) => !value)}
            style={({ pressed }) => [styles.trigger, pressed && styles.pressed]}>
            <NetworkLogo name={network.name} compact />
            <SymbolView
              tintColor={colors.textSecondary}
              name={{
                ios: open ? 'chevron.up' : 'chevron.down',
                android: open ? 'expand_less' : 'expand_more',
                web: open ? 'expand_less' : 'expand_more',
              }}
              size={14}
            />
          </Pressable>
        }
      />

      {open ? (
        <View style={[styles.options, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {networks.map((item) => {
            const selected = item.id === network.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityLabel={item.name}
                accessibilityState={{ checked: selected }}
                onPress={() => choose(item.id)}
                style={({ pressed }) => [
                  styles.option,
                  selected && { backgroundColor: colors.background },
                  pressed && styles.pressed,
                ]}>
                <NetworkLogo name={item.name} compact />
                <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
                {selected ? (
                  <SymbolView
                    tintColor={colors.text}
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={16}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {myNumber ? (
        <View style={styles.chips}>
          <FilterChip
            label="My number"
            selected={false}
            onPress={() => changePhone(normalizePhone(myNumber))}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  trigger: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 6 },
  options: { borderRadius: radius, borderWidth: 1, overflow: 'hidden' },
  option: {
    minHeight: MIN_TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
  },
  name: { flex: 1, fontSize: fontSize.base + 1, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pressed: { opacity: 0.85 },
});
