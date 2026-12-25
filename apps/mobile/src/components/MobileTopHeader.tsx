import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, ChevronDown, Globe, UserCircle2 } from 'lucide-react-native';
import { useApp } from '../context/MobileAppContext';
import { useMobileNavigation } from '../navigation/MobileNavigationContext';
import { triggerHaptic } from '../services/nativeBridge';
import { DREVO_COLORS, DREVO_SHADOWS, rtlFlip, rtlRow, rtlText } from '../theme/drevoTheme';
import { DrevoLogo } from './DrevoLogo';
import { getTopSafeOffset } from './CobaltWaveHeader';

export const MobileTopHeader: React.FC = () => {
  const { role, language, setLanguage, isRtl, studentProfile, instructorProfile, onboardingType } = useApp();
  const { activeTab, setActiveTab, setShowAccountSheet } = useMobileNavigation();

  const tabTitles: Record<string, { en: string; ar: string }> = {
    home: { en: 'Home', ar: 'الرئيسية' },
    coaches: { en: 'Verified Coaches', ar: 'الكباتن المعتمدون' },
    lessons: { en: 'My Lessons', ar: 'حصصي التدريبية' },
    learn: { en: 'Learn', ar: 'تعلّم' },
    profile: { en: 'Profile & Settings', ar: 'حسابي والإعدادات' },
    care: { en: 'Car Diagnostics & Care', ar: 'فحص وصيانة السيارة' },
    rescue: { en: 'Roadside Rescue & SOS', ar: 'الإنقاذ والطوارئ' },
    cars: { en: 'Certified Cars Market', ar: 'سوق السيارات المعتمدة' },
    garage: { en: 'Digital Garage Log', ar: 'كراج سيارتي الرقمي' },
  };

  const isLifeSubRoute = ['care', 'rescue', 'cars', 'garage'].includes(activeTab) && role !== 'instructor';

  const roleBadge =
    role === 'instructor'
      ? isRtl
        ? 'كابتن'
        : 'Coach'
      : role === 'graduate'
        ? isRtl
          ? 'خريج'
          : 'Life'
        : isRtl
          ? 'متدرب'
          : 'Student';

  const subtitle =
    role === 'instructor'
      ? isRtl
        ? 'بوابة الكابتن المدرب'
        : 'Coach Console'
      : isRtl
        ? tabTitles[activeTab]?.ar || 'دريفو'
        : tabTitles[activeTab]?.en || 'Drevo';

  const displayName =
    role === 'instructor'
      ? instructorProfile.name?.split(' ')[0] || roleBadge
      : studentProfile.name?.split(' ')[0] || roleBadge;
  const topSafeOffset = Math.min(getTopSafeOffset(), 64);

  return (
    <View
      style={[
        styles.header,
        { paddingTop: topSafeOffset + 8 },
        isLifeSubRoute ? styles.headerLife : styles.headerDefault,
      ]}
    >
      <View style={[styles.row, rtlRow(isRtl)]}>
        <View style={[styles.leftCluster, rtlRow(isRtl)]}>
          {isLifeSubRoute ? (
            <>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={() => setActiveTab('home')}
                style={styles.backBtn}
                accessibilityLabel={isRtl ? 'رجوع' : 'Back'}
              >
                <View style={rtlFlip(isRtl)}>
                  <ArrowLeft size={20} color={DREVO_COLORS.ink} />
                </View>
              </TouchableOpacity>
              <Text style={[styles.lifeTitle, rtlText(isRtl)]} numberOfLines={1}>
                {subtitle}
              </Text>
            </>
          ) : (
            <View style={styles.brandCol}>
              <View style={[styles.brandRow, rtlRow(isRtl)]}>
                <DrevoLogo variant="dark" size="xs" isRtl={isRtl} />
                <Text style={styles.roleBadge}>· {roleBadge}</Text>
              </View>
              <Text style={[styles.subtitle, rtlText(isRtl)]} numberOfLines={1}>
                {subtitle}
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.rightCluster, rtlRow(isRtl)]}>
          {onboardingType === 'instructor' && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.75}
              onPress={() => {
                triggerHaptic('light');
                setLanguage(language === 'en' ? 'ar' : 'en');
              }}
              style={[styles.langBtn, rtlRow(isRtl)]}
            >
              <Globe size={16} color={DREVO_COLORS.cobalt} />
              <Text style={styles.langText}>{language === 'en' ? 'عربي' : 'EN'}</Text>
            </TouchableOpacity>
          )}

          {!isLifeSubRoute && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.8}
              onPress={() => {
                triggerHaptic('light');
                setShowAccountSheet(true);
              }}
              style={[styles.switcherBtn, rtlRow(isRtl)]}
            >
              <UserCircle2 size={16} color="#D6E0FF" />
              <Text style={styles.switcherName} numberOfLines={1}>
                {displayName}
              </Text>
              <ChevronDown size={14} color={DREVO_COLORS.borderStrong} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerDefault: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  headerLife: {
    backgroundColor: DREVO_COLORS.canvas,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftCluster: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lifeTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    letterSpacing: -0.3,
  },
  brandCol: {
    minWidth: 0,
  },
  brandRow: {
    alignItems: 'center',
    gap: 6,
  },
  roleBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  rightCluster: {
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  langBtn: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  switcherBtn: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    gap: 6,
    ...DREVO_SHADOWS.soft,
  },
  switcherName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    maxWidth: 80,
  },
});
