import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  Play,
  ShieldCheck,
  Smartphone,
} from 'lucide-react-native';
import {
  MOROOR_OFFICIAL_GUIDELINES,
  MOROOR_SIGN_GUIDE_LIST,
  THEORETICAL_EXAMS,
  THEORETICAL_LESSONS,
  type MoroorSignGuideItem,
  type TheoreticalExam,
  type TheoreticalLesson,
  type TheoryCategoryId,
  type TheoryQuizQuestion,
} from '../../core/data/theoreticalLessons';
import { storageGet, storageSet, triggerHaptic } from '../../services/nativeBridge';
import { TheoryVideoStage } from './TheoryVideoStage';
import { DrevoModal, TrafficSignGraphic, getTopSafeOffset } from '../../components';
import {
  DREVO_ASSETS,
  getYouTubeThumbnailUrl,
  resolveImageSource,
} from '../../assets/drevoAssets';
import type { LearnSegment } from '../../navigation/MobileNavigationContext';
import { DREVO_COLORS, rtlFlip, rtlRow, rtlText } from '../../theme/drevoTheme';

const POSTER_BY_KEY = {
  engine: DREVO_ASSETS.posterEngine,
  faults: DREVO_ASSETS.posterFaults,
  brakes: DREVO_ASSETS.posterBrakes,
  moroor: DREVO_ASSETS.posterMoroor,
};

const VCATS: Array<{ id: 'all' | TheoryCategoryId; en: string; ar: string }> = [
  { id: 'all', en: 'All', ar: 'الكل' },
  { id: 'car_types', en: 'Car types', ar: 'أنواع السيارات' },
  { id: 'common_faults', en: 'Common faults', ar: 'الأعطال الشائعة' },
  { id: 'mechanical', en: 'Mechanical', ar: 'الميكانيكا' },
  { id: 'electrical', en: 'Electrical', ar: 'الكهرباء' },
  { id: 'engine_cooling', en: 'Engine and cooling', ar: 'المحرك والتبريد' },
  { id: 'safety_brakes', en: 'Brakes and parking', ar: 'الفرامل والركن' },
  { id: 'traffic_signs', en: 'Traffic and signs', ar: 'المرور والإشارات' },
];

const SIGN_CATS: Array<{
  id: 'all' | 'prohibitory' | 'warning' | 'mandatory' | 'priority' | 'guide';
  en: string;
  ar: string;
}> = [
  { id: 'all', en: 'All', ar: 'الكل' },
  { id: 'prohibitory', en: 'Prohibitory', ar: 'المنع' },
  { id: 'warning', en: 'Warning', ar: 'التحذير' },
  { id: 'mandatory', en: 'Mandatory', ar: 'الإلزام' },
  { id: 'priority', en: 'Priority', ar: 'الأولوية' },
  { id: 'guide', en: 'Guide', ar: 'الإرشاد' },
];

const formatMmSs = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

interface ActiveQuizState {
  kind: 'check' | 'sign' | 'exam';
  id: string;
  titleEn: string;
  titleAr: string;
  passMark: number;
  questions: TheoryQuizQuestion[];
  idx: number;
  pickId: string | null;
  checked: boolean;
  answers: string[];
  finished: boolean;
}

export interface PrototypeLearnScreenProps {
  isRtl?: boolean;
  activeSegment: LearnSegment;
  onSegmentChange: (seg: LearnSegment) => void;
  initialLessonId?: string | null;
  onConsumeInitialLesson?: () => void;
}

export const PrototypeLearnScreen: React.FC<PrototypeLearnScreenProps> = ({
  isRtl = false,
  activeSegment,
  onSegmentChange,
  initialLessonId,
  onConsumeInitialLesson,
}) => {
  const [vcat, setVcat] = useState<'all' | TheoryCategoryId>('all');
  const [signCat, setSignCat] = useState<
    'all' | 'prohibitory' | 'warning' | 'mandatory' | 'priority' | 'guide'
  >('all');

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [videoProgress, setVideoProgress] = useState<Record<string, number>>({});
  const [bestScores, setBestScores] = useState<Record<string, number>>({});

  const [playerLesson, setPlayerLesson] = useState<TheoreticalLesson | null>(null);
  const [playerPartId, setPlayerPartId] = useState<string>('');
  const [reelsOpenIndex, setReelsOpenIndex] = useState<number | null>(null);
  const [selectedSign, setSelectedSign] = useState<MoroorSignGuideItem | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuizState | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void storageGet('drivemate_completed_theory').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      } catch {
        // ignore invalid json
      }
    });
    void storageGet('drivemate_theory_progress').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setVideoProgress(parsed);
      } catch {
        // ignore invalid json
      }
    });
    void storageGet('drivemate_theory_exam_scores').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setBestScores(parsed);
      } catch {
        // ignore invalid json
      }
    });
  }, []);

  useEffect(() => {
    if (!initialLessonId) return;
    const match = THEORETICAL_LESSONS.find((l) => l.id === initialLessonId);
    if (match) {
      if (match.isReelShort) {
        const reels = THEORETICAL_LESSONS.filter((l) => l.isReelShort);
        const idx = reels.findIndex((r) => r.id === match.id);
        setReelsOpenIndex(Math.max(0, idx));
      } else {
        setPlayerLesson(match);
        setPlayerPartId(match.parts[0]?.id || '');
      }
    }
    onConsumeInitialLesson?.();
  }, [initialLessonId, onConsumeInitialLesson]);

  const markVideoWatched = (lessonId: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(lessonId)) return prev;
      const next = [...prev, lessonId];
      void storageSet('drivemate_completed_theory', JSON.stringify(next));
      return next;
    });
  };

  const getFallbackPoster = (lesson: TheoreticalLesson) =>
    (lesson.posterKey && POSTER_BY_KEY[lesson.posterKey]) || DREVO_ASSETS.posterEngine;

  const getPosterSource = (lesson: TheoreticalLesson) => {
    const fallback = getFallbackPoster(lesson);
    if (!failedThumbIds[lesson.id]) {
      const targetUrl = isRtl ? lesson.videoUrlAr || lesson.videoUrl : lesson.videoUrl;
      const ytThumb = getYouTubeThumbnailUrl(targetUrl) || lesson.posterUrl;
      if (ytThumb) {
        return resolveImageSource(ytThumb, fallback) || fallback;
      }
    }
    return fallback;
  };

  const continueWatchingList = useMemo(
    () =>
      THEORETICAL_LESSONS.filter(
        (v) => !v.isReelShort && (videoProgress[v.id] || 0) > 0 && !completedIds.includes(v.id)
      ),
    [videoProgress, completedIds]
  );

  const reelsList = useMemo(() => THEORETICAL_LESSONS.filter((v) => v.isReelShort), []);

  const filteredVideos = useMemo(
    () => THEORETICAL_LESSONS.filter((v) => vcat === 'all' || v.category === vcat),
    [vcat]
  );

  const filteredSigns = useMemo(
    () => MOROOR_SIGN_GUIDE_LIST.filter((s) => signCat === 'all' || s.category === signCat),
    [signCat]
  );

  const openLessonItem = (lesson: TheoreticalLesson) => {
    triggerHaptic('light');
    if (lesson.isReelShort) {
      const idx = reelsList.findIndex((r) => r.id === lesson.id);
      setReelsOpenIndex(Math.max(0, idx));
      return;
    }
    setPlayerLesson(lesson);
    setPlayerPartId(lesson.parts[0]?.id || '');
    setVideoProgress((prev) => {
      const next = {
        ...prev,
        [lesson.id]: prev[lesson.id] || Math.max(8, Math.round(lesson.durationSec * 0.3)),
      };
      void storageSet('drivemate_theory_progress', JSON.stringify(next));
      return next;
    });
  };

  const startSignQuiz = () => {
    triggerHaptic('light');
    const pool = [...MOROOR_SIGN_GUIDE_LIST].sort(() => Math.random() - 0.5).slice(0, 8);
    const questions: TheoryQuizQuestion[] = pool.map((g) => {
      const distractors = MOROOR_SIGN_GUIDE_LIST.filter((item) => item.signCode !== g.signCode)
        .sort(() => Math.random() - 0.5)
        .slice(0, 2);
      const shuffledOptions = [g, ...distractors]
        .sort(() => Math.random() - 0.5)
        .map((item) => ({
          id: item.signCode,
          en: `${item.titleEn} — ${item.meaningEn}`,
          ar: `${item.titleAr} — ${item.meaningAr}`,
        }));
      return {
        id: `sign-q-${g.signCode}`,
        signCode: g.signCode,
        questionEn: 'What does this official Moroor traffic sign mean?',
        questionAr: 'ماذا تعني هذه العلامة المرورية الرسمية؟',
        options: shuffledOptions,
        correctOptionId: g.signCode,
        explanationEn: g.moroorRuleEn,
        explanationAr: g.moroorRuleAr,
      };
    });

    setActiveQuiz({
      kind: 'sign',
      id: 'signs',
      titleEn: 'Official Moroor Sign Quiz',
      titleAr: 'اختبار إشارات المرور الرسمي',
      passMark: 80,
      questions,
      idx: 0,
      pickId: null,
      checked: false,
      answers: [],
      finished: false,
    });
  };

  const startExamQuiz = (exam: TheoreticalExam) => {
    triggerHaptic('light');
    setActiveQuiz({
      kind: 'exam',
      id: exam.id,
      titleEn: exam.titleEn,
      titleAr: exam.titleAr,
      passMark: exam.passPercent,
      questions: exam.questions,
      idx: 0,
      pickId: null,
      checked: false,
      answers: [],
      finished: false,
    });
  };

  const startLessonCheckQuiz = (lesson: TheoreticalLesson) => {
    triggerHaptic('light');
    setActiveQuiz({
      kind: 'check',
      id: lesson.id,
      titleEn: 'Knowledge check',
      titleAr: 'اختبار سريع',
      passMark: 80,
      questions: lesson.quiz,
      idx: 0,
      pickId: null,
      checked: false,
      answers: [],
      finished: false,
    });
  };

  const handleQuizAdvance = () => {
    if (!activeQuiz || !activeQuiz.pickId) return;
    const currentQ = activeQuiz.questions[activeQuiz.idx];
    if (!activeQuiz.checked) {
      triggerHaptic(activeQuiz.pickId === currentQ.correctOptionId ? 'success' : 'light');
      setActiveQuiz({
        ...activeQuiz,
        checked: true,
        answers: [...activeQuiz.answers, activeQuiz.pickId],
      });
      return;
    }

    if (activeQuiz.idx >= activeQuiz.questions.length - 1) {
      const correctCount = activeQuiz.answers.filter(
        (ans, i) => activeQuiz.questions[i] && ans === activeQuiz.questions[i].correctOptionId
      ).length;
      const pct = activeQuiz.questions.length
        ? Math.round((correctCount / activeQuiz.questions.length) * 100)
        : 0;
      if (activeQuiz.kind === 'exam') {
        setBestScores((prev) => {
          const next = { ...prev, [activeQuiz.id]: Math.max(prev[activeQuiz.id] || 0, pct) };
          void storageSet('drivemate_theory_exam_scores', JSON.stringify(next));
          return next;
        });
      }
      setActiveQuiz({ ...activeQuiz, finished: true });
      return;
    }

    setActiveQuiz({
      ...activeQuiz,
      idx: activeQuiz.idx + 1,
      pickId: null,
      checked: false,
    });
  };

  return (
    <View style={styles.root}>
      {/* Segmented Control: Videos | Signs | Exams */}
      <View style={styles.segmentOuter}>
        <View style={[styles.segmentBar, rtlRow(isRtl)]}>
          {(
            [
              { id: 'videos' as const, en: 'Videos', ar: 'فيديوهات' },
              { id: 'signs' as const, en: 'Signs', ar: 'الإشارات' },
              { id: 'exams' as const, en: 'Exams', ar: 'الاختبارات' },
            ] as const
          ).map((seg) => {
            const on = activeSegment === seg.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={seg.id}
                activeOpacity={0.8}
                onPress={() => {
                  triggerHaptic('light');
                  onSegmentChange(seg.id);
                }}
                style={[styles.segmentBtn, on && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, on && styles.segmentTextActive]}>
                  {isRtl ? seg.ar : seg.en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* SEGMENT 1: VIDEOS */}
      {activeSegment === 'videos' && (
        <View style={styles.sectionBody}>
          {continueWatchingList.length > 0 && (
            <View style={styles.blockGap}>
              <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
                {isRtl ? 'كمّل المشاهدة' : 'Continue watching'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.hScrollContent, rtlRow(isRtl)]}
              >
                {continueWatchingList.map((v) => {
                  const prog = videoProgress[v.id] || 0;
                  const pct = Math.min(100, Math.round((prog / v.durationSec) * 100));
                  const leftLabel = isRtl
                    ? `متبقي ${formatMmSs(v.durationSec - prog)}`
                    : `${formatMmSs(v.durationSec - prog)} left`;
                  return (
                    <TouchableOpacity accessibilityRole="button"
                      key={`cont-${v.id}`}
                      activeOpacity={0.85}
                      onPress={() => openLessonItem(v)}
                      style={styles.continueCard}
                    >
                      <View style={styles.continuePosterWrap}>
                        <Image
                          source={getPosterSource(v)}
                          onError={() =>
                            setFailedThumbIds((prev) => ({ ...prev, [v.id]: true }))
                          }
                          style={StyleSheet.absoluteFill}
                          resizeMode="cover"
                        />
                        <View style={styles.posterPlayOverlay}>
                          <View style={styles.playRedCircle}>
                            <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                          </View>
                        </View>
                        <View style={[styles.ytChip, isRtl ? { right: 8 } : { left: 8 }, rtlRow(isRtl)]}>
                          <Play size={11} color="#FF4E45" />
                          <Text style={styles.ytChipText}>YouTube</Text>
                        </View>
                        <View style={[styles.durPill, isRtl ? { left: 8 } : { right: 8 }]}>
                          <Text style={styles.durPillText}>{leftLabel}</Text>
                        </View>
                        <View style={styles.progressTrack}>
                          <View style={[styles.progressFill, { width: `${pct}%` }]} />
                        </View>
                      </View>
                      <Text style={[styles.continueTitle, rtlText(isRtl)]} numberOfLines={2}>
                        {isRtl ? v.titleAr : v.titleEn}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          {/* Quick reels */}
          <View style={[styles.rowBetween, rtlRow(isRtl)]}>
            <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
              {isRtl ? 'ريلز سريعة' : 'Quick reels'}
            </Text>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.75}
              onPress={() => setReelsOpenIndex(0)}
            >
              <Text style={styles.linkText}>{isRtl ? 'شاهد الكل' : 'Watch all'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.mutedHint, rtlText(isRtl)]}>
            {isRtl
              ? 'فيديوهات رأسية أقل من دقيقة. اسحب لأعلى للتالي.'
              : 'Vertical videos under a minute. Swipe up for the next one.'}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.hScrollContent, rtlRow(isRtl)]}
          >
            {reelsList.map((r, i) => {
              const isDone = completedIds.includes(r.id);
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={`reel-${r.id}`}
                  activeOpacity={0.85}
                  onPress={() => setReelsOpenIndex(i)}
                  style={styles.reelCard}
                >
                  <Image
                    source={getPosterSource(r)}
                    onError={() =>
                      setFailedThumbIds((prev) => ({ ...prev, [r.id]: true }))
                    }
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                  />
                  <View style={styles.reelGradientOverlay} />
                  <View style={styles.posterPlayOverlay}>
                    <View style={styles.playRedCircleSm}>
                      <Play size={14} color="#FFFFFF" fill="#FFFFFF" />
                    </View>
                  </View>
                  <View style={[styles.reelDurPill, isRtl ? { right: 8 } : { left: 8 }, rtlRow(isRtl)]}>
                    <Play size={11} color="#FF4E45" />
                    <Text style={styles.reelDurText}>{formatMmSs(r.durationSec)}</Text>
                  </View>
                  {isDone && (
                    <View style={[styles.reelDoneBadge, isRtl ? { left: 8 } : { right: 8 }]}>
                      <Check size={12} color="#FFFFFF" strokeWidth={2.8} />
                    </View>
                  )}
                  <Text style={[styles.reelTitle, rtlText(isRtl)]} numberOfLines={3}>
                    {isRtl ? r.titleAr : r.titleEn}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* All videos */}
          <Text style={[styles.sectionTitle, rtlText(isRtl), { marginTop: 6 }]}>
            {isRtl ? 'كل الفيديوهات' : 'All videos'}
          </Text>

          <View style={[styles.chipsWrap, rtlRow(isRtl)]}>
            {VCATS.filter(
              (c) => c.id === 'all' || THEORETICAL_LESSONS.some((v) => v.category === c.id)
            ).map((c) => {
              const on = vcat === c.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={c.id}
                  activeOpacity={0.8}
                  onPress={() => setVcat(c.id)}
                  style={[styles.filterPill, on && styles.filterPillActive]}
                >
                  <Text style={[styles.filterPillText, on && styles.filterPillTextActive]}>
                    {isRtl ? c.ar : c.en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.listGap}>
            {filteredVideos.map((v) => {
              const isDone = completedIds.includes(v.id);
              const prog = videoProgress[v.id] || 0;
              const pct = isDone && !prog ? 100 : Math.round((prog / v.durationSec) * 100);
              const catInfo = VCATS.find((c) => c.id === v.category);
              const meta = isRtl
                ? `${v.isReelShort ? 'ريل' : 'درس'} · ${catInfo?.ar || ''}`
                : `${v.isReelShort ? 'Reel' : 'Lesson'} · ${catInfo?.en || ''}`;
              const badgeText = isDone
                ? isRtl
                  ? 'تمت المشاهدة'
                  : 'Watched'
                : prog > 0
                ? isRtl
                  ? 'قيد المشاهدة'
                  : 'In progress'
                : isRtl
                ? 'جديد'
                : 'New';

              return (
                <TouchableOpacity accessibilityRole="button"
                  key={v.id}
                  activeOpacity={0.85}
                  onPress={() => openLessonItem(v)}
                  style={[styles.videoListCard, rtlRow(isRtl)]}
                >
                  <View style={styles.videoThumbBox}>
                    <Image
                      source={getPosterSource(v)}
                      onError={() =>
                        setFailedThumbIds((prev) => ({ ...prev, [v.id]: true }))
                      }
                      style={StyleSheet.absoluteFill}
                      resizeMode="cover"
                    />
                    <View style={styles.posterPlayOverlay}>
                      <View style={styles.playRedCircleXs}>
                        <Play size={13} color="#FFFFFF" fill="#FFFFFF" />
                      </View>
                    </View>
                    <View style={[styles.thumbDurPill, rtlRow(isRtl)]}>
                      {v.isReelShort ? (
                        <Smartphone size={11} color="#FFFFFF" />
                      ) : (
                        <Play size={11} color="#FF4E45" />
                      )}
                      <Text style={styles.thumbDurText}>{formatMmSs(v.durationSec)}</Text>
                    </View>
                    <View style={styles.progressTrackSm}>
                      <View style={[styles.progressFill, { width: `${pct}%` }]} />
                    </View>
                  </View>

                  <View style={styles.videoMetaCol}>
                    <Text style={[styles.videoCardTitle, rtlText(isRtl)]} numberOfLines={2}>
                      {isRtl ? v.titleAr : v.titleEn}
                    </Text>
                    <View style={[styles.videoSubRow, rtlRow(isRtl)]}>
                      <Text style={[styles.videoCatMeta, rtlText(isRtl)]}>{meta}</Text>
                      <View
                        style={[
                          styles.statusTag,
                          isDone
                            ? { backgroundColor: DREVO_COLORS.emeraldSoft }
                            : prog > 0
                            ? { backgroundColor: DREVO_COLORS.amberSoft }
                            : { backgroundColor: DREVO_COLORS.cobaltSoft },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            isDone
                              ? { color: DREVO_COLORS.emerald }
                              : prog > 0
                              ? { color: DREVO_COLORS.amberIcon }
                              : { color: DREVO_COLORS.cobalt },
                          ]}
                        >
                          {badgeText}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* SEGMENT 2: SIGNS */}
      {activeSegment === 'signs' && (
        <View style={styles.sectionBody}>
          <View style={[styles.chipsWrap, rtlRow(isRtl)]}>
            {SIGN_CATS.map((c) => {
              const on = signCat === c.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={c.id}
                  activeOpacity={0.8}
                  onPress={() => setSignCat(c.id)}
                  style={[styles.filterPill, on && styles.filterPillActive]}
                >
                  <Text style={[styles.filterPillText, on && styles.filterPillTextActive]}>
                    {isRtl ? c.ar : c.en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.signsGrid, rtlRow(isRtl)]}>
            {filteredSigns.map((sign) => (
              <TouchableOpacity accessibilityRole="button"
                key={sign.signCode}
                activeOpacity={0.85}
                onPress={() => setSelectedSign(sign)}
                style={styles.signGridCard}
              >
                <TrafficSignGraphic
                  signCode={sign.signCode}
                  size="sm"
                  alt={isRtl ? sign.titleAr : sign.titleEn}
                />
                <Text style={styles.signGridLabel} numberOfLines={2}>
                  {isRtl ? sign.titleAr : sign.titleEn}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={startSignQuiz}
            style={styles.startSignQuizBtn}
          >
            <Text style={styles.startSignQuizText}>
              {isRtl ? 'ابدأ اختبار الإشارات' : 'Start sign quiz'}
            </Text>
          </TouchableOpacity>

          <View style={styles.guidelinesBlock}>
            <View style={[styles.guidelinesHead, rtlRow(isRtl)]}>
              <ShieldCheck size={17} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.guidelinesTitle, rtlText(isRtl)]}>
                {isRtl
                  ? 'إرشادات وقواعد المرور الرسمية (قانون ٦٦)'
                  : 'Official Egyptian Moroor Guidelines (Law No. 66)'}
              </Text>
            </View>
            {MOROOR_OFFICIAL_GUIDELINES.map((g) => (
              <View key={g.id} style={styles.guidelineCard}>
                <View style={[styles.rowBetween, rtlRow(isRtl)]}>
                  <Text style={[styles.guidelineHeading, rtlText(isRtl)]}>
                    {isRtl ? g.titleAr : g.titleEn}
                  </Text>
                  <View style={styles.guidelineTag}>
                    <Text style={styles.guidelineTagText}>{isRtl ? g.tagAr : g.tagEn}</Text>
                  </View>
                </View>
                <Text style={[styles.guidelineSummary, rtlText(isRtl)]}>
                  {isRtl ? g.summaryAr : g.summaryEn}
                </Text>
                <Text style={[styles.guidelineHighlight, rtlText(isRtl)]}>
                  {isRtl ? g.highlightAr : g.highlightEn}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* SEGMENT 3: EXAMS */}
      {activeSegment === 'exams' && (
        <View style={styles.sectionBody}>
          <Text style={[styles.examsIntro, rtlText(isRtl)]}>
            {isRtl
              ? 'اختبارات تدريبية على نظام امتحان المرور النظري من بنك الأسئلة.'
              : 'Practice tests in the style of the Moroor theory exam, from the app question bank.'}
          </Text>

          {THEORETICAL_EXAMS.map((exam) => {
            const best = bestScores[exam.id];
            const passed = best != null && best >= exam.passPercent;
            const badgeText =
              best == null
                ? isRtl
                  ? 'لم يُجرَب'
                  : 'Not taken'
                : isRtl
                ? `أفضل نتيجة ${best}%`
                : `Best ${best}%`;

            return (
              <TouchableOpacity accessibilityRole="button"
                key={exam.id}
                activeOpacity={0.85}
                onPress={() => startExamQuiz(exam)}
                style={[styles.examCard, rtlRow(isRtl)]}
              >
                <View style={styles.examInfoCol}>
                  <Text style={[styles.examTitle, rtlText(isRtl)]}>
                    {isRtl ? exam.titleAr : exam.titleEn}
                  </Text>
                  <Text style={[styles.examMeta, rtlText(isRtl)]}>
                    {isRtl
                      ? `${exam.questions.length} أسئلة · حوالي ${exam.estimatedMinutes} د · النجاح ${exam.passPercent}%`
                      : `${exam.questions.length} questions · about ${exam.estimatedMinutes} min · pass mark ${exam.passPercent}%`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusTag,
                    best == null
                      ? { backgroundColor: DREVO_COLORS.surfaceMuted }
                      : passed
                      ? { backgroundColor: DREVO_COLORS.emeraldSoft }
                      : { backgroundColor: DREVO_COLORS.amberSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusTagText,
                      best == null
                        ? { color: DREVO_COLORS.inkSecondary }
                        : passed
                        ? { color: DREVO_COLORS.emerald }
                        : { color: DREVO_COLORS.amberDark },
                    ]}
                  >
                    {badgeText}
                  </Text>
                </View>
                <ChevronRight
                  size={18}
                  color={DREVO_COLORS.inkMuted}
                  style={rtlFlip(isRtl)}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* SIGN DETAIL MODAL */}
      <DrevoModal
        visible={Boolean(selectedSign)}
        onClose={() => setSelectedSign(null)}
        title={selectedSign ? (isRtl ? selectedSign.titleAr : selectedSign.titleEn) : ''}
        isRtl={isRtl}
      >
        {selectedSign && (
          <View style={styles.signModalBody}>
            <View style={styles.signModalArt}>
              <TrafficSignGraphic
                signCode={selectedSign.signCode}
                size="lg"
                alt={isRtl ? selectedSign.titleAr : selectedSign.titleEn}
              />
            </View>
            <View style={styles.signModalSection}>
              <Text style={[styles.signModalLabel, rtlText(isRtl)]}>
                {isRtl ? 'المعنى' : 'Meaning'}
              </Text>
              <Text style={[styles.signModalDesc, rtlText(isRtl)]}>
                {isRtl ? selectedSign.meaningAr : selectedSign.meaningEn}
              </Text>
            </View>
            <View style={styles.signModalSection}>
              <Text style={[styles.signModalLabel, rtlText(isRtl)]}>
                {isRtl ? 'في اختبار المرور' : 'On the Moroor test'}
              </Text>
              <Text style={[styles.signModalDesc, rtlText(isRtl)]}>
                {isRtl ? selectedSign.moroorRuleAr : selectedSign.moroorRuleEn}
              </Text>
            </View>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={() => setSelectedSign(null)}
              style={styles.primaryFullBtn}
            >
              <Text style={styles.primaryFullBtnText}>{isRtl ? 'فهمت' : 'Got it'}</Text>
            </TouchableOpacity>
          </View>
        )}
      </DrevoModal>

      {/* INTERACTIVE VIDEO PLAYER MODAL */}
      <Modal
        visible={Boolean(playerLesson)}
        animationType="slide"
        onRequestClose={() => setPlayerLesson(null)}
      >
        {playerLesson && (
          <View style={styles.fullscreenModal}>
            <View
              style={[
                styles.fullscreenHeader,
                { paddingTop: getTopSafeOffset() + 8 },
                rtlRow(isRtl),
              ]}
            >
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.8}
                onPress={() => setPlayerLesson(null)}
                style={styles.backSquareBtn}
                accessibilityLabel={isRtl ? 'رجوع' : 'Back'}
              >
                <ArrowLeft size={20} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
              </TouchableOpacity>
              <View style={styles.fullscreenHeadText}>
                <Text style={[styles.fullscreenTitle, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? playerLesson.titleAr : playerLesson.titleEn}
                </Text>
                <Text style={[styles.fullscreenSub, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? playerLesson.levelAr : playerLesson.levelEn}
                </Text>
              </View>
            </View>

            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={styles.playerScrollContent}
              showsVerticalScrollIndicator={false}
            >
              <TheoryVideoStage
                lesson={playerLesson}
                isRtl={isRtl}
                selectedPartId={playerPartId || playerLesson.parts[0]?.id || ''}
                onSelectPart={(pid) => setPlayerPartId(pid)}
                onLessonWatchedComplete={(lid) => markVideoWatched(lid)}
              />

              <View style={styles.takeawayBox}>
                <Text style={[styles.takeawayTitle, rtlText(isRtl)]}>
                  {isRtl ? 'أهم نقطة في الدرس' : 'Key takeaway'}
                </Text>
                <Text style={[styles.takeawayBody, rtlText(isRtl)]}>
                  {isRtl ? playerLesson.keyTakeawayAr : playerLesson.keyTakeawayEn}
                </Text>
              </View>

              {playerLesson.quiz.length > 0 && (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => startLessonCheckQuiz(playerLesson)}
                  style={styles.primaryFullBtn}
                >
                  <Text style={styles.primaryFullBtnText}>
                    {isRtl
                      ? `اختبار الفهم · ${playerLesson.quiz.length} أسئلة`
                      : `Knowledge check · ${playerLesson.quiz.length} ${
                          playerLesson.quiz.length === 1 ? 'question' : 'questions'
                        }`}
                  </Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* VERTICAL REELS PLAYER MODAL */}
      <Modal
        visible={reelsOpenIndex !== null && Boolean(reelsList[reelsOpenIndex])}
        animationType="slide"
        onRequestClose={() => setReelsOpenIndex(null)}
      >
        {reelsOpenIndex !== null && reelsList[reelsOpenIndex] && (() => {
          const currentReel = reelsList[reelsOpenIndex];
          return (
            <View style={[styles.reelsModalBg, { paddingTop: getTopSafeOffset() + 12 }]}>
              <View style={[styles.reelsTopBar, rtlRow(isRtl)]}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => setReelsOpenIndex(null)}
                  style={styles.reelsBackBtn}
                  accessibilityLabel={isRtl ? 'إغلاق' : 'Close'}
                >
                  <ArrowLeft size={20} color="#FFFFFF" style={rtlFlip(isRtl)} />
                </TouchableOpacity>
                <View style={styles.reelsTitleCenter}>
                  <Text style={styles.reelsBadgeText}>
                    {isRtl ? 'ريل سريع تعليمي' : 'Quick Educational Reel'}
                  </Text>
                  <Text style={styles.reelsCounterText}>
                    {reelsOpenIndex + 1} / {reelsList.length}
                  </Text>
                </View>
                <View style={{ width: 44 }} />
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.reelsCenterScroll}
                showsVerticalScrollIndicator={false}
              >
                <TheoryVideoStage
                  lesson={currentReel}
                  isRtl={isRtl}
                  selectedPartId={currentReel.parts[0]?.id || ''}
                  onSelectPart={() => {}}
                  onLessonWatchedComplete={(lid) => markVideoWatched(lid)}
                  autoStart
                  variant="reel"
                />

                <View style={[styles.reelsNavRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.8}
                    disabled={reelsOpenIndex <= 0}
                    onPress={() => setReelsOpenIndex((i) => Math.max(0, (i ?? 0) - 1))}
                    style={[styles.reelsNavBtn, reelsOpenIndex <= 0 && { opacity: 0.35 }]}
                  >
                    <Text style={styles.reelsNavBtnText}>{isRtl ? 'السابق' : 'Previous'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.8}
                    disabled={reelsOpenIndex >= reelsList.length - 1}
                    onPress={() =>
                      setReelsOpenIndex((i) => Math.min(reelsList.length - 1, (i ?? 0) + 1))
                    }
                    style={[
                      styles.reelsNavBtn,
                      reelsOpenIndex >= reelsList.length - 1 && { opacity: 0.35 },
                    ]}
                  >
                    <Text style={styles.reelsNavBtnText}>{isRtl ? 'التالي' : 'Next reel'}</Text>
                  </TouchableOpacity>
                  {currentReel.quiz.length > 0 && (
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.85}
                      onPress={() => {
                        markVideoWatched(currentReel.id);
                        setReelsOpenIndex(null);
                        startLessonCheckQuiz(currentReel);
                      }}
                      style={[styles.reelsNavBtn, { backgroundColor: DREVO_COLORS.cobalt }]}
                    >
                      <Text style={styles.reelsNavBtnText}>
                        {isRtl ? 'اختبر نفسك' : 'Quick quiz'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>
            </View>
          );
        })()}
      </Modal>

      {/* QUIZ & RESULT MODAL */}
      <Modal
        visible={Boolean(activeQuiz)}
        animationType="slide"
        onRequestClose={() => setActiveQuiz(null)}
      >
        {activeQuiz && !activeQuiz.finished && (() => {
          const qi =
            activeQuiz.questions[Math.min(activeQuiz.idx, activeQuiz.questions.length - 1)];
          const pct = Math.round(
            ((activeQuiz.idx + (activeQuiz.checked ? 1 : 0)) /
              Math.max(1, activeQuiz.questions.length)) *
              100
          );
          const isRight = activeQuiz.checked && activeQuiz.pickId === qi.correctOptionId;
          const isWrong = activeQuiz.checked && activeQuiz.pickId !== qi.correctOptionId;

          return (
            <View style={styles.fullscreenModal}>
              <View
                style={[
                  styles.fullscreenHeader,
                  { paddingTop: getTopSafeOffset() + 8 },
                  rtlRow(isRtl),
                ]}
              >
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => setActiveQuiz(null)}
                  style={styles.backSquareBtn}
                >
                  <ArrowLeft size={20} color={DREVO_COLORS.ink} style={rtlFlip(isRtl)} />
                </TouchableOpacity>
                <View style={styles.fullscreenHeadText}>
                  <Text style={[styles.fullscreenTitle, rtlText(isRtl)]} numberOfLines={1}>
                    {isRtl ? activeQuiz.titleAr : activeQuiz.titleEn}
                  </Text>
                  <Text style={[styles.fullscreenSub, rtlText(isRtl)]}>
                    {isRtl
                      ? `سؤال ${activeQuiz.idx + 1} من ${activeQuiz.questions.length}`
                      : `Question ${activeQuiz.idx + 1} of ${activeQuiz.questions.length}`}
                  </Text>
                </View>
              </View>

              <View style={styles.quizProgressOuter}>
                <View style={styles.quizProgressTrack}>
                  <View style={[styles.quizProgressFill, { width: `${pct}%` }]} />
                </View>
              </View>

              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.quizBodyScroll}
                showsVerticalScrollIndicator={false}
              >
                {qi.signCode && (
                  <View style={styles.signModalArt}>
                    <TrafficSignGraphic signCode={qi.signCode} size="lg" alt="Traffic sign" />
                  </View>
                )}

                <Text style={[styles.quizQuestionText, rtlText(isRtl)]}>
                  {isRtl ? qi.questionAr : qi.questionEn}
                </Text>

                <View style={styles.quizOptionsCol}>
                  {qi.options.map((opt, oIdx) => {
                    const sel = activeQuiz.pickId === opt.id;
                    const good = activeQuiz.checked && opt.id === qi.correctOptionId;
                    const bad = activeQuiz.checked && sel && opt.id !== qi.correctOptionId;
                    const markText = good ? '✓' : bad ? '✕' : 'ABC'[oIdx] || String(oIdx + 1);

                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={opt.id}
                        activeOpacity={0.85}
                        disabled={activeQuiz.checked}
                        onPress={() => setActiveQuiz({ ...activeQuiz, pickId: opt.id })}
                        style={[
                          styles.quizOptionCard,
                          rtlRow(isRtl),
                          good
                            ? { backgroundColor: DREVO_COLORS.emeraldSoft, borderColor: DREVO_COLORS.emerald }
                            : bad
                            ? { backgroundColor: DREVO_COLORS.crimsonSoft, borderColor: DREVO_COLORS.crimson }
                            : sel
                            ? { backgroundColor: DREVO_COLORS.cobaltSoft, borderColor: DREVO_COLORS.cobalt }
                            : null,
                        ]}
                      >
                        <View
                          style={[
                            styles.quizMarkCircle,
                            good
                              ? { backgroundColor: DREVO_COLORS.emerald }
                              : bad
                              ? { backgroundColor: DREVO_COLORS.crimson }
                              : sel
                              ? { backgroundColor: DREVO_COLORS.cobalt }
                              : { backgroundColor: DREVO_COLORS.surfaceMuted },
                          ]}
                        >
                          <Text
                            style={[
                              styles.quizMarkText,
                              (good || bad || sel) && { color: '#FFFFFF' },
                            ]}
                          >
                            {markText}
                          </Text>
                        </View>
                        <Text style={[styles.quizOptionLabel, rtlText(isRtl)]}>
                          {isRtl ? opt.ar : opt.en}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {isRight && (
                  <View style={[styles.quizFeedbackBox, rtlRow(isRtl), { backgroundColor: DREVO_COLORS.emeraldSoft }]}>
                    <Check size={18} color={DREVO_COLORS.emerald} />
                    <Text style={[styles.quizFeedbackText, rtlText(isRtl)]}>
                      <Text style={{ fontWeight: '800' }}>{isRtl ? 'إجابة صحيحة. ' : 'Correct. '}</Text>
                      {isRtl ? qi.explanationAr : qi.explanationEn}
                    </Text>
                  </View>
                )}

                {isWrong && (
                  <View style={[styles.quizFeedbackBox, rtlRow(isRtl), { backgroundColor: DREVO_COLORS.crimsonSoft }]}>
                    <AlertTriangle size={18} color={DREVO_COLORS.crimson} />
                    <Text style={[styles.quizFeedbackText, rtlText(isRtl), { color: '#5E130C' }]}>
                      <Text style={{ fontWeight: '800' }}>{isRtl ? 'ليست دقيقة. ' : 'Not quite. '}</Text>
                      {isRtl ? qi.explanationAr : qi.explanationEn}
                    </Text>
                  </View>
                )}
              </ScrollView>

              <View style={styles.quizFooterBar}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  disabled={!activeQuiz.pickId}
                  onPress={handleQuizAdvance}
                  style={[styles.primaryFullBtn, !activeQuiz.pickId && { opacity: 0.45 }]}
                >
                  <Text style={styles.primaryFullBtnText}>
                    {!activeQuiz.checked
                      ? isRtl
                        ? 'تحقق من الإجابة'
                        : 'Check answer'
                      : activeQuiz.idx >= activeQuiz.questions.length - 1
                      ? isRtl
                        ? 'عرض النتيجة'
                        : 'See result'
                      : isRtl
                      ? 'السؤال التالي'
                      : 'Next question'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}

        {activeQuiz && activeQuiz.finished && (() => {
          const correctCount = activeQuiz.answers.filter(
            (ans, i) => activeQuiz.questions[i] && ans === activeQuiz.questions[i].correctOptionId
          ).length;
          const score = activeQuiz.questions.length
            ? Math.round((correctCount / activeQuiz.questions.length) * 100)
            : 0;
          const passed = score >= activeQuiz.passMark;

          return (
            <View style={[styles.fullscreenModal, { paddingTop: getTopSafeOffset() + 16 }]}>
              <ScrollView
                style={{ flex: 1 }}
                contentContainerStyle={styles.quizResultScroll}
                showsVerticalScrollIndicator={false}
              >
                <View
                  style={[
                    styles.scoreBubble,
                    passed
                      ? { backgroundColor: DREVO_COLORS.emeraldSoft }
                      : { backgroundColor: DREVO_COLORS.amberSoft },
                  ]}
                >
                  <Text
                    style={[
                      styles.scoreBubbleText,
                      passed ? { color: DREVO_COLORS.emerald } : { color: DREVO_COLORS.amberDark },
                    ]}
                  >
                    {score}%
                  </Text>
                </View>

                <Text style={styles.resultHeadline}>
                  {passed
                    ? isRtl
                      ? 'أحسنت! نجحت'
                      : 'You passed'
                    : isRtl
                    ? 'واصل التدريب'
                    : 'Keep practising'}
                </Text>

                <Text style={styles.resultSub}>
                  {isRtl
                    ? `أجبت على ${correctCount} من ${activeQuiz.questions.length} بشكل صحيح. ${
                        passed
                          ? 'أداء ممتاز، جرب اختباراً آخر.'
                          : `درجة النجاح ${activeQuiz.passMark}%. راجع الإجابات وجرب مرة أخرى.`
                      }`
                    : `${correctCount} of ${activeQuiz.questions.length} correct. ${
                        passed
                          ? 'Nice work. Try another set to stay sharp.'
                          : `The pass mark is ${activeQuiz.passMark}%. Review the answers below and try again.`
                      }`}
                </Text>

                <Text style={[styles.answersHeader, rtlText(isRtl)]}>
                  {isRtl ? 'إجاباتك' : 'Your answers'}
                </Text>

                <View style={styles.answersCard}>
                  {activeQuiz.questions.map((q, i) => {
                    const isCorrect = activeQuiz.answers[i] === q.correctOptionId;
                    const rightOpt = q.options.find((o) => o.id === q.correctOptionId);
                    return (
                      <View
                        key={q.id}
                        style={[
                          styles.answerRow,
                          rtlRow(isRtl),
                          i < activeQuiz.questions.length - 1 && styles.answerRowBorder,
                        ]}
                      >
                        <View
                          style={[
                            styles.answerMark,
                            { backgroundColor: isCorrect ? DREVO_COLORS.emerald : DREVO_COLORS.crimson },
                          ]}
                        >
                          <Text style={styles.answerMarkText}>{isCorrect ? '✓' : '✕'}</Text>
                        </View>
                        <View style={styles.answerBody}>
                          <Text style={[styles.answerQText, rtlText(isRtl)]}>
                            {isRtl ? q.questionAr : q.questionEn}
                          </Text>
                          <Text style={[styles.answerRightText, rtlText(isRtl)]}>
                            {isRtl ? 'الإجابة: ' : 'Answer: '}
                            {isRtl ? rightOpt?.ar : rightOpt?.en}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>

              <View style={styles.quizFooterBar}>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() =>
                    setActiveQuiz({
                      ...activeQuiz,
                      idx: 0,
                      pickId: null,
                      checked: false,
                      answers: [],
                      finished: false,
                    })
                  }
                  style={styles.primaryFullBtn}
                >
                  <Text style={styles.primaryFullBtnText}>
                    {isRtl ? 'حاول مرة أخرى' : 'Try again'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setActiveQuiz(null)}
                  style={styles.outlineFullBtn}
                >
                  <Text style={styles.outlineFullBtnText}>
                    {isRtl ? 'العودة إلى تعلّم' : 'Back to Learn'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })()}
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  segmentOuter: {
    paddingHorizontal: 20,
  },
  segmentBar: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  segmentTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  sectionBody: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 12,
  },
  blockGap: {
    gap: 10,
  },
  rowBetween: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  mutedHint: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: -6,
  },
  hScrollContent: {
    gap: 12,
    paddingBottom: 4,
  },
  continueCard: {
    width: 236,
    gap: 8,
  },
  continuePosterWrap: {
    width: 236,
    height: 133,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: DREVO_COLORS.ink,
    position: 'relative',
  },
  posterPlayOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playRedCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,0,0,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playRedCircleSm: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,0,0,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playRedCircleXs: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,0,0,0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ytChip: {
    position: 'absolute',
    top: 8,
    height: 20,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(10,18,48,0.8)',
    alignItems: 'center',
    gap: 4,
  },
  ytChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  durPill: {
    position: 'absolute',
    bottom: 10,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: 'rgba(10,18,48,0.8)',
    justifyContent: 'center',
  },
  durPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressTrackSm: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  progressFill: {
    height: '100%',
    backgroundColor: DREVO_COLORS.amber,
  },
  continueTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  reelCard: {
    width: 124,
    height: 208,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: DREVO_COLORS.ink,
    position: 'relative',
  },
  reelGradientOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10,18,48,0.38)',
  },
  reelDurPill: {
    position: 'absolute',
    top: 8,
    height: 22,
    paddingHorizontal: 8,
    borderRadius: 11,
    backgroundColor: 'rgba(10,18,48,0.75)',
    alignItems: 'center',
    gap: 4,
  },
  reelDurText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  reelDoneBadge: {
    position: 'absolute',
    top: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelTitle: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '700',
  },
  chipsWrap: {
    flexWrap: 'wrap',
    gap: 8,
  },
  filterPill: {
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  filterPillTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  listGap: {
    gap: 10,
  },
  videoListCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    padding: 10,
    gap: 12,
    alignItems: 'center',
  },
  videoThumbBox: {
    width: 124,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: DREVO_COLORS.ink,
    position: 'relative',
  },
  thumbDurPill: {
    position: 'absolute',
    right: 6,
    bottom: 6,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(10,18,48,0.8)',
    alignItems: 'center',
    gap: 3,
  },
  thumbDurText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  videoMetaCol: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  videoCardTitle: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  videoSubRow: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  videoCatMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  statusTag: {
    height: 25,
    paddingHorizontal: 10,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  signsGrid: {
    flexWrap: 'wrap',
    gap: 10,
  },
  signGridCard: {
    width: '31%',
    minHeight: 124,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  signGridLabel: {
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  startSignQuizBtn: {
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startSignQuizText: {
    fontSize: 16,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  guidelinesBlock: {
    paddingTop: 6,
    gap: 10,
  },
  guidelinesHead: {
    alignItems: 'center',
    gap: 6,
  },
  guidelinesTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  guidelineCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },
  guidelineHeading: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  guidelineTag: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  guidelineTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  guidelineSummary: {
    fontSize: 13,
    lineHeight: 19,
    color: DREVO_COLORS.inkSecondary,
  },
  guidelineHighlight: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
    color: DREVO_COLORS.emerald,
  },
  examsIntro: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  examCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  examInfoCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  examTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  examMeta: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  signModalBody: {
    gap: 14,
  },
  signModalArt: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  signModalSection: {
    gap: 4,
  },
  signModalLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  signModalDesc: {
    fontSize: 14,
    lineHeight: 21,
    color: DREVO_COLORS.inkSecondary,
  },
  primaryFullBtn: {
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryFullBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  outlineFullBtn: {
    width: '100%',
    height: 52,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineFullBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  fullscreenModal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  fullscreenHeader: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  backSquareBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenHeadText: {
    flex: 1,
    minWidth: 0,
  },
  fullscreenTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  fullscreenSub: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  playerScrollContent: {
    padding: 20,
    gap: 16,
    paddingBottom: 36,
  },
  takeawayBox: {
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    padding: 16,
    gap: 6,
  },
  takeawayTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  takeawayBody: {
    fontSize: 14,
    lineHeight: 20,
    color: DREVO_COLORS.inkSecondary,
  },
  reelsModalBg: {
    flex: 1,
    backgroundColor: DREVO_COLORS.reelsBg,
    paddingHorizontal: 18,
  },
  reelsTopBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  reelsBackBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelsTitleCenter: {
    alignItems: 'center',
  },
  reelsBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9DB7FF',
  },
  reelsCounterText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  reelsCenterScroll: {
    gap: 16,
    paddingBottom: 32,
  },
  reelsNavRow: {
    gap: 8,
  },
  reelsNavBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelsNavBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  quizProgressOuter: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  quizProgressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    overflow: 'hidden',
  },
  quizProgressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  quizBodyScroll: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 16,
  },
  quizQuestionText: {
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  quizOptionsCol: {
    gap: 10,
  },
  quizOptionCard: {
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 12,
  },
  quizMarkCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quizMarkText: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.inkSecondary,
  },
  quizOptionLabel: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  quizFeedbackBox: {
    padding: 14,
    borderRadius: 16,
    alignItems: 'flex-start',
    gap: 10,
  },
  quizFeedbackText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    color: DREVO_COLORS.ink,
  },
  quizFooterBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    gap: 10,
  },
  quizResultScroll: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    alignItems: 'center',
    gap: 14,
  },
  scoreBubble: {
    width: 128,
    height: 128,
    borderRadius: 64,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  scoreBubbleText: {
    fontSize: 38,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  resultHeadline: {
    fontSize: 28,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  resultSub: {
    fontSize: 15,
    lineHeight: 22,
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  answersHeader: {
    alignSelf: 'stretch',
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    marginTop: 8,
  },
  answersCard: {
    alignSelf: 'stretch',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: 20,
    paddingHorizontal: 14,
  },
  answerRow: {
    paddingVertical: 12,
    gap: 12,
    alignItems: 'flex-start',
  },
  answerRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  answerMark: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  answerMarkText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  answerBody: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  answerQText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  answerRightText: {
    fontSize: 13,
    lineHeight: 18,
    color: DREVO_COLORS.inkMuted,
  },
});
