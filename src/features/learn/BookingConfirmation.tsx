import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  Car,
  Star,
  Award,
  MapPin,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Navigation,
} from 'lucide-react';
import type {
  Instructor,
  CoursePackage,
  PackageBookingStrategy,
  ShiftId,
  PricingDisplayMode,
  CenterPoint,
  Coordinates,
} from '@core/types';
import { calculateHaversineDistance } from '@core/utils/geoDistance';
import { useStudentLocation } from '@core/hooks/useStudentLocation';
import { SHIFT_MAP } from '@core/booking/shiftSchedule';
import {
  resolveSessionDurationMinutes,
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
  generateShiftTimeSlots,
} from '@core/booking/sessionDuration';
import { resolveCustomerDisplayPrice } from '@core/booking/pricingPolicy';
import { Avatar, MapComponent } from '@shared/ui';
import { getExperienceYears, formatVehicleTypeLabel } from './InstructorCard';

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
    <div
      data-testid="booking-confirmation-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-confirmation-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg bg-[#F6F7FA] border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] yd-card-shadow max-h-[92vh] flex flex-col overflow-hidden text-[#0A1230] dm-animate-in">
        {/* Top Mobile Drag Handle */}
        <div className="sm:hidden pt-3 pb-1 bg-white flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#C9CEDB]" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 bg-white border-b border-[#E4E7EF] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-[12px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="booking-confirmation-title"
                className="text-base font-extrabold text-[#0A1230] truncate"
              >
                {isRtl ? 'مراجعة وتأكيد الحجز' : 'Review & Confirm Booking'}
              </h3>
              <p className="text-[12px] text-[#5F6582] truncate">
                {isRtl
                  ? 'راجع المدرب والموعد ونقطة الالتقاء قبل الدفع'
                  : 'Review coach, time slot, and pickup spot before payment'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="booking-confirmation-close-btn"
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-[14px] bg-[#F6F7FA] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#3D4466] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Summary Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Instructor Summary Card */}
          <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] flex items-start gap-3">
            <Avatar
              src={instructor.avatar}
              name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
              size="md"
              verified={instructor.verified !== false}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-sm text-[#0A1230]">
                  {isRtl ? instructor.nameAr || instructor.name : instructor.name}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#0B7A4B]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isRtl ? 'معتمد' : 'Verified'}</span>
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#5F6582] flex-wrap tabular-nums">
                <span className="inline-flex items-center gap-1 font-bold text-[#0A1230]">
                  <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#FFB547]" />
                  <span>{instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                </span>
                <span aria-hidden="true" className="text-[#C9CEDB]">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#3D4466]">
                  <Award className="w-3.5 h-3.5 text-[#0044FC]" />
                  <span>{isRtl ? `${experienceYears} سنوات خبرة` : `${experienceYears} yrs exp`}</span>
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-[12px] text-[#5F6582]">
                <Car className="w-3.5 h-3.5 text-[#5F6582] shrink-0" />
                <span className="font-medium text-[#0A1230]">{vehicleLabel}</span>
              </div>
            </div>
          </div>

          {/* Date & Time Slot Summary Card */}
          <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[13px] text-[#0A1230]">
                {isRtl ? 'تفاصيل الموعد ونقطة الالتقاء' : 'Schedule & Pickup Details'}
              </span>
              {distanceKm !== null && (
                <span className="inline-flex items-center gap-1 text-[#0044FC] font-mono tabular-nums font-bold shrink-0">
                  <Navigation className="w-3 h-3" />
                  {distanceKm} {isRtl ? 'كم' : 'km'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#0044FC] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] text-[#5F6582] block">
                    {isRtl ? 'التاريخ' : 'Start Date'}
                  </span>
                  <span className="font-bold text-[#0A1230] truncate block">{selectedDate}</span>
                </div>
              </div>

              <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#0044FC] shrink-0" />
                <div className="min-w-0">
                  <span className="text-[11px] text-[#5F6582] block">
                    {isRtl ? 'الفترة الزمنية' : 'Time Slot'}
                  </span>
                  <span className="font-bold text-[#0A1230] truncate block tabular-nums">
                    {chosenTimeWindow}
                  </span>
                </div>
              </div>
            </div>

            {shiftSubSlots.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <span className="text-[11px] font-semibold text-[#3D4466] block">
                  {isRtl
                    ? `اختر توقيت البدء المفضل (${formatSessionDurationLabel(sessionDurationMinutes, true)}):`
                    : `Preferred ${formatSessionDurationLabel(sessionDurationMinutes, false)} window:`}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setChosenTimeWindow(selectedTimeSlot)}
                    className={`min-h-[36px] px-3 py-1 rounded-[10px] border text-[11px] font-bold cursor-pointer transition-colors ${
                      chosenTimeWindow === selectedTimeSlot
                        ? 'bg-[#0044FC] border-[#0044FC] text-white'
                        : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
                    }`}
                  >
                    {selectedTimeSlot}
                  </button>
                  {shiftSubSlots.map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setChosenTimeWindow(sub)}
                      className={`min-h-[36px] px-3 py-1 rounded-[10px] border text-[11px] font-mono tabular-nums font-semibold cursor-pointer transition-colors ${
                        chosenTimeWindow === sub
                          ? 'bg-[#0044FC] border-[#0044FC] text-white'
                          : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-[12px] text-[#3D4466] pt-1 border-t border-[#E4E7EF]">
              <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
              <span className="truncate">
                {isRtl ? 'نقطة التدريب:' : 'Pickup spot:'}{' '}
                <strong className="text-[#0A1230]">
                  {(isRtl ? chosenPoint?.nameAr || chosenPoint?.nameEn : chosenPoint?.nameEn || chosenPoint?.nameAr) ||
                    (isRtl ? instructor.addressAr || instructor.address : instructor.address || instructor.addressAr) ||
                    pickupArea ||
                    (isRtl
                      ? instructor.locationAreaAr || instructor.locationArea
                      : instructor.locationArea)}
                </strong>
              </span>
            </div>
          </div>

          {(instructorCoords || instructorPoints.length > 0) && (
            <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-2.5">
              <span className="text-[13px] font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#0044FC]" />
                <span>
                  {instructorPoints.length > 0
                    ? isRtl
                      ? 'موقع التدريب ونقاط التجمع المتاحة'
                      : 'Location & Pickup Points'
                    : isRtl
                    ? 'موقع المدرب على خرائط جوجل'
                    : 'Coach Location on Google Maps'}
                </span>
              </span>
              <MapComponent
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
                heightClassName="h-[190px]"
                zoom={13}
                isRtl={isRtl}
              />
            </div>
          )}

          {/* Package Selector & Order Summary */}
          <div className="space-y-2">
            <span className="text-[13px] font-extrabold text-[#0A1230] block">
              {isRtl ? 'باقة التدريب' : 'Course Package'}
            </span>
            <div className="space-y-2">
              {packages.map((pkg) => {
                const picked = activePackage.id === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setChosenPackageId(pkg.id)}
                    className={`w-full min-h-[56px] text-start p-3.5 rounded-[16px] border-2 transition-all cursor-pointer flex items-center justify-between gap-3 yd-press ${
                      picked
                        ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/12'
                        : 'bg-white border-[#E4E7EF] hover:border-[#0044FC]/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className={`font-bold text-[13px] block truncate ${picked ? 'text-[#0044FC]' : 'text-[#0A1230]'}`}>
                        {isRtl ? pkg.titleAr : pkg.title}
                      </span>
                      <span className="text-[11px] text-[#5F6582] tabular-nums block mt-0.5">
                        {pkg.hours} {isRtl ? 'ساعة عملية' : 'hrs'} ·{' '}
                        {calculatePackageSessionsCount(pkg.hours, sessionDurationMinutes)}{' '}
                        {isRtl ? 'حصص' : 'sessions'} ·{' '}
                        {formatSessionDurationLabel(sessionDurationMinutes, isRtl, true)}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-extrabold text-[14px] text-[#0044FC] shrink-0">
                      {resolveCustomerDisplayPrice({
                        pkg,
                        coach: instructor,
                        mode: pricingDisplayMode,
                      }).toLocaleString()}{' '}
                      {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Strategy & Escrow Protection Summary */}
          <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#5F6582] font-semibold">
                {isRtl ? 'الإجمالي المستحق:' : 'Total Summary:'}
              </span>
              <div className="text-end">
                {resolvedTotalPriceEgp !== activePackage.priceEgp && (
                  <span className="text-[11px] font-mono tabular-nums text-[#5F6582] line-through block">
                    {activePackage.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                )}
                <span className="font-mono tabular-nums text-[17px] font-extrabold text-[#0044FC]">
                  {resolvedTotalPriceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>
            </div>

            {resolvedTotalPriceEgp !== activePackage.priceEgp && (
              <p
                data-testid="booking-price-variance-note"
                className={`text-[11px] font-semibold px-3 py-2 rounded-[12px] border tabular-nums ${
                  resolvedTotalPriceEgp < activePackage.priceEgp
                    ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B7A4B]'
                    : 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
                }`}
              >
                {resolvedTotalPriceEgp < activePackage.priceEgp
                  ? isRtl
                    ? `سعر المركز المعتمد أقل بـ ${(activePackage.priceEgp - resolvedTotalPriceEgp).toLocaleString()} ج.م عن السعر الإقليمي المرجعي.`
                    : `Confirmed center rate saves ${(activePackage.priceEgp - resolvedTotalPriceEgp).toLocaleString()} EGP compared to the regional benchmark.`
                  : isRtl
                  ? `سعر المركز المعتمد يزيد بـ ${(resolvedTotalPriceEgp - activePackage.priceEgp).toLocaleString()} ج.م عن السعر الإقليمي المرجعي شاملاً رسوم المنصة.`
                  : `Confirmed center rate is +${(resolvedTotalPriceEgp - activePackage.priceEgp).toLocaleString()} EGP above the regional benchmark (commission included).`}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setChosenStrategy('rolling_session')}
                className={`min-h-[42px] px-3 py-2 rounded-[12px] border-2 text-[11px] font-bold cursor-pointer transition-all yd-press ${
                  chosenStrategy === 'rolling_session'
                    ? 'bg-[#EBF0FF] text-[#0044FC] border-[#0044FC]'
                    : 'bg-[#F6F7FA] text-[#3D4466] border-[#E4E7EF] hover:border-[#0044FC]/50'
                }`}
              >
                {isRtl ? 'جدولة مرنة حصة بحصة' : 'Flexible Rolling'}
              </button>
              <button
                type="button"
                onClick={() => setChosenStrategy('lock_all_sessions')}
                className={`min-h-[42px] px-3 py-2 rounded-[12px] border-2 text-[11px] font-bold cursor-pointer transition-all yd-press ${
                  chosenStrategy === 'lock_all_sessions'
                    ? 'bg-[#EBF0FF] text-[#0044FC] border-[#0044FC]'
                    : 'bg-[#F6F7FA] text-[#3D4466] border-[#E4E7EF] hover:border-[#0044FC]/50'
                }`}
              >
                {isRtl ? 'تثبيت كافة الحصص' : 'Lock Full Schedule'}
              </button>
            </div>

            <div className="flex items-center gap-2 p-3 rounded-[14px] bg-[#EBF0FF] border border-[#D6E0FF] text-[12px] font-medium text-[#0A1230]">
              <Lock className="w-4 h-4 text-[#0044FC] shrink-0" />
              <span>
                {isRtl
                  ? 'يتم حفظ المبلغ في حماية الدفع ولا يُصرف للمدرب إلا بعد إتمام كل حصة.'
                  : 'Protected — the coach earns each lesson only after it is completed.'}
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Thumb-Friendly Action Footer */}
        <div className="px-5 py-4 border-t border-[#E4E7EF] bg-white flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[52px] px-4 py-2.5 rounded-[14px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] font-bold text-xs cursor-pointer transition-colors yd-press"
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            data-testid="confirm-booking-btn"
            onClick={() =>
              onConfirmBooking({
                instructor,
                pkg: { ...activePackage, priceEgp: resolvedTotalPriceEgp },
                date: selectedDate,
                timeSlot: chosenTimeWindow,
                strategy: chosenStrategy,
                selectedPoint: chosenPoint,
                pickupCoordinates: chosenPoint?.coordinates || instructorCoords,
              })
            }
            className="min-h-[52px] flex-1 py-3 px-5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{isRtl ? 'تأكيد الحجز' : 'Confirm Booking'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
