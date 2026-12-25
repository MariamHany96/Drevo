import React, { useEffect, useMemo, useState } from 'react';
import {
  THEORETICAL_LESSONS,
  THEORETICAL_EXAMS,
  MOROOR_SIGN_GUIDE_LIST,
  MOROOR_OFFICIAL_GUIDELINES,
  type TheoreticalLesson,
  type TheoreticalExam,
  type TheoryQuizQuestion,
  type MoroorSignGuideItem,
  type TheoryCategoryId,
} from '@core/data/theoreticalLessons';
import { storageGet, storageSet, triggerHaptic } from '@platform/nativeBridge';
import { TheoryVideoStage } from './TheoryVideoStage';
import { TrafficSignGraphic } from './TrafficSignGraphic';
import { getYouTubeThumbnailUrl } from '@shared/ui';
import posterEngine from '@assets/drevo/poster-engine.jpg';
import posterFaults from '@assets/drevo/poster-faults.jpg';
import posterBrakes from '@assets/drevo/poster-brakes.jpg';
import posterMoroor from '@assets/drevo/poster-moroor.jpg';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  Play,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import type { LearnSegment } from '@navigation/MobileNavigationContext';

const POSTER_BY_KEY: Record<string, string> = {
  engine: posterEngine,
  faults: posterFaults,
  brakes: posterBrakes,
  moroor: posterMoroor,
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
  const [signCat, setSignCat] = useState<'all' | 'prohibitory' | 'warning' | 'mandatory' | 'priority' | 'guide'>('all');

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [videoProgress, setVideoProgress] = useState<Record<string, number>>({});
  const [bestScores, setBestScores] = useState<Record<string, number>>({});

  // Active overlays matching prototype scr.video, scr.reels, shf.sign, scr.quiz, scr.quizResult
  const [playerLesson, setPlayerLesson] = useState<TheoreticalLesson | null>(null);
  const [playerPartId, setPlayerPartId] = useState<string>('');
  const [reelsOpenIndex, setReelsOpenIndex] = useState<number | null>(null);
  const [, setReelsPlaying] = useState<boolean>(true);
  const [selectedSign, setSelectedSign] = useState<MoroorSignGuideItem | null>(null);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuizState | null>(null);

  useEffect(() => {
    storageGet('drivemate_completed_theory').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedIds(parsed);
      } catch {
        // ignore invalid json
      }
    });
    storageGet('drivemate_theory_progress').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setVideoProgress(parsed);
      } catch {
        // ignore invalid json
      }
    });
    storageGet('drivemate_theory_exam_scores').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setBestScores(parsed);
      } catch {
        // ignore invalid json
      }
    });
  }, []);

  // Direct open if navigated from Home video card
  useEffect(() => {
    if (!initialLessonId) return;
    const match = THEORETICAL_LESSONS.find((l) => l.id === initialLessonId);
    if (match) {
      if (match.isReelShort) {
        const reels = THEORETICAL_LESSONS.filter((l) => l.isReelShort);
        const idx = reels.findIndex((r) => r.id === match.id);
        setReelsOpenIndex(Math.max(0, idx));
        setReelsPlaying(true);
      } else {
        setPlayerLesson(match);
        setPlayerPartId(match.parts[0]?.id || '');
      }
    }
    onConsumeInitialLesson?.();
  }, [initialLessonId, onConsumeInitialLesson]);

  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  const markVideoWatched = (lessonId: string) => {
    setCompletedIds((prev) => {
      if (prev.includes(lessonId)) return prev;
      const next = [...prev, lessonId];
      storageSet('drivemate_completed_theory', JSON.stringify(next));
      return next;
    });
  };

  const getFallbackPoster = (lesson: TheoreticalLesson) =>
    (lesson.posterKey && POSTER_BY_KEY[lesson.posterKey]) || posterEngine;

  const getPoster = (lesson: TheoreticalLesson) => {
    if (!failedThumbIds[lesson.id]) {
      const targetUrl = isRtl ? lesson.videoUrlAr || lesson.videoUrl : lesson.videoUrl;
      const ytThumb = getYouTubeThumbnailUrl(targetUrl) || lesson.posterUrl;
      if (ytThumb) return ytThumb;
    }
    return getFallbackPoster(lesson);
  };

  const continueWatchingList = useMemo(
    () =>
      THEORETICAL_LESSONS.filter(
        (v) => !v.isReelShort && (videoProgress[v.id] || 0) > 0 && !completedIds.includes(v.id)
      ),
    [videoProgress, completedIds]
  );

  const reelsList = useMemo(
    () => THEORETICAL_LESSONS.filter((v) => v.isReelShort),
    []
  );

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
      setReelsPlaying(true);
      return;
    }
    setPlayerLesson(lesson);
    setPlayerPartId(lesson.parts[0]?.id || '');
    setVideoProgress((prev) => {
      const next = {
        ...prev,
        [lesson.id]: prev[lesson.id] || Math.max(8, Math.round(lesson.durationSec * 0.3)),
      };
      storageSet('drivemate_theory_progress', JSON.stringify(next));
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
          storageSet('drivemate_theory_exam_scores', JSON.stringify(next));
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
    <div data-testid="prototype-learn-screen" className="space-y-4">
      {/* Prototype Segmented Control: Videos | Signs | Exams */}
      <div className="px-5 max-w-lg mx-auto w-full">
        <div className="flex p-1 rounded-[16px] bg-[#E9ECF3] gap-1">
          {(
            [
              { id: 'videos' as const, en: 'Videos', ar: 'فيديوهات', testId: 'theory-tab-videos' },
              { id: 'signs' as const, en: 'Signs', ar: 'الإشارات', testId: 'theory-tab-signs' },
              { id: 'exams' as const, en: 'Exams', ar: 'الاختبارات', testId: 'theory-tab-exams' },
            ] as const
          ).map((seg) => {
            const on = activeSegment === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                data-testid={seg.testId}
                aria-pressed={on}
                onClick={() => {
                  triggerHaptic('light');
                  onSegmentChange(seg.id);
                }}
                className={`flex-1 h-[44px] rounded-[12px] border text-[14px] font-bold cursor-pointer transition-all ${
                  on
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                    : 'bg-transparent border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                {isRtl ? seg.ar : seg.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          SEGMENT 1: VIDEOS (Continue watching + Quick reels + All videos)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeSegment === 'videos' && (
        <div className="px-5 pb-6 max-w-lg mx-auto w-full flex flex-col gap-3">
          {/* Continue watching */}
          {continueWatchingList.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-3 mt-1">
                <h2 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
                  {isRtl ? 'كمّل المشاهدة' : 'Continue watching'}
                </h2>
              </div>
              <div className="flex gap-3 overflow-x-auto -mx-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {continueWatchingList.map((v) => {
                  const prog = videoProgress[v.id] || 0;
                  const pct = Math.min(100, Math.round((prog / v.durationSec) * 100));
                  const leftLabel = isRtl
                    ? `متبقي ${formatMmSs(v.durationSec - prog)}`
                    : `${formatMmSs(v.durationSec - prog)} left`;
                  return (
                    <button
                      key={`cont-${v.id}`}
                      type="button"
                      onClick={() => openLessonItem(v)}
                      className="shrink-0 w-[236px] border-0 p-0 bg-transparent cursor-pointer text-start flex flex-col gap-2 yd-press"
                    >
                      <span className="relative block w-[236px] h-[133px] rounded-[16px] overflow-hidden bg-[#0A1230]">
                        <img
                          src={getPoster(v)}
                          alt={isRtl ? v.titleAr : v.titleEn}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedThumbIds((prev) => ({ ...prev, [v.id]: true }))}
                          className="w-full h-full object-cover block"
                        />
                        <span className="absolute inset-0 bg-[#0A1230]/20 flex items-center justify-center pointer-events-none">
                          <span className="w-10 h-10 rounded-full bg-[#FF0000]/95 text-white shadow-md flex items-center justify-center">
                            <Play className="w-4 h-4 fill-white ms-0.5" />
                          </span>
                        </span>
                        <span
                          dir="ltr"
                          className="absolute top-2 start-2 h-[20px] px-2 rounded-[10px] bg-[#0A1230]/80 text-white text-[10px] font-bold flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 text-[#FF4E45]" />
                          <span>YouTube</span>
                        </span>
                        <span
                          dir="ltr"
                          className="absolute end-2 bottom-2.5 h-[22px] px-2 rounded-[11px] bg-[#0A1230]/80 text-white text-[12px] font-bold flex items-center tabular-nums"
                        >
                          {leftLabel}
                        </span>
                        <span className="absolute inset-x-0 bottom-0 h-1 bg-white/30">
                          <span
                            className="block h-1 bg-[#FFB547]"
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                      </span>
                      <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] line-clamp-2">
                        {isRtl ? v.titleAr : v.titleEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Quick reels */}
          <div className="flex items-center justify-between gap-3 mt-1">
            <h2 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
              {isRtl ? 'ريلز سريعة' : 'Quick reels'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setReelsOpenIndex(0);
                setReelsPlaying(true);
              }}
              className="h-11 px-0.5 border-0 bg-transparent text-[#0044FC] text-[14px] font-bold cursor-pointer whitespace-nowrap"
            >
              {isRtl ? 'شاهد الكل' : 'Watch all'}
            </button>
          </div>
          <p className="m-0 text-[13px] leading-[18px] font-medium text-[#5F6582] -mt-2">
            {isRtl
              ? 'فيديوهات رأسية أقل من دقيقة. اسحب لأعلى للتالي.'
              : 'Vertical videos under a minute. Swipe up for the next one.'}
          </p>

          <div className="flex gap-3 overflow-x-auto -mx-5 px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {reelsList.map((r, i) => {
              const isDone = completedIds.includes(r.id);
              return (
                <button
                  key={`reel-${r.id}`}
                  type="button"
                  onClick={() => {
                    setReelsOpenIndex(i);
                    setReelsPlaying(true);
                  }}
                  aria-label={isRtl ? r.titleAr : r.titleEn}
                  className="shrink-0 relative w-[124px] h-[208px] rounded-[18px] overflow-hidden border-0 p-0 bg-[#0A1230] cursor-pointer text-start yd-press"
                >
                  <img
                    src={getPoster(r)}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setFailedThumbIds((prev) => ({ ...prev, [r.id]: true }))}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <span
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(10,18,48,0.12) 35%, rgba(10,18,48,0.88) 100%)',
                    }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="w-9 h-9 rounded-full bg-[#FF0000]/90 text-white shadow-md flex items-center justify-center">
                      <Play className="w-4 h-4 fill-white ms-0.5" />
                    </span>
                  </span>
                  <span
                    dir="ltr"
                    className="absolute top-2 start-2 h-[22px] px-2 rounded-[11px] bg-[#0A1230]/75 text-white text-[11px] font-bold flex items-center gap-1 tabular-nums"
                  >
                    <Play className="w-[12px] h-[12px] text-[#FF4E45] shrink-0" />
                    <span>{formatMmSs(r.durationSec)}</span>
                  </span>
                  {isDone && (
                    <span className="absolute top-2 end-2 w-[22px] h-[22px] rounded-[11px] bg-[#0B7A4B] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                    </span>
                  )}
                  <span className="absolute left-2.5 right-2.5 bottom-2.5 text-white text-[13px] leading-[17px] font-bold line-clamp-3">
                    {isRtl ? r.titleAr : r.titleEn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* All videos */}
          <div className="flex items-center justify-between gap-3 mt-2">
            <h2 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
              {isRtl ? 'كل الفيديوهات' : 'All videos'}
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {VCATS.filter(
              (c) => c.id === 'all' || THEORETICAL_LESSONS.some((v) => v.category === c.id)
            ).map((c) => {
              const on = vcat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  data-testid={`theory-cat-${c.id}`}
                  aria-pressed={on}
                  onClick={() => setVcat(c.id)}
                  className={`h-[44px] px-4 rounded-[22px] text-[14px] font-bold border cursor-pointer yd-press transition-colors ${
                    on
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white text-[#0A1230] border-[#C9CEDB] hover:border-[#0044FC]/50 hover:bg-[#F6F7FA]'
                  }`}
                >
                  {isRtl ? c.ar : c.en}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3">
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
              const badgeCls = isDone
                ? 'bg-[#E6F5EC] text-[#0B7A4B]'
                : prog > 0
                ? 'bg-[#FFF4DC] text-[#8A5A00]'
                : 'bg-[#EBF0FF] text-[#0044FC]';

              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => openLessonItem(v)}
                  className="bg-white border border-[#E4E7EF] rounded-[20px] p-2.5 flex gap-3 text-start cursor-pointer w-full items-center yd-press hover:border-[#0044FC]/35 transition-colors"
                >
                  <span className="relative w-[128px] h-[72px] rounded-[12px] overflow-hidden bg-[#0A1230] shrink-0">
                    <img
                      src={getPoster(v)}
                      alt={isRtl ? v.titleAr : v.titleEn}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedThumbIds((prev) => ({ ...prev, [v.id]: true }))}
                      className="w-full h-full object-cover block"
                    />
                    <span className="absolute inset-0 bg-[#0A1230]/20 flex items-center justify-center pointer-events-none">
                      <span className="w-8 h-8 rounded-full bg-[#FF0000]/95 text-white shadow flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 fill-white ms-0.5" />
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="absolute end-1.5 bottom-2 h-5 px-1.5 rounded-[10px] bg-[#0A1230]/80 text-white text-[11px] font-bold flex items-center gap-0.5 tabular-nums"
                    >
                      {v.isReelShort ? (
                        <Smartphone className="w-3 h-3 shrink-0" />
                      ) : (
                        <Play className="w-3 h-3 text-[#FF4E45] shrink-0" />
                      )}
                      <span>{formatMmSs(v.durationSec)}</span>
                    </span>
                    <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/30">
                      <span
                        className="block h-[3px] bg-[#FFB547]"
                        style={{ width: `${pct}%` }}
                      />
                    </span>
                  </span>

                  <span className="flex-1 min-w-0 flex flex-col gap-1">
                    <span className="text-[15px] leading-[20px] font-bold text-[#0A1230] line-clamp-2">
                      {isRtl ? v.titleAr : v.titleEn}
                    </span>
                    <span className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                        {meta}
                      </span>
                      <span
                        className={`inline-flex items-center h-[26px] px-2.5 rounded-[13px] text-[12px] font-bold whitespace-nowrap ${badgeCls}`}
                      >
                        {badgeText}
                      </span>
                    </span>
                  </span>
                </button>
              );
            })}

            {filteredVideos.length === 0 && (
              <p className="m-0 text-[15px] leading-[22px] font-medium text-[#3D4466] text-center py-4">
                {isRtl ? 'لا توجد فيديوهات في هذا القسم بعد.' : 'No videos in this topic yet.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          SEGMENT 2: SIGNS (Category chips + 3-column grid + Start sign quiz)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeSegment === 'signs' && (
        <div className="px-5 pb-6 max-w-lg mx-auto w-full flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {SIGN_CATS.map((c) => {
              const on = signCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSignCat(c.id)}
                  className={`h-[44px] px-4 rounded-[22px] text-[14px] font-bold border cursor-pointer yd-press transition-colors ${
                    on
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-white text-[#0A1230] border-[#C9CEDB] hover:border-[#0044FC]/50 hover:bg-[#F6F7FA]'
                  }`}
                >
                  {isRtl ? c.ar : c.en}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {filteredSigns.map((sign) => (
              <button
                key={sign.signCode}
                type="button"
                onClick={() => setSelectedSign(sign)}
                className="bg-white border border-[#E4E7EF] rounded-[20px] py-3.5 px-2 flex flex-col items-center justify-center gap-2.5 cursor-pointer min-h-[132px] yd-press hover:border-[#0044FC]/40 transition-colors"
              >
                <div className="w-[60px] h-[60px] flex items-center justify-center">
                  <TrafficSignGraphic
                    signCode={sign.signCode}
                    size="sm"
                    alt={isRtl ? sign.titleAr : sign.titleEn}
                  />
                </div>
                <span className="text-[13px] leading-[16px] font-bold text-[#0A1230] text-center line-clamp-2">
                  {isRtl ? sign.titleAr : sign.titleEn}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={startSignQuiz}
            className="w-full h-[52px] rounded-[14px] px-5 text-[16px] font-bold cursor-pointer flex items-center justify-center gap-2 bg-[#EBF0FF] hover:bg-[#DCE4FF] text-[#0044FC] border border-[#EBF0FF] yd-press transition-colors"
          >
            {isRtl ? 'ابدأ اختبار الإشارات' : 'Start sign quiz'}
          </button>

          {/* Egyptian Moroor Official Road Guidelines */}
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-[16px] leading-[22px] font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span>
                  {isRtl
                    ? 'إرشادات وقواعد المرور الرسمية (قانون ٦٦)'
                    : 'Official Egyptian Moroor Guidelines (Law No. 66)'}
                </span>
              </h3>
            </div>
            <div className="flex flex-col gap-2.5">
              {MOROOR_OFFICIAL_GUIDELINES.map((g) => (
                <div
                  key={g.id}
                  className="bg-white border border-[#E4E7EF] rounded-[18px] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-extrabold text-[#0A1230]">
                      {isRtl ? g.titleAr : g.titleEn}
                    </span>
                    <span className="text-[11px] font-bold text-[#0044FC] bg-[#EBF0FF] px-2 py-0.5 rounded-lg shrink-0">
                      {isRtl ? g.tagAr : g.tagEn}
                    </span>
                  </div>
                  <p className="m-0 text-[13px] leading-[19px] font-medium text-[#3D4466]">
                    {isRtl ? g.summaryAr : g.summaryEn}
                  </p>
                  <p className="m-0 text-[12px] leading-[17px] font-semibold text-[#0B7A4B]">
                    {isRtl ? g.highlightAr : g.highlightEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          SEGMENT 3: EXAMS (Moroor practice tests list)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeSegment === 'exams' && (
        <div className="px-5 pb-6 max-w-lg mx-auto w-full flex flex-col gap-3">
          <p className="m-0 text-[15px] leading-[22px] font-medium text-[#3D4466]">
            {isRtl
              ? 'اختبارات تدريبية على نظام امتحان المرور النظري من بنك الأسئلة.'
              : 'Practice tests in the style of the Moroor theory exam, from the app question bank.'}
          </p>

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
            const badgeCls =
              best == null
                ? 'bg-[#E9ECF3] text-[#3D4466]'
                : passed
                ? 'bg-[#E6F5EC] text-[#0B7A4B]'
                : 'bg-[#FFF4DC] text-[#8A5A00]';

            return (
              <button
                key={exam.id}
                type="button"
                onClick={() => startExamQuiz(exam)}
                className="bg-white border border-[#E4E7EF] rounded-[20px] p-4 flex items-center gap-3.5 text-start cursor-pointer w-full yd-press hover:border-[#0044FC]/40 transition-colors"
              >
                <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="text-[15px] leading-[22px] font-bold text-[#0A1230]">
                    {isRtl ? exam.titleAr : exam.titleEn}
                  </span>
                  <span className="text-[13px] leading-[18px] font-medium text-[#5F6582] tabular-nums">
                    {isRtl
                      ? `${exam.questions.length} أسئلة · حوالي ${exam.estimatedMinutes} د · النجاح ${exam.passPercent}%`
                      : `${exam.questions.length} questions · about ${exam.estimatedMinutes} min · pass mark ${exam.passPercent}%`}
                  </span>
                </span>
                <span
                  className={`inline-flex items-center h-[26px] px-2.5 rounded-[13px] text-[12px] font-bold whitespace-nowrap shrink-0 ${badgeCls}`}
                >
                  {badgeText}
                </span>
                <ChevronRight className="w-[18px] h-[18px] text-[#5F6582] shrink-0 rtl:rotate-180" />
              </button>
            );
          })}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          SIGN DETAIL BOTTOM SHEET (Prototype shf.sign)
          ═══════════════════════════════════════════════════════════════════════ */}
      {selectedSign && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0A1230]/48"
        >
          <button
            type="button"
            aria-label={isRtl ? 'إغلاق' : 'Close'}
            onClick={() => setSelectedSign(null)}
            className="absolute inset-0 bg-transparent border-0 cursor-pointer"
          />
          <div
            role="dialog"
            aria-label={isRtl ? selectedSign.titleAr : selectedSign.titleEn}
            className="relative w-full max-w-md bg-white rounded-t-[28px] sm:rounded-[28px] px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] max-h-[85vh] flex flex-col gap-4 shadow-[0_-12px_40px_rgba(10,18,48,0.16)] yd-sheet"
          >
            <span className="w-10 h-1 rounded-[2px] bg-[#C9CEDB] self-center sm:hidden" />
            <div className="flex items-center gap-3">
              <h2 className="m-0 text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230] flex-1">
                {isRtl ? selectedSign.titleAr : selectedSign.titleEn}
              </h2>
              <button
                type="button"
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                onClick={() => setSelectedSign(null)}
                className="w-11 h-11 rounded-[22px] bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer yd-press"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex flex-col gap-4 min-h-0">
              <div className="flex justify-center py-2">
                <TrafficSignGraphic
                  signCode={selectedSign.signCode}
                  size="lg"
                  alt={isRtl ? selectedSign.titleAr : selectedSign.titleEn}
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[14px] leading-[20px] font-bold text-[#0A1230]">
                  {isRtl ? 'المعنى' : 'Meaning'}
                </span>
                <p className="m-0 text-[15px] leading-[22px] font-medium text-[#3D4466]">
                  {isRtl ? selectedSign.meaningAr : selectedSign.meaningEn}
                </p>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[14px] leading-[20px] font-bold text-[#0A1230]">
                  {isRtl ? 'في اختبار المرور' : 'On the Moroor test'}
                </span>
                <p className="m-0 text-[15px] leading-[22px] font-medium text-[#3D4466]">
                  {isRtl ? selectedSign.moroorRuleAr : selectedSign.moroorRuleEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSign(null)}
                className="w-full h-[52px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[16px] font-bold cursor-pointer yd-press"
              >
                {isRtl ? 'فهمت' : 'Got it'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          INTERACTIVE VIDEO PLAYER MODAL (Prototype scr.video)
          ═══════════════════════════════════════════════════════════════════════ */}
      {playerLesson && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-white flex flex-col yd-push"
        >
          <header className="sticky top-0 z-20 bg-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 border-b border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0">
            <button
              type="button"
              onClick={() => setPlayerLesson(null)}
              aria-label={isRtl ? 'رجوع' : 'Back'}
              className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
            >
              <ArrowLeft className="w-5 h-5 yd-flip" />
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="m-0 text-[16px] leading-[22px] font-bold text-[#0A1230] truncate">
                {isRtl ? playerLesson.titleAr : playerLesson.titleEn}
              </h2>
              <p className="m-0 text-[12px] font-medium text-[#5F6582] truncate">
                {isRtl ? playerLesson.levelAr : playerLesson.levelEn}
              </p>
            </div>
          </header>

          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 max-w-lg mx-auto w-full">
            <TheoryVideoStage
              lesson={playerLesson}
              isRtl={isRtl}
              selectedPartId={playerPartId || playerLesson.parts[0]?.id || ''}
              onSelectPart={(pid) => setPlayerPartId(pid)}
              onLessonWatchedComplete={(lid) => markVideoWatched(lid)}
            />

            <div className="bg-[#F6F7FA] border border-[#E4E7EF] rounded-[20px] p-4 space-y-2">
              <span className="text-[14px] font-bold text-[#0A1230] block">
                {isRtl ? 'أهم نقطة في الدرس' : 'Key takeaway'}
              </span>
              <p className="m-0 text-[14px] leading-[20px] font-medium text-[#3D4466]">
                {isRtl ? playerLesson.keyTakeawayAr : playerLesson.keyTakeawayEn}
              </p>
            </div>

            {playerLesson.quiz.length > 0 && (
              <button
                type="button"
                onClick={() => startLessonCheckQuiz(playerLesson)}
                className="w-full h-[52px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[16px] flex items-center justify-center cursor-pointer yd-press"
              >
                {isRtl
                  ? `اختبار الفهم · ${playerLesson.quiz.length} أسئلة`
                  : `Knowledge check · ${playerLesson.quiz.length} ${
                      playerLesson.quiz.length === 1 ? 'question' : 'questions'
                    }`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          VERTICAL REELS PLAYER MODAL (Prototype scr.reels)
          ═══════════════════════════════════════════════════════════════════════ */}
      {reelsOpenIndex !== null && reelsList[reelsOpenIndex] && (() => {
        const currentReel = reelsList[reelsOpenIndex];
        return (
          <div
            dir={isRtl ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-50 bg-[#0A1230]/95 backdrop-blur-md text-white flex flex-col overflow-y-auto p-4 sm:p-6"
          >
            <div className="max-w-md w-full mx-auto space-y-4 my-auto">
              {/* Top Reel Header */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setReelsPlaying(false);
                    setReelsOpenIndex(null);
                  }}
                  aria-label={isRtl ? 'إغلاق' : 'Close'}
                  className="w-11 h-11 rounded-[14px] bg-white/15 border border-white/30 text-white flex items-center justify-center cursor-pointer yd-press"
                >
                  <ArrowLeft className="w-5 h-5 yd-flip" />
                </button>
                <div className="text-center">
                  <span className="text-[12px] text-[#9DB7FF] block font-semibold">
                    {isRtl ? 'ريل سريع تعليمي' : 'Quick Educational Reel'}
                  </span>
                  <span className="text-[14px] font-bold text-white tabular-nums">
                    {reelsOpenIndex + 1} / {reelsList.length}
                  </span>
                </div>
                <div className="w-11" />
              </div>

              {/* Robust TheoryVideoStage for Reel */}
              <TheoryVideoStage
                lesson={currentReel}
                isRtl={isRtl}
                selectedPartId={currentReel.parts[0]?.id || ''}
                onSelectPart={() => {}}
                onLessonWatchedComplete={(lid) => markVideoWatched(lid)}
                autoStart={true}
                variant="reel"
              />

              {/* Bottom Reel Navigation & Quiz */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={reelsOpenIndex <= 0}
                  onClick={() => setReelsOpenIndex((i) => Math.max(0, (i ?? 0) - 1))}
                  className="flex-1 h-11 rounded-xl bg-white/15 disabled:opacity-35 text-white font-bold text-xs sm:text-sm cursor-pointer yd-press"
                >
                  {isRtl ? 'السابق' : 'Previous'}
                </button>
                <button
                  type="button"
                  disabled={reelsOpenIndex >= reelsList.length - 1}
                  onClick={() =>
                    setReelsOpenIndex((i) => Math.min(reelsList.length - 1, (i ?? 0) + 1))
                  }
                  className="flex-1 h-11 rounded-xl bg-white/15 disabled:opacity-35 text-white font-bold text-xs sm:text-sm cursor-pointer yd-press"
                >
                  {isRtl ? 'التالي' : 'Next reel'}
                </button>
                {currentReel.quiz.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      markVideoWatched(currentReel.id);
                      setReelsOpenIndex(null);
                      startLessonCheckQuiz(currentReel);
                    }}
                    className="flex-1 h-11 rounded-xl bg-[#0044FC] text-white font-bold text-xs sm:text-sm cursor-pointer yd-press"
                  >
                    {isRtl ? 'اختبر نفسك' : 'Quick quiz'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ═══════════════════════════════════════════════════════════════════════
          QUIZ & QUIZ RESULT OVERLAY (Prototype scr.quiz + scr.quizResult)
          ═══════════════════════════════════════════════════════════════════════ */}
      {activeQuiz && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 bg-white flex flex-col yd-push"
        >
          {!activeQuiz.finished ? (
            (() => {
              const qi = activeQuiz.questions[Math.min(activeQuiz.idx, activeQuiz.questions.length - 1)];
              const pct = Math.round(
                ((activeQuiz.idx + (activeQuiz.checked ? 1 : 0)) /
                  Math.max(1, activeQuiz.questions.length)) *
                  100
              );
              const isRight = activeQuiz.checked && activeQuiz.pickId === qi.correctOptionId;
              const isWrong = activeQuiz.checked && activeQuiz.pickId !== qi.correctOptionId;

              return (
                <>
                  <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 max-w-lg mx-auto w-full shrink-0">
                    <button
                      type="button"
                      onClick={() => setActiveQuiz(null)}
                      aria-label={isRtl ? 'رجوع' : 'Back'}
                      className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F6F7FA] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
                    >
                      <ArrowLeft className="w-[22px] h-[22px] yd-flip" />
                    </button>
                    <div className="flex-1 min-w-0">
                      <h1 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230] truncate">
                        {isRtl ? activeQuiz.titleAr : activeQuiz.titleEn}
                      </h1>
                      <p className="m-0 text-[13px] leading-[18px] font-medium text-[#5F6582] tabular-nums">
                        {isRtl
                          ? `سؤال ${activeQuiz.idx + 1} من ${activeQuiz.questions.length}`
                          : `Question ${activeQuiz.idx + 1} of ${activeQuiz.questions.length}`}
                      </p>
                    </div>
                  </header>

                  <div className="px-5 max-w-lg mx-auto w-full shrink-0 pb-2">
                    <div className="h-[6px] rounded-[3px] bg-[#EBF0FF] overflow-hidden">
                      <div
                        className="h-[6px] rounded-[3px] bg-[#0044FC] transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-2 pb-6 flex flex-col gap-4 max-w-lg mx-auto w-full">
                    {qi.signCode && (
                      <div className="flex justify-center py-2">
                        <TrafficSignGraphic signCode={qi.signCode} size="lg" alt="Traffic sign" />
                      </div>
                    )}

                    <h2 className="m-0 text-[22px] leading-[28px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                      {isRtl ? qi.questionAr : qi.questionEn}
                    </h2>

                    <div className="flex flex-col gap-2.5">
                      {qi.options.map((opt, oIdx) => {
                        const sel = activeQuiz.pickId === opt.id;
                        const good = activeQuiz.checked && opt.id === qi.correctOptionId;
                        const bad = activeQuiz.checked && sel && opt.id !== qi.correctOptionId;

                        const cardCls = good
                          ? 'bg-[#E6F5EC] border-[#0B7A4B]'
                          : bad
                          ? 'bg-[#FDECEA] border-[#B42318]'
                          : sel
                          ? 'bg-[#EBF0FF] border-[#0044FC]'
                          : 'bg-white border-[#E4E7EF] hover:bg-[#F6F7FA]';

                        const markCls = good
                          ? 'bg-[#0B7A4B] text-white'
                          : bad
                          ? 'bg-[#B42318] text-white'
                          : sel
                          ? 'bg-[#0044FC] text-white'
                          : 'bg-[#E9ECF3] text-[#3D4466]';

                        const markText = good ? '✓' : bad ? '✕' : 'ABC'[oIdx] || String(oIdx + 1);

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={sel}
                            disabled={activeQuiz.checked}
                            onClick={() =>
                              setActiveQuiz({ ...activeQuiz, pickId: opt.id })
                            }
                            className={`text-start min-h-[60px] px-4 py-3.5 rounded-[16px] border-2 flex items-center gap-3 cursor-pointer yd-press transition-colors ${cardCls}`}
                          >
                            <span
                              className={`w-7 h-7 rounded-[14px] flex items-center justify-center text-[13px] font-extrabold shrink-0 ${markCls}`}
                            >
                              {markText}
                            </span>
                            <span className="flex-1 text-[15px] leading-[22px] font-semibold text-[#0A1230]">
                              {isRtl ? opt.ar : opt.en}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {isRight && (
                      <div className="p-3.5 px-4 rounded-[16px] bg-[#E6F5EC] flex items-start gap-3 yd-rise">
                        <Check className="w-5 h-5 text-[#0B7A4B] shrink-0 mt-0.5" />
                        <p className="m-0 text-[14px] leading-[20px] font-medium text-[#0A1230]">
                          <strong>{isRtl ? 'إجابة صحيحة. ' : 'Correct. '}</strong>
                          {isRtl ? qi.explanationAr : qi.explanationEn}
                        </p>
                      </div>
                    )}

                    {isWrong && (
                      <div className="p-3.5 px-4 rounded-[16px] bg-[#FDECEA] flex items-start gap-3 yd-rise">
                        <AlertTriangle className="w-5 h-5 text-[#B42318] shrink-0 mt-0.5" />
                        <p className="m-0 text-[14px] leading-[20px] font-medium text-[#5E130C]">
                          <strong>{isRtl ? 'ليست دقيقة. ' : 'Not quite. '}</strong>
                          {isRtl ? qi.explanationAr : qi.explanationEn}
                        </p>
                      </div>
                    )}
                  </div>

                  <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0">
                    <button
                      type="button"
                      disabled={!activeQuiz.pickId}
                      onClick={handleQuizAdvance}
                      className="w-full h-[52px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-45 text-white text-[16px] font-bold flex items-center justify-center cursor-pointer yd-press"
                    >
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
                    </button>
                  </footer>
                </>
              );
            })()
          ) : (
            (() => {
              const correctCount = activeQuiz.answers.filter(
                (ans, i) => activeQuiz.questions[i] && ans === activeQuiz.questions[i].correctOptionId
              ).length;
              const score = activeQuiz.questions.length
                ? Math.round((correctCount / activeQuiz.questions.length) * 100)
                : 0;
              const passed = score >= activeQuiz.passMark;

              return (
                <>
                  <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-6 flex flex-col gap-4 max-w-lg mx-auto w-full">
                    <section className="flex flex-col items-center text-center gap-3 pt-16 shrink-0">
                      <span
                        className={`yd-pop w-[132px] h-[132px] rounded-full flex items-center justify-center text-[40px] font-extrabold tabular-nums ${
                          passed
                            ? 'bg-[#E6F5EC] text-[#0B7A4B]'
                            : 'bg-[#FFF4DC] text-[#8A5A00]'
                        }`}
                      >
                        {score}%
                      </span>
                      <h1 className="m-0 text-[28px] leading-[34px] font-extrabold tracking-[-0.02em] text-[#0A1230]">
                        {passed
                          ? isRtl
                            ? 'أحسنت! نجحت'
                            : 'You passed'
                          : isRtl
                          ? 'واصل التدريب'
                          : 'Keep practising'}
                      </h1>
                      <p className="m-0 text-[16px] leading-[24px] font-medium text-[#3D4466] max-w-[290px]">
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
                      </p>
                    </section>

                    <h2 className="m-0 text-[17px] leading-[24px] font-bold text-[#0A1230]">
                      {isRtl ? 'إجاباتك' : 'Your answers'}
                    </h2>

                    <div className="bg-white border border-[#E4E7EF] rounded-[20px] px-4 py-1">
                      {activeQuiz.questions.map((q, i) => {
                        const isCorrect = activeQuiz.answers[i] === q.correctOptionId;
                        const rightOpt = q.options.find((o) => o.id === q.correctOptionId);
                        return (
                          <div
                            key={q.id}
                            className="flex gap-3 py-3 border-b last:border-b-0 border-[#E4E7EF] items-start"
                          >
                            <span
                              className={`w-[26px] h-[26px] rounded-[13px] text-white flex items-center justify-center text-[13px] font-extrabold shrink-0 ${
                                isCorrect ? 'bg-[#0B7A4B]' : 'bg-[#B42318]'
                              }`}
                            >
                              {isCorrect ? '✓' : '✕'}
                            </span>
                            <span className="flex flex-col gap-0.5 min-w-0">
                              <span className="text-[14px] leading-[20px] font-bold text-[#0A1230]">
                                {isRtl ? q.questionAr : q.questionEn}
                              </span>
                              <span className="text-[13px] leading-[18px] font-medium text-[#5F6582]">
                                {isRtl ? 'الإجابة: ' : 'Answer: '}
                                {isRtl ? rightOpt?.ar : rightOpt?.en}
                              </span>
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-[#E4E7EF] max-w-lg mx-auto w-full shrink-0 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveQuiz({
                          ...activeQuiz,
                          idx: 0,
                          pickId: null,
                          checked: false,
                          answers: [],
                          finished: false,
                        })
                      }
                      className="w-full h-[52px] rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[16px] font-bold cursor-pointer yd-press"
                    >
                      {isRtl ? 'حاول مرة أخرى' : 'Try again'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveQuiz(null)}
                      className="w-full h-[52px] rounded-[14px] bg-white border border-[#E4E7EF] text-[#0A1230] text-[16px] font-bold cursor-pointer yd-press"
                    >
                      {isRtl ? 'العودة إلى تعلّم' : 'Back to Learn'}
                    </button>
                  </footer>
                </>
              );
            })()
          )}
        </div>
      )}
    </div>
  );
};
