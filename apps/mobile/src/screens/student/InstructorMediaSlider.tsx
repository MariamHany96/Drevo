import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Eye, Film, Image as ImageIcon, Play } from 'lucide-react-native';
import type { Instructor, InstructorVideoReel } from '../../core/types';
import {
  COVER_PHOTO,
  getYouTubeThumbnailUrl,
  resolveImageSource,
} from '../../assets/drevoAssets';
import { DREVO_COLORS, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';

export interface InstructorMediaSliderProps {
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
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const photos: string[] =
    instructor.imageUrls && instructor.imageUrls.length > 0
      ? instructor.imageUrls
      : instructor.galleryPhotos && instructor.galleryPhotos.length > 0
      ? instructor.galleryPhotos
      : [];

  const reels: InstructorVideoReel[] =
    instructor.videoReels && instructor.videoReels.length > 0
      ? instructor.videoReels
      : [];

  const cardWidth = compact ? 144 : 176;
  const cardHeight = compact ? 112 : 128;

  if (!photos.length && !reels.length) return null;

  return (
    <View style={styles.wrapper}>
      <View style={[styles.headerRow, rtlRow(isRtl)]}>
        <View style={[styles.headerLeft, rtlRow(isRtl)]}>
          <Film size={14} color={DREVO_COLORS.cobalt} />
          <Text style={[styles.headerTitle, rtlText(isRtl)]}>
            {isRtl ? 'فيديوهات الشرح ومعرض السيارة' : 'Teaching Reels & Vehicle Media'}
          </Text>
          <Text style={[styles.headerMeta, { fontVariant: ['tabular-nums'] as const }]}>
            ({reels.length} {isRtl ? 'ريلز' : 'reels'} · {photos.length} {isRtl ? 'صور' : 'photos'})
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, rtlRow(isRtl)]}
      >
        {reels.map((reel, idx) => {
          const reelKey = reel.id || `reel-${idx}`;
          const ytThumb = getYouTubeThumbnailUrl(reel.videoUrl);
          const fallbackSrc = resolveImageSource(
            reel.thumbnail || instructor.avatar || COVER_PHOTO
          );
          const activeSrc =
            !failedThumbIds[reelKey] && ytThumb ? { uri: ytThumb } : fallbackSrc;

          return (
            <TouchableOpacity accessibilityRole="button"
              key={reelKey}
              activeOpacity={0.88}
              onPress={() => onOpenMediaModal?.('reels', reel)}
              style={[styles.mediaCard, { width: cardWidth, height: cardHeight }]}
            >
              {activeSrc && (
                <Image
                  source={activeSrc}
                  style={styles.mediaImg}
                  resizeMode="cover"
                  onError={() => {
                    if (!failedThumbIds[reelKey] && ytThumb) {
                      setFailedThumbIds((prev) => ({ ...prev, [reelKey]: true }));
                    }
                  }}
                />
              )}
              <View style={styles.reelScrim} />

              <View style={styles.ytBadge}>
                <Play size={11} color="#FFFFFF" fill="#FFFFFF" />
                <Play size={12} color="#FFFFFF" />
              </View>

              <View style={styles.durBadge}>
                <Text style={[styles.durText, DREVO_TYPE.tabular]}>{reel.duration}</Text>
              </View>

              <View style={styles.bottomCaption}>
                <Text style={[styles.captionTitle, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? reel.titleAr || reel.title : reel.title}
                </Text>
                <View style={[styles.captionMetaRow, rtlRow(isRtl)]}>
                  <Text style={styles.topicText} numberOfLines={1}>
                    {isRtl ? reel.topicAr || reel.topic : reel.topic}
                  </Text>
                  <View style={[styles.viewsRow, rtlRow(isRtl)]}>
                    <Eye size={10} color="rgba(255,255,255,0.85)" />
                    <Text style={[styles.viewsText, DREVO_TYPE.tabular]}>
                      {reel.viewsCount ? `${(reel.viewsCount / 1000).toFixed(1)}k` : ''}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}

        {photos.map((photoUrl, idx) => {
          const imgSrc = resolveImageSource(photoUrl, resolveImageSource(COVER_PHOTO));
          return (
            <TouchableOpacity accessibilityRole="button"
              key={`photo-${idx}`}
              activeOpacity={0.88}
              onPress={() => onOpenMediaModal?.('gallery')}
              style={[styles.mediaCard, { width: cardWidth, height: cardHeight }]}
            >
              {imgSrc && <Image source={imgSrc} style={styles.mediaImg} resizeMode="cover" />}
              <View style={styles.photoScrim} />

              <View style={styles.photoBadge}>
                <ImageIcon size={12} color="#6EE7B7" />
              </View>

              <View style={styles.bottomCaption}>
                <Text style={[styles.photoCaptionText, rtlText(isRtl)]} numberOfLines={1}>
                  {idx === 0
                    ? isRtl
                      ? 'دواسات الأمان المزدوجة'
                      : 'Dual-Control Safety Pedals'
                    : idx === 1
                    ? isRtl
                      ? 'قمرة قيادة السيارة'
                      : 'Vehicle Cockpit'
                    : isRtl
                    ? 'تدريب عملي على الطريق'
                    : 'Hands-on Road Coaching'}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  headerLeft: {
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  headerMeta: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  scrollContent: {
    gap: 10,
    paddingVertical: 2,
  },
  mediaCard: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.ink,
    position: 'relative',
  },
  mediaImg: {
    width: '100%',
    height: '100%',
  },
  reelScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.42)',
  },
  photoScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.28)',
  },
  ytBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 6,
    height: 22,
    borderRadius: 7,
    backgroundColor: 'rgba(255,0,0,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  durText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  photoBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(10,18,48,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCaption: {
    position: 'absolute',
    left: 8,
    right: 8,
    bottom: 6,
  },
  captionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  captionMetaRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
    gap: 4,
  },
  topicText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#6EE7B7',
    flex: 1,
  },
  viewsRow: {
    alignItems: 'center',
    gap: 2,
  },
  viewsText: {
    fontSize: 9.5,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  photoCaptionText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
