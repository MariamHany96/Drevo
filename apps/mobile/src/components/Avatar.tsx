import React, { useState } from 'react';
import { Image, StyleSheet, Text, View, type ImageSourcePropType, type ViewStyle } from 'react-native';
import { resolveImageSource } from '../assets/drevoAssets';
import { DREVO_COLORS, DREVO_SHADOWS } from '../theme/drevoTheme';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface AvatarProps {
  src?: string | ImageSourcePropType;
  name: string;
  size?: AvatarSize;
  verified?: boolean;
  ring?: boolean;
  style?: ViewStyle;
}

const DIMS: Record<AvatarSize, { size: number; radius: number; fontSize: number }> = {
  xs: { size: 32, radius: 16, fontSize: 11 },
  sm: { size: 40, radius: 14, fontSize: 12 },
  md: { size: 48, radius: 16, fontSize: 14 },
  lg: { size: 56, radius: 16, fontSize: 16 },
  xl: { size: 72, radius: 24, fontSize: 20 },
};

const FALLBACK_COLORS = [
  DREVO_COLORS.cobalt,
  DREVO_COLORS.emeraldBright,
  DREVO_COLORS.ink,
  '#1E40AF',
];

function getInitials(name: string): string {
  const parts = (name || 'DR').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return (parts[0] || 'DR').slice(0, 2).toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  verified = false,
  ring = false,
  style,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const spec = DIMS[size];
  const resolved = resolveImageSource(src);
  const showFallback = !resolved || imgFailed;
  const bg = FALLBACK_COLORS[(name || '').length % FALLBACK_COLORS.length];

  return (
    <View style={[styles.container, style]}>
      {showFallback ? (
        <View
          style={[
            styles.box,
            {
              width: spec.size,
              height: spec.size,
              borderRadius: spec.radius,
              backgroundColor: bg,
              borderColor: ring ? DREVO_COLORS.cobalt : DREVO_COLORS.border,
              borderWidth: ring ? 2 : 1,
            },
          ]}
        >
          <Text style={[styles.initials, { fontSize: spec.fontSize }]}>
            {getInitials(name)}
          </Text>
        </View>
      ) : (
        <Image
          source={resolved}
          onError={() => setImgFailed(true)}
          style={[
            styles.img,
            {
              width: spec.size,
              height: spec.size,
              borderRadius: spec.radius,
              borderColor: ring ? DREVO_COLORS.cobalt : DREVO_COLORS.border,
              borderWidth: ring ? 2 : 1,
            },
          ]}
          resizeMode="cover"
        />
      )}
      {verified && (
        <View style={styles.verifiedBadge}>
          <Text style={styles.verifiedMark}>✓</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    flexShrink: 0,
  },
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  img: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: DREVO_COLORS.emeraldBright,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.soft,
  },
  verifiedMark: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    lineHeight: 11,
  },
});
