import { INITIAL_SKILLS } from '@core/data/seedCatalog';
import React, { useState, useEffect } from 'react';
import { useApp } from '@core/store/AppContext';
import { REJECTION_REASONS_POLICY } from '@core/data/seedCatalog';
import { ApiService } from '@core/api/apiService';
import {
  Car,
  ShieldCheck,
  Star,
  Clock,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Upload,
  Award,
  XCircle,
  AlertCircle,
  FileCheck,
  Power,
  Calendar,
  ChevronRight,
  Check,
  Bell,
  Lock,
  MessageSquare,
  User,
  PlusCircle,
  Film,
  Image as ImageIcon,
  Trash2,
  Building2,
  Sun,
  Sunset,
  Moon,
  Save,
  Edit3,
  X,
} from 'lucide-react';
import { ReschedulePromptModal } from './ReschedulePromptModal';
import {
  ReschedulePromptNotification,
  CenterBookingRequest,
  PartnerNotification,
  ShiftId,
  CenterDriverWorkingHour,
  CenterPoint,
} from '@core/types';
import {
  SHIFT_DEFINITIONS,
  ORDERED_WEEK_DAYS,
  inferShiftsFromWorkingHour,
  buildWorkingHoursFromDayShifts,
  buildAvailableSlotsFromWorkingHours,
} from '@core/booking/shiftSchedule';
import { CANONICAL_EGYPT_REGIONS, resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import {
  SESSION_DURATION_PRESETS,
  formatSessionDurationLabel,
  normalizeSessionDurationMinutes,
  resolveSessionDurationMinutes,
} from '@core/booking/sessionDuration';
import { EarningsPayoutsDashboard } from './EarningsPayoutsDashboard';
import { BookingMeetingPointChatModal } from '@features/chat/BookingMeetingPointChatModal';
import { DrevoNotificationsOverlay } from '@features/notifications/NotificationsModalOrDrawer';
import { InstructorReviewsModal } from '@features/learn/InstructorReviewsModal';
import { InstructorMediaSlider } from '@features/learn/InstructorMediaSlider';
import { COVER_PHOTO } from '@features/learn/InstructorMediaProfileModal';
import {
  validateEgyptCoordinates,
  validateSafeText,
  validateVehicleModel,
} from '@core/validation/egyptianValidation';
import {
  Avatar,
  DrevoLogo,
  EmptyState,
  ErrorBanner,
  LocationPointsEditor,
  SkeletonList,
  LogoUploadField,
  UrlInputField,
  readMediaFileAsDataUrl,
  isVideoMediaSource,
} from '@shared/ui';
import { useMobileNavigation } from '@navigation/MobileNavigationContext';
import markWhiteImg from '@assets/drevo/markWhite.png';
import { errorText } from '@core/utils/errorText';

export const InstructorDashboard: React.FC = () => {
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
    acceptReschedule,
    declineReschedule,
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
        if (assg?.assignedRequests) setCenterAssignments(assg.assignedRequests);
        else setCenterAssignments([]);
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
            ? isRtl
              ? `تم قبول طلب (${req.studentName}) وإظهار ملفك ومواعيدك للطالب فوراً!`
              : `Accepted request from ${req.studentName} — your profile & slots are now live for the student!`
            : isRtl
            ? `تم الاعتذار عن طلب (${req.studentName}).`
            : `Declined request from ${req.studentName}.`
        );
      } else {
        setShowBookingSuccessToast(
          isRtl ? res.errorAr || res.error || 'تعذر تنفيذ الإجراء' : res.error || 'Action failed'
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
            ? isRtl
              ? `تم تأكيد موعد الحصة #${item.sessionNumber} (${item.date} · ${item.timeSlot})!`
              : `Confirmed Lesson #${item.sessionNumber} (${item.date} · ${item.timeSlot})!`
            : isRtl
            ? `تم الاعتذار عن الحصة #${item.sessionNumber} وإشعار الطالب باختيار موعد آخر.`
            : `Declined Lesson #${item.sessionNumber}; student notified to pick another slot.`
        );
      } else {
        setShowBookingSuccessToast(res.error || 'Failed to respond to slot request.');
      }
    } finally {
      setRespondingNextSlotKey(null);
    }
  };

  useEffect(() => {
    loadTrainerDirectoryAndAssignments();
  }, [instructorProfile.id, instructorProfile.providerType, instructors.length]);

  const [selectedPromptForModal, setSelectedPromptForModal] = useState<ReschedulePromptNotification | null>(null);
  /** Students can book a coach only after the documents are approved. Working hours are set in the Schedule tab. */
  const isBookable = instructorProfile.status === 'active';
  const [showNotificationsOverlay, setShowNotificationsOverlay] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'schedule' | 'grading' | 'wallet' | 'media' | 'credentials'>('requests');
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [chatAssignment, setChatAssignment] = useState<CenterBookingRequest | null>(null);
  const [showReviewsModal, setShowReviewsModal] = useState<boolean>(false);
  const [showAddMediaModal, setShowAddMediaModal] = useState<boolean>(false);
  const [newMediaType, setNewMediaType] = useState<'reel' | 'photo'>('reel');
  const [newReelTitle, setNewReelTitle] = useState<string>('');
  const [newReelTopic, setNewReelTopic] = useState<string>('Parallel Parking');
  const [newReelDuration, setNewReelDuration] = useState<string>('0:45');
  const [newMediaUrl, setNewMediaUrl] = useState<string>('');
  const [mediaUploadError, setMediaUploadError] = useState<string | null>(null);
  const [savingMedia, setSavingMedia] = useState<boolean>(false);

  // Driver Self-Profile, Logo/Avatar & Canonical Location Editor Modal State
  const [showEditProfileModal, setShowEditProfileModal] = useState<boolean>(false);
  const [savingProfileEdit, setSavingProfileEdit] = useState<boolean>(false);
  const [profileEditError, setProfileEditError] = useState<string | null>(null);
  const [profileEditForm, setProfileEditForm] = useState({
    avatar: instructorProfile.avatar || '',
    locationArea: resolveAreaBilingualLabels(instructorProfile.locationArea || instructorProfile.locationAreaAr).en,
    vehicleModel: instructorProfile.vehicleModel || '',
    bio: instructorProfile.bio || '',
    bioAr: instructorProfile.bioAr || '',
    address: instructorProfile.address || '',
    coordinates:
      instructorProfile.coordinates ||
      (typeof instructorProfile.lat === 'number' && typeof instructorProfile.lng === 'number'
        ? { lat: instructorProfile.lat, lng: instructorProfile.lng }
        : undefined),
    points: Array.isArray(instructorProfile.points) ? instructorProfile.points : ([] as CenterPoint[]),
    sessionDurationMinutes: resolveSessionDurationMinutes(instructorProfile),
  });

  // Working Hours & 3-Shift State (Sat - Fri) synchronized with SQLite instructor profile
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

  // Resubmit missing documents modal state
  const [showResubmitModal, setShowResubmitModal] = useState<boolean>(false);
  const [resubmitFileName, setResubmitFileName] = useState<string>('');
  const [resubmitNote, setResubmitNote] = useState<string>('');
  const [isResubmitting, setIsResubmitting] = useState<boolean>(false);

  // Rejection modal state
  const [showRejectionModal, setShowRejectionModal] = useState<boolean>(false);
  const [selectedReasonId, setSelectedReasonId] = useState<string>('unexcused_conflict');
  const [customReasonNote, setCustomReasonNote] = useState<string>('');

  // Student grading rubric state
  const [gradingRubric, setGradingRubric] = useState<Record<string, number>>({});
  const [instructorFeedbackNotes, setInstructorFeedbackNotes] = useState('');
  useEffect(() => {
    setGradingRubric({});
    setInstructorFeedbackNotes('');
  }, [activeSession?.id]);


  const handleConfirmResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instructorProfile.id) return;
    setIsResubmitting(true);
    try {
      const noteToSend = resubmitNote.trim()
        ? `تم رفع المستند (${resubmitFileName || 'مستند مرفق'}): ${resubmitNote.trim()}`
        : `تم إعادة رفع المستند المطلوب (${resubmitFileName || 'مستند مرفق'})`;

      const ok = await ApiService.updateInstructorStatus(instructorProfile.id, 'pending', false, noteToSend);
      if (ok) {
        setInstructorProfile((prev) => ({
          ...prev,
          status: 'pending',
          adminNotes: noteToSend,
        }));
        setShowBookingSuccessToast(
          isRtl
            ? 'تم رفع المستند بنجاح وتحديث حالة الطلب إلى قيد المراجعة الإدارية!'
            : 'Document re-uploaded successfully and sent for administrative audit!'
        );
        setShowResubmitModal(false);
        setResubmitNote('');
        setResubmitFileName('');
        await refreshAllDataFromDb();
      }
    } catch (err) {
      console.error('Failed to resubmit doc:', errorText(err));
    } finally {
      setIsResubmitting(false);
    }
  };

  /** New times students asked for. The original time stays reserved until the coach answers. */
  const blockedSlots = rescheduleNotifications.filter((n) => n.status === 'pending').map((n) => ({ slotKey: n.slotKey, date: n.proposedDate, timeSlot: n.proposedTime, blockedForStudentName: n.studentName, blockedAt: n.createdAt }));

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
      const generatedSlots = buildAvailableSlotsFromWorkingHours(instructorProfile.id, workingHours, 10, durMinutes);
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
          isRtl
            ? 'تم حفظ فترات عملك وتحديث ظهورك في فلتر الطلاب بنجاح!'
            : 'Weekly shift availability saved & synced for students!'
        );
      } else {
        setShowBookingSuccessToast(
          isRtl ? 'تعذر حفظ الجدول، يرجى المحاولة مرة أخرى' : 'Could not save schedule, please try again'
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

  const handleSaveDriverProfileEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instructorProfile.id) return;
    setProfileEditError(null);

    if (profileEditForm.vehicleModel.trim()) {
      const modelCheck = validateVehicleModel(profileEditForm.vehicleModel);
      if (!modelCheck.valid) {
        setProfileEditError(
          isRtl ? modelCheck.errorAr || 'موديل السيارة غير صالح' : modelCheck.errorEn || 'Invalid vehicle model'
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
          isRtl ? bioCheck.errorAr || 'النص غير صالح' : bioCheck.errorEn || 'Invalid bio text'
        );
        return;
      }
    }

    if (profileEditForm.address.trim()) {
      const addrCheck = validateSafeText(profileEditForm.address, {
        labelEn: 'Address',
        labelAr: 'العنوان',
        maxLen: 200,
      });
      if (!addrCheck.valid) {
        setProfileEditError(
          isRtl ? addrCheck.errorAr || 'العنوان غير صالح' : addrCheck.errorEn || 'Invalid address'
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
          isRtl ? coordCheck.errorAr || 'الإحداثيات خارج نطاق مصر' : coordCheck.errorEn || 'Coordinates must be inside Egypt'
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
        const merged = res.instructor ? { ...instructorProfile, ...res.instructor } : { ...instructorProfile, ...patch };
        setInstructorProfile(merged);
        if (!isCenterDriver && patch.sessionDurationMinutes) {
          setSelectedDurationMinutes(patch.sessionDurationMinutes);
        }
        await refreshAllDataFromDb();
        setShowEditProfileModal(false);
        setShowBookingSuccessToast(
          isRtl
            ? 'تم حفظ شعار الكابتن وموقع الخدمة وتحديثها في تطبيق المتدرب!'
            : 'Driver logo, location & vehicle info saved & synced to customers!'
        );
      } else {
        setProfileEditError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ التعديلات'
            : res.error || 'Failed to save changes'
        );
      }
    } finally {
      setSavingProfileEdit(false);
    }
  };

  const handleAddMedia = async (e: React.FormEvent) => {
    e.preventDefault();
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
          thumbnail: isVideoMediaSource(src) ? fallbackThumb : src,
          videoUrl: src,
          viewsCount: 120,
          topic: newReelTopic,
          topicAr: topicMapAr[newReelTopic] || 'مهارات الطريق',
        };
        const currentReels = instructorProfile.videoReels || [];
        const updatedReels = [newReel, ...currentReels];
        const videoLinks = updatedReels.map((r) => r.videoUrl || r.thumbnail).filter(Boolean);
        const updatedProfile = {
          ...instructorProfile,
          videoReels: updatedReels,
          videoLinks,
        };
        setInstructorProfile(updatedProfile);
        await ApiService.updateInstructorProfile(instructorProfile.id, {
          videoReels: updatedReels,
          videoLinks,
        });
        await refreshAllDataFromDb();
        setShowBookingSuccessToast(
          isRtl ? 'تمت إضافة فيديو الشرح وحفظه بملف الكابتن بنجاح!' : 'Video reel added & published to customer profile!'
        );
      } else {
        const currentPhotos =
          instructorProfile.imageUrls && instructorProfile.imageUrls.length > 0
            ? instructorProfile.imageUrls
            : instructorProfile.galleryPhotos && instructorProfile.galleryPhotos.length > 0
            ? instructorProfile.galleryPhotos
            : [];
        const updatedPhotos = [newMediaUrl.trim(), ...currentPhotos];
        const updatedProfile = {
          ...instructorProfile,
          galleryPhotos: updatedPhotos,
          imageUrls: updatedPhotos,
        };
        setInstructorProfile(updatedProfile);
        await ApiService.updateInstructorProfile(instructorProfile.id, {
          galleryPhotos: updatedPhotos,
          imageUrls: updatedPhotos,
        });
        await refreshAllDataFromDb();
        setShowBookingSuccessToast(
          isRtl ? 'تمت إضافة صورة السيارة لملف الكابتن بنجاح!' : 'Vehicle photo added & published to customer profile!'
        );
      }

      setShowAddMediaModal(false);
      setNewMediaUrl('');
      setNewReelTitle('');
      setMediaUploadError(null);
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
    const updatedProfile = {
      ...instructorProfile,
      galleryPhotos: updatedPhotos,
      imageUrls: updatedPhotos,
    };
    setInstructorProfile(updatedProfile);
    await ApiService.updateInstructorProfile(instructorProfile.id, {
      galleryPhotos: updatedPhotos,
      imageUrls: updatedPhotos,
    });
    await refreshAllDataFromDb();
    setShowBookingSuccessToast(isRtl ? 'تم حذف الصورة من المعرض' : 'Photo removed from gallery');
  };

  const handleRemoveReel = async (reelId: string) => {
    const currentReels = instructorProfile.videoReels || [];
    const updatedReels = currentReels.filter((r) => r.id !== reelId);
    const videoLinks = updatedReels.map((r) => r.videoUrl || r.thumbnail).filter(Boolean);
    const updatedProfile = {
      ...instructorProfile,
      videoReels: updatedReels,
      videoLinks,
    };
    setInstructorProfile(updatedProfile);
    await ApiService.updateInstructorProfile(instructorProfile.id, {
      videoReels: updatedReels,
      videoLinks,
    });
    await refreshAllDataFromDb();
    setShowBookingSuccessToast(isRtl ? 'تم حذف الفيديو من المعرض' : 'Video reel removed');
  };

  const unreadDriverNotifsCount = React.useMemo(() => {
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

  return (
    <div className="bg-[#F6F7FA] flex-1 min-h-0 flex flex-col overflow-hidden selection:bg-[#0044FC] selection:text-white yd-rise">
      <div data-coach-scroll-container className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-6">
        {/* Full-Bleed Drevo Cobalt Hero Header (Exact Student UI/UX Parity) */}
        <div className="yd-herohead text-white px-4 sm:px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-16 relative rounded-b-[28px] overflow-hidden shrink-0">
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 390 220"
          preserveAspectRatio="none"
          fill="none"
        >
          <path d="M-40 190C90 140 230 120 430 70V240H-40Z" fill="#FFFFFF" fillOpacity=".07" />
          <path d="M230 -20C290 65 350 140 440 195" stroke="#FFFFFF" strokeOpacity=".26" strokeWidth="1.2" />
        </svg>
        <img
          aria-hidden="true"
          src={markWhiteImg}
          alt=""
          className="pointer-events-none absolute top-16 end-5 w-[84px] h-auto opacity-[0.13]"
        />

        <div className="relative z-10 max-w-lg mx-auto space-y-4">
          {/* Top Utility Bar: Brand + Notifications + Portal Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <DrevoLogo variant="light" size="xs" />
              <span className="text-[11px] font-bold text-[#DCE4FF] whitespace-nowrap truncate">
                · {isRtl ? 'الكابتن' : 'Coach'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">

              <button
                type="button"
                data-testid="driver-notifications-btn"
                onClick={() => setShowNotificationsOverlay(true)}
                aria-label={isRtl ? 'الإشعارات' : 'Notifications'}
                className="relative w-9 h-9 rounded-full bg-white/14 hover:bg-white/24 border border-white/35 text-white flex items-center justify-center cursor-pointer yd-press shrink-0"
              >
                <Bell className="w-[17px] h-[17px]" />
                {unreadDriverNotifsCount > 0 && (
                  <span className="absolute top-1.5 end-1.5 w-2.5 h-2.5 rounded-full bg-[#FFB547] border-2 border-[#0044FC]" />
                )}
              </button>

              <button
                type="button"
                data-testid="mobile-account-switcher-btn"
                onClick={() => setShowAccountSheet(true)}
                className="h-9 px-2.5 rounded-full bg-white/14 hover:bg-white/24 border border-white/35 text-white text-[12px] font-bold flex items-center gap-1 cursor-pointer yd-press max-w-[116px]"
              >
                <User className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isRtl ? 'حسابي' : 'Account'}</span>
              </button>
            </div>
          </div>



          {/* Coach Profile Identity */}
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="shrink-0">
              <Avatar
                src={instructorProfile.avatar}
                name={isRtl ? instructorProfile.nameAr || instructorProfile.name : instructorProfile.name}
                size="lg"
                verified={Boolean(instructorProfile.verified)}
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h1 className="text-[20px] sm:text-[22px] leading-[26px] font-extrabold tracking-[-0.015em] text-white break-words min-w-0">
                  {isRtl ? instructorProfile.nameAr || instructorProfile.name : instructorProfile.name}
                </h1>
                {instructorProfile.status === 'active' && Boolean(instructorProfile.verified) ? (
                  <span className="text-[11px] font-bold text-[#A6E2C4] whitespace-nowrap">
                    ✓ {isRtl ? 'مدرب معتمد' : 'Verified'}
                  </span>
                ) : instructorProfile.status === 'docs_requested' ? (
                  <span className="text-[11px] font-bold text-[#FFB547] whitespace-nowrap">
                    · {isRtl ? 'استكمال أوراق' : 'Docs Requested'}
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-[#DCE4FF] whitespace-nowrap">
                    · {isRtl ? 'قيد المراجعة' : 'Under Review'}
                  </span>
                )}
              </div>

              <p className="text-[13px] leading-[18px] text-[#DCE4FF] font-medium flex flex-wrap items-center gap-x-1.5 gap-y-0.5 break-words">
                <span className="break-words">{instructorProfile.vehicleModel || (isRtl ? 'سيارة تدريب بدواسات مزدوجة' : 'Dual-Control Vehicle')}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-white min-w-0" data-testid="driver-profile-location">
                  <MapPin className="w-3.5 h-3.5 text-[#FFB547] shrink-0" />
                  <span className="break-words">
                    {isRtl
                      ? resolveAreaBilingualLabels(instructorProfile.locationAreaAr || instructorProfile.locationArea).ar
                      : resolveAreaBilingualLabels(instructorProfile.locationArea || instructorProfile.locationAreaAr).en}
                  </span>
                </span>
              </p>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5 text-[12px] text-white/90 tabular-nums">
                <button
                  type="button"
                  onClick={() => setShowReviewsModal(true)}
                  className="text-[#FFB547] font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
                  title={isRtl ? 'عرض تقييمات وآراء المتدربين' : 'View student reviews'}
                >
                  <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#FFB547] shrink-0" />
                  <span>{instructorProfile.rating || (isRtl ? 'جديد' : 'New')}</span>
                  <span className="text-white/90 font-semibold underline decoration-white/40">
                    ({instructorProfile.reviewsCount} {isRtl ? 'تقييم' : 'reviews'})
                  </span>
                </button>
                <span aria-hidden="true">·</span>
                <span>{instructorEarnings.completedCount} {isRtl ? 'حصة' : 'lessons'}</span>
                <span aria-hidden="true">·</span>
                <span className={instructorProfile.cancellationRate > 2 ? 'text-[#FFD1CE] font-bold' : 'text-white/80'}>
                  {isRtl ? 'إلغاء:' : 'Cancel:'} {instructorProfile.cancellationRate}%
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white font-bold text-[11px]">
                  <Clock className="w-3 h-3" />
                  <span>{formatSessionDurationLabel(resolveSessionDurationMinutes(instructorProfile), isRtl, true)}</span>
                </span>
                {Array.isArray(instructorProfile.points) && instructorProfile.points.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-white font-bold text-[11px]">
                    <MapPin className="w-3 h-3 text-[#4AE396]" />
                    <span>
                      {instructorProfile.points.length}{' '}
                      {isRtl ? 'نقاط تجمع' : 'pts'}
                    </span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Overlapping Floating Summary Card + Main Content (-mt-10 matching StudentLearnHome & StudentProfileView) */}
      <div className="-mt-10 px-4 sm:px-5 max-w-lg mx-auto space-y-4 relative z-10 w-full">
        {/* Floating Driver Control & Balance Card */}
        <div className="bg-white border border-[#E4E7EF] rounded-[24px] p-4 sm:p-5 yd-card-shadow space-y-3.5">
          {/* Online / Offline Switch Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div
                className={`w-11 h-11 rounded-[14px] flex items-center justify-center font-bold text-white transition-colors shrink-0 ${
                  isBookable ? 'bg-[#0B8A4E]' : 'bg-[#5F6582]'
                }`}
              >
                <Power className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-extrabold text-[15px] leading-[20px] text-[#0A1230] break-words">
                  {isBookable ? (isRtl ? 'حسابك نشط' : 'Your account is active') : isRtl ? 'حسابك قيد المراجعة' : 'Your account is under review'}
                </h2>
                <p className="text-[12px] leading-[17px] text-[#5F6582] break-words mt-0.5">
                  {isBookable ? (isRtl ? 'يمكن للمتدربين حجزك في مواعيد عملك.' : 'Students can book you during your working hours.') : isRtl ? 'سنرسل لك إشعاراً بعد مراجعة أوراقك.' : 'We will notify you after we review your documents.'}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E4E7EF] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-[11px] font-bold text-[#5F6582] block">
                {isRtl ? 'الرصيد المتاح للسحب' : 'Available Balance'}
              </span>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono tabular-nums text-[22px] leading-[28px] font-black text-[#0A1230]">
                  {instructorEarnings.pendingPayoutEgp.toLocaleString()}{' '}
                  <span className="text-[12px] font-bold font-sans text-[#5F6582]">{isRtl ? 'ج.م' : 'EGP'}</span>
                </span>
                {instructorProfile.penaltyFinesTotalEgp > 0 && (
                  <span className="text-[11px] text-[#B42318] font-mono tabular-nums font-bold">
                    (-{instructorProfile.penaltyFinesTotalEgp} {isRtl ? 'ج.م غرامات' : 'EGP Fines'})
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              data-testid="driver-edit-profile-btn"
              onClick={openEditProfileModal}
              className="min-h-[44px] px-3.5 py-2 rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer yd-press shrink-0 transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isCenterDriver
                  ? isRtl
                    ? 'الشعار والمنطقة'
                    : 'Logo & Location'
                  : isRtl
                  ? 'الخريطة، النقاط والمدة'
                  : 'Map, Points & Duration'}
              </span>
            </button>
          </div>
        </div>

        {/* Empty DB Onboarding Prompt */}
        {!instructorProfile.id && (
          <div className="bg-white border border-dashed border-[#D6E0FF] rounded-[24px] p-6 text-center space-y-3 yd-card-shadow">
            <div className="w-14 h-14 rounded-[18px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center mx-auto">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#0A1230]">
                {isRtl ? 'لم تسجل حساب كابتن بعد' : 'No Instructor Registered Yet'}
              </h3>
              <p className="text-xs text-[#5F6582] mt-1 max-w-sm mx-auto break-words">
                {isRtl
                  ? 'سجل حسابك كمدرب معتمد لتبدأ باستقبال حجوزات المتدربين في منطقتك فورياً.'
                  : 'Register as a certified instructor with your vehicle to accept student sessions.'}
              </p>
            </div>
            <button
              type="button"
              onClick={startInstructorOnboarding}
              className="min-h-[48px] px-5 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs inline-flex items-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press transition-all cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>{isRtl ? 'تسجيل كابتن جديد الآن' : 'Register Instructor Now'}</span>
            </button>
          </div>
        )}

        {/* Separated Center-Affiliated Driver Banner */}
        {isCenterDriver && (
          <div className="p-4 rounded-[20px] bg-white border border-[#D6E0FF] flex items-start gap-3 text-xs yd-card-subtle">
            <div className="w-10 h-10 rounded-[14px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-extrabold text-[#0A1230] break-words">
                  {isRtl ? 'حساب مدرب تابع لمركز تدريب' : 'Center-Affiliated Driver Account'}
                </span>
                <span className="text-[#0044FC] text-[11px] font-bold break-words">
                  · {isRtl ? instructorProfile.centerNameAr || instructorProfile.centerName : instructorProfile.centerName || 'Partner Center'}
                </span>
              </div>
              <p className="text-[11px] text-[#5F6582] mt-1 leading-relaxed break-words">
                {isRtl
                  ? 'تعرض هذه الواجهة الحجوزات المسندة إليك من المركز وجدولك المعتمد فقط.'
                  : 'Showing only your center-assigned bookings and confirmed schedule.'}
              </p>
            </div>
          </div>
        )}

        {/* Docs Requested Banner */}
        {instructorProfile.status === 'docs_requested' && (
          <div
            data-testid="docs-requested-banner"
            className="p-4 rounded-[20px] bg-[#FFF4DC] border border-[#F5DFA8] text-[#7A4D00] space-y-3 yd-card-subtle dm-animate-in"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-[12px] bg-[#C27803] text-white flex items-center justify-center shrink-0 mt-0.5">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm text-[#0A1230] break-words">
                  {isRtl ? 'إجراء مطلوب: طلب استكمال مستندات من إدارة المنصة' : 'Action Required: Missing Documents Requested'}
                </h4>
                <p className="text-xs text-[#7A4D00] mt-1 leading-relaxed break-words">
                  <span className="font-semibold text-[#0A1230]">{isRtl ? 'المستند المطلوب / ملاحظة الإدارة: ' : 'Requested Document: '}</span>
                  {instructorProfile.adminNotes || (isRtl ? 'يرجى مراجعة وتحديث أوراقك الثبوتية وتراخيص السيارة.' : 'Please review and re-upload the requested verification credentials.')}
                </p>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-end">
              <button
                data-testid="open-resubmit-doc-modal-btn"
                onClick={() => setShowResubmitModal(true)}
                className="w-full sm:w-auto min-h-[48px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span className="break-words">{isRtl ? 'إعادة رفع المستند المطلوب وتحديث الطلب' : 'Re-upload Document & Resubmit'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Pending Reschedule Notifications Banner */}
        {(() => {
          const pendingNotifs = rescheduleNotifications.filter((n) => n.status === 'pending');
          if (pendingNotifs.length === 0) return null;
          const currentNotif = pendingNotifs[0];
          return (
            <div className="p-4 sm:p-5 rounded-[24px] yd-herohead text-white space-y-3 relative overflow-hidden yd-card-shadow dm-animate-in">
              <svg className="pointer-events-none absolute -bottom-8 inset-x-0 w-full h-28 opacity-75" viewBox="0 0 390 140" fill="none">
                <path d="M-20 96 C90 42 190 120 300 72 C360 46 395 62 415 72 L415 150 L-20 150 Z" fill="white" fillOpacity=".07" />
                <path d="M-15 62 C75 94 185 26 285 52 C345 68 380 42 410 34" stroke="white" strokeOpacity=".22" strokeWidth="1.5" />
              </svg>
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-[14px] bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-5 h-5 text-[#FFB547]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-extrabold text-sm leading-tight break-words">
                        {isRtl ? 'طلب إعادة جدولة موعد حصة بانتظار ردك' : 'Pending Reschedule Request'}
                      </h4>
                      <span className="px-2 py-0.5 rounded-[8px] text-[10px] font-bold bg-[#FFB547] text-[#0A1230] uppercase shrink-0">
                        {isRtl ? 'مطلوب إجراء' : 'Action Required'}
                      </span>
                    </div>
                    <p className="text-xs text-white/85 mt-1 leading-relaxed break-words">
                      {isRtl
                        ? `المتدرب ${currentNotif.studentName} يطلب نقل الحصة إلى: ${currentNotif.proposedDate} (${currentNotif.proposedTime}). الموعد مجمد حالياً ولن يتمكن أي متدرب آخر من حجزه حتى الرد.`
                        : `${currentNotif.studentName} requested to reschedule to: ${currentNotif.proposedDate} (${currentNotif.proposedTime}). Slot is blocked across Cairo & Giza.`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedPromptForModal(currentNotif)}
                  className="w-full sm:w-auto min-h-[46px] px-4 py-2.5 rounded-[14px] bg-white hover:bg-[#F0F2F7] text-[#0A1230] font-extrabold text-xs yd-press transition-all shrink-0 cursor-pointer"
                >
                  {isRtl ? 'اتخاذ القرار (قبول / اعتذار)' : 'Review & Decide'}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Contextual sub-switch within Lessons: Active Lessons vs Student Skill Rubric */}
        {(activeTab === 'requests' || activeTab === 'grading') && (
          <div className="flex items-center gap-1.5 p-1.5 bg-[#E9ECF3] border border-[#E4E7EF] rounded-[18px] text-[12px]">
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className={`flex-1 min-h-[42px] py-2 px-3.5 rounded-[13px] border flex items-center justify-center gap-1.5 transition-all yd-press cursor-pointer text-center leading-snug break-words ${
                activeTab === 'requests'
                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-extrabold'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230] font-semibold'
              }`}
            >
              <Car className="w-4 h-4 shrink-0" />
              <span>{isRtl ? 'الحصص والطلبات المباشرة' : 'Active Lessons & Requests'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('grading')}
              className={`flex-1 min-h-[42px] py-2 px-3.5 rounded-[13px] border flex items-center justify-center gap-1.5 transition-all yd-press cursor-pointer text-center leading-snug break-words ${
                activeTab === 'grading'
                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-extrabold'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230] font-semibold'
              }`}
            >
              <Award className="w-4 h-4 shrink-0" />
              <span>{isRtl ? 'نموذج تقييم الطالب' : 'Student Skill Rubric'}</span>
            </button>
          </div>
        )}

      {/* TAB 1: SESSIONS & INBOUND REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-3">
          {/* Incoming Reschedule Request Card */}
          {activeSession && activeSession.status === 'reschedule_requested' && (
            <div className="p-4 rounded-[20px] bg-[#FFF4DC] border border-[#F5DFA8] space-y-3 yd-card-subtle dm-animate-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#7A4D00] flex items-center gap-1.5 min-w-0">
                  <AlertCircle className="w-4 h-4 text-[#C27803] shrink-0" />
                  <span className="break-words">{isRtl ? 'طلب تغيير موعد الحصة من المتدرب:' : 'Inbound Reschedule Request:'}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFE4A0] text-[#7A4D00] border border-[#F5DFA8] shrink-0">
                  {isRtl ? 'يتطلب قرارك' : 'Action Required'}
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-[#F5DFA8] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-extrabold text-sm text-[#0A1230] break-words">
                      {activeSession.studentName}
                    </h4>
                    <span className="text-[11px] text-[#5F6582] block break-words">
                      {isRtl ? 'المتدرب يطلب موعداً جديداً' : 'Student proposes a new lesson slot'}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF] font-extrabold shrink-0">
                    {activeSession.transmission === 'manual' ? (isRtl ? 'مانيوال' : 'MANUAL') : (isRtl ? 'أوتوماتيك' : 'AUTOMATIC')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E4E7EF] text-xs">
                  <div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] min-w-0">
                    <span className="text-[10px] text-[#5F6582] block font-bold">
                      {isRtl ? 'الموعد الحالي:' : 'Current Slot:'}
                    </span>
                    <span className="font-bold text-[#3D4466] text-[11px] line-through block mt-0.5 tabular-nums break-words">
                      {activeSession.date}
                    </span>
                    <span className="text-[10px] text-[#5F6582] font-mono tabular-nums break-words block">
                      {activeSession.timeSlot || activeSession.time}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-[#E6F6EE] border border-[#A6E2C4] min-w-0">
                    <span className="text-[10px] text-[#0B8A4E] block font-bold">
                      {isRtl ? 'الموعد الجديد المطلوب:' : 'Requested New Slot:'}
                    </span>
                    <span className="font-extrabold text-[#0A1230] text-[11px] block mt-0.5 tabular-nums break-words">
                      {activeSession.rescheduleRequestedDate || (isRtl ? 'تاريخ جديد' : 'New Date')}
                    </span>
                    <span className="text-[10px] text-[#0B8A4E] font-mono font-bold tabular-nums break-words block">
                      {activeSession.rescheduleRequestedTime || (isRtl ? 'توقيت جديد' : 'New Time')}
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-1.5 text-xs text-[#3D4466] pt-1">
                  <MapPin className="w-3.5 h-3.5 text-[#B42318] shrink-0 mt-0.5" />
                  <span className="min-w-0 break-words">{isRtl ? activeSession.pickupLocationAr : activeSession.pickupLocation}</span>
                </div>
              </div>

              {/* Accept or Decline buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => acceptReschedule(activeSession.id)}
                  className="flex-1 min-w-[140px] min-h-[44px] py-2.5 px-4 rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs dm-press transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'الموافقة على الموعد الجديد' : 'Accept New Time'}</span>
                </button>

                <button
                  onClick={() => declineReschedule(activeSession.id)}
                  className="min-h-[44px] py-2.5 px-4 rounded-xl bg-white hover:bg-[#FDECEA] text-[#B42318] border border-[#F5C2C0] font-bold text-xs flex items-center justify-center gap-1 transition-colors dm-press cursor-pointer"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'رفض / إبقاء السابق' : 'Decline'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Active / Confirmed Lesson Card */}
          {activeSession && activeSession.status !== 'cancelled' ? (
            <div className="p-4 rounded-[24px] bg-white border border-[#E4E7EF] space-y-3 yd-card-shadow">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5 min-w-0">
                  <Clock className="w-4 h-4 text-[#0044FC] shrink-0" />
                  <span className="break-words">
                    {activeSession.status === 'confirmed'
                      ? isRtl
                        ? 'حصة تدريبية مؤكدة بانتظار التنفيذ'
                        : 'Confirmed Scheduled Lesson'
                      : isRtl
                      ? 'طلب حصة تدريبية بانتظار تأكيدك'
                      : 'Lesson Request Awaiting Confirmation'}
                  </span>
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                      activeSession.status === 'confirmed'
                        ? 'bg-[#E6F6EE] text-[#0B8A4E] border-[#A6E2C4]'
                        : 'bg-[#FFF4DC] text-[#7A4D00] border-[#F5DFA8]'
                    }`}
                  >
                    {activeSession.status === 'confirmed'
                      ? isRtl
                        ? '✓ مؤكد'
                        : '✓ Confirmed'
                      : isRtl
                      ? '⏳ بانتظار التأكيد'
                      : '⏳ Pending'}
                  </span>
                  <span className="font-mono tabular-nums text-xs font-extrabold text-[#0B8A4E] bg-[#E6F6EE] px-2.5 py-0.5 rounded-full border border-[#A6E2C4] whitespace-nowrap">
                    +{activeSession.earningsEgp} {isRtl ? 'ج.م صافي' : 'EGP Net'}
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-extrabold text-sm text-[#0A1230] break-words">
                      {activeSession.studentName}
                    </h4>
                    <span className="text-[11px] text-[#5F6582] tabular-nums block break-words">
                      {activeSession.date} · {activeSession.durationMinutes} {isRtl ? 'دقيقة' : 'mins'}
                    </span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-lg bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF] font-extrabold shrink-0">
                    {activeSession.transmission === 'manual' ? (isRtl ? 'مانيوال' : 'MANUAL') : (isRtl ? 'أوتوماتيك' : 'AUTOMATIC')}
                  </span>
                </div>

                <div className="flex items-start gap-1.5 text-xs text-[#3D4466] pt-2 border-t border-[#E4E7EF]">
                  <MapPin className="w-3.5 h-3.5 text-[#B42318] shrink-0 mt-0.5" />
                  <span className="min-w-0 break-words">{isRtl ? activeSession.pickupLocationAr : activeSession.pickupLocation}</span>
                </div>

                {activeSession.studentLat != null && activeSession.studentLng != null && (
                  <div
                    data-testid="instructor-student-live-gps"
                    className="p-2.5 rounded-xl bg-[#E6F6EE] border border-[#A6E2C4] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0A1230]"
                  >
                    <span className="font-semibold flex items-center gap-1.5 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                      <span className="break-words">
                        {isRtl ? 'موقع المتدرب المباشر:' : 'Student Live GPS:'}{' '}
                        <strong dir="ltr" className="font-mono tabular-nums text-[#0B8A4E]">
                          {Number(activeSession.studentLat).toFixed(5)}, {Number(activeSession.studentLng).toFixed(5)}
                        </strong>
                      </span>
                    </span>
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${activeSession.studentLat}&mlon=${activeSession.studentLng}#map=16/${activeSession.studentLat}/${activeSession.studentLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-extrabold text-[#0B8A4E] hover:underline shrink-0"
                    >
                      {isRtl ? 'فتح على الخريطة ↗' : 'View on Map ↗'}
                    </a>
                  </div>
                )}
              </div>

              {/* Actions: Grade & Complete, Chat Meeting Point, Decline */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {(() => {
                  const unreadChatCount = partnerNotifications.filter(
                    (n) =>
                      !n.isRead &&
                      n.eventType === 'chat_message' &&
                      (n.recipientId === instructorProfile.id ||
                        n.recipientRole === 'independent_driver' ||
                        n.recipientRole === 'center_driver')
                  ).length;
                  return (
                    <button
                      onClick={() => {
                        setChatAssignment(null);
                        setShowChatModal(true);
                      }}
                      className="min-h-[44px] py-2.5 px-3.5 rounded-[14px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors yd-press cursor-pointer"
                      title={isRtl ? 'تنسيق نقطة اللقاء مع المتدرب' : 'Coordinate Meeting Point'}
                    >
                      <MessageSquare className="w-4 h-4 text-[#0044FC] shrink-0" />
                      <span>{isRtl ? 'تنسيق نقطة اللقاء' : 'Meeting Chat'}</span>
                      {unreadChatCount > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#B42318] text-white text-[10px] font-mono font-bold tabular-nums">
                          {unreadChatCount}
                        </span>
                      )}
                    </button>
                  );
                })()}

                {(activeSession.status === 'upcoming' || activeSession.status === 'requested') && (
                  <button
                    type="button"
                    data-testid="confirm-lesson-btn"
                    onClick={() => confirmSessionByCoach(activeSession.id)}
                    className="flex-1 min-w-[160px] min-h-[48px] py-2.5 px-3 rounded-[14px] bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs yd-press cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{isRtl ? 'تأكيد الحصة وإرسال إشعار للطالب' : 'Confirm Lesson & Push Notify'}</span>
                  </button>
                )}

                {activeSession.status === 'confirmed' && (
                  <button
                    type="button"
                    data-testid="start-lesson-btn"
                    onClick={() => void setLessonStatus(activeSession.id, 'in_progress')}
                    className="flex-1 min-w-[160px] min-h-[48px] py-2.5 px-3 rounded-[14px] bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs yd-press cursor-pointer"
                  >
                    <Car className="w-4 h-4 shrink-0" />
                    <span>{isRtl ? 'بدء الحصة' : 'Start lesson'}</span>
                  </button>
                )}
                {activeSession.status === 'confirmed' && activeSession.startsAt && Date.now() > Date.parse(activeSession.startsAt) + 15 * 60_000 && (
                  <button
                    type="button"
                    data-testid="no-show-btn"
                    onClick={() => void setLessonStatus(activeSession.id, 'no_show')}
                    className="min-h-[48px] py-2.5 px-3.5 rounded-[14px] bg-[#FFF4DC] text-[#7A4D00] border border-[#F5DFA8] font-bold text-xs yd-press cursor-pointer"
                  >
                    {isRtl ? 'المتدرب لم يحضر' : 'Student did not come'}
                  </button>
                )}

                <button
                  onClick={() => setActiveTab('grading')}
                  className="flex-1 min-w-[160px] min-h-[48px] py-2.5 px-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press cursor-pointer"
                >
                  <Award className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'تقييم مهارات الطالب وإنهاء الحصة' : 'Grade Student & Complete'}</span>
                </button>

                <button
                  onClick={() => setShowRejectionModal(true)}
                  className="min-h-[48px] py-2.5 px-3.5 rounded-[14px] bg-[#F0F2F7] hover:bg-[#FDECEA] text-[#B42318] border border-[#E4E7EF] hover:border-[#F5C2C0] font-bold text-xs flex items-center justify-center gap-1 transition-colors yd-press cursor-pointer"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'اعتذار / إلغاء' : 'Decline'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center bg-white border border-[#E4E7EF] rounded-[20px] text-[#5F6582] yd-card-subtle">
              <Car className="w-8 h-8 mx-auto mb-2 text-[#5F6582]" />
              <p className="text-xs font-extrabold text-[#0A1230]">
                {isRtl ? 'لا توجد حصص نشطة حالياً' : 'No active lessons in progress'}
              </p>
              <p className="text-[11px] text-[#5F6582] mt-1">
                {isRtl ? 'أنت متصل ومؤهل لاستقبال حجوزات الطلاب المباشرة.' : 'You are online and eligible to receive new student reservations.'}
              </p>
            </div>
          )}

          {/* Center Driver Assignments & Notifications (Strictly separated from independent market) */}
          {isCenterDriver ? (
            <div className="space-y-3">
              {centerDriverNotifications.filter((n) => !n.isRead).length > 0 && (
                <div className="p-3.5 rounded-2xl bg-[#EBF0FF] border border-[#D6E0FF] space-y-2">
                  <span className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5">
                    <Bell className="w-4 h-4 text-[#0044FC]" />
                    <span>{isRtl ? 'إشعارات التعيين من المركز' : 'Center Assignment Alerts'}</span>
                  </span>
                  {centerDriverNotifications
                    .filter((n) => !n.isRead)
                    .map((n) => (
                      <div key={n.id} className="p-2.5 rounded-xl bg-white border border-[#D6E0FF] flex items-start justify-between gap-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-[#0A1230] block break-words">{isRtl ? n.titleAr : n.titleEn}</span>
                          <span className="text-[11px] text-[#3D4466] block break-words">{isRtl ? n.messageAr : n.messageEn}</span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await ApiService.markNotificationRead(n.id);
                            loadTrainerDirectoryAndAssignments();
                          }}
                          className="text-[10px] font-bold text-[#0044FC] hover:underline shrink-0 cursor-pointer"
                        >
                          {isRtl ? 'قراءة' : 'Ack'}
                        </button>
                      </div>
                    ))}
                </div>
              )}

              <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-3 yd-card-subtle">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5 min-w-0">
                    <Building2 className="w-4 h-4 text-[#0044FC] shrink-0" />
                    <span className="break-words">{isRtl ? 'الحجوزات المسندة إليك من المركز:' : 'Center-Assigned Lessons:'}</span>
                  </span>
                  <span className="text-[10px] font-mono tabular-nums font-bold px-2.5 py-0.5 rounded-full bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF] shrink-0">
                    {centerAssignments.length} {isRtl ? 'تعيينات' : 'assigned'}
                  </span>
                </div>

                {loadingAssignments ? (
                  <SkeletonList rows={2} />
                ) : centerAssignments.length === 0 ? (
                  <EmptyState
                    icon={<Calendar className="w-6 h-6" />}
                    title={isRtl ? 'لا توجد حجوزات مسندة لك من المركز حالياً' : 'No Center Assignments Yet'}
                    description={
                      isRtl
                        ? 'عندما يرشحك مدير المركز ويختار المتدرب موعدك المؤكد، سيظهر هنا فوراً.'
                        : 'When your center manager proposes your confirmed slot and a student confirms, it appears here.'
                    }
                  />
                ) : (
                  <div className="space-y-2.5">
                    {centerAssignments.map((assg) => (
                      <div
                        key={assg.id}
                        className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-extrabold text-[#0A1230] break-words">{assg.studentName}</span>
                              <span className="px-1.5 py-0.5 rounded-md bg-[#EBF0FF] text-[#0044FC] text-[10px] font-bold border border-[#D6E0FF] break-words">
                                {isRtl ? assg.centerNameAr : assg.centerName}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#3D4466] mt-0.5 flex flex-wrap items-center gap-1.5 break-words">
                              <span>
                                {isRtl
                                  ? assg.serviceType === 'package'
                                    ? 'باقة تدريبية'
                                    : assg.serviceType === 'assessment'
                                    ? 'تقييم مستوى'
                                    : assg.serviceType
                                  : assg.serviceType}{' '}
                                · {isRtl ? assg.locationAreaAr || assg.locationArea : assg.locationArea} ·
                              </span>
                              <span dir="ltr" className="font-mono tabular-nums">{assg.studentPhone}</span>
                            </p>
                            {assg.selectedSlot && (
                              <p dir="ltr" className="text-[11px] font-mono tabular-nums font-bold text-[#0044FC] mt-1 inline-block">
                                {assg.selectedSlot.date} · {assg.selectedSlot.timeSlot}
                              </p>
                            )}
                            {(assg as any).studentLat != null && (assg as any).studentLng != null && (
                              <div className="mt-1">
                                <a
                                  href={`https://www.openstreetmap.org/?mlat=${(assg as any).studentLat}&mlon=${(assg as any).studentLng}#map=16/${(assg as any).studentLat}/${(assg as any).studentLng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B8A4E] hover:underline tabular-nums"
                                >
                                  <MapPin className="w-3 h-3 text-[#0B8A4E] shrink-0" />
                                  <span dir="ltr" className="font-mono">
                                    {Number((assg as any).studentLat).toFixed(4)}, {Number((assg as any).studentLng).toFixed(4)} ↗
                                  </span>
                                </a>
                              </div>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                              assg.status === 'confirmed'
                                ? 'bg-[#E6F6EE] text-[#0B8A4E] border-[#A6E2C4]'
                                : assg.status === 'completed'
                                ? 'bg-[#F0F2F7] text-[#3D4466] border-[#E4E7EF]'
                                : 'bg-[#FDECEA] text-[#B42318] border-[#F5C2C0]'
                            }`}
                          >
                            {isRtl
                              ? (
                                  {
                                    confirmed: 'مؤكد',
                                    completed: 'مكتمل',
                                    cancelled: 'ملغي',
                                    rejected: 'مرفوض',
                                    pending: 'قيد الانتظار',
                                    accepted: 'مقبول',
                                    awaiting_driver_selection: 'بانتظار اختيار المدرب',
                                    claimed_by_other: 'تم قبوله من مدرب آخر',
                                    driver_proposed: 'تم ترشيح مدرب',
                                  } as Record<string, string>
                                )[assg.status] || assg.status
                              : assg.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setChatAssignment(assg);
                              setShowChatModal(true);
                            }}
                            className="min-h-[42px] px-3 py-2 rounded-xl bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] font-bold text-xs flex items-center gap-1.5 dm-press cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                            <span>{isRtl ? 'محادثة المتدرب' : 'Chat Student'}</span>
                          </button>
                          {assg.status === 'confirmed' && (
                            <button
                              type="button"
                              onClick={async () => {
                                const done = await ApiService.completeCenterRequestSession(assg.id, assg.centerId);
                                if (!done.success) {
                                  setShowBookingSuccessToast((isRtl ? done.errorAr : done.error) || (isRtl ? 'تعذر إنهاء الحصة.' : 'Could not complete the lesson.'));
                                  return;
                                }
                                await loadTrainerDirectoryAndAssignments();
                                setShowBookingSuccessToast(
                                  isRtl
                                    ? 'تم تسجيل إتمام الحصة المسندة وإخطار المركز!'
                                    : 'Center lesson marked completed!'
                                );
                              }}
                              className="flex-1 min-w-[150px] min-h-[42px] py-2 px-3 rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-xs flex items-center justify-center gap-1.5 dm-press cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{isRtl ? 'إنهاء واعتماد الحصة' : 'Mark Lesson Completed'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Independent Driver Open Area Broadcast Requests + Inbound Booking Stream */
            <div className="space-y-4">
              {openBroadcastRequests.length > 0 && (
                <div
                  data-testid="driver-open-broadcast-requests-card"
                  className="p-4 rounded-[20px] bg-[#EBF0FF]/80 border border-[#D6E0FF] space-y-3 yd-card-subtle"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5 min-w-0">
                      <Bell className="w-4 h-4 text-[#0044FC] shrink-0" />
                      <span className="break-words">
                        {isRtl
                          ? `طلبات التدريب الواردة في منطقتك (${openBroadcastRequests.length})`
                          : `Incoming Area Broadcast Requests (${openBroadcastRequests.length})`}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-[#0044FC] shrink-0">
                      {isRtl ? 'الأولوية لأول قبول' : 'First-Accept-Wins'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {openBroadcastRequests.map((req) => {
                      const busy = respondingOpenReqId === req.id;
                      return (
                        <div
                          key={req.id}
                          data-testid={`open-broadcast-req-${req.id}`}
                          className="p-3.5 rounded-2xl bg-white border border-[#D6E0FF] space-y-2.5 text-xs shadow-2xs"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <span className="font-extrabold text-[#0A1230] block break-words">
                                {req.studentName} ·{' '}
                                <span className="text-[#0044FC]">
                                  {isRtl ? req.packageTitleAr : req.packageTitle}
                                </span>
                              </span>
                              <span className="text-[11px] text-[#3D4466] block mt-0.5 break-words">
                                {isRtl ? req.locationAreaAr || req.locationArea : req.locationArea} ·{' '}
                                {req.preferredDate} · {req.preferredTime} ·{' '}
                                {req.transmission === 'manual'
                                  ? isRtl
                                    ? 'مانيوال'
                                    : 'Manual'
                                  : isRtl
                                  ? 'أوتوماتيك'
                                  : 'Automatic'}
                              </span>
                              {req.notes && (
                                <p className="text-[11px] text-[#5F6582] mt-1 italic break-words">
                                  “{req.notes}”
                                </p>
                              )}
                            </div>
                            <span className="text-xs font-black font-mono tabular-nums text-[#0B8A4E] shrink-0">
                              {req.amountEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              data-testid={`accept-open-req-btn-${req.id}`}
                              disabled={busy}
                              onClick={() => handleRespondOpenBroadcastRequest(req, 'accept')}
                              className="flex-1 min-w-[160px] min-h-[44px] py-2 px-3 rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-xs dm-press"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {busy
                                  ? isRtl
                                    ? 'جاري التنفيذ...'
                                    : 'Processing...'
                                  : isRtl
                                  ? 'قبول الطلب وإظهار مواعيدي للطالب'
                                  : 'Accept & Propose My Slots'}
                              </span>
                            </button>
                            <button
                              type="button"
                              data-testid={`decline-open-req-btn-${req.id}`}
                              disabled={busy}
                              onClick={() => handleRespondOpenBroadcastRequest(req, 'decline')}
                              className="min-h-[44px] py-2 px-3 rounded-xl bg-[#F0F2F7] hover:bg-[#FDECEA] text-[#3D4466] hover:text-[#B42318] border border-[#E4E7EF] hover:border-[#F5C2C0] font-bold text-xs flex items-center justify-center gap-1 cursor-pointer dm-press"
                            >
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{isRtl ? 'اعتذار' : 'Decline'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-3 yd-card-subtle">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#0A1230] break-words">
                    {isRtl ? 'طلبات الحجز الواردة الجديدة:' : 'Pending Inbound Requests:'}
                  </span>
                  <span className="text-[11px] text-[#0B8A4E] font-mono font-bold shrink-0">
                    {isRtl ? 'متصل مباشر' : 'Live Stream Active'}
                  </span>
                </div>

                <div
                  data-testid="no-inbound-requests"
                  className="p-6 rounded-2xl bg-[#F6F7FA] border border-dashed border-[#C9CEDB] text-center space-y-2"
                >
                  <div className="w-10 h-10 mx-auto rounded-full bg-white border border-[#E4E7EF] flex items-center justify-center text-[#5F6582] shadow-xs">
                    <Clock className="w-5 h-5 text-[#5F6582]" />
                  </div>
                  <h5 className="font-extrabold text-xs text-[#0A1230]">
                    {isRtl ? 'لا توجد طلبات حجز مباشرة معلقة حالياً' : 'Zero Pending Direct Bookings'}
                  </h5>
                  <p className="text-[11px] text-[#5F6582] max-w-sm mx-auto leading-relaxed break-words">
                    {isRtl
                      ? 'ستظهر هنا طلبات الحجز المباشرة بمجرد أن يقوم الطالب باختيارك وحجز باقة تدريبية معك.'
                      : 'Direct student package bookings will appear here in real time once a student selects you in their area.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Pending Next-Lesson Slot Requests (Lesson #2, #3, #4...) */}
          {nextSlotRequests.length > 0 && (
            <div
              data-testid="driver-next-slot-requests-card"
              className="p-4 rounded-[20px] bg-[#FFF4DC] border border-[#F5DFA8] space-y-3 yd-card-subtle"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#7A4D00] flex items-center gap-1.5 min-w-0">
                  <Clock className="w-4 h-4 text-[#C27803] shrink-0" />
                  <span className="break-words">
                    {isRtl
                      ? `طلبات تأكيد مواعيد الحصص التالية (${nextSlotRequests.length})`
                      : `Pending Next-Lesson Slot Requests (${nextSlotRequests.length})`}
                  </span>
                </span>
                <span className="text-[11px] font-bold text-[#7A4D00] shrink-0">
                  {isRtl ? 'مطلوب تأكيد التوفر' : 'Confirm Availability'}
                </span>
              </div>

              <div className="space-y-2">
                {nextSlotRequests.map((item) => {
                  const key = `${item.packagePassId}-${item.sessionNumber}`;
                  const isBusy = respondingNextSlotKey === key;
                  return (
                    <div
                      key={item.sessionId || key}
                      data-testid={`driver-next-slot-item-${item.sessionNumber}`}
                      className="p-3.5 rounded-2xl bg-white border border-[#F5DFA8] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <span className="font-extrabold text-[#0A1230] block break-words">
                          {isRtl ? `الحصة #${item.sessionNumber}` : `Lesson #${item.sessionNumber}`} · {item.studentName}
                        </span>
                        <span dir="ltr" className="font-mono font-bold tabular-nums text-[11px] text-[#0044FC] block break-words">
                          {item.date} · {item.timeSlot}
                        </span>
                        <span className="text-[11px] text-[#5F6582] block break-words">
                          {isRtl ? item.pickupLocationAr || item.pickupLocation : item.pickupLocation}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          data-testid={`driver-confirm-next-slot-${item.sessionNumber}`}
                          onClick={() => handleRespondNextSlot(item, 'confirm')}
                          className="flex-1 sm:flex-none min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 dm-press cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{isRtl ? 'تأكيد التوفر ✓' : 'Confirm Available ✓'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          data-testid={`driver-decline-next-slot-${item.sessionNumber}`}
                          onClick={() => handleRespondNextSlot(item, 'decline')}
                          className="flex-1 sm:flex-none min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FDECEA] hover:bg-[#FADBD8] disabled:opacity-50 text-[#B42318] border border-[#F5C2C0] font-bold text-xs flex items-center justify-center gap-1.5 dm-press cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{isRtl ? 'مشغول / رفض' : 'Busy / Decline'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SCHEDULE & SLOTS MANAGER */}
      {activeTab === 'schedule' && (
        isCenterDriver ? (
          <div className="p-4 rounded-[20px] bg-white border border-[#D6E0FF] space-y-4 yd-card-subtle">
            <div>
              <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? 'مواعيدك المؤكدة وساعات العمل (بإدارة المركز)' : 'Center-Managed Schedule & Confirmed Slots'}</span>
              </h3>
              <p className="text-xs text-[#5F6582] mt-0.5">
                {isRtl
                  ? `يتم ضبط ساعات عملك ومدة الحصة (${formatSessionDurationLabel(resolveSessionDurationMinutes(instructorProfile), true)}) عبر لوحة مدير المركز.`
                  : `Your working hours and lesson duration (${formatSessionDurationLabel(resolveSessionDurationMinutes(instructorProfile), false)}) are managed by your Training Center administrator.`}
              </p>
            </div>

            {instructorProfile.workingHours && instructorProfile.workingHours.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#0A1230] block">
                  {isRtl ? 'فترات الشيفتات المعتمدة أسبوعياً:' : 'Weekly Shift Coverage:'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {instructorProfile.workingHours.map((wh) => {
                    const activeShifts = inferShiftsFromWorkingHour(wh);
                    return (
                      <div
                        key={wh.day}
                        className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          wh.enabled
                            ? 'bg-[#F6F7FA] border-[#E4E7EF] text-[#0A1230]'
                            : 'bg-[#F6F7FA]/60 border-[#E4E7EF] text-[#5F6582]'
                        }`}
                      >
                        <span className="font-bold">{isRtl ? wh.dayAr : wh.day}</span>
                        <span className="text-[11px] font-medium tabular-nums break-words">
                          {wh.enabled && activeShifts.length > 0
                            ? activeShifts
                                .map((sid) => {
                                  const def = SHIFT_DEFINITIONS.find((d) => d.id === sid);
                                  return isRtl ? def?.rangeAr : def?.rangeEn;
                                })
                                .join(' · ')
                            : isRtl
                            ? 'عطلة'
                            : 'Day Off'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <span className="text-xs font-bold text-[#0A1230] block">
                {isRtl ? 'المواعيد المسجلة بجدولك:' : 'Scheduled Time Slots:'}
              </span>
              {(!instructorProfile.availableSlots || instructorProfile.availableSlots.length === 0) ? (
                <div className="p-4 rounded-2xl bg-[#F6F7FA] border border-dashed border-[#C9CEDB] text-center text-xs text-[#5F6582]">
                  {isRtl ? 'لم يقم مدير المركز بإضافة مواعيد متاحة بعد.' : 'No slots configured by center manager yet.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {instructorProfile.availableSlots.map((slot) => (
                    <div
                      key={slot.id}
                      className={`p-3 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                        slot.isBooked
                          ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0A1230]'
                          : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#0A1230]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="font-bold block break-words">{slot.dateString}</span>
                        <span className="font-mono text-[11px] tabular-nums text-[#3D4466] block">{slot.timeSlot}</span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          slot.isBooked ? 'bg-[#0B8A4E] text-white' : 'bg-white border border-[#E4E7EF] text-[#3D4466]'
                        }`}
                      >
                        {slot.isBooked ? (isRtl ? 'محجوز' : 'Booked') : isRtl ? 'متاح' : 'Open'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
        <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-4 yd-card-subtle">
          {/* Active Temporarily Blocked Slots (Pending Reschedule Acceptance) */}
          {blockedSlots.length > 0 && (
            <div className="p-4 rounded-2xl bg-[#FFF4DC] border-2 border-[#F5DFA8] space-y-3 shadow-xs dm-animate-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#7A4D00] flex items-center gap-1.5 min-w-0">
                  <Lock className="w-4 h-4 text-[#C27803] shrink-0" />
                  <span className="break-words">{isRtl ? 'طلبات تغيير الموعد (بانتظار ردك)' : 'New Time Requests (Waiting for You)'}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFE4A0] text-[#7A4D00] border border-[#F5DFA8] shrink-0">
                  {blockedSlots.length} {isRtl ? 'طلب' : 'waiting'}
                </span>
              </div>
              <p className="text-[11px] text-[#7A4D00] leading-relaxed break-words">
                {isRtl
                  ? 'طلب المتدرب هذه المواعيد الجديدة. يبقى الموعد الأصلي محجوزاً حتى ترد.'
                  : 'Students asked for these new times. The original time stays reserved until you answer.'}
              </p>
              <div className="space-y-2">
                {blockedSlots.map((bSlot) => (
                  <div
                    key={bSlot.slotKey}
                    className="p-3 rounded-xl bg-white border border-[#F5DFA8] flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#0A1230]">{bSlot.date}</span>
                        <span className="font-mono tabular-nums text-[#7A4D00] font-bold bg-[#FFF4DC] px-2 py-0.5 rounded text-[11px]">
                          {bSlot.timeSlot}
                        </span>
                      </div>
                      <span className="text-[11px] text-[#5F6582] block mt-0.5 break-words">
                        {isRtl ? `طلب تعديل مقدم من: ${bSlot.blockedForStudentName || 'المتدرب'}` : `Reschedule requested by: ${bSlot.blockedForStudentName || 'Student'}`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const matching = rescheduleNotifications.find((n) => n.slotKey === bSlot.slotKey);
                          if (matching) {
                            setSelectedPromptForModal(matching);
                          } else {
                            setSelectedPromptForModal({
                              id: `notif-${Date.now()}`,
                              sessionId: activeSession?.id || 'session-current',
                              studentName: bSlot.blockedForStudentName || 'Student',
                              studentPhone: '',
                              instructorId: instructorProfile.id || '',
                              instructorName: instructorProfile.name || 'Coach',
                              originalDate: activeSession?.date || 'Original Date',
                              originalTime: activeSession?.timeSlot || 'Original Time',
                              proposedDate: bSlot.date,
                              proposedTime: bSlot.timeSlot,
                              status: 'pending',
                              createdAt: bSlot.blockedAt || new Date().toISOString(),
                              slotKey: bSlot.slotKey,
                              reason: 'Student requested reschedule via Drevo app',
                            });
                          }
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#C27803] hover:bg-[#7A4D00] text-white font-bold text-[11px] flex items-center gap-1 dm-press cursor-pointer"
                      >
                        <span>{isRtl ? 'عرض الطلب والبت فيه' : 'Review Prompt'}</span>
                        <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180 shrink-0" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? 'جدول الشيفتات الأسبوعي وساعات التفرغ' : 'Weekly 3-Shift Availability'}</span>
              </h3>
              <p className="text-xs text-[#5F6582] mt-0.5">
                {isRtl
                  ? 'اختر الأيام والفترات المتاحة لك (٨ ص – ٤ م، ٤ م – ١٢ ص، ١٢ ص – ٨ ص) ليظهر اسمك مباشرة لطلاب نفس التوقيت.'
                  : 'Select the days and 8-hour shift windows you work so students filtering that date & shift can book you.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSaveScheduleToDb}
              disabled={savingSchedule}
              data-testid="save-driver-schedule-btn"
              className="min-h-[46px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-60 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>
                {savingSchedule
                  ? isRtl
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : isRtl
                  ? 'حفظ ونشر الجدول'
                  : 'Save & Publish Availability'}
              </span>
            </button>
          </div>

          {/* Configurable Coach Session Duration */}
          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#D6E0FF] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0A1230]">
                <Clock className="w-4 h-4 text-[#0044FC]" />
                <span>{isRtl ? 'مدة الحصة التدريبية الخاصة بك' : 'Your Session Duration'}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#EBF0FF] border border-[#D6E0FF] text-[#0044FC] font-mono font-bold text-[11px]">
                {formatSessionDurationLabel(selectedDurationMinutes, isRtl)}
              </span>
            </div>
            <p className="text-[11px] text-[#5F6582] leading-relaxed">
              {isRtl
                ? 'أنت تحدد زمن الحصة (نصف ساعة، 45 دقيقة، ساعة، أو ساعتان)، وتتقسم مواعيدك وحصص الباقات للطلاب بناءً على اختيارك.'
                : 'Choose how long each lesson lasts (30m, 45m, 1h, 1.5h, 2h or custom); slots & package lesson counts update automatically.'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {SESSION_DURATION_PRESETS.map((preset) => {
                const active = selectedDurationMinutes === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`coach-duration-preset-${preset}`}
                    onClick={() => setSelectedDurationMinutes(preset)}
                    className={`min-h-[36px] px-2.5 py-1 rounded-[12px] border text-xs font-bold transition-all cursor-pointer yd-press ${
                      active
                        ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                        : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                    }`}
                  >
                    {formatSessionDurationLabel(preset, isRtl, true)}
                  </button>
                );
              })}
              <div className="flex items-center gap-1.5 ms-auto">
                <span className="text-[11px] font-semibold text-[#5F6582]">
                  {isRtl ? 'مخصص:' : 'Custom:'}
                </span>
                <input
                  type="number"
                  min={15}
                  max={240}
                  step={5}
                  value={selectedDurationMinutes}
                  onChange={(e) =>
                    setSelectedDurationMinutes(normalizeSessionDurationMinutes(Number(e.target.value), 120))
                  }
                  className="w-16 min-h-[36px] px-2 py-1 rounded-[12px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs text-center focus:outline-none focus:border-[#0044FC]"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            {dayShiftSchedule.map((item) => {
              const ShiftIconMap = {
                morning: Sun,
                evening: Sunset,
                night: Moon,
              };
              return (
                <div
                  key={item.dayEn}
                  className={`p-3.5 rounded-2xl border transition-all space-y-2.5 ${
                    item.enabled ? 'bg-white border-[#E4E7EF] shadow-xs' : 'bg-[#F6F7FA] border-[#E4E7EF] opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-bold text-xs text-[#0A1230]">
                        {isRtl ? item.dayAr : item.dayEn}
                      </span>
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold shrink-0 ${
                          item.enabled ? 'bg-[#E6F6EE] text-[#0B8A4E]' : 'bg-[#F0F2F7] text-[#5F6582]'
                        }`}
                      >
                        {item.enabled ? (isRtl ? 'متاح' : 'Available') : isRtl ? 'عطلة' : 'Day Off'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleDayEnabled(item.dayEn)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all dm-press cursor-pointer shrink-0 ${
                        item.enabled
                          ? 'bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466]'
                          : 'bg-[#0044FC] text-white shadow-xs'
                      }`}
                    >
                      {item.enabled ? (isRtl ? 'عطلة اليوم' : 'Set Off') : isRtl ? 'تفعيل اليوم' : 'Activate'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {SHIFT_DEFINITIONS.map((def) => {
                      const active = item.enabled && item.shifts.includes(def.id);
                      const ShiftIcon = ShiftIconMap[def.id];
                      return (
                        <button
                          key={def.id}
                          type="button"
                          onClick={() => toggleShiftForDay(item.dayEn, def.id)}
                          data-testid={`coach-shift-${item.dayEn.toLowerCase()}-${def.id}`}
                          className={`min-h-[44px] px-2 py-2 rounded-xl border text-start transition-all cursor-pointer flex flex-col justify-center ${
                            active
                              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                              : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#5F6582] hover:border-[#C9CEDB]'
                          }`}
                        >
                          <div className="flex items-center gap-1">
                            <ShiftIcon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#0044FC]' : 'text-[#5F6582]'}`} />
                            <span className="text-[11px] font-bold truncate">
                              {isRtl ? def.shortLabelAr : def.shortLabelEn}
                            </span>
                          </div>
                          <span className="text-[10px] font-medium tabular-nums mt-0.5 block opacity-80">
                            {isRtl ? def.rangeAr : def.rangeEn}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        )
      )}

      {/* TAB 3: STUDENT GRADING RUBRIC */}
      {activeTab === 'grading' && (
        <div className="p-4 sm:p-5 rounded-[20px] bg-white border border-[#E4E7EF] space-y-4 yd-card-subtle">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E7EF]">
            <button
              type="button"
              onClick={() => setActiveTab('requests')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0044FC] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer yd-press transition-colors text-center leading-snug"
            >
              <span>{isRtl ? '← العودة إلى قائمة الحصص' : '← Back to Lessons'}</span>
            </button>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EBF0FF] text-[#0044FC]">
              {isRtl ? 'تقييم المهارات' : 'Skill Rubric'}
            </span>
          </div>

          <div>
            <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#0044FC]" />
              <span>{isRtl ? 'تقييم الحصة' : 'Lesson marks'}</span>
            </h3>
            <p className="text-xs text-[#5F6582] mt-0.5">
              {isRtl
                ? 'قيّم المهارات التي تدربتم عليها اليوم. يرى المتدرب التقييم في جواز المهارات.'
                : 'Mark the skills you practised today. The student sees the marks in the skill passport.'}
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {INITIAL_SKILLS.map((skill) => (
              <div key={skill.id} className="p-3 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <span className="font-semibold text-[#0A1230]">
                  {isRtl ? skill.nameAr : skill.name}
                </span>

                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3, 4, 5].map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() => setGradingRubric((prev) => ({ ...prev, [skill.id]: score }))}
                      className={`w-8 h-8 rounded-[10px] border text-xs font-bold tabular-nums transition-all cursor-pointer ${
                        (gradingRubric[skill.id] ?? 0) >= score
                          ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                          : 'bg-white text-[#5F6582] border-[#E4E7EF]'
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div>
              <label className="block text-[#0A1230] font-semibold mb-1">
                {isRtl ? 'ملاحظات الكابتن وتوصيات الحصة التالية:' : 'Instructor Feedback & Next Session Focus:'}
              </label>
              <textarea
                value={instructorFeedbackNotes}
                onChange={(e) => setInstructorFeedbackNotes(e.target.value)}
                rows={3}
                className="w-full p-3.5 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
              />
            </div>

            <button
              onClick={handleGradeSubmit}
              className="w-full min-h-[52px] py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-extrabold text-[15px] flex items-center justify-center gap-2 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isRtl ? 'حفظ التقييم وإنهاء الحصة' : 'Save marks and complete lesson'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: WALLET & EARNINGS BREAKDOWN */}
      {activeTab === 'wallet' && (
        isCenterDriver ? (
          <div className="p-6 rounded-[20px] bg-white border border-[#D6E0FF] text-center space-y-2 yd-card-subtle">
            <Building2 className="w-8 h-8 mx-auto text-[#0044FC]" />
            <h3 className="font-extrabold text-sm text-[#0A1230]">
              {isRtl ? 'التسويات المالية تتم عبر مركز التدريب' : 'Billing Managed by Training Center'}
            </h3>
            <p className="text-xs text-[#3D4466] max-w-sm mx-auto leading-relaxed">
              {isRtl
                ? `حسابك مرتبط بمركز (${instructorProfile.centerNameAr || instructorProfile.centerName || 'المركز'}). يتم صرف مستحقات الحصص وتحصيل العمولات من خلال لوحة حساب المركز.`
                : `Your account is managed under ${instructorProfile.centerName || 'your Training Center'}. Payouts and settlements are coordinated directly by your center administration.`}
            </p>
          </div>
        ) : (
          <EarningsPayoutsDashboard
            instructorId={instructorProfile.id}
            instructorName={instructorProfile.name}
            isRtl={isRtl}
            onNotification={(msg) => setShowBookingSuccessToast(msg)}
          />
        )
      )}

      {/* TAB: MEDIA & REELS SHOWCASE */}
      {activeTab === 'media' && (
        <div className="space-y-4">
          <div className="p-4 sm:p-5 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-[#0044FC]" />
                  <span>{isRtl ? 'معرض الشروحات التوضيحية وصور السيارة' : 'Teaching Reels & Vehicle Media Showcase'}</span>
                </h3>
                <p className="text-xs text-[#5F6582] mt-0.5">
                  {isRtl
                    ? 'يظهر هذا المعرض للطلاب في بروفايلك للتعرف على أسلوب تدريبك وتجهيزات سيارتك قبل حجز الباقة.'
                    : 'This showcase is displayed to students before booking so they learn about your coaching style.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowAddMediaModal(true)}
                className="min-h-[42px] px-3.5 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] cursor-pointer yd-press transition-all shrink-0"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{isRtl ? 'إضافة وسائط' : 'Add Media'}</span>
              </button>
            </div>

            {/* Live Student Preview Slider */}
            <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
              <span className="text-[11px] font-bold text-[#5F6582] block mb-2">
                {isRtl ? 'معاينة حية كما يراها الطالب:' : 'Live Student Preview Slider:'}
              </span>
              <InstructorMediaSlider
                instructor={instructorProfile}
                isRtl={isRtl}
              />
            </div>

            {/* Manage Video Reels List */}
            <div className="space-y-2 pt-2 border-t border-[#E4E7EF]">
              <div className="flex items-center justify-between text-xs font-bold text-[#0A1230]">
                <span className="flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#0044FC]" />
                  <span>{isRtl ? 'فيديوهات الشرح التعليمية' : 'Teaching Video Reels'}</span>
                </span>
                <span className="text-[#5F6582] font-normal text-[11px] tabular-nums">
                  {(instructorProfile.videoReels || []).length} {isRtl ? 'ريلز' : 'reels'}
                </span>
              </div>

              <div className="space-y-2">
                {(instructorProfile.videoReels || []).map((reel) => (
                  <div
                    key={reel.id}
                    className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={reel.thumbnail}
                        alt={reel.title}
                        className="w-12 h-10 rounded-lg object-cover shrink-0 border border-[#E4E7EF]"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-[#0A1230] truncate">
                          {isRtl ? reel.titleAr || reel.title : reel.title}
                        </p>
                        <p className="text-[10px] text-[#5F6582] tabular-nums">
                          {reel.duration} · {isRtl ? reel.topicAr || reel.topic : reel.topic}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveReel(reel.id)}
                      className="p-2 text-[#B42318] hover:bg-[#FDECEA] rounded-lg transition-colors cursor-pointer shrink-0"
                      title={isRtl ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Manage Vehicle Photos */}
            <div className="space-y-2 pt-2 border-t border-[#E4E7EF]">
              <div className="flex items-center justify-between text-xs font-bold text-[#0A1230]">
                <span className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#0B8A4E]" />
                  <span>{isRtl ? 'صور سيارة التدريب وتجهيزات الأمان' : 'Vehicle & Dual-Pedal Photos'}</span>
                </span>
                <span className="text-[#5F6582] font-normal text-[11px] tabular-nums">
                  {(instructorProfile.imageUrls || instructorProfile.galleryPhotos || []).length} {isRtl ? 'صور' : 'photos'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(instructorProfile.imageUrls || instructorProfile.galleryPhotos || []).map((photoUrl, pIdx) => (
                  <div key={pIdx} className="relative rounded-xl overflow-hidden group/p border border-[#E4E7EF] h-24">
                    <img src={photoUrl} alt={isRtl ? 'معاينة السيارة' : 'Vehicle preview'} className="w-full h-full object-cover" />
                      <button
                      type="button"
                      onClick={() => handleRemovePhoto(pIdx)}
                      className="absolute top-1 end-1 p-1.5 bg-[#0A1230]/75 hover:bg-[#B42318] text-white rounded-md transition-colors cursor-pointer"
                      title={isRtl ? 'حذف الصورة' : 'Delete Photo'}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: CREDENTIALS & AUDIT */}
      {activeTab === 'credentials' && (
        <div className="p-4 sm:p-5 rounded-[20px] bg-white border border-[#E4E7EF] space-y-4 yd-card-subtle">
          <div>
            <h3 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0B8A4E]" />
              <span>{isRtl ? 'ملف الأوراق والتراخيص المعتمدة' : 'Official Credentials & Approvals'}</span>
            </h3>
            <p className="text-xs text-[#5F6582] mt-0.5">
              {isRtl
                ? 'كافة المستندات مفحوصة ومطابقة لمعايير الإدارة العامة للمرور.'
                : 'All documents audited and compliant with Egyptian Traffic Police regulations.'}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            {[
              { titleEn: 'Egyptian National ID (14 Digits)', titleAr: 'بطاقة الرقم القومي (١٤ رقماً)', status: 'Approved' },
              { titleEn: 'Professional Driving License (Grade 3+)', titleAr: 'رخصة قيادة مهنية سارية', status: 'Approved' },
              { titleEn: 'Criminal Background Check (Fish & Tashbeeh)', titleAr: 'فيش وتشبيه جنائي حديث ساري', status: 'Approved' },
              { titleEn: 'Dual-Control Brake Pedal Safety Inspection', titleAr: 'شهادة تركيب وفحص دواسات الفرامل المزدوجة', status: 'Approved' },
            ].map((doc, idx) => (
              <div key={idx} className="p-3.5 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#0A1230] min-w-0 flex-1 break-words">{isRtl ? doc.titleAr : doc.titleEn}</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#E6F6EE] text-[#0B8A4E] border border-[#A6E2C4] text-[10px] font-bold shrink-0">
                  ✓ {isRtl ? 'معتمد' : doc.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      </div>
      </div>

      {/* Driver Fixed Bottom Navigation Bar (Exact Pixel-Parity with Student MobileBottomTabs) */}
      <nav
        aria-label={isRtl ? 'القائمة السفلية للكابتن' : 'Coach bottom navigation'}
        className="shrink-0 z-40 bg-white border-t border-[#E4E7EF] px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 items-center max-w-lg mx-auto">
          {[
            {
              id: 'requests',
              labelEn: 'Lessons',
              labelAr: 'الحصص',
              icon: (active: boolean) => <Car className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
              hasAlert:
                rescheduleNotifications.some((n) => n.status === 'pending') ||
                Boolean(activeSession && activeSession.status === 'reschedule_requested'),
            },
            {
              id: 'schedule',
              labelEn: 'Schedule',
              labelAr: 'الجدول',
              icon: (active: boolean) => <Calendar className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
            },
            {
              id: 'media',
              labelEn: 'Media',
              labelAr: 'الوسائط',
              icon: (active: boolean) => <Film className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
            },
            {
              id: 'wallet',
              labelEn: 'Earnings',
              labelAr: 'الأرباح',
              icon: (active: boolean) => <CreditCard className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
            },
            {
              id: 'credentials',
              labelEn: 'Docs',
              labelAr: 'المستندات',
              icon: (active: boolean) => <FileCheck className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id || (tab.id === 'requests' && activeTab === 'grading');

            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`driver-bottom-tab-${tab.id}`}
                onClick={() => {
                  if (tab.id === 'requests' && activeTab === 'grading') {
                    setActiveTab('requests');
                  } else {
                    setActiveTab(tab.id as any);
                  }
                  const scroller = document.querySelector('[data-coach-scroll-container]');
                  if (scroller) {
                    scroller.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="relative h-14 flex flex-col items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap yd-press"
              >
                <div
                  className={`w-[52px] h-[30px] rounded-[15px] flex items-center justify-center transition-colors relative ${
                    isActive ? 'bg-[#EBF0FF] text-[#0044FC]' : 'bg-transparent text-[#5F6582]'
                  }`}
                >
                  {tab.icon(isActive)}
                  {tab.hasAlert && (
                    <span className="absolute top-1.5 end-3 w-2 h-2 rounded-full bg-[#C27803] ring-2 ring-white" />
                  )}
                </div>
                <span
                  className={`text-[12px] leading-[16px] font-bold tracking-tight transition-colors ${
                    isActive ? 'text-[#0044FC]' : 'text-[#5F6582]'
                  }`}
                >
                  {isRtl ? tab.labelAr : tab.labelEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL: Rejection / Cancellation with Mandatory Reason */}
      {showRejectionModal && (
        <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow text-[#0A1230] space-y-4 dm-animate-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E7EF]">
              <h4 className="font-extrabold text-sm text-[#B42318] flex items-center gap-1.5 min-w-0 flex-1">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span className="break-words">{isRtl ? 'سبب الاعتذار أو إلغاء الحصة (إلزامي)' : 'Mandatory Cancellation Reason'}</span>
              </h4>
              <button onClick={() => setShowRejectionModal(false)} aria-label={isRtl ? 'إغلاق' : 'Close'} className="w-8 h-8 rounded-full bg-[#F0F2F7] text-[#3D4466] hover:text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0">
                ✕
              </button>
            </div>

            <p className="text-xs text-[#3D4466] leading-relaxed break-words">
              {isRtl
                ? 'حفاظاً على حقوق المتدرب والالتزام بمواعيد التدريب، يتطلب الإلغاء تحديد سبب موثق:'
                : 'To protect student trust, a valid verified reason is required to process cancellation:'}
            </p>

            <div className="space-y-2 text-xs">
              {REJECTION_REASONS_POLICY.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedReasonId(p.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedReasonId === p.id
                      ? 'bg-[#FDECEA] border-[#B42318] text-[#B42318] font-bold'
                      : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:bg-[#F0F2F7]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 break-words">{isRtl ? p.titleAr : p.titleEn}</span>
                    <span className="font-mono text-[10px] text-[#5F6582] tabular-nums shrink-0">
                      {p.penaltyEgp > 0
                        ? (isRtl ? `غرامة: ${p.penaltyEgp} ج.م` : `Penalty: ${p.penaltyEgp} EGP`)
                        : (isRtl ? 'عذر معفي' : 'Excused')}
                    </span>
                  </div>
                </div>
              ))}

              <div>
                <label className="block text-[#0A1230] font-semibold mb-1">
                  {isRtl ? 'تفاصيل إضافية:' : 'Additional explanation note:'}
                </label>
                <textarea
                  value={customReasonNote}
                  onChange={(e) => setCustomReasonNote(e.target.value)}
                  rows={2}
                  placeholder={isRtl ? 'اشرح ملابسات الإلغاء...' : 'Provide details...'}
                  className="w-full p-2.5 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-xs text-[#0A1230] focus:outline-none focus:border-[#B42318] focus:bg-white"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowRejectionModal(false)}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F0F2F7] text-[#3D4466] text-xs font-bold hover:bg-[#E4E7EF] cursor-pointer"
              >
                {isRtl ? 'تراجع' : 'Cancel'}
              </button>
              <button
                onClick={handleConfirmRejection}
                className="flex-1 min-w-[160px] min-h-[44px] py-2.5 rounded-xl bg-[#B42318] hover:bg-[#911C13] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm dm-press cursor-pointer"
              >
                <XCircle className="w-4 h-4 shrink-0" />
                <span>{isRtl ? 'تأكيد الاعتذار وتطبيق السياسة' : 'Confirm Cancellation'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Resubmit Missing Document */}
      {showResubmitModal && (
        <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-sm">
          <form onSubmit={handleConfirmResubmit} className="relative w-full max-w-md bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow text-[#0A1230] space-y-4 dm-animate-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E7EF]">
              <h4 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5 min-w-0 flex-1">
                <Upload className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span className="break-words">{isRtl ? 'إعادة رفع المستند المطلوب' : 'Re-upload Requested Document'}</span>
              </h4>
              <button type="button" onClick={() => setShowResubmitModal(false)} aria-label={isRtl ? 'إغلاق' : 'Close'} className="w-8 h-8 rounded-full bg-[#F0F2F7] text-[#3D4466] hover:text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#0A1230] font-semibold mb-1">
                  {isRtl ? 'اسم المستند المرفق:' : 'Document File Name:'}
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={resubmitFileName}
                  onChange={(e) => setResubmitFileName(e.target.value)}
                  placeholder={isRtl ? 'مثال: شهادة_فحص_السيارة_٢٠٢٦' : 'moroor_dual_pedal_cert_2026.pdf'}
                  className="w-full min-h-[52px] px-3.5 py-2.5 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>

              <div>
                <label className="block text-[#0A1230] font-semibold mb-1">
                  {isRtl ? 'توضيح للإدارة:' : 'Note to Review Team:'}
                </label>
                <textarea
                  value={resubmitNote}
                  onChange={(e) => setResubmitNote(e.target.value)}
                  rows={2}
                  placeholder={isRtl ? 'تم تجديد الفحص وإرفاق الختم الرسمي...' : 'Clarification note...'}
                  className="w-full p-3 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowResubmitModal(false)}
                className="min-h-[48px] py-2.5 px-4 rounded-[14px] bg-[#F0F2F7] text-[#3D4466] text-xs font-bold cursor-pointer hover:bg-[#E4E7EF]"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={isResubmitting}
                className="flex-1 min-w-[160px] min-h-[48px] py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press cursor-pointer"
              >
                {isResubmitting ? (
                  <span>{isRtl ? 'جاري الرفع...' : 'Uploading...'}</span>
                ) : (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{isRtl ? 'إرسال للمراجعة والتدقيق' : 'Submit for Audit'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Add New Video Reel or Vehicle Photo (URL + Local File Upload) */}
      {showAddMediaModal && (
        <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-sm">
          <form onSubmit={handleAddMedia} className="relative w-full max-w-md bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow text-[#0A1230] space-y-4 dm-animate-in max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E7EF]">
              <h4 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5 min-w-0 flex-1">
                <PlusCircle className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span className="break-words">{isRtl ? 'إضافة وسائط جديدة لملف الكابتن' : 'Add Media to Customer Showcase'}</span>
              </h4>
              <button type="button" onClick={() => setShowAddMediaModal(false)} aria-label={isRtl ? 'إغلاق' : 'Close'} className="w-8 h-8 rounded-full bg-[#F0F2F7] text-[#3D4466] hover:text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0">
                ✕
              </button>
            </div>

            {mediaUploadError && (
              <div className="p-2.5 rounded-[14px] bg-[#FDECEA] border border-[#F5C2C0] text-[#B42318] text-xs font-semibold break-words">
                {mediaUploadError}
              </div>
            )}

            {/* Media Type Selector */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#E9ECF3] rounded-[16px] text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setNewMediaType('reel');
                  setNewMediaUrl('');
                  setMediaUploadError(null);
                }}
                className={`py-2.5 px-2 rounded-[12px] transition-all flex items-center justify-center gap-1.5 cursor-pointer min-w-0 ${
                  newMediaType === 'reel' ? 'bg-white text-[#0044FC] shadow-xs' : 'text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                <Film className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isRtl ? 'فيديو شرح تعليمي' : 'Video Reel'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewMediaType('photo');
                  setNewMediaUrl('');
                  setMediaUploadError(null);
                }}
                className={`py-2.5 px-2 rounded-[12px] transition-all flex items-center justify-center gap-1.5 cursor-pointer min-w-0 ${
                  newMediaType === 'photo' ? 'bg-white text-[#0B8A4E] shadow-xs' : 'text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{isRtl ? 'صورة للسيارة' : 'Vehicle Photo'}</span>
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {newMediaType === 'reel' && (
                <>
                  <div>
                    <label className="block text-[#0A1230] font-semibold mb-1">
                      {isRtl ? 'عنوان الفيديو التعليمي:' : 'Video Reel Title:'}
                    </label>
                    <input
                      type="text"
                      required
                      value={newReelTitle}
                      onChange={(e) => setNewReelTitle(e.target.value)}
                      placeholder={isRtl ? 'مثال: أسرار الركن بين سيارتين بدون لمس الرصيف' : 'e.g. Parallel Parking in 3 Steps'}
                      className="w-full min-h-[44px] px-3 py-2.5 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[#0A1230] font-semibold mb-1">
                        {isRtl ? 'موضوع الشرح:' : 'Topic:'}
                      </label>
                      <select
                        value={newReelTopic}
                        onChange={(e) => setNewReelTopic(e.target.value)}
                        className="w-full min-h-[44px] px-2.5 py-2.5 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] cursor-pointer"
                      >
                        <option value="Parallel Parking">{isRtl ? 'الركن الموازي' : 'Parallel Parking'}</option>
                        <option value="Highway Speed">{isRtl ? 'السرعات والمحاور' : 'Highway Confidence'}</option>
                        <option value="Bridge Inclines">{isRtl ? 'مطالع الكباري' : 'Bridge & Mall Ramps'}</option>
                        <option value="Roundabouts">{isRtl ? 'الميادين واليوتيرن' : 'Roundabouts & Turns'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[#0A1230] font-semibold mb-1">
                        {isRtl ? 'مدة الفيديو:' : 'Duration:'}
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={newReelDuration}
                        onChange={(e) => setNewReelDuration(e.target.value)}
                        placeholder="0:48"
                        className="w-full min-h-[44px] px-3 py-2.5 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-xs font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <UrlInputField
                  label={
                    newMediaType === 'reel'
                      ? isRtl
                        ? 'رابط الفيديو (يوتيوب أو رابط مباشر)'
                        : 'Video URL (YouTube or Direct Link)'
                      : isRtl
                      ? 'رابط صورة السيارة'
                      : 'Vehicle Photo URL'
                  }
                  value={newMediaUrl}
                  onChange={setNewMediaUrl}
                  required
                  isRtl={isRtl}
                  previewKind={newMediaType === 'reel' ? 'video' : 'image'}
                  placeholder={
                    newMediaType === 'reel'
                      ? 'https://youtube.com/watch?v=...'
                      : 'https://.../vehicle-photo.jpg'
                  }
                  helperText={
                    isRtl
                      ? 'يمكنك لصق رابط مباشر أو رفع ملف من جهازك ليظهر للمتدربين'
                      : 'Paste a direct link or upload a file from your device for learners'
                  }
                />

                <label className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] border border-dashed border-[#C9CEDB] hover:border-[#0044FC] text-[#0A1230] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4 text-[#0044FC] shrink-0" />
                  <span>
                    {newMediaType === 'reel'
                      ? isRtl
                        ? 'أو رفع ملف فيديو من جهازك'
                        : 'Or upload video file from device'
                      : isRtl
                      ? 'أو رفع صورة من جهازك'
                      : 'Or upload photo from device'}
                  </span>
                  <input
                    type="file"
                    accept={newMediaType === 'reel' ? 'video/*' : 'image/*'}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setMediaUploadError(null);
                      try {
                        const dataUrl = await readMediaFileAsDataUrl(file, {
                          maxSizeMb: newMediaType === 'reel' ? 20 : 5,
                        });
                        setNewMediaUrl(dataUrl);
                      } catch (err: any) {
                        setMediaUploadError(
                          err?.message ||
                            (isRtl ? 'حجم الملف يتجاوز الحد المسموح' : 'File size exceeds limit')
                        );
                      }
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddMediaModal(false)}
                className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#F0F2F7] text-[#3D4466] text-xs font-bold cursor-pointer hover:bg-[#E4E7EF]"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingMedia}
                className="flex-1 min-w-[160px] min-h-[44px] py-2.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm dm-press cursor-pointer"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{savingMedia ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ ونشر في المعرض' : 'Save & Publish')}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Edit Driver Logo/Avatar, Canonical Service Location & Bio */}
      {showEditProfileModal && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          data-testid="driver-edit-profile-modal"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-3 bg-[#0A1230]/55 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveDriverProfileEdit}
            className="relative w-full max-w-xl bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-5 yd-card-shadow text-[#0A1230] space-y-4 dm-animate-in max-h-[90vh] overflow-y-auto overflow-x-hidden"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E7EF]">
              <h4 className="font-extrabold text-sm text-[#0A1230] flex items-center gap-1.5 min-w-0 flex-1">
                <Edit3 className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span className="break-words">{isRtl ? 'تعديل الشعار، منطقة التدريب وبيانات السيارة' : 'Edit Driver Logo, Service Location & Bio'}</span>
              </h4>
              <button type="button" onClick={() => setShowEditProfileModal(false)} className="w-8 h-8 rounded-full bg-[#F0F2F7] text-[#3D4466] hover:text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileEditError && <ErrorBanner message={profileEditError} />}

            <div className="space-y-3 text-xs">
              <LogoUploadField
                label={isRtl ? 'صورة / شعار الكابتن (رابط أو رفع صورة):' : 'Driver Logo / Avatar (URL or Upload Image):'}
                value={profileEditForm.avatar}
                onChange={(val) => setProfileEditForm((f) => ({ ...f, avatar: val }))}
                presets={[]}
                isRtl={isRtl}
              />

              <div>
                <label className="block text-[#0A1230] font-semibold mb-1">
                  {isRtl ? 'منطقة التدريب (مطابقة لقائمة المتدرب):' : 'Service Location (Same as Student Regions):'}
                </label>
                <select
                  value={profileEditForm.locationArea}
                  onChange={(e) => setProfileEditForm((f) => ({ ...f, locationArea: e.target.value }))}
                  className="w-full min-h-[52px] px-3.5 py-2.5 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs font-semibold text-[#0A1230] cursor-pointer focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                >
                  {CANONICAL_EGYPT_REGIONS.map((reg) => (
                    <option key={reg.key} value={reg.en}>
                      {isRtl ? reg.ar : reg.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[#0A1230] font-semibold mb-1">
                  {isRtl ? 'موديل السيارة:' : 'Vehicle Model:'}
                </label>
                <input
                  type="text"
                  value={profileEditForm.vehicleModel}
                  onChange={(e) => setProfileEditForm((f) => ({ ...f, vehicleModel: e.target.value }))}
                  className="w-full min-h-[52px] px-3.5 py-2.5 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>

              <div>
                <label className="block text-[#0A1230] font-semibold mb-1">
                  {isRtl ? 'نبذة عن أسلوب التدريب (عربي):' : 'Coach Bio (English):'}
                </label>
                <textarea
                  rows={2}
                  value={isRtl ? profileEditForm.bioAr : profileEditForm.bio}
                  onChange={(e) =>
                    setProfileEditForm((f) =>
                      isRtl ? { ...f, bioAr: e.target.value } : { ...f, bio: e.target.value }
                    )
                  }
                  className="w-full p-3 bg-[#F6F7FA] border border-[#C9CEDB] rounded-[14px] text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF]"
                />
              </div>

              {!isCenterDriver && (
                <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#D6E0FF] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0A1230] flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                      <span>{isRtl ? 'مدة الحصة المعتمدة:' : 'Configured Lesson Duration:'}</span>
                    </span>
                    <span className="font-mono font-bold text-[#0044FC]">
                      {formatSessionDurationLabel(profileEditForm.sessionDurationMinutes, isRtl)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SESSION_DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setProfileEditForm((f) => ({ ...f, sessionDurationMinutes: preset }))}
                        className={`min-h-[34px] px-2.5 py-1 rounded-[10px] border text-[11px] font-bold cursor-pointer ${
                          profileEditForm.sessionDurationMinutes === preset
                            ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                            : 'bg-white border-[#C9CEDB] text-[#3D4466] hover:border-[#0044FC]'
                        }`}
                      >
                        {formatSessionDurationLabel(preset, isRtl, true)}
                      </button>
                    ))}
                    <div className="flex items-center gap-1.5 ms-auto">
                      <span className="text-[11px] font-semibold text-[#5F6582]">
                        {isRtl ? 'مخصص:' : 'Custom:'}
                      </span>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        step={5}
                        value={profileEditForm.sessionDurationMinutes}
                        onChange={(e) =>
                          setProfileEditForm((f) => ({
                            ...f,
                            sessionDurationMinutes: normalizeSessionDurationMinutes(Number(e.target.value), 120),
                          }))
                        }
                        className="w-16 min-h-[34px] px-2 py-1 rounded-[10px] bg-white border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums font-bold text-xs text-center focus:outline-none focus:border-[#0044FC]"
                      />
                    </div>
                  </div>
                </div>
              )}

              <LocationPointsEditor
                compact
                title={isRtl ? 'موقعك على خرائط جوجل ونقاط التجمع للطلاب' : 'Your Google Maps Pin & Student Pickup Points'}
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
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[#E4E7EF]">
              <button
                type="button"
                onClick={() => setShowEditProfileModal(false)}
                className="min-h-[48px] py-2.5 px-4 rounded-[14px] bg-[#F0F2F7] text-[#3D4466] text-xs font-bold cursor-pointer hover:bg-[#E4E7EF]"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={savingProfileEdit}
                data-testid="submit-driver-edit-profile-btn"
                className="flex-1 min-w-[160px] min-h-[48px] py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press cursor-pointer"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{savingProfileEdit ? (isRtl ? 'جاري الحفظ...' : 'Saving...') : (isRtl ? 'حفظ التغييرات' : 'Save Profile')}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Prompt Modal */}
      <ReschedulePromptModal
        isOpen={Boolean(activeReschedulePrompt || selectedPromptForModal)}
        notification={activeReschedulePrompt || selectedPromptForModal}
        onClose={() => {
          dismissReschedulePrompt();
          setSelectedPromptForModal(null);
        }}
      />

      {/* Meeting Point Chat Modal */}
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
        currentUserName={instructorProfile.name || (isRtl ? 'الكابتن' : 'Coach')}
        partnerName={
          chatAssignment?.studentName ||
          activeSession?.studentName ||
          (isRtl ? 'المتدرب' : 'Student')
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
        isRtl={isRtl}
      />

      {/* Instructor Reviews Modal */}
      {showReviewsModal && (
        <InstructorReviewsModal
          isOpen={showReviewsModal}
          onClose={() => setShowReviewsModal(false)}
          instructor={instructorProfile}
          isRtl={isRtl}
          onOpenWriteReview={() => {
            setShowReviewsModal(false);
          }}
        />
      )}

      {/* Prototype-Matched Notifications Overlay */}
      <DrevoNotificationsOverlay
        isOpen={showNotificationsOverlay}
        onClose={() => setShowNotificationsOverlay(false)}
        roleFilter="instructor"
        onOpenCoachOrSession={() => {
          setShowNotificationsOverlay(false);
          setActiveTab('requests');
        }}
      />
    </div>
  );
};
