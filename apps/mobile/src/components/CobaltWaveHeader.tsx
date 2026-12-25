import React from 'react';
import { Image, Platform, StatusBar, StyleSheet, View, type ViewStyle } from 'react-native';
import Constants from 'expo-constants';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { DREVO_ASSETS } from '../assets/drevoAssets';
import { DREVO_COLORS, DREVO_RADII } from '../theme/drevoTheme';

interface CobaltWaveHeaderProps {
  children?: React.ReactNode;
  variant?: 'hero' | 'auth' | 'compact';
  bottomRadius?: number;
  paddingBottom?: number;
  isRtl?: boolean;
  style?: ViewStyle;
}

export function getTopSafeOffset(): number {
  if (Platform.OS === 'ios') {
    return Math.max(Constants.statusBarHeight || 44, 44);
  }
  return Math.max(StatusBar.currentHeight || 24, 24);
}

export const CobaltWaveHeader: React.FC<CobaltWaveHeaderProps> = ({
  children,
  variant = 'hero',
  bottomRadius,
  paddingBottom,
  isRtl = false,
  style,
}) => {
  const radius =
    bottomRadius ?? (variant === 'auth' ? DREVO_RADII.authWave : DREVO_RADII.headerWave);
  const padBottom =
    paddingBottom ?? (variant === 'auth' ? 96 : variant === 'compact' ? 20 : 64);
  const padTop = getTopSafeOffset() + 12;

  return (
    <View
      style={[
        styles.container,
        {
          borderBottomLeftRadius: radius,
          borderBottomRightRadius: radius,
          paddingTop: padTop,
          paddingBottom: padBottom,
        },
        style,
      ]}
    >
      {/* Background image texture for .yd-herohead */}
      {variant === 'hero' && (
        <Image
          source={DREVO_ASSETS.cardBg}
          style={[StyleSheet.absoluteFill, { opacity: 0.22 }]}
          resizeMode="cover"
        />
      )}

      {/* 155deg Cobalt Gradient + Translucent White Wave SVG */}
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 400 260"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="drevoCobaltGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={DREVO_COLORS.cobaltDeep} stopOpacity={variant === 'hero' ? '0.92' : '1'} />
            <Stop offset="55%" stopColor={DREVO_COLORS.cobalt} stopOpacity={variant === 'hero' ? '0.88' : '1'} />
            <Stop offset="100%" stopColor={DREVO_COLORS.cobaltGradientEnd} stopOpacity={variant === 'hero' ? '0.92' : '1'} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="400" height="260" fill="url(#drevoCobaltGrad)" />
        <Path
          d="M-30 165 C60 110, 145 215, 250 155 C325 112, 375 130, 435 90 L435 280 L-30 280 Z"
          fill="#FFFFFF"
          fillOpacity="0.07"
        />
        <Path
          d="M-20 205 C95 150, 210 245, 420 140"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.22"
          strokeWidth="1.8"
        />
        <Path
          d="M-20 85 C110 40, 240 120, 425 55"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.12"
          strokeWidth="1.2"
        />
      </Svg>

      {/* Subtle White Drevo Mark Watermark */}
      <Image
        source={DREVO_ASSETS.markWhite}
        style={[
          styles.watermark,
          isRtl ? { left: -24, transform: [{ scaleX: -1 }] } : { right: -24 },
        ]}
        resizeMode="contain"
      />

      <View style={styles.content}>{children}</View>
    </View>
  );
};

interface NavyPassportSurfaceProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const NavyPassportSurface: React.FC<NavyPassportSurfaceProps> = ({
  children,
  style,
}) => (
  <View style={[styles.passportWrap, style]}>
    <Svg
      style={StyleSheet.absoluteFill}
      viewBox="0 0 400 220"
      preserveAspectRatio="none"
    >
      <Defs>
        <LinearGradient id="drevoPassportGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#0A1230" />
          <Stop offset="55%" stopColor="#10205A" />
          <Stop offset="100%" stopColor="#0044FC" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="400" height="220" fill="url(#drevoPassportGrad)" />
      <Path
        d="M-10 150 C90 100, 210 200, 420 90 L420 220 L-10 220 Z"
        fill="#FFFFFF"
        fillOpacity="0.06"
      />
    </Svg>
    <View style={styles.content}>{children}</View>
  </View>
);

const styles = StyleSheet.create({
  container: {
    backgroundColor: DREVO_COLORS.cobalt,
    overflow: 'hidden',
    position: 'relative',
    paddingHorizontal: 20,
  },
  watermark: {
    position: 'absolute',
    bottom: 12,
    width: 140,
    height: 140,
    opacity: 0.12,
  },
  content: {
    position: 'relative',
    zIndex: 2,
  },
  passportWrap: {
    backgroundColor: DREVO_COLORS.ink,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    padding: 20,
  },
});
