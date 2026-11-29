// src/components/network-logo.tsx

import { StyleSheet, Text, View } from 'react-native';

import { networkColor, networkShortName } from '@/lib/network';
import { fontSize } from '@/theme';

type NetworkLogoProps = {
  name: string;
  compact?: boolean;
};

export function NetworkLogo({ name, compact = false }: NetworkLogoProps) {
  const backgroundColor = networkColor(name);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={`${name} network logo`}
      style={[
        styles.logo,
        compact ? styles.compact : null,
        { backgroundColor },
      ]}>
      <Text style={[styles.text, compact ? styles.compactText : null]} numberOfLines={1}>
        {networkShortName(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: {
    width: 48,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compact: { width: 40, height: 32, borderRadius: 8 },
  text: { color: '#FFFFFF', fontSize: fontSize.sm, fontWeight: '800' },
  compactText: { fontSize: fontSize.xs },
});
