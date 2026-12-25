import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Car, MessageSquare, Plus, Sparkles, Star } from 'lucide-react-native';
import { ApiService } from '../../core/api/apiService';
import type { Instructor } from '../../core/types';
import { Avatar } from '../../components/Avatar';
import { DrevoModal } from '../../components/DrevoModal';
import { DREVO_COLORS, rtlRow, rtlText } from '../../theme/drevoTheme';

interface ReviewItem {
  id: string;
  sessionId?: string;
  sessionNumber?: number;
  instructorId: string;
  studentId: string;
  studentName: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAt: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  instructor: Instructor;
  isRtl?: boolean;
  canRate?: boolean;
  onOpenWriteReview: (instructor: Instructor) => void;
}

export const InstructorReviewsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  instructor,
  isRtl = true,
  canRate = false,
  onOpenWriteReview,
}) => {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [avgRating, setAvgRating] = useState<number>(instructor.rating || 0);
  const [totalCount, setTotalCount] = useState<number>(instructor.reviewsCount || 0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!isOpen || !instructor.id) return;
    let isMounted = true;
    setLoading(true);

    ApiService.getInstructorRatings(instructor.id).then((res) => {
      if (!isMounted) return;
      if (res && res.reviews) {
        setReviews(res.reviews);
        setAvgRating(res.averageRating || instructor.rating);
        setTotalCount(res.reviewsCount || res.reviews.length);
      }
      setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [isOpen, instructor.id, instructor.rating, instructor.reviewsCount]);

  if (!isOpen) return null;

  const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating)));
    starCounts[star] = (starCounts[star] || 0) + 1;
  });

  return (
    <DrevoModal
      visible={isOpen}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'تقييمات وآراء المتدربين' : 'Student Ratings & Reviews'}
      subtitle={
        isRtl
          ? 'تقييمات موثقة ومربوطة بحصص القيادة المعتمدة'
          : 'Verified post-lesson feedback from enrolled students'
      }
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} onPress={onClose} style={styles.closeBtn}>
            <Text style={styles.closeBtnText}>{isRtl ? 'إغلاق' : 'Close'}</Text>
          </TouchableOpacity>
          {canRate ? (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.88}
              onPress={() => {
                onClose();
                onOpenWriteReview(instructor);
              }}
              style={[styles.rateNowBtn, rtlRow(isRtl)]}
            >
              <Star size={15} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
              <Text style={styles.rateNowText}>
                {isRtl ? 'تقييم الحصة الآن' : 'Leave a Rating Now'}
              </Text>
            </TouchableOpacity>
          ) : (
            <Text style={[styles.unlockHint, rtlText(!isRtl)]}>
              {isRtl
                ? 'التقييم متاح فقط بعد إتمام حجز حصة مع هذا المدرب'
                : 'Rating unlocks after you book a lesson with this coach'}
            </Text>
          )}
        </View>
      }
    >
      <View style={styles.bodyGap}>
        {/* Coach Quick Card */}
        <View style={[styles.coachCard, rtlRow(isRtl)]}>
          <View style={[styles.coachLeft, rtlRow(isRtl)]}>
            <Avatar
              src={instructor.avatar}
              name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
              size="md"
              verified
              ring
            />
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <View style={[styles.nameRow, rtlRow(isRtl)]}>
                <Text style={[styles.coachName, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? instructor.nameAr : instructor.name}
                </Text>
                <Text style={styles.verifiedDotText}>
                  · {isRtl ? 'معتمد' : 'Verified'}
                </Text>
              </View>
              <View style={[styles.vehicleRow, rtlRow(isRtl)]}>
                <Car size={13} color={DREVO_COLORS.cobalt} />
                <Text style={styles.vehicleText} numberOfLines={1}>
                  {instructor.vehicleModel} ·{' '}
                  {instructor.transmission === 'automatic'
                    ? isRtl
                      ? 'أوتوماتيك'
                      : 'Auto'
                    : isRtl
                    ? 'مانيوال'
                    : 'Manual'}
                </Text>
              </View>
            </View>
          </View>

          {canRate && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => {
                onClose();
                onOpenWriteReview(instructor);
              }}
              style={[styles.writeMiniBtn, rtlRow(isRtl)]}
            >
              <Plus size={13} color="#FFFFFF" />
              <Text style={styles.writeMiniText}>
                {isRtl ? 'أضف تقييمك' : 'Rate Coach'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Rating Breakdown Card */}
        <View style={styles.breakdownCard}>
          <View style={styles.scoreSummaryRow}>
            <Text style={[styles.bigScore, styles.tabular]}>{avgRating.toFixed(1)}</Text>
            <View style={[styles.starsRow, rtlRow(isRtl)]}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={15}
                  color={avgRating >= s ? DREVO_COLORS.amber : DREVO_COLORS.borderStrong}
                  fill={avgRating >= s ? DREVO_COLORS.amber : 'transparent'}
                />
              ))}
            </View>
            <Text style={[styles.totalCountText, styles.tabular]}>
              {totalCount} {isRtl ? 'تقييم موثق بالموقع الجغرافي' : 'verified reviews'}
            </Text>
          </View>

          <View style={{ gap: 5 }}>
            {[5, 4, 3, 2, 1].map((starNum) => {
              const count = starCounts[starNum] || 0;
              const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
              return (
                <View key={starNum} style={[styles.barRow, rtlRow(isRtl)]}>
                  <Text style={[styles.barStarNum, styles.tabular]}>{starNum}</Text>
                  <Star size={12} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%` }]} />
                  </View>
                  <Text style={[styles.barPct, styles.tabular]}>{pct}%</Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Reviews List */}
        <View style={{ gap: 10 }}>
          <View style={[styles.listHeadRow, rtlRow(isRtl)]}>
            <View style={[styles.listHeadLeft, rtlRow(isRtl)]}>
              <MessageSquare size={14} color={DREVO_COLORS.cobalt} />
              <Text style={styles.listHeadTitle}>
                {isRtl ? 'تجارب وآراء المتدربين السابقة:' : 'Recent Student Experiences:'}
              </Text>
            </View>
            <Text style={styles.listLiveHint}>
              {isRtl ? 'محدث لحظياً' : 'Live verified'}
            </Text>
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
              <Text style={styles.loadingText}>
                {isRtl ? 'جاري تحميل التقييمات...' : 'Loading reviews...'}
              </Text>
            </View>
          ) : reviews.length === 0 ? (
            <View style={styles.emptyBox}>
              <Sparkles size={24} color={DREVO_COLORS.amber} />
              <Text style={styles.emptyTitle}>
                {isRtl ? 'لا توجد تقييمات مسجلة بعد' : 'No student reviews yet'}
              </Text>
              <Text style={styles.emptySub}>
                {isRtl
                  ? 'كن أول من يقيم تجربة الحصة مع هذا الكابتن!'
                  : 'Be the first to rate your lesson with this coach!'}
              </Text>
            </View>
          ) : (
            reviews.map((rev) => (
              <View key={rev.id} style={styles.reviewCard}>
                <View style={[styles.reviewTopRow, rtlRow(isRtl)]}>
                  <View style={[styles.reviewerLeft, rtlRow(isRtl)]}>
                    <View style={styles.initialCircle}>
                      <Text style={styles.initialLetter}>
                        {rev.studentName ? rev.studentName.charAt(0).toUpperCase() : 'S'}
                      </Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={[styles.reviewerNameRow, rtlRow(isRtl)]}>
                        <Text style={styles.reviewerName} numberOfLines={1}>
                          {rev.studentName}
                        </Text>
                        <Text style={styles.verifiedLessonTag}>
                          ·{' '}
                          {rev.sessionNumber
                            ? isRtl
                              ? `الحصة #${rev.sessionNumber}`
                              : `Lesson #${rev.sessionNumber}`
                            : isRtl
                            ? 'حصة معتمدة ✓'
                            : 'Verified Lesson'}
                        </Text>
                      </View>
                      <Text style={[styles.reviewDate, styles.tabular]}>
                        {rev.createdAt ? rev.createdAt.split(' ')[0] : 'Recently'}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.starsInline, rtlRow(isRtl)]}>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        size={13}
                        color={rev.rating >= s ? DREVO_COLORS.amber : DREVO_COLORS.border}
                        fill={rev.rating >= s ? DREVO_COLORS.amber : 'transparent'}
                      />
                    ))}
                  </View>
                </View>

                {Array.isArray(rev.tags) && rev.tags.length > 0 && (
                  <View style={[styles.revTagsWrap, rtlRow(isRtl)]}>
                    {rev.tags.map((t, idx) => (
                      <View key={idx} style={styles.revTagChip}>
                        <Text style={styles.revTagText}>{t}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {Boolean(rev.comment) && (
                  <View style={styles.commentQuoteBox}>
                    <Text style={[styles.commentQuoteText, rtlText(isRtl)]}>
                      "{rev.comment}"
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  bodyGap: { gap: 14 },
  coachCard: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  coachLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 10,
  },
  nameRow: {
    alignItems: 'center',
    gap: 4,
  },
  coachName: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    flexShrink: 1,
  },
  verifiedDotText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  vehicleRow: {
    alignItems: 'center',
    gap: 5,
  },
  vehicleText: {
    fontSize: 11.5,
    color: DREVO_COLORS.inkMuted,
    flexShrink: 1,
  },
  writeMiniBtn: {
    minHeight: 38,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 4,
  },
  writeMiniText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  breakdownCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFF9EB',
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    gap: 12,
  },
  scoreSummaryRow: {
    alignItems: 'center',
    gap: 4,
  },
  bigScore: {
    fontSize: 30,
    fontWeight: '900',
    color: DREVO_COLORS.amberTextDeep,
  },
  starsRow: {
    alignItems: 'center',
    gap: 3,
  },
  totalCountText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  barRow: {
    alignItems: 'center',
    gap: 7,
  },
  barStarNum: {
    width: 14,
    fontSize: 11.5,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
  },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: DREVO_COLORS.border,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: DREVO_COLORS.amber,
    borderRadius: 999,
  },
  barPct: {
    width: 32,
    fontSize: 10.5,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'right',
  },
  listHeadRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  listHeadLeft: {
    alignItems: 'center',
    gap: 6,
  },
  listHeadTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  listLiveHint: {
    fontSize: 10.5,
    color: DREVO_COLORS.inkMuted,
  },
  loadingWrap: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
  },
  emptyBox: {
    paddingVertical: 28,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  emptySub: {
    fontSize: 11.5,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  reviewCard: {
    padding: 13,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  reviewTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  reviewerLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  initialCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialLetter: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  reviewerNameRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  reviewerName: {
    fontSize: 12.5,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  verifiedLessonTag: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  reviewDate: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  starsInline: {
    alignItems: 'center',
    gap: 2,
  },
  revTagsWrap: {
    flexWrap: 'wrap',
    gap: 5,
  },
  revTagChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  revTagText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  commentQuoteBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  commentQuoteText: {
    fontSize: 12,
    lineHeight: 18,
    color: DREVO_COLORS.inkSecondary,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  footerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  closeBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  rateNowBtn: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rateNowText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  unlockHint: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
});
