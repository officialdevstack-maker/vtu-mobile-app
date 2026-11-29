// src/components/text-field.tsx

import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type StyleProp,
  type TextStyle,
} from 'react-native';

import { MIN_TOUCH, fontSize, radius, useColors } from '@/theme';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string | null;
  hint?: string;
  style?: StyleProp<TextStyle>;
  leading?: ReactNode;
};

export function TextField({ label, error, hint, style, leading, ...props }: TextFieldProps) {
  const colors = useColors();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
          },
        ]}>
        {leading}
        <TextInput
          {...props}
          style={[
            styles.input,
            { color: colors.text },
            leading ? styles.inputWithLeading : null,
            style,
          ]}
          placeholderTextColor={colors.textSecondary}
        />
      </View>
      {error ? (
        <Text accessibilityRole="alert" style={[styles.meta, { color: colors.danger }]}>
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4 },
  label: { fontSize: fontSize.sm + 1, fontWeight: '700' },
  inputWrap: {
    minHeight: MIN_TOUCH,
    borderWidth: 1,
    borderRadius: radius,
    paddingHorizontal: 8,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    minHeight: MIN_TOUCH - 20,
    fontSize: fontSize.base + 1,
    paddingHorizontal: 4,
  },
  inputWithLeading: { paddingLeft: 8 },
  meta: { fontSize: fontSize.sm, lineHeight: 16 },
});
