import React, { useMemo, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { SkillItem } from '@core/types';

type SkillCategory = SkillItem['category'];
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Compass,
  Layers,
  Lock,
  ShieldCheck,
  Star,
  TrendingUp,
} from 'lucide-react';
import { Button, Card, EmptyState } from '@shared/ui';

interface StudentProgressDashboardProps {
  onOpenCalendar?: (sessionNumber?: number) => void;
  onOpenBookingTab?: () => void;
  onOpenSkillPassport?: () => void;
  onRateLesson?: (sessionNumber: number) => void;
}

interface RoadmapStage {
  id: string;
  stepNumber: number;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  category?: SkillCategory;
  targetHoursCumulative: number;
}

const ROADMAP_STAGES: RoadmapStage[] = [
  {
    id: 'stage-1',
    stepNumber: 1,
    titleEn: 'Cockpit & Vehicle Fundamentals',
    titleAr: 'أساسيات القيادة والتحكم بالسيارة',
    subtitleEn: 'Mirrors, smooth braking, lane centering & pedal balance',
    subtitleAr: 'ضبط المرايا، حساسية الدواسات، والتمركز داخل الحارة',
    category: 'fundamental',
    targetHoursCumulative: 4,
  },
  {
    id: 'stage-2',
    stepNumber: 2,
    titleEn: 'Parking Precision & Bridge Ramps',
    titleAr: 'إتقان الركن ومطالع الكباري',
    subtitleEn: 'Parallel parking, 90° bays & zero-rollback hill starts',
    subtitleAr: 'الركن الموازي والعمودي والانطلاق على المطالع بأمان',
    category: 'parking',
    targetHoursCumulative: 8,
  },
  {
    id: 'stage-3',
    stepNumber: 3,
    titleEn: 'Cairo Urban Traffic & Roundabouts',
    titleAr: 'الزحام والميادين والقيادة الدفاعية',
    subtitleEn: 'Roundabout priority, U-turns & defensive spacing',
    subtitleAr: 'الميادين الرئيسية، اليوتيرن، وتوقع حركة الطريق الدفاعية',
    category: 'traffic',
    targetHoursCumulative: 14,
  },
  {
    id: 'stage-4',
    stepNumber: 4,
    titleEn: 'Ring Road, Highway & Night Mastery',
    titleAr: 'الطرق السريعة والدائري والقيادة الليلية',
    subtitleEn: 'High-speed merging, blind-spot discipline & headlight glare control',
    subtitleAr: 'الاندماج على المحاور السريعة، النقاط العمياء والقيادة الليلية',
    category: 'advanced',
    targetHoursCumulative: 18,
  },
  {
    id: 'stage-5',
    stepNumber: 5,
    titleEn: 'Driving test preparation',
    titleAr: 'جاهزية اختبار المرور والتخرج',
    subtitleEn: 'Mock exam simulation, S-curve test & alumni ecosystem unlock',
    subtitleAr: 'محاكاة اختبار المرور الرسمي والانتقال لمنظومة الخريجين',
    targetHoursCumulative: 20,
  },
];

export const StudentProgressDashboard: React.FC<StudentProgressDashboardProps> = ({
  onOpenCalendar,
  onOpenBookingTab,
  onOpenSkillPassport,
  onRateLesson,
}) => {
  const {
    studentProfile,
    skills,
    packagePass,
    activeSession,
    hasGraduated,
    language,
  } = useApp();

  const isRtl = language === 'ar';
  const [selectedCategory, setSelectedCategory] = useState<'all' | SkillCategory>('all');
  const [expandedStageId, setExpandedStageId] = useState<string>('stage-1');

  const totalHours = Math.max(1, studentProfile.totalRequiredHours || 20);
  const completedHours = Math.max(0, studentProfile.completedHours || 0);
  const hoursPercent = Math.min(100, Math.round((completedHours / totalHours) * 100));
  const remainingHours = Math.max(0, totalHours - completedHours);

  const masteredCount = skills.filter((s) => s.mastered).length;
  const totalSkills = Math.max(1, skills.length);
  const skillsPercent = Math.round((masteredCount / totalSkills) * 100);
  const avgSkillScore =
    skills.length > 0
      ? (skills.reduce((acc, s) => acc + (s.score || 0), 0) / skills.length).toFixed(1)
      : '0.0';

  const readinessPercent = Math.min(
    100,
    Math.round(hoursPercent * 0.55 + skillsPercent * 0.45)
  );

  const packageSessions = packagePass?.sessions || [];
  const completedPkgSessions = packageSessions.filter((s) => s.status === 'completed').length;
  const scheduledPkgSessions = packageSessions.filter(
    (s) => s.status === 'scheduled' || s.status === 'confirmed' || s.status === 'requested'
  ).length;
  const openPkgSessions = packageSessions.filter((s) => s.status === 'pending_booking').length;

  // Radial SVG gauge metrics
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (readinessPercent / 100) * circumference;

  // Compute stage statuses dynamically from real skills + completedHours
  const computedStages = useMemo(() => {
    let foundCurrent = false;
    return ROADMAP_STAGES.map((stage, idx) => {
      const linkedSkills: SkillItem[] = stage.category
        ? skills.filter((s) => s.category === stage.category)
        : [];
      const linkedMastered = linkedSkills.filter((s) => s.mastered).length;

      let stagePercent: number;
      if (stage.category && linkedSkills.length > 0) {
        const skillRatio = linkedMastered / linkedSkills.length;
        const prevThreshold = idx === 0 ? 0 : ROADMAP_STAGES[idx - 1].targetHoursCumulative;
        const stageSpan = Math.max(1, stage.targetHoursCumulative - prevThreshold);
        const hourRatio = Math.min(1, Math.max(0, (completedHours - prevThreshold) / stageSpan));
        stagePercent = Math.round((skillRatio * 0.65 + hourRatio * 0.35) * 100);
      } else {
        stagePercent = hasGraduated ? 100 : Math.min(95, Math.round((completedHours / totalHours) * 100));
      }

      const isCompleted =
        stage.id === 'stage-5'
          ? hasGraduated || (completedHours >= totalHours && masteredCount === skills.length)
          : (linkedSkills.length > 0 && linkedMastered === linkedSkills.length) ||
            completedHours >= stage.targetHoursCumulative;

      let state: 'completed' | 'active' | 'upcoming' = 'upcoming';
      if (isCompleted) {
        state = 'completed';
        stagePercent = 100;
      } else if (!foundCurrent) {
        state = 'active';
        foundCurrent = true;
      }

      return {
        ...stage,
        linkedSkills,
        linkedMastered,
        stagePercent,
        state,
      };
    });
  }, [skills, completedHours, totalHours, hasGraduated, masteredCount]);

  const filteredSkills =
    selectedCategory === 'all'
      ? skills
      : skills.filter((s) => s.category === selectedCategory);

  const categoryLabels: Record<'all' | SkillCategory, { en: string; ar: string }> = {
    all: { en: 'All Skills', ar: 'كل المهارات' },
    fundamental: { en: 'Fundamentals', ar: 'الأساسيات' },
    parking: { en: 'Parking', ar: 'الركن' },
    traffic: { en: 'Traffic', ar: 'الزحام' },
    advanced: { en: 'Highway', ar: 'الطرق السريعة' },
  };

  if (!packagePass || !packagePass.instructorId) {
    return (
      <div data-testid="student-progress-locked" className="pb-6 dm-animate-in">
        <Card padding="md" className="border-[#E4E7EF] text-center space-y-3 py-8">
          <div className="w-12 h-12 rounded-2xl bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="font-extrabold text-sm text-[#0A1230]">
              {isRtl ? 'يبدأ تتبع التقدم بعد اختيار المدرب والدفع' : 'Progress Tracking Unlocks After Driver Selection & Payment'}
            </h3>
            <p className="text-xs text-[#5F6582] leading-relaxed">
              {isRtl
                ? 'اختر الباقة والمدرب المناسب وأكمل عملية الدفع أولاً لتفعيل لوحة تقدمك وخريطة المهارات.'
                : 'Select your coach and complete package payment first to unlock your training hours, skill mastery checklist, and Moroor readiness roadmap.'}
            </p>
          </div>
          {onOpenBookingTab && (
            <div className="pt-1">
              <Button type="button" onClick={onOpenBookingTab}>
                {isRtl ? 'اختيار المدرب وإتمام الدفع' : 'Select Coach & Pay'}
              </Button>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div data-testid="student-progress-dashboard" className="space-y-4 pb-6 dm-animate-in">
      {/* 1. Hero Readiness & Hours Summary */}
      <Card padding="lg" className="border-[#D6E0FF] bg-gradient-to-br from-white via-white to-[#EBF0FF]/55 rounded-[24px] yd-card-shadow">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          {/* Circular Readiness Ring */}
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke="#EBF0FF"
                strokeWidth="8"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={hasGraduated ? '#0B8A4E' : '#0044FC'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                data-testid="progress-readiness-percent"
                className="text-xl font-black font-mono tabular-nums text-[#0A1230]"
              >
                {readinessPercent}%
              </span>
              <span className="text-[10px] font-bold text-[#5F6582] uppercase tracking-wide">
                {isRtl ? 'الجاهزية' : 'Readiness'}
              </span>
            </div>
          </div>

          {/* Headline & Actions */}
          <div className="flex-1 text-center sm:text-start space-y-2 min-w-0">
            <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs font-bold text-[#0044FC]">
              <TrendingUp className="w-4 h-4 shrink-0" />
              <span>{isRtl ? 'لوحة تقدم المتدرب وخريطة التعلم' : 'Student Progress & Learning Roadmap'}</span>
            </div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#0A1230]">
              {hasGraduated
                ? isRtl
                  ? 'مبارك! أتممت رحلة التأهيل لاختبار المرور'
                  : 'Congratulations — License Readiness Achieved'
                : isRtl
                ? `أتممت ${completedHours} من أصل ${totalHours} ساعة تدريبية`
                : `${completedHours} of ${totalHours} Practical Hours Completed`}
            </h3>
            <p className="text-xs text-[#5F6582] leading-relaxed">
              {hasGraduated
                ? isRtl
                  ? 'يمكنك متابعة الصيانة وخدمة الإنقاذ وكراج سيارتك في منظومة دريفو لايف.'
                  : 'All curriculum milestones completed. Well done.'
                : isRtl
                ? `متبقي ${remainingHours} ساعة و ${Math.max(0, skills.length - masteredCount)} مهارات لإتمام الجاهزية لاختبار المرور.`
                : `${remainingHours} hrs and ${Math.max(0, skills.length - masteredCount)} skills remaining to official Moroor test readiness.`}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              {packagePass && onOpenCalendar && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => onOpenCalendar()}
                  leftIcon={<Calendar className="w-3.5 h-3.5" />}
                >
                  {isRtl ? 'حجز الحصة التالية' : 'Schedule Next Slot'}
                </Button>
              )}
              {!packagePass && onOpenBookingTab && (
                <Button
                  size="sm"
                  variant="primary"
                  onClick={onOpenBookingTab}
                  leftIcon={<BookOpen className="w-3.5 h-3.5" />}
                >
                  {isRtl ? 'استعراض الباقات والمدربين' : 'Explore Packages & Coaches'}
                </Button>
              )}
              {onOpenSkillPassport && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onOpenSkillPassport}
                  leftIcon={<Award className="w-3.5 h-3.5 text-[#C27803]" />}
                >
                  {isRtl ? 'جواز المهارات الرقمي' : 'Skill Passport'}
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* 3 Single-Level Metric Columns */}
        <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-[#E4E7EF]">
          <div className="p-3 rounded-xl bg-white border border-[#E4E7EF]">
            <span className="text-[11px] font-semibold text-[#5F6582] block">
              {isRtl ? 'الساعات المنجزة' : 'Lesson Hours'}
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span
                data-testid="progress-completed-hours"
                className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#0A1230]"
              >
                {completedHours}
              </span>
              <span className="text-xs font-mono text-[#5F6582]">/ {totalHours}h</span>
            </div>
            <div className="w-full h-1.5 bg-[#F0F2F7] rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-[#0044FC] rounded-full transition-all duration-500"
                style={{ width: `${hoursPercent}%` }}
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-[#E4E7EF]">
            <span className="text-[11px] font-semibold text-[#5F6582] block">
              {isRtl ? 'المهارات المتقنة' : 'Skills Mastered'}
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span
                data-testid="progress-mastered-skills"
                className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#0B8A4E]"
              >
                {masteredCount}
              </span>
              <span className="text-xs font-mono text-[#5F6582]">/ {skills.length}</span>
            </div>
            <span className="text-[10px] text-[#5F6582] font-medium block mt-1.5 tabular-nums">
              {isRtl ? `متوسط التقييم ${avgSkillScore}/5` : `Avg score ${avgSkillScore}/5`}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-white border border-[#E4E7EF]">
            <span className="text-[11px] font-semibold text-[#5F6582] block">
              {isRtl ? 'حصص الباقة' : 'Package Lessons'}
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <span className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-[#0044FC]">
                {completedPkgSessions}
              </span>
              <span className="text-xs font-mono text-[#5F6582]">
                / {packagePass ? packagePass.totalSessions : 0}
              </span>
            </div>
            <span className="text-[10px] text-[#5F6582] font-medium block mt-1.5 truncate tabular-nums">
              {packagePass
                ? isRtl
                  ? `${scheduledPkgSessions} مجدولة · ${openPkgSessions} متاحة`
                  : `${scheduledPkgSessions} booked · ${openPkgSessions} open`
                : isRtl
                ? 'لا توجد باقة نشطة'
                : 'No active pass'}
            </span>
          </div>
        </div>
      </Card>

      {/* 2. Interactive Learning Journey Roadmap */}
      <Card padding="md" className="space-y-3.5" data-testid="learning-roadmap-stepper">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#0044FC]" />
              <span>{isRtl ? 'خارطة طريق رحلة التعلم (٥ مراحل)' : '5-Stage Learning Journey Roadmap'}</span>
            </h4>
            <p className="text-[11px] text-[#5F6582] mt-0.5">
              {isRtl
                ? 'مسارك المتدرج من التحكم بالسيارة حتى اجتياز اختبار المرور الرسمي'
                : 'Your structured milestone path from fundamentals to official license readiness'}
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums font-bold text-[#0044FC]">
            {computedStages.filter((s) => s.state === 'completed').length} / {computedStages.length}{' '}
            {isRtl ? 'مراحل منجزة' : 'stages cleared'}
          </span>
        </div>

        <div className="space-y-2.5">
          {computedStages.map((stage, index) => {
            const isExpanded = expandedStageId === stage.id;
            const isLast = index === computedStages.length - 1;

            return (
              <div key={stage.id} className="relative flex gap-3">
                {/* Vertical Timeline Spine + Step Indicator */}
                <div className="flex flex-col items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpandedStageId(isExpanded ? '' : stage.id)}
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-extrabold border-2 transition-colors cursor-pointer ${
                      stage.state === 'completed'
                        ? 'bg-[#0B8A4E] border-[#0B8A4E] text-white'
                        : stage.state === 'active'
                        ? 'bg-[#0044FC] border-[#0044FC] text-white ring-4 ring-[#D6E0FF]'
                        : 'bg-white border-[#C9CEDB] text-[#5F6582]'
                    }`}
                  >
                    {stage.state === 'completed' ? (
                      <Check className="w-4 h-4 stroke-[3]" />
                    ) : (
                      stage.stepNumber
                    )}
                  </button>
                  {!isLast && (
                    <div
                      className={`w-0.5 flex-1 my-1 rounded-full ${
                        stage.state === 'completed' ? 'bg-[#0B8A4E]/45' : 'bg-[#E4E7EF]'
                      }`}
                    />
                  )}
                </div>

                {/* Stage Content Row */}
                <div className="flex-1 pb-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setExpandedStageId(isExpanded ? '' : stage.id)}
                    className={`w-full text-start p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      stage.state === 'active'
                        ? 'bg-[#EBF0FF]/55 border-[#D6E0FF]'
                        : stage.state === 'completed'
                        ? 'bg-[#E6F6EE]/50 border-[#0B8A4E]/30'
                        : 'bg-[#F6F7FA] border-[#E4E7EF] hover:border-[#C9CEDB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-[#0A1230]">
                            {isRtl ? stage.titleAr : stage.titleEn}
                          </span>
                          <span
                            className={`text-[10px] font-bold ${
                              stage.state === 'completed'
                                ? 'text-[#0B8A4E]'
                                : stage.state === 'active'
                                ? 'text-[#0044FC]'
                                : 'text-[#5F6582]'
                            }`}
                          >
                            ·{' '}
                            {stage.state === 'completed'
                              ? isRtl
                                ? 'مكتملة'
                                : 'Completed'
                              : stage.state === 'active'
                              ? isRtl
                                ? 'المرحلة الحالية'
                                : 'Active Focus'
                              : isRtl
                              ? 'قادمة'
                              : 'Upcoming'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5F6582] mt-0.5 leading-snug">
                          {isRtl ? stage.subtitleAr : stage.subtitleEn}
                        </p>
                      </div>

                      <div className="text-end shrink-0">
                        <span className="font-mono tabular-nums text-xs font-extrabold text-[#0A1230] block">
                          {stage.stagePercent}%
                        </span>
                        <span className="text-[10px] font-mono text-[#5F6582]">
                          {stage.targetHoursCumulative}h {isRtl ? 'هدف' : 'goal'}
                        </span>
                      </div>
                    </div>

                    {/* Stage Progress Bar */}
                    <div className="w-full h-1.5 bg-white/90 border border-[#E4E7EF] rounded-full overflow-hidden mt-2.5">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          stage.state === 'completed'
                            ? 'bg-[#0B8A4E]'
                            : stage.state === 'active'
                            ? 'bg-[#0044FC]'
                            : 'bg-[#C9CEDB]'
                        }`}
                        style={{ width: `${stage.stagePercent}%` }}
                      />
                    </div>
                  </button>

                  {/* Expanded Stage Linked Skills */}
                  {isExpanded && stage.linkedSkills.length > 0 && (
                    <div className="mt-2 p-3 rounded-xl bg-white border border-[#E4E7EF] space-y-2">
                      <span className="text-[11px] font-bold text-[#3D4466] block">
                        {isRtl
                          ? `المهارات المرتبطة بهذه المرحلة (${stage.linkedMastered}/${stage.linkedSkills.length}):`
                          : `Milestone Skills (${stage.linkedMastered}/${stage.linkedSkills.length} mastered):`}
                      </span>
                      <div className="space-y-1.5">
                        {stage.linkedSkills.map((sk) => (
                          <div
                            key={sk.id}
                            className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#E4E7EF]/60 last:border-b-0"
                          >
                            <div
                              
                              
                              className="flex items-center gap-2 text-start"
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                                  sk.mastered
                                    ? 'bg-[#0B8A4E] border-[#0B8A4E] text-white'
                                    : 'bg-white border-[#C9CEDB]'
                                }`}
                              >
                                {sk.mastered && <Check className="w-3 h-3 stroke-[3]" />}
                              </span>
                              <span
                                className={`font-semibold ${
                                  sk.mastered ? 'text-[#0A1230]' : 'text-[#5F6582]'
                                }`}
                              >
                                {isRtl ? sk.nameAr : sk.name}
                              </span>
                            </div>
                            <span className="font-mono tabular-nums text-[11px] font-bold text-[#B45309] shrink-0">
                              {sk.score}/5 ★
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 3. Interactive Skills Mastery Matrix */}
      <Card padding="md" className="space-y-3.5" data-testid="skills-mastery-matrix">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0B8A4E]" />
              <span>{isRtl ? 'مصفوفة إتقان مهارات القيادة' : 'Skills Mastery & Proficiency Matrix'}</span>
            </h4>
            <p className="text-[11px] text-[#5F6582] mt-0.5">
              {isRtl
                ? 'اضغط على أي مهارة لتحديث حالة الإتقان أو تقييم الكفاءة من ١ إلى ٥'
                : 'Tap any skill to mark mastery or adjust your 1–5 proficiency score'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#E9ECF3] rounded-[16px] overflow-x-auto no-scrollbar">
            {(['all', 'fundamental', 'parking', 'traffic', 'advanced'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-[12px] border text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                    : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
                }`}
              >
                {isRtl ? categoryLabels[cat].ar : categoryLabels[cat].en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredSkills.map((sk) => (
            <div
              key={sk.id}
              data-testid={`skill-card-${sk.id}`}
              className={`p-3.5 rounded-2xl border transition-colors space-y-2.5 ${
                sk.mastered
                  ? 'bg-[#E6F6EE]/50 border-[#0B8A4E]/30'
                  : 'bg-[#F6F7FA] border-[#E4E7EF]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  
                  
                  className="flex items-start gap-2.5 text-start flex-1 min-w-0"
                >
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors shrink-0 mt-0.5 ${
                      sk.mastered
                        ? 'bg-[#0B8A4E] border-[#0B8A4E] text-white'
                        : 'bg-white border-[#C9CEDB]'
                    }`}
                  >
                    {sk.mastered && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-[#0A1230] block">
                      {isRtl ? sk.nameAr : sk.name}
                    </span>
                    <span className="text-[11px] text-[#5F6582] block mt-0.5">
                      {isRtl ? categoryLabels[sk.category].ar : categoryLabels[sk.category].en}
                      {sk.lastPracticed ? (
                        <>
                          {' '}
                          · <span dir="ltr">{sk.lastPracticed}</span>
                        </>
                      ) : null}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold shrink-0 ${
                    sk.mastered ? 'text-[#0B8A4E]' : 'text-[#B45309]'
                  }`}
                >
                  {sk.mastered
                    ? isRtl
                      ? 'متقنة ✓'
                      : 'Mastered'
                    : isRtl
                    ? 'قيد التدريب'
                    : 'In Training'}
                </span>
              </div>

              {/* 1–5 Interactive Proficiency Bars */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10px] font-semibold text-[#5F6582]">
                  {isRtl ? 'مستوى التقييم:' : 'Score:'}
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <div
                      key={lvl}
                      className={`w-6 h-5 rounded text-[10px] font-mono tabular-nums font-bold transition-colors ${
                        lvl <= sk.score
                          ? sk.mastered
                            ? 'bg-[#0B8A4E] text-white'
                            : 'bg-[#0044FC] text-white'
                          : 'bg-white border border-[#E4E7EF] text-[#5F6582]'
                      }`}
                    >
                      {lvl}
                    </div>
                  ))}
                </div>
              </div>

              {sk.notes && (
                <p className="text-[11px] text-[#3D4466] leading-snug pt-1.5 border-t border-[#E4E7EF]">
                  “{sk.notes}”
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* 4. Real Session Timeline (Driven by PackagePass or ActiveSession) */}
      <Card padding="md" className="space-y-3" data-testid="student-sessions-timeline">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-extrabold text-[#0A1230] flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-[#0044FC]" />
            <span>{isRtl ? 'الجدول الزمني للحصص العملية' : 'Practical Sessions Timeline'}</span>
          </h4>
          {packagePass && (
            <span className="text-[11px] font-mono tabular-nums font-bold text-[#5F6582]">
              {completedPkgSessions}/{packagePass.totalSessions} {isRtl ? 'مكتملة' : 'done'}
            </span>
          )}
        </div>

        {packagePass && packagePass.sessions.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {packagePass.sessions.map((sess) => {
              const isDone = sess.status === 'completed';
              const isConfirmed = sess.status === 'confirmed';
              const isSched = sess.status === 'scheduled' || sess.status === 'requested';
              return (
                <div
                  key={sess.sessionNumber}
                  className={`p-3 rounded-xl border flex items-start justify-between gap-2.5 text-xs ${
                    isDone
                      ? 'bg-[#E6F6EE]/50 border-[#0B8A4E]/30'
                      : isConfirmed || isSched
                      ? 'bg-[#EBF0FF]/55 border-[#D6E0FF]'
                      : 'bg-[#F6F7FA] border-[#E4E7EF]'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg font-mono tabular-nums font-extrabold text-xs flex items-center justify-center shrink-0 ${
                        isDone
                          ? 'bg-[#0B8A4E] text-white'
                          : isConfirmed || isSched
                          ? 'bg-[#0044FC] text-white'
                          : 'bg-white border border-[#C9CEDB] text-[#5F6582]'
                      }`}
                    >
                      #{sess.sessionNumber}
                    </span>
                    <div className="min-w-0">
                      <span className="font-bold text-[#0A1230] block truncate">
                        {isRtl ? sess.targetFocusAr : sess.targetFocus}
                      </span>
                      <span className="text-[11px] text-[#5F6582] block mt-0.5 tabular-nums" dir="ltr">
                        {sess.scheduledDate
                          ? `${sess.scheduledDate} · ${sess.scheduledTime || ''}`
                          : isRtl
                          ? 'لم يُحدد الموعد بعد'
                          : 'Slot not scheduled yet'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0B8A4E] mt-0.5" />
                    ) : sess.status === 'pending_booking' && onOpenCalendar ? (
                      <button
                        type="button"
                        onClick={() => onOpenCalendar(sess.sessionNumber)}
                        className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold text-[#0044FC] hover:bg-[#EBF0FF] cursor-pointer"
                      >
                        {isRtl ? 'احجز' : 'Book'}
                      </button>
                    ) : (
                      <span className="text-[10px] font-bold text-[#0044FC]">
                        {isConfirmed
                          ? isRtl
                            ? 'مؤكدة'
                            : 'Confirmed'
                          : sess.status === 'requested'
                          ? isRtl
                            ? 'بانتظار التأكيد'
                            : 'Requested'
                          : isRtl
                          ? 'مجدولة'
                          : 'Scheduled'}
                      </span>
                    )}

                    {sess.feedbackScore ? (
                      <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#C27803] tabular-nums">
                        <Star className="w-3 h-3 fill-[#FFB547] text-[#FFB547]" />
                        <span>{sess.feedbackScore}/5</span>
                      </span>
                    ) : (isDone || isConfirmed) && onRateLesson ? (
                      <button
                        type="button"
                        data-testid={`timeline-rate-lesson-${sess.sessionNumber}`}
                        onClick={() => onRateLesson(sess.sessionNumber)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#FFF4DC] hover:bg-[#FCE8B8] text-[#7A4D00] border border-[#F5DFA8] font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <Star className="w-3 h-3 fill-[#FFB547] text-[#C27803]" />
                        <span>{isRtl ? 'تقييم الحصة' : 'Rate Lesson'}</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        ) : activeSession && activeSession.status !== 'cancelled' ? (
          <div className="p-3.5 rounded-xl bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-bold text-[#0A1230] block">
                {isRtl
                  ? `حصة نشطة مع ${activeSession.instructorNameAr || activeSession.instructorName}`
                  : `Active Session with ${activeSession.instructorName}`}
              </span>
              <span className="text-[11px] text-[#3D4466] block mt-0.5 tabular-nums" dir="ltr">
                {activeSession.date} · {activeSession.timeSlot || activeSession.time}
              </span>
            </div>
            <span className="text-[11px] font-bold text-[#0B8A4E]">
              {isRtl ? 'مؤكدة ✓' : 'Confirmed ✓'}
            </span>
          </div>
        ) : (
          <EmptyState
            icon={<Calendar className="w-5 h-5 text-[#0044FC]" />}
            title={isRtl ? 'لم يتم تفعيل باقة حصص بعد' : 'No Active Lesson Package Yet'}
            description={
              isRtl
                ? 'اختر باقة التدريب والكابتن المناسب لبدء جدولة حصصك الـ 10 وتتبع كل حصة هنا.'
                : 'Select a training package and verified coach to unlock your interactive session timeline.'
            }
            actionLabel={onOpenBookingTab ? (isRtl ? 'اختيار باقة ومدرب' : 'Choose Package & Coach') : undefined}
            onAction={onOpenBookingTab}
          />
        )}
      </Card>
    </div>
  );
};
