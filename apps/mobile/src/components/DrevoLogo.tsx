import React from 'react';
import { Image, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { DREVO_ASSETS } from '../assets/drevoAssets';
import { DREVO_COLORS, rtlRow } from '../theme/drevoTheme';

interface DrevoLogoProps {
  variant?: 'dark' | 'light' | 'mark' | 'mark-light';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  subtitle?: string;
  isRtl?: boolean;
  style?: ViewStyle;
}

const HEIGHT_MAP = {
  xs: 28,
  sm: 34,
  md: 40,
  lg: 64,
} as const;

const MARK_SIZE_MAP = {
  xs: 28,
  sm: 32,
  md: 40,
  lg: 56,
} as const;

export const DrevoLogo: React.FC<DrevoLogoProps> = ({
  variant = 'dark',
  size = 'md',
  subtitle,
  isRtl = false,
  style,
}) => {
  const isLight = variant === 'light' || variant === 'mark-light';

  if (variant === 'mark' || variant === 'mark-light') {
    const dim = MARK_SIZE_MAP[size];
    return (
      <Image
        source={variant === 'mark-light' ? DREVO_ASSETS.markWhite : DREVO_ASSETS.markColour}
        style={[{ width: dim, height: dim }, style as any]}
        resizeMode="contain"
      />
    );
  }

  const h = HEIGHT_MAP[size];
  const w = Math.round(h * 3.1);

  return (
    <View style={[styles.wrap, rtlRow(isRtl), style]}>
      <Image
        source={isLight ? DREVO_ASSETS.logoWhite : DREVO_ASSETS.logoColour}
        style={{ width: w, height: h }}
        resizeMode="contain"
      />
      {subtitle ? (
        <View
          style={[
            styles.badge,
            isLight ? styles.badgeLight : styles.badgeDark,
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: isLight ? '#FFFFFF' : DREVO_COLORS.cobalt },
            ]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeLight: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  badgeDark: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
