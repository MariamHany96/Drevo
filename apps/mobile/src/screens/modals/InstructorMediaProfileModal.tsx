import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Award,
  Car,
  CheckCircle,
  CreditCard,
  ExternalLink,
  Eye,
  Film,
  Image as ImageIcon,
  MapPin,
  Play,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react-native';
import type { Instructor, InstructorVideoReel } from '../../core/types';
import { Avatar } from '../../components/Avatar';
import { NavyPassportSurface, getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { resolveAreaBilingualLabels } from '../../core/booking/areaMatcher';
import {
  DREVO_ASSETS,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  resolveImageSource,
} from '../../assets/drevoAssets';
import { openExternalUrl, triggerHaptic } from '../../services/nativeBridge';
import { DREVO_COLORS, rtlRow, rtlText } from '../../theme/drevoTheme';

interface Props {
  instructor: Instructor;
  isRtl: boolean;
  onClose: () => void;
  onBook: (coach: Instructor) => void;
  initialTab?: 'reels' | 'gallery' | 'about';
  initialReel?: InstructorVideoReel;
}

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

  const loc = resolveAreaBilingualLabels(instructor.locationArea || instructor.locationAreaAr);

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Header Bar */}
        <View style={[styles.header, { paddingTop: getTopSafeOffset() + 10 }, rtlRow(isRtl)]}>
          <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
            <View style={styles.greenDot} />
            <Text style={[styles.headerTitle, rtlText(isRtl)]} numberOfLines={1}>
              {isRtl ? 'ملف الكابتن والشروحات التوضيحية' : 'Coach Profile & Video Showcase'}
            </Text>
          </View>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            onPress={onClose}
            style={styles.closeIconBtn}
            accessibilityLabel={isRtl ? 'إغلاق' : 'Close'}
          >
            <X size={17} color={DREVO_COLORS.inkSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Profile Card */}
          <NavyPassportSurface style={styles.heroCard}>
            <View style={[styles.heroTopRow, rtlRow(isRtl)]}>
              <Avatar
                src={instructor.avatar}
                name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                size="xl"
                verified
                ring
              />
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <View style={[styles.heroNameRow, rtlRow(isRtl)]}>
                  <Text style={[styles.heroName, rtlText(isRtl)]} numberOfLines={1}>
                    {isRtl ? instructor.nameAr || instructor.name : instructor.name}
                  </Text>
                  <Text style={styles.verifiedGreenText}>
                    {isRtl ? '· كابتن معتمد' : '· Verified Trainer'}
                  </Text>
                </View>

                <View style={[styles.heroRatingRow, rtlRow(isRtl)]}>
                  <Star size={14} color={DREVO_COLORS.amber} fill={DREVO_COLORS.amber} />
                  <Text style={[styles.heroRatingText, styles.tabular]}>
                    {instructor.rating ? instructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
                  </Text>
                  <Text style={styles.heroReviewsMuted}>
                    ({instructor.reviewsCount || 18} {isRtl ? 'تقييم' : 'reviews'})
                  </Text>
                  <Text style={styles.heroRateTag}>
                    · {isRtl ? 'تسعير الباقات الرسمية' : 'Official Package Rate'}
                  </Text>
                </View>

                <View style={[styles.heroCarRow, rtlRow(isRtl)]}>
                  <Car size={13} color="#9DB7FF" />
                  <Text style={styles.heroCarText} numberOfLines={1}>
                    {instructor.vehicleModel} ·{' '}
                    {instructor.transmission === 'automatic'
                      ? isRtl
                        ? 'أوتوماتيك'
                        : 'Automatic'
                      : isRtl
                      ? 'مانيوال'
                      : 'Manual'}
                  </Text>
                </View>

                <View style={[styles.heroCarRow, rtlRow(isRtl)]}>
                  <MapPin size={13} color="#9DB7FF" />
                  <Text style={styles.heroLocText} numberOfLines={1}>
                    {isRtl ? loc.ar : loc.en}
                  </Text>
                </View>
              </View>
            </View>
          </NavyPassportSurface>

          {/* Navigation Tabs */}
          <View style={[styles.tabsWrap, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setActiveTab('reels')}
              style={[styles.tabBtn, rtlRow(isRtl), activeTab === 'reels' && styles.tabBtnActive]}
            >
              <Film
                size={14}
                color={activeTab === 'reels' ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
              />
              <Text style={[styles.tabText, activeTab === 'reels' && styles.tabTextActive]}>
                {isRtl ? `ريلز (${reels.length})` : `Reels (${reels.length})`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setActiveTab('gallery')}
              style={[styles.tabBtn, rtlRow(isRtl), activeTab === 'gallery' && styles.tabBtnActive]}
            >
              <ImageIcon
                size={14}
                color={activeTab === 'gallery' ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
              />
              <Text style={[styles.tabText, activeTab === 'gallery' && styles.tabTextActive]}>
                {isRtl ? `صور (${gallery.length})` : `Photos (${gallery.length})`}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setActiveTab('about')}
              style={[styles.tabBtn, rtlRow(isRtl), activeTab === 'about' && styles.tabBtnActive]}
            >
              <Award
                size={14}
                color={activeTab === 'about' ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted}
              />
              <Text style={[styles.tabText, activeTab === 'about' && styles.tabTextActive]}>
                {isRtl ? 'عن الكابتن' : 'About'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* TAB 1: Video Reels */}
          {activeTab === 'reels' && (
            <View style={{ gap: 10 }}>
              <View style={[styles.subHeadRow, rtlRow(isRtl)]}>
                <Text style={[styles.subHeadTitle, rtlText(isRtl)]}>
                  {isRtl
                    ? 'شروحات عملية قصيرة بصوت الكابتن:'
                    : 'Short Explanatory Driving Tips by Coach:'}
                </Text>
                <Text style={styles.subHeadHint}>{isRtl ? 'اضغط للمشاهدة' : 'Tap to Play'}</Text>
              </View>

              {reels.length === 0 && (
                <Text style={{ color: '#5F6582', fontSize: 13, textAlign: 'center', paddingVertical: 32 }}>{isRtl ? 'لم يضف الكابتن فيديوهات بعد.' : 'This coach has not added videos yet.'}</Text>
              )}
              <View style={{ gap: 12 }}>
                {reels.map((reel) => {
                  const ytThumb = getYouTubeThumbnailUrl(reel.videoUrl);
                  const fallbackSrc =
                    resolveImageSource(reel.thumbnail, DREVO_ASSETS.imgHero) ||
                    DREVO_ASSETS.imgHero;
                  const thumbSrc =
                    !failedThumbIds[reel.id] && ytThumb ? { uri: ytThumb } : fallbackSrc;

                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={reel.id}
                      activeOpacity={0.88}
                      onPress={() => {
                        triggerHaptic('light');
                        setPlayingReel(reel);
                      }}
                      style={styles.reelCard}
                    >
                      <View style={styles.reelPosterBox}>
                        <Image
                          source={thumbSrc}
                          onError={() => {
                            if (!failedThumbIds[reel.id] && ytThumb) {
                              setFailedThumbIds((prev) => ({ ...prev, [reel.id]: true }));
                            }
                          }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="cover"
                        />
                        <View style={styles.reelScrim} />

                        <View style={[styles.ytPill, isRtl ? { right: 8 } : { left: 8 }, rtlRow(isRtl)]}>
                          <Play size={12} color="#FF3B30" />
                          <Text style={styles.ytPillText}>{isRtl ? 'يوتيوب' : 'YouTube'}</Text>
                        </View>

                        <View style={[styles.viewsPill, isRtl ? { left: 8 } : { right: 8 }, rtlRow(isRtl)]}>
                          <Eye size={11} color="#9DB7FF" />
                          <Text style={[styles.viewsPillText, styles.tabular]}>
                            {reel.viewsCount.toLocaleString()}
                          </Text>
                        </View>

                        <View style={styles.playCenterWrap}>
                          <View style={styles.playRedBox}>
                            <Play size={20} color="#FFFFFF" fill="#FFFFFF" />
                          </View>
                        </View>

                        <View style={[styles.durPill, isRtl ? { right: 8 } : { left: 8 }]}>
                          <Text style={[styles.durPillText, styles.tabular]}>{reel.duration}</Text>
                        </View>
                      </View>

                      <View style={styles.reelMetaBody}>
                        <Text style={[styles.reelTopic, rtlText(isRtl)]}>
                          {isRtl ? reel.topicAr : reel.topic}
                        </Text>
                        <Text style={[styles.reelTitle, rtlText(isRtl)]} numberOfLines={2}>
                          {isRtl ? reel.titleAr : reel.title}
                        </Text>
                        <Text style={[styles.reelDesc, rtlText(isRtl)]} numberOfLines={2}>
                          {isRtl ? reel.descriptionAr : reel.description}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* TAB 2: Photos */}
          {activeTab === 'gallery' && (
            <View style={{ gap: 10 }}>
              <Text style={[styles.subHeadTitle, rtlText(isRtl)]}>
                {isRtl
                  ? 'لقطات واقعية من حصص التدريب العملية مع المتدربين:'
                  : 'Real photos from practical in-car training sessions:'}
              </Text>
              {gallery.length === 0 && (
                <Text style={{ color: '#5F6582', fontSize: 13, textAlign: 'center', paddingVertical: 32 }}>{isRtl ? 'لم يضف الكابتن صورًا بعد.' : 'This coach has not added photos yet.'}</Text>
              )}
              <View style={styles.galleryGrid}>
                {gallery.map((photoUrl, idx) => {
                  const src =
                    resolveImageSource(photoUrl, DREVO_ASSETS.imgHero) || DREVO_ASSETS.imgHero;
                  return (
                    <View key={idx} style={styles.galleryItem}>
                      <Image source={src} style={styles.galleryImg} resizeMode="cover" />
                      <View style={styles.galleryCaptionBar}>
                        <Text style={styles.galleryCaptionText}>
                          {isRtl ? `جلسة تدريب عملي #${idx + 1}` : `Lesson Session #${idx + 1}`}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* TAB 3: About */}
          {activeTab === 'about' && (
            <View style={{ gap: 12 }}>
              <View style={styles.aboutCard}>
                <Text style={[styles.aboutHeading, rtlText(isRtl)]}>
                  {isRtl ? 'أسلوب التدريب وفلسفة الكابتن:' : 'Teaching Methodology & Approach:'}
                </Text>
                <Text style={[styles.aboutBody, rtlText(isRtl)]}>
                  {isRtl ? instructor.bioAr || instructor.bio : instructor.bio}
                </Text>
              </View>

              <View style={styles.credsCard}>
                <View style={[styles.credsHead, rtlRow(isRtl)]}>
                  <ShieldCheck size={16} color={DREVO_COLORS.emeraldBright} />
                  <Text style={styles.credsTitle}>
                    {isRtl ? 'الشهادات وتراخيص الأمان المعتمدة:' : 'Verified Safety & Credentials:'}
                  </Text>
                </View>

                {[
                  { en: 'Dual-Control Verified Vehicle', ar: 'سيارة مجهزة بدواسات أمان مزدوجة' },
                  { en: 'Clean Criminal Record Audited', ar: 'فيش جنائي وفحص أمني سليم' },
                  { en: 'Active Professional License', ar: 'رخصة قيادة مهنية سارية' },
                  { en: 'Comprehensive Lesson Insurance', ar: 'تأمين شامل على الحصص' },
                ].map((c, idx) => (
                  <View key={idx} style={[styles.credRow, rtlRow(isRtl)]}>
                    <CheckCircle size={14} color={DREVO_COLORS.emeraldBright} />
                    <Text style={[styles.credLabel, rtlText(isRtl)]}>
                      {isRtl ? c.ar : c.en}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </ScrollView>

        {/* Sticky Action Footer */}
        <View style={[styles.stickyFooter, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.88}
            onPress={() => {
              onBook(instructor);
              onClose();
            }}
            style={[styles.bookMainBtn, rtlRow(isRtl)]}
          >
            <CreditCard size={16} color="#FFFFFF" />
            <Text style={styles.bookMainText} numberOfLines={1}>
              {isRtl
                ? `حجز باقة تدريب مع كابتن ${instructor.nameAr || instructor.name}`
                : `Book Package with ${instructor.name}`}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} onPress={onClose} style={styles.closeFooterBtn}>
            <Text style={styles.closeFooterText}>{isRtl ? 'إغلاق' : 'Close'}</Text>
          </TouchableOpacity>
        </View>

        {/* Nested Video Reel Player Modal */}
        <Modal
          visible={Boolean(playingReel)}
          transparent
          animationType="fade"
          onRequestClose={() => setPlayingReel(null)}
        >
          {playingReel && (() => {
            const safeVideoUrl =
              playingReel.videoUrl || 'https://www.youtube.com/watch?v=u7G4Ro-pkBA';
            const externalWatchUrl = getYouTubeWatchUrl(safeVideoUrl) || safeVideoUrl;
            const ytThumb = getYouTubeThumbnailUrl(safeVideoUrl);
            const fallbackPoster =
              resolveImageSource(playingReel.thumbnail, DREVO_ASSETS.imgHero) ||
              DREVO_ASSETS.imgHero;
            const posterSrc = ytThumb ? { uri: ytThumb } : fallbackPoster;

            return (
              <View style={styles.playerBackdrop}>
                <View style={styles.playerCard}>
                  <View style={[styles.playerHeader, rtlRow(isRtl)]}>
                    <View style={[styles.playerCoachRow, rtlRow(isRtl)]}>
                      <Avatar
                        src={instructor.avatar}
                        name={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                        size="xs"
                        ring
                      />
                      <View style={{ minWidth: 0, flexShrink: 1 }}>
                        <Text style={[styles.playerCoachName, rtlText(isRtl)]} numberOfLines={1}>
                          {isRtl ? instructor.nameAr || instructor.name : instructor.name}
                        </Text>
                        <Text style={[styles.playerTopicText, rtlText(isRtl)]} numberOfLines={1}>
                          {isRtl ? playingReel.topicAr : playingReel.topic}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.8}
                      onPress={() => setPlayingReel(null)}
                      style={styles.playerCloseBtn}
                    >
                      <X size={16} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.9}
                    onPress={() => void openExternalUrl(externalWatchUrl)}
                    style={styles.playerPosterWrap}
                  >
                    <Image
                      source={posterSrc}
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                    />
                    <View style={styles.reelScrim} />
                    <View style={styles.playCenterWrap}>
                      <View style={styles.playRedBoxLg}>
                        <Play size={26} color="#FFFFFF" fill="#FFFFFF" />
                      </View>
                      <View style={[styles.openYtBadge, rtlRow(isRtl)]}>
                        <Play size={14} color="#FF3B30" />
                        <Text style={styles.openYtBadgeText}>
                          {isRtl ? 'تشغيل الفيديو على يوتيوب' : 'Watch on YouTube'}
                        </Text>
                        <ExternalLink size={12} color="#FFFFFF" />
                      </View>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.playerMeta}>
                    <Text style={[styles.playerTitle, rtlText(isRtl)]}>
                      {isRtl ? playingReel.titleAr || playingReel.title : playingReel.title}
                    </Text>
                    {(playingReel.description || playingReel.descriptionAr) && (
                      <Text style={[styles.playerDesc, rtlText(isRtl)]}>
                        {isRtl
                          ? playingReel.descriptionAr || playingReel.description
                          : playingReel.description}
                      </Text>
                    )}
                  </View>

                  <View style={[styles.playerFooter, rtlRow(isRtl)]}>
                    <Text style={styles.playerLikeHint}>
                      {isRtl ? 'أعجبك أسلوب الشرح؟' : 'Like this teaching style?'}
                    </Text>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => {
                        setPlayingReel(null);
                        onBook(instructor);
                        onClose();
                      }}
                      style={[styles.playerBookBtn, rtlRow(isRtl)]}
                    >
                      <CreditCard size={14} color="#FFFFFF" />
                      <Text style={styles.playerBookText}>
                        {isRtl ? 'احجز مع الكابتن' : 'Book with Coach'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })()}
        </Modal>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FFFFFF' },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleRow: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  greenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: DREVO_COLORS.emerald,
  },
  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  heroCard: {
    borderRadius: 18,
    padding: 16,
  },
  heroTopRow: {
    alignItems: 'flex-start',
    gap: 12,
  },
  heroNameRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  verifiedGreenText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6EE7B7',
  },
  heroRatingRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  heroRatingText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: DREVO_COLORS.amber,
  },
  heroReviewsMuted: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.65)',
  },
  heroRateTag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9DB7FF',
  },
  heroCarRow: {
    alignItems: 'center',
    gap: 5,
  },
  heroCarText: {
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.88)',
    flexShrink: 1,
  },
  heroLocText: {
    fontSize: 11.5,
    color: 'rgba(255,255,255,0.72)',
    flexShrink: 1,
  },
  tabsWrap: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    padding: 4,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  tabBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  tabTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  subHeadRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subHeadTitle: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  subHeadHint: {
    fontSize: 11.5,
    color: DREVO_COLORS.inkMuted,
  },
  reelCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.ink,
  },
  reelPosterBox: {
    aspectRatio: 16 / 9,
    width: '100%',
    backgroundColor: DREVO_COLORS.navy,
    position: 'relative',
  },
  reelScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.34)',
  },
  ytPill: {
    position: 'absolute',
    top: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    gap: 4,
  },
  ytPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  viewsPill: {
    position: 'absolute',
    top: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(10,18,48,0.78)',
    alignItems: 'center',
    gap: 4,
  },
  viewsPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  playCenterWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playRedBox: {
    width: 48,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FF0000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playRedBoxLg: {
    width: 60,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FF0000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openYtBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    gap: 6,
  },
  openYtBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  durPill: {
    position: 'absolute',
    bottom: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(10,18,48,0.82)',
  },
  durPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  reelMetaBody: {
    padding: 12,
    gap: 4,
    backgroundColor: DREVO_COLORS.ink,
  },
  reelTopic: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#9DB7FF',
  },
  reelTitle: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  reelDesc: {
    fontSize: 11.5,
    lineHeight: 17,
    color: 'rgba(255,255,255,0.72)',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  galleryItem: {
    width: '48.5%',
    aspectRatio: 4 / 3,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    position: 'relative',
  },
  galleryImg: {
    width: '100%',
    height: '100%',
  },
  galleryCaptionBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 8,
    paddingVertical: 5,
    backgroundColor: 'rgba(10,18,48,0.62)',
  },
  galleryCaptionText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  aboutCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  aboutHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  aboutBody: {
    fontSize: 12.5,
    lineHeight: 19,
    color: DREVO_COLORS.inkSecondary,
  },
  credsCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    gap: 8,
  },
  credsHead: {
    alignItems: 'center',
    gap: 7,
  },
  credsTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  credRow: {
    alignItems: 'center',
    gap: 7,
  },
  credLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  stickyFooter: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 10,
  },
  bookMainBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  bookMainText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
    flexShrink: 1,
  },
  closeFooterBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFooterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  playerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,18,48,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  playerCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: DREVO_COLORS.ink,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  playerHeader: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  playerCoachRow: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  playerCoachName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  playerTopicText: {
    fontSize: 11,
    color: '#9DB7FF',
  },
  playerCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerPosterWrap: {
    aspectRatio: 16 / 9,
    width: '100%',
    backgroundColor: '#000000',
    position: 'relative',
  },
  playerMeta: {
    padding: 14,
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  playerTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  playerDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: 'rgba(255,255,255,0.75)',
  },
  playerFooter: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  playerLikeHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  playerBookBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 6,
  },
  playerBookText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
