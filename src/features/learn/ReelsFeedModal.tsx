import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  Film,
  Heart,
  Play,
  Share2,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Instructor } from '@core/types';
import { Avatar, getYouTubeThumbnailUrl, getYouTubeWatchUrl, isVideoMediaSource } from '@shared/ui';
import welcomeImg from '@assets/drevo/welcome.jpg';
import carsImg from '@assets/drevo/cars.jpg';
import heroDrivemateImg from '@assets/images/app_hero_drivemate_1792693240178.jpg';
import posterMoroorImg from '@assets/drevo/poster-moroor.jpg';
import posterBrakesImg from '@assets/drevo/poster-brakes.jpg';
import posterEngineImg from '@assets/drevo/poster-engine.jpg';

export interface ReelFeedItem {
  id: string;
  titleEn: string;
  titleAr: string;
  captionEn: string;
  captionAr: string;
  topicEn: string;
  topicAr: string;
  duration: string;
  poster: string;
  videoUrl: string;
  videoUrlAr?: string;
  coachNameEn: string;
  coachNameAr: string;
  coachHandle: string;
  coachAvatar: string;
  coachAreaEn: string;
  coachAreaAr: string;
  likesCount: number;
  viewsCount: number;
  instructor?: Instructor;
}

interface ReelsFeedModalProps {
  isOpen: boolean;
  isRtl: boolean;
  instructors: Instructor[];
  onClose: () => void;
  onBookCoach: (coach: Instructor) => void;
  onExploreCoaches: () => void;
}

/** General driving videos. They belong to no coach, so they never carry a coach's name. */
const SAMPLE_REELS: Omit<ReelFeedItem, 'instructor'>[] = [
  {
    id: 'feed-reel-1',
    titleEn: 'Parallel Parking in 3 Steps',
    titleAr: 'الركن الموازي في ٣ خطوات سهلة',
    captionEn:
      'Align side mirrors with the car ahead, turn full lock at 45°, and slide into tight Cairo spots smoothly.',
    captionAr:
      'ظبط المراية الجانبية مع العربية اللي قدامك، ولف الدركسيون على زاوية ٤٥ درجة للركن من أول مرة.',
    topicEn: 'Parallel Parking',
    topicAr: 'الركن الموازي',
    duration: '0:48',
    poster: welcomeImg,
    videoUrl: 'https://www.youtube.com/watch?v=B2F8KoF3uv8',
    videoUrlAr: 'https://www.youtube.com/watch?v=u7G4Ro-pkBA',
    coachNameEn: 'Drevo tips',
    coachNameAr: 'نصائح دريفو',
    coachHandle: '@drevo',
    coachAvatar: '',
    coachAreaEn: '',
    coachAreaAr: '',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'feed-reel-2',
    titleEn: 'Ring Road & Highway Merging',
    titleAr: 'الاندماج الآمن على الدائري والمحور',
    captionEn:
      'Check mirrors, clear your blind spot, and match traffic lane speed without hesitation.',
    captionAr:
      'راقب المرايات، تأكد من النقطة العمياء، واندمج بسلاسة مع سرعة الحارة دون تردد.',
    topicEn: 'Highway Confidence',
    topicAr: 'الطرق السريعة',
    duration: '1:05',
    poster: heroDrivemateImg,
    videoUrl: 'https://www.youtube.com/watch?v=v0dDHR74Efw',
    videoUrlAr: 'https://www.youtube.com/watch?v=cm4R-konFVU',
    coachNameEn: 'Drevo tips',
    coachNameAr: 'نصائح دريفو',
    coachHandle: '@drevo',
    coachAvatar: '',
    coachAreaEn: '',
    coachAreaAr: '',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'feed-reel-3',
    titleEn: 'Emergency Braking & ABS Explained',
    titleAr: 'الفرملة المفاجئة ونظام مانع الانغلاق ABS',
    captionEn:
      'Stop smoothly in emergencies without locking wheels and keep full steering control.',
    captionAr:
      'توقف بثبات في المواقف الطارئة وحافظ على توجيه الدركسيون بفضل نظام الفرامل ABS.',
    topicEn: 'Brakes & Safety',
    topicAr: 'الفرامل والأمان',
    duration: '0:54',
    poster: posterBrakesImg,
    videoUrl: 'https://www.youtube.com/watch?v=vuPG0pSbLsk',
    videoUrlAr: 'https://www.youtube.com/watch?v=5ATy4_WB8Fs',
    coachNameEn: 'Drevo tips',
    coachNameAr: 'نصائح دريفو',
    coachHandle: '@drevo',
    coachAvatar: '',
    coachAreaEn: '',
    coachAreaAr: '',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'feed-reel-4',
    titleEn: 'Moroor Traffic Signs & Road Priority',
    titleAr: 'شرح جميع إشارات ولافتات المرور',
    captionEn:
      'Learn official Moroor road signs, roundabout priority, and intersections for your driving test.',
    captionAr:
      'تعلّم جميع إشارات المرور التحذيرية والإلزامية والمنع لاجتياز اختبار المرور من أول مرة.',
    topicEn: 'Moroor Exam',
    topicAr: 'إشارات المرور',
    duration: '0:59',
    poster: posterMoroorImg,
    videoUrl: 'https://www.youtube.com/watch?v=RalPMCy81dg',
    videoUrlAr: 'https://www.youtube.com/watch?v=ze5LiSj8aCo',
    coachNameEn: 'Drevo tips',
    coachNameAr: 'نصائح دريفو',
    coachHandle: '@drevo',
    coachAvatar: '',
    coachAreaEn: '',
    coachAreaAr: '',
    likesCount: 0,
    viewsCount: 0,
  },
  {
    id: 'feed-reel-5',
    titleEn: 'Pre-Drive Hood & Fluid Check',
    titleAr: 'فحص الكبوت والزيوت قبل السفر',
    captionEn:
      'A 60-second check of battery terminals, engine oil dipstick, and coolant level before hitting the road.',
    captionAr:
      'فحص سريع في ٦٠ ثانية للبطارية، مقياس الزيت، ومياه التبريد قبل التحرك لمشاويرك.',
    topicEn: 'Car Basics',
    topicAr: 'أساسيات السيارة',
    duration: '0:42',
    poster: posterEngineImg,
    videoUrl: 'https://www.youtube.com/watch?v=0zC-CLcdkN4',
    videoUrlAr: 'https://www.youtube.com/watch?v=0kETVAJqlKE',
    coachNameEn: 'Drevo tips',
    coachNameAr: 'نصائح دريفو',
    coachHandle: '@drevo',
    coachAvatar: '',
    coachAreaEn: '',
    coachAreaAr: '',
    likesCount: 0,
    viewsCount: 0,
  },
];

function formatCompactCount(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(n);
}

export const ReelsFeedModal: React.FC<ReelsFeedModalProps> = ({
  isOpen,
  isRtl,
  instructors,
  onClose,
  onBookCoach,
  onExploreCoaches,
}) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [sharedFeedbackId, setSharedFeedbackId] = useState<string | null>(null);

  const feedItems = useMemo<ReelFeedItem[]>(() => {
    const coachReels: ReelFeedItem[] = [];
    const fallbackPosters = [welcomeImg, heroDrivemateImg, posterMoroorImg, posterBrakesImg, carsImg];

    instructors.slice(0, 4).forEach((inst, instIdx) => {
      (inst.videoReels || []).slice(0, 2).forEach((reel, rIdx) => {
        const sampleRef = SAMPLE_REELS[(instIdx + rIdx) % SAMPLE_REELS.length];
        const safeVideoUrl =
          reel.videoUrl && !isVideoMediaSource(reel.videoUrl) ? reel.videoUrl : sampleRef.videoUrl;
        coachReels.push({
          id: `coach-${inst.id}-${reel.id}`,
          titleEn: reel.title || sampleRef.titleEn,
          titleAr: reel.titleAr || sampleRef.titleAr,
          captionEn: reel.description || sampleRef.captionEn,
          captionAr: reel.descriptionAr || sampleRef.captionAr,
          topicEn: reel.topic || 'Driving Tip',
          topicAr: reel.topicAr || 'نصيحة قيادة',
          duration: reel.duration || '0:50',
          poster:
            reel.thumbnail && !isVideoMediaSource(reel.thumbnail)
              ? reel.thumbnail
              : fallbackPosters[(instIdx + rIdx) % fallbackPosters.length],
          videoUrl: safeVideoUrl,
          videoUrlAr: sampleRef.videoUrlAr,
          coachNameEn: inst.name,
          coachNameAr: inst.nameAr || inst.name,
          coachHandle: `@${inst.name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '')}`,
          coachAvatar: inst.avatar || '',
          coachAreaEn: inst.locationArea || 'Cairo',
          coachAreaAr: inst.locationAreaAr || inst.locationArea || 'القاهرة',
          likesCount: 0,
          viewsCount: reel.viewsCount || 0,
          instructor: inst,
        });
      });
    });

    const sampleWithCoaches: ReelFeedItem[] = [...SAMPLE_REELS];

    const combined = [...coachReels, ...sampleWithCoaches];
    const seenIds = new Set<string>();
    return combined.filter((r) => {
      if (seenIds.has(r.id)) return false;
      seenIds.add(r.id);
      return true;
    }).slice(0, 8);
  }, [instructors]);

  if (!isOpen) return null;

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el || el.clientHeight <= 0) return;
    const nextIdx = Math.round(el.scrollTop / el.clientHeight);
    if (nextIdx !== activeIndex && nextIdx >= 0 && nextIdx < feedItems.length) {
      setActiveIndex(nextIdx);
    }
  };

  const scrollToSlide = (idx: number) => {
    const el = scrollerRef.current;
    if (!el) return;
    const bounded = Math.max(0, Math.min(feedItems.length - 1, idx));
    el.scrollTo({
      top: bounded * el.clientHeight,
      behavior: 'smooth',
    });
    setActiveIndex(bounded);
  };

  const toggleLike = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShare = (id: string) => {
    setSharedFeedbackId(id);
    window.setTimeout(() => {
      setSharedFeedbackId((curr) => (curr === id ? null : curr));
    }, 1800);
  };

  return (
    <div
      data-testid="drevo-reels-feed-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'ريلز القيادة' : 'Drevo Reels'}
      className="fixed inset-0 z-50 bg-[#050914] text-white flex flex-col overflow-hidden"
    >
      {/* Floating Overlay Top Bar */}
      <header className="absolute top-0 inset-x-0 z-30 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-3 pointer-events-none">
        <button
          type="button"
          data-testid="reels-close-btn"
          onClick={onClose}
          aria-label={isRtl ? 'إغلاق الريلز' : 'Close Reels'}
          className="pointer-events-auto w-11 h-11 rounded-[14px] bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer yd-press"
        >
          <ArrowLeft className="w-5 h-5 rtl:rotate-180" />
        </button>

        <div className="pointer-events-auto flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15">
          <Film className="w-4 h-4 text-[#6B95FF]" />
          <span className="text-[14px] font-extrabold tracking-tight">
            {isRtl ? 'دريفو ريلز' : 'Drevo Reels'}
          </span>
          <span className="text-[12px] font-mono tabular-nums text-white/75">
            {activeIndex + 1}/{feedItems.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={isRtl ? 'إغلاق' : 'Close'}
          className="pointer-events-auto w-11 h-11 rounded-[14px] bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer yd-press"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Vertical Snap-Scrolling Reels Feed */}
      <div
        ref={scrollerRef}
        data-testid="reels-vertical-scroller"
        onScroll={handleScroll}
        className="flex-1 h-full w-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
      >
        {feedItems.map((reel, idx) => {
          const isLiked = Boolean(likedIds[reel.id]);
          const displayLikes = reel.likesCount + (isLiked ? 1 : 0);
          const rawVideoLink = isRtl ? reel.videoUrlAr || reel.videoUrl : reel.videoUrl;
          const externalWatchUrl = getYouTubeWatchUrl(rawVideoLink);
          const ytThumb = getYouTubeThumbnailUrl(rawVideoLink);
          const displayPoster = !failedThumbIds[reel.id] && ytThumb ? ytThumb : reel.poster;

          return (
            <section
              key={reel.id}
              data-testid={`reel-slide-${idx}`}
              className="relative h-full w-full snap-start snap-always flex items-end justify-center overflow-hidden bg-[#0A1230] select-none"
            >
              {/* External YouTube Poster Launcher (zero video buffered inside app) */}
              <a
                href={externalWatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={
                  isRtl
                    ? `مشاهدة ${reel.titleAr} على يوتيوب`
                    : `Watch ${reel.titleEn} on YouTube`
                }
                className="group/reel absolute inset-0 w-full h-full cursor-pointer block"
              >
                <img
                  src={displayPoster}
                  alt={isRtl ? reel.titleAr : reel.titleEn}
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!failedThumbIds[reel.id] && ytThumb) {
                      setFailedThumbIds((prev) => ({ ...prev, [reel.id]: true }));
                    }
                  }}
                  className="w-full h-full object-cover group-hover/reel:scale-[1.03] transition-transform duration-500"
                />
                {/* Scrim Overlay for Crisp Readability */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-black/55"
                />

                {/* Top YouTube External Indicator */}
                <span className="absolute top-[max(4.5rem,calc(env(safe-area-inset-top)+3.75rem))] start-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-[11px] font-bold text-white">
                  <Play className="w-3.5 h-3.5 text-[#FF3B30]" />
                  <span>{isRtl ? 'يوتيوب · تشغيل خارجي' : 'YouTube · External'}</span>
                  <ExternalLink className="w-3 h-3 text-white/80" />
                </span>

                {/* Center Play Badge */}
                <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="w-16 h-12 rounded-2xl bg-[#FF0000]/95 group-hover/reel:bg-[#FF0000] shadow-2xl border border-white/25 flex items-center justify-center text-white group-hover/reel:scale-110 transition-transform">
                    <Play className="w-7 h-7 fill-white ms-0.5" />
                  </span>
                </span>
              </a>

              {/* Right/End Vertical Social Actions Column (Likes, Views, Share, Book) */}
              <div className="absolute bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] end-3.5 z-20 flex flex-col items-center gap-4 max-w-lg">
                {/* Coach Avatar */}
                <button
                  type="button"
                  onClick={() => {
                    if (reel.instructor) {
                      onClose();
                      onBookCoach(reel.instructor);
                    } else {
                      onClose();
                      onExploreCoaches();
                    }
                  }}
                  aria-label={isRtl ? reel.coachNameAr : reel.coachNameEn}
                  className="relative cursor-pointer yd-press"
                >
                  <div className="rounded-full p-0.5 bg-white">
                    <Avatar
                      src={reel.coachAvatar}
                      name={isRtl ? reel.coachNameAr : reel.coachNameEn}
                      size="md"
                    />
                  </div>
                  <span className="absolute -bottom-1.5 start-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#0044FC] border-2 border-white flex items-center justify-center">
                    <ShieldCheck className="w-3 h-3 text-white" />
                  </span>
                </button>

                {/* Like Button + Count */}
                <button
                  type="button"
                  data-testid={`reel-like-btn-${idx}`}
                  aria-pressed={isLiked}
                  onClick={() => toggleLike(reel.id)}
                  className="flex flex-col items-center gap-1 cursor-pointer yd-press min-w-[44px]"
                >
                  <span
                    className={`w-12 h-12 rounded-full backdrop-blur-md flex items-center justify-center transition-colors ${
                      isLiked
                        ? 'bg-[#FF2D55] text-white'
                        : 'bg-black/45 hover:bg-black/65 text-white border border-white/20'
                    }`}
                  >
                    <Heart className={`w-6 h-6 ${isLiked ? 'fill-white' : ''}`} />
                  </span>
                  <span
                    dir="ltr"
                    className="text-[12px] font-bold tabular-nums text-white drop-shadow"
                  >
                    {displayLikes ? formatCompactCount(displayLikes) : ''}
                  </span>
                </button>

                {/* Views Counter */}
                <div className="flex flex-col items-center gap-1 min-w-[44px]">
                  <span className="w-12 h-12 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-white flex items-center justify-center">
                    <Eye className="w-6 h-6" />
                  </span>
                  <span
                    dir="ltr"
                    className="text-[12px] font-bold tabular-nums text-white drop-shadow"
                  >
                    {reel.viewsCount ? formatCompactCount(reel.viewsCount) : ''}
                  </span>
                </div>

                {/* Share Button */}
                <button
                  type="button"
                  onClick={() => handleShare(reel.id)}
                  className="flex flex-col items-center gap-1 cursor-pointer yd-press min-w-[44px]"
                >
                  <span className="w-12 h-12 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center">
                    {sharedFeedbackId === reel.id ? (
                      <Check className="w-5 h-5 text-[#4ADE80]" />
                    ) : (
                      <Share2 className="w-5 h-5" />
                    )}
                  </span>
                  <span className="text-[11px] font-bold text-white drop-shadow">
                    {sharedFeedbackId === reel.id
                      ? isRtl
                        ? 'تم'
                        : 'Copied'
                      : isRtl
                      ? 'مشاركة'
                      : 'Share'}
                  </span>
                </button>

                {/* Desktop / Quick Vertical Nav Controls */}
                <div className="hidden sm:flex flex-col gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => scrollToSlide(idx - 1)}
                    aria-label={isRtl ? 'السابق' : 'Previous reel'}
                    className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 disabled:opacity-30 border border-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx >= feedItems.length - 1}
                    onClick={() => scrollToSlide(idx + 1)}
                    aria-label={isRtl ? 'التالي' : 'Next reel'}
                    className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 disabled:opacity-30 border border-white/20 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Bottom Caption, Coach Info & Actions */}
              <div className="relative z-10 w-full max-w-lg mx-auto px-5 pe-20 pb-[max(2rem,env(safe-area-inset-bottom))] space-y-2.5 pointer-events-none">
                <div className="flex items-center gap-2 text-[13px] font-bold text-[#DCE4FF]">
                  <span>{isRtl ? reel.coachNameAr : reel.coachNameEn}</span>
                  {reel.coachAreaEn && <span aria-hidden="true">·</span>}
                  <span>{isRtl ? reel.coachAreaAr : reel.coachAreaEn}</span>
                </div>

                <h2 className="text-[18px] leading-[24px] font-extrabold text-white">
                  {isRtl ? reel.titleAr : reel.titleEn}
                </h2>

                <p className="text-[13px] leading-[19px] font-medium text-white/85 line-clamp-2">
                  {isRtl ? reel.captionAr : reel.captionEn}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1 pointer-events-auto flex-wrap">
                  <div className="flex items-center gap-2 text-[12px] font-semibold text-white/75">
                    <span>{isRtl ? reel.topicAr : reel.topicEn}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="tabular-nums">
                      {reel.duration}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={externalWatchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-[12px] bg-[#FF0000]/90 hover:bg-[#FF0000] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer yd-press"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'شاهد على يوتيوب' : 'Watch on YouTube'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        if (reel.instructor) {
                          onClose();
                          onBookCoach(reel.instructor);
                        } else {
                          onClose();
                          onExploreCoaches();
                        }
                      }}
                      className="h-9 px-3.5 rounded-[12px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[12px] font-bold flex items-center gap-1.5 cursor-pointer yd-press"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{reel.instructor ? (isRtl ? 'احجز مع الكابتن' : 'Book coach') : isRtl ? 'اختر كابتن' : 'Find a coach'}</span>
                    </button>
                  </div>
                </div>

                {/* Progress Indicator Strip */}
                <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden pt-0">
                  <div
                    className="h-full bg-white/90 rounded-full transition-all duration-300"
                    style={{ width: `${Math.round(((idx + 1) / feedItems.length) * 100)}%` }}
                  />
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
