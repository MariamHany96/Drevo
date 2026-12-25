import React, { useEffect, useState } from 'react';
import {
  PlayCircle,
  CheckCircle2,
  Wrench,
  Zap,
  AlertTriangle,
  HelpCircle,
  BookOpen,
  ClipboardCheck,
  Award,
  RotateCcw,
  RefreshCw,
  ShieldCheck,
  Globe,
  Film,
  ScanEye,
  Play,
} from 'lucide-react';
import {
  THEORETICAL_LESSONS,
  THEORETICAL_EXAMS,
  THEORY_CATEGORIES,
  MOROOR_SIGN_GUIDE_LIST,
  MOROOR_OFFICIAL_GUIDELINES,
  type TheoryCategoryId,
  type TheoreticalLesson,
  type TheoreticalExam,
  type MoroorSignGuideItem,
} from '@core/data/theoreticalLessons';
import { ApiService } from '@core/api/apiService';
import { storageGet, storageSet } from '@platform/nativeBridge';
import { TheoryVideoStage } from './TheoryVideoStage';
import { TrafficSignGraphic } from './TrafficSignGraphic';
import { getYouTubeThumbnailUrl } from '@shared/ui';
import posterEngine from '@assets/drevo/poster-engine.jpg';
import posterFaults from '@assets/drevo/poster-faults.jpg';
import posterBrakes from '@assets/drevo/poster-brakes.jpg';
import posterMoroor from '@assets/drevo/poster-moroor.jpg';

const POSTER_BY_KEY: Record<string, string> = {
  engine: posterEngine,
  faults: posterFaults,
  brakes: posterBrakes,
  moroor: posterMoroor,
};

export interface TheoryDashboardProps {
  isRtl?: boolean;
}

interface ExternalApiQuestion {
  id: string;
  source: string;
  category: string;
  heading: string;
  headingAr?: string;
  signCode?: string;
  imageUrl?: string;
  questionEn: string;
  questionAr?: string;
  options: Array<{ id: string; en: string; ar?: string }>;
  correctOptionId: string;
  explanationEn: string;
  explanationAr?: string;
}

interface SignRecognitionChallenge {
  id: string;
  signCode: string;
  category: string;
  questionEn: string;
  questionAr: string;
  correctOptionId: string;
  moroorRuleEn: string;
  moroorRuleAr: string;
  options: Array<{
    id: string;
    titleEn: string;
    titleAr: string;
    meaningEn: string;
    meaningAr: string;
  }>;
}

export const TheoryDashboard: React.FC<TheoryDashboardProps> = ({ isRtl = false }) => {
  const [academyMode, setAcademyMode] = useState<'videos' | 'signs' | 'quiz'>('videos');
  const [selectedCategory, setSelectedCategory] = useState<'all' | TheoryCategoryId>('all');
  const [activeLessonId, setActiveLessonId] = useState<string>(THEORETICAL_LESSONS[0].id);
  const [selectedPartId, setSelectedPartId] = useState<string>(THEORETICAL_LESSONS[0].parts[0].id);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([]);
  const [lessonQuizAnswers, setLessonQuizAnswers] = useState<Record<string, string>>({});

  // Visual Traffic Signs Reference State
  const [signFilter, setSignFilter] = useState<
    'all' | 'warning' | 'prohibitory' | 'mandatory' | 'priority' | 'guide'
  >('all');
  const [signsCatalog, setSignsCatalog] = useState<MoroorSignGuideItem[]>(MOROOR_SIGN_GUIDE_LIST);

  // Interactive Quiz Mode Switcher: Sign Recognition API | Moroor Exams | External Theory API
  const [quizSourceTab, setQuizSourceTab] = useState<'sign_recognition' | 'moroor' | 'live_api'>('sign_recognition');

  // Traffic Sign Recognition API Quiz State
  const [recogCategory, setRecogCategory] = useState<string>('all');
  const [recogChallenges, setRecogChallenges] = useState<SignRecognitionChallenge[]>([]);
  const [loadingRecog, setLoadingRecog] = useState<boolean>(false);
  const [recogSelections, setRecogSelections] = useState<Record<string, string>>({});
  const [recogVerifications, setRecogVerifications] = useState<
    Record<string, { isCorrect: boolean; confidence?: number; explanationEn?: string; explanationAr?: string }>
  >({});

  // Moroor Theoretical Driving Exams State
  const [activeExamId, setActiveExamId] = useState<string>(THEORETICAL_EXAMS[0].id);
  const [examAnswers, setExamAnswers] = useState<Record<string, Record<string, string>>>({});
  const [submittedExamIds, setSubmittedExamIds] = useState<Record<string, boolean>>({});
  const [passedExamScores, setPassedExamScores] = useState<Record<string, number>>({});

  // Live External Theory API Bank State
  const [apiCategory, setApiCategory] = useState<'signs' | 'faults' | 'rules' | 'all'>('signs');
  const [apiQuestions, setApiQuestions] = useState<ExternalApiQuestion[]>([]);
  const [apiSourceName, setApiSourceName] = useState<string>('');
  const [apiCatalogTotal, setApiCatalogTotal] = useState<number>(0);
  const [loadingApiQuestions, setLoadingApiQuestions] = useState<boolean>(false);
  const [apiAnswers, setApiAnswers] = useState<Record<string, string>>({});
  const [apiSubmitted, setApiSubmitted] = useState<boolean>(false);

  const loadSignRecognitionRound = async (cat: string = recogCategory) => {
    setLoadingRecog(true);
    try {
      const res = await ApiService.getSignRecognitionQuiz({ category: cat, limit: 6 });
      if (res?.success && Array.isArray(res.challenges)) {
        setRecogChallenges(res.challenges);
        setRecogSelections({});
        setRecogVerifications({});
      }
    } finally {
      setLoadingRecog(false);
    }
  };

  const loadExternalQuestions = async (cat: 'signs' | 'faults' | 'rules' | 'all') => {
    setLoadingApiQuestions(true);
    try {
      const res = await ApiService.getTheoryQuestions({ category: cat, limit: 8 });
      if (res?.success && Array.isArray(res.questions)) {
        setApiQuestions(res.questions);
        setApiSourceName(res.source || 'external_theory_api');
        setApiCatalogTotal(res.totalCatalogSize || res.questions.length);
        setApiAnswers({});
        setApiSubmitted(false);
      }
    } finally {
      setLoadingApiQuestions(false);
    }
  };

  useEffect(() => {
    storageGet('drivemate_completed_theory').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setCompletedLessonIds(parsed);
      } catch {
        // ignore invalid stored list
      }
    });

    storageGet('drivemate_passed_exams').then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') setPassedExamScores(parsed);
      } catch {
        // ignore invalid stored map
      }
    });

    ApiService.getTheorySigns().then((res) => {
      if (res?.success && Array.isArray(res.signs) && res.signs.length > 0) {
        setSignsCatalog(res.signs as MoroorSignGuideItem[]);
      }
    });
  }, []);

  useEffect(() => {
    if (academyMode === 'quiz' && quizSourceTab === 'sign_recognition' && recogChallenges.length === 0) {
      loadSignRecognitionRound(recogCategory);
    }
    if (academyMode === 'quiz' && quizSourceTab === 'live_api' && apiQuestions.length === 0) {
      loadExternalQuestions(apiCategory);
    }
  }, [academyMode, quizSourceTab]);

  const markLessonCompleted = (lessonId: string) => {
    setCompletedLessonIds((prev) => {
      if (prev.includes(lessonId)) return prev;
      const next = [...prev, lessonId];
      storageSet('drivemate_completed_theory', JSON.stringify(next));
      return next;
    });
  };

  const handleRecognizeSignAnswer = async (challenge: SignRecognitionChallenge, optionId: string) => {
    if (recogVerifications[challenge.id]) return;
    setRecogSelections((prev) => ({ ...prev, [challenge.id]: optionId }));
    const verify = await ApiService.verifyTrafficSignRecognition({
      signCode: challenge.signCode,
      selectedOptionCode: optionId,
    });
    const isCorrect =
      typeof verify.isCorrect === 'boolean' ? verify.isCorrect : optionId === challenge.correctOptionId;
    setRecogVerifications((prev) => ({
      ...prev,
      [challenge.id]: {
        isCorrect,
        confidence: verify.confidence,
        explanationEn: verify.explanationEn || challenge.moroorRuleEn,
        explanationAr: verify.explanationAr || challenge.moroorRuleAr,
      },
    }));
  };

  const filteredLessons = THEORETICAL_LESSONS.filter(
    (l) => selectedCategory === 'all' || l.category === selectedCategory
  );

  const activeLesson: TheoreticalLesson =
    THEORETICAL_LESSONS.find((l) => l.id === activeLessonId) || THEORETICAL_LESSONS[0];

  const activePart =
    activeLesson.parts.find((p) => p.id === selectedPartId) || activeLesson.parts[0];

  const handleSelectLesson = (lesson: TheoreticalLesson) => {
    setActiveLessonId(lesson.id);
    setSelectedPartId(lesson.parts[0].id);
  };

  const completionPct = Math.round(
    (completedLessonIds.length / THEORETICAL_LESSONS.length) * 100
  );
  const isLessonCompleted = completedLessonIds.includes(activeLesson.id);

  // Recognition Quiz Metrics
  const recogAnsweredCount = Object.keys(recogVerifications).length;
  const recogCorrectCount = Object.values(recogVerifications).filter((v) => v.isCorrect).length;
  const recogAccuracyPct =
    recogAnsweredCount > 0 ? Math.round((recogCorrectCount / recogAnsweredCount) * 100) : 0;

  // Moroor Exam Helpers
  const activeExam: TheoreticalExam =
    THEORETICAL_EXAMS.find((e) => e.id === activeExamId) || THEORETICAL_EXAMS[0];
  const currentExamAnswers = examAnswers[activeExam.id] || {};
  const isExamSubmitted = Boolean(submittedExamIds[activeExam.id]);
  const answeredCount = activeExam.questions.filter((q) => Boolean(currentExamAnswers[q.id])).length;
  const correctCount = activeExam.questions.filter(
    (q) => currentExamAnswers[q.id] === q.correctOptionId
  ).length;
  const scorePct = Math.round((correctCount / activeExam.questions.length) * 100);
  const examPassed = scorePct >= activeExam.passPercent;
  const passedExamsCount = Object.keys(passedExamScores).length;

  const handleSelectExamAnswer = (questionId: string, optionId: string) => {
    if (isExamSubmitted) return;
    setExamAnswers((prev) => ({
      ...prev,
      [activeExam.id]: {
        ...(prev[activeExam.id] || {}),
        [questionId]: optionId,
      },
    }));
  };

  const handleSubmitExam = () => {
    setSubmittedExamIds((prev) => ({ ...prev, [activeExam.id]: true }));
    if (scorePct >= activeExam.passPercent) {
      setPassedExamScores((prev) => {
        const bestScore = Math.max(prev[activeExam.id] || 0, scorePct);
        const next = { ...prev, [activeExam.id]: bestScore };
        storageSet('drivemate_passed_exams', JSON.stringify(next));
        return next;
      });
    }
  };

  const handleRetakeExam = () => {
    setSubmittedExamIds((prev) => ({ ...prev, [activeExam.id]: false }));
    setExamAnswers((prev) => ({ ...prev, [activeExam.id]: {} }));
  };

  const filteredSigns = signsCatalog.filter(
    (s) => signFilter === 'all' || s.category === signFilter
  );

  const apiAnsweredCount = apiQuestions.filter((q) => Boolean(apiAnswers[q.id])).length;
  const apiCorrectCount = apiQuestions.filter((q) => apiAnswers[q.id] === q.correctOptionId).length;
  const apiScorePct = apiQuestions.length > 0 ? Math.round((apiCorrectCount / apiQuestions.length) * 100) : 0;

  return (
    <div data-testid="theory-dashboard" className="space-y-4">
      {/* Theory Dashboard Header & 3-Section Switcher */}
      <div className="bg-white border border-[#E4E7EF] rounded-[24px] p-4 sm:p-5 yd-card-subtle space-y-3.5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-[#0044FC] shrink-0" />
              <span>
                {isRtl
                  ? 'الأكاديمية النظرية وبنك التعرف على الإشارات'
                  : 'Theory Dashboard · Video Library & Sign Recognition Quiz'}
              </span>
            </h3>
            <p className="text-xs text-[#5F6582] mt-0.5 leading-relaxed">
              {isRtl
                ? 'مكتبة فيديو خفيفة لأساسيات القيادة وأنواع السيارات والأعطال، مع اختبارات تفاعلية للتعرف على إشارات المرور.'
                : 'Lightweight video library covering driving basics, car controls & common faults, paired with an interactive Traffic Sign Recognition API quiz.'}
            </p>
          </div>

          <div className="text-xs font-bold text-[#5F6582] tabular-nums shrink-0">
            <span className="text-[#0044FC]">
              {completedLessonIds.length}/{THEORETICAL_LESSONS.length}
            </span>{' '}
            <span>{isRtl ? 'درس' : 'lessons'}</span>
            <span className="mx-1.5 text-[#C9CEDB]">·</span>
            <span className="text-[#0B8A4E]">
              {passedExamsCount}/{THEORETICAL_EXAMS.length}
            </span>{' '}
            <span>{isRtl ? 'اختبار ناجح' : 'passed'}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 p-1 rounded-[16px] bg-[#E9ECF3]">
          <button
            type="button"
            data-testid="theory-tab-videos"
            onClick={() => setAcademyMode('videos')}
            className={`min-h-[42px] px-3 py-2 rounded-[12px] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              academyMode === 'videos'
                ? 'bg-white text-[#0A1230] shadow-xs'
                : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            <Film className="w-4 h-4 shrink-0 text-[#0044FC]" />
            <span>{isRtl ? 'مكتبة الفيديو وأساسيات القيادة' : 'Driving Basics Video Library'}</span>
          </button>

          <button
            type="button"
            data-testid="theory-tab-signs"
            onClick={() => setAcademyMode('signs')}
            className={`min-h-[42px] px-3 py-2 rounded-[12px] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              academyMode === 'signs'
                ? 'bg-white text-[#0B8A4E] shadow-xs'
                : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            <ShieldCheck className="w-4 h-4 shrink-0 text-[#0B8A4E]" />
            <span>{isRtl ? 'دليل إشارات المرور المصور' : 'Visual Traffic Signs'}</span>
          </button>

          <button
            type="button"
            data-testid="theory-tab-exams"
            onClick={() => setAcademyMode('quiz')}
            className={`min-h-[42px] px-3 py-2 rounded-[12px] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
              academyMode === 'quiz'
                ? 'bg-white text-[#0044FC] shadow-xs'
                : 'text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4 shrink-0 text-[#0044FC]" />
            <span>{isRtl ? 'اختبار التعرف على الإشارات والمرور' : 'Sign Recognition & Quiz'}</span>
          </button>
        </div>

        {academyMode === 'videos' && (
          <>
            <div className="w-full h-1.5 bg-[#F0F2F7] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0044FC] to-[#0B8A4E] rounded-full transition-all duration-300"
                style={{ width: `${completionPct}%` }}
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              {THEORY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`theory-cat-${cat.id}`}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    const firstMatch = THEORETICAL_LESSONS.find(
                      (l) => cat.id === 'all' || l.category === cat.id
                    );
                    if (firstMatch && firstMatch.id !== activeLessonId) {
                      handleSelectLesson(firstMatch);
                    }
                  }}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors cursor-pointer ${
                    selectedCategory === cat.id
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                      : 'bg-[#F6F7FA] hover:bg-[#F0F2F7] text-[#3D4466] border-[#E4E7EF]'
                  }`}
                >
                  {isRtl ? cat.labelAr : cat.labelEn}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {academyMode === 'videos' ? (
        <>
          <TheoryVideoStage
            lesson={activeLesson}
            isRtl={isRtl}
            selectedPartId={activePart.id}
            onSelectPart={(pid) => setSelectedPartId(pid)}
            onLessonWatchedComplete={(lid) => markLessonCompleted(lid)}
          />

          <div className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
                {activeLesson.category === 'electrical' ? (
                  <Zap className="w-4 h-4 text-[#FFB547] shrink-0" />
                ) : (
                  <Wrench className="w-4 h-4 text-[#0044FC] shrink-0" />
                )}
                <span>
                  {isRtl
                    ? 'شرح العناصر والأعطال التفاعلي (اضغط على أي عنصر):'
                    : 'Interactive System & Fault Inspector:'}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => markLessonCompleted(activeLesson.id)}
                className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  isLessonCompleted
                    ? 'bg-[#E6F6EE] text-[#0B8A4E] border-[#0B8A4E]/30'
                    : 'bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border-[#D6E0FF]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isLessonCompleted
                    ? isRtl
                      ? 'تم إتمام الدرس ✓'
                      : 'Lesson Completed ✓'
                    : isRtl
                    ? 'تحديد كمكتمل'
                    : 'Mark Completed'}
                </span>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {activeLesson.parts.map((part) => {
                const active = part.id === activePart.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    data-testid={`theory-part-btn-${part.id}`}
                    onClick={() => setSelectedPartId(part.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                        : 'bg-[#F6F7FA] hover:bg-[#F0F2F7] text-[#0A1230] border-[#E4E7EF]'
                    }`}
                  >
                    {isRtl ? part.nameAr : part.nameEn}
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5 text-xs">
              <div className="font-extrabold text-sm text-[#0A1230]">
                {isRtl ? activePart.nameAr : activePart.nameEn}
              </div>
              <div className="space-y-1.5 leading-relaxed">
                <p className="text-[#3D4466]">
                  <strong className="text-[#0A1230]">
                    {isRtl ? 'الشرح العملي:' : 'How it works:'}
                  </strong>{' '}
                  {isRtl ? activePart.roleAr : activePart.roleEn}
                </p>
                <p className="text-[#0A1230] bg-[#E6F6EE] border border-[#A6E2C4] rounded-xl p-2.5">
                  <strong className="text-[#0B8A4E]">{isRtl ? 'تصرف ذكي:' : 'Pro Tip:'}</strong>{' '}
                  {isRtl ? activePart.inspectionTipAr : activePart.inspectionTipEn}
                </p>
                <p className="text-[#7A4D00] bg-[#FFF4DC] border border-[#F5DFA8] rounded-xl p-2.5 flex items-start gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-[#C27803] shrink-0 mt-0.5" />
                  <span>
                    <strong>{isRtl ? 'علامات العطل والحذر:' : 'Watch Out / Failure Signs:'}</strong>{' '}
                    {isRtl ? activePart.failureSymptomAr : activePart.failureSymptomEn}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {activeLesson.quiz.length > 0 && (
            <div className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
              <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span>{isRtl ? 'اختبر فهمك السريع لهذا الدرس' : 'Quick Lesson Knowledge Check'}</span>
              </h4>

              <div className="space-y-3">
                {activeLesson.quiz.map((q) => {
                  const chosenId = lessonQuizAnswers[q.id];
                  const isCorrect = chosenId === q.correctOptionId;
                  return (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5 text-xs"
                    >
                      <p className="font-bold text-[#0A1230]">
                        {isRtl ? q.questionAr : q.questionEn}
                      </p>
                      <div className="space-y-1.5">
                        {q.options.map((opt) => {
                          const picked = chosenId === opt.id;
                          const showRight = Boolean(chosenId) && opt.id === q.correctOptionId;
                          const showWrong = picked && !isCorrect;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setLessonQuizAnswers((prev) => ({ ...prev, [q.id]: opt.id }));
                                if (opt.id === q.correctOptionId) {
                                  markLessonCompleted(activeLesson.id);
                                }
                              }}
                              className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-start font-semibold transition-colors cursor-pointer ${
                                showRight
                                  ? 'bg-[#E6F6EE] border-[#0B8A4E] text-[#0A1230]'
                                  : showWrong
                                  ? 'bg-[#FDECEA] border-[#B42318] text-[#B42318]'
                                  : 'bg-white hover:bg-[#F0F2F7] border-[#E4E7EF] text-[#0A1230]'
                              }`}
                            >
                              {isRtl ? opt.ar : opt.en}
                            </button>
                          );
                        })}
                      </div>
                      {chosenId && (
                        <p
                          className={`text-[11px] font-semibold p-2 rounded-xl ${
                            isCorrect
                              ? 'bg-[#E6F6EE] text-[#0B8A4E]'
                              : 'bg-[#FFF4DC] text-[#7A4D00]'
                          }`}
                        >
                          {isCorrect
                            ? isRtl
                              ? 'إجابة صحيحة! '
                              : 'Correct! '
                            : isRtl
                            ? 'معلومة مهمة: '
                            : 'Note: '}
                          {isRtl ? q.explanationAr : q.explanationEn}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Driving Basics Video & Reels Cards Library */}
          <div className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#0044FC] shrink-0" />
                <span>{isRtl ? 'مكتبة فيديوهات أساسيات القيادة والأعطال' : 'Driving Basics Video & Reels Library'}</span>
              </h4>
              <span className="text-xs font-bold text-[#5F6582] tabular-nums">
                {filteredLessons.length} {isRtl ? 'فيديو خفيف' : 'lite modules'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredLessons.map((item) => {
                const isActive = item.id === activeLesson.id;
                const done = completedLessonIds.includes(item.id);
                const fallbackThumbUrl =
                  (item.posterKey ? POSTER_BY_KEY[item.posterKey] : undefined) || posterEngine;
                const thumbUrl =
                  getYouTubeThumbnailUrl(isRtl ? item.videoUrlAr || item.videoUrl : item.videoUrl) ||
                  item.posterUrl ||
                  fallbackThumbUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`theory-lesson-card-${item.id}`}
                    onClick={() => handleSelectLesson(item)}
                    className={`rounded-2xl border text-start transition-all cursor-pointer overflow-hidden flex flex-col ${
                      isActive
                        ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/20'
                        : 'bg-[#F6F7FA] hover:bg-white border-[#E4E7EF] hover:border-[#0044FC]/40'
                    }`}
                  >
                    {thumbUrl && (
                      <div className="relative w-full aspect-[16/9] bg-[#0A1230] overflow-hidden">
                        <img
                          src={thumbUrl}
                          alt={isRtl ? item.titleAr : item.titleEn}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            if (e.currentTarget.dataset.fallbackApplied) return;
                            e.currentTarget.dataset.fallbackApplied = '1';
                            e.currentTarget.src = fallbackThumbUrl;
                          }}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-[#0A1230]/20 flex items-center justify-center pointer-events-none">
                          <span className="w-10 h-10 rounded-full bg-[#FF0000]/95 text-white shadow-md flex items-center justify-center">
                            <Play className="w-4 h-4 fill-white ms-0.5" />
                          </span>
                        </div>
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230]/90 via-transparent to-transparent flex items-end justify-between p-2.5">
                          <span className="text-[11px] font-bold text-[#9DB7FF] flex items-center gap-1">
                            <Play className="w-3.5 h-3.5 text-[#FF4E45]" />
                            <span>
                              {item.isReelShort
                                ? isRtl
                                  ? 'ريل · يوتيوب'
                                  : 'Reel · YouTube'
                                : isRtl
                                ? 'يوتيوب خارجي'
                                : 'YouTube External'}
                            </span>
                          </span>
                          <span className="text-[11px] font-mono tabular-nums font-bold text-white">
                            {item.durationLabel}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-[11px] font-semibold text-[#0044FC] block">
                            {isRtl ? item.levelAr : item.levelEn}
                          </span>
                          <span className="text-xs font-extrabold text-[#0A1230] block leading-snug">
                            {isRtl ? item.titleAr : item.titleEn}
                          </span>
                        </div>
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-[#0B8A4E] shrink-0 mt-0.5" />
                        ) : (
                          <PlayCircle className="w-4 h-4 text-[#0044FC] shrink-0 mt-0.5" />
                        )}
                      </div>

                      <p className="text-[11px] text-[#3D4466] line-clamp-2 leading-snug">
                        {isRtl ? item.summaryAr : item.summaryEn}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : academyMode === 'signs' ? (
        <div data-testid="visual-traffic-signs-section" className="space-y-4">
          <div className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h4 className="text-sm font-extrabold text-[#0A1230]">
                  {isRtl
                    ? 'إشارات المرور بالصور والشرح قبل امتحان النظري'
                    : 'Visual Traffic Signs & Meaning Guide'}
                </h4>
                <p className="text-xs text-[#5F6582] mt-0.5">
                  {isRtl
                    ? 'افهم شكل كل علامة ومعناها وكيف تتصرف أمامها لتدخل امتحان المرور النظري بثقة.'
                    : 'Learn every road sign shape, exact meaning, and Moroor exam rule before taking your theory test.'}
                </p>
              </div>
              <span className="text-xs font-bold text-[#0B8A4E] tabular-nums">
                {filteredSigns.length} {isRtl ? 'إشارة مرورية' : 'signs'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', en: 'All Signs', ar: 'كل الإشارات' },
                { id: 'prohibitory', en: 'Prohibitory (Red Circle)', ar: 'علامات المنع (دائرة حمراء)' },
                { id: 'warning', en: 'Warning (Red Triangle)', ar: 'تحذيرية (مثلث أحمر)' },
                { id: 'mandatory', en: 'Mandatory (Blue Circle)', ar: 'إلزامية (دائرة زرقاء)' },
                { id: 'priority', en: 'Priority (Yield / Midan)', ar: 'الأولوية والميادين' },
                { id: 'guide', en: 'Guide (Blue Square)', ar: 'إرشادية (مربع أزرق)' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  data-testid={`sign-filter-${cat.id}`}
                  onClick={() => setSignFilter(cat.id as any)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap border cursor-pointer transition-colors ${
                    signFilter === cat.id
                      ? 'bg-[#0B8A4E] text-white border-[#0B8A4E]'
                      : 'bg-[#F6F7FA] hover:bg-[#F0F2F7] text-[#3D4466] border-[#E4E7EF]'
                  }`}
                >
                  {isRtl ? cat.ar : cat.en}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredSigns.map((sign) => (
              <div
                key={sign.signCode}
                data-testid={`sign-card-${sign.signCode}`}
                className="bg-white border border-[#E4E7EF] rounded-3xl p-4 shadow-xs flex items-start gap-3.5"
              >
                <TrafficSignGraphic
                  signCode={sign.signCode}
                  alt={isRtl ? sign.titleAr : sign.titleEn}
                  size="md"
                />
                <div className="space-y-1.5 text-xs min-w-0 flex-1">
                  <div className="font-extrabold text-sm text-[#0A1230]">
                    {isRtl ? sign.titleAr : sign.titleEn}
                  </div>
                  <p className="text-[#3D4466] leading-relaxed">
                    {isRtl ? sign.meaningAr : sign.meaningEn}
                  </p>
                  <p className="text-[11px] text-[#0044FC] bg-[#EBF0FF] border border-[#D6E0FF] rounded-xl p-2 leading-relaxed font-semibold">
                    {isRtl ? `قاعدة الامتحان: ${sign.moroorRuleAr}` : `Moroor Rule: ${sign.moroorRuleEn}`}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3">
            <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0044FC]" />
              <span>
                {isRtl
                  ? 'إرشادات وقواعد المرور الرسمية (قانون المرور المصري)'
                  : 'Official Egyptian Moroor Guidelines & Road Rules'}
              </span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {MOROOR_OFFICIAL_GUIDELINES.map((g) => (
                <div
                  key={g.id}
                  className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#0A1230]">
                      {isRtl ? g.titleAr : g.titleEn}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#EBF0FF] text-[#0044FC] shrink-0">
                      {isRtl ? g.tagAr : g.tagEn}
                    </span>
                  </div>
                  <p className="text-[#3D4466] leading-relaxed">
                    {isRtl ? g.summaryAr : g.summaryEn}
                  </p>
                  <p className="text-[11px] font-semibold text-[#0B8A4E]">
                    {isRtl ? g.highlightAr : g.highlightEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Interactive Quiz Mode: Traffic Sign Recognition API + Moroor Exams + External Theory API */
        <div data-testid="theoretical-exams-section" className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              data-testid="quiz-source-recognition-btn"
              onClick={() => setQuizSourceTab('sign_recognition')}
              className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs font-extrabold border cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                quizSourceTab === 'sign_recognition'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'bg-white text-[#3D4466] border-[#E4E7EF] hover:border-[#0044FC]'
              }`}
            >
              <ScanEye className="w-4 h-4" />
              <span>
                {isRtl ? 'تحدي التعرف على إشارات المرور' : 'Sign Recognition API Quiz'}
              </span>
            </button>

            <button
              type="button"
              data-testid="exam-source-moroor-btn"
              onClick={() => setQuizSourceTab('moroor')}
              className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs font-extrabold border cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                quizSourceTab === 'moroor'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'bg-white text-[#3D4466] border-[#E4E7EF] hover:border-[#0044FC]'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>{isRtl ? 'اختبارات المرور المعتمدة' : 'Bilingual Moroor Exams (AR / EN)'}</span>
            </button>

            <button
              type="button"
              data-testid="exam-source-api-btn"
              onClick={() => setQuizSourceTab('live_api')}
              className={`min-h-[40px] px-4 py-2 rounded-2xl text-xs font-extrabold border cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                quizSourceTab === 'live_api'
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'bg-white text-[#3D4466] border-[#E4E7EF] hover:border-[#0044FC]'
              }`}
            >
              <Globe className="w-4 h-4" />
              <span>{isRtl ? 'بنك الأسئلة المباشر' : 'Live External Theory API Bank'}</span>
            </button>
          </div>

          {quizSourceTab === 'sign_recognition' ? (
            <div
              data-testid="sign-recognition-quiz-panel"
              className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap border-b border-[#E4E7EF] pb-3">
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#0A1230] flex items-center gap-1.5">
                    <ScanEye className="w-4 h-4 text-[#0B8A4E]" />
                    <span>
                      {isRtl
                        ? 'اختبار التعرف الفوري على الإشارات المرورية'
                        : 'Traffic Sign Recognition API Challenge'}
                    </span>
                  </h4>
                  <p className="text-xs text-[#5F6582] mt-0.5 tabular-nums">
                    {isRtl
                      ? `يتم مطابقة إجابتك لحظياً عبر خادم الإشارات · الدقة الحالية: ${recogCorrectCount}/${recogAnsweredCount || recogChallenges.length} (${recogAccuracyPct}%)`
                      : `Verified live via Sign Recognition API · Score: ${recogCorrectCount}/${recogAnsweredCount || recogChallenges.length} (${recogAccuracyPct}%)`}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="reload-sign-recognition-btn"
                  disabled={loadingRecog}
                  onClick={() => loadSignRecognitionRound(recogCategory)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#E6F6EE] hover:bg-[#D2EFE0] text-[#0B8A4E] border border-[#A6E2C4] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRecog ? 'animate-spin' : ''}`} />
                  <span>{isRtl ? 'جولة إشارات جديدة' : 'New Recognition Round'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'all', en: 'All Categories', ar: 'كل الفئات' },
                  { id: 'prohibitory', en: 'Prohibitory', ar: 'المنع' },
                  { id: 'warning', en: 'Warning', ar: 'التحذيرية' },
                  { id: 'mandatory', en: 'Mandatory', ar: 'الإلزامية' },
                  { id: 'priority', en: 'Priority', ar: 'الأولوية' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setRecogCategory(c.id);
                      loadSignRecognitionRound(c.id);
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      recogCategory === c.id
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                        : 'bg-[#F6F7FA] hover:bg-[#F0F2F7] text-[#3D4466] border-[#E4E7EF]'
                    }`}
                  >
                    {isRtl ? c.ar : c.en}
                  </button>
                ))}
              </div>

              {loadingRecog ? (
                <div className="p-8 text-center text-xs font-bold text-[#5F6582]">
                  {isRtl ? 'جاري تحميل تحديات التعرف على الإشارات...' : 'Loading sign recognition challenges...'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {recogChallenges.map((challenge, cIdx) => {
                    const chosen = recogSelections[challenge.id];
                    const verified = recogVerifications[challenge.id];
                    return (
                      <div
                        key={challenge.id}
                        data-testid={`recog-challenge-${challenge.signCode}`}
                        className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-3 text-xs"
                      >
                        <div className="flex items-center gap-3.5">
                          <TrafficSignGraphic
                            signCode={challenge.signCode}
                            alt={isRtl ? 'إشارة مرورية' : 'Traffic Sign'}
                            size="lg"
                          />
                          <div className="flex-1 space-y-1">
                            <span className="text-[11px] font-mono tabular-nums font-bold text-[#0B8A4E]">
                              #{cIdx + 1} ·{' '}
                              {isRtl
                                ? challenge.category === 'prohibitory'
                                  ? 'إشارة منع'
                                  : challenge.category === 'warning'
                                  ? 'إشارة تحذير'
                                  : challenge.category === 'mandatory'
                                  ? 'إشارة إلزام'
                                  : challenge.category === 'priority'
                                  ? 'أولوية المرور'
                                  : challenge.category === 'guide'
                                  ? 'إشارة إرشادية'
                                  : challenge.category
                                : challenge.category}
                            </span>
                            <p className="font-extrabold text-[#0A1230] text-xs sm:text-sm leading-snug">
                              {isRtl ? challenge.questionAr : challenge.questionEn}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {challenge.options.map((opt) => {
                            const isPicked = chosen === opt.id;
                            const isRightOpt = opt.id === challenge.correctOptionId;
                            let cls = 'bg-white hover:bg-[#F0F2F7] border-[#E4E7EF] text-[#0A1230]';
                            if (verified) {
                              if (isRightOpt) cls = 'bg-[#E6F6EE] border-[#0B8A4E] text-[#0A1230] font-bold';
                              else if (isPicked) cls = 'bg-[#FDECEA] border-[#B42318] text-[#B42318]';
                              else cls = 'bg-white border-[#E4E7EF] text-[#5F6582] opacity-75';
                            }
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={Boolean(verified)}
                                onClick={() => handleRecognizeSignAnswer(challenge, opt.id)}
                                className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-start transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                              >
                                <span className="font-bold block">
                                  {isRtl ? opt.titleAr : opt.titleEn}
                                </span>
                                <span className="text-[11px] opacity-85 block">
                                  {isRtl ? opt.meaningAr : opt.meaningEn}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {verified && (
                          <div
                            className={`p-2.5 rounded-xl text-[11px] font-semibold ${
                              verified.isCorrect
                                ? 'bg-[#E6F6EE] text-[#0B8A4E]'
                                : 'bg-[#FFF4DC] text-[#7A4D00]'
                            }`}
                          >
                            <strong>
                              {verified.isCorrect
                                ? isRtl
                                  ? 'تطابق صحيح ١٠٠٪: '
                                  : 'Recognized Correctly (API Verified): '
                                : isRtl
                                ? 'الإشارة الصحيحة وقاعدتها: '
                                : 'Correct Sign Rule: '}
                            </strong>
                            {isRtl ? verified.explanationAr : verified.explanationEn}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : quizSourceTab === 'moroor' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {THEORETICAL_EXAMS.map((exam) => {
                  const isSelected = exam.id === activeExam.id;
                  const bestPct = passedExamScores[exam.id];
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      data-testid={`theory-exam-card-${exam.id}`}
                      onClick={() => setActiveExamId(exam.id)}
                      className={`p-4 rounded-3xl border text-start transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/20'
                          : 'bg-white border-[#E4E7EF] hover:border-[#0044FC]/40 shadow-xs'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-[#5F6582] tabular-nums block">
                            {exam.questions.length} {isRtl ? 'أسئلة' : 'Questions'} · {exam.estimatedMinutes}{' '}
                            {isRtl ? 'دقائق' : 'min'} · {isRtl ? `النجاح ${exam.passPercent}%` : `Pass ${exam.passPercent}%`}
                          </span>
                          <h4 className="text-sm font-extrabold text-[#0A1230] leading-snug">
                            {isRtl ? exam.titleAr : exam.titleEn}
                          </h4>
                        </div>
                        {typeof bestPct === 'number' ? (
                          <span className="text-[11px] font-extrabold text-[#0B8A4E] tabular-nums shrink-0">
                            {isRtl ? `ناجح ${bestPct}%` : `Passed ${bestPct}%`}
                          </span>
                        ) : (
                          <Award className="w-5 h-5 text-[#0044FC] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#3D4466] leading-relaxed">
                        {isRtl ? exam.descriptionAr : exam.descriptionEn}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-3 flex-wrap border-b border-[#E4E7EF] pb-3">
                  <div>
                    <h4 className="text-sm sm:text-base font-extrabold text-[#0A1230]">
                      {isRtl ? activeExam.titleAr : activeExam.titleEn}
                    </h4>
                    <p className="text-xs text-[#5F6582] mt-0.5 tabular-nums">
                      {isRtl
                        ? `تمت الإجابة على ${answeredCount} من ${activeExam.questions.length} سؤال (نسبة النجاح ${activeExam.passPercent}%)`
                        : `${answeredCount} of ${activeExam.questions.length} answered (Pass threshold: ${activeExam.passPercent}%)`}
                    </p>
                  </div>
                  {isExamSubmitted && (
                    <button
                      type="button"
                      data-testid="retake-theory-exam-btn"
                      onClick={handleRetakeExam}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'إعادة الاختبار' : 'Retake Test'}</span>
                    </button>
                  )}
                </div>

                {isExamSubmitted && (
                  <div
                    data-testid="theory-exam-result-banner"
                    className={`p-4 rounded-2xl border space-y-1 ${
                      examPassed
                        ? 'bg-[#E6F6EE] border-[#A6E2C4] text-[#0B8A4E]'
                        : 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-sm font-extrabold flex items-center gap-1.5">
                        {examPassed ? (
                          <CheckCircle2 className="w-5 h-5 text-[#0B8A4E]" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-[#C27803]" />
                        )}
                        <span>
                          {examPassed
                            ? isRtl
                              ? 'مبروك! اجتزت الاختبار النظري بنجاح'
                              : 'Congratulations! You Passed This Driving Test'
                            : isRtl
                            ? 'راجع الإجابات وحاول مرة أخرى للوصول لـ 80%'
                            : 'Review missed rules below and try again (80% required)'}
                        </span>
                      </span>
                      <span className="text-sm font-black font-mono tabular-nums">
                        {correctCount}/{activeExam.questions.length} ({scorePct}%)
                      </span>
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  {activeExam.questions.map((q, qIdx) => {
                    const chosenId = currentExamAnswers[q.id];
                    const isCorrect = chosenId === q.correctOptionId;
                    return (
                      <div
                        key={q.id}
                        className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-3 text-xs"
                      >
                        <div className="flex items-start gap-3 flex-wrap sm:flex-nowrap">
                          {q.signCode && (
                            <TrafficSignGraphic
                              signCode={q.signCode}
                              alt={isRtl ? q.questionAr : q.questionEn}
                              size="md"
                            />
                          )}
                          <p className="font-extrabold text-[#0A1230] leading-snug text-xs sm:text-sm pt-1 flex-1">
                            <span className="text-[#0044FC] me-1.5 font-mono tabular-nums">#{qIdx + 1}</span>
                            <span>{isRtl ? q.questionAr : q.questionEn}</span>
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          {q.options.map((opt) => {
                            const isPicked = chosenId === opt.id;
                            const isRightOpt = opt.id === q.correctOptionId;

                            let styleClass =
                              'bg-white hover:bg-[#F0F2F7] border-[#E4E7EF] text-[#0A1230]';
                            if (isExamSubmitted) {
                              if (isRightOpt) {
                                styleClass =
                                  'bg-[#E6F6EE] border-[#0B8A4E] text-[#0A1230] font-bold';
                              } else if (isPicked && !isRightOpt) {
                                styleClass = 'bg-[#FDECEA] border-[#B42318] text-[#B42318]';
                              } else {
                                styleClass = 'bg-white border-[#E4E7EF] text-[#5F6582] opacity-80';
                              }
                            } else if (isPicked) {
                              styleClass =
                                'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] ring-1 ring-[#0044FC]/20 font-bold';
                            }

                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={isExamSubmitted}
                                onClick={() => handleSelectExamAnswer(q.id, opt.id)}
                                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-start transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                              >
                                {isRtl ? opt.ar : opt.en}
                              </button>
                            );
                          })}
                        </div>

                        {isExamSubmitted && (
                          <p
                            className={`text-[11px] font-semibold p-2.5 rounded-xl ${
                              isCorrect
                                ? 'bg-[#E6F6EE] text-[#0B8A4E]'
                                : 'bg-[#FFF4DC] text-[#7A4D00]'
                            }`}
                          >
                            <strong>
                              {isCorrect
                                ? isRtl
                                  ? 'إجابة صحيحة: '
                                  : 'Correct: '
                                : isRtl
                                ? 'التوضيح المروري الصحيح: '
                                : 'Explanation: '}
                            </strong>
                            {isRtl ? q.explanationAr : q.explanationEn}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {!isExamSubmitted && (
                  <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                    <span className="text-xs font-semibold text-[#5F6582]">
                      {answeredCount < activeExam.questions.length
                        ? isRtl
                          ? 'أجب على كل الأسئلة لتفعيل تصحيح الاختبار'
                          : 'Answer all questions to submit & grade'
                        : isRtl
                        ? 'جميع الأسئلة مجابة — جاهز للتصحيح'
                        : 'All questions answered — ready to grade'}
                    </span>
                    <button
                      type="button"
                      data-testid="submit-theory-exam-btn"
                      disabled={answeredCount < activeExam.questions.length}
                      onClick={handleSubmitExam}
                      className="min-h-[48px] px-6 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:bg-[#E4E7EF] disabled:text-[#5F6582] text-white text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed transition-colors shadow-[0_6px_18px_rgba(0,68,252,0.2)] yd-press"
                    >
                      {isRtl ? 'اعتماد وتصحيح الاختبار' : 'Submit & Grade Test'}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div
              data-testid="live-api-theory-exam"
              className="bg-white border border-[#E4E7EF] rounded-3xl p-4 sm:p-5 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3 flex-wrap border-b border-[#E4E7EF] pb-3">
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-[#0A1230] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-[#0044FC]" />
                    <span>
                      {isRtl
                        ? 'بنك الأسئلة المباشر والمتجدد'
                        : 'Live External Driving Theory API Question Bank'}
                    </span>
                  </h4>
                  <p className="text-xs text-[#5F6582] mt-0.5 tabular-nums">
                    {apiSourceName
                      ? isRtl
                        ? `قاعدة الأسئلة المباشرة · إجمالي الأسئلة المتاحة: ${apiCatalogTotal}`
                        : `Source: ${apiSourceName} · Total question bank: ${apiCatalogTotal}`
                      : isRtl
                      ? 'أسئلة مرورية حقيقية مع عرض الإشارات المرورية بالصور'
                      : 'Real driving theory question stream with visual sign graphics'}
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="refresh-api-questions-btn"
                  disabled={loadingApiQuestions}
                  onClick={() => loadExternalQuestions(apiCategory)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingApiQuestions ? 'animate-spin' : ''}`} />
                  <span>{isRtl ? 'مجموعة أسئلة جديدة' : 'Load New Question Set'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'signs', en: 'Traffic Signs Only', ar: 'أسئلة الإشارات المرورية' },
                  { id: 'faults', en: 'Car Safety & Faults', ar: 'الأعطال والسلامة' },
                  { id: 'rules', en: 'Road Rules', ar: 'قواعد الطريق' },
                  { id: 'all', en: 'Mixed Mock Bank', ar: 'اختبار شامل متنوع' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    data-testid={`api-cat-${cat.id}`}
                    onClick={() => {
                      const next = cat.id as 'signs' | 'faults' | 'rules' | 'all';
                      setApiCategory(next);
                      loadExternalQuestions(next);
                    }}
                    className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      apiCategory === cat.id
                        ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                        : 'bg-[#F6F7FA] hover:bg-[#F0F2F7] text-[#3D4466] border-[#E4E7EF]'
                    }`}
                  >
                    {isRtl ? cat.ar : cat.en}
                  </button>
                ))}
              </div>

              {apiSubmitted && apiQuestions.length > 0 && (
                <div className="p-4 rounded-2xl border bg-[#EBF0FF] border-[#D6E0FF] text-[#0A1230] flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-sm font-extrabold">
                    {isRtl
                      ? `نتيجتك في بنك الأسئلة: ${apiCorrectCount} من ${apiQuestions.length}`
                      : `Your API Practice Score: ${apiCorrectCount} / ${apiQuestions.length}`}
                  </span>
                  <span className="text-sm font-black font-mono tabular-nums text-[#0044FC]">{apiScorePct}%</span>
                </div>
              )}

              {loadingApiQuestions ? (
                <div className="p-8 text-center text-xs font-bold text-[#5F6582]">
                  {isRtl ? 'جاري تحميل الأسئلة من الخادم...' : 'Loading questions from Theory API...'}
                </div>
              ) : (
                <div className="space-y-3">
                  {apiQuestions.map((q, idx) => {
                    const chosen = apiAnswers[q.id];
                    const isRight = chosen === q.correctOptionId;
                    return (
                      <div key={q.id} className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-3 text-xs">
                        <div className="flex items-start gap-3 flex-wrap sm:flex-nowrap">
                          {(q.signCode || q.imageUrl) && (
                            <TrafficSignGraphic
                              signCode={q.signCode}
                              fallbackImageUrl={q.imageUrl}
                              alt={q.heading || 'Road Sign'}
                              size="md"
                            />
                          )}
                          <div className="flex-1 space-y-1">
                            <span className="text-[11px] font-bold text-[#0044FC] block">
                              {isRtl ? q.headingAr || q.heading : q.heading}
                            </span>
                            <p className="font-extrabold text-[#0A1230] text-xs sm:text-sm leading-snug">
                              <span className="text-[#0044FC] me-1.5 font-mono tabular-nums">#{idx + 1}</span>
                              {isRtl ? q.questionAr || q.questionEn : q.questionEn}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {q.options.map((opt) => {
                            const picked = chosen === opt.id;
                            const rightOpt = opt.id === q.correctOptionId;
                            let cls = 'bg-white hover:bg-[#F0F2F7] border-[#E4E7EF] text-[#0A1230]';
                            if (apiSubmitted) {
                              if (rightOpt) cls = 'bg-[#E6F6EE] border-[#0B8A4E] text-[#0A1230] font-bold';
                              else if (picked) cls = 'bg-[#FDECEA] border-[#B42318] text-[#B42318]';
                              else cls = 'bg-white border-[#E4E7EF] text-[#5F6582] opacity-80';
                            } else if (picked) {
                              cls = 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] font-bold';
                            }
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                disabled={apiSubmitted}
                                onClick={() => setApiAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                                className={`w-full min-h-[42px] px-3 py-2 rounded-xl border text-start transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                              >
                                {isRtl ? opt.ar || opt.en : opt.en}
                              </button>
                            );
                          })}
                        </div>

                        {apiSubmitted && (q.explanationEn || q.explanationAr) && (
                          <p
                            className={`text-[11px] font-semibold p-2.5 rounded-xl ${
                              isRight ? 'bg-[#E6F6EE] text-[#0B8A4E]' : 'bg-[#FFF4DC] text-[#7A4D00]'
                            }`}
                          >
                            {isRtl ? q.explanationAr || q.explanationEn : q.explanationEn}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {apiQuestions.length > 0 && !apiSubmitted && !loadingApiQuestions && (
                <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                  <span className="text-xs font-semibold text-[#5F6582] tabular-nums">
                    {apiAnsweredCount}/{apiQuestions.length} {isRtl ? 'أسئلة مجابة' : 'answered'}
                  </span>
                  <button
                    type="button"
                    data-testid="submit-api-exam-btn"
                    disabled={apiAnsweredCount < apiQuestions.length}
                    onClick={() => setApiSubmitted(true)}
                    className="min-h-[48px] px-6 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] disabled:bg-[#E4E7EF] disabled:text-[#5F6582] text-white text-xs font-extrabold cursor-pointer disabled:cursor-not-allowed transition-colors shadow-[0_6px_18px_rgba(0,68,252,0.2)] yd-press"
                  >
                    {isRtl ? 'تصحيح الأسئلة' : 'Grade API Practice Test'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
