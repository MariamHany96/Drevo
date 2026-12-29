import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Calendar,
  Car,
  ChevronRight,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { COURSE_PACKAGES } from '../../core/data/seedCatalog';
import type {
  CoursePackage,
  Instructor,
  PackageBookingStrategy,
  ShiftId,
  TransmissionType,
} from '../../core/types';
import {
  doesInstructorMatchGenderPolicy,
  type InstructorGenderFilter,
} from '../../core/booking/genderFilter';
import { doesInstructorCoverArea } from '../../core/booking/matchingAlgorithm';
import {
  calculatePackageSessionsCount,
  formatSessionDurationLabel,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { useStudentLocation } from '../../services/studentLocation';
import { Avatar } from '../../components/Avatar';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { InstructorCard, type InstructorCardSlotSelection } from '../student/InstructorCard';
import { NearbyInstructorsMapView } from '../student/NearbyInstructorsMapView';
import { InstructorReviewsModal } from './InstructorReviewsModal';
import { BookingConfirmation } from './BookingConfirmation';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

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

  const bookedCoachIds = useMemo(() => {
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

  const activePackages = useMemo(
    () =>
      (packages && packages.length > 0 ? packages : COURSE_PACKAGES)
        .filter((p) => p.active !== false)
        .slice()
        .sort((a, b) => a.priceEgp - b.priceEgp),
    [packages]
  );

  const [step, setStep] = useState<'instructors' | 'packages' | 'strategy_slot'>('instructors');
  const [transmissionFilter, setTransmissionFilter] = useState<TransmissionType | 'all'>(
    studentProfile.transmission || 'all'
  );
  const [coachGenderFilter, setCoachGenderFilter] = useState<InstructorGenderFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedInstructor, setSelectedInstructor] = useState<Instructor | null>(null);
  const [selectedPkg, setSelectedPkg] = useState<CoursePackage>(
    () => selectedPackage || activePackages[0] || COURSE_PACKAGES[0]
  );
  const [bookingStrategy, setBookingStrategy] =
    useState<PackageBookingStrategy>('rolling_session');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [reviewsCoachForModal, setReviewsCoachForModal] = useState<Instructor | null>(null);
  const [confirmBookingState, setConfirmBookingState] = useState<{
    instructor: Instructor;
    date: string;
    timeSlot: string;
    shiftId?: ShiftId;
  } | null>(null);


  // All verified active coaches (both Center Roster and independent) assigned to student's area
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
      if (
        transmissionFilter !== 'all' &&
        inst.transmission !== 'both' &&
        inst.transmission !== transmissionFilter
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName =
          inst.name.toLowerCase().includes(query) ||
          (inst.nameAr && inst.nameAr.toLowerCase().includes(query));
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
      setShowBookingSuccessToast(translate('common.ui_this_coach_has_no_open_times_this_week'));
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

  const safeTop = getTopSafeOffset() + 4;

  return (
    <Modal visible={true} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: safeTop }, rtlRow(isRtl)]}>
          <View style={styles.headerTextWrap}>
            <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
              <Text style={[styles.headerTitle, rtlText(isRtl)]} numberOfLines={1}>
                {step === 'instructors'
                  ? translate('common.ui_select_verified_instructor')
                  : step === 'packages'
                  ? translate('common.ui_select_driving_course_package')
                  : translate('common.ui_first_lesson_and_payment')}
              </Text>
              <ShieldCheck size={16} color={DREVO_COLORS.emeraldBright} />
            </View>
            <Text style={[styles.headerSubtitle, rtlText(isRtl)]}>
              {translate('common.ui_documents_reviewed_dual_pedal_cars_payment_prote')}
            </Text>
          </View>

          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={onClose}
            accessibilityLabel={translate('common.close')}
            style={styles.closeBtn}
          >
            <X size={20} color={DREVO_COLORS.inkMuted} />
          </TouchableOpacity>
        </View>

        {/* 3-Step Indicator Bar */}
        <View style={[styles.stepBar, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => setStep('instructors')}
            style={[styles.stepTab, rtlRow(isRtl)]}
          >
            <View
              style={[
                styles.stepDot,
                step === 'instructors' ? styles.stepDotActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.stepDotNum,
                  step === 'instructors' ? { color: '#FFFFFF' } : undefined,
                ]}
              >
                1
              </Text>
            </View>
            <Text
              style={[
                styles.stepLabel,
                step === 'instructors' ? styles.stepLabelActive : undefined,
              ]}
            >
              {translate('common.ui_1_instructor')}
            </Text>
          </TouchableOpacity>

          <ChevronRight size={14} color={DREVO_COLORS.borderStrong} style={rtlFlip(isRtl)} />

          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => {
              if (selectedInstructor) setStep('packages');
            }}
            style={[styles.stepTab, rtlRow(isRtl)]}
          >
            <View
              style={[
                styles.stepDot,
                step === 'packages' ? styles.stepDotActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.stepDotNum,
                  step === 'packages' ? { color: '#FFFFFF' } : undefined,
                ]}
              >
                2
              </Text>
            </View>
            <Text
              style={[
                styles.stepLabel,
                step === 'packages' ? styles.stepLabelActive : undefined,
              ]}
            >
              {translate('common.ui_2_package')}
            </Text>
          </TouchableOpacity>

          <ChevronRight size={14} color={DREVO_COLORS.borderStrong} style={rtlFlip(isRtl)} />

          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={() => {
              if (selectedInstructor) setStep('strategy_slot');
            }}
            style={[styles.stepTab, rtlRow(isRtl)]}
          >
            <View
              style={[
                styles.stepDot,
                step === 'strategy_slot' ? styles.stepDotActive : undefined,
              ]}
            >
              <Text
                style={[
                  styles.stepDotNum,
                  step === 'strategy_slot' ? { color: '#FFFFFF' } : undefined,
                ]}
              >
                3
              </Text>
            </View>
            <Text
              style={[
                styles.stepLabel,
                step === 'strategy_slot' ? styles.stepLabelActive : undefined,
              ]}
            >
              {translate('common.ui_3_slot_pay')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Scrollable Body */}
        {step === 'instructors' && viewMode === 'map' ? (
          <View style={styles.mapContainer}>
            <View style={styles.toolbarWrap}>
              {/* Compact toolbar so user can switch back to List */}
              <View style={[styles.filterRow, rtlRow(isRtl)]}>
                <View style={[styles.areaBadge, rtlRow(isRtl)]}>
                  <MapPin size={14} color={DREVO_COLORS.cobalt} />
                  <Text style={styles.areaBadgeText}>
                    {isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
                  </Text>
                </View>

                <View style={[styles.viewSwitcher, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setViewMode('list')}
                    style={styles.switchBtn}
                  >
                    <Text style={styles.switchBtnText}>{translate('common.ui_list')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setViewMode('map')}
                    style={[styles.switchBtn, styles.switchBtnActive, rtlRow(isRtl)]}
                  >
                    <Navigation size={12} color={DREVO_COLORS.cobalt} />
                    <Text style={[styles.switchBtnText, styles.switchBtnTextActive]}>
                      {translate('common.ui_map')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.mapCardBox}>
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
            </View>
          </View>
        ) : (
          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {/* STEP 1: INSTRUCTORS ROSTER */}
            {step === 'instructors' && (
              <View style={styles.stepSection}>
                {/* Search Input */}
                <View style={[styles.searchBox, rtlRow(isRtl)]}>
                  <Search size={16} color={DREVO_COLORS.inkMuted} />
                  <TextInput
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder={
                      translate('common.ui_search_by_name_car_model_or_area')
                    }
                    placeholderTextColor={DREVO_COLORS.inkMuted}
                    style={[styles.searchInput, rtlText(isRtl)]}
                  />
                  {searchQuery.length > 0 && (
                    <TouchableOpacity accessibilityRole="button" onPress={() => setSearchQuery('')}>
                      <X size={14} color={DREVO_COLORS.inkMuted} />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Filter Toolbar */}
                <View style={[styles.filterRow, rtlRow(isRtl)]}>
                  <View style={[styles.gearRow, rtlRow(isRtl)]}>
                    <Text style={styles.gearLabel}>{translate('common.ui_gear_2')}</Text>
                    {(['all', 'automatic', 'manual'] as const).map((trans) => {
                      const active = transmissionFilter === trans;
                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={trans}
                          activeOpacity={0.85}
                          onPress={() => setTransmissionFilter(trans)}
                          style={[styles.filterPill, active ? styles.filterPillActive : undefined]}
                        >
                          <Text
                            style={[
                              styles.filterPillText,
                              active ? styles.filterPillTextActive : undefined,
                            ]}
                          >
                            {trans === 'all'
                              ? translate('common.ui_all')
                              : trans === 'automatic'
                              ? translate('common.ui_auto')
                              : translate('common.ui_manual_2')}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  <View style={[styles.areaBadge, rtlRow(isRtl)]}>
                    <MapPin size={14} color={DREVO_COLORS.cobalt} />
                    <Text style={styles.areaBadgeText} numberOfLines={1}>
                      {isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area}
                    </Text>
                  </View>

                  <View style={[styles.viewSwitcher, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setViewMode('list')}
                      style={[
                        styles.switchBtn,
                        viewMode === 'list' ? styles.switchBtnActive : undefined,
                      ]}
                    >
                      <Text
                        style={[
                          styles.switchBtnText,
                          viewMode === 'list' ? styles.switchBtnTextActive : undefined,
                        ]}
                      >
                        {translate('common.ui_list')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setViewMode('map')}
                      style={[styles.switchBtn, rtlRow(isRtl)]}
                    >
                      <Navigation size={12} color={DREVO_COLORS.inkMuted} />
                      <Text style={styles.switchBtnText}>{translate('common.ui_map')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Gender Filter Row */}
                <View style={[styles.genderFilterRow, rtlRow(isRtl)]}>
                  <Text style={styles.gearLabel}>{translate('common.ui_coach_3')}</Text>
                  {(
                    [
                      { id: 'all', en: 'All', ar: 'الكل' },
                      { id: 'female', en: 'Female Only', ar: 'مدربات فقط' },
                      { id: 'male', en: 'Male Only', ar: 'مدربون فقط' },
                    ] as Array<{ id: InstructorGenderFilter; en: string; ar: string }>
                  ).map((gOpt) => {
                    const active = coachGenderFilter === gOpt.id;
                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={gOpt.id}
                        activeOpacity={0.85}
                        onPress={() => setCoachGenderFilter(gOpt.id)}
                        style={[styles.filterPill, active ? styles.filterPillActive : undefined]}
                      >
                        <Text
                          style={[
                            styles.filterPillText,
                            active ? styles.filterPillTextActive : undefined,
                          ]}
                        >
                          {isRtl ? gOpt.ar : gOpt.en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Instructor List */}
                {filteredInstructors.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <View style={styles.emptyIconBox}>
                      <Car size={24} color={DREVO_COLORS.cobalt} />
                    </View>
                    <Text style={styles.emptyTitle}>
                      {translate('common.ui_no_instructors_match_your_current_filters')}
                    </Text>
                    <Text style={styles.emptyDesc}>
                      {translate('common.ui_try_widening_your_area_or_gear_type_selection')}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.cardsStack}>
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
                  </View>
                )}
              </View>
            )}

            {/* STEP 2: PACKAGES SELECTION */}
            {step === 'packages' && (
              <View style={styles.stepSection}>
                <View style={[styles.selectedCoachBar, rtlRow(isRtl)]}>
                  <View style={[styles.selectedCoachLeft, rtlRow(isRtl)]}>
                    <Avatar
                      src={selectedInstructor?.avatar}
                      name={
                        isRtl
                          ? selectedInstructor?.nameAr || selectedInstructor?.name || 'Coach'
                          : selectedInstructor?.name || 'Coach'
                      }
                      size="xs"
                      ring
                    />
                    <View style={styles.selectedCoachMeta}>
                      <Text style={[styles.selectedCoachName, rtlText(isRtl)]}>
                        {isRtl ? selectedInstructor?.nameAr : selectedInstructor?.name}
                      </Text>
                      <Text
                        style={[
                          styles.selectedCoachSub,
                          rtlText(isRtl),
                          { fontVariant: ['tabular-nums'] as const },
                        ]}
                      >
                        {selectedInstructor?.vehicleModel} ·{' '}
                        {selectedPkg.priceEgp.toLocaleString()} {translate('common.ui_egp_pkg')}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity accessibilityRole="button" onPress={() => setStep('instructors')}>
                    <Text style={styles.changeCoachLink}>
                      {translate('common.ui_change_coach')}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.cardsStack}>
                  {activePackages.map((pkg) => {
                    const isSelected = selectedPkg.id === pkg.id;
                    const discLessons = calculatePackageSessionsCount(
                      pkg.hours,
                      selectedInstructorDuration
                    );
                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={pkg.id}
                        activeOpacity={0.88}
                        onPress={() => setSelectedPkg(pkg)}
                        style={[styles.pkgCard, isSelected ? styles.pkgCardSelected : undefined]}
                      >
                        <View style={[styles.pkgRow, rtlRow(isRtl)]}>
                          <View style={styles.pkgLeft}>
                            <View style={[styles.pkgTitleRow, rtlRow(isRtl)]}>
                              <Text style={[styles.pkgTitle, rtlText(isRtl)]}>
                                {isRtl ? pkg.titleAr : pkg.title}
                              </Text>
                              {pkg.isRecommended && (
                                <View style={styles.popularBadge}>
                                  <Text style={styles.popularBadgeText}>
                                    {translate('common.ui_popular')}
                                  </Text>
                                </View>
                              )}
                            </View>
                            <Text
                              style={[
                                styles.pkgHrs,
                                rtlText(isRtl),
                                { fontVariant: ['tabular-nums'] as const },
                              ]}
                            >
                              {pkg.hours} {translate('common.ui_practical_hours')} (
                              {discLessons} {translate('common.ui_sessions')} ·{' '}
                              {formatSessionDurationLabel(selectedInstructorDuration, isRtl, true)})
                            </Text>
                            <Text style={[styles.pkgDesc, rtlText(isRtl)]}>
                              {isRtl ? pkg.descriptionAr : pkg.description}
                            </Text>
                          </View>

                          <View style={styles.pkgRight}>
                            <Text
                              style={[
                                styles.pkgPrice,
                                { fontVariant: ['tabular-nums'] as const },
                              ]}
                            >
                              {pkg.priceEgp.toLocaleString()}{' '}
                              <Text style={styles.pkgCurr}>{translate('common.ui_egp')}</Text>
                            </Text>
                            <Text style={styles.pkgEscrow}>
                              {translate('common.ui_payment_protected')}
                            </Text>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* STEP 3: BOOKING STRATEGY & FIRST SLOT */}
            {step === 'strategy_slot' && (
              <View style={styles.stepSection}>
                <View style={styles.summaryBox}>
                  <Text style={[styles.summaryEyebrow, rtlText(isRtl)]}>
                    {translate('common.ui_booking_order_summary')}
                  </Text>

                  <View style={[styles.summaryRowBorder, rtlRow(isRtl)]}>
                    <Text style={styles.summaryKey}>
                      {translate('common.ui_certified_coach')}
                    </Text>
                    <Text style={styles.summaryVal}>
                      {isRtl ? selectedInstructor?.nameAr : selectedInstructor?.name} (
                      {selectedInstructor?.vehicleModel})
                    </Text>
                  </View>

                  <View style={[styles.summaryRow, rtlRow(isRtl)]}>
                    <Text style={styles.summaryKey}>
                      {translate('common.ui_course_package_2')}
                    </Text>
                    <Text style={styles.summaryVal}>
                      {isRtl ? selectedPkg.titleAr : selectedPkg.title} ({selectedPkg.hours}{' '}
                      {translate('common.ui_hrs_2')})
                    </Text>
                  </View>

                  <View style={[styles.summaryRow, rtlRow(isRtl)]}>
                    <Text style={styles.summaryKey}>
                      {translate('common.ui_total_to_pay')}
                    </Text>
                    <Text
                      style={[
                        styles.summaryTotalVal,
                        { fontVariant: ['tabular-nums'] as const },
                      ]}
                    >
                      {selectedPkg.priceEgp.toLocaleString()} {translate('common.ui_egp')}
                    </Text>
                  </View>

                  <View style={[styles.escrowGuaranteeRow, rtlRow(isRtl)]}>
                    <Lock size={14} color={DREVO_COLORS.emeraldBright} />
                    <Text style={[styles.escrowGuaranteeText, rtlText(isRtl)]}>
                      {translate('common.ui_the_coach_is_paid_lesson_by_lesson_after_each_le')}
                    </Text>
                  </View>
                </View>

                {/* Booking Strategy Selector */}
                <View style={styles.strategyBlock}>
                  <Text style={[styles.blockLabel, rtlText(isRtl)]}>
                    {translate('common.ui_package_scheduling_strategy')}
                  </Text>
                  <View style={[styles.twoColRow, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setBookingStrategy('rolling_session')}
                      style={[
                        styles.strategyCard,
                        bookingStrategy === 'rolling_session'
                          ? styles.strategyCardActive
                          : undefined,
                      ]}
                    >
                      <Text style={[styles.strategyTitle, rtlText(isRtl)]}>
                        {translate('common.ui_rolling_flexible')}
                      </Text>
                      <Text style={[styles.strategySub, rtlText(isRtl)]}>
                        {translate('common.ui_book_kickoff_now_pick_future_slots_anytime')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => setBookingStrategy('lock_all_sessions')}
                      style={[
                        styles.strategyCard,
                        bookingStrategy === 'lock_all_sessions'
                          ? styles.strategyCardActive
                          : undefined,
                      ]}
                    >
                      <Text style={[styles.strategyTitle, rtlText(isRtl)]}>
                        {translate('common.ui_locked_schedule')}
                      </Text>
                      <Text style={[styles.strategySub, rtlText(isRtl)]}>
                        {translate('common.ui_lock_recurring_weekly_slots_until_moroor_test')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Kickoff Slot Picker */}
                <View style={styles.strategyBlock}>
                  <Text style={[styles.blockLabel, rtlText(isRtl)]}>
                    {translate('common.ui_select_kickoff_lesson_slot')}
                  </Text>
                  <View style={styles.slotsList}>
                    {openSlots.length === 0 && (<Text style={{ fontSize: 12, color: DREVO_COLORS.muted }}>{translate('common.ui_no_open_times_this_week')}</Text>)}
                  {openSlots.map((slot, idx) => {
                      const active = selectedSlotIndex === idx;
                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={idx}
                          activeOpacity={0.85}
                          onPress={() => setSelectedSlotIndex(idx)}
                          style={[
                            styles.slotRow,
                            rtlRow(isRtl),
                            active ? styles.slotRowActive : undefined,
                          ]}
                        >
                          <View style={[styles.slotDateRow, rtlRow(isRtl)]}>
                            <Calendar
                              size={16}
                              color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.ink}
                            />
                            <Text
                              style={[
                                styles.slotDateText,
                                active ? { color: DREVO_COLORS.cobalt, fontWeight: '700' } : undefined,
                              ]}
                            >
                              {slot.dateString}
                            </Text>
                          </View>

                          <View style={[styles.slotTimeRow, rtlRow(isRtl)]}>
                            <Clock
                              size={14}
                              color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkSecondary}
                            />
                            <Text
                              style={[
                                styles.slotTimeText,
                                { fontVariant: ['tabular-nums'] as const },
                                active ? { color: DREVO_COLORS.cobalt, fontWeight: '700' } : undefined,
                              ]}
                            >
                              {slot.timeSlot}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>
            )}
          </ScrollView>
        )}

        {/* Modal Bottom Actions */}
        <View style={[styles.bottomBar, rtlRow(isRtl)]}>
          {step !== 'instructors' && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setStep(step === 'strategy_slot' ? 'packages' : 'instructors')}
              style={styles.backBtn}
            >
              <Text style={styles.backBtnText}>{translate('common.back')}</Text>
            </TouchableOpacity>
          )}

          <View style={[styles.nextWrap, isRtl ? { alignItems: 'flex-start' } : { alignItems: 'flex-end' }]}>
            {step === 'instructors' && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                disabled={!selectedInstructor}
                onPress={() => setStep('packages')}
                style={[
                  styles.primaryFooterBtn,
                  rtlRow(isRtl),
                  !selectedInstructor ? styles.primaryFooterBtnDisabled : DREVO_SHADOWS.button,
                ]}
              >
                <Text
                  style={[
                    styles.primaryFooterBtnText,
                    !selectedInstructor ? { color: DREVO_COLORS.inkMuted } : undefined,
                  ]}
                >
                  {translate('common.ui_proceed_to_packages')}
                </Text>
                <ChevronRight
                  size={16}
                  color={selectedInstructor ? '#FFFFFF' : DREVO_COLORS.inkMuted}
                  style={rtlFlip(isRtl)}
                />
              </TouchableOpacity>
            )}

            {step === 'packages' && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setStep('strategy_slot')}
                style={[styles.primaryFooterBtn, DREVO_SHADOWS.button, rtlRow(isRtl)]}
              >
                <Text style={styles.primaryFooterBtnText}>
                  {translate('common.ui_proceed_to_schedule')}
                </Text>
                <ChevronRight size={16} color="#FFFFFF" style={rtlFlip(isRtl)} />
              </TouchableOpacity>
            )}

            {step === 'strategy_slot' && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={handleOpenBookingConfirmation}
                style={[
                  styles.primaryFooterBtn,
                  DREVO_SHADOWS.button,
                  rtlRow(isRtl),
                  { width: '100%' },
                ]}
              >
                <CreditCard size={16} color="#FFFFFF" />
                <Text style={[styles.primaryFooterBtnText, { fontVariant: ['tabular-nums'] as const }]}>
                  {translate('common.ui_review_confirm_value0_egp', { value0: String(selectedPkg.priceEgp.toLocaleString()) })}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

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
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  headerSubtitle: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: DREVO_COLORS.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBar: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  stepTab: {
    alignItems: 'center',
    gap: 6,
  },
  stepDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.well,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  stepDotNum: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.inkMuted,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  stepLabelActive: {
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  bodyScroll: {
    flex: 1,
  },
  bodyContent: {
    padding: 16,
    paddingBottom: 32,
  },
  mapContainer: {
    flex: 1,
    padding: 14,
    gap: 10,
  },
  toolbarWrap: {
    gap: 8,
  },
  mapCardBox: {
    flex: 1,
    borderRadius: DREVO_RADII.card,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    overflow: 'hidden',
    backgroundColor: DREVO_COLORS.canvas,
  },
  stepSection: {
    gap: 12,
  },
  searchBox: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 44,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: DREVO_COLORS.ink,
    paddingVertical: 6,
  },
  filterRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  gearRow: {
    alignItems: 'center',
    gap: 4,
  },
  gearLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.well,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterPillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  filterPillTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  areaBadge: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.well,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  areaBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  viewSwitcher: {
    alignItems: 'center',
    gap: 4,
    padding: 3,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.well,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  switchBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    gap: 4,
  },
  switchBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  switchBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  switchBtnTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  genderFilterRow: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 2,
  },
  malePolicyHint: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  emptyBox: {
    padding: 28,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  cardsStack: {
    gap: 12,
  },
  selectedCoachBar: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedCoachLeft: {
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  selectedCoachMeta: {
    flex: 1,
    minWidth: 0,
  },
  selectedCoachName: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  selectedCoachSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  changeCoachLink: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  pkgCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  pkgCardSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pkgRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  pkgLeft: {
    flex: 1,
    minWidth: 0,
  },
  pkgTitleRow: {
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  pkgTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  popularBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  popularBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pkgHrs: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    marginTop: 3,
  },
  pkgDesc: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 18,
    marginTop: 6,
  },
  pkgRight: {
    alignItems: 'flex-end',
  },
  pkgPrice: {
    fontSize: 16,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
  },
  pkgCurr: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  pkgEscrow: {
    fontSize: 10,
    fontWeight: '600',
    color: DREVO_COLORS.emeraldBright,
    marginTop: 2,
  },
  summaryBox: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  summaryEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: DREVO_COLORS.inkMuted,
  },
  summaryRowBorder: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 8,
  },
  summaryRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryKey: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
  summaryVal: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
    textAlign: 'right',
  },
  summaryTotalVal: {
    fontSize: 14,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
  },
  escrowGuaranteeRow: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  escrowGuaranteeText: {
    fontSize: 11,
    color: DREVO_COLORS.emeraldBright,
    fontWeight: '600',
    flex: 1,
  },
  strategyBlock: {
    gap: 8,
  },
  blockLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  twoColRow: {
    gap: 8,
  },
  strategyCard: {
    flex: 1,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    gap: 4,
  },
  strategyCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  strategyTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  strategySub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    lineHeight: 14,
  },
  slotsList: {
    gap: 8,
  },
  slotRow: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  slotRowActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  slotDateRow: {
    alignItems: 'center',
    gap: 8,
  },
  slotDateText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  slotTimeRow: {
    alignItems: 'center',
    gap: 6,
  },
  slotTimeText: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
  bottomBar: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.well,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  nextWrap: {
    flex: 1,
  },
  primaryFooterBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryFooterBtnDisabled: {
    backgroundColor: DREVO_COLORS.well,
  },
  primaryFooterBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
