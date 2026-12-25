import React, { useRef, useState } from 'react';
import { Instructor, InstructorVideoReel } from '@core/types';
import { Play, Image as ImageIcon, ChevronLeft, ChevronRight, Eye, Film } from 'lucide-react';
import { getYouTubeThumbnailUrl, isVideoMediaSource } from '@shared/ui';
import { COVER_PHOTO } from './InstructorMediaProfileModal';

interface InstructorMediaSliderProps {
  instructor: Instructor;
  isRtl: boolean;
  onOpenMediaModal?: (initialTab?: 'reels' | 'gallery', selectedReel?: InstructorVideoReel) => void;
  compact?: boolean;
}

export const InstructorMediaSlider: React.FC<InstructorMediaSliderProps> = ({
  instructor,
  isRtl,
  onOpenMediaModal,
  compact = false,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const photos: string[] =
    (instructor.imageUrls && instructor.imageUrls.length > 0)
      ? instructor.imageUrls
      : (instructor.galleryPhotos && instructor.galleryPhotos.length > 0)
      ? instructor.galleryPhotos
      : [];

  const reels: InstructorVideoReel[] =
    (instructor.videoReels && instructor.videoReels.length > 0)
      ? instructor.videoReels
      : [];

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const distance = isRtl
      ? (direction === 'left' ? 240 : -240)
      : (direction === 'left' ? -240 : 240);
    scrollRef.current.scrollBy({ left: distance, behavior: 'smooth' });
  };

  if (!photos.length && !reels.length) return null;

  return (
    <div className="relative group/slider w-full">
      {/* Slider Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A1230]">
          <Film className="w-3.5 h-3.5 text-[#0044FC]" />
          <span>{isRtl ? 'فيديوهات الشرح ومعرض السيارة' : 'Teaching Reels & Vehicle Media'}</span>
          <span className="text-[11px] font-normal text-[#5F6582] tabular-nums">
            ({reels.length} {isRtl ? 'ريلز' : 'reels'} · {photos.length} {isRtl ? 'صور' : 'photos'})
          </span>
        </div>

        {/* Scroll Arrows for Desktop */}
        <div className="hidden sm:flex items-center gap-1">
          <button
            type="button"
            onClick={() => scroll('left')}
            className="w-6 h-6 rounded-full bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isRtl ? 'تمرير لليسار' : 'Scroll left'}
          >
            <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            className="w-6 h-6 rounded-full bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isRtl ? 'تمرير لليمين' : 'Scroll right'}
          >
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>
      </div>

      {/* Horizontally Scrollable Container */}
      <div
        ref={scrollRef}
        className="flex gap-2.5 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* Video Reels First */}
        {reels.map((reel, idx) => {
          const reelKey = reel.id || `reel-${idx}`;
          const ytThumb = getYouTubeThumbnailUrl(reel.videoUrl);
          const fallbackThumb =
            reel.thumbnail && !isVideoMediaSource(reel.thumbnail)
              ? reel.thumbnail
              : instructor.avatar || COVER_PHOTO;
          const activeThumb = !failedThumbIds[reelKey] && ytThumb ? ytThumb : fallbackThumb;

          return (
            <div
              key={reelKey}
              onClick={() => onOpenMediaModal?.('reels', reel)}
              className={`shrink-0 snap-start relative rounded-xl overflow-hidden cursor-pointer group/card border border-[#E4E7EF] hover:border-[#0044FC] hover:shadow-md transition-all active:scale-[0.98] ${
                compact ? 'w-36 h-28' : 'w-44 h-32'
              }`}
            >
              <img
                src={activeThumb}
                alt={isRtl ? reel.titleAr || reel.title : reel.title}
                referrerPolicy="no-referrer"
                onError={() => {
                  if (!failedThumbIds[reelKey] && ytThumb) {
                    setFailedThumbIds((prev) => ({ ...prev, [reelKey]: true }));
                  }
                }}
                className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              {/* Scrim Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230]/85 via-[#0A1230]/30 to-transparent" />

              {/* Play / YouTube Badge */}
              <div className="absolute top-2 left-2 px-1.5 h-6 rounded-lg bg-[#FF0000]/95 text-white flex items-center gap-1 shadow-md group-hover/card:bg-[#FF0000] transition-colors">
                <Play className="w-3 h-3 fill-white" />
                <Play className="w-3 h-3" />
              </div>

              {/* Duration Tag */}
              <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/60 text-white text-[10px] font-mono tabular-nums font-bold backdrop-blur-xs">
                {reel.duration}
              </div>

              {/* Bottom Caption & Topic */}
              <div className="absolute bottom-1.5 left-2 right-2 text-white">
                <p className="text-[11px] font-bold line-clamp-1 leading-tight text-white drop-shadow-xs">
                  {isRtl ? reel.titleAr || reel.title : reel.title}
                </p>
                <div className="flex items-center justify-between text-[9px] text-white/80 mt-0.5 font-medium">
                  <span className="truncate max-w-[85px] text-emerald-300">
                    {isRtl ? reel.topicAr || reel.topic : reel.topic}
                  </span>
                  <span className="flex items-center gap-0.5 shrink-0 tabular-nums">
                    <Eye className="w-2.5 h-2.5" />
                    {reel.viewsCount ? `${(reel.viewsCount / 1000).toFixed(1)}k` : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {/* In-Car & Teaching Photos */}
        {photos.map((photoUrl, idx) => (
          <div
            key={`photo-${idx}`}
            onClick={() => onOpenMediaModal?.('gallery')}
            className={`shrink-0 snap-start relative rounded-xl overflow-hidden cursor-pointer group/card border border-[#E4E7EF] hover:border-[#0B8A4E] hover:shadow-md transition-all active:scale-[0.98] ${
              compact ? 'w-36 h-28' : 'w-44 h-32'
            }`}
          >
            <img
              src={photoUrl}
              alt={isRtl ? `صورة سيارة التدريب #${idx + 1}` : `Instructor vehicle photo ${idx + 1}`}
              className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            {/* Scrim Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230]/75 via-transparent to-transparent" />

            {/* Photo Indicator */}
            <div className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[#0A1230]/75 text-emerald-300 flex items-center justify-center backdrop-blur-xs">
              <ImageIcon className="w-3 h-3" />
            </div>

            {/* Caption */}
            <div className="absolute bottom-1.5 left-2 right-2 text-white">
              <p className="text-[10px] font-bold text-white drop-shadow-xs">
                {idx === 0
                  ? (isRtl ? 'دواسات الأمان المزدوجة' : 'Dual-Control Safety Pedals')
                  : idx === 1
                  ? (isRtl ? 'قمرة قيادة السيارة' : 'Vehicle Cockpit')
                  : (isRtl ? 'تدريب عملي على الطريق' : 'Hands-on Road Coaching')}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
