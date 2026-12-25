import React, { useState, useEffect } from 'react';
import { Star, X, MessageSquare, Plus, Car, Sparkles } from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import { Instructor } from '@core/types';
import { Avatar } from '@shared/ui';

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

  // Star distribution breakdown
  const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviews.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating)));
    starCounts[star] = (starCounts[star] || 0) + 1;
  });

  return (
    <div
      data-testid="instructor-reviews-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0A1230]/65 backdrop-blur-sm selection:bg-[#0044FC] selection:text-white"
    >
      <div className="relative w-full max-w-lg bg-white border border-[#E4E7EF] rounded-3xl p-5 shadow-2xl text-[#0A1230] max-h-[90vh] flex flex-col overflow-hidden dm-animate-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EF] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFF4DC] border border-[#FFB547]/40 flex items-center justify-center text-[#B45309]">
              <Star className="w-5 h-5 fill-[#FFB547] text-[#FFB547]" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#0A1230]">
                {isRtl ? 'تقييمات وآراء المتدربين' : 'Student Ratings & Reviews'}
              </h3>
              <p className="text-[11px] text-[#5F6582]">
                {isRtl ? 'تقييمات موثقة ومربوطة بحصص القيادة المعتمدة' : 'Verified post-lesson feedback from enrolled students'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            className="p-2 rounded-xl hover:bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pe-1">
          {/* Coach Quick Card */}
          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Avatar
                src={instructor.avatar}
                name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                size="md"
                verified
                ring
              />
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h4 className="font-bold text-sm text-[#0A1230]">
                    {isRtl ? instructor.nameAr : instructor.name}
                  </h4>
                  <span className="text-[11px] font-semibold text-[#0B8A4E]">
                    · {isRtl ? 'معتمد' : 'Verified'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#5F6582] mt-0.5">
                  <Car className="w-3.5 h-3.5 text-[#0044FC]" />
                  <span>{instructor.vehicleModel}</span>
                  <span>·</span>
                  <span>{instructor.transmission === 'automatic' ? (isRtl ? 'أوتوماتيك' : 'Auto') : (isRtl ? 'مانيوال' : 'Manual')}</span>
                </div>
              </div>
            </div>

            {canRate && (
              <button
                onClick={() => {
                  onClose();
                  onOpenWriteReview(instructor);
                }}
                className="min-h-[40px] py-2 px-3 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isRtl ? 'أضف تقييمك' : 'Rate Coach'}</span>
              </button>
            )}
          </div>

          {/* Rating Score & Star Breakdown Bar */}
          <div className="p-4 rounded-2xl bg-[#FFF4DC]/65 border border-[#F5DFA8] flex flex-col sm:flex-row items-center gap-4">
            <div className="text-center sm:text-start shrink-0 sm:pe-4 sm:border-e border-[#F5DFA8]">
              <span className="font-black text-3xl font-mono tabular-nums text-[#7A4D00] tracking-tight">
                {avgRating.toFixed(1)}
              </span>
              <div className="flex items-center justify-center sm:justify-start gap-1 my-1">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${
                      avgRating >= s ? 'text-[#FFB547] fill-[#FFB547]' : 'text-[#C9CEDB]'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-[#3D4466] tabular-nums">
                {totalCount} {isRtl ? 'تقييم موثق بالموقع الجغرافي' : 'verified reviews'}
              </span>
            </div>

            {/* Bars */}
            <div className="flex-1 w-full space-y-1 text-[11px]">
              {[5, 4, 3, 2, 1].map((starNum) => {
                const count = starCounts[starNum] || 0;
                const pct = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
                return (
                  <div key={starNum} className="flex items-center gap-2">
                    <span className="w-4 font-mono tabular-nums font-bold text-[#3D4466] text-end">{starNum}</span>
                    <Star className="w-3 h-3 text-[#FFB547] fill-[#FFB547] shrink-0" />
                    <div className="flex-1 h-2 bg-[#E4E7EF] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FFB547] rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 font-mono tabular-nums text-[10px] text-[#5F6582] text-end">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reviews List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="font-bold text-xs text-[#0A1230] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#0044FC]" />
                <span>{isRtl ? 'تجارب وآراء المتدربين السابقة:' : 'Recent Student Experiences:'}</span>
              </h5>
              <span className="text-[10px] text-[#5F6582]">
                {isRtl ? 'محدث لحظياً من قاعدة البيانات' : 'Live from verified bookings'}
              </span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-xs text-[#5F6582] animate-pulse">
                {isRtl ? 'جاري تحميل التقييمات...' : 'Loading reviews...'}
              </div>
            ) : reviews.length === 0 ? (
              <div className="py-8 text-center rounded-2xl bg-[#F6F7FA] border border-dashed border-[#C9CEDB] p-6 space-y-2">
                <Sparkles className="w-6 h-6 text-[#FFB547] mx-auto" />
                <p className="text-xs font-bold text-[#0A1230]">
                  {isRtl ? 'لا توجد تقييمات مسجلة بعد' : 'No student reviews yet'}
                </p>
                <p className="text-[11px] text-[#5F6582] max-w-xs mx-auto">
                  {isRtl ? 'كن أول من يقيم تجربة الحصة مع هذا الكابتن!' : 'Be the first to rate your lesson with this coach!'}
                </p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-2xl bg-white border border-[#E4E7EF] hover:border-[#C9CEDB] transition-colors shadow-2xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[#EBF0FF] text-[#0044FC] font-bold text-xs flex items-center justify-center shrink-0">
                        {rev.studentName ? rev.studentName.charAt(0).toUpperCase() : 'S'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h6 className="font-bold text-xs text-[#0A1230]">{rev.studentName}</h6>
                          <span className="text-[11px] text-[#0B8A4E] font-semibold">
                            · {rev.sessionNumber
                              ? isRtl
                                ? `الحصة #${rev.sessionNumber}`
                                : `Lesson #${rev.sessionNumber}`
                              : isRtl
                              ? 'حصة معتمدة ✓'
                              : 'Verified Lesson'}
                          </span>
                        </div>
                        <span className="text-[10px] text-[#5F6582] block font-mono tabular-nums">
                          {rev.createdAt ? rev.createdAt.split(' ')[0] : 'Recently'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 text-[#FFB547] font-bold text-xs">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            rev.rating >= s ? 'text-[#FFB547] fill-[#FFB547]' : 'text-[#E4E7EF]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Tags */}
                  {Array.isArray(rev.tags) && rev.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {rev.tags.map((t, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-lg bg-[#EBF0FF] border border-[#D6E0FF] text-[10px] text-[#0044FC] font-semibold"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Comment */}
                  {rev.comment && (
                    <p className="text-xs text-[#3D4466] leading-relaxed bg-[#F6F7FA] p-2.5 rounded-xl border border-[#E4E7EF]">
                      "{rev.comment}"
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-3 border-t border-[#E4E7EF] flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-xl bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] transition-colors cursor-pointer"
          >
            {isRtl ? 'إغلاق' : 'Close'}
          </button>

          {canRate ? (
            <button
              onClick={() => {
                onClose();
                onOpenWriteReview(instructor);
              }}
              className="min-h-[44px] flex-1 py-2.5 px-4 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs dm-press cursor-pointer"
            >
              <Star className="w-4 h-4 fill-[#FFB547] text-[#FFB547]" />
              <span>{isRtl ? 'تقييم الحصة الآن' : 'Leave a Rating Now'}</span>
            </button>
          ) : (
            <span className="flex-1 text-end text-[11px] font-medium text-[#5F6582]">
              {isRtl
                ? 'التقييم متاح فقط بعد إتمام حجز حصة مع هذا المدرب'
                : 'Rating unlocks after you book a lesson with this coach'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
