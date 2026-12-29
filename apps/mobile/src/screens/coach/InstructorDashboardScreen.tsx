import { INITIAL_SKILLS } from '../../core/data/seedCatalog';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Award,
  Bell,
  Building2,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  FileCheck,
  Film,
  MapPin,
  MessageSquare,
  Moon,
  PlusCircle,
  Power,
  Save,
  ShieldCheck,
  Star,
  Sun,
  Sunset,
  Trash2,
  Upload,
  User,
  XCircle,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { useMobileNavigation } from '../../navigation/MobileNavigationContext';
import { ApiService } from '../../core/api/apiService';
import { REJECTION_REASONS_POLICY } from '../../core/data/seedCatalog';
import {
  COVER_PHOTO,
  DREVO_ASSETS,
  resolveImageSource,
} from '../../assets/drevoAssets';
import type {
  CenterBookingRequest,
  CenterDriverWorkingHour,
  CenterPoint,
  PartnerNotification,
  ReschedulePromptNotification,
  ShiftId,
} from '../../core/types';
import {
  ORDERED_WEEK_DAYS,
  SHIFT_DEFINITIONS,
  buildAvailableSlotsFromWorkingHours,
  buildWorkingHoursFromDayShifts,
  inferShiftsFromWorkingHour,
} from '../../core/booking/shiftSchedule';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '../../core/booking/areaMatcher';
import {
  SESSION_DURATION_PRESETS,
  formatSessionDurationLabel,
  normalizeSessionDurationMinutes,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import {
  validateEgyptCoordinates,
  validateSafeText,
  validateVehicleModel,
} from '../../core/validation/egyptianValidation';
import {
  Avatar,
  CobaltWaveHeader,
  DrevoButton,
  DrevoLogo,
  DrevoModal,
  LocationPointsEditor,
  TextInputField,
} from '../../components';
import { NotificationsSheet } from '../notifications/NotificationsSheet';
import {
  BookingMeetingPointChatModal,
  InstructorReviewsModal,
} from '../modals';
import { InstructorMediaSlider } from '../student';
import { EarningsPayoutsDashboard } from './EarningsPayoutsDashboard';
import { ReschedulePromptModal } from './ReschedulePromptModal';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

type CoachTab = 'requests' | 'schedule' | 'grading' | 'wallet' | 'media' | 'credentials';

export const InstructorDashboardScreen: React.FC = () => {
  const {
    instructorProfile,
    setInstructorProfile,
    instructors,
    instructorEarnings,
    activeSession,
    confirmSessionByCoach,
    completeCurrentSession,
    setLessonStatus,
    rejectOrCancelSession,
    language,
    setShowBookingSuccessToast,
    refreshAllDataFromDb,
    rescheduleNotifications,
    activeReschedulePrompt,
    dismissReschedulePrompt,
    startInstructorOnboarding,
    partnerNotifications,
  } = useApp();

  const { setShowAccountSheet } = useMobileNavigation();
  const isRtl = language === 'ar';
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [centerAssignments, setCenterAssignments] = useState<CenterBookingRequest[]>([]);
  const [openBroadcastRequests, setOpenBroadcastRequests] = useState<CenterBookingRequest[]>([]);
  const [respondingOpenReqId, setRespondingOpenReqId] = useState<string | null>(null);
  const [centerDriverNotifications, setCenterDriverNotifications] = useState<PartnerNotification[]>([]);
  const [nextSlotRequests, setNextSlotRequests] = useState<any[]>([]);
  const [respondingNextSlotKey, setRespondingNextSlotKey] = useState<string | null>(null);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  const isCenterDriver = instructorProfile.providerType === 'center_driver';

  const loadTrainerDirectoryAndAssignments = async () => {
    if (instructorProfile.id) {
      const nextReqs = await ApiService.getNextSlotRequests({ instructorId: instructorProfile.id });
      if (Array.isArray(nextReqs)) setNextSlotRequests(nextReqs);
    } else {
      setNextSlotRequests([]);
    }
    if (instructorProfile.id && instructorProfile.providerType === 'center_driver') {
      setOpenBroadcastRequests([]);
      setLoadingAssignments(true);
      try {
        const [assg, notifs] = await Promise.all([
          ApiService.getDriverCenterAssignments(instructorProfile.id),
          ApiService.getPartnerNotifications('center_driver', instructorProfile.id),
        ]);
        setCenterAssignments(assg?.assignedRequests || []);
        if (Array.isArray(notifs)) setCenterDriverNotifications(notifs);
      } finally {
        setLoadingAssignments(false);
      }
    } else if (instructorProfile.id) {
      setCenterAssignments([]);
      try {
        const [openReqs, notifs] = await Promise.all([
          ApiService.getDriverOpenRequests(instructorProfile.id),
          ApiService.getPartnerNotifications('independent_driver', instructorProfile.id),
        ]);
        setOpenBroadcastRequests(Array.isArray(openReqs) ? openReqs : []);
        if (Array.isArray(notifs)) setCenterDriverNotifications(notifs);
      } catch {
        setOpenBroadcastRequests([]);
      }
    } else {
      setCenterAssignments([]);
      setOpenBroadcastRequests([]);
      setCenterDriverNotifications([]);
    }
  };

  useEffect(() => {
    void loadTrainerDirectoryAndAssignments();
  }, [instructorProfile.id, instructorProfile.providerType, instructors.length]);

  const handleRespondOpenBroadcastRequest = async (
    req: CenterBookingRequest,
    action: 'accept' | 'decline'
  ) => {
    if (!instructorProfile.id) return;
    setRespondingOpenReqId(req.id);
    try {
      const res = await ApiService.respondDriverOpenRequest(req.id, {
        driverId: instructorProfile.id,
        action,
      });
      if (res.success) {
        await Promise.all([loadTrainerDirectoryAndAssignments(), refreshAllDataFromDb()]);
        setShowBookingSuccessToast(
          action === 'accept'
            ? translate('common.ui_accepted_request_from_value0_your_profile_slots', { value0: String(req.studentName) })
            : translate('common.ui_declined_request_from_value0', { value0: String(req.studentName) })
        );
      } else {
        setShowBookingSuccessToast(
          (isRtl ? res.errorAr || res.error : res.error) ||
            translate('common.ui_action_failed')
        );
      }
    } finally {
      setRespondingOpenReqId(null);
    }
  };

  const handleRespondNextSlot = async (item: any, action: 'confirm' | 'decline') => {
    const key = `${item.packagePassId}-${item.sessionNumber}`;
    setRespondingNextSlotKey(key);
    try {
      const res = await ApiService.respondNextLessonSlot({
        packagePassId: item.packagePassId,
        sessionNumber: Number(item.sessionNumber),
        instructorId: instructorProfile.id,
        action,
      });
      if (res.success) {
        await Promise.all([loadTrainerDirectoryAndAssignments(), refreshAllDataFromDb()]);
        setShowBookingSuccessToast(
          action === 'confirm'
            ? translate('common.ui_confirmed_lesson_value0_value1_value2', { value0: String(item.sessionNumber), value1: String(item.date), value2: String(item.timeSlot) })
            : translate('common.ui_declined_lesson_value0_student_notified_to_pick', { value0: String(item.sessionNumber) })
        );
      } else {
        setShowBookingSuccessToast(res.error || 'Failed to respond to slot request.');
      }
    } finally {
      setRespondingNextSlotKey(null);
    }
  };

  const [selectedPromptForModal, setSelectedPromptForModal] =
    useState<ReschedulePromptNotification | null>(null);
  /** Students can book a coach only after the documents are approved. Working hours are set in the Schedule tab. */
  const isBookable = instructorProfile.status === 'active';
  const [showNotificationsOverlay, setShowNotificationsOverlay] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<CoachTab>('requests');
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [chatAssignment, setChatAssignment] = useState<CenterBookingRequest | null>(null);
  const [showReviewsModal, setShowReviewsModal] = useState<boolean>(false);

  // Add Media Modal
  const [showAddMediaModal, setShowAddMediaModal] = useState<boolean>(false);
  const [newMediaType, setNewMediaType] = useState<'reel' | 'photo'>('reel');
  const [newReelTitle, setNewReelTitle] = useState<string>('');
  const [newReelTopic, setNewReelTopic] = useState<string>('Parallel Parking');
  const [newReelDuration, setNewReelDuration] = useState<string>('0:45');
  const [newMediaUrl, setNewMediaUrl] = useState<string>('');
  const [savingMedia, setSavingMedia] = useState<boolean>(false);

  // Edit Profile Modal
  const [showEditProfileModal, setShowEditProfileModal] = useState<boolean>(false);
  const [savingProfileEdit, setSavingProfileEdit] = useState<boolean>(false);
  const [profileEditError, setProfileEditError] = useState<string | null>(null);
  const [profileEditForm, setProfileEditForm] = useState({
    avatar: instructorProfile.avatar || '',
    locationArea: resolveAreaBilingualLabels(
      instructorProfile.locationArea || instructorProfile.locationAreaAr
    ).en,
    vehicleModel: instructorProfile.vehicleModel || '',
    bio: instructorProfile.bio || '',
    bioAr: instructorProfile.bioAr || '',
    address: instructorProfile.address || '',
    coordinates:
      instructorProfile.coordinates ||
      (typeof instructorProfile.lat === 'number' && typeof instructorProfile.lng === 'number'
        ? { lat: instructorProfile.lat, lng: instructorProfile.lng }
        : undefined),
    points: Array.isArray(instructorProfile.points)
      ? instructorProfile.points
      : ([] as CenterPoint[]),
    sessionDurationMinutes: resolveSessionDurationMinutes(instructorProfile),
  });

  // Schedule
  const deriveDayShiftsFromProfile = (hours?: CenterDriverWorkingHour[]) =>
    ORDERED_WEEK_DAYS.map((wd) => {
      const existing = (hours || []).find(
        (h) => String(h.day || '').toLowerCase() === wd.dayEn.toLowerCase()
      );
      if (existing) {
        const shifts = inferShiftsFromWorkingHour(existing);
        return {
          dayEn: wd.dayEn,
          dayAr: wd.dayAr,
          enabled: Boolean(existing.enabled) && shifts.length > 0,
          shifts: (shifts.length > 0 ? shifts : ['morning']) as ShiftId[],
        };
      }
      const isFriday = wd.dayEn === 'Friday';
      return {
        dayEn: wd.dayEn,
        dayAr: wd.dayAr,
        enabled: !isFriday,
        shifts: (isFriday ? [] : ['morning', 'evening']) as ShiftId[],
      };
    });

  const [dayShiftSchedule, setDayShiftSchedule] = useState<
    Array<{ dayEn: string; dayAr: string; enabled: boolean; shifts: ShiftId[] }>
  >(() => deriveDayShiftsFromProfile(instructorProfile.workingHours));
  const [selectedDurationMinutes, setSelectedDurationMinutes] = useState<number>(() =>
    resolveSessionDurationMinutes(instructorProfile)
  );
  const [savingSchedule, setSavingSchedule] = useState<boolean>(false);

  useEffect(() => {
    setDayShiftSchedule(deriveDayShiftsFromProfile(instructorProfile.workingHours));
    setSelectedDurationMinutes(resolveSessionDurationMinutes(instructorProfile));
  }, [instructorProfile.id, instructorProfile.workingHours, instructorProfile.sessionDurationMinutes]);

  // Resubmit docs & Rejection
  const [showResubmitModal, setShowResubmitModal] = useState<boolean>(false);
  const [resubmitFileName, setResubmitFileName] = useState<string>('');
  const [resubmitNote, setResubmitNote] = useState<string>('');
  const [isResubmitting, setIsResubmitting] = useState<boolean>(false);

  const [showRejectionModal, setShowRejectionModal] = useState<boolean>(false);
  const [selectedReasonId, setSelectedReasonId] = useState<string>('unexcused_conflict');
  const [customReasonNote, setCustomReasonNote] = useState<string>('');

  // Grading rubric
  const [gradingRubric, setGradingRubric] = useState<Record<string, number>>({});
  const [instructorFeedbackNotes, setInstructorFeedbackNotes] = useState('');
  useEffect(() => {
    setGradingRubric({});
    setInstructorFeedbackNotes('');
  }, [activeSession?.id]);


  const unreadDriverNotifsCount = useMemo(() => {
    const merged = [...partnerNotifications, ...centerDriverNotifications];
    const seen = new Set<string>();
    let count = 0;
    for (const n of merged) {
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      if (
        (n.recipientRole === 'independent_driver' || n.recipientRole === 'center_driver') &&
        !n.isRead
      ) {
        count += 1;
      }
    }
    return count;
  }, [partnerNotifications, centerDriverNotifications]);

  const unreadChatCount = useMemo(
    () =>
      partnerNotifications.filter(
        (n) =>
          !n.isRead &&
          n.eventType === 'chat_message' &&
          (n.recipientId === instructorProfile.id ||
            n.recipientRole === 'independent_driver' ||
            n.recipientRole === 'center_driver')
      ).length,
    [partnerNotifications, instructorProfile.id]
  );

  const toggleDayEnabled = (dayEn: string) => {
    setDayShiftSchedule((prev) =>
      prev.map((item) => {
        if (item.dayEn !== dayEn) return item;
        const nextEnabled = !item.enabled;
        return {
          ...item,
          enabled: nextEnabled,
          shifts: nextEnabled && item.shifts.length === 0 ? ['morning'] : item.shifts,
        };
      })
    );
  };

  const toggleShiftForDay = (dayEn: string, shiftId: ShiftId) => {
    setDayShiftSchedule((prev) =>
      prev.map((item) => {
        if (item.dayEn !== dayEn) return item;
        const hasShift = item.shifts.includes(shiftId);
        const nextShifts = hasShift
          ? item.shifts.filter((s) => s !== shiftId)
          : [...item.shifts, shiftId];
        return {
          ...item,
          enabled: nextShifts.length > 0,
          shifts: nextShifts,
        };
      })
    );
  };

  const handleSaveScheduleToDb = async () => {
    if (!instructorProfile.id) return;
    setSavingSchedule(true);
    try {
      const durMinutes = normalizeSessionDurationMinutes(selectedDurationMinutes, 120);
      const workingHours = buildWorkingHoursFromDayShifts(dayShiftSchedule);
      const generatedSlots = buildAvailableSlotsFromWorkingHours(
        instructorProfile.id,
        workingHours,
        10,
        durMinutes
      );
      const preservedBooked = (instructorProfile.availableSlots || []).filter((s) => s.isBooked);
      const mergedSlots = [
        ...preservedBooked,
        ...generatedSlots.filter(
          (g) => !preservedBooked.some((b) => b.dateString === g.dateString && b.timeSlot === g.timeSlot)
        ),
      ];
      const res = await ApiService.updateInstructorSchedule(instructorProfile.id, {
        workingHours,
        availableSlots: mergedSlots,
        sessionDurationMinutes: durMinutes,
      });
      if (res.success) {
        setInstructorProfile((prev) => ({
          ...prev,
          workingHours,
          availableSlots: mergedSlots,
          sessionDurationMinutes: durMinutes,
        }));
        await refreshAllDataFromDb();
        setShowBookingSuccessToast(
          translate('common.ui_weekly_shift_availability_saved_synced_for_stude')
        );
      } else {
        setShowBookingSuccessToast(
          translate('common.ui_could_not_save_schedule_please_try_again')
        );
      }
    } finally {
      setSavingSchedule(false);
    }
  };

  const openEditProfileModal = () => {
    setProfileEditError(null);
    setProfileEditForm({
      avatar: instructorProfile.avatar || '',
      locationArea: resolveAreaBilingualLabels(
        instructorProfile.locationArea || instructorProfile.locationAreaAr
      ).en,
      vehicleModel: instructorProfile.vehicleModel || '',
      bio: instructorProfile.bio || '',
      bioAr: instructorProfile.bioAr || '',
      address: instructorProfile.address || '',
      coordinates:
        instructorProfile.coordinates ||
        (typeof instructorProfile.lat === 'number' && typeof instructorProfile.lng === 'number'
          ? { lat: instructorProfile.lat, lng: instructorProfile.lng }
          : undefined),
      points: Array.isArray(instructorProfile.points) ? instructorProfile.points : [],
      sessionDurationMinutes: resolveSessionDurationMinutes(instructorProfile),
    });
    setShowEditProfileModal(true);
  };

  const handleSaveDriverProfileEdit = async () => {
    if (!instructorProfile.id) return;
    setProfileEditError(null);

    if (profileEditForm.vehicleModel.trim()) {
      const modelCheck = validateVehicleModel(profileEditForm.vehicleModel);
      if (!modelCheck.valid) {
        setProfileEditError(
          (isRtl ? modelCheck.errorAr : modelCheck.errorEn) ||
            translate('common.ui_invalid_vehicle_model')
        );
        return;
      }
    }
    const activeBioRaw = isRtl ? profileEditForm.bioAr : profileEditForm.bio;
    if (activeBioRaw.trim()) {
      const bioCheck = validateSafeText(activeBioRaw, {
        labelEn: 'Coach bio',
        labelAr: 'نبذة المدرب',
        maxLen: 400,
      });
      if (!bioCheck.valid) {
        setProfileEditError(
          (isRtl ? bioCheck.errorAr : bioCheck.errorEn) ||
            translate('common.ui_invalid_bio_text')
        );
        return;
      }
    }
    if (profileEditForm.coordinates) {
      const coordCheck = validateEgyptCoordinates(
        profileEditForm.coordinates.lat,
        profileEditForm.coordinates.lng
      );
      if (!coordCheck.valid) {
        setProfileEditError(
          (isRtl ? coordCheck.errorAr : coordCheck.errorEn) ||
            translate('common.ui_coordinates_must_be_inside_egypt')
        );
        return;
      }
    }

    setSavingProfileEdit(true);
    try {
      const areaLabels = resolveAreaBilingualLabels(profileEditForm.locationArea);
      const patch = {
        avatar: profileEditForm.avatar.trim() || instructorProfile.avatar,
        locationArea: areaLabels.en,
        locationAreaAr: areaLabels.ar,
        vehicleModel: profileEditForm.vehicleModel.trim() || instructorProfile.vehicleModel,
        bio: profileEditForm.bio.trim() || instructorProfile.bio,
        bioAr: profileEditForm.bioAr.trim() || instructorProfile.bioAr,
        address: profileEditForm.address.trim(),
        addressAr: profileEditForm.address.trim(),
        coordinates: profileEditForm.coordinates,
        lat: profileEditForm.coordinates?.lat,
        lng: profileEditForm.coordinates?.lng,
        points: profileEditForm.points,
        sessionDurationMinutes: !isCenterDriver
          ? normalizeSessionDurationMinutes(profileEditForm.sessionDurationMinutes, 120)
          : undefined,
      };
      const res = await ApiService.updateInstructorProfile(instructorProfile.id, patch);
      if (res.success) {
        const merged = res.instructor
          ? { ...instructorProfile, ...res.instructor }
          : { ...instructorProfile, ...patch };
        setInstructorProfile(merged);
        if (!isCenterDriver && patch.sessionDurationMinutes) {
          setSelectedDurationMinutes(patch.sessionDurationMinutes);
        }
        await refreshAllDataFromDb();
        setShowEditProfileModal(false);
        setShowBookingSuccessToast(
          translate('common.ui_driver_logo_location_vehicle_info_saved_synced_t')
        );
      } else {
        setProfileEditError(
          (isRtl ? res.errorAr || res.error : res.error) ||
            translate('common.ui_failed_to_save_changes')
        );
      }
    } finally {
      setSavingProfileEdit(false);
    }
  };

  const handleAddMedia = async () => {
    if (!newMediaUrl.trim()) return;
    setSavingMedia(true);
    try {
      const fallbackThumb =
        (instructorProfile.imageUrls && instructorProfile.imageUrls[0]) ||
        (instructorProfile.galleryPhotos && instructorProfile.galleryPhotos[0]) ||
        instructorProfile.avatar ||
        COVER_PHOTO;

      if (newMediaType === 'reel') {
        const src = newMediaUrl.trim();
        const topicMapAr: Record<string, string> = {
          'Parallel Parking': 'الركن الموازي',
          'Highway Speed': 'السرعات والمحاور',
          'Bridge Inclines': 'مطالع الكباري',
          Roundabouts: 'الميادين واليوتيرن',
        };
        const newReel = {
          id: `reel-${Date.now()}`,
          title: newReelTitle.trim() || 'Practical Driving Technique',
          titleAr: newReelTitle.trim() || 'شرح عملي للمهارات المرورية',
          duration: newReelDuration || '0:45',
          thumbnail: fallbackThumb,
          videoUrl: src,
          viewsCount: 120,
          topic: newReelTopic,
          topicAr: topicMapAr[newReelTopic] || 'مهارات الطريق',
        };
        const currentReels = instructorProfile.videoReels || [];
        const updatedReels = [newReel, ...currentReels];
        const videoLinks = updatedReels.map((r) => r.videoUrl || r.thumbnail).filter(Boolean);
        setInstructorProfile({ ...instructorProfile, videoReels: updatedReels, videoLinks });
        await ApiService.updateInstructorProfile(instructorProfile.id, {
          videoReels: updatedReels,
          videoLinks,
        });
        await refreshAllDataFromDb();
        setShowBookingSuccessToast(
          translate('common.ui_video_reel_added_published_to_customer_profile')
        );
      } else {
        const currentPhotos =
          instructorProfile.imageUrls && instructorProfile.imageUrls.length > 0
            ? instructorProfile.imageUrls
            : instructorProfile.galleryPhotos && instructorProfile.galleryPhotos.length > 0
            ? instructorProfile.galleryPhotos
            : [];
        const updatedPhotos = [newMediaUrl.trim(), ...currentPhotos];
        setInstructorProfile({
          ...instructorProfile,
          galleryPhotos: updatedPhotos,
          imageUrls: updatedPhotos,
        });
        await ApiService.updateInstructorProfile(instructorProfile.id, {
          galleryPhotos: updatedPhotos,
          imageUrls: updatedPhotos,
        });
        await refreshAllDataFromDb();
        setShowBookingSuccessToast(
          translate('common.ui_vehicle_photo_added')
        );
      }

      setShowAddMediaModal(false);
      setNewMediaUrl('');
      setNewReelTitle('');
    } finally {
      setSavingMedia(false);
    }
  };

  const handleRemovePhoto = async (photoIndex: number) => {
    const currentPhotos =
      instructorProfile.imageUrls && instructorProfile.imageUrls.length > 0
        ? instructorProfile.imageUrls
        : instructorProfile.galleryPhotos && instructorProfile.galleryPhotos.length > 0
        ? instructorProfile.galleryPhotos
        : [];
    const updatedPhotos = currentPhotos.filter((_, idx) => idx !== photoIndex);
    setInstructorProfile({ ...instructorProfile, galleryPhotos: updatedPhotos, imageUrls: updatedPhotos });
    await ApiService.updateInstructorProfile(instructorProfile.id, {
      galleryPhotos: updatedPhotos,
      imageUrls: updatedPhotos,
    });
    await refreshAllDataFromDb();
    setShowBookingSuccessToast(translate('common.ui_photo_removed_from_gallery'));
  };

  const handleRemoveReel = async (reelId: string) => {
    const currentReels = instructorProfile.videoReels || [];
    const updatedReels = currentReels.filter((r) => r.id !== reelId);
    const videoLinks = updatedReels.map((r) => r.videoUrl || r.thumbnail).filter(Boolean);
    setInstructorProfile({ ...instructorProfile, videoReels: updatedReels, videoLinks });
    await ApiService.updateInstructorProfile(instructorProfile.id, {
      videoReels: updatedReels,
      videoLinks,
    });
    await refreshAllDataFromDb();
    setShowBookingSuccessToast(translate('common.ui_video_reel_removed'));
  };

  const handleConfirmResubmit = async () => {
    if (!instructorProfile.id) return;
    setIsResubmitting(true);
    try {
      const noteToSend = resubmitNote.trim()
        ? `تم رفع المستند (${resubmitFileName || 'مستند مرفق'}): ${resubmitNote.trim()}`
        : `تم إعادة رفع المستند المطلوب (${resubmitFileName || 'مستند مرفق'})`;
      const ok = await ApiService.updateInstructorStatus(
        instructorProfile.id,
        'pending',
        false,
        noteToSend
      );
      if (ok) {
        setInstructorProfile((prev) => ({ ...prev, status: 'pending', adminNotes: noteToSend }));
        setShowBookingSuccessToast(
          translate('common.ui_document_re_uploaded_successfully_and_sent_for_a')
        );
        setShowResubmitModal(false);
        setResubmitNote('');
        setResubmitFileName('');
        await refreshAllDataFromDb();
      }
    } finally {
      setIsResubmitting(false);
    }
  };


  const handleGradeSubmit = () => {
    void completeCurrentSession(instructorFeedbackNotes, gradingRubric).then((r) => { if (r.success) setActiveTab('requests'); });
  };

  const handleConfirmRejection = () => {
    if (!activeSession) return;
    rejectOrCancelSession({
      sessionId: activeSession.id,
      reasonId: selectedReasonId,
      customNote: customReasonNote || undefined,
    });
    setShowRejectionModal(false);
  };

  const pendingNotifs = rescheduleNotifications.filter((n) => n.status === 'pending');

  const bottomTabs: Array<{
    id: CoachTab;
    en: string;
    ar: string;
    hasAlert?: boolean;
    renderIcon: (active: boolean) => React.ReactNode;
  }> = [
    {
      id: 'requests',
      en: 'Lessons',
      ar: 'الحصص',
      hasAlert:
        pendingNotifs.length > 0 ||
        Boolean(activeSession && activeSession.status === 'reschedule_requested'),
      renderIcon: (active) => (
        <Car
          size={20}
          strokeWidth={active ? 2.4 : 1.9}
          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
        />
      ),
    },
    {
      id: 'schedule',
      en: 'Schedule',
      ar: 'الجدول',
      renderIcon: (active) => (
        <Calendar
          size={20}
          strokeWidth={active ? 2.4 : 1.9}
          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
        />
      ),
    },
    {
      id: 'media',
      en: 'Media',
      ar: 'الوسائط',
      renderIcon: (active) => (
        <Film
          size={20}
          strokeWidth={active ? 2.4 : 1.9}
          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
        />
      ),
    },
    {
      id: 'wallet',
      en: 'Earnings',
      ar: 'الأرباح',
      renderIcon: (active) => (
        <CreditCard
          size={20}
          strokeWidth={active ? 2.4 : 1.9}
          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
        />
      ),
    },
    {
      id: 'credentials',
      en: 'Docs',
      ar: 'المستندات',
      renderIcon: (active) => (
        <FileCheck
          size={20}
          strokeWidth={active ? 2.4 : 1.9}
          color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
        />
      ),
    },
  ];

  const vehiclePhotos =
    instructorProfile.imageUrls && instructorProfile.imageUrls.length > 0
      ? instructorProfile.imageUrls
      : instructorProfile.galleryPhotos && instructorProfile.galleryPhotos.length > 0
      ? instructorProfile.galleryPhotos
      : [];

  return (
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Cobalt Hero Header */}
        <CobaltWaveHeader variant="hero" paddingBottom={62} isRtl={isRtl}>
          {/* Top Bar */}
          <View style={[styles.topBar, rtlRow(isRtl)]}>
            <View style={[styles.brandCluster, rtlRow(isRtl)]}>
              <DrevoLogo variant="light" size="xs" isRtl={isRtl} />
              <Text style={styles.roleTag}>· {translate('common.ui_coach')}</Text>
            </View>
            <View style={[styles.utilityRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => setShowNotificationsOverlay(true)}
                style={styles.bellBtn}
              >
                <Bell size={17} color="#FFFFFF" />
                {unreadDriverNotifsCount > 0 && <View style={styles.bellDot} />}
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => setShowAccountSheet(true)}
                style={[styles.switchPill, rtlRow(isRtl)]}
              >
                <User size={14} color="#FFFFFF" />
                <Text style={styles.switchPillText}>{translate('common.ui_account')}</Text>
              </TouchableOpacity>
            </View>
          </View>



          {/* Profile Identity */}
          <View style={[styles.identityRow, rtlRow(isRtl)]}>
            <Avatar
              src={instructorProfile.avatar}
              name={
                isRtl
                  ? instructorProfile.nameAr || instructorProfile.name
                  : instructorProfile.name
              }
              size="lg"
              verified={Boolean(instructorProfile.verified)}
            />
            <View style={styles.flex1}>
              <View style={[styles.nameRow, rtlRow(isRtl)]}>
                <Text style={[styles.heroName, rtlText(isRtl)]}>
                  {isRtl
                    ? instructorProfile.nameAr || instructorProfile.name || 'كابتن دريفو'
                    : instructorProfile.name || 'Drevo Coach'}
                </Text>
                {instructorProfile.status === 'active' && Boolean(instructorProfile.verified) ? (
                  <Text style={styles.statusVerified}>✓ {translate('common.ui_verified_2')}</Text>
                ) : instructorProfile.status === 'docs_requested' ? (
                  <Text style={styles.statusDocs}>· {translate('common.ui_docs_req')}</Text>
                ) : (
                  <Text style={styles.statusReview}>· {translate('common.ui_review')}</Text>
                )}
              </View>

              <Text style={[styles.heroSub, rtlText(isRtl)]}>
                {instructorProfile.vehicleModel ||
                  (translate('common.ui_dual_control_vehicle'))}{' '}
                ·{' '}
                {isRtl
                  ? resolveAreaBilingualLabels(
                      instructorProfile.locationAreaAr || instructorProfile.locationArea
                    ).ar
                  : resolveAreaBilingualLabels(
                      instructorProfile.locationArea || instructorProfile.locationAreaAr
                    ).en}
              </Text>

              <View style={[styles.metricsRow, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  onPress={() => setShowReviewsModal(true)}
                  style={[styles.ratingBtn, rtlRow(isRtl)]}
                >
                  <Star size={13} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
                  <Text style={styles.ratingText}>
                    {instructorProfile.rating || (translate('common.ui_new'))} ({instructorProfile.reviewsCount}{' '}
                    {translate('common.ui_reviews')})
                  </Text>
                </TouchableOpacity>
                <Text style={styles.metricSep}>·</Text>
                <Text style={styles.metricText}>
                  {instructorEarnings.completedCount} {translate('common.ui_lessons')}
                </Text>
                <Text style={styles.metricSep}>·</Text>
                <Text style={styles.metricPass}>
                  {instructorEarnings.completedCount} {translate('common.ui_lessons')}
                </Text>
                <View style={[styles.durationChip, rtlRow(isRtl)]}>
                  <Clock size={11} color="#FFFFFF" />
                  <Text style={styles.durationChipText}>
                    {formatSessionDurationLabel(
                      resolveSessionDurationMinutes(instructorProfile),
                      isRtl,
                      true
                    )}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </CobaltWaveHeader>

        {/* Overlapping White Body */}
        <View style={styles.bodyOverlap}>
          {/* Online / Balance Card */}
          <View style={styles.controlCard}>
            <View style={[styles.onlineRow, rtlRow(isRtl)]}>
              <View style={[styles.onlineLeft, rtlRow(isRtl)]}>
                <View
                  style={[
                    styles.powerBox,
                    { backgroundColor: isBookable ? DREVO_COLORS.emeraldBright : DREVO_COLORS.inkMuted },
                  ]}
                >
                  <Power size={19} color="#FFFFFF" />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.onlineTitle, rtlText(isRtl)]}>
                    {isBookable ? (translate('common.ui_your_account_is_active')) : translate('common.ui_your_account_is_under_review')}
                  </Text>
                  <Text style={[styles.onlineSub, rtlText(isRtl)]}>
                    {isBookable ? (translate('common.ui_students_can_book_you_during_your_working_hours')) : translate('common.ui_we_will_notify_you_after_we_review_your_document')}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.balanceRow, rtlRow(isRtl)]}>
              <View style={styles.flex1}>
                <Text style={[styles.balanceLabel, rtlText(isRtl)]}>
                  {translate('common.ui_available_balance')}
                </Text>
                <Text style={[styles.balanceVal, rtlText(isRtl)]}>
                  {instructorEarnings.pendingPayoutEgp.toLocaleString()}{' '}
                  <Text style={styles.balanceCurrency}>{translate('common.ui_egp')}</Text>
                </Text>
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={openEditProfileModal}
                style={[styles.editBtn, rtlRow(isRtl)]}
              >
                <Edit3 size={14} color={DREVO_COLORS.cobalt} />
                <Text style={styles.editBtnText}>
                  {isCenterDriver
                    ? translate('common.ui_logo_location')
                    : translate('common.ui_map_points')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Empty Onboarding Prompt */}
          {!instructorProfile.id && (
            <View style={styles.emptyPromptCard}>
              <View style={styles.emptyPromptIcon}>
                <User size={24} color={DREVO_COLORS.cobalt} />
              </View>
              <Text style={styles.emptyPromptTitle}>
                {translate('common.ui_no_instructor_registered_yet')}
              </Text>
              <Text style={styles.emptyPromptDesc}>
                {translate('common.ui_register_as_a_certified_instructor_with_your_veh')}
              </Text>
              <DrevoButton
                variant="primary"
                onPress={startInstructorOnboarding}
                isRtl={isRtl}
                leftIcon={<PlusCircle size={15} color="#FFFFFF" />}
              >
                {translate('common.ui_register_instructor_now')}
              </DrevoButton>
            </View>
          )}

          {/* Center Driver Banner */}
          {isCenterDriver && (
            <View style={[styles.centerBanner, rtlRow(isRtl)]}>
              <View style={styles.centerIconBox}>
                <Building2 size={18} color={DREVO_COLORS.cobalt} />
              </View>
              <View style={styles.flex1}>
                <Text style={[styles.centerBannerTitle, rtlText(isRtl)]}>
                  {translate('common.ui_center_affiliated_driver_account')} ·{' '}
                  <Text style={{ color: DREVO_COLORS.cobalt }}>
                    {isRtl
                      ? instructorProfile.centerNameAr || instructorProfile.centerName
                      : instructorProfile.centerName || 'Partner Center'}
                  </Text>
                </Text>
                <Text style={[styles.centerBannerDesc, rtlText(isRtl)]}>
                  {translate('common.ui_showing_only_your_center_assigned_bookings_and_c')}
                </Text>
              </View>
            </View>
          )}

          {/* Docs Requested Banner */}
          {instructorProfile.status === 'docs_requested' && (
            <View style={styles.docsReqCard}>
              <View style={[styles.docsReqHead, rtlRow(isRtl)]}>
                <View style={styles.docsReqIconBox}>
                  <AlertTriangle size={17} color="#FFFFFF" />
                </View>
                <View style={styles.flex1}>
                  <Text style={[styles.docsReqTitle, rtlText(isRtl)]}>
                    {translate('common.ui_action_required_missing_documents_requested')}
                  </Text>
                  <Text style={[styles.docsReqSub, rtlText(isRtl)]}>
                    {instructorProfile.adminNotes ||
                      (translate('common.ui_please_review_and_re_upload_the_requested_verifi'))}
                  </Text>
                </View>
              </View>
              <DrevoButton
                variant="primary"
                size="sm"
                fullWidth
                isRtl={isRtl}
                onPress={() => setShowResubmitModal(true)}
                leftIcon={<Upload size={15} color="#FFFFFF" />}
              >
                {translate('common.ui_re_upload_document_resubmit')}
              </DrevoButton>
            </View>
          )}

          {/* Pending Reschedule Prompt Banner */}
          {pendingNotifs.length > 0 && (
            <CobaltWaveHeader variant="compact" bottomRadius={22} paddingBottom={16} isRtl={isRtl}>
              <View style={[styles.rescheduleTop, rtlRow(isRtl)]}>
                <Bell size={18} color={DREVO_COLORS.amber} />
                <Text style={[styles.rescheduleHeadText, rtlText(isRtl)]}>
                  {translate('common.ui_pending_reschedule_request')}
                </Text>
              </View>
              <Text style={[styles.rescheduleDesc, rtlText(isRtl)]}>
                {translate('common.ui_value0_requested_to_reschedule_to_value1_value2', { value0: String(pendingNotifs[0].studentName), value1: String(pendingNotifs[0].proposedDate), value2: String(pendingNotifs[0].proposedTime) })}
              </Text>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => setSelectedPromptForModal(pendingNotifs[0])}
                style={styles.rescheduleCta}
              >
                <Text style={styles.rescheduleCtaText}>
                  {translate('common.ui_review_decide')}
                </Text>
              </TouchableOpacity>
            </CobaltWaveHeader>
          )}

          {/* Sub-Switch for Requests vs Grading */}
          {(activeTab === 'requests' || activeTab === 'grading') && (
            <View style={[styles.subSwitchWrap, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => setActiveTab('requests')}
                style={[
                  styles.subSwitchBtn,
                  rtlRow(isRtl),
                  activeTab === 'requests' && styles.subSwitchBtnActive,
                ]}
              >
                <Car
                  size={15}
                  color={activeTab === 'requests' ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
                />
                <Text
                  style={[
                    styles.subSwitchText,
                    activeTab === 'requests' && styles.subSwitchTextActive,
                  ]}
                >
                  {translate('common.ui_active_lessons')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button"
                onPress={() => setActiveTab('grading')}
                style={[
                  styles.subSwitchBtn,
                  rtlRow(isRtl),
                  activeTab === 'grading' && styles.subSwitchBtnActive,
                ]}
              >
                <Award
                  size={15}
                  color={activeTab === 'grading' ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
                />
                <Text
                  style={[
                    styles.subSwitchText,
                    activeTab === 'grading' && styles.subSwitchTextActive,
                  ]}
                >
                  {translate('common.ui_skill_rubric')}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* TAB 1: REQUESTS & ACTIVE LESSON */}
          {activeTab === 'requests' && (
            <View style={styles.tabGap}>
              {/* Active Session Card */}
              {activeSession && activeSession.status !== 'cancelled' ? (
                <View style={styles.sessionCard}>
                  <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                    <View style={[styles.sessionHeadLeft, rtlRow(isRtl)]}>
                      <Clock size={15} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.sessionHeadTitle, rtlText(isRtl)]}>
                        {activeSession.status === 'confirmed'
                          ? translate('common.ui_confirmed_scheduled_lesson')
                          : translate('common.ui_lesson_awaiting_confirmation')}
                      </Text>
                    </View>
                    <View style={[styles.netBadge]}>
                      <Text style={styles.netBadgeText}>
                        +{activeSession.earningsEgp} {translate('common.ui_egp')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sessionInfoBox}>
                    <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                      <View style={styles.flex1}>
                        <Text style={[styles.studentTitle, rtlText(isRtl)]}>
                          {activeSession.studentName}
                        </Text>
                        <Text style={[styles.sessionDateText, rtlText(isRtl)]}>
                          {activeSession.date} · {activeSession.durationMinutes}{' '}
                          {translate('common.ui_mins')}
                        </Text>
                      </View>
                      <View style={styles.txBadge}>
                        <Text style={styles.txBadgeText}>
                          {activeSession.transmission === 'manual'
                            ? translate('common.ui_manual')
                            : translate('common.ui_automatic')}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.pickupRow, rtlRow(isRtl)]}>
                      <MapPin size={14} color={DREVO_COLORS.crimson} />
                      <Text style={[styles.pickupText, rtlText(isRtl)]}>
                        {isRtl ? activeSession.pickupLocationAr : activeSession.pickupLocation}
                      </Text>
                    </View>

                    {activeSession.studentLat != null && activeSession.studentLng != null && (
                      <TouchableOpacity accessibilityRole="button"
                        onPress={() =>
                          void Linking.openURL(
                            `https://www.openstreetmap.org/?mlat=${activeSession.studentLat}&mlon=${activeSession.studentLng}`
                          )
                        }
                        style={[styles.liveGpsBanner, rtlRow(isRtl)]}
                      >
                        <Text style={styles.liveGpsText}>
                          GPS: {Number(activeSession.studentLat).toFixed(4)},{' '}
                          {Number(activeSession.studentLng).toFixed(4)} ↗
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* Action Buttons */}
                  <View style={styles.actionStack}>
                    <View style={[styles.actionBtnRow, rtlRow(isRtl)]}>
                      <DrevoButton
                        variant="secondary"
                        size="sm"
                        isRtl={isRtl}
                        onPress={() => {
                          setChatAssignment(null);
                          setShowChatModal(true);
                        }}
                        leftIcon={<MessageSquare size={14} color={DREVO_COLORS.cobalt} />}
                      >
                        {translate('common.ui_chat')}
                        {unreadChatCount > 0 ? ` (${unreadChatCount})` : ''}
                      </DrevoButton>

                      {(activeSession.status === 'upcoming' ||
                        activeSession.status === 'requested') && (
                        <DrevoButton
                          variant="emerald"
                          size="sm"
                          isRtl={isRtl}
                          style={styles.flex1}
                          onPress={() => void confirmSessionByCoach(activeSession.id)}
                          leftIcon={<CheckCircle2 size={14} color="#FFFFFF" />}
                        >
                          {translate('common.ui_confirm_lesson')}
                        </DrevoButton>
                      )}
                      {activeSession.status === 'confirmed' && (
                        <DrevoButton variant="emerald" size="sm" isRtl={isRtl} style={styles.flex1} onPress={() => void setLessonStatus(activeSession.id, 'in_progress')} leftIcon={<Car size={14} color="#FFFFFF" />}>
                          {translate('common.ui_start_lesson')}
                        </DrevoButton>
                      )}
                      {activeSession.status === 'confirmed' && activeSession.startsAt && Date.now() > Date.parse(activeSession.startsAt) + 15 * 60_000 ? (
                        <DrevoButton variant="outline" size="sm" isRtl={isRtl} onPress={() => void setLessonStatus(activeSession.id, 'no_show')}>
                          {translate('common.ui_no_show')}
                        </DrevoButton>
                      ) : null}
                    </View>

                    <View style={[styles.actionBtnRow, rtlRow(isRtl)]}>
                      <DrevoButton
                        variant="primary"
                        size="sm"
                        isRtl={isRtl}
                        style={styles.flex1}
                        onPress={() => setActiveTab('grading')}
                        leftIcon={<Award size={14} color="#FFFFFF" />}
                      >
                        {translate('common.ui_grade_complete')}
                      </DrevoButton>
                      <DrevoButton
                        variant="outline"
                        size="sm"
                        isRtl={isRtl}
                        onPress={() => setShowRejectionModal(true)}
                        style={{ borderColor: DREVO_COLORS.crimsonBorder }}
                        leftIcon={<XCircle size={14} color={DREVO_COLORS.crimson} />}
                      >
                        {translate('common.ui_decline')}
                      </DrevoButton>
                    </View>
                  </View>
                </View>
              ) : (
                <View style={styles.noLessonBox}>
                  <Car size={28} color={DREVO_COLORS.inkMuted} />
                  <Text style={styles.noLessonTitle}>
                    {translate('common.ui_no_active_lessons_in_progress')}
                  </Text>
                  <Text style={styles.noLessonSub}>
                    {translate('common.ui_you_are_online_and_eligible_to_receive_new_stude')}
                  </Text>
                </View>
              )}

              {/* Center Assigned or Open Area Broadcasts */}
              {isCenterDriver ? (
                <View style={styles.sectionCard}>
                  <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                    <View style={[styles.sessionHeadLeft, rtlRow(isRtl)]}>
                      <Building2 size={15} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.sessionHeadTitle, rtlText(isRtl)]}>
                        {translate('common.ui_center_assigned_lessons')}
                      </Text>
                    </View>
                    <Text style={styles.countChip}>
                      {centerAssignments.length} {translate('common.ui_assigned')}
                    </Text>
                  </View>

                  {loadingAssignments ? (
                    <ActivityIndicator color={DREVO_COLORS.cobalt} />
                  ) : centerAssignments.length === 0 ? (
                    <Text style={styles.mutedCenter}>
                      {translate('common.ui_no_center_assignments_yet')}
                    </Text>
                  ) : (
                    centerAssignments.map((assg) => (
                      <View key={assg.id} style={styles.assignCard}>
                        <Text style={[styles.studentTitle, rtlText(isRtl)]}>
                          {assg.studentName} · {isRtl ? assg.centerNameAr : assg.centerName}
                        </Text>
                        <Text style={[styles.sessionDateText, rtlText(isRtl)]}>
                          {isRtl ? assg.locationAreaAr || assg.locationArea : assg.locationArea} ·{' '}
                          {assg.studentPhone}
                        </Text>
                        {assg.selectedSlot ? (
                          <Text style={styles.slotMono}>
                            {assg.selectedSlot.date} · {assg.selectedSlot.timeSlot}
                          </Text>
                        ) : null}
                        <View style={[styles.actionBtnRow, rtlRow(isRtl)]}>
                          <DrevoButton
                            size="xs"
                            variant="secondary"
                            onPress={() => {
                              setChatAssignment(assg);
                              setShowChatModal(true);
                            }}
                          >
                            {translate('common.ui_chat_student')}
                          </DrevoButton>
                          {assg.status === 'confirmed' && (
                            <DrevoButton
                              size="xs"
                              variant="emerald"
                              style={styles.flex1}
                              onPress={async () => {
                                const done = await ApiService.completeCenterRequestSession(assg.id, assg.centerId);
                                if (!done.success) {
                                  setShowBookingSuccessToast((isRtl ? done.errorAr : done.error) || (translate('common.ui_could_not_complete_the_lesson')));
                                  return;
                                }
                                await loadTrainerDirectoryAndAssignments();
                                setShowBookingSuccessToast(
                                  translate('common.ui_center_lesson_marked_completed')
                                );
                              }}
                            >
                              {translate('common.ui_mark_completed')}
                            </DrevoButton>
                          )}
                        </View>
                      </View>
                    ))
                  )}
                </View>
              ) : (
                openBroadcastRequests.length > 0 && (
                  <View style={styles.broadcastCard}>
                    <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                      <View style={[styles.sessionHeadLeft, rtlRow(isRtl)]}>
                        <Bell size={15} color={DREVO_COLORS.cobalt} />
                        <Text style={[styles.sessionHeadTitle, rtlText(isRtl)]}>
                          {translate('common.ui_area_broadcast_requests_value0', { value0: String(openBroadcastRequests.length) })}
                        </Text>
                      </View>
                    </View>
                    {openBroadcastRequests.map((req) => {
                      const busy = respondingOpenReqId === req.id;
                      return (
                        <View key={req.id} style={styles.assignCard}>
                          <Text style={[styles.studentTitle, rtlText(isRtl)]}>
                            {req.studentName} · {isRtl ? req.packageTitleAr : req.packageTitle}
                          </Text>
                          <Text style={[styles.sessionDateText, rtlText(isRtl)]}>
                            {isRtl ? req.locationAreaAr || req.locationArea : req.locationArea} ·{' '}
                            {req.preferredDate} · {req.preferredTime}
                          </Text>
                          <Text style={styles.slotMono}>
                            {req.amountEgp.toLocaleString()} {translate('common.ui_egp')}
                          </Text>
                          <View style={[styles.actionBtnRow, rtlRow(isRtl)]}>
                            <DrevoButton
                              size="xs"
                              variant="emerald"
                              style={styles.flex1}
                              loading={busy}
                              onPress={() => void handleRespondOpenBroadcastRequest(req, 'accept')}
                            >
                              {translate('common.ui_accept_propose_slots')}
                            </DrevoButton>
                            <DrevoButton
                              size="xs"
                              variant="outline"
                              disabled={busy}
                              onPress={() => void handleRespondOpenBroadcastRequest(req, 'decline')}
                            >
                              {translate('common.ui_decline_2')}
                            </DrevoButton>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )
              )}

              {/* Pending Next-Lesson Slot Requests */}
              {nextSlotRequests.length > 0 && (
                <View style={styles.nextSlotCard}>
                  <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                    <Clock size={15} color={DREVO_COLORS.amberIcon} />
                    <Text style={[styles.sessionHeadTitle, rtlText(isRtl)]}>
                      {translate('common.ui_pending_next_lesson_slots_value0', { value0: String(nextSlotRequests.length) })}
                    </Text>
                  </View>
                  {nextSlotRequests.map((item) => {
                    const key = `${item.packagePassId}-${item.sessionNumber}`;
                    const busy = respondingNextSlotKey === key;
                    return (
                      <View key={item.sessionId || key} style={styles.assignCard}>
                        <Text style={[styles.studentTitle, rtlText(isRtl)]}>
                          {translate('common.ui_lesson_value0', { value0: String(item.sessionNumber) })} ·{' '}
                          {item.studentName}
                        </Text>
                        <Text style={styles.slotMono}>
                          {item.date} · {item.timeSlot}
                        </Text>
                        <View style={[styles.actionBtnRow, rtlRow(isRtl)]}>
                          <DrevoButton
                            size="xs"
                            variant="emerald"
                            style={styles.flex1}
                            loading={busy}
                            onPress={() => void handleRespondNextSlot(item, 'confirm')}
                          >
                            {translate('common.ui_confirm_available')}
                          </DrevoButton>
                          <DrevoButton
                            size="xs"
                            variant="danger"
                            disabled={busy}
                            onPress={() => void handleRespondNextSlot(item, 'decline')}
                          >
                            {translate('common.ui_decline_3')}
                          </DrevoButton>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* TAB 2: SCHEDULE & 3-SHIFT MANAGER */}
          {activeTab === 'schedule' && (
            <View style={styles.sectionCard}>
              <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                <View style={styles.flex1}>
                  <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                    {isCenterDriver
                      ? translate('common.ui_center_managed_schedule')
                      : translate('common.ui_weekly_3_shift_availability')}
                  </Text>
                  <Text style={[styles.cardSub, rtlText(isRtl)]}>
                    {isCenterDriver
                      ? translate('common.ui_duration_value0', { value0: (isRtl) ? String(formatSessionDurationLabel(
                            resolveSessionDurationMinutes(instructorProfile),
                            true
                          )) : String(formatSessionDurationLabel(
                            resolveSessionDurationMinutes(instructorProfile),
                            false
                          )) })
                      : translate('common.ui_select_days_8_hour_shift_blocks_for_student_matc')}
                  </Text>
                </View>
                {!isCenterDriver && (
                  <DrevoButton
                    size="sm"
                    variant="primary"
                    loading={savingSchedule}
                    onPress={() => void handleSaveScheduleToDb()}
                    leftIcon={<Save size={14} color="#FFFFFF" />}
                  >
                    {translate('common.ui_save')}
                  </DrevoButton>
                )}
              </View>

              {!isCenterDriver && (
                <View style={styles.durBox}>
                  <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                    <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                      {translate('common.ui_session_duration')}
                    </Text>
                    <Text style={styles.countChip}>
                      {formatSessionDurationLabel(selectedDurationMinutes, isRtl)}
                    </Text>
                  </View>
                  <View style={[styles.durChipsRow, rtlRow(isRtl)]}>
                    {SESSION_DURATION_PRESETS.map((preset) => {
                      const active = selectedDurationMinutes === preset;
                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={preset}
                          onPress={() => setSelectedDurationMinutes(preset)}
                          style={[styles.durChip, active && styles.durChipActive]}
                        >
                          <Text style={[styles.durChipText, active && styles.durChipTextActive]}>
                            {formatSessionDurationLabel(preset, isRtl, true)}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              )}

              {dayShiftSchedule.map((item) => {
                const ShiftIconMap = { morning: Sun, evening: Sunset, night: Moon };
                return (
                  <View
                    key={item.dayEn}
                    style={[styles.dayCard, !item.enabled && { opacity: 0.7 }]}
                  >
                    <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                      <Text style={styles.studentTitle}>{isRtl ? item.dayAr : item.dayEn}</Text>
                      {!isCenterDriver && (
                        <TouchableOpacity accessibilityRole="button"
                          onPress={() => toggleDayEnabled(item.dayEn)}
                          style={[
                            styles.dayToggleBtn,
                            item.enabled ? styles.dayToggleOn : styles.dayToggleOff,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayToggleText,
                              !item.enabled && { color: '#FFFFFF' },
                            ]}
                          >
                            {item.enabled
                              ? translate('common.ui_available')
                              : translate('common.ui_activate')}
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                    <View style={[styles.shiftsRow, rtlRow(isRtl)]}>
                      {SHIFT_DEFINITIONS.map((def) => {
                        const active = item.enabled && item.shifts.includes(def.id);
                        const ShiftIcon = ShiftIconMap[def.id];
                        return (
                          <TouchableOpacity accessibilityRole="button"
                            key={def.id}
                            disabled={isCenterDriver}
                            onPress={() => toggleShiftForDay(item.dayEn, def.id)}
                            style={[styles.shiftChip, active && styles.shiftChipActive]}
                          >
                            <ShiftIcon
                              size={12}
                              color={active ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
                            />
                            <Text style={[styles.shiftChipText, active && styles.shiftChipTextActive]}>
                              {isRtl ? def.shortLabelAr : def.shortLabelEn}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* TAB 3: STUDENT SKILL GRADING */}
          {activeTab === 'grading' && (
            <View style={styles.sectionCard}>
              <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                <DrevoButton size="xs" variant="secondary" onPress={() => setActiveTab('requests')}>
                  {translate('common.ui_back_to_lessons')}
                </DrevoButton>
                <Text style={styles.countChip}>{translate('common.ui_skill_rubric_2')}</Text>
              </View>

              <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                {translate('common.ui_lesson_marks')}
              </Text>

              {INITIAL_SKILLS.map((skill) => (
                <View key={skill.id} style={styles.rubricRow}>
                  <Text style={[styles.rubricLabel, rtlText(isRtl)]}>
                    {isRtl ? skill.nameAr : skill.name}
                  </Text>
                  <View style={[styles.scoreRow, rtlRow(isRtl)]}>
                    {[1, 2, 3, 4, 5].map((s) => {
                      const active = (gradingRubric[skill.id] ?? 0) >= s;
                      return (
                        <TouchableOpacity accessibilityRole="button"
                          key={s}
                          onPress={() => setGradingRubric((prev) => ({ ...prev, [skill.id]: s }))}
                          style={[styles.scoreBtn, active && styles.scoreBtnActive]}
                        >
                          <Text style={[styles.scoreBtnText, active && styles.scoreBtnTextActive]}>
                            {s}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}

              <TextInputField
                label={
                  translate('common.ui_instructor_feedback_next_focus')
                }
                value={instructorFeedbackNotes}
                onChangeText={setInstructorFeedbackNotes}
                multiline
                numberOfLines={3}
                isRtl={isRtl}
              />

              <DrevoButton
                variant="primary"
                fullWidth
                isRtl={isRtl}
                onPress={handleGradeSubmit}
                leftIcon={<CheckCircle2 size={16} color="#FFFFFF" />}
              >
                {translate('common.ui_save_marks_and_complete_lesson')}
              </DrevoButton>
            </View>
          )}

          {/* TAB 4: WALLET & EARNINGS */}
          {activeTab === 'wallet' &&
            (isCenterDriver ? (
              <View style={styles.emptyPromptCard}>
                <Building2 size={28} color={DREVO_COLORS.cobalt} />
                <Text style={styles.emptyPromptTitle}>
                  {translate('common.ui_billing_managed_by_training_center')}
                </Text>
                <Text style={styles.emptyPromptDesc}>
                  {translate('common.ui_managed_under_value0', { value0: (isRtl) ? String(instructorProfile.centerNameAr || instructorProfile.centerName || 'المركز') : String(instructorProfile.centerName || 'your Training Center') })}
                </Text>
              </View>
            ) : (
              <EarningsPayoutsDashboard
                instructorId={instructorProfile.id}
                instructorName={instructorProfile.name}
                isRtl={isRtl}
                onNotification={(msg) => setShowBookingSuccessToast(msg)}
              />
            ))}

          {/* TAB 5: MEDIA & REELS SHOWCASE */}
          {activeTab === 'media' && (
            <View style={styles.sectionCard}>
              <View style={[styles.sessionHead, rtlRow(isRtl)]}>
                <View style={styles.flex1}>
                  <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                    {translate('common.ui_teaching_reels_vehicle_showcase')}
                  </Text>
                </View>
                <DrevoButton
                  size="xs"
                  variant="primary"
                  onPress={() => setShowAddMediaModal(true)}
                  leftIcon={<PlusCircle size={13} color="#FFFFFF" />}
                >
                  {translate('common.ui_add_media')}
                </DrevoButton>
              </View>

              <InstructorMediaSlider instructor={instructorProfile} isRtl={isRtl} />

              <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                {translate('common.ui_teaching_video_reels')}
              </Text>
              {(instructorProfile.videoReels || []).map((reel) => (
                <View key={reel.id} style={[styles.mediaRow, rtlRow(isRtl)]}>
                  <Image
                    source={resolveImageSource(reel.thumbnail, DREVO_ASSETS.photoC1)}
                    style={styles.mediaThumb}
                  />
                  <View style={styles.flex1}>
                    <Text style={[styles.rowTitle, rtlText(isRtl)]} numberOfLines={1}>
                      {isRtl ? reel.titleAr || reel.title : reel.title}
                    </Text>
                    <Text style={styles.rowSub}>
                      {reel.duration} · {isRtl ? reel.topicAr || reel.topic : reel.topic}
                    </Text>
                  </View>
                  <TouchableOpacity accessibilityRole="button"
                    onPress={() => void handleRemoveReel(reel.id)}
                    style={styles.trashBtn}
                  >
                    <Trash2 size={15} color={DREVO_COLORS.crimson} />
                  </TouchableOpacity>
                </View>
              ))}

              <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                {translate('common.ui_vehicle_dual_pedal_photos')}
              </Text>
              <View style={styles.photoGrid}>
                {vehiclePhotos.map((photoUrl, pIdx) => (
                  <View key={pIdx} style={styles.photoCard}>
                    <Image
                      source={resolveImageSource(photoUrl, DREVO_ASSETS.photoC1)}
                      style={styles.photoImg}
                    />
                    <TouchableOpacity accessibilityRole="button"
                      onPress={() => void handleRemovePhoto(pIdx)}
                      style={styles.photoDelBtn}
                    >
                      <Trash2 size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* TAB 6: CREDENTIALS */}
          {activeTab === 'credentials' && (
            <View style={styles.sectionCard}>
              <View style={[styles.sessionHeadLeft, rtlRow(isRtl)]}>
                <ShieldCheck size={17} color={DREVO_COLORS.emeraldBright} />
                <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                  {translate('common.ui_official_credentials_approvals')}
                </Text>
              </View>
              {[
                { en: 'Egyptian National ID (14 Digits)', ar: 'بطاقة الرقم القومي (١٤ رقماً)' },
                { en: 'Professional Driving License (Grade 3+)', ar: 'رخصة قيادة مهنية سارية' },
                { en: 'Criminal Background Check (Fish & Tashbeeh)', ar: 'فيش وتشبيه جنائي حديث ساري' },
                { en: 'Dual-Control Brake Pedal Inspection', ar: 'شهادة تركيب وفحص دواسات الفرامل المزدوجة' },
              ].map((doc, idx) => (
                <View key={idx} style={[styles.credRow, rtlRow(isRtl)]}>
                  <Text style={[styles.rowTitle, rtlText(isRtl), styles.flex1]}>
                    {isRtl ? doc.ar : doc.en}
                  </Text>
                  <View style={styles.credBadge}>
                    <Text style={styles.credBadgeText}>✓ {translate('common.ui_approved')}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Fixed Bottom Nav (5 tabs) */}
      <View style={[styles.bottomBar, rtlRow(isRtl)]}>
        {bottomTabs.map((tab) => {
          const isActive =
            activeTab === tab.id || (tab.id === 'requests' && activeTab === 'grading');
          return (
            <TouchableOpacity accessibilityRole="button"
              key={tab.id}
              activeOpacity={0.75}
              onPress={() => {
                setActiveTab(tab.id);
                scrollRef.current?.scrollTo({ y: 0, animated: true });
              }}
              style={styles.bottomTabBtn}
            >
              <View style={[styles.bottomPill, isActive && styles.bottomPillActive]}>
                {tab.renderIcon(isActive)}
                {tab.hasAlert ? <View style={styles.alertDot} /> : null}
              </View>
              <Text style={[styles.bottomLabel, isActive && styles.bottomLabelActive]}>
                {isRtl ? tab.ar : tab.en}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Driver Picker Modal */}
      

      {/* Edit Profile Modal */}
      <DrevoModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
        isRtl={isRtl}
        fullHeight
        title={translate('common.ui_edit_profile_location_points')}
      >
        {profileEditError ? (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, rtlText(isRtl)]}>{profileEditError}</Text>
          </View>
        ) : null}

        <TextInputField
          label={translate('common.ui_avatar_logo_url')}
          value={profileEditForm.avatar}
          onChangeText={(val) => setProfileEditForm((f) => ({ ...f, avatar: val }))}
          ltrValue
          isRtl={isRtl}
        />

        <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
          {translate('common.ui_service_location')}
        </Text>
        <View style={styles.regionChipsWrap}>
          {CANONICAL_EGYPT_REGIONS.map((reg) => {
            const active = profileEditForm.locationArea === reg.en;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={reg.key}
                onPress={() => setProfileEditForm((f) => ({ ...f, locationArea: reg.en }))}
                style={[styles.regionChip, active && styles.regionChipActive]}
              >
                <Text style={[styles.regionChipText, active && styles.regionChipTextActive]}>
                  {isRtl ? reg.ar : reg.en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInputField
          label={translate('common.ui_vehicle_model')}
          value={profileEditForm.vehicleModel}
          onChangeText={(val) => setProfileEditForm((f) => ({ ...f, vehicleModel: val }))}
          isRtl={isRtl}
        />

        <TextInputField
          label={translate('common.ui_coach_bio')}
          value={isRtl ? profileEditForm.bioAr : profileEditForm.bio}
          onChangeText={(val) =>
            setProfileEditForm((f) => (isRtl ? { ...f, bioAr: val } : { ...f, bio: val }))
          }
          multiline
          numberOfLines={3}
          isRtl={isRtl}
        />

        <LocationPointsEditor
          compact
          title={translate('common.ui_maps_pin_student_pickup_points')}
          entityName={(isRtl ? instructorProfile.nameAr : instructorProfile.name) || 'Coach'}
          locationArea={profileEditForm.locationArea}
          address={profileEditForm.address}
          coordinates={profileEditForm.coordinates}
          points={profileEditForm.points}
          onChangeAddress={(address) => setProfileEditForm((f) => ({ ...f, address }))}
          onChangeCoordinates={(coordinates) => setProfileEditForm((f) => ({ ...f, coordinates }))}
          onChangePoints={(points) => setProfileEditForm((f) => ({ ...f, points }))}
          isRtl={isRtl}
        />

        <DrevoButton
          variant="primary"
          fullWidth
          loading={savingProfileEdit}
          onPress={() => void handleSaveDriverProfileEdit()}
          isRtl={isRtl}
        >
          {savingProfileEdit
            ? translate('common.ui_saving_2')
            : translate('common.ui_save_profile')}
        </DrevoButton>
      </DrevoModal>

      {/* Add Media Modal */}
      <DrevoModal
        visible={showAddMediaModal}
        onClose={() => setShowAddMediaModal(false)}
        isRtl={isRtl}
        title={translate('common.ui_add_media_to_showcase')}
      >
        <View style={[styles.subSwitchWrap, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            onPress={() => setNewMediaType('reel')}
            style={[styles.subSwitchBtn, newMediaType === 'reel' && styles.subSwitchBtnActive]}
          >
            <Text style={[styles.subSwitchText, newMediaType === 'reel' && styles.subSwitchTextActive]}>
              {translate('common.ui_video_reel')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button"
            onPress={() => setNewMediaType('photo')}
            style={[styles.subSwitchBtn, newMediaType === 'photo' && styles.subSwitchBtnActive]}
          >
            <Text style={[styles.subSwitchText, newMediaType === 'photo' && styles.subSwitchTextActive]}>
              {translate('common.ui_vehicle_photo')}
            </Text>
          </TouchableOpacity>
        </View>

        {newMediaType === 'reel' && (
          <>
            <TextInputField
              label={translate('common.ui_video_reel_title')}
              value={newReelTitle}
              onChangeText={setNewReelTitle}
              isRtl={isRtl}
            />
            <TextInputField
              label={translate('common.ui_topic')}
              value={newReelTopic}
              onChangeText={setNewReelTopic}
              isRtl={isRtl}
            />
            <TextInputField
              label={translate('common.ui_duration')}
              value={newReelDuration}
              onChangeText={setNewReelDuration}
              ltrValue
              isRtl={isRtl}
            />
          </>
        )}

        <TextInputField
          label={newMediaType === 'reel' ? (translate('common.ui_video_url')) : translate('common.ui_photo_url')}
          value={newMediaUrl}
          onChangeText={setNewMediaUrl}
          ltrValue
          isRtl={isRtl}
          placeholder="https://..."
        />

        <DrevoButton
          variant="primary"
          fullWidth
          loading={savingMedia}
          onPress={() => void handleAddMedia()}
          isRtl={isRtl}
        >
          {translate('common.ui_save_publish')}
        </DrevoButton>
      </DrevoModal>

      {/* Rejection / Cancellation Modal */}
      <DrevoModal
        visible={showRejectionModal}
        onClose={() => setShowRejectionModal(false)}
        isRtl={isRtl}
        title={translate('common.ui_mandatory_cancellation_reason')}
      >
        {REJECTION_REASONS_POLICY.map((p) => {
          const active = selectedReasonId === p.id;
          return (
            <TouchableOpacity accessibilityRole="button"
              key={p.id}
              onPress={() => setSelectedReasonId(p.id)}
              style={[styles.rejectOpt, active && styles.rejectOptActive]}
            >
              <Text style={[styles.rowTitle, rtlText(isRtl)]}>{isRtl ? p.titleAr : p.titleEn}</Text>
              <Text style={styles.rowSub}>
                {p.penaltyEgp > 0
                  ? translate('common.ui_penalty_value0_egp', { value0: String(p.penaltyEgp) })
                  : translate('common.ui_excused')}
              </Text>
            </TouchableOpacity>
          );
        })}

        <TextInputField
          label={translate('common.ui_additional_explanation')}
          value={customReasonNote}
          onChangeText={setCustomReasonNote}
          multiline
          numberOfLines={2}
          isRtl={isRtl}
        />

        <DrevoButton variant="danger" fullWidth onPress={handleConfirmRejection} isRtl={isRtl}>
          {translate('common.ui_confirm_cancellation')}
        </DrevoButton>
      </DrevoModal>

      {/* Resubmit Docs Modal */}
      <DrevoModal
        visible={showResubmitModal}
        onClose={() => setShowResubmitModal(false)}
        isRtl={isRtl}
        title={translate('common.ui_re_upload_requested_document')}
      >
        <TextInputField
          label={translate('common.ui_document_file_name')}
          value={resubmitFileName}
          onChangeText={setResubmitFileName}
          ltrValue
          isRtl={isRtl}
          placeholder="moroor_dual_pedal_cert_2026.pdf"
        />
        <TextInputField
          label={translate('common.ui_note_to_review_team')}
          value={resubmitNote}
          onChangeText={setResubmitNote}
          multiline
          numberOfLines={2}
          isRtl={isRtl}
        />
        <DrevoButton
          variant="primary"
          fullWidth
          loading={isResubmitting}
          onPress={() => void handleConfirmResubmit()}
          isRtl={isRtl}
        >
          {translate('common.ui_submit_for_audit')}
        </DrevoButton>
      </DrevoModal>

      {/* Child Modals */}
      <ReschedulePromptModal
        isOpen={Boolean(activeReschedulePrompt || selectedPromptForModal)}
        notification={activeReschedulePrompt || selectedPromptForModal}
        onClose={() => {
          dismissReschedulePrompt();
          setSelectedPromptForModal(null);
        }}
      />

      <BookingMeetingPointChatModal
        isOpen={showChatModal}
        onClose={() => {
          setShowChatModal(false);
          setChatAssignment(null);
        }}
        bookingId={
          chatAssignment?.assignedSessionId ||
          chatAssignment?.id ||
          activeSession?.id ||
          ''
        }
        currentRole={isCenterDriver ? 'center_driver' : 'instructor'}
        currentUserName={instructorProfile.name || (translate('common.ui_coach'))}
        partnerName={
          chatAssignment?.studentName ||
          activeSession?.studentName ||
          (translate('common.ui_student'))
        }
        pickupLocation={
          chatAssignment
            ? isRtl
              ? chatAssignment.locationAreaAr || chatAssignment.locationArea
              : chatAssignment.locationArea
            : activeSession
            ? isRtl
              ? activeSession.pickupLocationAr || activeSession.pickupLocation
              : activeSession.pickupLocation
            : 'Road 90 North, New Cairo'
        }
        recipientRole="student"
        recipientId={chatAssignment?.studentId || activeSession?.studentId || ''}
        requestId={chatAssignment?.id}
        driverId={instructorProfile.id}
        centerId={chatAssignment?.centerId || instructorProfile.centerId}
        studentId={chatAssignment?.studentId || activeSession?.studentId || ''}
      />

      {showReviewsModal && (
        <InstructorReviewsModal
          isOpen={showReviewsModal}
          onClose={() => setShowReviewsModal(false)}
          instructor={instructorProfile}
          isRtl={isRtl}
          onOpenWriteReview={() => setShowReviewsModal(false)}
        />
      )}

      <NotificationsSheet isOpen={showNotificationsOverlay} onClose={() => setShowNotificationsOverlay(false)} role="instructor" onOpenItem={() => { setShowNotificationsOverlay(false); setActiveTab('requests'); }} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DREVO_COLORS.canvas },
  flex1: { flex: 1, minWidth: 0 },
  scrollContent: { paddingBottom: 24 },
  topBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brandCluster: { alignItems: 'center', gap: 6 },
  roleTag: { fontSize: 11, fontWeight: '700', color: '#DCE4FF' },
  utilityRow: { alignItems: 'center', gap: 8 },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: DREVO_COLORS.amber,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.cobalt,
  },
  switchPill: {
    height: 36,
    paddingHorizontal: 10,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    gap: 5,
  },
  switchPillText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  accountBar: {
    padding: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 14,
  },
  accountBarLabel: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  accountSelectBox: {
    flex: 1,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
  },
  accountSelectText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.ink },
  identityRow: { alignItems: 'flex-start', gap: 12 },
  nameRow: { alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  heroName: { fontSize: 20, fontWeight: '800', color: '#FFFFFF' },
  statusVerified: { fontSize: 11, fontWeight: '700', color: '#A6E2C4' },
  statusDocs: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.amber },
  statusReview: { fontSize: 11, fontWeight: '700', color: '#DCE4FF' },
  heroSub: { fontSize: 12, fontWeight: '500', color: '#DCE4FF', marginTop: 4 },
  metricsRow: { alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  ratingBtn: { alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.amber },
  metricSep: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  metricText: { fontSize: 12, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  metricPass: { fontSize: 12, color: '#A6E2C4', fontWeight: '700' },
  durationChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    gap: 4,
  },
  durationChipText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },
  bodyOverlap: {
    marginTop: -38,
    paddingHorizontal: 16,
    gap: 14,
  },
  controlCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.cardLg,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 16,
    gap: 14,
    ...DREVO_SHADOWS.card,
  },
  onlineRow: { alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  onlineLeft: { flex: 1, minWidth: 0, alignItems: 'center', gap: 12 },
  powerBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineTitle: { fontSize: 15, fontWeight: '800', color: DREVO_COLORS.ink },
  onlineSub: { fontSize: 12, color: DREVO_COLORS.inkMuted, marginTop: 2 },
  switchTrack: {
    width: 56,
    height: 32,
    borderRadius: 16,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
  },
  balanceRow: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  balanceLabel: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  balanceVal: {
    fontSize: 22,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  balanceCurrency: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  editBtn: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 6,
  },
  editBtnText: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.cobalt },
  emptyPromptCard: {
    padding: 22,
    borderRadius: DREVO_RADII.cardLg,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    gap: 10,
    ...DREVO_SHADOWS.cardSubtle,
  },
  emptyPromptIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyPromptTitle: { fontSize: 14, fontWeight: '800', color: DREVO_COLORS.ink, textAlign: 'center' },
  emptyPromptDesc: { fontSize: 12, color: DREVO_COLORS.inkMuted, textAlign: 'center', lineHeight: 18 },
  centerBanner: {
    padding: 14,
    borderRadius: DREVO_RADII.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 10,
    alignItems: 'flex-start',
  },
  centerIconBox: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBannerTitle: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink },
  centerBannerDesc: { fontSize: 11, color: DREVO_COLORS.inkMuted, marginTop: 3 },
  docsReqCard: {
    padding: 14,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    gap: 10,
  },
  docsReqHead: { alignItems: 'flex-start', gap: 10 },
  docsReqIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.amberIcon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docsReqTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  docsReqSub: { fontSize: 11, color: DREVO_COLORS.amberTextDeep, marginTop: 2 },
  rescheduleTop: { alignItems: 'center', gap: 8 },
  rescheduleHeadText: { flex: 1, fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  rescheduleDesc: { fontSize: 12, color: 'rgba(255,255,255,0.88)', marginTop: 6 },
  rescheduleCta: {
    marginTop: 10,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rescheduleCtaText: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink },
  subSwitchWrap: {
    padding: 5,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.well,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  subSwitchBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  subSwitchBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
  },
  subSwitchText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  subSwitchTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  tabGap: { gap: 12 },
  sessionCard: {
    padding: 16,
    borderRadius: DREVO_RADII.cardLg,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
    ...DREVO_SHADOWS.card,
  },
  sessionHead: { alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sessionHeadLeft: { alignItems: 'center', gap: 6, flex: 1, minWidth: 0 },
  sessionHeadTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  netBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  netBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
    fontVariant: ['tabular-nums'],
  },
  sessionInfoBox: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  studentTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  sessionDateText: { fontSize: 11, color: DREVO_COLORS.inkMuted, marginTop: 2 },
  txBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  txBadgeText: { fontSize: 10, fontWeight: '800', color: DREVO_COLORS.cobalt },
  pickupRow: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  pickupText: { flex: 1, fontSize: 12, color: DREVO_COLORS.inkSecondary },
  liveGpsBanner: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  liveGpsText: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.emeraldBright, ...DREVO_TYPE.mono },
  proxBanner: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  proxOk: { backgroundColor: DREVO_COLORS.emeraldSoftAlt, borderColor: DREVO_COLORS.emeraldBorder },
  proxWait: { backgroundColor: DREVO_COLORS.amberSoft, borderColor: DREVO_COLORS.amberBorder },
  proxLeft: { flex: 1, alignItems: 'center', gap: 6 },
  proxText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.ink },
  proxDist: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink, ...DREVO_TYPE.mono },
  actionStack: { gap: 8 },
  actionBtnRow: { gap: 8 },
  noLessonBox: {
    padding: 24,
    borderRadius: DREVO_RADII.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  noLessonTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  noLessonSub: { fontSize: 11, color: DREVO_COLORS.inkMuted, textAlign: 'center' },
  sectionCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  broadcastCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 10,
  },
  nextSlotCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    gap: 10,
  },
  countChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  mutedCenter: { fontSize: 12, color: DREVO_COLORS.inkMuted, textAlign: 'center', paddingVertical: 12 },
  assignCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  slotMono: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.cobalt, ...DREVO_TYPE.mono },
  cardTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  cardSub: { fontSize: 11, color: DREVO_COLORS.inkMuted, marginTop: 2 },
  durBox: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 8,
  },
  durChipsRow: { flexWrap: 'wrap', gap: 6 },
  durChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
  },
  durChipActive: { backgroundColor: DREVO_COLORS.cobaltSoft, borderColor: DREVO_COLORS.cobalt },
  durChipText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkSecondary },
  durChipTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  dayCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  dayToggleBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  dayToggleOn: { backgroundColor: DREVO_COLORS.surfaceMuted },
  dayToggleOff: { backgroundColor: DREVO_COLORS.cobalt },
  dayToggleText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkSecondary },
  shiftsRow: { gap: 6 },
  shiftChip: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 6,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  shiftChipActive: { backgroundColor: DREVO_COLORS.cobaltSoft, borderColor: DREVO_COLORS.cobalt },
  shiftChipText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  shiftChipTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  rubricRow: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  rubricLabel: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.ink },
  scoreRow: { gap: 6 },
  scoreBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBtnActive: { backgroundColor: DREVO_COLORS.cobaltSoft, borderColor: DREVO_COLORS.cobalt },
  scoreBtnText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  scoreBtnTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  mediaRow: {
    padding: 10,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  mediaThumb: { width: 48, height: 40, borderRadius: 8 },
  rowTitle: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink },
  rowSub: { fontSize: 11, color: DREVO_COLORS.inkMuted, marginTop: 2 },
  trashBtn: { padding: 8 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoCard: {
    width: '48%',
    height: 92,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  photoImg: { width: '100%', height: '100%' },
  photoDelBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(10,18,48,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  credRow: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  credBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  credBadgeText: { fontSize: 10, fontWeight: '800', color: DREVO_COLORS.emeraldBright },
  bottomBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 16,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  bottomTabBtn: {
    flex: 1,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  bottomPill: {
    width: 52,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomPillActive: { backgroundColor: DREVO_COLORS.cobaltSoft },
  alertDot: {
    position: 'absolute',
    top: 5,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DREVO_COLORS.amberIcon,
  },
  bottomLabel: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  bottomLabelActive: { color: DREVO_COLORS.cobalt },
  driverPickCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  driverPickCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  errorBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  errorText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.crimson },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.ink },
  regionChipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  regionChip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  regionChipActive: { backgroundColor: DREVO_COLORS.cobaltSoft, borderColor: DREVO_COLORS.cobalt },
  regionChipText: { fontSize: 11, fontWeight: '600', color: DREVO_COLORS.inkSecondary },
  regionChipTextActive: { color: DREVO_COLORS.cobalt, fontWeight: '800' },
  rejectOpt: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 3,
  },
  rejectOptActive: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimson,
  },
});
