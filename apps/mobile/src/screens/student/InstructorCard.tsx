import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Award,
  CalendarCheck,
  Car,
  Clock,
  Film,
  MapPin,
  Navigation,
  Play,
  ShieldCheck,
  Star,
} from 'lucide-react-native';
import type { CoursePackage, Instructor, PricingDisplayMode, ShiftId } from '../../core/types';
import { calculateHaversineDistance, type Coordinates } from '../../core/utils/geoDistance';
import {
  SHIFT_MAP,
  getDriverAvailableShiftsForDay,
  type UpcomingDateOption,
} from '../../core/booking/shiftSchedule';
import { resolveInstructorGender } from '../../core/booking/genderFilter';
import { resolveCustomerDisplayPrice } from '../../core/booking/pricingPolicy';
import { resolveAreaBilingualLabels } from '../../core/booking/areaMatcher';
import {
  formatSessionDurationLabel,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { Avatar } from '../../components/Avatar';
import { DREVO_COLORS, DREVO_SHADOWS, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';
import { InstructorMediaSlider } from './InstructorMediaSlider';

export interface InstructorCardSlotSelection {
  date: string;
  timeSlot: string;
  shiftId?: ShiftId;
}

export interface InstructorCardProps {
  instructor: Instructor;
  isRtl: boolean;
  displayPackage?: CoursePackage;
  pricingDisplayMode?: PricingDisplayMode;
  selectedDateOption?: UpcomingDateOption | null;
  selectedShift?: ShiftId | 'all';
  isSelected?: boolean;
  matchRank?: number;
  matchScorePct?: number;
  showMediaSlider?: boolean;
  showSecondaryActions?: boolean;
  distanceKm?: number | null;
  studentCoords?: Coordinates | null;
  onSelectCard?: (instructor: Instructor) => void;
  onSelectTimeSlot: (instructor: Instructor, slot: InstructorCardSlotSelection) => void;
  onViewMedia?: (instructor: Instructor, tab?: 'reels' | 'gallery' | 'about', reel?: any) => void;
  onViewReviews?: (instructor: Instructor) => void;
}

export function getExperienceYears(instructor: Instructor): number {
  if (typeof instructor.experienceYears === 'number' && instructor.experienceYears > 0) {
    return instructor.experienceYears;
  }
  const lessons = instructor.completedLessons || 0;
  return Math.max(2, Math.min(18, Math.round(lessons / 12) + 2));
}

export function formatVehicleTypeLabel(instructor: Instructor, isRtl: boolean): string {
  const gear =
    instructor.transmission === 'both'
      ? isRtl
        ? 'أوتوماتيك ومانيوال'
        : 'Auto & Manual'
      : instructor.transmission === 'automatic'
      ? isRtl
        ? 'أوتوماتيك'
        : 'Automatic'
      : isRtl
      ? 'مانيوال'
      : 'Manual';
  return instructor.vehicleModel ? `${instructor.vehicleModel} · ${gear}` : gear;
}

export const InstructorCard: React.FC<InstructorCardProps> = ({
  instructor,
  isRtl,
  displayPackage,
  pricingDisplayMode = 'center_value',
  selectedDateOption,
  selectedShift = 'all',
  isSelected = false,
  matchRank,
  matchScorePct,
  showMediaSlider = true,
  showSecondaryActions = true,
  distanceKm,
  studentCoords,
  onSelectCard,
  onSelectTimeSlot,
  onViewMedia,
  onViewReviews,
}) => {
  const experienceYears = getExperienceYears(instructor);
  const vehicleLabel = formatVehicleTypeLabel(instructor, isRtl);
  const instructorGender = resolveInstructorGender(instructor);
  const sessionDurationMinutes = resolveSessionDurationMinutes(instructor);

  const resolvedDistanceKm = useMemo(() => {
    if (typeof distanceKm === 'number' && !isNaN(distanceKm)) return distanceKm;
    const instCoords =
      instructor.coordinates ||
      (typeof instructor.lat === 'number' && typeof instructor.lng === 'number'
        ? { lat: instructor.lat, lng: instructor.lng }
        : null);
    if (!studentCoords || !instCoords) return null;
    return calculateHaversineDistance(
      studentCoords.lat,
      studentCoords.lng,
      instCoords.lat,
      instCoords.lng
    );
  }, [distanceKm, studentCoords, instructor.coordinates, instructor.lat, instructor.lng]);

  const pointsCount = instructor.points?.length || 0;
  const effectivePriceEgp =
    displayPackage || instructor.centerCustomerPriceEgp
      ? resolveCustomerDisplayPrice({
          pkg: displayPackage,
          coach: instructor,
          mode: pricingDisplayMode,
        })
      : null;

  const openShifts = useMemo(() => {
    const forDay = getDriverAvailableShiftsForDay(instructor, selectedDateOption || undefined);
    if (forDay.length > 0) return forDay;
    return getDriverAvailableShiftsForDay(instructor, undefined);
  }, [instructor, selectedDateOption]);

  const dateLabel = selectedDateOption
    ? isRtl
      ? selectedDateOption.displayLabelAr
      : selectedDateOption.displayLabelEn
    : isRtl
    ? 'غداً'
    : 'Tomorrow';

  const interactiveSlots: InstructorCardSlotSelection[] = useMemo(() => {
    const explicitOpen = (instructor.availableSlots || []).filter((s) => !s.isBooked && !s.isBlocked);
    if (selectedShift !== 'all' && openShifts.includes(selectedShift)) {
      const def = SHIFT_MAP[selectedShift];
      return [
        {
          date: dateLabel,
          timeSlot: isRtl ? `${def.shortLabelAr} (${def.rangeAr})` : def.labelEn,
          shiftId: selectedShift,
        },
        ...openShifts
          .filter((sid) => sid !== selectedShift)
          .slice(0, 2)
          .map((sid) => ({
            date: dateLabel,
            timeSlot: isRtl
              ? `${SHIFT_MAP[sid].shortLabelAr} (${SHIFT_MAP[sid].rangeAr})`
              : SHIFT_MAP[sid].labelEn,
            shiftId: sid,
          })),
      ];
    }
    if (openShifts.length > 0) {
      return openShifts.map((sid) => ({
        date: dateLabel,
        timeSlot: isRtl
          ? `${SHIFT_MAP[sid].shortLabelAr} (${SHIFT_MAP[sid].rangeAr})`
          : SHIFT_MAP[sid].labelEn,
        shiftId: sid,
      }));
    }
    if (explicitOpen.length > 0) {
      return explicitOpen.slice(0, 3).map((sl) => ({
        date: sl.dateString || dateLabel,
        timeSlot: sl.timeSlot,
      }));
    }
    return [
      {
        date: dateLabel,
        timeSlot: isRtl ? SHIFT_MAP.morning.labelAr : SHIFT_MAP.morning.labelEn,
        shiftId: 'morning',
      },
    ];
  }, [instructor.availableSlots, openShifts, selectedShift, dateLabel, isRtl]);

  const primarySlot = interactiveSlots[0];
  const areaDisplay =
    instructor.locationArea || instructor.locationAreaAr
      ? resolveAreaBilingualLabels(instructor.locationArea || instructor.locationAreaAr)
      : null;

  return (
    <TouchableOpacity accessibilityRole="button"
      activeOpacity={0.95}
      disabled={!onSelectCard}
      onPress={() => onSelectCard?.(instructor)}
      style={[
        styles.card,
        DREVO_SHADOWS.cardSubtle,
        isSelected && styles.cardSelected,
      ]}
    >
      {/* Top Row: Avatar + Info + Price Box */}
      <View style={[styles.topRow, rtlRow(isRtl)]}>
        <View style={[styles.leftGroup, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={() => {
              if (onViewMedia) onViewMedia(instructor, 'reels');
              else onSelectCard?.(instructor);
            }}
            style={styles.avatarBtn}
          >
            <Avatar
              src={instructor.avatar}
              name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
              size="lg"
            />
            {onViewMedia && (
              <View style={styles.playOverlay}>
                <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.infoCol}>
            <View style={[styles.nameRow, rtlRow(isRtl)]}>
              <Text style={[styles.nameText, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl ? instructor.nameAr || instructor.name : instructor.name}
              </Text>
              {instructor.verified !== false && (
                <ShieldCheck size={17} color={DREVO_COLORS.cobalt} />
              )}
              {typeof matchRank === 'number' && matchRank <= 6 && (
                <Text style={[styles.matchText, { fontVariant: ['tabular-nums'] as const }]}>
                  ·{' '}
                  {matchRank <= 3
                    ? isRtl
                      ? `أفضل تطابق #${matchRank}`
                      : `Top Match #${matchRank}`
                    : `#${matchRank}`}
                  {typeof matchScorePct === 'number' ? ` ${matchScorePct}%` : ''}
                </Text>
              )}
            </View>

            {/* Line 1: Vehicle · Gear · Area · Distance */}
            <View style={[styles.metaWrap, rtlRow(isRtl)]}>
              <View style={[styles.metaItem, rtlRow(isRtl)]}>
                <Car size={13} color={DREVO_COLORS.inkMuted} />
                <Text style={[styles.vehicleText, rtlText(isRtl)]} numberOfLines={1}>
                  {vehicleLabel}
                </Text>
              </View>

              {areaDisplay && (
                <View style={[styles.metaItem, rtlRow(isRtl)]}>
                  <Text style={styles.dot}>·</Text>
                  <MapPin size={12} color={DREVO_COLORS.cobalt} />
                  <Text style={[styles.areaText, rtlText(isRtl)]} numberOfLines={1}>
                    {isRtl ? areaDisplay.ar : areaDisplay.en}
                  </Text>
                </View>
              )}

              {resolvedDistanceKm !== null && (
                <View style={[styles.metaItem, rtlRow(isRtl)]}>
                  <Text style={styles.dot}>·</Text>
                  <Navigation size={11} color={DREVO_COLORS.cobalt} />
                  <Text style={[styles.distText, DREVO_TYPE.tabular]}>
                    {resolvedDistanceKm} {isRtl ? 'كم' : 'km'}
                  </Text>
                </View>
              )}

              {pointsCount > 0 && (
                <Text style={styles.ptsText}>
                  · {pointsCount} {isRtl ? 'نقاط تجمع' : 'pickup pts'}
                </Text>
              )}
            </View>

            {/* Line 2: Rating · Exp · Gender · Duration */}
            <View style={[styles.statsWrap, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={() => onViewReviews?.(instructor)}
                style={[styles.ratingBtn, rtlRow(isRtl)]}
              >
                <Star size={14} color={DREVO_COLORS.amberIcon} fill={DREVO_COLORS.amber} />
                <Text style={[styles.ratingVal, DREVO_TYPE.tabular]}>
                  {instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
                </Text>
                <Text style={[styles.reviewsVal, DREVO_TYPE.tabular]}>
                  ({instructor.reviewsCount || 0})
                </Text>
              </TouchableOpacity>

              <Text style={styles.dot}>·</Text>
              <View style={[styles.metaItem, rtlRow(isRtl)]}>
                <Award size={13} color={DREVO_COLORS.cobalt} />
                <Text style={[styles.statMuted, DREVO_TYPE.tabular]}>
                  {isRtl ? `${experienceYears} سنوات خبرة` : `${experienceYears} yrs exp`}
                </Text>
              </View>

              <Text style={styles.dot}>·</Text>
              <Text style={styles.statMuted}>
                {instructorGender === 'female'
                  ? isRtl
                    ? 'مدربة'
                    : 'Female'
                  : isRtl
                  ? 'مدرب'
                  : 'Male'}
              </Text>

              <Text style={styles.dot}>·</Text>
              <View style={[styles.metaItem, rtlRow(isRtl)]}>
                <Clock size={12} color={DREVO_COLORS.cobalt} />
                <Text style={[styles.durBadgeText, DREVO_TYPE.tabular]}>
                  {formatSessionDurationLabel(sessionDurationMinutes, isRtl, true)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {effectivePriceEgp !== null && (
          <View style={styles.priceBox}>
            <Text style={styles.priceLabel}>{isRtl ? 'الباقات من' : 'Packages from'}</Text>
            <Text style={[styles.priceValue, DREVO_TYPE.tabular]}>
              {effectivePriceEgp.toLocaleString()}{' '}
              <Text style={styles.priceCurr}>{isRtl ? 'ج.م' : 'EGP'}</Text>
            </Text>
            <Text style={styles.priceAvail}>
              {selectedDateOption
                ? isRtl
                  ? selectedDateOption.badgeAr || selectedDateOption.dayAr
                  : selectedDateOption.badgeEn || selectedDateOption.shortDayEn
                : isRtl
                ? 'متاح'
                : 'Available'}
            </Text>
          </View>
        )}
      </View>

      {/* Interactive Time Slots Row */}
      <View style={styles.slotsSection}>
        <View style={[styles.slotsHeader, rtlRow(isRtl)]}>
          <View style={[styles.metaItem, rtlRow(isRtl)]}>
            <Clock size={13} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.slotsHint, rtlText(isRtl)]}>
              {isRtl ? 'اختر فترة للحجز المباشر:' : 'Quick-pick a slot:'}
            </Text>
          </View>
          <Text style={[styles.slotsDate, DREVO_TYPE.tabular]}>{dateLabel}</Text>
        </View>

        <View style={[styles.slotsWrap, rtlRow(isRtl)]}>
          {interactiveSlots.map((slot, idx) => {
            const highlighted = selectedShift !== 'all' && slot.shiftId === selectedShift;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={`${instructor.id}-slot-${idx}`}
                activeOpacity={0.8}
                onPress={() => onSelectTimeSlot(instructor, slot)}
                style={[styles.slotBtn, highlighted && styles.slotBtnHighlighted]}
              >
                <Text style={[styles.slotBtnText, highlighted && styles.slotBtnTextHighlighted]}>
                  {slot.timeSlot}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {showMediaSlider && onViewMedia && (
        <View style={styles.mediaWrap}>
          <InstructorMediaSlider
            instructor={instructor}
            isRtl={isRtl}
            compact
            onOpenMediaModal={(tab, reel) => onViewMedia(instructor, tab || 'reels', reel || null)}
          />
        </View>
      )}

      {/* Action Footer */}
      <View style={[styles.footer, rtlRow(isRtl)]}>
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.88}
          onPress={() => (onSelectCard ? onSelectCard(instructor) : onSelectTimeSlot(instructor, primarySlot))}
          style={[styles.bookBtn, rtlRow(isRtl)]}
        >
          <CalendarCheck size={16} color="#FFFFFF" />
          <Text style={[styles.bookBtnText, DREVO_TYPE.tabular]} numberOfLines={1}>
            {effectivePriceEgp !== null
              ? isRtl
                ? `عرض البروفايل والباقات (من ${effectivePriceEgp.toLocaleString()} ج.م)`
                : `View Coach & Packages (from ${effectivePriceEgp.toLocaleString()} EGP)`
              : isRtl
              ? 'عرض ملف الكابتن والحجز'
              : 'View Coach & Book'}
          </Text>
        </TouchableOpacity>

        {showSecondaryActions && onViewMedia && (
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.88}
            onPress={() => onViewMedia(instructor, 'reels')}
            style={[styles.reelsBtn, rtlRow(isRtl)]}
          >
            <Film size={15} color="#9DB7FF" />
            <Text style={styles.reelsBtnText}>{isRtl ? 'الشروحات' : 'Reels'}</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 14,
  },
  cardSelected: {
    borderColor: DREVO_COLORS.cobalt,
    borderWidth: 2,
  },
  topRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftGroup: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 12,
  },
  avatarBtn: {
    position: 'relative',
  },
  playOverlay: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.white,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  nameText: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  matchText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  metaWrap: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  metaItem: {
    alignItems: 'center',
    gap: 4,
  },
  vehicleText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
    maxWidth: 180,
  },
  areaText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
    maxWidth: 140,
  },
  dot: {
    color: DREVO_COLORS.borderStrong,
    fontSize: 12,
  },
  distText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  ptsText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.emerald,
  },
  statsWrap: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    paddingTop: 2,
  },
  ratingBtn: {
    alignItems: 'center',
    gap: 4,
  },
  ratingVal: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  reviewsVal: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  statMuted: {
    fontSize: 12.5,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  durBadgeText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: DREVO_COLORS.cobalt,
  },
  priceBox: {
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    color: DREVO_COLORS.muted,
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    marginTop: 2,
  },
  priceCurr: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  priceAvail: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    marginTop: 2,
  },
  slotsSection: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
    gap: 8,
  },
  slotsHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slotsHint: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.muted,
  },
  slotsDate: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  slotsWrap: {
    flexWrap: 'wrap',
    gap: 6,
  },
  slotBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    justifyContent: 'center',
  },
  slotBtnHighlighted: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  slotBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  slotBtnTextHighlighted: {
    color: DREVO_COLORS.cobalt,
  },
  mediaWrap: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
    gap: 10,
    alignItems: 'center',
  },
  bookBtn: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  reelsBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reelsBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
