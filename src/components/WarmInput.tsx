import React, { useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { Colors, Radii, Spacing } from '@/constants/theme';

interface WarmInputProps extends TextInputProps {
  label?: string;
  leftIcon?: IconName;
  rightAdornment?: React.ReactNode;
  errorText?: string;
  containerStyle?: ViewStyle;
}

const WEB_NO_OUTLINE = (
  Platform.OS === 'web' ? { outlineStyle: 'none', outlineWidth: 0 } : undefined
) as TextStyle | undefined;

export function WarmInput({
  label,
  leftIcon,
  rightAdornment,
  errorText,
  containerStyle,
  onFocus,
  onBlur,
  multiline,
  style,
  ...rest
}: WarmInputProps) {
  const [focused, setFocused] = useState(false);

  const borderColor = errorText
    ? Colors.dangerDark
    : focused
      ? 'rgba(196, 181, 253, 0.65)'
      : Colors.border;

  const backgroundColor = focused ? 'rgba(255, 255, 255, 0.11)' : 'rgba(255, 255, 255, 0.06)';

  return (
    <View style={[styles.group, containerStyle]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.field,
          multiline && styles.fieldMultiline,
          { borderColor, backgroundColor },
        ]}
      >
        {leftIcon ? (
          <Icon
            name={leftIcon}
            size={17}
            color={focused ? Colors.lilac : Colors.textSecondary}
          />
        ) : null}
        <TextInput
          {...rest}
          multiline={multiline}
          placeholderTextColor="#71717A"
          selectionColor={Colors.lilac}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, multiline && styles.inputMultiline, WEB_NO_OUTLINE, style]}
        />
        {rightAdornment}
      </View>
      {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md + 2,
    minHeight: 48,
    gap: Spacing.sm,
  },
  fieldMultiline: {
    alignItems: 'flex-start',
    paddingVertical: Spacing.sm + 2,
    minHeight: 82,
  },
  input: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: Colors.text,
  },
  inputMultiline: {
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.dangerDark,
  },
});
