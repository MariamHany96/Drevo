import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { COURSE_PACKAGES } from '@core/data/seedCatalog';
import { Instructor, CoursePackage, TransmissionType, PackageBookingStrategy } from '@core/types';
import {
  X,
  Search,
  ShieldCheck,
  Car,
  MapPin,
  Calendar,
  Clock,
  ChevronRight,
  Lock,
  CreditCard,
  Navigation,
} from 'lucide-react';
import { NearbyInstructorsMapView } from './NearbyInstructorsMapView';
import { InstructorReviewsModal } from './InstructorReviewsModal';
import { InstructorCard, type InstructorCardSlotSelection } from './InstructorCard';
import { BookingConfirmation } from './BookingConfirmation';
import { useStudentLocation } from '@core/hooks/useStudentLocation';
import {
  doesInstructorMatchGenderPolicy,
  type InstructorGenderFilter,
} from '@core/booking/genderFilter';
import { doesInstructorCoverArea } from '@core/booking/matchingAlgorithm';
import {
  resolveSessionDurationMinutes,
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
} from '@core/booking/sessionDuration';
import { Avatar, EmptyState } from '@shared/ui';

interface Props {
  onClose: () => void;
}

export const InstructorDiscoveryModal: React.FC<Props> = ({ onClose }) => {
  const {
    language,
    instructors,
    packages,
    selectedPackage,
    purchasePackagePass,
    studentProfile,
    packagePass,
    activeSession,
    centerRequests,
    setShowBookingSuccessToast,
  } = useApp();
  const isRtl = language === 'ar';
  const { coords: studentCoords } = useStudentLocation(studentProfile.area, studentProfile.areaAr);

  const bookedCoachIds = React.useMemo(() => {
    const ids = new Set<string>();
    if (packagePass?.instructorId) ids.add(packagePass.instructorId);
    if (activeSession && activeSession.status !== 'cancelled' && activeSession.instructorId) {
      ids.add(activeSession.instructorId);
    }
    (centerRequests || []).forEach((r) => {
      if ((r.status === 'confirmed' || r.status === 'completed') && r.selectedDriverId) {
        ids.add(r.selectedDriverId);
      }
    });
    return ids;
  }, [packagePass?.instructorId, activeSession, centerRequests]);

  const activePackages = (packages && packages.length > 0 ? packages : COURSE_PACKAGES)
    .filter((p) => p.active !== false)
    .slice()
    .sort((a, b) => a.priceEgp - b.priceEgp);

  const [step, setStep] = useState<'instructors' | 'packages' | 'strategy_slot'>('instructors');
  const [transmissionFilter, setTransmissionFilter] = useState<TransmissionType | 'all'>(studentProfile.transmission || 'all');
  const [coachGenderFilter, setCoachGenderFilter] = useState<InstructorGenderFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedInstructor, setSelectedInstructor] = useState<Instructor | null>(null);
  const [selectedPkg, setSelectedPkg] = useState<CoursePackage>(
    () => selectedPackage || activePackages[0] || COURSE_PACKAGES[0]
  );
  const [bookingStrategy, setBookingStrategy] = useState<PackageBookingStrategy>('rolling_session');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [reviewsCoachForModal, setReviewsCoachForModal] = useState<Instructor | null>(null);
  const [confirmBookingState, setConfirmBookingState] = useState<{
    instructor: Instructor;
    date: string;
    timeSlot: string;
    shiftId?: 'morning' | 'evening' | 'night';
  } | null>(null);

  // All verified active coaches (both Center Roster and independent) assigned to the student's area
  const activeCoaches = instructors.filter((inst) => {
    if (!inst.id || (!inst.name && !inst.nameAr)) return false;
    if (inst.verified === false || inst.status !== 'active') return false;
    if (!doesInstructorMatchGenderPolicy(inst, studentProfile.gender, coachGenderFilter)) {
      return false;
    }
    if (
      (studentProfile.area || studentProfile.areaAr) &&
      !doesInstructorCoverArea(inst, studentProfile.area, studentProfile.areaAr)
    ) {
      return false;
    }
    return true;
  });

  const filteredInstructors = activeCoaches
    .filter((inst) => {
      if (transmissionFilter !== 'all' && inst.transmission !== 'both' && inst.transmission !== transmissionFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = inst.name.toLowerCase().includes(query) || (inst.nameAr && inst.nameAr.toLowerCase().includes(query));
        const matchArea =
          (inst.locationArea && inst.locationArea.toLowerCase().includes(query)) ||
          (inst.locationAreaAr && inst.locationAreaAr.toLowerCase().includes(query)) ||
          (inst.serviceAreas && inst.serviceAreas.some((sa) => sa.toLowerCase().includes(query)));
        const matchCar = inst.vehicleModel && inst.vehicleModel.toLowerCase().includes(query);
        if (!matchName && !matchArea && !matchCar) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const aLoad = (a.totalBookingsCount || 0) * 4 + (a.completedLessons || 0) * 0.3;
      const bLoad = (b.totalBookingsCount || 0) * 4 + (b.completedLessons || 0) * 0.3;
      const aScore = (a.matchScore || 90) - aLoad;
      const bScore = (b.matchScore || 90) - bLoad;
      return bScore - aScore;
    });

  const selectedInstructorDuration = resolveSessionDurationMinutes(selectedInstructor);

  const openSlots = (selectedInstructor?.availableSlots ?? []).filter((x) => !x.isBooked && !x.isBlocked);

  const handleOpenBookingConfirmation = () => {
    if (!selectedInstructor) return;
    const chosenSlot = openSlots[selectedSlotIndex] || openSlots[0];
    if (!chosenSlot) {
      setShowBookingSuccessToast(isRtl ? 'لا توجد مواعيد متاحة هذا الأسبوع.' : 'This coach has no open times this week.');
      return;
    }

    setConfirmBookingState({
      instructor: selectedInstructor,
      date: chosenSlot.dateString,
      timeSlot: chosenSlot.timeSlot,
    });
  };

  const handleCardSlotSelect = (coach: Instructor, slot: InstructorCardSlotSelection) => {
    setSelectedInstructor(coach);
    setConfirmBookingState({
      instructor: coach,
      date: slot.date,
      timeSlot: slot.timeSlot,
      shiftId: slot.shiftId,
    });
  };

  return (
    <div
      data-testid="instructor-discovery-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0A1230]/60 backdrop-blur-sm overflow-y-auto selection:bg-[#0044FC] selection:text-white"
    >
      <div className="relative w-full max-w-2xl bg-white border border-[#E4E7EF] rounded-3xl p-5 shadow-2xl text-[#0A1230] max-h-[92vh] flex flex-col overflow-hidden dm-animate-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EF] shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-[#0A1230] flex items-center gap-1.5">
                <span>
                  {step === 'instructors'
                    ? (isRtl ? 'اختيار الكابتن المعتمد' : 'Select Verified Instructor')
                    : step === 'packages'
                    ? (isRtl ? 'اختيار باقة التدريب المعتمدة' : 'Select Driving Course Package')
                    : (isRtl ? 'تحديد موعد الحصة الأولى وتأكيد الحجز' : 'First lesson and payment')}
                </span>
                <ShieldCheck className="w-4 h-4 text-[#0B8A4E]" />
              </h3>
            </div>
            <p className="text-xs text-[#5F6582] mt-0.5">
              {isRtl
                ? 'فحص أمني جنائي معتمد، سيارات بدواسات مزدوجة، ضمان بنكي كامل'
                : 'Documents reviewed, dual-pedal cars, payment protected per lesson'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              data-testid="instructor-discovery-close-btn"
              onClick={onClose}
              aria-label={isRtl ? 'إغلاق' : 'Close'}
              className="p-2 rounded-full bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3-Step Indicator Bar */}
        <div className="py-2.5 flex items-center justify-between gap-2 border-b border-[#E4E7EF] shrink-0 text-xs">
          <button
            data-testid="step-tab-instructors"
            onClick={() => setStep('instructors')}
            className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
              step === 'instructors' ? 'text-[#0044FC] font-bold' : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
              step === 'instructors' ? 'bg-[#0044FC] text-white' : 'bg-[#F0F2F7] text-[#5F6582]'
            }`}>1</span>
            <span>{isRtl ? '١. الكابتن' : '1. Instructor'}</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#C9CEDB] rtl:rotate-180" />

          <button
            data-testid="step-tab-packages"
            onClick={() => selectedInstructor && setStep('packages')}
            className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
              step === 'packages' ? 'text-[#0044FC] font-bold' : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
              step === 'packages' ? 'bg-[#0044FC] text-white' : 'bg-[#F0F2F7] text-[#5F6582]'
            }`}>2</span>
            <span>{isRtl ? '٢. الباقة' : '2. Package'}</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-[#C9CEDB] rtl:rotate-180" />

          <button
            data-testid="step-tab-slot"
            onClick={() => selectedInstructor && setStep('strategy_slot')}
            className={`flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
              step === 'strategy_slot' ? 'text-[#0044FC] font-bold' : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-mono ${
              step === 'strategy_slot' ? 'bg-[#0044FC] text-white' : 'bg-[#F0F2F7] text-[#5F6582]'
            }`}>3</span>
            <span>{isRtl ? '٣. الموعد والدفع' : '3. Slot & Pay'}</span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar py-3 space-y-4">
          {/* STEP 1: INSTRUCTORS ROSTER */}
          {step === 'instructors' && (
            <div className="space-y-3">
              {/* Search & Filter Toolbar */}
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#5F6582] absolute start-3 top-3" />
                  <input
                    data-testid="instructor-search-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isRtl ? 'ابحث باسم المدرب، الموديل، أو المنطقة (التجمع، المعادي، زايد)...' : 'Search by name, car model, or area (Zayed, Maadi, Dokki)...'}
                    className="w-full ps-9 pe-8 py-2.5 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-xs text-[#0A1230] placeholder:text-[#5F6582] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-2 focus:ring-[#D6E0FF]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={isRtl ? 'مسح البحث' : 'Clear search'}
                      className="absolute end-3 top-2.5 text-xs text-[#5F6582] hover:text-[#0A1230] cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs flex-wrap">
                  {/* Transmission Filter */}
                  <div className="flex items-center gap-1">
                    <span className="text-[#5F6582] text-[11px]">{isRtl ? 'الناقل:' : 'Gear:'}</span>
                    {(['all', 'automatic', 'manual'] as const).map((trans) => (
                      <button
                        key={trans}
                        onClick={() => setTransmissionFilter(trans)}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                          transmissionFilter === trans
                            ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                            : 'bg-[#F0F2F7] border-transparent hover:bg-[#E4E7EF] text-[#3D4466]'
                        }`}
                      >
                        {trans === 'all'
                          ? (isRtl ? 'الكل' : 'All')
                          : trans === 'automatic'
                          ? (isRtl ? 'أوتوماتيك' : 'Auto')
                          : (isRtl ? 'مانيوال' : 'Manual')}
                      </button>
                    ))}
                  </div>

                  {/* Scoped Area Badge (Locked to student's chosen region) */}
                  <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F0F2F7] border border-[#E4E7EF] text-xs text-[#0A1230] font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                    <span>{isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}</span>
                  </div>

                  {/* View Mode Switcher: List vs Cairo Map */}
                  <div className="flex items-center gap-1 bg-[#F0F2F7] p-0.5 rounded-xl border border-[#E4E7EF]">
                    <button
                      type="button"
                      data-testid="toggle-view-list"
                      onClick={() => setViewMode('list')}
                      className={`px-2 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer ${
                        viewMode === 'list'
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                      }`}
                    >
                      {isRtl ? 'قائمة' : 'List'}
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-view-map"
                      onClick={() => setViewMode('map')}
                      className={`px-2 py-1 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                        viewMode === 'map'
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                      }`}
                    >
                      <Navigation className="w-3 h-3" />
                      <span>{isRtl ? 'الخريطة' : 'Map'}</span>
                    </button>
                  </div>
                </div>

                {/* Gender Filter Row inside Modal */}
                <div className="flex items-center gap-1.5 text-xs pt-1">
                  <span className="text-[#5F6582] text-[11px] font-semibold">
                    {isRtl ? 'المدرب:' : 'Coach:'}
                  </span>
                  {(
                    [
                      { id: 'all', en: 'All', ar: 'الكل' },
                      { id: 'female', en: 'Female Only', ar: 'مدربات فقط' },
                      { id: 'male', en: 'Male Only', ar: 'مدربون فقط' },
                    ] as Array<{ id: InstructorGenderFilter; en: string; ar: string }>
                  ).map((gOpt) => (
                    <button
                      key={gOpt.id}
                      type="button"
                      onClick={() => setCoachGenderFilter(gOpt.id)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                        coachGenderFilter === gOpt.id
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-[#F0F2F7] border-transparent hover:bg-[#E4E7EF] text-[#3D4466]'
                      }`}
                    >
                      {isRtl ? gOpt.ar : gOpt.en}
                    </button>
                  ))}
                </div>
              </div>

              {/* Instructors View: Map vs List */}
              {viewMode === 'map' ? (
                <div className="rounded-2xl border border-[#E4E7EF] overflow-hidden bg-[#F6F7FA] min-h-[420px]">
                  <NearbyInstructorsMapView
                    instructors={filteredInstructors}
                    isRtl={isRtl}
                    isModal={false}
                    onBookInstructor={(coach) => {
                      setSelectedInstructor(coach);
                      setStep('packages');
                    }}
                    onOpenChatWithInstructor={(coach) => {
                      setSelectedInstructor(coach);
                      setStep('packages');
                    }}
                  />
                </div>
              ) : filteredInstructors.length === 0 ? (
                <EmptyState
                  icon={<Car className="w-6 h-6" />}
                  title={isRtl ? 'لا يوجد مدربون يطابقون معايير البحث الحالية' : 'No instructors match your current filters'}
                  description={isRtl ? 'جرّب تغيير المنطقة أو نوع ناقل الحركة.' : 'Try widening your area or gear type selection.'}
                />
              ) : (
                <div data-testid="modal-search-results-list" className="space-y-3">
                  {filteredInstructors.map((coach) => (
                    <InstructorCard
                      key={coach.id}
                      instructor={coach}
                      isRtl={isRtl}
                      displayPackage={selectedPkg}
                      studentCoords={studentCoords}
                      isSelected={selectedInstructor?.id === coach.id}
                      showMediaSlider={false}
                      showSecondaryActions={false}
                      onSelectCard={(inst) => setSelectedInstructor(inst)}
                      onSelectTimeSlot={handleCardSlotSelect}
                      onViewReviews={(inst) => setReviewsCoachForModal(inst)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* STEP 2: PACKAGES SELECTION */}
          {step === 'packages' && (
            <div className="space-y-3">
              <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <Avatar
                    src={selectedInstructor?.avatar}
                    name={isRtl ? selectedInstructor?.nameAr || selectedInstructor?.name || 'Coach' : selectedInstructor?.name || 'Coach'}
                    size="xs"
                    ring
                  />
                  <div>
                    <span className="font-bold text-[#0A1230] block">
                      {isRtl ? selectedInstructor?.nameAr : selectedInstructor?.name}
                    </span>
                    <span className="text-[10px] text-[#5F6582] block tabular-nums">
                      {selectedInstructor?.vehicleModel} · {selectedPkg.priceEgp.toLocaleString()} {isRtl ? 'ج.م للباقة' : 'EGP pkg'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setStep('instructors')}
                  className="text-[#0044FC] font-bold hover:text-[#0030B8] hover:underline text-[11px] cursor-pointer"
                >
                  {isRtl ? 'تغيير الكابتن' : 'Change Coach'}
                </button>
              </div>

              <div className="space-y-3">
                {activePackages.map((pkg) => {
                  const isSelected = selectedPkg.id === pkg.id;

                  return (
                    <div
                      key={pkg.id}
                      onClick={() => setSelectedPkg(pkg)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/20 shadow-sm'
                          : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB] shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-[#0A1230]">
                              {isRtl ? pkg.titleAr : pkg.title}
                            </h4>
                            {pkg.isRecommended && (
                              <span className="px-2 py-0.5 rounded-lg bg-[#0044FC] text-white text-[10px] font-bold">
                                {isRtl ? 'الأكثر طلباً' : 'Popular'}
                              </span>
                            )}
                          </div>
                          {(() => {
                            const discLessons = calculatePackageSessionsCount(
                              pkg.hours,
                              selectedInstructorDuration
                            );
                            return (
                              <span className="text-xs text-[#0044FC] font-semibold block mt-0.5 tabular-nums">
                                {pkg.hours} {isRtl ? 'ساعة تدريب عملي' : 'Practical Hours'} (
                                {discLessons} {isRtl ? 'حصص' : 'sessions'} ·{' '}
                                {formatSessionDurationLabel(
                                  selectedInstructorDuration,
                                  isRtl,
                                  true
                                )}
                                )
                              </span>
                            );
                          })()}
                          <p className="text-xs text-[#3D4466] mt-1.5 leading-relaxed">
                            {isRtl ? pkg.descriptionAr : pkg.description}
                          </p>
                        </div>

                        <div className="text-end shrink-0">
                          <span className="font-mono tabular-nums text-base font-black text-[#0A1230] block">
                            {pkg.priceEgp.toLocaleString()} <span className="text-xs font-normal text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
                          </span>
                          <span className="text-[10px] text-[#0B8A4E] block font-medium">
                            {isRtl ? 'دفع محمي' : 'Payment protected'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: BOOKING STRATEGY & FIRST SLOT */}
          {step === 'strategy_slot' && (
            <div className="space-y-4">
              {/* Order Confirmation Summary Box */}
              <div className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6582] block">
                  {isRtl ? 'ملخص حجز باقة التدريب' : 'BOOKING ORDER SUMMARY'}
                </span>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E4E7EF]">
                  <span className="text-[#3D4466]">{isRtl ? 'الكابتن المعتمد:' : 'Certified Coach:'}</span>
                  <span className="font-bold text-[#0A1230]">
                    {isRtl ? selectedInstructor?.nameAr : selectedInstructor?.name} ({selectedInstructor?.vehicleModel})
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#3D4466]">{isRtl ? 'باقة التدريب:' : 'Course Package:'}</span>
                  <span className="font-bold text-[#0A1230]">
                    {isRtl ? selectedPkg.titleAr : selectedPkg.title} ({selectedPkg.hours} {isRtl ? 'ساعة' : 'hrs'})
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#3D4466]">{isRtl ? 'المبلغ الإجمالي المستحق:' : 'Total to pay:'}</span>
                  <span className="font-mono tabular-nums text-sm font-extrabold text-[#0044FC]">
                    {selectedPkg.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                </div>

                <div className="pt-2 border-t border-[#E4E7EF] flex items-center gap-1.5 text-[11px] text-[#0B8A4E]">
                  <Lock className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                  <span>
                    {isRtl
                      ? 'لا يتم تحويل مقابل أي حصة للمدرب إلا بعد إنهائها بنجاح وتأكيد الموقع الجغرافي'
                      : 'The coach is paid lesson by lesson, after each lesson is completed'}
                  </span>
                </div>
              </div>

              {/* Booking Strategy Selector */}
              <div>
                <label className="block text-[#0A1230] font-semibold text-xs mb-2">
                  {isRtl ? 'طريقة جدولة حصص الباقة:' : 'Package Scheduling Strategy:'}
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setBookingStrategy('rolling_session')}
                    className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                      bookingStrategy === 'rolling_session'
                        ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/20'
                        : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                    }`}
                  >
                    <span className="font-bold text-[#0A1230] block">
                      {isRtl ? 'جدولة مرنة (حصة بحصة)' : 'Rolling Flexible'}
                    </span>
                    <span className="text-[10px] text-[#5F6582] block mt-1">
                      {isRtl ? 'احجز الحصة الأولى الآن وجدول باقي الحصص لاحقاً وفق جدولك' : 'Book kickoff now, pick future slots anytime'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBookingStrategy('lock_all_sessions')}
                    className={`p-3 rounded-2xl border text-start transition-all cursor-pointer ${
                      bookingStrategy === 'lock_all_sessions'
                        ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/20'
                        : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                    }`}
                  >
                    <span className="font-bold text-[#0A1230] block">
                      {isRtl ? 'مواعيد مثبتة مقدماً' : 'Locked Schedule'}
                    </span>
                    <span className="text-[10px] text-[#5F6582] block mt-1">
                      {isRtl ? 'تثبيت أيام وساعات أسبوعية مكررة حتى التخرج' : 'Lock recurring weekly slots until Moroor test'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Kickoff Slot Picker */}
              <div>
                <label className="block text-[#0A1230] font-semibold text-xs mb-2">
                  {isRtl ? 'اختر موعد الحصة التدريبية الافتتاحية:' : 'Select Kickoff Lesson Slot:'}
                </label>

                <div className="space-y-2">
                  {openSlots.length === 0 && (<p className="text-xs text-[#5F6582]">{isRtl ? 'لا توجد مواعيد متاحة هذا الأسبوع.' : 'No open times this week.'}</p>)}
                  {openSlots.map((slot, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedSlotIndex(idx)}
                      className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all cursor-pointer ${
                        selectedSlotIndex === idx
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC] font-bold'
                          : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#0A1230] hover:bg-[#F0F2F7]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>{slot.dateString}</span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{slot.timeSlot}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Bottom Actions */}
        <div className="pt-3 border-t border-[#E4E7EF] flex items-center justify-between gap-3 shrink-0">
          {step !== 'instructors' && (
            <button
              onClick={() => setStep(step === 'strategy_slot' ? 'packages' : 'instructors')}
              className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-semibold border border-[#E4E7EF] transition-colors cursor-pointer"
            >
              {isRtl ? 'رجوع' : 'Back'}
            </button>
          )}

          <div className="flex-1 flex justify-end">
            {step === 'instructors' && (
              <button
                disabled={!selectedInstructor}
                onClick={() => setStep('packages')}
                className={`min-h-[44px] py-2.5 px-5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer ${
                  selectedInstructor
                    ? 'bg-[#0044FC] hover:bg-[#0030B8] text-white shadow-md dm-press'
                    : 'bg-[#F0F2F7] text-[#5F6582] cursor-not-allowed'
                }`}
              >
                <span>{isRtl ? 'متابعة لاختيار الباقة' : 'Proceed to Packages'}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}

            {step === 'packages' && (
              <button
                onClick={() => setStep('strategy_slot')}
                className="min-h-[44px] py-2.5 px-5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 shadow-md dm-press cursor-pointer"
              >
                <span>{isRtl ? 'متابعة لتحديد الموعد' : 'Proceed to Schedule'}</span>
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            )}

            {step === 'strategy_slot' && (
              <button
                onClick={handleOpenBookingConfirmation}
                className="w-full sm:w-auto min-h-[44px] py-2.5 px-6 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md dm-press cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {isRtl
                    ? `مراجعة وتأكيد الحجز (${selectedPkg.priceEgp.toLocaleString()} ج.م)`
                    : `Review & Confirm (${selectedPkg.priceEgp.toLocaleString()} EGP)`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Instructor Reviews Modal */}
      {reviewsCoachForModal && (
        <InstructorReviewsModal
          isOpen={Boolean(reviewsCoachForModal)}
          onClose={() => setReviewsCoachForModal(null)}
          instructor={reviewsCoachForModal}
          isRtl={isRtl}
          canRate={bookedCoachIds.has(reviewsCoachForModal.id)}
          onOpenWriteReview={() => {
            setReviewsCoachForModal(null);
          }}
        />
      )}

      {/* Booking Confirmation Modal */}
      <BookingConfirmation
        isOpen={Boolean(confirmBookingState)}
        onClose={() => setConfirmBookingState(null)}
        instructor={confirmBookingState?.instructor || null}
        selectedDate={confirmBookingState?.date || ''}
        selectedTimeSlot={confirmBookingState?.timeSlot || ''}
        selectedShiftId={confirmBookingState?.shiftId}
        packages={activePackages}
        initialPackage={selectedPkg}
        initialStrategy={bookingStrategy}
        pickupArea={isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
        studentCoordinates={studentCoords}
        isRtl={isRtl}
        onConfirmBooking={({
          instructor,
          pkg,
          date,
          timeSlot,
          strategy,
          selectedPoint,
          pickupCoordinates,
        }) => {
          setConfirmBookingState(null);
          purchasePackagePass(
            instructor,
            pkg,
            strategy,
            { date, time: timeSlot },
            undefined,
            { selectedPoint, pickupCoordinates }
          );
          onClose();
        }}
      />
    </div>
  );
};
