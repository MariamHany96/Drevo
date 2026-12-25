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
  Car,
  CheckCircle2,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react-native';
import { DREVO_ASSETS, resolveImageSource } from '../../assets/drevoAssets';
import { CobaltWaveHeader, DrevoButton, DrevoLogo, TextInputField } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import type { MarketplaceCar } from '../../core/types';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

export const CarsMarketplaceScreen: React.FC<{
  onOpenInspection: (car: MarketplaceCar) => void;
  onOpenComparison: () => void;
}> = ({ onOpenInspection, onOpenComparison }) => {
  const {
    cars,
    comparedCarIds,
    toggleCompareCar,
    language,
    setShowBookingSuccessToast,
  } = useApp();
  const isRtl = language === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMake, setSelectedMake] = useState<string>('all');

  const filteredCars = cars.filter((c) => {
    if (selectedMake !== 'all' && c.make.toLowerCase() !== selectedMake.toLowerCase()) {
      return false;
    }
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.make.toLowerCase().includes(q) ||
      c.model.toLowerCase().includes(q) ||
      c.showroomName.toLowerCase().includes(q)
    );
  });

  const handleContactShowroom = (car: MarketplaceCar) => {
    setShowBookingSuccessToast(
      isRtl
        ? `تم طلب حجز موعد معاينة وتجربة قيادة لسيارة ${car.make} ${car.model} مع معرض ${car.showroomNameAr}!`
        : `Test drive & viewing request sent to ${car.showroomName} for ${car.make} ${car.model}!`
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Drevo Cars Wave Hero */}
      <CobaltWaveHeader variant="hero" isRtl={isRtl} style={styles.heroHeader}>
        <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
          <DrevoLogo variant="light" size="xs" />
          <View style={[styles.badgeWrap, rtlRow(isRtl)]}>
            <ShieldCheck size={14} color={DREVO_COLORS.amber} />
            <Text style={styles.badgeText}>{isRtl ? 'سيارات معتمدة' : 'Drevo Cars'}</Text>
          </View>
        </View>

        <Text style={[styles.heroTitle, rtlText(isRtl)]}>
          {isRtl ? 'سيارات مفحوصة ١٥٠ نقطة من كبرى المعارض' : 'Certified Pre-Owned & Showrooms'}
        </Text>
        <Text style={[styles.heroSubtitle, rtlText(isRtl)]}>
          {isRtl
            ? 'شراء مضمون بدون مفاجآت: فحص فني هندسي مستقل، أوراق مرورية سليمة، وفابريكا بالكامل.'
            : 'Buy with absolute peace of mind: mandatory 150-point technical report and verified Moroor titles.'}
        </Text>

        <View style={styles.searchWrap}>
          <TextInputField
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              isRtl
                ? 'ابحث بالماركة أو الموديل (تويوتا، هيونداي، إم جي)...'
                : 'Search make or model (Toyota, Tucson, MG)...'
            }
            isRtl={isRtl}
          />
        </View>
      </CobaltWaveHeader>

      <View style={styles.bodyWrap}>
        {/* Compare Bar if cars selected */}
        {comparedCarIds.length > 0 && (
          <View style={[styles.compareBar, rtlRow(isRtl)]}>
            <View style={[styles.compareBarLeft, rtlRow(isRtl)]}>
              <Scale size={18} color="#FFFFFF" />
              <Text style={styles.compareBarText}>
                {isRtl
                  ? `تم تحديد (${comparedCarIds.length}/2) سيارة للمقارنة`
                  : `${comparedCarIds.length}/2 Cars Selected to Compare`}
              </Text>
            </View>

            <DrevoButton
              size="sm"
              variant="secondary"
              onPress={onOpenComparison}
              disabled={comparedCarIds.length < 2}
            >
              {isRtl ? 'قارن الآن' : 'Compare Now'}
            </DrevoButton>
          </View>
        )}

        {/* Make Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.filtersScroll, rtlRow(isRtl)]}
        >
          {[
            { id: 'all', label: isRtl ? 'كل الماركات' : 'All Makes' },
            { id: 'toyota', label: isRtl ? 'تويوتا' : 'Toyota' },
            { id: 'hyundai', label: isRtl ? 'هيونداي' : 'Hyundai' },
            { id: 'mg', label: isRtl ? 'إم جي' : 'MG' },
          ].map((m) => {
            const isSelected = selectedMake === m.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={m.id}
                onPress={() => setSelectedMake(m.id)}
                activeOpacity={0.8}
                style={[
                  styles.filterPill,
                  isSelected && styles.filterPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    isSelected && styles.filterTextActive,
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Cars List */}
        {filteredCars.length === 0 ? (
          <View style={styles.emptyCard}>
            <Car size={32} color={DREVO_COLORS.inkMuted} />
            <Text style={styles.emptyTitle}>
              {isRtl ? 'لا توجد سيارات مطابقة لبحثك' : 'No Matching Vehicles Found'}
            </Text>
            <Text style={styles.emptyDesc}>
              {isRtl
                ? 'جرب تغيير الماركة المختارة أو مسح كلمة البحث لعرض جميع السيارات المفحوصة.'
                : 'Try clearing your search or selecting All Makes to view all inspected cars.'}
            </Text>
            <DrevoButton
              size="sm"
              variant="secondary"
              onPress={() => {
                setSearchQuery('');
                setSelectedMake('all');
              }}
            >
              {isRtl ? 'عرض كل السيارات' : 'Show All Cars'}
            </DrevoButton>
          </View>
        ) : (
          <View style={styles.carsList}>
            {filteredCars.map((car) => {
              const isComparing = comparedCarIds.includes(car.id);
              const carSource = resolveImageSource(car.imageUrl, DREVO_ASSETS.cars);

              return (
                <View key={car.id} style={styles.carCard}>
                  {/* Photo & Badges */}
                  <View style={styles.photoContainer}>
                    <Image
                      source={carSource}
                      style={styles.carImage}
                      resizeMode="cover"
                    />

                    {/* Inspection Score Badge */}
                    <View style={[styles.scoreBadge, rtlRow(isRtl)]}>
                      <ShieldCheck size={14} color={DREVO_COLORS.emerald} />
                      <Text style={styles.scoreNum}>{car.inspectionScore}/100</Text>
                      <Text style={styles.scoreGrade}>
                        {isRtl ? 'فحص معتمد' : 'Grade A'}
                      </Text>
                    </View>

                    {/* Showroom Badge */}
                    <View style={styles.showroomBadge}>
                      <Text style={styles.showroomText}>
                        {isRtl ? car.showroomNameAr : car.showroomName}
                      </Text>
                    </View>
                  </View>

                  {/* Body Info */}
                  <View style={styles.carBody}>
                    <View style={[styles.titleRow, rtlRow(isRtl)]}>
                      <View style={styles.titleWrap}>
                        <Text style={[styles.carName, rtlText(isRtl)]}>
                          {car.year} {car.make} {car.model}
                        </Text>
                        <Text style={[styles.carDetails, rtlText(isRtl)]}>
                          {car.trim} ·{' '}
                          {isRtl
                            ? car.transmission.toLowerCase() === 'automatic'
                              ? 'أوتوماتيك'
                              : car.transmission.toLowerCase() === 'manual'
                              ? 'مانيوال'
                              : car.transmission
                            : car.transmission.toUpperCase()}{' '}
                          · {car.mileageKm.toLocaleString()} {isRtl ? 'كم' : 'KM'}
                        </Text>
                      </View>

                      <View style={styles.priceWrap}>
                        <Text style={styles.priceVal}>
                          {car.priceEgp.toLocaleString()}
                        </Text>
                        <Text style={styles.priceSub}>
                          {isRtl ? 'ج.م كاش / تقسيط' : 'EGP Cash'}
                        </Text>
                      </View>
                    </View>

                    {/* Highlights */}
                    <View style={styles.highlightsWrap}>
                      {(isRtl ? car.highlightsAr : car.highlights).slice(0, 2).map((hl, i) => (
                        <View key={i} style={[styles.highlightRow, rtlRow(isRtl)]}>
                          <CheckCircle2 size={13} color={DREVO_COLORS.emeraldBright} />
                          <Text style={[styles.highlightText, rtlText(isRtl)]} numberOfLines={1}>
                            {hl}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  {/* Actions */}
                  <View style={[styles.actionsRow, rtlRow(isRtl)]}>
                    <DrevoButton
                      size="sm"
                      variant="secondary"
                      style={styles.reportBtn}
                      onPress={() => onOpenInspection(car)}
                      leftIcon={<ShieldCheck size={14} color={DREVO_COLORS.emeraldBright} />}
                      isRtl={isRtl}
                    >
                      {isRtl ? 'تقرير الفحص (١٥٠ نقطة)' : '150-Point Report'}
                    </DrevoButton>

                    <DrevoButton
                      size="sm"
                      variant={isComparing ? 'primary' : 'outline'}
                      onPress={() => toggleCompareCar(car.id)}
                      leftIcon={<Scale size={14} color={isComparing ? '#FFFFFF' : DREVO_COLORS.cobalt} />}
                      isRtl={isRtl}
                    >
                      {isComparing ? (isRtl ? 'محدد' : 'Added') : isRtl ? 'مقارنة' : 'Compare'}
                    </DrevoButton>

                    <TouchableOpacity accessibilityRole="button"
                      onPress={() => handleContactShowroom(car)}
                      activeOpacity={0.82}
                      style={styles.phoneBtn}
                    >
                      <Phone size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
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
  compareBar: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...DREVO_SHADOWS.card,
  },
  compareBarLeft: {
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  compareBarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  filtersScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  filterPillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  filterTextActive: {
    color: DREVO_COLORS.cobalt,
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
  carsList: {
    gap: 14,
  },
  carCard: {
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    overflow: 'hidden',
    ...DREVO_SHADOWS.cardSubtle,
  },
  photoContainer: {
    height: 180,
    position: 'relative',
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  carImage: {
    width: '100%',
    height: '100%',
  },
  scoreBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    alignItems: 'center',
    gap: 4,
  },
  scoreNum: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.emerald,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  scoreGrade: {
    fontSize: 10,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  showroomBadge: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(10, 18, 48, 0.82)',
  },
  showroomText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  carBody: {
    padding: 14,
    gap: 10,
  },
  titleRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWrap: {
    flex: 1,
  },
  carName: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  carDetails: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  priceWrap: {
    alignItems: 'flex-end',
  },
  priceVal: {
    fontSize: 16,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  priceSub: {
    fontSize: 9,
    color: DREVO_COLORS.inkMuted,
  },
  highlightsWrap: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 4,
  },
  highlightRow: {
    alignItems: 'center',
    gap: 6,
  },
  highlightText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  actionsRow: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 4,
    alignItems: 'center',
    gap: 8,
  },
  reportBtn: {
    flex: 1,
  },
  phoneBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.emeraldBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
