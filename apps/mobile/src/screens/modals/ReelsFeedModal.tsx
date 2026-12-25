import React, { useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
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
} from 'lucide-react-native';
import type { Instructor } from '../../core/types';
import { isVideoMediaSource } from '../../core/utils/mediaType';
import { Avatar } from '../../components/Avatar';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
import {
  DREVO_ASSETS,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  resolveImageSource,
} from '../../assets/drevoAssets';
import { openExternalUrl, triggerHaptic } from '../../services/nativeBridge';
import { DREVO_COLORS, DREVO_RADII, rtlFlip, rtlRow, rtlText } from '../../theme/drevoTheme';

export interface ReelFeedItem {
  id: string;
  titleEn: string;
  titleAr: string;
  captionEn: string;
  captionAr: string;
  topicEn: string;
  topicAr: string;
  duration: string;
  poster: string | number;
  videoUrl: string;
  videoUrlAr?: string;
  coachNameEn: string;
  coachNameAr: string;
  coachHandle: string;
  coachAvatar: string | number;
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
    poster: 'welcome',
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
    captionEn: 'Check mirrors, clear your blind spot, and match traffic lane speed without hesitation.',
    captionAr: 'راقب المرايات، تأكد من النقطة العمياء، واندمج بسلاسة مع سرعة الحارة دون تردد.',
    topicEn: 'Highway Confidence',
    topicAr: 'الطرق السريعة',
    duration: '1:05',
    poster: 'appHero',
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
    captionEn: 'Stop smoothly in emergencies without locking wheels and keep full steering control.',
    captionAr: 'توقف بثبات في المواقف الطارئة وحافظ على توجيه الدركسيون بفضل نظام الفرامل ABS.',
    topicEn: 'Brakes & Safety',
    topicAr: 'الفرامل والأمان',
    duration: '0:54',
    poster: 'posterBrakes',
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
    poster: 'posterMoroor',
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
    captionAr: 'فحص سريع في ٦٠ ثانية للبطارية، مقياس الزيت، ومياه التبريد قبل التحرك لمشاويرك.',
    topicEn: 'Car Basics',
    topicAr: 'أساسيات السيارة',
    duration: '0:42',
    poster: 'posterEngine',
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
  const listRef = useRef<FlatList<ReelFeedItem>>(null);
  const [slideHeight, setSlideHeight] = useState<number>(() => Dimensions.get('window').height);
  const [activeIndex, setActiveIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [sharedFeedbackId, setSharedFeedbackId] = useState<string | null>(null);

  const feedItems = useMemo<ReelFeedItem[]>(() => {
    const coachReels: ReelFeedItem[] = [];
    const fallbackPosters = ['welcome', 'appHero', 'posterMoroor', 'posterBrakes', 'cars'];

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
    return combined
      .filter((r) => {
        if (seenIds.has(r.id)) return false;
        seenIds.add(r.id);
        return true;
      })
      .slice(0, 8);
  }, [instructors]);

  if (!isOpen) return null;

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const h = e.nativeEvent.layoutMeasurement.height || slideHeight;
    if (h <= 0) return;
    const nextIdx = Math.round(e.nativeEvent.contentOffset.y / h);
    if (nextIdx >= 0 && nextIdx < feedItems.length) {
      setActiveIndex(nextIdx);
    }
  };

  const scrollToSlide = (idx: number) => {
    const bounded = Math.max(0, Math.min(feedItems.length - 1, idx));
    listRef.current?.scrollToIndex({ index: bounded, animated: true });
    setActiveIndex(bounded);
  };

  const toggleLike = (id: string) => {
    triggerHaptic('light');
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleShare = async (reel: ReelFeedItem, watchUrl: string) => {
    triggerHaptic('light');
    try {
      await Share.share({
        message: `${isRtl ? reel.titleAr : reel.titleEn} — Drevo\n${watchUrl}`,
      });
    } catch {
      // Ignore canceled share
    }
    setSharedFeedbackId(reel.id);
    setTimeout(() => {
      setSharedFeedbackId((curr) => (curr === reel.id ? null : curr));
    }, 1800);
  };

  const safeTop = getTopSafeOffset() + 4;

  return (
    <Modal visible={isOpen} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View
        style={styles.root}
        onLayout={(e: any) => {
          const h = e.nativeEvent.layout.height;
          if (h > 100 && Math.abs(h - slideHeight) > 2) {
            setSlideHeight(h);
          }
        }}
      >
        {/* Floating Overlay Top Bar */}
        <View style={[styles.topBar, { paddingTop: safeTop }, rtlRow(isRtl)]} pointerEvents="box-none">
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={onClose}
            accessibilityLabel={isRtl ? 'إغلاق الريلز' : 'Close Reels'}
            style={styles.topIconBtn}
          >
            <ArrowLeft size={20} color="#FFFFFF" style={rtlFlip(isRtl)} />
          </TouchableOpacity>

          <View style={[styles.titlePill, rtlRow(isRtl)]}>
            <Film size={16} color="#6B95FF" />
            <Text style={styles.titlePillText}>{isRtl ? 'دريفو ريلز' : 'Drevo Reels'}</Text>
            <Text style={[styles.titleCountText, { fontVariant: ['tabular-nums'] as const }]}>
              {activeIndex + 1}/{feedItems.length}
            </Text>
          </View>

          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={onClose}
            accessibilityLabel={isRtl ? 'إغلاق' : 'Close'}
            style={styles.topIconBtn}
          >
            <X size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Vertical Paging Reels Feed */}
        <FlatList
          ref={listRef}
          data={feedItems}
          keyExtractor={(item: any) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={slideHeight}
          snapToAlignment="start"
          onMomentumScrollEnd={handleMomentumEnd}
          getItemLayout={(_: any, index: number) => ({
            length: slideHeight,
            offset: slideHeight * index,
            index,
          })}
          renderItem={({ item: reel, index: idx }: { item: any; index: number }) => {
            const isLiked = Boolean(likedIds[reel.id]);
            const displayLikes = reel.likesCount + (isLiked ? 1 : 0);
            const rawVideoLink = isRtl ? reel.videoUrlAr || reel.videoUrl : reel.videoUrl;
            const externalWatchUrl = getYouTubeWatchUrl(rawVideoLink);
            const ytThumb = getYouTubeThumbnailUrl(rawVideoLink);
            const fallbackPosterSrc =
              typeof reel.poster === 'string' && reel.poster in DREVO_ASSETS
                ? DREVO_ASSETS[reel.poster as keyof typeof DREVO_ASSETS]
                : resolveImageSource(reel.poster) ?? DREVO_ASSETS.welcome;
            const posterSource =
              !failedThumbIds[reel.id] && ytThumb
                ? { uri: ytThumb }
                : fallbackPosterSrc;
            const avatarStr =
              typeof reel.coachAvatar === 'string' ? reel.coachAvatar : undefined;

            return (
              <View style={[styles.slide, { height: slideHeight }]}>
                {/* External YouTube Poster Launcher */}
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.95}
                  onPress={() => {
                    if (externalWatchUrl) openExternalUrl(externalWatchUrl);
                  }}
                  style={StyleSheet.absoluteFill}
                >
                  <Image
                    source={posterSource}
                    style={styles.posterImage}
                    resizeMode="cover"
                    onError={() => {
                      if (!failedThumbIds[reel.id] && ytThumb) {
                        setFailedThumbIds((prev) => ({ ...prev, [reel.id]: true }));
                      }
                    }}
                  />
                  {/* Scrim overlays */}
                  <View style={styles.topScrim} />
                  <View style={styles.bottomScrim} />

                  {/* Top YouTube Indicator */}
                  <View style={[styles.ytIndicatorWrap, { top: safeTop + 56 }]}>
                    <View style={[styles.ytBadge, rtlRow(isRtl)]}>
                      <Play size={14} color="#FF3B30" />
                      <Text style={styles.ytBadgeText}>
                        {isRtl ? 'يوتيوب · تشغيل خارجي' : 'YouTube · External'}
                      </Text>
                      <ExternalLink size={12} color="rgba(255,255,255,0.8)" />
                    </View>
                  </View>

                  {/* Center Play Button */}
                  <View style={styles.centerPlayWrap} pointerEvents="none">
                    <View style={styles.centerPlayBtn}>
                      <Play size={28} color="#FFFFFF" fill="#FFFFFF" />
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Right/End Social Actions Column */}
                <View
                  style={[
                    styles.actionsColumn,
                    isRtl ? { left: 14 } : { right: 14 },
                  ]}
                >
                  {/* Coach Avatar */}
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => {
                      if (reel.instructor) {
                        onClose();
                        onBookCoach(reel.instructor);
                      } else {
                        onClose();
                        onExploreCoaches();
                      }
                    }}
                    style={styles.avatarWrap}
                  >
                    <View style={styles.avatarRing}>
                      <Avatar
                        src={avatarStr}
                        name={isRtl ? reel.coachNameAr : reel.coachNameEn}
                        size="md"
                      />
                    </View>
                    <View style={styles.verifiedBadge}>
                      <ShieldCheck size={12} color="#FFFFFF" />
                    </View>
                  </TouchableOpacity>

                  {/* Like Button */}
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.8}
                    onPress={() => toggleLike(reel.id)}
                    style={styles.actionItem}
                  >
                    <View
                      style={[
                        styles.actionCircle,
                        isLiked ? styles.actionCircleLiked : undefined,
                      ]}
                    >
                      <Heart
                        size={23}
                        color="#FFFFFF"
                        fill={isLiked ? '#FFFFFF' : 'transparent'}
                      />
                    </View>
                    <Text style={[styles.actionCount, { fontVariant: ['tabular-nums'] as const }]}>
                      {displayLikes ? formatCompactCount(displayLikes) : ''}
                    </Text>
                  </TouchableOpacity>

                  {/* Views */}
                  <View style={styles.actionItem}>
                    <View style={styles.actionCircle}>
                      <Eye size={23} color="#FFFFFF" />
                    </View>
                    <Text style={[styles.actionCount, { fontVariant: ['tabular-nums'] as const }]}>
                      {reel.viewsCount ? formatCompactCount(reel.viewsCount) : ''}
                    </Text>
                  </View>

                  {/* Share Button */}
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.8}
                    onPress={() => {
                      if (externalWatchUrl) void handleShare(reel, externalWatchUrl);
                    }}
                    style={styles.actionItem}
                  >
                    <View style={styles.actionCircle}>
                      {sharedFeedbackId === reel.id ? (
                        <Check size={20} color="#4ADE80" />
                      ) : (
                        <Share2 size={20} color="#FFFFFF" />
                      )}
                    </View>
                    <Text style={styles.actionLabel}>
                      {sharedFeedbackId === reel.id
                        ? isRtl
                          ? 'تم'
                          : 'Copied'
                        : isRtl
                        ? 'مشاركة'
                        : 'Share'}
                    </Text>
                  </TouchableOpacity>

                  {/* Up / Down Nav Controls */}
                  <View style={styles.navArrowsCol}>
                    <TouchableOpacity accessibilityRole="button"
                      disabled={idx === 0}
                      onPress={() => scrollToSlide(idx - 1)}
                      style={[styles.navArrowBtn, idx === 0 ? { opacity: 0.3 } : undefined]}
                    >
                      <ChevronUp size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button"
                      disabled={idx >= feedItems.length - 1}
                      onPress={() => scrollToSlide(idx + 1)}
                      style={[
                        styles.navArrowBtn,
                        idx >= feedItems.length - 1 ? { opacity: 0.3 } : undefined,
                      ]}
                    >
                      <ChevronDown size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Bottom Caption, Coach Info & Actions */}
                <View
                  style={[
                    styles.bottomBox,
                    isRtl ? { paddingLeft: 80, paddingRight: 20 } : { paddingLeft: 20, paddingRight: 80 },
                  ]}
                >
                  <View style={[styles.coachMetaRow, rtlRow(isRtl)]}>
                    <Text style={styles.coachNameText}>
                      {isRtl ? reel.coachNameAr : reel.coachNameEn}
                    </Text>
                    {!!reel.coachAreaEn && <Text style={styles.coachDot}>·</Text>}
                    <Text style={styles.coachAreaText}>
                      {isRtl ? reel.coachAreaAr : reel.coachAreaEn}
                    </Text>
                  </View>

                  <Text style={[styles.reelTitle, rtlText(isRtl)]}>
                    {isRtl ? reel.titleAr : reel.titleEn}
                  </Text>

                  <Text style={[styles.reelCaption, rtlText(isRtl)]} numberOfLines={2}>
                    {isRtl ? reel.captionAr : reel.captionEn}
                  </Text>

                  <View style={[styles.bottomActionsRow, rtlRow(isRtl)]}>
                    <View style={[styles.topicRow, rtlRow(isRtl)]}>
                      <Text style={styles.topicText}>
                        {isRtl ? reel.topicAr : reel.topicEn}
                      </Text>
                      <Text style={styles.topicDot}>·</Text>
                      <Text style={[styles.topicDuration, { fontVariant: ['tabular-nums'] as const }]}>
                        {reel.duration}
                      </Text>
                    </View>

                    <View style={[styles.ctaPair, rtlRow(isRtl)]}>
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() => {
                          if (externalWatchUrl) openExternalUrl(externalWatchUrl);
                        }}
                        style={[styles.ytCtaBtn, rtlRow(isRtl)]}
                      >
                        <Play size={14} color="#FFFFFF" />
                        <Text style={styles.ctaBtnText}>
                          {isRtl ? 'شاهد على يوتيوب' : 'Watch on YouTube'}
                        </Text>
                        <ExternalLink size={12} color="#FFFFFF" />
                      </TouchableOpacity>

                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() => {
                          if (reel.instructor) {
                            onClose();
                            onBookCoach(reel.instructor);
                          } else {
                            onClose();
                            onExploreCoaches();
                          }
                        }}
                        style={[styles.bookCtaBtn, rtlRow(isRtl)]}
                      >
                        <Calendar size={14} color="#FFFFFF" />
                        <Text style={styles.ctaBtnText}>
                          {reel.instructor ? (isRtl ? 'احجز مع الكابتن' : 'Book coach') : isRtl ? 'اختر كابتن' : 'Find a coach'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Progress Indicator Strip */}
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.round(((idx + 1) / feedItems.length) * 100)}%` },
                      ]}
                    />
                  </View>
                </View>
              </View>
            );
          }}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.reelsBg,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    paddingHorizontal: 16,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  topIconBtn: {
    width: 44,
    height: 44,
    borderRadius: DREVO_RADII.button,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePill: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  titlePillText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  titleCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  slide: {
    width: '100%',
    backgroundColor: DREVO_COLORS.navy,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  posterImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 150,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  bottomScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 300,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  ytIndicatorWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  ytBadge: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  ytBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  centerPlayWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPlayBtn: {
    width: 64,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,0,0,0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsColumn: {
    position: 'absolute',
    bottom: 110,
    zIndex: 20,
    alignItems: 'center',
    gap: 14,
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 4,
  },
  avatarRing: {
    borderRadius: 999,
    padding: 2,
    backgroundColor: '#FFFFFF',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobalt,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionItem: {
    alignItems: 'center',
    gap: 4,
    minWidth: 44,
  },
  actionCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCircleLiked: {
    backgroundColor: '#FF2D55',
    borderColor: '#FF2D55',
  },
  actionCount: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  navArrowsCol: {
    gap: 6,
    paddingTop: 2,
  },
  navArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBox: {
    zIndex: 10,
    paddingBottom: 34,
    gap: 8,
  },
  coachMetaRow: {
    alignItems: 'center',
    gap: 6,
  },
  coachNameText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DCE4FF',
  },
  coachDot: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DCE4FF',
  },
  coachAreaText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DCE4FF',
  },
  reelTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  reelCaption: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.85)',
  },
  bottomActionsRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  topicRow: {
    alignItems: 'center',
    gap: 6,
  },
  topicText: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
  },
  topicDot: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.75)',
  },
  topicDuration: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
  },
  ctaPair: {
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  ytCtaBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,0,0,0.92)',
    alignItems: 'center',
    gap: 6,
  },
  bookCtaBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 6,
  },
  ctaBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.9)',
  },
});
