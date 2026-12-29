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
import { translate, type TextKey } from '../../helpers/translate';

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

const FEEDBACK_TAGS_PRESETS: Array<{ id: string; labelKey: TextKey }> = [
  { id: 'patient', labelKey: 'common.ui_rating_tag_patient' },
  { id: 'moroor', labelKey: 'common.ui_rating_tag_moroor' },
  { id: 'clean_car', labelKey: 'common.ui_rating_tag_clean_car' },
  { id: 'punctual', labelKey: 'common.ui_rating_tag_punctual' },
  { id: 'parallel_park', labelKey: 'common.ui_rating_tag_parallel_park' },
  { id: 'ring_road', labelKey: 'common.ui_rating_tag_ring_road' },
  { id: 'smooth_pedals', labelKey: 'common.ui_rating_tag_smooth_pedals' },
  { id: 'roundabouts', labelKey: 'common.ui_rating_tag_roundabouts' },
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
          text: translate('common.ui_exceptional_highly_recommended'),
          bg: DREVO_COLORS.emeraldSoft,
          fg: DREVO_COLORS.emerald,
          border: DREVO_COLORS.emeraldBorder,
        };
      case 4:
        return {
          text: translate('common.ui_very_good_helpful_coach'),
          bg: DREVO_COLORS.cobaltSoft,
          fg: DREVO_COLORS.cobalt,
          border: DREVO_COLORS.cobaltBorder,
        };
      case 3:
        return {
          text: translate('common.ui_good_satisfactory'),
          bg: DREVO_COLORS.amberSoft,
          fg: DREVO_COLORS.amberText,
          border: DREVO_COLORS.amberBorder,
        };
      case 2:
        return {
          text: translate('common.ui_needs_improvement'),
          bg: DREVO_COLORS.amberSoft,
          fg: DREVO_COLORS.amberTextDeep,
          border: DREVO_COLORS.amberBorder,
        };
      default:
        return {
          text: translate('common.ui_unsatisfactory_experience'),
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
        (translate('common.ui_verified_student'));
      const resolvedTagTexts = selectedTagIds.map((id) => {
        const found = FEEDBACK_TAGS_PRESETS.find((t) => t.id === id);
        return found ? translate(found.labelKey) : id;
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
        translate('common.ui_failed_to_save_rating_please_try_again')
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
          ? translate('common.ui_rate_lesson_value0', { value0: String(sessionNumber) })
          : translate('common.ui_rate_your_driving_lesson')
      }
      subtitle={
        translate('common.ui_verified_per_lesson_student_feedback')
      }
    >
      {submitted ? (
        <View style={styles.submittedWrap}>
          <View style={styles.submittedCircle}>
            <Check size={34} color={DREVO_COLORS.emeraldBright} strokeWidth={3} />
          </View>
          <Text style={styles.submittedTitle}>
            {translate('common.ui_thank_you_for_your_rating')}
          </Text>
          <Text style={styles.submittedDesc}>
            {translate('common.ui_your_feedback_was_saved_and_coach_rating_updated')}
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
                {translate('common.ui_certified_coach_2')}
              </Text>
              <Text style={[styles.coachName, rtlText(isRtl)]} numberOfLines={1}>
                {instructorName}
              </Text>
              <Text style={[styles.coachHint, rtlText(isRtl)]} numberOfLines={1}>
                {translate('common.ui_helps_reward_top_coaches_maintain_safety_standar')}
              </Text>
            </View>
          </View>

          {/* Star Selector */}
          <View style={styles.starBox}>
            <Text style={styles.starBoxLabel}>
              {translate('common.ui_how_would_you_rate_this_driving_lesson')}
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
                {translate('common.ui_your_student_display_name')}
              </Text>
            </View>
            <TextInput
              value={reviewerName}
              onChangeText={setReviewerName}
              placeholder={defaultStudentName || (translate('common.ui_e_g_ziad_mostafa'))}
              placeholderTextColor="#6B7189"
              style={[styles.textInput, rtlText(isRtl)]}
            />
          </View>

          {/* Tags */}
          <View style={{ gap: 6 }}>
            <View style={[styles.labelIconRow, rtlRow(isRtl)]}>
              <Sparkles size={14} color={DREVO_COLORS.cobalt} />
              <Text style={styles.fieldLabel}>
                {translate('common.ui_what_stood_out_in_this_session')}
              </Text>
            </View>
            <View style={[styles.tagsWrap, rtlRow(isRtl)]}>
              {FEEDBACK_TAGS_PRESETS.map((tag) => {
                const tagText = translate(tag.labelKey);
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
                  {translate('common.ui_detailed_feedback_review_comments')}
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
                translate('common.ui_example_coach_was_very_calm_and_helped_me_master')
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
                ? translate('common.ui_saving_rating_to_database')
                : translate('common.ui_submit_review_rating')}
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
