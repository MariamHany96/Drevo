import React from 'react';
import {
  Calendar,
  CalendarDays,
  Clock,
  MapPin,
  Sun,
  Sunset,
  Moon,
  RotateCcw,
  Users,
} from 'lucide-react';
import { useApp } from '@core/store/AppContext';
import type { ShiftId } from '@core/types';
import type { InstructorGenderFilter } from '@core/booking/genderFilter';
import {
  SHIFT_DEFINITIONS,
  SHIFT_MAP,
  getUpcomingDates,
  buildDateOptionFromIso,
  type UpcomingDateOption,
  type AlternateScheduleSuggestion,
} from '@core/booking/shiftSchedule';

export interface InstructorAvailabilitySelectorProps {
  /** Whether to render the zero-match alternative time-blocks fallback inline (defaults to true) */
  showNoMatchFallback?: boolean;
  /** Optional callback fired whenever user switches date or shift */
  onPreferencesChange?: () => void;
}

export const InstructorAvailabilitySelector: React.FC<InstructorAvailabilitySelectorProps> = ({
  showNoMatchFallback = true,
  onPreferencesChange,
}) => {
  const {
    isRtl,
    studentProfile,
    bookingPreferences,
    updateBookingPreferences,
    resetBookingPreferences,
    matchingInstructorsResult,
  } = useApp();

  const upcomingDates = React.useMemo(() => getUpcomingDates(14), []);
  const todayIso = upcomingDates[0]?.isoDate || '';
  const tomorrowOption = upcomingDates.find((d) => d.isTomorrow);

  const { selectedDateIso, selectedShift, genderFilter } = bookingPreferences;
  const {
    matchingDrivers,
    shiftCounts,
    selectedDateOption,
    alternatives,
    fallbackMessageEn,
    fallbackMessageAr,
  } = matchingInstructorsResult;

  const hasActiveFilter =
    selectedDateIso !== 'all' ||
    selectedShift !== 'all' ||
    (studentProfile.gender === 'female' && genderFilter !== 'all');

  const customPickedDateOutsideCarousel = React.useMemo(() => {
    if (selectedDateIso === 'all') return null;
    if (upcomingDates.some((d) => d.isoDate === selectedDateIso)) return null;
    return buildDateOptionFromIso(selectedDateIso);
  }, [selectedDateIso, upcomingDates]);

  const selectDate = (iso: string | 'all') => {
    updateBookingPreferences({ selectedDateIso: iso });
    onPreferencesChange?.();
  };

  const selectShift = (shift: ShiftId | 'all') => {
    updateBookingPreferences({ selectedShift: shift });
    onPreferencesChange?.();
  };

  const renderShiftIcon = (id: ShiftId, active: boolean) => {
    const cls = `w-4 h-4 shrink-0 ${
      active
        ? 'text-[#0044FC]'
        : id === 'morning'
        ? 'text-[#C27803]'
        : id === 'evening'
        ? 'text-[#0044FC]'
        : 'text-[#3D4466]'
    }`;
    if (id === 'morning') return <Sun className={cls} />;
    if (id === 'evening') return <Sunset className={cls} />;
    return <Moon className={cls} />;
  };

  return (
    <div className="space-y-3">
      <div
        data-testid="instructor-availability-selector"
        className="rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] p-3.5 sm:p-4 space-y-4"
      >
        {/* 1. Date Picker (Calendar Input + Horizontal Touch Carousel) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0A1230]">
              <Calendar className="w-4 h-4 text-[#0044FC] shrink-0" />
              <span>{isRtl ? 'متى تريد أن تبدأ التدريب؟' : 'When do you want to start?'}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
              {tomorrowOption && selectedDateIso !== tomorrowOption.isoDate && (
                <button
                  type="button"
                  data-testid="quick-start-tomorrow-btn"
                  onClick={() => selectDate(tomorrowOption.isoDate)}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {isRtl ? 'ابدأ غداً' : 'Start Tomorrow'}
                </button>
              )}

              <label
                data-testid="custom-date-picker-label"
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF] text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CalendarDays className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                <span>{isRtl ? 'تاريخ محدد' : 'Pick Date'}</span>
                <input
                  type="date"
                  aria-label={isRtl ? 'اختر تاريخ البدء' : 'Pick start date'}
                  data-testid="date-picker-input"
                  min={todayIso}
                  value={selectedDateIso === 'all' ? '' : selectedDateIso}
                  onChange={(e) => selectDate(e.target.value || 'all')}
                  className="bg-transparent text-[11px] font-mono tabular-nums text-[#0A1230] focus:outline-none cursor-pointer w-[108px]"
                />
              </label>

              {selectedDateIso !== 'all' && (
                <button
                  type="button"
                  data-testid="date-filter-all-btn"
                  onClick={() => selectDate('all')}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#F0F2F7] text-[#5F6582] border border-[#E4E7EF] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {isRtl ? 'أي تاريخ' : 'Any Date'}
                </button>
              )}
            </div>
          </div>

          {/* Horizontal Snap Touch Date Carousel */}
          <div
            role="listbox"
            aria-label={isRtl ? 'اختر تاريخ البدء' : 'Select start date'}
            className="flex items-stretch gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1"
          >
            <button
              type="button"
              data-testid="date-chip-all"
              onClick={() => selectDate('all')}
              className={`snap-start shrink-0 min-w-[68px] min-h-[68px] px-3 py-2 rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer dm-press ${
                selectedDateIso === 'all'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]/50'
              }`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wide opacity-80">
                {isRtl ? 'مرن' : 'Flex'}
              </span>
              <span className="text-xs font-extrabold whitespace-nowrap">
                {isRtl ? 'أي يوم' : 'Any Day'}
              </span>
            </button>

            {customPickedDateOutsideCarousel && (
              <button
                type="button"
                data-testid={`date-chip-${customPickedDateOutsideCarousel.isoDate}`}
                onClick={() => selectDate(customPickedDateOutsideCarousel.isoDate)}
                className="snap-start shrink-0 min-w-[74px] min-h-[68px] px-2.5 py-2 rounded-2xl border bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] flex flex-col items-center justify-center transition-all cursor-pointer"
              >
                <span className="text-[10px] font-bold leading-none text-[#0044FC]/85 whitespace-nowrap">
                  {isRtl ? customPickedDateOutsideCarousel.dayAr : customPickedDateOutsideCarousel.shortDayEn}
                </span>
                <span className="text-base font-extrabold tabular-nums leading-tight mt-0.5">
                  {customPickedDateOutsideCarousel.dayNumber}
                </span>
                <span className="text-[10px] font-medium leading-none text-[#0044FC]/85">
                  {isRtl
                    ? customPickedDateOutsideCarousel.monthShortAr
                    : customPickedDateOutsideCarousel.monthShortEn}
                </span>
              </button>
            )}

            {upcomingDates.map((d) => {
              const isSelected = selectedDateIso === d.isoDate;
              return (
                <button
                  key={d.isoDate}
                  type="button"
                  data-testid={`date-chip-${d.isToday ? 'today' : d.isTomorrow ? 'tomorrow' : d.isoDate}`}
                  onClick={() => selectDate(d.isoDate)}
                  className={`snap-start shrink-0 min-w-[68px] min-h-[68px] px-2.5 py-2 rounded-2xl border flex flex-col items-center justify-center transition-all cursor-pointer dm-press ${
                    isSelected
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#0044FC]/50'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold leading-none whitespace-nowrap ${
                      isSelected
                        ? 'text-[#0044FC]/85'
                        : d.isTomorrow
                        ? 'text-[#0044FC]'
                        : d.isToday
                        ? 'text-[#0B8A4E]'
                        : 'text-[#5F6582]'
                    }`}
                  >
                    {isRtl ? d.badgeAr || d.dayAr : d.badgeEn || d.shortDayEn}
                  </span>
                  <span className="text-base font-extrabold tabular-nums leading-tight mt-0.5">
                    {d.dayNumber}
                  </span>
                  <span
                    className={`text-[10px] font-medium leading-none ${
                      isSelected ? 'text-[#0044FC]/85' : 'text-[#5F6582]'
                    }`}
                  >
                    {isRtl ? (d.badgeAr ? d.dayAr : d.monthShortAr) : d.monthShortEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Defined Time Slots Selector: Morning (8am-4pm), Afternoon (4pm-12am), Night (12am-8am) */}
        <div className="space-y-2 pt-3 border-t border-[#E4E7EF]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0A1230]">
              <Clock className="w-4 h-4 text-[#0044FC] shrink-0" />
              <span>
                {isRtl ? 'الوقت المتاح لك (اختر الفترة المناسبة):' : 'Select Your Available Time Slot:'}
              </span>
            </div>

            {selectedShift !== 'all' && (
              <button
                type="button"
                data-testid="shift-filter-all-btn"
                onClick={() => selectShift('all')}
                className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#F0F2F7] text-[#5F6582] border border-[#E4E7EF] text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors"
              >
                {isRtl ? 'كل الفترات' : 'All Slots'}
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {SHIFT_DEFINITIONS.map((shift) => {
              const isSelected = selectedShift === shift.id;
              const availableCount = shiftCounts[shift.id] || 0;
              return (
                <button
                  key={shift.id}
                  type="button"
                  data-testid={`shift-chip-${shift.id}`}
                  onClick={() => selectShift(isSelected ? 'all' : shift.id)}
                  className={`min-h-[78px] px-2.5 py-2.5 rounded-2xl border text-start flex flex-col justify-between transition-all cursor-pointer dm-press ${
                    isSelected
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : availableCount === 0
                      ? 'bg-white/75 border-[#E4E7EF] text-[#5F6582] hover:border-[#C9CEDB]'
                      : 'bg-white border-[#E4E7EF] text-[#0A1230] hover:border-[#0044FC]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-[11px] font-extrabold truncate">
                      {isRtl ? shift.shortLabelAr : shift.shortLabelEn}
                    </span>
                    {renderShiftIcon(shift.id, isSelected)}
                  </div>

                  <div className="mt-1">
                    <span
                      dir="ltr"
                      className={`block text-[11px] sm:text-xs font-mono tabular-nums font-bold leading-tight whitespace-nowrap ${
                        isSelected ? 'text-[#0044FC]' : 'text-[#0A1230]'
                      }`}
                    >
                      {isRtl ? shift.rangeAr : shift.rangeEn}
                    </span>
                    <span
                      className={`block text-[10px] font-semibold tabular-nums mt-0.5 ${
                        isSelected
                          ? 'text-[#0044FC]/85'
                          : availableCount > 0
                          ? 'text-[#0B8A4E]'
                          : 'text-[#5F6582]'
                      }`}
                    >
                      {availableCount > 0
                        ? isRtl
                          ? `${availableCount} متاح`
                          : `${availableCount} open`
                        : isRtl
                        ? 'لا يوجد متاح'
                        : '0 open'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Active Student Profile Context + Matched Drivers Count & Reset */}
        <div className="pt-3 border-t border-[#E4E7EF] space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px] text-[#5F6582] min-w-0">
              <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
              <span className="font-semibold text-[#0A1230] truncate">
                {isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
              </span>
              <span className="text-[#C9CEDB]">·</span>
              <span className="text-[#3D4466] font-medium">
                {studentProfile.transmission === 'manual'
                  ? isRtl
                    ? 'مانيوال'
                    : 'Manual'
                  : studentProfile.transmission === 'both'
                  ? isRtl
                    ? 'أوتوماتيك ومانيوال'
                    : 'Auto / Manual'
                  : isRtl
                  ? 'أوتوماتيك'
                  : 'Automatic'}
              </span>
            </div>

            <div className="flex items-center gap-2 ms-auto text-[11px]">
              <span className="font-bold tabular-nums text-[#0A1230]">
                {isRtl
                  ? `${matchingDrivers.length} مدرب مطابق`
                  : `${matchingDrivers.length} driver${matchingDrivers.length === 1 ? '' : 's'} matched`}
              </span>
              {hasActiveFilter && (
                <button
                  type="button"
                  data-testid="reset-availability-filters-btn"
                  onClick={() => {
                    resetBookingPreferences();
                    onPreferencesChange?.();
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white hover:bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isRtl ? 'إعادة ضبط' : 'Reset'}</span>
                </button>
              )}
            </div>
          </div>

          {/* 4. Customer Gender & Instructor Gender Filter Policy */}
          <div className="pt-2.5 border-t border-[#E4E7EF] flex items-center justify-between gap-2 flex-wrap">
            <>
              <span className="text-[11px] font-bold text-[#3D4466] flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                <span>{isRtl ? 'تفضيل نوع المدرب:' : 'Instructor Gender:'}</span>
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', en: 'All Coaches', ar: 'الكل' },
                    { id: 'female', en: 'Female Coaches', ar: 'مدربات فقط' },
                    { id: 'male', en: 'Male Coaches', ar: 'مدربون فقط' },
                  ] as Array<{ id: InstructorGenderFilter; en: string; ar: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`gender-filter-${opt.id}`}
                    onClick={() => {
                      updateBookingPreferences({ genderFilter: opt.id });
                      onPreferencesChange?.();
                    }}
                    className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      genderFilter === opt.id
                        ? 'bg-[#EBF0FF] border border-[#0044FC] text-[#0044FC] font-bold'
                        : 'bg-white hover:bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF]'
                    }`}
                  >
                    {isRtl ? opt.ar : opt.en}
                  </button>
                ))}
              </div>
            </>
          </div>
        </div>
      </div>

      {/* Inline Fallback Message & Alternative Time Block Suggestions if No Matches Found */}
      {showNoMatchFallback && matchingDrivers.length === 0 && (
        <NoAvailabilityAlternativesCard
          isRtl={isRtl}
          selectedDateOption={selectedDateOption}
          selectedShift={selectedShift}
          fallbackMessageEn={fallbackMessageEn}
          fallbackMessageAr={fallbackMessageAr}
          sameDateOtherShifts={alternatives.sameDateOtherShifts}
          otherDatesSameShift={alternatives.otherDatesSameShift}
          nearestOpenOptions={alternatives.nearestOpenOptions}
          onSwitchDateAndShift={(dateIso, shift) => {
            updateBookingPreferences({ selectedDateIso: dateIso, selectedShift: shift });
            onPreferencesChange?.();
          }}
        />
      )}
    </div>
  );
};

interface SmartFallbackBannerProps {
  isRtl: boolean;
  selectedDateOption: UpcomingDateOption | null;
  selectedShift: ShiftId | 'all';
  fallbackMessageEn?: string;
  fallbackMessageAr?: string;
  sameDateOtherShifts: AlternateScheduleSuggestion[];
  otherDatesSameShift: AlternateScheduleSuggestion[];
  nearestOpenOptions: AlternateScheduleSuggestion[];
  onSwitchDateAndShift: (dateIso: string | 'all', shift: ShiftId | 'all') => void;
}

export const NoAvailabilityAlternativesCard: React.FC<SmartFallbackBannerProps> = ({
  isRtl,
  selectedDateOption,
  selectedShift,
  fallbackMessageEn,
  fallbackMessageAr,
  sameDateOtherShifts,
  otherDatesSameShift,
  nearestOpenOptions,
  onSwitchDateAndShift,
}) => {
  const dateLabel = selectedDateOption
    ? isRtl
      ? selectedDateOption.displayLabelAr
      : selectedDateOption.displayLabelEn
    : isRtl
    ? 'أي يوم'
    : 'any date';

  const shiftLabel =
    selectedShift !== 'all'
      ? isRtl
        ? SHIFT_MAP[selectedShift].labelAr
        : SHIFT_MAP[selectedShift].labelEn
      : isRtl
      ? 'أي فترة'
      : 'any time block';

  const summaryMessage = isRtl
    ? fallbackMessageAr ||
      `لا يتوفر سائقون في ${dateLabel} خلال ${shiftLabel}. اختر إحدى الفترات البديلة المتاحة بالأسفل:`
    : fallbackMessageEn ||
      `No drivers match ${dateLabel} during ${shiftLabel}. Choose an available alternative time block below:`;

  return (
    <div
      data-testid="no-availability-alternatives-card"
      className="p-4 rounded-2xl bg-white border border-[#E4E7EF] space-y-3.5 text-xs"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#FFF4DC] border border-[#F5DFA8] text-[#C27803] flex items-center justify-center shrink-0">
          <Clock className="w-5 h-5" />
        </div>
        <div>
          <h4 className="font-extrabold text-sm text-[#0A1230]">
            {isRtl
              ? 'لا يوجد سائقون متاحون في هذا التوقيت'
              : 'No Drivers Available in This Time Block'}
          </h4>
          <p className="text-xs text-[#3D4466] mt-0.5 leading-relaxed">{summaryMessage}</p>
        </div>
      </div>

      {/* Same chosen date, different open shift(s) */}
      {sameDateOtherShifts.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#E4E7EF]">
          <span className="text-[11px] font-bold text-[#3D4466] block">
            {isRtl
              ? `متاح في نفس اليوم (${dateLabel}) في هذه الفترات:`
              : `Available on ${dateLabel} in alternative time blocks:`}
          </span>
          <div className="flex flex-wrap gap-2">
            {sameDateOtherShifts.map((alt) => {
              const def = SHIFT_MAP[alt.shiftId];
              return (
                <button
                  key={`same-${alt.dateOption.isoDate}-${alt.shiftId}`}
                  type="button"
                  data-testid={`switch-alt-shift-${alt.shiftId}`}
                  onClick={() => onSwitchDateAndShift(alt.dateOption.isoDate, alt.shiftId)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E6F6EE] hover:bg-[#0B8A4E] hover:text-white text-[#0B8A4E] border border-[#A6E2C4] font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{isRtl ? def.labelAr : def.labelEn}</span>
                  <span className="tabular-nums opacity-85">
                    · {alt.count} {isRtl ? 'متاح' : 'open'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Other upcoming dates open for the student's preferred shift */}
      {otherDatesSameShift.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[#E4E7EF]">
          <span className="text-[11px] font-bold text-[#3D4466] block">
            {isRtl
              ? `نفس الفترة (${shiftLabel}) متاحة في الأيام التالية:`
              : `${shiftLabel} is open on these upcoming dates:`}
          </span>
          <div className="flex flex-wrap gap-2">
            {otherDatesSameShift.map((alt) => (
              <button
                key={`day-${alt.dateOption.isoDate}-${alt.shiftId}`}
                type="button"
                data-testid={`switch-alt-date-${alt.dateOption.isoDate}`}
                onClick={() => onSwitchDateAndShift(alt.dateOption.isoDate, alt.shiftId)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#EBF0FF] hover:bg-[#0044FC] hover:text-white text-[#0044FC] border border-[#D6E0FF] font-bold text-xs flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isRtl ? alt.dateOption.displayLabelAr : alt.dateOption.displayLabelEn}</span>
                <span className="tabular-nums opacity-85">
                  · {alt.count} {isRtl ? 'متاح' : 'open'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fallback nearest date + shift combinations */}
      {sameDateOtherShifts.length === 0 &&
        otherDatesSameShift.length === 0 &&
        nearestOpenOptions.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-[#E4E7EF]">
            <span className="text-[11px] font-bold text-[#3D4466] block">
              {isRtl ? 'أقرب مواعيد متاحة مع السائقين المسجلين:' : 'Suggested alternative time blocks with registered drivers:'}
            </span>
            <div className="flex flex-wrap gap-2">
              {nearestOpenOptions.map((alt) => {
                const def = SHIFT_MAP[alt.shiftId];
                return (
                  <button
                    key={`near-${alt.dateOption.isoDate}-${alt.shiftId}`}
                    type="button"
                    onClick={() => onSwitchDateAndShift(alt.dateOption.isoDate, alt.shiftId)}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F0F2F7] hover:bg-[#0044FC] hover:text-white text-[#0A1230] border border-[#E4E7EF] font-bold text-xs transition-colors cursor-pointer"
                  >
                    {isRtl
                      ? `${alt.dateOption.displayLabelAr} · ${def.rangeAr} (${alt.count})`
                      : `${alt.dateOption.compactDateEn} · ${def.labelEn} (${alt.count})`}
                  </button>
                );
              })}
            </div>
          </div>
        )}
    </div>
  );
};
