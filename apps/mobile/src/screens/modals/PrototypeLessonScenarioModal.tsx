import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Car,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  Navigation,
  Star,
  User,
} from 'lucide-react-native';
import type {
  Instructor,
  LessonSession,
  StudentPackagePass,
  StudentPackageSessionCredit,
} from '../../core/types';
import { Avatar } from '../../components/Avatar';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
import {
  formatSessionDurationLabel,
  normalizeSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import {
  computePerLessonValueEgp,
  evaluateLessonChangePolicy,
} from '../../core/booking/cancellationPolicy';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlAlign,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

export type LessonScenarioStep = 'detail' | 'live' | 'rate' | 'rated';

export interface PrototypeLessonScenarioModalProps {
  isOpen: boolean;
  initialStep?: LessonScenarioStep;
  session: LessonSession | null;
  passSession?: StudentPackageSessionCredit | null;
  packagePass: StudentPackagePass | null;
  coach: Instructor | null;
  canBookNextSlot: boolean;
  isRtl: boolean;
  sharingLiveLocation: boolean;
  liveLocationError: string | null;
  onClose: () => void;
  onOpenChat: () => void;
  onOpenReschedule: () => void;
  onOpenCancel: () => void;
  onOpenSos: () => void;
  onShareLiveLocation: (sessionId: string) => Promise<void>;
  onCheckInProximity: () => void;
  onCompleteAndSubmitRating: (params: {
    stars: number;
    tags: string[];
    comment: string;
  }) => Promise<boolean>;
  onBookNextSlot: () => void;
  onBackToLessons: () => void;
}

const RATING_TAGS_EN = [
  'Patient with beginners',
  'Moroor exam prep',
  'Clean modern car',
  'Punctual',
  'Parking tips',
  'Calm in traffic',
];

const RATING_TAGS_AR = [
  'صبور مع المبتدئين',
  'تجهيز لاختبار المرور',
  'سيارة حديثة ونظيفة',
  'ملتزم بالمواعيد',
  'نصائح ممتازة للركن',
  'هادئ في الزحام',
];

const STAR_LABELS_EN = ['', 'Poor', 'Needs improvement', 'Good', 'Very good', 'Excellent'];
const STAR_LABELS_AR = ['', 'ضعيف', 'يحتاج تحسين', 'جيد', 'جيد جداً', 'ممتاز'];

export const PrototypeLessonScenarioModal: React.FC<PrototypeLessonScenarioModalProps> = ({
  isOpen,
  initialStep = 'detail',
  session,
  passSession,
  packagePass,
  coach,
  canBookNextSlot,
  isRtl,
  sharingLiveLocation,
  liveLocationError,
  onClose,
  onOpenChat,
  onOpenReschedule,
  onOpenCancel,
  onOpenSos,
  onShareLiveLocation,
  onCheckInProximity,
  onCompleteAndSubmitRating,
  onBookNextSlot,
  onBackToLessons,
}) => {
  const [step, setStep] = useState<LessonScenarioStep>(initialStep);
  const [stars, setStars] = useState<number>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState<string>('');
  const [rateError, setRateError] = useState<string | null>(null);
  const [submittingRate, setSubmittingRate] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setStep(initialStep);
    setStars(5);
    setSelectedTags([]);
    setComment('');
    setRateError(null);
    setSubmittingRate(false);
  }, [isOpen, initialStep, session?.id, passSession?.sessionNumber]);

  if (!isOpen) return null;

  const lessonNumber = passSession?.sessionNumber || session?.sessionNumber || 1;
  const rawStatus = passSession?.status || session?.status || 'confirmed';
  const isCompleted = rawStatus === 'completed';
  const isCancelled = rawStatus === 'cancelled';
  const isPending = rawStatus === 'requested' || rawStatus === 'reschedule_requested';
  const isUpcoming = !isCompleted && !isCancelled;

  const dateText =
    passSession?.scheduledDate || session?.date || (translate('common.ui_tomorrow'));
  const timeText =
    passSession?.scheduledTime || session?.timeSlot || session?.time || '10:00 AM - 12:00 PM';
  const whenHeading = `${dateText}, ${timeText}`;

  const topicTitle =
    (isRtl ? passSession?.targetFocusAr : passSession?.targetFocus) ||
    (isRtl ? session?.targetSkillsAr?.[0] : session?.targetSkills?.[0]) ||
    (translate('common.ui_controls_mirror_checks_smooth_starts'));

  const practiceBody = translate('common.ui_cockpit_ergonomics_blind_spot_scanning_smooth_pe');

  const coachName =
    (isRtl
      ? coach?.nameAr || session?.instructorNameAr || packagePass?.instructorNameAr
      : coach?.name || session?.instructorName || packagePass?.instructorName) ||
    (translate('common.ui_drevo_certified_coach'));
  const coachFirst = coachName.split(' ')[0] || coachName;
  const coachAvatar = coach?.avatar || session?.instructorAvatar || packagePass?.instructorAvatar;
  const coachCar = coach?.vehicleModel || '';

  const meetingPoint =
    (isRtl
      ? session?.pickupLocationAr || session?.pickupLocation
      : session?.pickupLocation || passSession?.pickupLocation) ||
    (translate('common.ui_agreed_pickup_point'));

  const schedulingMode =
    packagePass?.bookingStrategy === 'lock_all_sessions'
      ? translate('common.ui_fixed_weekly_slot')
      : translate('common.ui_flexible_2');

  const existingStars = passSession?.feedbackScore || session?.feedbackScore || 0;
  const canRateCompleted = isCompleted && !existingStars;

  const perLessonEgp = computePerLessonValueEgp(
    packagePass?.totalPaidEgp,
    packagePass?.totalSessions,
    session?.earningsEgp || 580
  );
  const changePolicy = evaluateLessonChangePolicy({
    date: dateText,
    timeSlot: timeText,
    status: rawStatus,
    perLessonEgp,
  });

  const statusMeta = isCompleted
    ? {
        label: translate('common.ui_completed_2'),
        bg: DREVO_COLORS.emeraldSoft,
        fg: DREVO_COLORS.emerald,
      }
    : isCancelled
    ? {
        label: translate('common.ui_cancelled'),
        bg: DREVO_COLORS.crimsonSoft,
        fg: DREVO_COLORS.crimson,
      }
    : isPending
    ? {
        label: translate('common.ui_awaiting_coach'),
        bg: DREVO_COLORS.amberSoft,
        fg: DREVO_COLORS.amberText,
      }
    : {
        label: translate('common.ui_confirmed'),
        bg: DREVO_COLORS.emeraldSoft,
        fg: DREVO_COLORS.emerald,
      };


  const handleBack = () => {
    if (step === 'rate') {
      if (isCompleted) {
        setStep('detail');
      } else {
        setStep('live');
      }
      return;
    }
    if (step === 'live') {
      setStep('detail');
      return;
    }
    onClose();
  };

  // The steps follow the real lesson: the student shares a location, and only the coach starts and ends the lesson.
  const liveStage: 0 | 1 | 2 = rawStatus === 'in_progress' || isCompleted ? 2 : session?.liveLocationSharing || session?.studentLocationUpdatedAt ? 1 : 0;
  const canRateNow = isCompleted;
  const handleLivePrimary = () => (canRateNow ? setStep('rate') : onCheckInProximity());

  const handleSubmitRate = async () => {
    if (!stars || stars < 1) {
      setRateError(translate('common.ui_please_choose_a_star_rating'));
      return;
    }
    setRateError(null);
    setSubmittingRate(true);
    try {
      const ok = await onCompleteAndSubmitRating({
        stars,
        tags: selectedTags,
        comment: comment.trim(),
      });
      if (ok) {
        triggerHaptic('success');
        setStep('rated');
      } else {
        setRateError(
          translate('common.ui_could_not_submit_rating_please_try_again')
        );
      }
    } finally {
      setSubmittingRate(false);
    }
  };

  const ratingTagList = isRtl ? RATING_TAGS_AR : RATING_TAGS_EN;

  // ==================== SCREEN 4: RATED CELEBRATION ====================
  if (step === 'rated') {
    return (
      <Modal visible={isOpen} animationType="fade" onRequestClose={onClose}>
        <View style={styles.ratedRoot}>
          <View style={styles.ratedCenter}>
            <View style={styles.ratedCircle}>
              <Check size={44} color={DREVO_COLORS.emerald} strokeWidth={2.6} />
            </View>
            <Text style={styles.ratedTitle}>
              {translate('common.ui_thanks_for_your_rating')}
            </Text>
            <Text style={styles.ratedSub}>
              {translate('common.ui_your_lesson_is_completed_and_your_feedback_helps')}
            </Text>
          </View>

          <View style={styles.ratedActions}>
            {canBookNextSlot && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.88}
                onPress={() => {
                  onClose();
                  onBookNextSlot();
                }}
                style={[styles.primaryBtn, rtlRow(isRtl)]}
              >
                <Calendar size={18} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>
                  {translate('common.ui_book_next_slot')}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={onBackToLessons}
              style={styles.secondaryFullBtn}
            >
              <Text style={styles.secondaryFullBtnText}>
                {translate('common.ui_back_to_lessons_2')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={handleBack}>
      <View style={styles.root}>
        {/* Top Header */}
        <View style={[styles.header, { paddingTop: getTopSafeOffset() + 10 }, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={handleBack}
            accessibilityLabel={translate('common.back')}
            style={styles.backBtn}
          >
            <ArrowLeft size={21} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
          </TouchableOpacity>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.headerTitle, rtlText(isRtl)]} numberOfLines={1}>
              {step === 'detail'
                ? translate('common.ui_lesson_value0_2', { value0: String(lessonNumber) })
                : step === 'live'
                ? translate('common.ui_live_lesson')
                : translate('common.ui_rate_your_lesson')}
            </Text>
          </View>

          {step === 'live' && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={onOpenSos}
              style={[styles.sosBtn, rtlRow(isRtl)]}
            >
              <AlertTriangle size={17} color="#FFFFFF" />
              <Text style={styles.sosBtnText}>{translate('common.ui_sos_2')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ==================== SCREEN 1: LESSON DETAIL ==================== */}
        {step === 'detail' && (
          <>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.scrollBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={{ gap: 8, alignItems: rtlAlign(isRtl) }}>
                <View style={[styles.statusPill, { backgroundColor: statusMeta.bg }]}>
                  <Text style={[styles.statusPillText, { color: statusMeta.fg }]}>
                    {statusMeta.label}
                  </Text>
                </View>
                <Text style={[styles.detailHeading, rtlText(isRtl)]}>{whenHeading}</Text>
                <Text style={[styles.detailTopic, rtlText(isRtl)]}>{topicTitle}</Text>
              </View>

              {/* Coach Row Card */}
              <View style={[styles.coachRowCard, rtlRow(isRtl)]}>
                <Avatar src={coachAvatar} name={coachName} size="md" verified />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <Text style={[styles.coachName, rtlText(isRtl)]} numberOfLines={1}>
                    {coachName}
                  </Text>
                  <Text style={[styles.coachCar, rtlText(isRtl)]} numberOfLines={1}>
                    {coachCar}
                  </Text>
                </View>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={onOpenChat}
                  style={styles.chatSquareBtn}
                  accessibilityLabel={translate('common.ui_chat_with_coach')}
                >
                  <MessageCircle size={20} color={DREVO_COLORS.ink} />
                </TouchableOpacity>
              </View>

              {/* Summary Specs Card */}
              <View style={styles.specsCard}>
                <View style={[styles.kvRow, rtlRow(isRtl)]}>
                  <Text style={styles.kvLabel}>{translate('common.ui_meeting_point')}</Text>
                  <Text style={[styles.kvValue, rtlText(!isRtl)]}>{meetingPoint}</Text>
                </View>
                <View style={[styles.kvRow, rtlRow(isRtl)]}>
                  <Text style={styles.kvLabel}>{translate('common.ui_duration_2')}</Text>
                  <Text style={[styles.kvValue, rtlText(!isRtl)]}>
                    {formatSessionDurationLabel(
                      normalizeSessionDurationMinutes(
                        session?.durationMinutes ??
                          packagePass?.sessionDurationMinutes ??
                          coach?.sessionDurationMinutes,
                        120
                      ),
                      isRtl
                    )}
                  </Text>
                </View>
                <View style={[styles.kvRow, rtlRow(isRtl)]}>
                  <Text style={styles.kvLabel}>{translate('common.ui_scheduling_2')}</Text>
                  <Text style={[styles.kvValue, rtlText(!isRtl)]}>{schedulingMode}</Text>
                </View>
              </View>

              {/* What you will practise */}
              <View style={{ gap: 6 }}>
                <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
                  {translate('common.ui_what_you_will_practise')}
                </Text>
                <Text style={[styles.practiceBody, rtlText(isRtl)]}>{practiceBody}</Text>
              </View>

              {/* Notice Banners */}
              {isPending && (
                <View style={[styles.noticeCard, rtlRow(isRtl), { backgroundColor: DREVO_COLORS.amberSoft }]}>
                  <Clock size={18} color={DREVO_COLORS.amberText} style={{ marginTop: 2 }} />
                  <Text style={[styles.noticeText, rtlText(isRtl)]}>
                    {translate('common.ui_waiting_for_the_coach_to_confirm_this_time_you_w')}
                  </Text>
                </View>
              )}

              {isCancelled && (
                <View style={[styles.noticeCard, rtlRow(isRtl), { backgroundColor: DREVO_COLORS.crimsonSoft }]}>
                  <AlertTriangle size={18} color={DREVO_COLORS.crimson} style={{ marginTop: 2 }} />
                  <Text style={[styles.noticeText, rtlText(isRtl), { color: '#5E130C' }]}>
                    {translate('common.ui_this_lesson_was_cancelled_your_credit_is_back_in')}
                  </Text>
                </View>
              )}

              {isCompleted && existingStars > 0 && (
                <View style={[styles.noticeCard, rtlRow(isRtl), { backgroundColor: DREVO_COLORS.emeraldSoft }]}>
                  <Star size={18} color={DREVO_COLORS.emerald} fill={DREVO_COLORS.emerald} style={{ marginTop: 2 }} />
                  <Text style={[styles.noticeText, rtlText(isRtl)]}>
                    {translate('common.ui_you_rated_this_lesson_value0_out_of_5', { value0: String(existingStars) })}
                  </Text>
                </View>
              )}

              {/* Reschedule & Cancel 2-col + Policy */}
              {isUpcoming && (
                <View style={{ gap: 10 }}>
                  <View style={[styles.grid2Row, rtlRow(isRtl)]}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      disabled={!changePolicy.canReschedule}
                      onPress={() => {
                        if (!changePolicy.canReschedule) return;
                        onClose();
                        onOpenReschedule();
                      }}
                      style={[
                        styles.actionOutlineBtn,
                        !changePolicy.canReschedule && styles.actionDisabledBtn,
                      ]}
                    >
                      <Text
                        style={[
                          styles.actionOutlineText,
                          !changePolicy.canReschedule && { color: DREVO_COLORS.inkMuted },
                        ]}
                      >
                        {translate('common.ui_reschedule')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      disabled={!changePolicy.canCancel}
                      onPress={() => {
                        if (!changePolicy.canCancel) return;
                        onClose();
                        onOpenCancel();
                      }}
                      style={[
                        styles.actionOutlineBtn,
                        !changePolicy.canCancel && styles.actionDisabledBtn,
                      ]}
                    >
                      <Text
                        style={[
                          styles.actionOutlineText,
                          {
                            color: changePolicy.canCancel
                              ? DREVO_COLORS.crimson
                              : DREVO_COLORS.inkMuted,
                          },
                        ]}
                      >
                        {translate('common.ui_cancel_lesson')}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View
                    style={[
                      styles.policyBox,
                      rtlRow(isRtl),
                      changePolicy.cancelTier === 'free'
                        ? {
                            backgroundColor: DREVO_COLORS.cobaltSoft,
                            borderColor: DREVO_COLORS.cobaltBorder,
                          }
                        : changePolicy.cancelTier === 'late_fee'
                        ? {
                            backgroundColor: DREVO_COLORS.amberSoft,
                            borderColor: DREVO_COLORS.amberBorder,
                          }
                        : {
                            backgroundColor: DREVO_COLORS.crimsonSoft,
                            borderColor: DREVO_COLORS.crimsonBorder,
                          },
                    ]}
                  >
                    <Clock size={16} color={DREVO_COLORS.ink} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={[styles.policyTitle, rtlText(isRtl)]}>
                        {translate('common.ui_value0_value1', { value0: (isRtl) ? String(changePolicy.countdownAr) : String(changePolicy.countdownEn), value1: (isRtl) ? String(changePolicy.cancelTitleAr) : String(changePolicy.cancelTitleEn) })}
                      </Text>
                      <Text style={[styles.policyDesc, rtlText(isRtl)]}>
                        {changePolicy.cancelTier === 'free'
                          ? translate('common.ui_free_cancel_or_reschedule_at_least_6_hrs_before')
                          : isRtl
                          ? changePolicy.rescheduleDescAr
                          : changePolicy.rescheduleDescEn}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>

            {(isUpcoming || canRateCompleted || isCancelled) && (
              <View style={styles.stickyFooter}>
                {isUpcoming ? (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.88}
                    onPress={() => setStep('live')}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryBtnText}>
                      {translate('common.ui_follow_the_lesson')}
                    </Text>
                  </TouchableOpacity>
                ) : canRateCompleted ? (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.88}
                    onPress={() => setStep('rate')}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryBtnText}>
                      {translate('common.ui_rate_this_lesson')}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.88}
                    onPress={() => {
                      onClose();
                      onBookNextSlot();
                    }}
                    style={styles.primaryBtn}
                  >
                    <Text style={styles.primaryBtnText}>
                      {translate('common.ui_book_a_new_time')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </>
        )}

        {/* ==================== SCREEN 2: LIVE LESSON ==================== */}
        {step === 'live' && (
          <>
            <View style={{ paddingHorizontal: 18 }}>
              <View style={styles.liveMapPreview}>
                <Svg
                  viewBox="0 0 350 250"
                  preserveAspectRatio="none"
                  style={StyleSheet.absoluteFill}
                >
                  <Path
                    d="M-10 70H360M-10 190H360M90 -10V260M250 -10V260"
                    stroke="#FFFFFF"
                    strokeWidth={14}
                    fill="none"
                  />
                  <Path
                    d="M96 186C150 180 200 130 246 76"
                    stroke={DREVO_COLORS.cobalt}
                    strokeWidth={4}
                    strokeDasharray="2,10"
                    strokeLinecap="round"
                    fill="none"
                  />
                </Svg>

                <View style={[styles.liveMapBadge, isRtl ? { right: 12 } : { left: 12 }, rtlRow(isRtl)]}>
                  {session?.studentLat != null && session?.studentLng != null ? (
                    <>
                      <MapPin size={13} color={DREVO_COLORS.emerald} />
                      <Text style={styles.liveMapCoordText}>
                        {Number(session.studentLat).toFixed(4)},{' '}
                        {Number(session.studentLng).toFixed(4)}
                      </Text>
                    </>
                  ) : (
                    <Text style={styles.liveMapLabelText}>
                      {translate('common.ui_meeting_point')}
                    </Text>
                  )}
                </View>

                {/* Student Pin */}
                <View style={[styles.studentPin, rtlRow(isRtl)]}>
                  <User size={15} color="#FFFFFF" />
                  <Text style={styles.pinLabel}>{translate('common.ui_you_2')}</Text>
                </View>

                {/* Coach Pin */}
                <View
                  style={[
                    styles.coachPin,
                    rtlRow(isRtl),
                    {
                      left: liveStage === 0 ? '60%' : '42%',
                      top: liveStage === 0 ? '22%' : '56%',
                    },
                  ]}
                >
                  <Car size={15} color="#FFFFFF" />
                  <Text style={styles.pinLabel}>{coachFirst}</Text>
                </View>
              </View>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.scrollBody}
              showsVerticalScrollIndicator={false}
            >
              <View style={{ gap: 6, paddingTop: 12 }}>
                <Text style={[DREVO_TYPE.h1, { color: DREVO_COLORS.ink }, rtlText(isRtl)]}>
                  {liveStage === 0
                  ? translate('common.ui_share_your_location_when_you_arrive')
                  : liveStage === 1
                  ? translate('common.ui_your_location_is_shared')
                  : canRateNow
                  ? translate('common.ui_lesson_completed')
                  : translate('common.ui_lesson_in_progress')}
                </Text>
                <Text style={[styles.practiceBody, rtlText(isRtl)]}>
                  {liveStage === 0
                  ? translate('common.ui_wait_for_your_coach_at_the_meeting_point_they_ca')
                  : liveStage === 1
                  ? translate('common.ui_your_coach_starts_the_lesson_from_their_app_when')
                  : canRateNow
                  ? translate('common.ui_you_can_rate_the_lesson_now')
                  : translate('common.ui_drive_safe_your_coach_ends_the_lesson_from_their')}
                </Text>
              </View>

              {/* 3-Step Tracker Card */}
              <View style={styles.trackerCard}>
                {[
                  {
                    label: translate('common.ui_meet_your_coach'),
                    state: liveStage === 0 ? 'now' : 'done',
                  },
                  {
                    label: translate('common.ui_share_your_location'),
                    state: liveStage === 0 ? 'todo' : liveStage === 1 ? 'now' : 'done',
                  },
                  {
                    label: translate('common.ui_lesson'),
                    state: liveStage < 2 ? 'todo' : 'now',
                  },
                ].map((row, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.trackerRow,
                      rtlRow(isRtl),
                      idx > 0 && { borderTopWidth: 1, borderTopColor: DREVO_COLORS.surfaceMuted },
                    ]}
                  >
                    <View
                      style={[
                        styles.trackerBadge,
                        row.state === 'done'
                          ? { backgroundColor: DREVO_COLORS.emeraldSoft }
                          : row.state === 'now'
                          ? { backgroundColor: DREVO_COLORS.cobaltSoft }
                          : { backgroundColor: DREVO_COLORS.surfaceMuted },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '800',
                          color:
                            row.state === 'done'
                              ? DREVO_COLORS.emerald
                              : row.state === 'now'
                              ? DREVO_COLORS.cobalt
                              : DREVO_COLORS.inkMuted,
                        }}
                      >
                        {row.state === 'done' ? '✓' : row.state === 'now' ? '●' : '○'}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.trackerLabel,
                        rtlText(isRtl),
                        row.state === 'now'
                          ? { fontWeight: '800', color: DREVO_COLORS.ink }
                          : row.state === 'done'
                          ? { fontWeight: '700', color: DREVO_COLORS.emerald }
                          : { fontWeight: '500', color: DREVO_COLORS.inkMuted },
                      ]}
                    >
                      {row.label}
                    </Text>
                  </View>
                ))}
              </View>

              {/* Share Live Location */}
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                disabled={sharingLiveLocation}
                onPress={() => onShareLiveLocation(session?.id || '')}
                style={[styles.shareGpsBtn, rtlRow(isRtl)]}
              >
                {sharingLiveLocation ? (
                  <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
                ) : (
                  <Navigation size={18} color={DREVO_COLORS.cobalt} />
                )}
                <Text style={styles.shareGpsText}>
                  {sharingLiveLocation
                    ? translate('common.ui_sharing_location')
                    : session?.liveLocationSharing
                    ? translate('common.ui_update_my_live_location')
                    : translate('common.ui_share_my_live_location')}
                </Text>
              </TouchableOpacity>

              {Boolean(liveLocationError) && (
                <View style={styles.errorBanner}>
                  <Text style={[styles.errorBannerText, rtlText(isRtl)]}>
                    {liveLocationError}
                  </Text>
                </View>
              )}
            </ScrollView>

            <View style={styles.stickyFooter}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.88}
                disabled={sharingLiveLocation || (liveStage === 2 && !canRateNow)}
              onPress={handleLivePrimary}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>
                  {canRateNow
                  ? translate('common.ui_rate_the_lesson')
                  : liveStage === 2
                  ? translate('common.ui_waiting_for_the_coach_to_end_the_lesson')
                  : liveStage === 1
                  ? translate('common.ui_update_my_location')
                  : translate('common.ui_i_am_here_share_my_location')}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* ==================== SCREEN 3: RATE LESSON ==================== */}
        {step === 'rate' && (
          <>
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.rateScroll}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.rateCenterTop}>
                <Avatar src={coachAvatar} name={coachName} size="xl" verified />
                <Text style={styles.rateHeading}>
                  {translate('common.ui_how_was_your_lesson_with_value0', { value0: String(coachFirst) })}
                </Text>

                <View style={[styles.starsRow, rtlRow(isRtl)]}>
                  {[1, 2, 3, 4, 5].map((i) => {
                    const active = stars >= i;
                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={i}
                        activeOpacity={0.75}
                        onPress={() => {
                          triggerHaptic('light');
                          setStars(i);
                          setRateError(null);
                        }}
                        style={styles.starBtn}
                      >
                        <Star
                          size={38}
                          color={active ? DREVO_COLORS.amberIcon : '#8E94AB'}
                          fill={active ? DREVO_COLORS.amber : 'transparent'}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Text style={styles.starLabelText}>
                  {isRtl ? STAR_LABELS_AR[stars] : STAR_LABELS_EN[stars]}
                </Text>

                {Boolean(rateError) && (
                  <Text style={styles.rateErrorText}>{rateError}</Text>
                )}
              </View>

              <View style={{ gap: 10 }}>
                <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
                  {translate('common.ui_what_stood_out')}
                </Text>
                <View style={[styles.tagsWrap, rtlRow(isRtl)]}>
                  {ratingTagList.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={tag}
                        activeOpacity={0.8}
                        onPress={() =>
                          setSelectedTags((prev) =>
                            prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                          )
                        }
                        style={[styles.tagPill, active && styles.tagPillActive]}
                      >
                        <Text style={[styles.tagText, active && styles.tagTextActive]}>
                          {tag}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={{ gap: 8 }}>
                <Text style={[styles.commentLabel, rtlText(isRtl)]}>
                  {translate('common.ui_comment_optional')}
                </Text>
                <TextInput
                  multiline
                  numberOfLines={3}
                  value={comment}
                  onChangeText={setComment}
                  placeholder={
                    translate('common.ui_anything_the_next_student_should_know')
                  }
                  placeholderTextColor="#6B7189"
                  style={[styles.commentInput, rtlText(isRtl)]}
                />
              </View>
            </ScrollView>

            <View style={styles.stickyFooter}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.88}
                disabled={submittingRate}
                onPress={handleSubmitRate}
                style={[styles.primaryBtn, submittingRate && { opacity: 0.6 }]}
              >
                {submittingRate ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>
                    {translate('common.ui_submit_rating')}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: DREVO_COLORS.canvas },
  header: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 12,
    backgroundColor: DREVO_COLORS.canvas,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  sosBtn: {
    height: 42,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.crimson,
    alignItems: 'center',
    gap: 6,
  },
  sosBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingBottom: 28,
    gap: 14,
  },
  statusPill: {
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  detailHeading: {
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    letterSpacing: -0.4,
  },
  detailTopic: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  coachRowCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    padding: 15,
    alignItems: 'center',
    gap: 12,
  },
  coachName: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  coachCar: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  chatSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  specsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    padding: 15,
    gap: 12,
  },
  kvRow: {
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  kvLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  kvValue: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  sectionTitle: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  practiceBody: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  noticeCard: {
    padding: 14,
    borderRadius: 16,
    alignItems: 'flex-start',
    gap: 10,
  },
  noticeText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  grid2Row: {
    gap: 10,
  },
  actionOutlineBtn: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  actionDisabledBtn: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    opacity: 0.65,
  },
  actionOutlineText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  policyBox: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'flex-start',
    gap: 10,
  },
  policyTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  policyDesc: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  liveMapPreview: {
    height: 230,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#E3E8F4',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    position: 'relative',
  },
  liveMapBadge: {
    position: 'absolute',
    top: 12,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 5,
    ...DREVO_SHADOWS.soft,
  },
  liveMapCoordText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    fontVariant: ['tabular-nums'],
  },
  liveMapLabelText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  timerPill: {
    position: 'absolute',
    top: 12,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    gap: 6,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DREVO_COLORS.emerald,
  },
  timerPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  studentPin: {
    position: 'absolute',
    left: '16%',
    top: '63%',
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    gap: 6,
    ...DREVO_SHADOWS.cardSubtle,
  },
  coachPin: {
    position: 'absolute',
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 6,
    ...DREVO_SHADOWS.button,
  },
  pinLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  trackerCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  trackerRow: {
    minHeight: 48,
    alignItems: 'center',
    gap: 12,
  },
  trackerBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackerLabel: {
    flex: 1,
    fontSize: 15,
  },
  shareGpsBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareGpsText: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
  },
  errorBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  rateScroll: {
    paddingHorizontal: 18,
    paddingBottom: 28,
    gap: 20,
  },
  rateCenterTop: {
    alignItems: 'center',
    paddingTop: 8,
    gap: 10,
  },
  rateHeading: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  starsRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  starBtn: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starLabelText: {
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    minHeight: 24,
  },
  rateErrorText: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  tagsWrap: {
    flexWrap: 'wrap',
    gap: 8,
  },
  tagPill: {
    height: 42,
    paddingHorizontal: 15,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagPillActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
  tagText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  tagTextActive: {
    color: '#FFFFFF',
  },
  commentLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  commentInput: {
    minHeight: 88,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    lineHeight: 22,
    color: DREVO_COLORS.ink,
    textAlignVertical: 'top',
  },
  ratedRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
  },
  ratedCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 14,
  },
  ratedCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratedTitle: {
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  ratedSub: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
  },
  ratedActions: {
    paddingHorizontal: 22,
    paddingBottom: Platform.OS === 'ios' ? 32 : 22,
    gap: 10,
  },
  stickyFooter: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...DREVO_SHADOWS.button,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  secondaryFullBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryFullBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
});
