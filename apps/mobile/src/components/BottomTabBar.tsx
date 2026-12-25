import React from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Calendar, GraduationCap, Home, User, Users } from 'lucide-react-native';
import { useApp } from '../context/MobileAppContext';
import { MobileTab, useMobileNavigation } from '../navigation/MobileNavigationContext';
import { DREVO_COLORS, rtlRow } from '../theme/drevoTheme';

export const BottomTabBar: React.FC = () => {
  const { isRtl, activeRescue } = useApp();
  const { activeTab, setActiveTab } = useMobileNavigation();

  const isLifeSubRoute =
    activeTab === 'care' || activeTab === 'rescue' || activeTab === 'cars' || activeTab === 'garage';

  const tabs: Array<{
    id: MobileTab;
    labelEn: string;
    labelAr: string;
    badge?: boolean;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'home',
      labelEn: 'Home',
      labelAr: 'الرئيسية',
      renderIcon: (active) => (
        <Home size={20} strokeWidth={active ? 2.4 : 1.9} color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted} />
      ),
    },
    {
      id: 'coaches',
      labelEn: 'Coaches',
      labelAr: 'المدربون',
      renderIcon: (active) => (
        <Users size={20} strokeWidth={active ? 2.4 : 1.9} color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted} />
      ),
    },
    {
      id: 'lessons',
      labelEn: 'Lessons',
      labelAr: 'الحصص',
      renderIcon: (active) => (
        <Calendar size={20} strokeWidth={active ? 2.4 : 1.9} color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted} />
      ),
    },
    {
      id: 'learn',
      labelEn: 'Learn',
      labelAr: 'تعلّم',
      renderIcon: (active) => (
        <GraduationCap size={20} strokeWidth={active ? 2.4 : 1.9} color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted} />
      ),
    },
    {
      id: 'profile',
      labelEn: 'Profile',
      labelAr: 'حسابي',
      badge: Boolean(activeRescue),
      renderIcon: (active) => (
        <User size={20} strokeWidth={active ? 2.4 : 1.9} color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted} />
      ),
    },
  ];

  return (
    <View style={[styles.container, rtlRow(isRtl)]}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id || (tab.id === 'profile' && isLifeSubRoute);
        return (
          <TouchableOpacity
            key={tab.id}
            activeOpacity={0.75}
            onPress={() => setActiveTab(tab.id)}
            style={styles.tabBtn}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <View style={[styles.pill, isActive && styles.pillActive]}>
              {tab.renderIcon(isActive)}
              {tab.badge && <View style={styles.badgeDot} />}
            </View>
            <Text
              style={[styles.label, isActive && styles.labelActive]}
              numberOfLines={1}
            >
              {isRtl ? tab.labelAr : tab.labelEn}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'ios' ? 22 : 12,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabBtn: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  pill: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  badgeDot: {
    position: 'absolute',
    top: 5,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DREVO_COLORS.crimson,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  labelActive: {
    color: DREVO_COLORS.cobalt,
  },
});
