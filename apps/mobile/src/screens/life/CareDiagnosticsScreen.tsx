import React, { useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lightbulb,
  MapPin,
  Search,
  Star,
  Wrench,
} from 'lucide-react-native';
import { DREVO_ASSETS } from '../../assets/drevoAssets';
import { CobaltWaveHeader, DrevoButton, DrevoLogo, TextInputField } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import { MAINTENANCE_SCHEDULE, SERVICE_CENTERS, WARNING_LIGHTS } from '../../core/data/seedCatalog';
import type { ServiceCenter, WarningLight } from '../../core/types';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

export const CareDiagnosticsScreen: React.FC<{
  onSelectWarningLight: (wl: WarningLight) => void;
  onSelectServiceCenter: (sc: ServiceCenter) => void;
}> = ({ onSelectWarningLight, onSelectServiceCenter }) => {
  const { language } = useApp();
  const isRtl = language === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<'all' | 'red' | 'yellow'>('all');
  const [activeTab, setActiveTab] = useState<'lights' | 'schedule' | 'centers'>('lights');

  const filteredLights = WARNING_LIGHTS.filter((light) => {
    if (selectedSeverity !== 'all' && light.severity !== selectedSeverity) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      light.name.toLowerCase().includes(q) ||
      light.nameAr.includes(q) ||
      light.code.toLowerCase().includes(q) ||
      light.category.toLowerCase().includes(q)
    );
  });

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Drevo Care Wave Hero */}
      <CobaltWaveHeader variant="hero" isRtl={isRtl} style={styles.heroHeader}>
        <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
          <DrevoLogo variant="light" size="xs" />
          <View style={[styles.badgeWrap, rtlRow(isRtl)]}>
            <Wrench size={14} color={DREVO_COLORS.amber} />
            <Text style={styles.badgeText}>{translate('common.ui_drevo_care')}</Text>
          </View>
        </View>

        <Text style={[styles.heroTitle, rtlText(isRtl)]}>
          {translate('common.ui_dashboard_warnings_service_guide')}
        </Text>
        <Text style={[styles.heroSubtitle, rtlText(isRtl)]}>
          {translate('common.ui_look_up_warning_lights_instantly_review_mileage')}
        </Text>

        <View style={styles.searchWrap}>
          <TextInputField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              translate('common.ui_search_by_light_name_symptom_or_code_e_g_engine')
            }
            isRtl={isRtl}
          />
        </View>
      </CobaltWaveHeader>

      {/* Main Body */}
      <View style={styles.bodyWrap}>
        {/* Care Photo Card */}
        <View style={styles.photoCard}>
          <Image
            source={DREVO_ASSETS.care}
            style={styles.photoImg}
            resizeMode="cover"
          />
        </View>

        {/* Segmented Section Navigation */}
        <View style={styles.segmentWrap}>
          {[
            { id: 'lights' as const, labelKey: 'common.ui_care_warning_lights' as const },
            { id: 'schedule' as const, labelKey: 'common.ui_care_maintenance' as const },
            { id: 'centers' as const, labelKey: 'common.ui_care_service_centers' as const },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.8}
                style={[
                  styles.segmentBtn,
                  isSelected && styles.segmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    isSelected && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}
                >
                  {translate(tab.labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Tab 1: Warning Lights Lookup */}
        {activeTab === 'lights' && (
          <View style={styles.tabContent}>
            {/* Severity Filter Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.severityScroll, rtlRow(isRtl)]}
            >
              <Text style={[styles.filterLabel, rtlText(isRtl)]}>
                {translate('common.ui_severity')}
              </Text>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => setSelectedSeverity('all')}
                style={[
                  styles.filterPill,
                  selectedSeverity === 'all' && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    selectedSeverity === 'all' && styles.filterPillTextActive,
                  ]}
                >
                  {translate('common.ui_all')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => setSelectedSeverity('red')}
                style={[
                  styles.filterPill,
                  selectedSeverity === 'red' ? styles.filterPillRedActive : styles.filterPillRed,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    selectedSeverity === 'red' ? styles.filterPillTextRedActive : styles.filterPillTextRed,
                  ]}
                >
                  {translate('common.ui_red_critical_stop')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => setSelectedSeverity('yellow')}
                style={[
                  styles.filterPill,
                  selectedSeverity === 'yellow' ? styles.filterPillAmberActive : styles.filterPillAmber,
                ]}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    selectedSeverity === 'yellow' ? styles.filterPillTextAmberActive : styles.filterPillTextAmber,
                  ]}
                >
                  {translate('common.ui_yellow_caution')}
                </Text>
              </TouchableOpacity>
            </ScrollView>

            {filteredLights.length === 0 ? (
              <View style={styles.emptyCard}>
                <Search size={32} color={DREVO_COLORS.inkMuted} />
                <Text style={styles.emptyTitle}>
                  {translate('common.ui_no_matching_warning_lights')}
                </Text>
                <Text style={styles.emptyDesc}>
                  {translate('common.ui_try_clearing_your_search_query_or_switching_the')}
                </Text>
                <DrevoButton
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    setSearchQuery('');
                    setSelectedSeverity('all');
                  }}
                >
                  {translate('common.ui_reset_filters')}
                </DrevoButton>
              </View>
            ) : (
              <View style={styles.lightsList}>
                {filteredLights.map((light) => {
                  const isRed = light.severity === 'red';
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={light.id}
                      onPress={() => onSelectWarningLight(light)}
                      activeOpacity={0.82}
                      style={[styles.lightCard, rtlRow(isRtl)]}
                    >
                      <View style={[styles.lightIconWrap, isRed ? styles.iconRed : styles.iconAmber]}>
                        <AlertTriangle
                          size={20}
                          color={isRed ? DREVO_COLORS.crimson : DREVO_COLORS.amberIcon}
                        />
                      </View>

                      <View style={styles.lightInfoWrap}>
                        <View style={[styles.lightTitleRow, rtlRow(isRtl)]}>
                          <Text style={[styles.lightName, rtlText(isRtl)]}>
                            {isRtl ? light.nameAr : light.name}
                          </Text>
                          <Text style={styles.lightCode}>{light.code}</Text>
                        </View>

                        <Text style={[styles.lightAction, rtlText(isRtl)]} numberOfLines={1}>
                          {isRtl ? light.immediateActionAr : light.immediateAction}
                        </Text>

                        <View style={[styles.lightMetaRow, rtlRow(isRtl)]}>
                          <Text
                            style={[
                              styles.lightDriveStatus,
                              { color: isRed ? DREVO_COLORS.crimson : DREVO_COLORS.amberTextDeep },
                            ]}
                          >
                            {light.safeToDrive
                              ? translate('common.ui_drivable_with_caution')
                              : translate('common.ui_immediate_stop_tow')}
                          </Text>
                          <Text style={styles.metaDot}>·</Text>
                          <Text style={styles.metaCategory}>
                            {isRtl ? light.categoryAr : light.category}
                          </Text>
                        </View>
                      </View>

                      <View style={[styles.chevronWrap, rtlFlip(isRtl)]}>
                        <ChevronRight size={18} color={DREVO_COLORS.inkMuted} />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Tab 2: Maintenance Mileage Schedule */}
        {activeTab === 'schedule' && (
          <View style={styles.tabContent}>
            <View style={styles.guideBanner}>
              <Text style={[styles.guideTitle, rtlText(isRtl)]}>
                {translate('common.ui_egypt_periodic_maintenance_guidelines')}
              </Text>
              <Text style={[styles.guideSubtitle, rtlText(isRtl)]}>
                {translate('common.ui_optimized_for_high_summer_temperatures_cairo_sto')}
              </Text>
            </View>

            <View style={styles.scheduleList}>
              {MAINTENANCE_SCHEDULE.map((item) => (
                <View key={item.id} style={styles.scheduleCard}>
                  <View style={[styles.scheduleHeaderRow, rtlRow(isRtl)]}>
                    <View style={styles.scheduleTitleWrap}>
                      <Text style={[styles.scheduleKm, rtlText(isRtl)]}>
                        {item.intervalKm.toLocaleString()}{' '}
                        {translate('common.ui_km_milestone')}
                      </Text>
                      <Text style={[styles.scheduleTitle, rtlText(isRtl)]}>
                        {isRtl ? item.titleAr : item.title}
                      </Text>
                    </View>
                    <View style={styles.schedulePriceWrap}>
                      <Text style={styles.schedulePrice}>
                        ~{item.estimatedCostEgp.toLocaleString()}
                      </Text>
                      <Text style={styles.schedulePriceSub}>
                        {translate('common.ui_egp_est')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.scheduleItemsWrap}>
                    {(isRtl ? item.itemsAr : item.items).map((itm, idx) => (
                      <View key={idx} style={[styles.scheduleItemRow, rtlRow(isRtl)]}>
                        <CheckCircle2 size={14} color={DREVO_COLORS.cobalt} style={styles.checkIcon} />
                        <Text style={[styles.scheduleItemText, rtlText(isRtl)]}>{itm}</Text>
                      </View>
                    ))}
                  </View>

                  {item.recommendedSeasonTip && (
                    <View style={[styles.seasonTipWrap, rtlRow(isRtl)]}>
                      <Lightbulb size={14} color={DREVO_COLORS.amberIcon} style={styles.tipIcon} />
                      <Text style={[styles.seasonTipText, rtlText(isRtl)]}>
                        {isRtl ? item.recommendedSeasonTipAr : item.recommendedSeasonTip}
                      </Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Tab 3: Service Centers Directory */}
        {activeTab === 'centers' && (
          <View style={styles.tabContent}>
            <View style={styles.centersList}>
              {SERVICE_CENTERS.map((sc) => (
                <View key={sc.id} style={styles.centerCard}>
                  <View style={[styles.centerTopRow, rtlRow(isRtl)]}>
                    <View style={styles.centerInfoWrap}>
                      <View style={[styles.centerNameRow, rtlRow(isRtl)]}>
                        <Text style={[styles.centerName, rtlText(isRtl)]}>
                          {isRtl ? sc.nameAr : sc.name}
                        </Text>
                        {sc.verifiedPartner && (
                          <Text style={styles.verifiedTag}>
                            · ✓ {translate('common.ui_verified_2')}
                          </Text>
                        )}
                      </View>
                      <View style={[styles.centerAddressRow, rtlRow(isRtl)]}>
                        <MapPin size={13} color={DREVO_COLORS.crimson} />
                        <Text style={[styles.centerAddress, rtlText(isRtl)]} numberOfLines={1}>
                          {isRtl ? sc.addressAr : sc.address}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.ratingWrap, rtlRow(isRtl)]}>
                      <Star size={13} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
                      <Text style={styles.ratingNum}>{sc.rating}</Text>
                      <Text style={styles.reviewCount}>({sc.reviewsCount})</Text>
                    </View>
                  </View>

                  {/* Services Tags */}
                  <View style={[styles.servicesWrap, rtlRow(isRtl)]}>
                    {sc.servicesOffered.slice(0, 3).map((srv, si) => (
                      <View key={si} style={styles.servicePill}>
                        <Text style={styles.servicePillText}>
                          {isRtl ? srv.serviceNameAr : srv.serviceName} ·{' '}
                          <Text style={styles.servicePillPrice}>
                            {srv.priceEgp} {translate('common.ui_egp')}
                          </Text>
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Center Footer */}
                  <View style={[styles.centerFooter, rtlRow(isRtl)]}>
                    <View style={[styles.hoursWrap, rtlRow(isRtl)]}>
                      <Clock size={13} color={DREVO_COLORS.inkMuted} />
                      <Text style={styles.hoursText}>{sc.openHours}</Text>
                    </View>

                    <DrevoButton
                      size="sm"
                      variant="primary"
                      onPress={() => onSelectServiceCenter(sc)}
                      leftIcon={<Calendar size={14} color="#FFFFFF" />}
                    >
                      {translate('common.ui_book_appointment')}
                    </DrevoButton>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  contentContainer: {
    paddingBottom: 100,
  },
  heroHeader: {
    marginBottom: -16,
  },
  headerTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgeWrap: {
    alignItems: 'center',
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#DCE4FF',
  },
  heroTitle: {
    ...DREVO_TYPE.h1,
    color: '#FFFFFF',
    marginTop: 4,
  },
  heroSubtitle: {
    ...DREVO_TYPE.body,
    color: '#DCE4FF',
    marginTop: 4,
    marginBottom: 12,
  },
  searchWrap: {
    marginTop: 6,
  },
  bodyWrap: {
    paddingHorizontal: 16,
    gap: 14,
  },
  photoCard: {
    borderRadius: 20,
    overflow: 'hidden',
    height: 140,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    ...DREVO_SHADOWS.cardSubtle,
  },
  photoImg: {
    width: '100%',
    height: '100%',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: DREVO_COLORS.well,
    borderRadius: DREVO_RADII.pillSegmentWrap,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DREVO_RADII.pillSegment,
    paddingHorizontal: 6,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
    ...DREVO_SHADOWS.soft,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  segmentTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
  },
  tabContent: {
    gap: 12,
  },
  severityScroll: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  filterPillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  filterPillTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
  },
  filterPillRed: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  filterPillRedActive: {
    backgroundColor: DREVO_COLORS.crimson,
    borderColor: DREVO_COLORS.crimson,
  },
  filterPillTextRed: {
    color: DREVO_COLORS.crimson,
    fontWeight: '700',
  },
  filterPillTextRedActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  filterPillAmber: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderColor: DREVO_COLORS.amberBorder,
  },
  filterPillAmberActive: {
    backgroundColor: DREVO_COLORS.amber,
    borderColor: DREVO_COLORS.amber,
  },
  filterPillTextAmber: {
    color: DREVO_COLORS.amberTextDeep,
    fontWeight: '700',
  },
  filterPillTextAmberActive: {
    color: DREVO_COLORS.ink,
    fontWeight: '800',
  },
  emptyCard: {
    padding: 24,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  emptyDesc: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 6,
  },
  lightsList: {
    gap: 10,
  },
  lightCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  lightIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconRed: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimsonBorder,
    borderWidth: 1,
  },
  iconAmber: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderColor: DREVO_COLORS.amberBorder,
    borderWidth: 1,
  },
  lightInfoWrap: {
    flex: 1,
    gap: 2,
  },
  lightTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  lightName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  lightCode: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  lightAction: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  lightMetaRow: {
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  lightDriveStatus: {
    fontSize: 10,
    fontWeight: '800',
  },
  metaDot: {
    color: DREVO_COLORS.borderStrong,
    fontSize: 10,
  },
  metaCategory: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  chevronWrap: {
    paddingStart: 4,
  },
  guideBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 4,
  },
  guideTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  guideSubtitle: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
  scheduleList: {
    gap: 12,
  },
  scheduleCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
    ...DREVO_SHADOWS.cardSubtle,
  },
  scheduleHeaderRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  scheduleTitleWrap: {
    flex: 1,
  },
  scheduleKm: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    textTransform: 'uppercase',
  },
  scheduleTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    marginTop: 2,
  },
  schedulePriceWrap: {
    alignItems: 'flex-end',
  },
  schedulePrice: {
    fontSize: 14,
    fontWeight: '900',
    color: DREVO_COLORS.emeraldBright,
  },
  schedulePriceSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  scheduleItemsWrap: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 6,
  },
  scheduleItemRow: {
    alignItems: 'flex-start',
    gap: 8,
  },
  checkIcon: {
    marginTop: 2,
  },
  scheduleItemText: {
    flex: 1,
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 18,
  },
  seasonTipWrap: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'flex-start',
    gap: 6,
  },
  tipIcon: {
    marginTop: 2,
  },
  seasonTipText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.amberTextDeep,
    lineHeight: 16,
  },
  centersList: {
    gap: 12,
  },
  centerCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  centerTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  centerInfoWrap: {
    flex: 1,
  },
  centerNameRow: {
    alignItems: 'center',
    gap: 6,
  },
  centerName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  verifiedTag: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  centerAddressRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  centerAddress: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
  ratingWrap: {
    alignItems: 'center',
    gap: 4,
  },
  ratingNum: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.amberIcon,
  },
  reviewCount: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  servicesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  servicePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  servicePillText: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  servicePillPrice: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
  },
  centerFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hoursWrap: {
    alignItems: 'center',
    gap: 4,
  },
  hoursText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
});
