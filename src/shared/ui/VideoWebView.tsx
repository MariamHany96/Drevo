import React, { useMemo, useState } from 'react';
import { ExternalLink, Play, AlertCircle } from 'lucide-react';
import { isWebUrl } from '@core/utils/safeUrl';

/**
 * Extracts a canonical YouTube video ID from watch, shorts, live, embed, or youtu.be URLs.
 */
export function extractYouTubeVideoId(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const match = rawUrl
    .trim()
    .match(
      /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i
    );
  return match && match[1] ? match[1] : null;
}

/**
 * Returns a lightweight static thumbnail URL directly from YouTube's CDN (zero video bytes loaded).
 */
export function getYouTubeThumbnailUrl(
  rawUrl?: string | null,
  quality: 'hqdefault' | 'mqdefault' | 'sddefault' | 'maxresdefault' = 'hqdefault'
): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  return id ? `https://img.youtube.com/vi/${id}/${quality}.jpg` : null;
}

/**
 * Normalizes any YouTube link (embed, youtu.be, shorts, live) into a direct external watch URL.
 */
export function getYouTubeWatchUrl(rawUrl?: string | null): string {
  if (!rawUrl || !rawUrl.trim()) return 'https://www.youtube.com';
  const trimmed = rawUrl.trim();
  const id = extractYouTubeVideoId(trimmed);
  if (!id) return isWebUrl(trimmed) ? trimmed : 'https://www.youtube.com';
  if (/youtube\.com\/shorts\//i.test(trimmed)) {
    return `https://www.youtube.com/shorts/${id}`;
  }
  return `https://www.youtube.com/watch?v=${id}`;
}

export function resolveWebViewEmbedUrl(rawUrl?: string | null, _autoPlay: boolean = true): {
  embedUrl: string | null;
  isDirectVideo: boolean;
  cleanOriginalUrl: string;
} {
  if (!rawUrl || !rawUrl.trim()) {
    return { embedUrl: null, isDirectVideo: false, cleanOriginalUrl: '' };
  }
  const watchUrl = getYouTubeWatchUrl(rawUrl);
  return {
    embedUrl: watchUrl,
    isDirectVideo: false,
    cleanOriginalUrl: watchUrl,
  };
}

export interface VideoWebViewProps {
  /** External video URL (primarily YouTube watch/shorts URL) */
  src: string;
  /** Title for accessibility & card caption */
  title?: string;
  /** Optional subtitle / channel name */
  subtitle?: string;
  /** Local fallback poster image if external thumbnail fails or offline */
  poster?: string;
  /** Preserved for caller compatibility — videos never auto-buffer inside the app */
  autoPlay?: boolean;
  /** Responsive aspect ratio: 'video' (16:9), '9/16' (vertical reel), or 'auto' */
  aspectRatio?: 'video' | '9/16' | 'square' | 'auto';
  /** Extra container styling */
  className?: string;
  /** Show the subtle 'YouTube · External' badge overlay */
  showBadge?: boolean;
  /** Show external CTA label */
  showOpenExternal?: boolean;
  /** Direction for localized text (Arabic or English) */
  isRtl?: boolean;
  /** Optional callback when user launches the external YouTube link */
  onExternalLaunch?: () => void;
  /** Optional callback when video modal closes */
  onClose?: () => void;
  /** Object fit style for thumbnail: 'contain' or 'cover' */
  objectFit?: 'contain' | 'cover';
}

/**
 * Zero-Embed External Video Poster Card
 * Displays a crisp external thumbnail image (e.g. YouTube hqdefault.jpg) with a video play overlay.
 * Clicking opens the real video externally on YouTube in a new browser/WebView tab—consuming zero
 * app server bandwidth and buffering zero video streams inside the application.
 */
export const VideoWebView: React.FC<VideoWebViewProps> = ({
  src,
  title,
  subtitle,
  poster,
  aspectRatio = 'video',
  className = '',
  showBadge = true,
  showOpenExternal = true,
  isRtl = true,
  onExternalLaunch,
  onClose,
  objectFit = 'cover',
}) => {
  const [ytThumbFailed, setYtThumbFailed] = useState(false);
  const resolvedTitle = title || (isRtl ? 'شاهد الفيديو على يوتيوب' : 'Watch video on YouTube');

  const { externalUrl, youtubeId, ytThumbUrl } = useMemo(() => {
    const id = extractYouTubeVideoId(src);
    return {
      youtubeId: id,
      ytThumbUrl: id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null,
      externalUrl: getYouTubeWatchUrl(src),
    };
  }, [src]);

  const activePoster = (!ytThumbFailed && ytThumbUrl) ? ytThumbUrl : poster;

  const aspectClass =
    aspectRatio === 'video'
      ? 'aspect-video'
      : aspectRatio === '9/16'
      ? 'aspect-[9/16]'
      : aspectRatio === 'square'
      ? 'aspect-square'
      : '';

  if (!src || !src.trim()) {
    return (
      <div
        className={`relative w-full ${aspectClass} rounded-2xl bg-[#0A1230] border border-[#1E2A5E] flex flex-col items-center justify-center p-4 text-center text-white ${className}`}
      >
        <AlertCircle className="w-8 h-8 text-[#FFB547] mb-2" />
        <p className="text-xs font-bold">{isRtl ? 'لم يتم تحديد رابط فيديو' : 'No video link provided'}</p>
        <span className="text-[11px] text-[#9DB7FF] mt-1">
          {isRtl ? 'تُفتح جميع الفيديوهات خارجياً عبر يوتيوب لتوفير البيانات' : 'Videos launch externally on YouTube'}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`group/webview relative w-full ${aspectClass} rounded-2xl overflow-hidden bg-[#0A1230] border border-[#1E2A5E] shadow-lg ${className}`}
    >
      <a
        href={externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onExternalLaunch?.()}
        aria-label={
          isRtl
            ? `مشاهدة ${resolvedTitle} على يوتيوب`
            : `Watch ${resolvedTitle} externally on YouTube`
        }
        className="relative block w-full h-full focus:outline-none cursor-pointer"
      >
        {/* Lightweight External Thumbnail Poster Image (zero video loaded) */}
        {activePoster ? (
          <img
            src={activePoster}
            alt={resolvedTitle}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => {
              if (!ytThumbFailed && ytThumbUrl) setYtThumbFailed(true);
            }}
            className={`w-full h-full object-${objectFit} group-hover/webview:scale-[1.03] transition-transform duration-500`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#0A1230] via-[#132154] to-[#081028]" />
        )}

        {/* Cinematic Gradient Overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050914]/95 via-[#0A1230]/35 to-[#050914]/55"
        />

        {/* Top Bar: External YouTube Badge + Link Icon */}
        {showBadge && (
          <div className="absolute top-3 start-3 end-3 z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#050914]/80 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white shadow-sm">
              <Play className="w-3.5 h-3.5 text-[#FF3B30] shrink-0" />
              <span>
                {youtubeId
                  ? isRtl
                    ? 'يوتيوب · تشغيل خارجي'
                    : 'YouTube · External'
                  : isRtl
                  ? 'رابط فيديو خارجي'
                  : 'External Video'}
              </span>
            </span>

            {showOpenExternal && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 group-hover/webview:bg-[#0044FC] backdrop-blur-md border border-white/20 text-[11px] font-bold text-white transition-colors">
                <span>{isRtl ? 'فتح على يوتيوب' : 'Open YouTube'}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </span>
            )}
          </div>
        )}

        {/* Center Video Play Indicator */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center gap-2">
            <span className="w-16 h-12 rounded-2xl bg-[#FF0000]/95 group-hover/webview:bg-[#FF0000] text-white shadow-2xl flex items-center justify-center ring-4 ring-white/25 group-hover/webview:scale-110 transition-transform">
              <Play className="w-7 h-7 fill-white ms-0.5" />
            </span>
          </div>
        </div>

        {/* Bottom Caption Overlay */}
        <div className="absolute bottom-3 start-3 end-3 z-10 flex items-end justify-between gap-2 text-start">
          <div className="min-w-0 flex-1 space-y-0.5">
            {subtitle && (
              <span className="text-[11px] font-bold text-[#9DB7FF] block truncate">
                {subtitle}
              </span>
            )}
            <span className="text-xs sm:text-sm font-extrabold text-white line-clamp-2 drop-shadow-sm block">
              {resolvedTitle}
            </span>
          </div>
        </div>
      </a>

      {onClose && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }}
          aria-label={isRtl ? 'إغلاق' : 'Close'}
          className="absolute top-3 end-3 z-20 p-1.5 rounded-lg bg-[#0A1230]/85 hover:bg-[#B42318] border border-white/15 text-white shadow-md transition-colors cursor-pointer"
        >
          ✕
        </button>
      )}
    </div>
  );
};
