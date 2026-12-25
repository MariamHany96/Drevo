import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { DREVO_ASSETS } from '../../assets/drevoAssets';
import { DREVO_COLORS } from '../../theme/drevoTheme';

interface DrevoSplashScreenProps {
  isRtl: boolean;
  onContinue: () => void;
}

export const DrevoSplashScreen: React.FC<DrevoSplashScreenProps> = ({
  isRtl,
  onContinue,
}) => {
  const progressAnim = useRef(new Animated.Value(0.25)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progressAnim, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: false,
        }),
        Animated.timing(progressAnim, {
          toValue: 0.25,
          duration: 1100,
          useNativeDriver: false,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [progressAnim]);

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['20%', '92%'],
  });

  return (
    <TouchableOpacity accessibilityRole="button"
      activeOpacity={0.96}
      onPress={onContinue}
      style={styles.root}
    >
      <Svg
        style={StyleSheet.absoluteFill}
        viewBox="0 0 390 844"
        preserveAspectRatio="none"
      >
        <Defs>
          <LinearGradient id="splashGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#0030B8" />
            <Stop offset="55%" stopColor="#0044FC" />
            <Stop offset="100%" stopColor="#2F63FF" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="390" height="844" fill="url(#splashGrad)" />
        <Path
          d="M-60 560C80 470 240 450 460 380V900H-60Z"
          fill="#FFFFFF"
          fillOpacity="0.06"
        />
        <Path
          d="M-60 260C100 210 260 160 460 70V-20H-60Z"
          fill="#001E8C"
          fillOpacity="0.25"
        />
      </Svg>

      <View style={styles.center}>
        <Image
          source={DREVO_ASSETS.logoWhite}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.loaderWrap}>
          <View style={styles.track}>
            <Animated.View style={[styles.bar, { width: barWidth }]} />
          </View>
          <Text style={styles.tapText}>
            {isRtl ? 'اضغط للمتابعة' : 'Tap to continue'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 48,
    zIndex: 2,
  },
  logo: {
    width: 248,
    height: 82,
  },
  loaderWrap: {
    alignItems: 'center',
    gap: 12,
  },
  track: {
    width: 96,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.25)',
    overflow: 'hidden',
  },
  bar: {
    height: 4,
    borderRadius: 2,
    backgroundColor: DREVO_COLORS.amber,
  },
  tapText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.75)',
  },
});
