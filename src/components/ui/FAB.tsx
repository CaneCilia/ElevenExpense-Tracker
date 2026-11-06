import React from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme';
import { Text } from './Text';

export type FABSize = 'sm' | 'md' | 'lg';

export interface FABProps extends Omit<TouchableOpacityProps, 'style'> {
  icon: React.ReactNode;
  label?: string;
  size?: FABSize;
  style?: ViewStyle | (ViewStyle | undefined | null | false)[];
  onPress?: () => void;
  accessibilityLabel?: string;
}

export const FAB: React.FC<FABProps> = ({
  icon,
  label,
  size = 'md',
  style,
  onPress,
  accessibilityLabel,
  disabled,
  ...rest
}) => {
  const { theme, isDark } = useTheme();

  let height = 52;
  let minWidth = 52;
  let borderRadius = 26;
  let paddingHorizontal = 0;

  if (size === 'sm') {
    height = 40;
    minWidth = 40;
    borderRadius = 20;
  } else if (size === 'lg') {
    height = 60;
    minWidth = 60;
    borderRadius = 30;
  }

  if (label) {
    paddingHorizontal = size === 'sm' ? 14 : size === 'lg' ? 20 : 16;
  }

  const textColor = theme.colors.textInverse;

  const renderIcon = () => {
    if (!React.isValidElement(icon)) return icon;
    const iconElement = icon as React.ReactElement<{ color?: string; size?: number }>;
    const iconColor = iconElement.props?.color;
    if (!iconColor || iconColor === '#FFFFFF' || iconColor === '#ffffff') {
      return React.cloneElement(iconElement, { color: textColor });
    }
    return icon;
  };

  const fabStyle: ViewStyle = {
    height,
    minWidth: label ? undefined : minWidth,
    borderRadius,
    paddingHorizontal,
    backgroundColor: theme.colors.primary,
    borderColor: isDark ? 'rgba(255,255,255,0.15)' : theme.colors.borderSubtle,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: disabled ? 0.5 : 1,
    ...theme.shadows.md,
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label || 'Action button'}
      activeOpacity={0.85}
      disabled={disabled}
      onPress={onPress}
      style={[fabStyle, style]}
      {...rest}
    >
      {renderIcon()}
      {label ? (
        <Text
          variant={size === 'sm' ? 'captionMedium' : 'bodyMedium'}
          weight="700"
          color="inverse"
          style={{ marginLeft: 6 }}
        >
          {label}
        </Text>
      ) : null}
    </TouchableOpacity>
  );
};
