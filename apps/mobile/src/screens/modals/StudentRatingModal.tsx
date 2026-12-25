import React, { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  MessageSquare,
  Sparkles,
  Star,
  ThumbsUp,
  User,
} from 'lucide-react-native';
import { ApiService } from '../../core/api/apiService';
import { Avatar } from '../../components/Avatar';
import { DrevoModal } from '../../components/DrevoModal';
import { triggerHaptic } from '../../services/nativeBridge';
import { DREVO_COLORS, rtlRow, rtlText } from '../../theme/drevoTheme';

interface StudentRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  instructorId: string;
  instructorName: string;
  instructorAvatar?: string;
  sessionId?: string;
  sessionNumber?: number;
  packagePassId?: string;
  studentId?: string;
  studentName?: string;
  isRtl?: boolean;
  onRatingSubmitted?: (newRating: number, reviewsCount: number) => void;
}

const FEEDBACK_TAGS_PRESETS = [
  { id: 'patient', labelAr: 'صبور وهادئ جداً', labelEn: 'Patient & calm with beginners' },
  { id: 'moroor', labelAr: 'شرح متميز لاختبار المرور', labelEn: 'Moroor license exam prep' },
  { id: 'clean_car', labelAr: 'سيارة حديثة ومكيفة ونظيفة', labelEn: 'Modern clean AC vehicle' },
  { id: 'punctual', labelAr: 'دقة تامة في المواعيد', labelEn: 'Strictly punctual' },
  { id: 'parallel_park', labelAr: 'إتقان الركن الموازي', labelEn: 'Parallel parking pro' },
  { id: 'ring_road', labelAr: 'ثقة على الطريق الدائري والمحاور', labelEn: 'Ring road highway confidence' },
  { id: 'smooth_pedals', labelAr: 'تحكم ناعم في الفرامل والدواسات', labelEn: 'Smooth pedal control' },
  { id: 'roundabouts', labelAr: 'أولويات الميادين والزحام', labelEn: 'Roundabouts & rush hour maneuvers' },
];

export const StudentRatingModal: React.FC<StudentRatingModalProps> = ({
  isOpen,
  onClose,
  instructorId,
  instructorName,
  instructorAvatar,
  sessionId,
  sessionNumber,
  packagePassId,
  studentId = '',
  studentName: defaultStudentName = '',
  isRtl = true,
  onRatingSubmitted,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(['patient', 'moroor']);
  const [reviewerName, setReviewerName] = useState<string>(defaultStudentName || '');
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleTag = (tagId: string) => {
    triggerHaptic('light');
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const getEmotionalLabel = (stars: number) => {
    switch (stars) {
      case 5:
        return {
          text: isRtl ? 'ممتاز وتدريب استثنائي ⭐⭐⭐⭐⭐' : 'Exceptional & Highly Recommended ⭐⭐⭐⭐⭐',
          bg: DREVO_COLORS.emeraldSoft,
          fg: DREVO_COLORS.emerald,
          border: DREVO_COLORS.emeraldBorder,
        };
      case 4:
        return {
          text: isRtl ? 'جيد جداً ومدرب متعاون ⭐⭐⭐⭐' : 'Very Good & Helpful Coach ⭐⭐⭐⭐',
          bg: DREVO_COLORS.cobaltSoft,
          fg: DREVO_COLORS.cobalt,
          border: DREVO_COLORS.cobaltBorder,
        };
      case 3:
        return {
          text: isRtl ? 'جيد ومقبول ⭐⭐⭐' : 'Good & Satisfactory ⭐⭐⭐',
          bg: DREVO_COLORS.amberSoft,
          fg: DREVO_COLORS.amberText,
          border: DREVO_COLORS.amberBorder,
        };
      case 2:
        return {
          text: isRtl ? 'يحتاج لتحسين أسلوب التدريب ⭐⭐' : 'Needs Improvement ⭐⭐',
          bg: DREVO_COLORS.amberSoft,
          fg: DREVO_COLORS.amberTextDeep,
          border: DREVO_COLORS.amberBorder,
        };
      default:
        return {
          text: isRtl ? 'غير راضٍ عن تجربة الحصة ⭐' : 'Unsatisfactory Experience ⭐',
          bg: DREVO_COLORS.crimsonSoft,
          fg: DREVO_COLORS.crimson,
          border: DREVO_COLORS.crimsonBorder,
        };
    }
  };

  const emotionalBadge = getEmotionalLabel(rating);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const studentDisplayName =
        reviewerName.trim() ||
        defaultStudentName.trim() ||
        (isRtl ? 'متدرب معتمد' : 'Verified Student');
      const resolvedTagTexts = selectedTagIds.map((id) => {
        const found = FEEDBACK_TAGS_PRESETS.find((t) => t.id === id);
        return found ? (isRtl ? found.labelAr : found.labelEn) : id;
      });
      const res = await ApiService.submitInstructorRating(instructorId, {
        sessionId: sessionId || `sess-${Date.now()}`,
        sessionNumber,
        packagePassId,
        studentId,
        studentName: studentDisplayName,
        rating,
        tags: resolvedTagTexts,
        comment: comment.trim(),
      });

      if (res && res.success) {
        triggerHaptic('success');
        setSubmitted(true);
        if (
          onRatingSubmitted &&
          res.newAverageRating !== undefined &&
          res.newReviewsCount !== undefined
        ) {
          onRatingSubmitted(res.newAverageRating, res.newReviewsCount);
        }
        setTimeout(() => {
          onClose();
          setSubmitted(false);
          setComment('');
        }, 1600);
      } else {
        setSubmitError(
          isRtl
            ? res?.errorAr || res?.error || 'يجب حجز الحصة مع هذا المدرب أولاً قبل إرسال التقييم.'
            : res?.error || 'You must book a lesson with this instructor before submitting a rating.'
        );
      }
    } catch {
      setSubmitError(
        isRtl ? 'تعذر حفظ التقييم حالياً، حاول مرة أخرى.' : 'Failed to save rating. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DrevoModal
      visible={isOpen}
      onClose={onClose}
      isRtl={isRtl}
      title={
        sessionNumber
          ? isRtl
            ? `تقييم الحصة #${sessionNumber} مع المدرب`
            : `Rate Lesson #${sessionNumber}`
          : isRtl
          ? 'تقييم تجربة الحصة مع المدرب'
          : 'Rate Your Driving Lesson'
      }
      subtitle={
        isRtl ? 'تقييم موثق بناءً على الحصة المحجوزة' : 'Verified per-lesson student feedback'
      }
    >
      {submitted ? (
        <View style={styles.submittedWrap}>
          <View style={styles.submittedCircle}>
            <Check size={34} color={DREVO_COLORS.emeraldBright} strokeWidth={3} />
          </View>
          <Text style={styles.submittedTitle}>
            {isRtl ? 'شكراً لتقييمك الصادق!' : 'Thank you for your rating!'}
          </Text>
          <Text style={styles.submittedDesc}>
            {isRtl
              ? 'تم تسجيل تقييمك في قاعدة البيانات وتحديث معدل الكابتن بنجاح. رأيك يساعد مجتمع المتدربين!'
              : 'Your feedback was saved and coach rating updated in real-time.'}
          </Text>
          <View style={[styles.starsTinyRow, rtlRow(isRtl)]}>
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                size={16}
                color={DREVO_COLORS.amber}
                fill={DREVO_COLORS.amber}
              />
            ))}
          </View>
        </View>
      ) : (
        <View style={styles.formGap}>
          {/* Instructor Summary Card */}
          <View style={[styles.coachCard, rtlRow(isRtl)]}>
            <Avatar src={instructorAvatar} name={instructorName} size="md" verified ring />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={[styles.certifiedTag, rtlText(isRtl)]}>
                {isRtl ? 'المدرب المعتمد' : 'Certified Coach'}
              </Text>
              <Text style={[styles.coachName, rtlText(isRtl)]} numberOfLines={1}>
                {instructorName}
              </Text>
              <Text style={[styles.coachHint, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl
                  ? 'التقييم يساهم في مكافأة الكباتن المتميزين وضمان أعلى معايير الأمان'
                  : 'Helps reward top coaches & maintain safety standards'}
              </Text>
            </View>
          </View>

          {/* Star Selector */}
          <View style={styles.starBox}>
            <Text style={styles.starBoxLabel}>
              {isRtl ? 'كم نجمة تعطي أداء الحصة التدريبية؟' : 'How would you rate this driving lesson?'}
            </Text>

            <View style={[styles.starsRow, rtlRow(isRtl)]}>
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled = rating >= star;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={star}
                    activeOpacity={0.75}
                    onPress={() => {
                      triggerHaptic('light');
                      setRating(star);
                    }}
                    style={styles.starHit}
                  >
                    <Star
                      size={35}
                      color={isFilled ? DREVO_COLORS.amber : DREVO_COLORS.borderStrong}
                      fill={isFilled ? DREVO_COLORS.amber : 'transparent'}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>

            <View
              style={[
                styles.emotionPill,
                { backgroundColor: emotionalBadge.bg, borderColor: emotionalBadge.border },
              ]}
            >
              <Text style={[styles.emotionText, { color: emotionalBadge.fg }]}>
                {emotionalBadge.text}
              </Text>
            </View>
          </View>

          {/* Reviewer Name */}
          <View style={{ gap: 6 }}>
            <View style={[styles.labelIconRow, rtlRow(isRtl)]}>
              <User size={14} color={DREVO_COLORS.cobalt} />
              <Text style={styles.fieldLabel}>
                {isRtl ? 'اسم المتدرب (يظهر في التقييم العام):' : 'Your Student Display Name:'}
              </Text>
            </View>
            <TextInput
              value={reviewerName}
              onChangeText={setReviewerName}
              placeholder={defaultStudentName || (isRtl ? 'مثال: زياد مصطفى' : 'e.g. Ziad Mostafa')}
              placeholderTextColor="#6B7189"
              style={[styles.textInput, rtlText(isRtl)]}
            />
          </View>

          {/* Tags */}
          <View style={{ gap: 6 }}>
            <View style={[styles.labelIconRow, rtlRow(isRtl)]}>
              <Sparkles size={14} color={DREVO_COLORS.cobalt} />
              <Text style={styles.fieldLabel}>
                {isRtl ? 'ما الذي ميز أسلوب الكابتن في الحصة؟' : 'What stood out in this session?'}
              </Text>
            </View>
            <View style={[styles.tagsWrap, rtlRow(isRtl)]}>
              {FEEDBACK_TAGS_PRESETS.map((tag) => {
                const tagText = isRtl ? tag.labelAr : tag.labelEn;
                const isSelected = selectedTagIds.includes(tag.id);
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={tag.id}
                    activeOpacity={0.8}
                    onPress={() => toggleTag(tag.id)}
                    style={[styles.tagChip, isSelected && styles.tagChipSelected]}
                  >
                    <Text style={[styles.tagChipText, isSelected && styles.tagChipTextSelected]}>
                      {isSelected ? '✓ ' : '+ '}
                      {tagText}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Comment */}
          <View style={{ gap: 6 }}>
            <View style={[styles.commentHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.labelIconRow, rtlRow(isRtl)]}>
                <MessageSquare size={14} color={DREVO_COLORS.cobalt} />
                <Text style={styles.fieldLabel}>
                  {isRtl ? 'رأيك وملاحظاتك للكابتن (اختياري):' : 'Detailed feedback / review comments:'}
                </Text>
              </View>
              <Text style={styles.counterText}>{comment.length}/300</Text>
            </View>
            <TextInput
              multiline
              numberOfLines={3}
              value={comment}
              onChangeText={(txt: string) => setComment(txt.slice(0, 300))}
              placeholder={
                isRtl
                  ? 'مثال: الكابتن كان هادئاً جداً وساعدني في تخطي الخوف تماماً من الطريق الدائري والميادين المزدحمة...'
                  : 'Example: Coach was very calm and helped me master highway merging and parallel parking...'
              }
              placeholderTextColor="#6B7189"
              style={[styles.commentArea, rtlText(isRtl)]}
            />
          </View>

          {Boolean(submitError) && (
            <View style={styles.errorBox}>
              <Text style={[styles.errorText, rtlText(isRtl)]}>{submitError}</Text>
            </View>
          )}

          {/* Submit */}
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.88}
            disabled={isSubmitting}
            onPress={handleSubmit}
            style={[
              styles.submitBtn,
              rtlRow(isRtl),
              isSubmitting && { backgroundColor: DREVO_COLORS.borderStrong },
            ]}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <ThumbsUp size={16} color="#FFFFFF" />
            )}
            <Text style={styles.submitBtnText}>
              {isSubmitting
                ? isRtl
                  ? 'جاري حفظ التقييم وحساب المعدل...'
                  : 'Saving rating to database...'
                : isRtl
                ? 'اعتماد وإرسال التقييم'
                : 'Submit Review & Rating'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  formGap: { gap: 14 },
  submittedWrap: {
    paddingVertical: 34,
    alignItems: 'center',
    gap: 12,
  },
  submittedCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submittedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  submittedDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  starsTinyRow: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 4,
  },
  coachCard: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 12,
  },
  certifiedTag: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    textTransform: 'uppercase',
  },
  coachName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  coachHint: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  starBox: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFF9EB',
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'center',
    gap: 10,
  },
  starBoxLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  starsRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  starHit: {
    padding: 5,
  },
  emotionPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  emotionText: {
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
  },
  labelIconRow: {
    alignItems: 'center',
    gap: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  textInput: {
    height: 42,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  tagsWrap: {
    flexWrap: 'wrap',
    gap: 6,
  },
  tagChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagChipSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  tagChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  tagChipTextSelected: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '700',
  },
  commentHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  counterText: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  commentArea: {
    minHeight: 80,
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    fontSize: 12.5,
    color: DREVO_COLORS.ink,
    textAlignVertical: 'top',
  },
  errorBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
