import React, { useState } from 'react';
import { InstructorVideoReel } from '@core/types';
import {
  CheckCircle2,
  ClipboardPaste,
  Film,
  Globe,
  Image as ImageIcon,
  Link as LinkIcon,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import defaultVehicleImg from '@assets/images/app_hero_drivemate_1792693240178.jpg';
import { getYouTubeThumbnailUrl, extractYouTubeVideoId } from './VideoWebView';

export function readMediaFileAsDataUrl(
  file: File,
  options?: { maxSizeMb?: number }
): Promise<string> {
  const maxBytes = (options?.maxSizeMb ?? 15) * 1024 * 1024;
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error(`File exceeds ${options?.maxSizeMb ?? 15} MB limit`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file'));
      }
    };
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

export function isVideoMediaSource(src?: string | null): boolean {
  if (!src) return false;
  const s = src.trim().toLowerCase();
  return (
    s.startsWith('data:video/') ||
    /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/.test(s) ||
    s.includes('youtube.com/') ||
    s.includes('youtu.be/')
  );
}

function isValidHttpUrl(raw: string): boolean {
  const s = raw.trim();
  if (!s) return false;
  try {
    const parsed = new URL(s);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface UrlInputFieldProps {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string | null;
  isRtl?: boolean;
  required?: boolean;
  previewKind?: 'none' | 'image' | 'video' | 'link';
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  showPasteButton?: boolean;
  dataTestId?: string;
}

export const UrlInputField: React.FC<UrlInputFieldProps> = ({
  label,
  value,
  onChange,
  placeholder = 'https://...',
  helperText,
  error,
  isRtl = true,
  required = false,
  previewKind = 'none',
  actionLabel,
  onAction,
  actionDisabled = false,
  showPasteButton = true,
  dataTestId,
}) => {
  const trimmed = value.trim();
  const isDataUrl = trimmed.startsWith('data:');
  const isHttp = isValidHttpUrl(trimmed);
  const ytId = extractYouTubeVideoId(trimmed);
  const ytThumb = getYouTubeThumbnailUrl(trimmed);
  const [imgPreviewFailed, setImgPreviewFailed] = useState(false);

  const handlePaste = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setImgPreviewFailed(false);
          onChange(text.trim());
        }
      }
    } catch {
      // Clipboard permission denied — user can paste manually
    }
  };

  const detectedKindLabel = ytId
    ? 'YouTube'
    : isDataUrl
    ? isRtl
      ? 'ملف مرفوع'
      : 'Uploaded file'
    : isHttp
    ? isRtl
      ? 'رابط موثق'
      : 'Valid link'
    : null;

  return (
    <div className="space-y-1.5 text-xs">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="block font-bold text-[#0A1230]">{label}</label>
          {detectedKindLabel && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B7A4B]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{detectedKindLabel}</span>
            </span>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-stretch gap-2">
        <div
          className={`flex-1 min-w-[200px] min-h-[46px] px-3 rounded-[14px] border bg-[#F6F7FA] focus-within:bg-white transition-all flex items-center gap-2 ${
            error
              ? 'border-[#B42318] focus-within:ring-4 focus-within:ring-[#FDECEA]'
              : 'border-[#C9CEDB] focus-within:border-[#0044FC] focus-within:ring-4 focus-within:ring-[#D6E0FF]'
          }`}
        >
          <span className="shrink-0 flex items-center justify-center">
            {ytId ? (
              <Play className="w-4 h-4 text-[#B42318]" />
            ) : previewKind === 'image' ? (
              <ImageIcon className="w-4 h-4 text-[#0044FC]" />
            ) : previewKind === 'video' ? (
              <Film className="w-4 h-4 text-[#0044FC]" />
            ) : isHttp ? (
              <Globe className="w-4 h-4 text-[#0044FC]" />
            ) : (
              <LinkIcon className="w-4 h-4 text-[#5F6582]" />
            )}
          </span>

          <input
            type="text"
            dir="ltr"
            required={required}
            data-testid={dataTestId}
            value={isDataUrl ? (isRtl ? 'ملف محلي مرفوع وجاهز للنشر' : 'Uploaded local media ready') : value}
            readOnly={isDataUrl}
            onChange={(e) => {
              setImgPreviewFailed(false);
              onChange(e.target.value);
            }}
            placeholder={placeholder}
            className="flex-1 min-w-0 bg-transparent border-0 text-[13px] font-mono text-[#0A1230] placeholder:text-[#5F6582]/75 focus:outline-none focus:ring-0 focus:shadow-none!"
          />

          {trimmed ? (
            <button
              type="button"
              onClick={() => {
                setImgPreviewFailed(false);
                onChange('');
              }}
              aria-label={isRtl ? 'مسح الرابط' : 'Clear link'}
              className="w-7 h-7 rounded-[9px] bg-white hover:bg-[#E4E7EF] text-[#5F6582] hover:text-[#0A1230] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            showPasteButton && (
              <button
                type="button"
                onClick={handlePaste}
                className="h-7 px-2 rounded-[8px] bg-white hover:bg-[#EBF0FF] border border-[#E4E7EF] text-[11px] font-bold text-[#0044FC] flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
              >
                <ClipboardPaste className="w-3 h-3" />
                <span>{isRtl ? 'لصق' : 'Paste'}</span>
              </button>
            )
          )}
        </div>

        {actionLabel && onAction && (
          <button
            type="button"
            disabled={actionDisabled || !trimmed}
            onClick={onAction}
            className="min-h-[46px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:bg-[#E4E7EF] disabled:text-[#5F6582] text-white font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:cursor-not-allowed yd-press transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{actionLabel}</span>
          </button>
        )}
      </div>

      {/* Live Visual Preview Strip for Video / Image Links */}
      {previewKind === 'video' && (ytThumb || (isHttp && !imgPreviewFailed)) && (
        <div className="p-2 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] flex items-center gap-2.5">
          {ytThumb ? (
            <img
              src={ytThumb}
              alt="Video preview"
              className="w-16 h-11 rounded-[10px] object-cover border border-[#E4E7EF] shrink-0 bg-[#0A1230]"
            />
          ) : (
            <div className="w-14 h-11 rounded-[10px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
              <Film className="w-4 h-4" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#0A1230] block truncate">
              {ytId
                ? isRtl
                  ? 'معاينة فيديو يوتيوب جاهزة'
                  : 'YouTube video preview ready'
                : isRtl
                ? 'رابط فيديو مباشر جاهز'
                : 'Direct video link ready'}
            </span>
            <span dir="ltr" className="text-[10px] font-mono text-[#5F6582] truncate block">
              {trimmed}
            </span>
          </div>
        </div>
      )}

      {previewKind === 'image' && (isDataUrl || (isHttp && !imgPreviewFailed)) && (
        <div className="p-2 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] flex items-center gap-2.5">
          <img
            src={trimmed}
            alt="Image preview"
            onError={() => setImgPreviewFailed(true)}
            className="w-12 h-12 rounded-[10px] object-cover border border-[#E4E7EF] shrink-0 bg-white"
          />
          <div className="min-w-0 flex-1">
            <span className="text-[11px] font-bold text-[#0A1230] block">
              {isRtl ? 'معاينة الصورة جاهزة' : 'Image preview loaded'}
            </span>
            <span className="text-[10px] text-[#5F6582] block truncate">
              {isDataUrl
                ? isRtl
                  ? 'ملف صورة مرفوع'
                  : 'Uploaded local image'
                : trimmed}
            </span>
          </div>
        </div>
      )}

      {helperText && !error && <p className="text-[11px] text-[#5F6582] leading-snug">{helperText}</p>}
      {error && <p className="text-[11px] text-[#B42318] font-semibold">{error}</p>}
    </div>
  );
};

interface LogoUploadFieldProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  presets?: string[];
  isRtl: boolean;
  placeholder?: string;
}

export const LogoUploadField: React.FC<LogoUploadFieldProps> = ({
  label,
  value,
  onChange,
  presets = [],
  isRtl,
  placeholder = 'https://.../logo.png',
}) => {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [sourceMode, setSourceMode] = useState<'link' | 'upload'>('link');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const dataUrl = await readMediaFileAsDataUrl(file, { maxSizeMb: 5 });
      onChange(dataUrl);
    } catch (err: any) {
      setUploadError(
        isRtl
          ? 'حجم الصورة كبير جداً (الحد الأقصى ٥ ميجابايت)'
          : err?.message || 'Image exceeds 5 MB limit'
      );
    }
  };

  return (
    <div className="p-3.5 rounded-[18px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <label className="font-extrabold text-[#0A1230]">{label}</label>
        <div className="inline-flex p-0.5 rounded-[10px] bg-[#E9ECF3] gap-0.5">
          <button
            type="button"
            onClick={() => setSourceMode('link')}
            className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer ${
              sourceMode === 'link'
                ? 'bg-white text-[#0044FC] shadow-2xs'
                : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            {isRtl ? 'رابط' : 'Paste URL'}
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('upload')}
            className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer ${
              sourceMode === 'upload'
                ? 'bg-white text-[#0044FC] shadow-2xs'
                : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            {isRtl ? 'رفع صورة' : 'Upload File'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="w-13 h-13 rounded-[14px] border border-[#E4E7EF] bg-white flex items-center justify-center overflow-hidden shrink-0">
          {value ? (
            <img
              src={value}
              alt={isRtl ? 'معاينة' : 'Preview'}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImageIcon className="w-5 h-5 text-[#5F6582]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {sourceMode === 'link' ? (
            <UrlInputField
              value={value}
              onChange={onChange}
              placeholder={placeholder}
              isRtl={isRtl}
              previewKind="none"
              error={uploadError}
            />
          ) : (
            <label className="w-full min-h-[46px] px-4 py-2 rounded-[14px] bg-white hover:bg-[#EBF0FF] border border-dashed border-[#0044FC]/50 text-[#0044FC] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
              <Upload className="w-4 h-4 shrink-0" />
              <span>{isRtl ? 'اختر صورة من جهازك (حتى ٥ ميجابايت)' : 'Choose image from device (max 5 MB)'}</span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
          )}
        </div>
      </div>

      {presets.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
          {presets.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => onChange(url)}
              className={`rounded-[10px] p-0.5 border-2 cursor-pointer transition-all ${
                value === url ? 'border-[#0044FC] scale-105' : 'border-transparent opacity-80 hover:opacity-100'
              }`}
            >
              <img src={url} alt="" className="w-8 h-8 rounded-[8px] object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

interface DriverMediaManagerProps {
  isRtl: boolean;
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  reels: InstructorVideoReel[];
  onReelsChange: (reels: InstructorVideoReel[]) => void;
  fallbackThumbnail?: string;
}

export const DriverMediaManager: React.FC<DriverMediaManagerProps> = ({
  isRtl,
  photos,
  onPhotosChange,
  reels,
  onReelsChange,
  fallbackThumbnail = defaultVehicleImg,
}) => {
  const [photoInputMode, setPhotoInputMode] = useState<'link' | 'upload'>('link');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [reelTitleInput, setReelTitleInput] = useState('');
  const [reelTopicInput, setReelTopicInput] = useState('Parallel Parking');
  const [reelVideoUrlInput, setReelVideoUrlInput] = useState('');
  const [reelThumbInput, setReelThumbInput] = useState('');
  const [mediaError, setMediaError] = useState<string | null>(null);

  const handleAddPhotoUrl = () => {
    const url = photoUrlInput.trim();
    if (!url) return;
    onPhotosChange([url, ...photos]);
    setPhotoUrlInput('');
  };

  const handlePhotoFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setMediaError(null);
    try {
      const encoded = await Promise.all(files.map((f) => readMediaFileAsDataUrl(f, { maxSizeMb: 5 })));
      onPhotosChange([...encoded, ...photos]);
    } catch (err: any) {
      setMediaError(
        isRtl
          ? 'بعض الصور تتجاوز الحد الأقصى (٥ ميجابايت للصورة)'
          : err?.message || 'Image exceeds 5 MB limit'
      );
    }
  };

  const handleAddReelItem = (videoSource?: string) => {
    const vidUrl = (videoSource ?? reelVideoUrlInput).trim();
    if (!vidUrl) return;
    const topicMapAr: Record<string, string> = {
      'Parallel Parking': 'الركن الموازي',
      'Highway Confidence': 'القيادة على المحاور',
      'Bridge & Mall Ramps': 'مطالع الكباري والجراجات',
      'Vehicle Safety Tour': 'جولة تجهيزات الأمان بالسيارة',
    };
    const autoThumb = getYouTubeThumbnailUrl(vidUrl);
    const nextReel: InstructorVideoReel = {
      id: `reel-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: reelTitleInput.trim() || 'Practical Lesson & Vehicle Clip',
      titleAr: reelTitleInput.trim() || 'مقطع تدريب عملي ومعاينة السيارة',
      duration: '0:45',
      thumbnail: reelThumbInput.trim() || autoThumb || photos[0] || fallbackThumbnail,
      videoUrl: vidUrl,
      viewsCount: 0,
      topic: reelTopicInput,
      topicAr: topicMapAr[reelTopicInput] || 'مهارات القيادة',
      description: 'Uploaded instructor showcase reel visible to learners before booking.',
      descriptionAr: 'فيديو تعريفي مضاف بواسطة الإدارة أو الكابتن لمساعدة المتدرب على التعرف على أسلوب الشرح.',
    };
    onReelsChange([nextReel, ...reels]);
    setReelTitleInput('');
    setReelVideoUrlInput('');
    setReelThumbInput('');
  };

  return (
    <div className="space-y-4 text-xs">
      {mediaError && (
        <div className="p-3 rounded-[14px] bg-[#FDECEA] border border-[#F5C2C0] text-[#B42318] font-semibold">
          {mediaError}
        </div>
      )}

      {/* Vehicle & Training Photos */}
      <div className="p-4 rounded-[20px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-[#0B7A4B]" />
            <span>
              {isRtl
                ? `صور السيارة والتدريب (${photos.length})`
                : `Vehicle & Training Photos (${photos.length})`}
            </span>
          </span>

          <div className="inline-flex p-0.5 rounded-[10px] bg-[#E9ECF3] gap-0.5">
            <button
              type="button"
              onClick={() => setPhotoInputMode('link')}
              className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer ${
                photoInputMode === 'link'
                  ? 'bg-white text-[#0044FC] shadow-2xs'
                  : 'text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {isRtl ? 'إضافة رابط' : 'Add Link'}
            </button>
            <button
              type="button"
              onClick={() => setPhotoInputMode('upload')}
              className={`px-2.5 py-1 rounded-[8px] text-[11px] font-bold transition-colors cursor-pointer ${
                photoInputMode === 'upload'
                  ? 'bg-white text-[#0044FC] shadow-2xs'
                  : 'text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {isRtl ? 'رفع صور' : 'Upload Files'}
            </button>
          </div>
        </div>

        {photoInputMode === 'link' ? (
          <UrlInputField
            value={photoUrlInput}
            onChange={setPhotoUrlInput}
            placeholder="https://.../vehicle-photo.jpg"
            previewKind="image"
            isRtl={isRtl}
            actionLabel={isRtl ? 'إضافة الصورة' : 'Add Photo'}
            onAction={handleAddPhotoUrl}
          />
        ) : (
          <label className="w-full min-h-[52px] px-4 py-3 rounded-[14px] bg-white hover:bg-[#E6F5EC] border border-dashed border-[#0B7A4B]/50 text-[#0B7A4B] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-4 h-4 shrink-0" />
            <span>{isRtl ? 'اختر صورة أو أكثر من جهازك' : 'Select one or more photos from device'}</span>
            <input type="file" accept="image/*" multiple onChange={handlePhotoFilesUpload} className="hidden" />
          </label>
        )}

        {photos.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
            {photos.map((url, idx) => (
              <div
                key={`${idx}-${url.slice(0, 24)}`}
                className="relative h-20 rounded-[12px] overflow-hidden border border-[#E4E7EF] bg-white"
              >
                <img
                  src={url}
                  alt={isRtl ? `صورة ${idx + 1}` : `Photo ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => onPhotosChange(photos.filter((_, i) => i !== idx))}
                  className="absolute top-1 end-1 w-6 h-6 rounded-[8px] bg-[#0A1230]/80 hover:bg-[#B42318] text-white flex items-center justify-center cursor-pointer transition-colors"
                  title={isRtl ? 'حذف' : 'Remove'}
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Videos & Reels (Web View Cloud Links) */}
      <div className="p-4 rounded-[20px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
            <Film className="w-4 h-4 text-[#0044FC]" />
            <span>
              {isRtl
                ? `فيديوهات الشرح والسيارة (${reels.length})`
                : `Showcase Videos & Reels (${reels.length})`}
            </span>
          </span>
          <span className="text-[11px] font-semibold text-[#5F6582]">
            {isRtl ? 'عرض خارجي خفيف' : 'Web View Links'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={reelTitleInput}
            onChange={(e) => setReelTitleInput(e.target.value)}
            placeholder={isRtl ? 'عنوان الفيديو (مثال: شرح الركن الموازي)' : 'Video title (e.g. Parallel Parking Tip)'}
            className="min-h-[44px] px-3.5 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-xs text-[#0A1230] focus:border-[#0044FC] focus:outline-none"
          />
          <select
            value={reelTopicInput}
            onChange={(e) => setReelTopicInput(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-[14px] bg-white border border-[#C9CEDB] text-xs font-semibold text-[#0A1230] focus:border-[#0044FC] focus:outline-none cursor-pointer"
          >
            <option value="Parallel Parking">{isRtl ? 'الركن الموازي' : 'Parallel Parking'}</option>
            <option value="Highway Confidence">{isRtl ? 'القيادة على المحاور' : 'Highway Confidence'}</option>
            <option value="Bridge & Mall Ramps">{isRtl ? 'مطالع الكباري والجراجات' : 'Bridge & Mall Ramps'}</option>
            <option value="Vehicle Safety Tour">{isRtl ? 'جولة تجهيزات الأمان بالسيارة' : 'Vehicle Safety Tour'}</option>
          </select>
        </div>

        <UrlInputField
          value={reelVideoUrlInput}
          onChange={setReelVideoUrlInput}
          placeholder="https://youtube.com/watch?v=..."
          previewKind="video"
          isRtl={isRtl}
          actionLabel={isRtl ? 'إضافة الفيديو' : 'Add Video'}
          onAction={() => handleAddReelItem()}
          helperText={
            isRtl
              ? 'أضف رابط يوتيوب أو رابط فيديو مباشر ليعمل بخفة بدون استهلاك مساحة.'
              : 'Paste a YouTube or direct video link — opens cleanly without bloating app storage.'
          }
        />

        {reels.length > 0 && (
          <div className="space-y-2 pt-1">
            {reels.map((reel) => (
              <div
                key={reel.id}
                className="p-2.5 rounded-[14px] bg-white border border-[#E4E7EF] flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isVideoMediaSource(reel.videoUrl) && !reel.thumbnail ? (
                    <div className="w-12 h-9 rounded-[10px] bg-[#0A1230] text-[#9DB7FF] flex items-center justify-center shrink-0">
                      <Film className="w-4 h-4" />
                    </div>
                  ) : (
                    <img
                      src={reel.thumbnail || fallbackThumbnail}
                      alt={reel.title}
                      className="w-12 h-9 rounded-[10px] object-cover border border-[#E4E7EF] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-[#0A1230] truncate">
                      {isRtl ? reel.titleAr || reel.title : reel.title}
                    </p>
                    <p className="text-[10px] text-[#5F6582] truncate font-mono" dir="ltr">
                      {reel.videoUrl
                        ? reel.videoUrl.startsWith('data:')
                          ? isRtl
                            ? 'ملف فيديو مرفوع'
                            : 'Uploaded video file'
                          : reel.videoUrl
                        : isRtl
                        ? reel.topicAr || reel.topic
                        : reel.topic}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onReelsChange(reels.filter((r) => r.id !== reel.id))}
                  className="w-8 h-8 rounded-[10px] text-[#B42318] hover:bg-[#FDECEA] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
                  title={isRtl ? 'حذف' : 'Remove'}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
