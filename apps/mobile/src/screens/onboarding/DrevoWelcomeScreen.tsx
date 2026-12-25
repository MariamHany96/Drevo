import React from 'react';
import {
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Building2, Globe, Presentation } from 'lucide-react-native';
import { DREVO_ASSETS } from '../../assets/drevoAssets';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { useApp } from '../../context/MobileAppContext';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface DrevoWelcomeScreenProps {
  onGetStarted: () => void;
  onAlreadyHaveAccount: () => void;
  onContinueAsGuest: () => void;
  onOpenPitch?: () => void;
}

const SCREEN_HEIGHT = Dimensions.get('window').height;
const HERO_HEIGHT = Math.min(Math.max(Math.round(SCREEN_HEIGHT * 0.48), 330), 460);

export const DrevoWelcomeScreen: React.FC<DrevoWelcomeScreenProps> = ({
  onGetStarted,
  onAlreadyHaveAccount,
  onContinueAsGuest,
  onOpenPitch,
}) => {
  const { language, setLanguage, isRtl, setRole } = useApp();
  const topOffset = getTopSafeOffset() + 8;

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Hero Photo extracted from Drevo-Prototype.html (scrim fade into #FFFFFF) */}
        <View style={[styles.heroContainer, { height: HERO_HEIGHT }]}>
          <Image
            source={DREVO_ASSETS.welcome}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />

          <Svg
            style={StyleSheet.absoluteFill}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id="welcomeScrim" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#0A1230" stopOpacity="0.58" />
                <Stop offset="32%" stopColor="#0A1230" stopOpacity="0" />
                <Stop offset="62%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#welcomeScrim)" />
          </Svg>

          {/* Overlay Brand Logo & Language Toggle */}
          <View style={[styles.topOverlay, rtlRow(isRtl), { top: topOffset }]}>
            <Image
              source={DREVO_ASSETS.logoWhite}
              style={styles.logo}
              resizeMode="contain"
            />

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => {
                triggerHaptic('light');
                setLanguage(language === 'en' ? 'ar' : 'en');
              }}
              style={[styles.langBtn, rtlRow(isRtl)]}
            >
              <Globe size={18} color="#FFFFFF" />
              <Text style={styles.langText}>
                {language === 'en' ? 'عربي' : 'English'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Content & Actions Container */}
        <View style={styles.body}>
          <View style={styles.copyBlock}>
            <Text style={[styles.headline, rtlText(isRtl)]}>
              {isRtl
                ? 'اتعلم السواقة مع مدرب تقدر تثق فيه'
                : 'Learn to drive with a coach you can trust'}
            </Text>
            <Text style={[styles.subheadline, rtlText(isRtl)]}>
              {isRtl
                ? 'مدربين موثقين قريبين منك، دفع آمن، وكل اللي محتاجه لاختبار المرور.'
                : 'Verified coaches near you, protected payments, and everything you need for the Moroor test.'}
            </Text>
          </View>

          {/* Actions matching prototype */}
          <View style={styles.actionsWrap}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => {
                triggerHaptic('medium');
                onGetStarted();
              }}
              style={styles.primaryBtn}
            >
              <Text style={styles.primaryBtnText}>
                {isRtl ? 'ابدأ الآن' : 'Get started'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.75}
              onPress={() => {
                triggerHaptic('light');
                onAlreadyHaveAccount();
              }}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>
                {isRtl ? 'عندي حساب بالفعل' : 'I already have an account'}
              </Text>
            </TouchableOpacity>

            <View style={[styles.metaRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={() => {
                  triggerHaptic('light');
                  onContinueAsGuest();
                }}
                style={styles.guestBtn}
              >
                <Text style={styles.guestText}>
                  {isRtl ? 'تصفح كزائر' : 'Browse as Guest'}
                </Text>
              </TouchableOpacity>

              {onOpenPitch && (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.82}
                  onPress={() => {
                    triggerHaptic('light');
                    onOpenPitch();
                  }}
                  style={[styles.pitchBtn, rtlRow(isRtl)]}
                >
                  <Presentation size={14} color="#FFB020" />
                  <Text style={styles.pitchText}>
                    {isRtl ? 'عرض السنتر (PPTX / فيديو)' : 'Center Pitch & Video'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Direct In-App Portals */}
            <View style={[styles.portalRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => {
                  triggerHaptic('light');
                  setRole('center');
                }}
                style={[styles.portalBtn, rtlRow(isRtl)]}
              >
                <Building2 size={14} color={DREVO_COLORS.cobalt} />
                <Text style={styles.portalText}>
                  {isRtl ? 'دخول المراكز' : 'Centre sign-in'}
                </Text>
              </TouchableOpacity>

            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  heroContainer: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: DREVO_COLORS.ink,
  },
  topOverlay: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logo: {
    width: 110,
    height: 34,
  },
  langBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    gap: 6,
  },
  langText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  body: {
    flex: 1,
    paddingHorizontal: 24,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  copyBlock: {
    marginTop: -20,
    gap: 12,
  },
  headline: {
    fontSize: 31,
    lineHeight: 37,
    fontWeight: '800',
    letterSpacing: -0.6,
    color: DREVO_COLORS.ink,
  },
  subheadline: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  actionsWrap: {
    paddingTop: 24,
    gap: 8,
  },
  primaryBtn: {
    minHeight: 52,
    borderRadius: DREVO_RADII.button,
    backgroundColor: DREVO_COLORS.cobalt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    minHeight: 52,
    borderRadius: DREVO_RADII.button,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  metaRow: {
    paddingTop: 4,
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  guestBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  guestText: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  pitchBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    gap: 6,
  },
  pitchText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  portalRow: {
    paddingTop: 4,
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  portalBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  portalText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
});
