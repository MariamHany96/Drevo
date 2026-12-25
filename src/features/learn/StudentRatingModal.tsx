import React, { useState } from 'react';
import { Star, X, Check, Award, ThumbsUp, Sparkles, MessageSquare, User } from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import { Avatar } from '@shared/ui';
import { errorText } from '@core/utils/errorText';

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
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>(['patient', 'moroor']);
  const [reviewerName, setReviewerName] = useState<string>(defaultStudentName || '');
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleTag = (tagId: string) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    );
  };

  const getEmotionalLabel = (stars: number) => {
    switch (stars) {
      case 5:
        return {
          text: isRtl ? 'ممتاز وتدريب استثنائي ⭐⭐⭐⭐⭐' : 'Exceptional & Highly Recommended ⭐⭐⭐⭐⭐',
          color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 4:
        return {
          text: isRtl ? 'جيد جداً ومدرب متعاون ⭐⭐⭐⭐' : 'Very Good & Helpful Coach ⭐⭐⭐⭐',
          color: 'bg-blue-50 text-blue-800 border-blue-200',
        };
      case 3:
        return {
          text: isRtl ? 'جيد ومقبول ⭐⭐⭐' : 'Good & Satisfactory ⭐⭐⭐',
          color: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 2:
        return {
          text: isRtl ? 'يحتاج لتحسين أسلوب التدريب ⭐⭐' : 'Needs Improvement ⭐⭐',
          color: 'bg-orange-50 text-orange-800 border-orange-200',
        };
      default:
        return {
          text: isRtl ? 'غير راضٍ عن تجربة الحصة ⭐' : 'Unsatisfactory Experience ⭐',
          color: 'bg-rose-50 text-rose-800 border-rose-200',
        };
    }
  };

  const currentStars = hoverRating !== null ? hoverRating : rating;
  const emotionalBadge = getEmotionalLabel(currentStars);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const studentDisplayName =
        reviewerName.trim() || defaultStudentName.trim() || (isRtl ? 'متدرب معتمد' : 'Verified Student');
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
        setSubmitted(true);
        if (onRatingSubmitted && res.newAverageRating !== undefined && res.newReviewsCount !== undefined) {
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
    } catch (err) {
      console.error('Failed to submit rating:', errorText(err));
      setSubmitError(isRtl ? 'تعذر حفظ التقييم حالياً، حاول مرة أخرى.' : 'Failed to save rating. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-testid="student-rating-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0A1230]/70 backdrop-blur-sm selection:bg-[#0044FC] selection:text-white"
    >
      <div className="relative w-full max-w-md bg-white rounded-3xl p-5 shadow-2xl border border-[#E4E7EF] text-[#0A1230] space-y-4 max-h-[92vh] flex flex-col overflow-hidden dm-animate-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-2 border-b border-[#E4E7EF] shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#FFF4DC] border border-[#FFB547]/40 flex items-center justify-center text-[#C27803]">
              <Award className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[#0A1230]">
                {sessionNumber
                  ? isRtl
                    ? `تقييم الحصة #${sessionNumber} مع المدرب`
                    : `Rate Lesson #${sessionNumber}`
                  : isRtl
                  ? 'تقييم تجربة الحصة مع المدرب'
                  : 'Rate Your Driving Lesson'}
              </h3>
              <p className="text-[11px] text-[#5F6582]">
                {isRtl
                  ? 'تقييم موثق بناءً على الحصة المحجوزة'
                  : 'Verified per-lesson student feedback'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full hover:bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-10 flex flex-col items-center justify-center text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#E6F6EE] text-[#0B8A4E] flex items-center justify-center shadow-inner animate-bounce">
              <Check className="w-9 h-9 stroke-[3]" />
            </div>
            <h4 className="font-extrabold text-lg text-[#0A1230]">
              {isRtl ? 'شكراً لتقييمك الصادق!' : 'Thank you for your rating!'}
            </h4>
            <p className="text-xs text-[#3D4466] max-w-xs leading-relaxed">
              {isRtl
                ? 'تم تسجيل تقييمك في قاعدة البيانات وتحديث معدل الكابتن بنجاح. رأيك يساعد مجتمع المتدربين!'
                : 'Your feedback was saved and coach rating updated in real-time.'}
            </p>
            <div className="flex items-center gap-1 text-[#FFB547] font-bold text-xs pt-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="w-4 h-4 fill-[#FFB547] text-[#FFB547]" />
              ))}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto pe-1 flex-1">
            {/* Instructor Summary Card */}
            <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center gap-3">
              <Avatar src={instructorAvatar} name={instructorName} size="md" verified ring />
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-semibold text-[#5F6582] block uppercase tracking-wider">
                  {isRtl ? 'المدرب المعتمد' : 'Certified Coach'}
                </span>
                <h4 className="font-bold text-sm text-[#0A1230] truncate">{instructorName}</h4>
                <p className="text-[11px] text-[#5F6582] mt-0.5 truncate">
                  {isRtl
                    ? 'التقييم يساهم في مكافأة الكباتن المتميزين وضمان أعلى معايير الأمان'
                    : 'Helps reward top coaches & maintain safety standards'}
                </p>
              </div>
            </div>

            {/* Interactive Tactile Star Rating Selector */}
            <div className="text-center py-2 bg-[#FFF4DC]/35 rounded-2xl border border-[#FFB547]/30 p-3">
              <label className="block text-xs font-bold text-[#0A1230] mb-2">
                {isRtl ? 'كم نجمة تعطي أداء الحصة التدريبية؟' : 'How would you rate this driving lesson?'}
              </label>

              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const isFilled = currentStars >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(null)}
                      onClick={() => setRating(star)}
                      className="p-1.5 transition-transform hover:scale-125 active:scale-95 cursor-pointer focus:outline-none"
                    >
                      <Star
                        className={`w-9 h-9 transition-colors ${
                          isFilled
                            ? 'text-[#FFB547] fill-[#FFB547] drop-shadow-sm'
                            : 'text-[#C9CEDB] hover:text-[#FFB547]/50'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Emotional Reaction Label */}
              <div className="mt-2.5">
                <span
                  className={`inline-block font-bold text-xs px-3.5 py-1 rounded-xl border transition-all ${emotionalBadge.color}`}
                >
                  {emotionalBadge.text}
                </span>
              </div>
            </div>

            {/* Reviewer Name (Dynamic Student Name) */}
            <div>
              <label className="text-xs font-semibold text-[#0A1230] mb-1 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#0044FC]" />
                <span>{isRtl ? 'اسم المتدرب (يظهر في التقييم العام):' : 'Your Student Display Name:'}</span>
              </label>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder={defaultStudentName || (isRtl ? 'مثال: زياد مصطفى' : 'e.g. Ziad Mostafa')}
                className="w-full px-3 py-2 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white transition-all font-medium"
              />
            </div>

            {/* Automotive Feedback Tags */}
            <div>
              <label className="text-xs font-semibold text-[#0A1230] mb-1.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#0044FC]" />
                <span>{isRtl ? 'ما الذي ميز أسلوب الكابتن في الحصة؟' : 'What stood out in this session?'}</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_TAGS_PRESETS.map((tag) => {
                  const tagText = isRtl ? tag.labelAr : tag.labelEn;
                  const isSelected = selectedTagIds.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                          : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:bg-[#F0F2F7] hover:border-[#C9CEDB]'
                      }`}
                    >
                      {isSelected ? '✓ ' : '+ '}
                      {tagText}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Feedback Comment */}
            <div>
              <label className="text-xs font-semibold text-[#0A1230] mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-[#0044FC]" />
                  <span>{isRtl ? 'رأيك وملاحظاتك للكابتن (اختياري):' : 'Detailed feedback / review comments:'}</span>
                </span>
                <span className="text-[10px] text-[#5F6582] font-mono tabular-nums">{comment.length}/300</span>
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value.slice(0, 300))}
                rows={3}
                placeholder={
                  isRtl
                    ? 'مثال: الكابتن كان هادئاً جداً وساعدني في تخطي الخوف تماماً من الطريق الدائري والميادين المزدحمة...'
                    : 'Example: Coach was very calm and helped me master highway merging and parallel parking...'
                }
                className="w-full p-3 bg-[#F6F7FA] border border-[#E4E7EF] rounded-2xl text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white transition-all resize-none"
              />
            </div>

            {submitError && (
              <div className="p-2.5 rounded-xl bg-[#FDECEA] border border-[#B42318]/20 text-xs font-semibold text-[#B42318]">
                {submitError}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[44px] w-full py-3 rounded-2xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm dm-press transition-all cursor-pointer disabled:bg-[#C9CEDB] disabled:cursor-not-allowed"
            >
              <ThumbsUp className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? isRtl ? 'جاري حفظ التقييم وحساب المعدل...' : 'Saving rating to database...'
                  : isRtl ? 'اعتماد وإرسال التقييم' : 'Submit Review & Rating'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
