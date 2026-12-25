import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Award,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import type {
  CenterPoint,
  Coordinates,
  CoursePackage,
  Instructor,
  PackageBookingStrategy,
  PricingDisplayMode,
  ShiftId,
} from '../../core/types';
import { calculateHaversineDistance } from '../../core/utils/geoDistance';
import { useStudentLocation } from '../../services/studentLocation';
import { SHIFT_MAP } from '../../core/booking/shiftSchedule';
import {
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
  generateShiftTimeSlots,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { resolveCustomerDisplayPrice } from '../../core/booking/pricingPolicy';
import { Avatar } from '../../components/Avatar';
import { DrevoModal } from '../../components/DrevoModal';
import { MapViewCard } from '../../components/MapViewCard';
import { formatVehicleTypeLabel, getExperienceYears } from '../student/InstructorCard';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

export interface BookingConfirmationProps {
  isOpen: boolean;
  onClose: () => void;
  instructor: Instructor | null;
  selectedDate: string;
  selectedTimeSlot: string;
  selectedShiftId?: ShiftId;
  packages: CoursePackage[];
  initialPackage: CoursePackage;
  pricingDisplayMode?: PricingDisplayMode;
  initialStrategy?: PackageBookingStrategy;
  pickupArea?: string;
  studentCoordinates?: Coordinates | null;
  initialSelectedPoint?: CenterPoint | null;
  isRtl: boolean;
  onConfirmBooking: (params: {
    instructor: Instructor;
    pkg: CoursePackage;
    date: string;
    timeSlot: string;
    strategy: PackageBookingStrategy;
    selectedPoint?: CenterPoint;
    pickupCoordinates?: Coordinates;
  }) => void;
}

export const BookingConfirmation: React.FC<BookingConfirmationProps> = ({
  isOpen,
  onClose,
  instructor,
  selectedDate,
  selectedTimeSlot,
  selectedShiftId,
  packages,
  initialPackage,
  pricingDisplayMode = 'center_value',
  initialStrategy = 'rolling_session',
  pickupArea,
  studentCoordinates,
  initialSelectedPoint,
  isRtl,
  onConfirmBooking,
}) => {
  const { coords: fallbackStudentCoords } = useStudentLocation(
    pickupArea || instructor?.locationArea,
    instructor?.locationAreaAr
  );
  const resolvedStudentCoords = studentCoordinates || fallbackStudentCoords;

  const [chosenPackageId, setChosenPackageId] = useState<string>(initialPackage.id);
  const [chosenStrategy, setChosenStrategy] = useState<PackageBookingStrategy>(initialStrategy);
  const [chosenTimeWindow, setChosenTimeWindow] = useState<string>(selectedTimeSlot);
  const [selectedPointId, setSelectedPointId] = useState<string | undefined>(
    initialSelectedPoint?.id || instructor?.points?.[0]?.id
  );

  useEffect(() => {
    if (!isOpen) return;
    setChosenPackageId(initialPackage.id);
    setChosenStrategy(initialStrategy);
    setChosenTimeWindow(selectedTimeSlot);
    setSelectedPointId(initialSelectedPoint?.id || instructor?.points?.[0]?.id);
  }, [
    isOpen,
    initialPackage.id,
    initialStrategy,
    selectedTimeSlot,
    initialSelectedPoint?.id,
    instructor?.id,
  ]);

  if (!isOpen || !instructor) return null;

  const instructorCoords =
    instructor.coordinates ||
    (typeof instructor.lat === 'number' && typeof instructor.lng === 'number'
      ? { lat: instructor.lat, lng: instructor.lng }
      : undefined);
  const instructorPoints = instructor.points || [];
  const chosenPoint =
    instructorPoints.find((pt) => pt.id === selectedPointId) ||
    (initialSelectedPoint && instructorPoints.some((pt) => pt.id === initialSelectedPoint.id)
      ? initialSelectedPoint
      : undefined);
  const distanceKm = instructorCoords
    ? calculateHaversineDistance(
        resolvedStudentCoords.lat,
        resolvedStudentCoords.lng,
        instructorCoords.lat,
        instructorCoords.lng
      )
    : null;

  const activePackage =
    packages.find((p) => p.id === chosenPackageId) || initialPackage || packages[0];
  const resolvedTotalPriceEgp = resolveCustomerDisplayPrice({
    pkg: activePackage,
    coach: instructor,
    mode: pricingDisplayMode,
  });

  const experienceYears = getExperienceYears(instructor);
  const vehicleLabel = formatVehicleTypeLabel(instructor, isRtl);
  const sessionDurationMinutes = resolveSessionDurationMinutes(instructor);

  const shiftSubSlots =
    selectedShiftId && SHIFT_MAP[selectedShiftId]
      ? generateShiftTimeSlots(selectedShiftId, sessionDurationMinutes)
      : [];

  return (
    <DrevoModal
      visible={isOpen}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'مراجعة وتأكيد الحجز' : 'Review & Confirm Booking'}
      subtitle={
        isRtl
          ? 'راجع المدرب والموعد ونقطة الالتقاء قبل الدفع'
          : 'Review coach, time slot, and pickup spot before payment'
      }
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} onPress={onClose} style={styles.cancelBtn}>
            <Text style={styles.cancelBtnText}>{isRtl ? 'إلغاء' : 'Cancel'}</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => {
              triggerHaptic('success');
              onConfirmBooking({
                instructor,
                pkg: { ...activePackage, priceEgp: resolvedTotalPriceEgp },
                date: selectedDate,
                timeSlot: chosenTimeWindow,
                strategy: chosenStrategy,
                selectedPoint: chosenPoint,
                pickupCoordinates: chosenPoint?.coordinates || instructorCoords,
              });
            }}
            style={[styles.confirmBtn, rtlRow(isRtl)]}
          >
            <CheckCircle2 size={16} color="#FFFFFF" />
            <Text style={styles.confirmBtnText}>
              {isRtl ? 'تأكيد الحجز' : 'Confirm Booking'}
            </Text>
          </TouchableOpacity>
        </View>
      }
    >
      {/* Instructor Summary Card */}
      <View style={[styles.coachCard, rtlRow(isRtl)]}>
        <Avatar
          src={instructor.avatar}
          name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
          size="md"
          verified={instructor.verified !== false}
        />
        <View style={styles.coachBody}>
          <View style={[styles.coachNameRow, rtlRow(isRtl)]}>
            <Text style={[styles.coachName, rtlText(isRtl)]}>
              {isRtl ? instructor.nameAr || instructor.name : instructor.name}
            </Text>
            <View style={[styles.verifiedTag, rtlRow(isRtl)]}>
              <ShieldCheck size={13} color={DREVO_COLORS.emerald} />
              <Text style={styles.verifiedTagText}>{isRtl ? 'معتمد' : 'Verified'}</Text>
            </View>
          </View>

          <View style={[styles.statsRow, rtlRow(isRtl)]}>
            <View style={[styles.statItem, rtlRow(isRtl)]}>
              <Star size={13} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
              <Text style={[styles.statVal, styles.tabular]}>
                {instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
              </Text>
            </View>
            <Text style={styles.dotSep}>·</Text>
            <View style={[styles.statItem, rtlRow(isRtl)]}>
              <Award size={13} color={DREVO_COLORS.cobalt} />
              <Text style={styles.statExp}>
                {isRtl ? `${experienceYears} سنوات خبرة` : `${experienceYears} yrs exp`}
              </Text>
            </View>
          </View>

          <View style={[styles.vehicleRow, rtlRow(isRtl)]}>
            <Car size={13} color={DREVO_COLORS.inkMuted} />
            <Text style={[styles.vehicleText, rtlText(isRtl)]}>{vehicleLabel}</Text>
          </View>
        </View>
      </View>

      {/* Date & Time Slot Summary Card */}
      <View style={styles.sectionCard}>
        <View style={[styles.sectionTopRow, rtlRow(isRtl)]}>
          <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
            {isRtl ? 'تفاصيل الموعد ونقطة الالتقاء' : 'Schedule & Pickup Details'}
          </Text>
          {distanceKm !== null ? (
            <View style={[styles.distBadge, rtlRow(isRtl)]}>
              <Navigation size={12} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.distText, styles.tabular]}>
                {distanceKm} {isRtl ? 'كم' : 'km'}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={[styles.dateSlotRow, rtlRow(isRtl)]}>
          <View style={[styles.dateSlotBox, rtlRow(isRtl)]}>
            <Calendar size={16} color={DREVO_COLORS.cobalt} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.dateSlotLabel, rtlText(isRtl)]}>
                {isRtl ? 'التاريخ' : 'Start Date'}
              </Text>
              <Text style={[styles.dateSlotValue, rtlText(isRtl)]} numberOfLines={1}>
                {selectedDate}
              </Text>
            </View>
          </View>

          <View style={[styles.dateSlotBox, rtlRow(isRtl)]}>
            <Clock size={16} color={DREVO_COLORS.cobalt} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.dateSlotLabel, rtlText(isRtl)]}>
                {isRtl ? 'الفترة الزمنية' : 'Time Slot'}
              </Text>
              <Text
                style={[styles.dateSlotValue, styles.tabular, rtlText(isRtl)]}
                numberOfLines={1}
              >
                {chosenTimeWindow}
              </Text>
            </View>
          </View>
        </View>

        {shiftSubSlots.length > 0 ? (
          <View style={{ gap: 6, paddingTop: 4 }}>
            <Text style={[styles.subSlotTitle, rtlText(isRtl)]}>
              {isRtl
                ? `اختر توقيت البدء المفضل (${formatSessionDurationLabel(sessionDurationMinutes, true)}):`
                : `Preferred ${formatSessionDurationLabel(sessionDurationMinutes, false)} window:`}
            </Text>
            <View style={[styles.subSlotWrap, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => setChosenTimeWindow(selectedTimeSlot)}
                style={[
                  styles.subSlotChip,
                  chosenTimeWindow === selectedTimeSlot
                    ? styles.subSlotChipActive
                    : styles.subSlotChipIdle,
                ]}
              >
                <Text
                  style={[
                    styles.subSlotText,
                    chosenTimeWindow === selectedTimeSlot && { color: '#FFFFFF' },
                  ]}
                >
                  {selectedTimeSlot}
                </Text>
              </TouchableOpacity>
              {shiftSubSlots.map((sub) => {
                const active = chosenTimeWindow === sub;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={sub}
                    activeOpacity={0.8}
                    onPress={() => setChosenTimeWindow(sub)}
                    style={[
                      styles.subSlotChip,
                      active ? styles.subSlotChipActive : styles.subSlotChipIdle,
                    ]}
                  >
                    <Text
                      style={[
                        styles.subSlotText,
                        styles.tabular,
                        active && { color: '#FFFFFF' },
                      ]}
                    >
                      {sub}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={[styles.pickupSpotFooter, rtlRow(isRtl)]}>
          <MapPin size={14} color={DREVO_COLORS.cobalt} />
          <Text style={[styles.pickupSpotText, rtlText(isRtl)]} numberOfLines={1}>
            {isRtl ? 'نقطة التدريب: ' : 'Pickup spot: '}
            <Text style={{ fontWeight: '800', color: DREVO_COLORS.ink }}>
              {(isRtl
                ? chosenPoint?.nameAr || chosenPoint?.nameEn
                : chosenPoint?.nameEn || chosenPoint?.nameAr) ||
                (isRtl
                  ? instructor.addressAr || instructor.address
                  : instructor.address || instructor.addressAr) ||
                pickupArea ||
                (isRtl
                  ? instructor.locationAreaAr || instructor.locationArea
                  : instructor.locationArea)}
            </Text>
          </Text>
        </View>
      </View>

      {/* Pickup Map */}
      {instructorCoords || instructorPoints.length > 0 ? (
        <View style={styles.sectionCard}>
          <View style={[styles.mapTitleRow, rtlRow(isRtl)]}>
            <MapPin size={15} color={DREVO_COLORS.cobalt} />
            <Text style={styles.sectionHeading}>
              {instructorPoints.length > 0
                ? isRtl
                  ? 'موقع التدريب ونقاط التجمع المتاحة'
                  : 'Location & Pickup Points'
                : isRtl
                ? 'موقع المدرب على الخريطة'
                : 'Coach Location on Map'}
            </Text>
          </View>
          <MapViewCard
            centerName={isRtl ? instructor.nameAr || instructor.name : instructor.name}
            address={
              isRtl
                ? instructor.addressAr || instructor.address || instructor.locationAreaAr
                : instructor.address || instructor.addressAr || instructor.locationArea
            }
            coordinates={instructorCoords}
            studentCoordinates={resolvedStudentCoords}
            points={instructorPoints}
            selectedPointId={selectedPointId}
            onSelectPoint={(ptId) => setSelectedPointId(ptId)}
            height={180}
            isRtl={isRtl}
          />
        </View>
      ) : null}

      {/* Package Selector */}
      <View style={{ gap: 8 }}>
        <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
          {isRtl ? 'باقة التدريب' : 'Course Package'}
        </Text>
        <View style={{ gap: 8 }}>
          {packages.map((pkg) => {
            const picked = activePackage.id === pkg.id;
            const pkgPrice = resolveCustomerDisplayPrice({
              pkg,
              coach: instructor,
              mode: pricingDisplayMode,
            });
            return (
              <TouchableOpacity accessibilityRole="button"
                key={pkg.id}
                activeOpacity={0.85}
                onPress={() => {
                  triggerHaptic('light');
                  setChosenPackageId(pkg.id);
                }}
                style={[
                  styles.pkgCard,
                  rtlRow(isRtl),
                  picked ? styles.pkgCardActive : styles.pkgCardIdle,
                ]}
              >
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text
                    style={[
                      styles.pkgTitle,
                      rtlText(isRtl),
                      { color: picked ? DREVO_COLORS.cobalt : DREVO_COLORS.ink },
                    ]}
                    numberOfLines={1}
                  >
                    {isRtl ? pkg.titleAr : pkg.title}
                  </Text>
                  <Text style={[styles.pkgMeta, styles.tabular, rtlText(isRtl)]}>
                    {pkg.hours} {isRtl ? 'ساعة عملية' : 'hrs'} ·{' '}
                    {calculatePackageSessionsCount(pkg.hours, sessionDurationMinutes)}{' '}
                    {isRtl ? 'حصص' : 'sessions'} ·{' '}
                    {formatSessionDurationLabel(sessionDurationMinutes, isRtl, true)}
                  </Text>
                </View>
                <Text style={[styles.pkgPrice, styles.tabular]}>
                  {pkgPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Total, Variance & Strategy Switcher */}
      <View style={styles.sectionCard}>
        <View style={[styles.totalRow, rtlRow(isRtl)]}>
          <Text style={[styles.totalLabel, rtlText(isRtl)]}>
            {isRtl ? 'الإجمالي المستحق:' : 'Total Summary:'}
          </Text>
          <View style={{ alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
            {resolvedTotalPriceEgp !== activePackage.priceEgp ? (
              <Text style={[styles.strikePrice, styles.tabular]}>
                {activePackage.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </Text>
            ) : null}
            <Text style={[styles.totalValue, styles.tabular]}>
              {resolvedTotalPriceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </Text>
          </View>
        </View>

        {resolvedTotalPriceEgp !== activePackage.priceEgp ? (
          <View
            style={[
              styles.varianceBox,
              resolvedTotalPriceEgp < activePackage.priceEgp
                ? styles.varianceGood
                : styles.varianceWarn,
            ]}
          >
            <Text
              style={[
                styles.varianceText,
                styles.tabular,
                rtlText(isRtl),
                {
                  color:
                    resolvedTotalPriceEgp < activePackage.priceEgp
                      ? DREVO_COLORS.emerald
                      : DREVO_COLORS.amberTextDeep,
                },
              ]}
            >
              {resolvedTotalPriceEgp < activePackage.priceEgp
                ? isRtl
                  ? `سعر المركز المعتمد أقل بـ ${(activePackage.priceEgp - resolvedTotalPriceEgp).toLocaleString()} ج.م عن السعر الإقليمي المرجعي.`
                  : `Confirmed center rate saves ${(activePackage.priceEgp - resolvedTotalPriceEgp).toLocaleString()} EGP compared to the regional benchmark.`
                : isRtl
                ? `سعر المركز المعتمد يزيد بـ ${(resolvedTotalPriceEgp - activePackage.priceEgp).toLocaleString()} ج.م عن السعر الإقليمي المرجعي شاملاً رسوم المنصة.`
                : `Confirmed center rate is +${(resolvedTotalPriceEgp - activePackage.priceEgp).toLocaleString()} EGP above the regional benchmark (commission included).`}
            </Text>
          </View>
        ) : null}

        <View style={[styles.strategyRow, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => setChosenStrategy('rolling_session')}
            style={[
              styles.strategyBtn,
              chosenStrategy === 'rolling_session'
                ? styles.strategyBtnActive
                : styles.strategyBtnIdle,
            ]}
          >
            <Text
              style={[
                styles.strategyBtnText,
                {
                  color:
                    chosenStrategy === 'rolling_session'
                      ? DREVO_COLORS.cobalt
                      : DREVO_COLORS.inkSecondary,
                },
              ]}
            >
              {isRtl ? 'جدولة مرنة حصة بحصة' : 'Flexible Rolling'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => setChosenStrategy('lock_all_sessions')}
            style={[
              styles.strategyBtn,
              chosenStrategy === 'lock_all_sessions'
                ? styles.strategyBtnActive
                : styles.strategyBtnIdle,
            ]}
          >
            <Text
              style={[
                styles.strategyBtnText,
                {
                  color:
                    chosenStrategy === 'lock_all_sessions'
                      ? DREVO_COLORS.cobalt
                      : DREVO_COLORS.inkSecondary,
                },
              ]}
            >
              {isRtl ? 'تثبيت كافة الحصص' : 'Lock Full Schedule'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.escrowBar, rtlRow(isRtl)]}>
          <Lock size={15} color={DREVO_COLORS.cobalt} />
          <Text style={[styles.escrowBarText, rtlText(isRtl)]}>
            {isRtl
              ? 'يتم حفظ المبلغ في حماية الدفع ولا يُصرف للمدرب إلا بعد إتمام كل حصة.'
              : 'Protected — the coach earns each lesson only after it is completed.'}
          </Text>
        </View>
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  coachCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'flex-start',
    gap: 12,
  },
  coachBody: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  coachNameRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  coachName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  verifiedTag: {
    alignItems: 'center',
    gap: 3,
  },
  verifiedTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  statsRow: {
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  statVal: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  dotSep: {
    color: DREVO_COLORS.borderStrong,
  },
  statExp: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  vehicleRow: {
    alignItems: 'center',
    gap: 6,
  },
  vehicleText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  sectionCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
  },
  sectionTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  distBadge: {
    alignItems: 'center',
    gap: 4,
  },
  distText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  dateSlotRow: {
    gap: 10,
  },
  dateSlotBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  dateSlotLabel: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  dateSlotValue: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  subSlotTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  subSlotWrap: {
    flexWrap: 'wrap',
    gap: 6,
  },
  subSlotChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subSlotChipActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
  subSlotChipIdle: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  subSlotText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
    ...DREVO_TYPE.mono,
  },
  pickupSpotFooter: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  pickupSpotText: {
    flex: 1,
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
  mapTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  pkgCard: {
    minHeight: 56,
    padding: 14,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pkgCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pkgCardIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  pkgTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  pkgMeta: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  pkgPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  totalRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  strikePrice: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    textDecorationLine: 'line-through',
    ...DREVO_TYPE.mono,
  },
  totalValue: {
    fontSize: 17,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  varianceBox: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  varianceGood: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  varianceWarn: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderColor: DREVO_COLORS.amberBorder,
  },
  varianceText: {
    fontSize: 11,
    fontWeight: '600',
  },
  strategyRow: {
    gap: 8,
  },
  strategyBtn: {
    flex: 1,
    minHeight: 42,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strategyBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  strategyBtnIdle: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  strategyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  escrowBar: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    gap: 8,
  },
  escrowBarText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  footerRow: {
    alignItems: 'center',
    gap: 10,
  },
  cancelBtn: {
    minHeight: 50,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  confirmBtn: {
    flex: 1,
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
