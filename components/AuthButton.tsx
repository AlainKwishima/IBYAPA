import { AppText } from './AppText';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';

import { useMobile } from '../hooks/useMobile';
import { colors, shadows, typography } from '../constants/theme';

type AuthButtonProps = {
  label: string;
  onPress: () => void;
  withArrow?: boolean;
  style?: ViewStyle;
  disabled?: boolean;
  loading?: boolean;
};

export function AuthButton({
  label,
  onPress,
  withArrow = false,
  style,
  disabled = false,
  loading = false,
}: AuthButtonProps) {
  const m = useMobile();
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        { height: m.touch(56), borderRadius: m.radius(28) },
        style,
        isDisabled && { opacity: 0.65 },
        pressed && !isDisabled && styles.buttonPressed,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.white} style={{ marginRight: m.scale(8) }} />
      ) : null}
      <AppText style={[styles.label, { fontSize: m.fontScale(15), lineHeight: m.fontScale(20) }]}>
        {loading ? 'Please wait...' : label}
      </AppText>
      {withArrow && !loading ? (
        <Feather name="arrow-right" size={m.icon(17)} color={colors.white} style={[styles.icon, { marginLeft: m.scale(8) }]} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    ...shadows.card,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  label: {
    ...typography.bodyStrong,
    color: colors.white,
  },
  icon: {
    marginLeft: 7,
  },
});
