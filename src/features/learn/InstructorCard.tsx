import React from 'react';
import {
  Star,
  Car,
  Award,
  MapPin,
  Clock,
  ShieldCheck,
  Play,
  Film,
  CalendarCheck,
  Navigation,
} from 'lucide-react';
import type { Instructor, CoursePackage, ShiftId, PricingDisplayMode } from '@core/types';
import { calculateHaversineDistance, type Coordinates } from '@core/utils/geoDistance';
import {
  SHIFT_MAP,
  getDriverAvailableShiftsForDay,
  type UpcomingDateOption,
} from '@core/booking/shiftSchedule';
import { resolveInstructorGender } from '@core/booking/genderFilter';
import { resolveCustomerDisplayPrice } from '@core/booking/pricingPolicy';
import { resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  resolveSessionDurationMinutes,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';
import { Avatar } from '@shared/ui';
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
  onRateInstructor?: (instructor: Instructor) => void;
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
  const resolvedDistanceKm = React.useMemo(() => {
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

  // Derive clickable time slots for this instructor on the active date/shift
  const openShifts = React.useMemo(() => {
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

  const interactiveSlots: InstructorCardSlotSelection[] = React.useMemo(() => {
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
            timeSlot: isRtl ? `${SHIFT_MAP[sid].shortLabelAr} (${SHIFT_MAP[sid].rangeAr})` : SHIFT_MAP[sid].labelEn,
            shiftId: sid,
          })),
      ];
    }
    if (openShifts.length > 0) {
      return openShifts.map((sid) => ({
        date: dateLabel,
        timeSlot: isRtl ? `${SHIFT_MAP[sid].shortLabelAr} (${SHIFT_MAP[sid].rangeAr})` : SHIFT_MAP[sid].labelEn,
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

  return (
    <article
      data-testid={`instructor-card-${instructor.id}`}
      onClick={() => onSelectCard?.(instructor)}
      className={`p-4 rounded-[20px] bg-white border transition-all space-y-3.5 flex flex-col justify-between yd-card-subtle ${
        isSelected
          ? 'border-[#0044FC] ring-2 ring-[#D6E0FF] shadow-md'
          : 'border-[#E4E7EF] hover:border-[#0044FC]/60 hover:shadow-md'
      } ${onSelectCard ? 'cursor-pointer' : ''}`}
    >
      {/* Top Row: 52px Circular Avatar + Info + Starting Package Price */}
      <div className="flex items-start justify-between gap-3.5">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onViewMedia) onViewMedia(instructor, 'reels');
              else onSelectCard?.(instructor);
            }}
            className="relative w-[52px] h-[52px] rounded-full bg-[#EBF0FF] text-[#0044FC] shrink-0 group cursor-pointer focus:outline-none overflow-hidden flex items-center justify-center"
            title={isRtl ? 'عرض البروفايل والصور وفيديوهات الشرح' : 'View profile, photos & reels'}
          >
            <Avatar
              src={instructor.avatar}
              name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
              size="lg"
            />
            {onViewMedia && (
              <span className="absolute inset-0 rounded-full bg-[#0A1230]/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                <Play className="w-4 h-4 fill-white" />
              </span>
            )}
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (onSelectCard) onSelectCard(instructor);
                  else onViewMedia?.(instructor, 'about');
                }}
                className="font-bold text-[16px] leading-[22px] text-[#0A1230] hover:text-[#0044FC] transition-colors text-start cursor-pointer truncate"
              >
                {isRtl ? instructor.nameAr || instructor.name : instructor.name}
              </button>
              {instructor.verified !== false && (
                <ShieldCheck
                  className="w-[18px] h-[18px] text-[#0044FC] shrink-0"
                  aria-label={isRtl ? 'مدرب معتمد' : 'Verified'}
                />
              )}
              {typeof matchRank === 'number' && matchRank <= 6 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B7A4B] shrink-0">
                  <span>
                    ·{' '}
                    {matchRank <= 3
                      ? isRtl
                        ? `أفضل تطابق #${matchRank}`
                        : `Top Match #${matchRank}`
                      : `#${matchRank}`}
                  </span>
                  {typeof matchScorePct === 'number' && (
                    <span className="font-mono tabular-nums">{matchScorePct}%</span>
                  )}
                </span>
              )}
            </div>

            {/* Line 1: Vehicle · Gear · Area */}
            <div className="flex items-center gap-1.5 text-[13px] leading-[18px] font-medium text-[#5F6582] flex-wrap">
              <span
                data-testid={`instructor-vehicle-${instructor.id}`}
                className="inline-flex items-center gap-1 text-[#3D4466] font-semibold"
              >
                <Car className="w-3.5 h-3.5 text-[#5F6582] shrink-0" />
                <span className="truncate max-w-[185px]">{vehicleLabel}</span>
              </span>

              {(instructor.locationArea || instructor.locationAreaAr) && (() => {
                const areaDisplay = resolveAreaBilingualLabels(
                  instructor.locationArea || instructor.locationAreaAr
                );
                return (
                  <>
                    <span aria-hidden="true" className="text-[#C9CEDB]">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#5F6582]">
                      <MapPin className="w-3 h-3 text-[#0044FC] shrink-0" />
                      <span className="truncate max-w-[140px]">
                        {isRtl ? areaDisplay.ar : areaDisplay.en}
                      </span>
                    </span>
                  </>
                );
              })()}

              {resolvedDistanceKm !== null && (
                <>
                  <span aria-hidden="true" className="text-[#C9CEDB]">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#0044FC] font-mono tabular-nums">
                    <Navigation className="w-3 h-3 shrink-0" />
                    <span>
                      {resolvedDistanceKm} {isRtl ? 'كم' : 'km'}
                    </span>
                  </span>
                </>
              )}

              {pointsCount > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#C9CEDB]">
                    ·
                  </span>
                  <span className="font-semibold text-[#0B7A4B]">
                    {pointsCount} {isRtl ? 'نقاط تجمع' : 'pickup pts'}
                  </span>
                </>
              )}
            </div>

            {/* Line 2: Star Rating · Experience Years · Coach Gender */}
            <div className="flex items-center gap-1.5 text-[13px] leading-[18px] text-[#5F6582] flex-wrap pt-0.5">
              <button
                type="button"
                data-testid={`instructor-rating-${instructor.id}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onViewReviews?.(instructor);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#0A1230] hover:underline cursor-pointer tabular-nums"
              >
                <Star className="w-4 h-4 fill-[#FFB547] text-[#B26A00] shrink-0" />
                <span>{instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                <span className="text-[#5F6582] font-medium text-[12px]">
                  ({instructor.reviewsCount || 0})
                </span>
              </button>

              <span aria-hidden="true" className="text-[#C9CEDB]">
                ·
              </span>

              <span
                data-testid={`instructor-experience-${instructor.id}`}
                className="inline-flex items-center gap-1 font-medium text-[#5F6582] tabular-nums"
              >
                <Award className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                <span>
                  {isRtl ? `${experienceYears} سنوات خبرة` : `${experienceYears} yrs exp`}
                </span>
              </span>

              <span aria-hidden="true" className="text-[#C9CEDB]">
                ·
              </span>

              <span
                data-testid={`instructor-gender-${instructor.id}`}
                className="font-medium text-[#5F6582]"
              >
                {instructorGender === 'female'
                  ? isRtl
                    ? 'مدربة'
                    : 'Female'
                  : isRtl
                  ? 'مدرب'
                  : 'Male'}
              </span>

              <span aria-hidden="true" className="text-[#C9CEDB]">
                ·
              </span>

              <span
                data-testid={`instructor-duration-${instructor.id}`}
                className="inline-flex items-center gap-1 font-semibold text-[#0044FC] tabular-nums"
              >
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{formatSessionDurationLabel(sessionDurationMinutes, isRtl, true)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right Starting Package Price Block */}
        {effectivePriceEgp !== null && (
          <div className="text-end shrink-0 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] px-2.5 py-2">
            <span className="text-[11px] leading-[14px] font-medium text-[#5F6582] block">
              {isRtl ? 'الباقات من' : 'Packages from'}
            </span>
            <span className="text-[15px] leading-[20px] tabular-nums font-extrabold text-[#0044FC] block mt-0.5">
              {effectivePriceEgp.toLocaleString()}{' '}
              <span className="text-[11px] font-bold text-[#0A1230]">
                {isRtl ? 'ج.م' : 'EGP'}
              </span>
            </span>
            <span className="text-[10px] text-[#0B7A4B] font-bold block mt-0.5">
              {selectedDateOption
                ? isRtl
                  ? selectedDateOption.badgeAr || selectedDateOption.dayAr
                  : selectedDateOption.badgeEn || selectedDateOption.shortDayEn
                : isRtl
                ? 'متاح'
                : 'Available'}
            </span>
          </div>
        )}
      </div>

      {/* Interactive Time Slot Buttons */}
      <div className="pt-2.5 border-t border-[#E4E7EF] space-y-1.5">
        <div className="flex items-center justify-between text-[12px] text-[#5F6582]">
          <span className="font-semibold flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
            <span>{isRtl ? 'اختر فترة للحجز المباشر:' : 'Quick-pick a slot:'}</span>
          </span>
          <span className="font-semibold text-[#0A1230]">{dateLabel}</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {interactiveSlots.map((slot, idx) => {
            const highlighted = selectedShift !== 'all' && slot.shiftId === selectedShift;
            return (
              <button
                key={`${instructor.id}-slot-${idx}`}
                type="button"
                data-testid={`select-slot-${instructor.id}-${slot.shiftId || idx}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectTimeSlot(instructor, slot);
                }}
                className={`min-h-[38px] px-3 py-1.5 rounded-[12px] border text-[12px] font-bold transition-all cursor-pointer yd-press ${
                  highlighted
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] hover:bg-[#EBF0FF]'
                    : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#0A1230] hover:bg-[#EBF0FF] hover:text-[#0044FC] hover:border-[#0044FC]'
                }`}
              >
                {slot.timeSlot}
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Media Slider */}
      {showMediaSlider && onViewMedia && (
        <div className="pt-2.5 border-t border-[#E4E7EF]" onClick={(e) => e.stopPropagation()}>
          <InstructorMediaSlider
            instructor={instructor}
            isRtl={isRtl}
            compact={true}
            onOpenMediaModal={(tab, reel) => onViewMedia(instructor, tab || 'reels', reel || null)}
          />
        </div>
      )}

      {/* Action Footer */}
      <div
        className="pt-3 flex items-center gap-2.5 border-t border-[#E4E7EF]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          data-testid={`pay-pass-btn-${instructor.id}`}
          onClick={() => (onSelectCard ? onSelectCard(instructor) : onSelectTimeSlot(instructor, primarySlot))}
          className="h-[48px] flex-1 px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[14px] flex items-center justify-center gap-2 yd-press transition-all cursor-pointer"
        >
          <CalendarCheck className="w-4 h-4 shrink-0" />
          <span className="tabular-nums">
            {effectivePriceEgp !== null
              ? isRtl
                ? `عرض البروفايل والباقات (من ${effectivePriceEgp.toLocaleString()} ج.م)`
                : `View Coach & Packages (from ${effectivePriceEgp.toLocaleString()} EGP)`
              : isRtl
              ? 'عرض ملف الكابتن والحجز'
              : 'View Coach & Book'}
          </span>
        </button>

        {showSecondaryActions && onViewMedia && (
          <button
            type="button"
            data-testid={`view-media-btn-${instructor.id}`}
            onClick={() => onViewMedia(instructor, 'reels')}
            className="h-[48px] px-4 rounded-[14px] bg-[#0A1230] hover:bg-[#10205A] text-white font-bold text-[13px] transition-colors shrink-0 cursor-pointer flex items-center gap-1.5 yd-press"
            title={isRtl ? 'مشاهدة الريلز التعليمية وصور التدريب' : 'Watch explanation reels & photos'}
          >
            <Film className="w-4 h-4 text-[#9DB7FF]" />
            <span>{isRtl ? 'الشروحات' : 'Reels'}</span>
          </button>
        )}
      </div>
    </article>
  );
};
