import React, { useState } from 'react';
import { Instructor, InstructorVideoReel } from '@core/types';
import {
  X,
  Play,
  Star,
  ShieldCheck,
  MapPin,
  Car,
  Eye,
  Award,
  Film,
  Image as ImageIcon,
  CheckCircle,
  CreditCard,
} from 'lucide-react';
import { Avatar, getYouTubeThumbnailUrl, isVideoMediaSource, VideoWebView } from '@shared/ui';
import { resolveAreaBilingualLabels } from '@core/booking/areaMatcher';
import heroDrivemate from '../../assets/images/app_hero_drivemate_1792693240178.jpg';

interface Props {
  instructor: Instructor;
  isRtl: boolean;
  onClose: () => void;
  onBook: (coach: Instructor) => void;
  initialTab?: 'reels' | 'gallery' | 'about';
  initialReel?: InstructorVideoReel;
}

/** A neutral picture shown while a video has no preview of its own. */
export const COVER_PHOTO = heroDrivemate;

export const InstructorMediaProfileModal: React.FC<Props> = ({
  instructor,
  isRtl,
  onClose,
  onBook,
  initialTab = 'reels',
  initialReel,
}) => {
  const [activeTab, setActiveTab] = useState<'reels' | 'gallery' | 'about'>(initialTab);
  const [playingReel, setPlayingReel] = useState<InstructorVideoReel | null>(initialReel || null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const reels =
    instructor.videoReels && instructor.videoReels.length > 0
      ? instructor.videoReels
      : [];

  const gallery =
    instructor.imageUrls && instructor.imageUrls.length > 0
      ? instructor.imageUrls
      : instructor.galleryPhotos && instructor.galleryPhotos.length > 0
      ? instructor.galleryPhotos
      : [];

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/70 backdrop-blur-md dm-animate-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-t-3xl sm:rounded-3xl border border-[#E4E7EF] shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden text-[#0A1230]">
        {/* Header Bar */}
        <div className="px-4 py-3.5 border-b border-[#E4E7EF] flex items-center justify-between bg-[#F6F7FA]">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0B8A4E]" />
            <h3 className="font-extrabold text-sm text-[#0A1230]">
              {isRtl ? 'ملف الكابتن والشروحات التوضيحية' : 'Coach Profile & Video Showcase'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#E4E7EF]/70 hover:bg-[#E4E7EF] text-[#3D4466] flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
          {/* Hero Profile Card */}
          <div className="relative rounded-2xl dm-passport-bg p-4 text-white overflow-hidden shadow-sm">
            <div className="flex items-start gap-3.5">
              <Avatar
                src={instructor.avatar}
                name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                size="xl"
                verified
                ring
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                    {isRtl ? instructor.nameAr || instructor.name : instructor.name}
                  </h2>
                  <span className="text-[11px] font-bold text-[#6EE7B7] shrink-0">
                    {isRtl ? '· كابتن معتمد' : '· Verified Trainer'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-white/80 mt-1">
                  <div className="flex items-center gap-1 font-bold text-[#FFB547] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#FFB547]" />
                    <span>{instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</span>
                    <span className="text-white/60 font-normal text-[11px]">
                      ({instructor.reviewsCount || 18} {isRtl ? 'تقييم' : 'reviews'})
                    </span>
                  </div>
                  <span>·</span>
                  <span className="text-[#9DB7FF] font-semibold text-xs">
                    {isRtl ? 'تسعير الباقات الرسمية' : 'Official Package Rate'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-white/85 mt-1">
                  <span className="flex items-center gap-1">
                    <Car className="w-3 h-3 text-[#9DB7FF]" />
                    {instructor.vehicleModel}
                  </span>
                  <span>·</span>
                  <span className="font-semibold text-white">
                    {instructor.transmission === 'automatic'
                      ? isRtl
                        ? 'أوتوماتيك'
                        : 'Automatic'
                      : isRtl
                      ? 'مانيوال'
                      : 'Manual'}
                  </span>
                </div>

                <p className="text-[11px] text-white/70 flex items-center gap-1 mt-1 truncate">
                  <MapPin className="w-3 h-3 text-[#9DB7FF] shrink-0" />
                  <span>
                    {(() => {
                      const loc = resolveAreaBilingualLabels(
                        instructor.locationArea || instructor.locationAreaAr
                      );
                      return isRtl ? loc.ar : loc.en;
                    })()}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Tabs (Reels, Photos, About) */}
          <div className="flex items-center gap-1 bg-[#F0F2F7] p-1 rounded-2xl border border-[#E4E7EF] text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('reels')}
              className={`flex-1 min-h-[40px] py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'reels'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>{isRtl ? `ريلز وفيديوهات (${reels.length})` : `Reels (${reels.length})`}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('gallery')}
              className={`flex-1 min-h-[40px] py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'gallery'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>{isRtl ? `صور التدريب (${gallery.length})` : `Photos (${gallery.length})`}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className={`flex-1 min-h-[40px] py-2 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'about'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>{isRtl ? 'عن الكابتن' : 'About'}</span>
            </button>
          </div>

          {/* TAB 1: Video Reels Showcase */}
          {activeTab === 'reels' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[#5F6582]">
                <span className="font-semibold text-[#0A1230]">
                  {isRtl ? 'شروحات عملية قصيرة بصوت الكابتن:' : 'Short Explanatory Driving Tips by Coach:'}
                </span>
                <span>{isRtl ? 'اضغط للمشاهدة' : 'Tap to Play'}</span>
              </div>

              {reels.length === 0 && (
                <p className="text-[13px] text-[#5F6582] text-center py-8">{isRtl ? 'لم يضف الكابتن فيديوهات بعد.' : 'This coach has not added videos yet.'}</p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {reels.map((reel) => {
                  const ytThumb = getYouTubeThumbnailUrl(reel.videoUrl);
                  const fallbackThumb =
                    reel.thumbnail && !isVideoMediaSource(reel.thumbnail)
                      ? reel.thumbnail
                      : instructor.avatar || COVER_PHOTO;
                  const activeThumb = !failedThumbIds[reel.id] && ytThumb ? ytThumb : fallbackThumb;

                  return (
                  <div
                    key={reel.id}
                    onClick={() => setPlayingReel(reel)}
                    className="group relative rounded-2xl overflow-hidden border border-[#E4E7EF] bg-[#0A1230] text-white cursor-pointer hover:border-[#0044FC] hover:shadow-md transition-all flex flex-col dm-press"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#10205A]">
                      <img
                        src={activeThumb}
                        alt={reel.title}
                        referrerPolicy="no-referrer"
                        onError={() => {
                          if (!failedThumbIds[reel.id] && ytThumb) {
                            setFailedThumbIds((prev) => ({ ...prev, [reel.id]: true }));
                          }
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230] via-[#0A1230]/20 to-transparent" />

                      <span className="absolute top-2 start-2 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold">
                        <Play className="w-3 h-3 text-[#FF3B30]" />
                        <span>{isRtl ? 'يوتيوب' : 'YouTube'}</span>
                      </span>

                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-12 h-9 rounded-xl bg-[#FF0000]/95 group-hover:bg-[#FF0000] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                          <Play className="w-5 h-5 fill-white ms-0.5" />
                        </div>
                      </div>

                      <span
                        dir="ltr"
                        className="absolute bottom-2 start-2 text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-md bg-[#0A1230]/80 text-white font-bold backdrop-blur-xs"
                      >
                        {reel.duration}
                      </span>

                      <span
                        dir="ltr"
                        className="absolute top-2 end-2 text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-md bg-[#0A1230]/75 text-white/90 font-bold flex items-center gap-1 backdrop-blur-xs"
                      >
                        <Eye className="w-3 h-3 text-[#9DB7FF]" />
                        <span>{reel.viewsCount.toLocaleString()}</span>
                      </span>
                    </div>

                    <div className="p-3 space-y-1 bg-[#0A1230] flex-1">
                      <span className="text-[10px] font-bold text-[#9DB7FF] block">
                        {isRtl ? reel.topicAr : reel.topic}
                      </span>
                      <h4 className="font-bold text-xs text-white line-clamp-2 leading-snug">
                        {isRtl ? reel.titleAr : reel.title}
                      </h4>
                      <p className="text-[11px] text-white/70 line-clamp-2 mt-0.5 leading-relaxed">
                        {isRtl ? reel.descriptionAr : reel.description}
                      </p>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: In-Car Training Gallery */}
          {activeTab === 'gallery' && (
            <div className="space-y-3">
              <span className="text-xs font-semibold text-[#3D4466] block">
                {isRtl
                  ? 'لقطات واقعية من حصص التدريب العملية مع المتدربين:'
                  : 'Real photos from practical in-car training sessions:'}
              </span>
              {gallery.length === 0 && (
                <p className="text-[13px] text-[#5F6582] text-center py-8">{isRtl ? 'لم يضف الكابتن صورًا بعد.' : 'This coach has not added photos yet.'}</p>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                {gallery.map((photoUrl, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-4/3 rounded-2xl overflow-hidden border border-[#E4E7EF] group bg-[#F6F7FA]"
                  >
                    <img
                      src={photoUrl}
                      alt={isRtl ? `لقطة تدريب #${idx + 1}` : `Training session ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230]/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                      <span className="text-[10px] text-white font-medium">
                        {isRtl ? `جلسة تدريب عملي #${idx + 1}` : `Lesson Session #${idx + 1}`}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: About & Credentials */}
          {activeTab === 'about' && (
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1.5">
                <span className="font-bold text-[#0A1230] block">
                  {isRtl ? 'أسلوب التدريب وفلسفة الكابتن:' : 'Teaching Methodology & Approach:'}
                </span>
                <p className="text-[#3D4466] leading-relaxed text-xs">
                  {isRtl ? instructor.bioAr || instructor.bio : instructor.bio}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#E6F6EE] border border-[#0B8A4E]/25 text-[#0A1230] space-y-2">
                <div className="flex items-center gap-2 text-[#0B8A4E] font-bold">
                  <ShieldCheck className="w-4 h-4 text-[#0B8A4E]" />
                  <span>{isRtl ? 'الشهادات وتراخيص الأمان المعتمدة:' : 'Verified Safety & Credentials:'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-[#0A1230]">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                    <span>{isRtl ? 'سيارة مجهزة بدواسات أمان مزدوجة' : 'Dual-Control Verified Vehicle'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                    <span>{isRtl ? 'فيش جنائي وفحص أمني سليم' : 'Clean Criminal Record Audited'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                    <span>{isRtl ? 'رخصة قيادة مهنية سارية' : 'Active Professional License'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                    <span>{isRtl ? 'تأمين شامل على الحصص' : 'Comprehensive Lesson Insurance'}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Action Footer */}
        <div className="p-4 border-t border-[#E4E7EF] bg-white flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onBook(instructor);
              onClose();
            }}
            className="flex-1 min-h-[44px] py-3 px-4 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm dm-press transition-all cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            <span>
              {isRtl
                ? `حجز باقة تدريب مع كابتن ${instructor.nameAr || instructor.name}`
                : `Book Driving Package with ${instructor.name}`}
            </span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] py-3 px-4 rounded-xl bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] font-bold text-xs transition-colors cursor-pointer"
          >
            {isRtl ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>

      {/* Video Reels Player Modal */}
      {playingReel && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-[#0A1230]/90 backdrop-blur-lg dm-animate-in"
        >
          <div className="relative w-full max-w-md bg-[#0A1230] rounded-3xl overflow-hidden border border-white/15 shadow-2xl flex flex-col text-white">
            {/* Reel Player Header */}
            <div className="p-3 flex items-center justify-between border-b border-white/10 z-20 bg-[#0A1230]/90">
              <div className="flex items-center gap-2.5">
                <Avatar
                  src={instructor.avatar}
                  name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                  size="xs"
                  ring
                />
                <div>
                  <h5 className="font-bold text-xs text-white leading-tight">
                    {isRtl ? instructor.nameAr || instructor.name : instructor.name}
                  </h5>
                  <span className="text-[10px] text-[#9DB7FF] font-medium">
                    {isRtl ? playingReel.topicAr : playingReel.topic}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPlayingReel(null)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const safeVideoUrl = playingReel.videoUrl || 'https://www.youtube.com/watch?v=u7G4Ro-pkBA';
              const safePoster =
                playingReel.thumbnail && !isVideoMediaSource(playingReel.thumbnail)
                  ? playingReel.thumbnail
                  : instructor.avatar || COVER_PHOTO;

              return (
                <div className="w-full bg-black">
                  <div className="aspect-video w-full bg-black">
                    <VideoWebView
                      src={safeVideoUrl}
                      title={isRtl ? playingReel.titleAr || playingReel.title : playingReel.title}
                      poster={safePoster}
                      aspectRatio="video"
                      className="w-full h-full border-0"
                      isRtl={isRtl}
                    />
                  </div>
                  <div className="p-3.5 bg-[#0A1230] border-t border-white/10 space-y-1.5 text-start">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-white">
                        {isRtl ? playingReel.titleAr || playingReel.title : playingReel.title}
                      </p>
                      <span className="text-[10px] font-bold text-[#9DB7FF] shrink-0">
                        {isRtl ? 'يوتيوب · تشغيل خارجي' : 'YouTube · External'}
                      </span>
                    </div>
                    {(playingReel.description || playingReel.descriptionAr) && (
                      <p className="text-[11px] text-white/75 leading-relaxed">
                        {isRtl ? playingReel.descriptionAr || playingReel.description : playingReel.description}
                      </p>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Bottom Booking Action */}
            <div className="p-3 bg-[#0A1230] border-t border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs text-white/80">
                {isRtl ? 'أعجبك أسلوب الشرح؟' : 'Like this teaching style?'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setPlayingReel(null);
                  onBook(instructor);
                  onClose();
                }}
                className="min-h-[40px] py-2 px-3.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs flex items-center gap-1.5 shadow-md dm-press cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>{isRtl ? 'احجز مع هذا الكابتن الآن' : 'Book with Coach Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
