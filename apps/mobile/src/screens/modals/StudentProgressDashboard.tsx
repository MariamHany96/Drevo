import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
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
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import type { SkillItem } from '../../core/types';
import { DrevoButton } from '../../components/UiControls';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

type SkillCategory = SkillItem['category'];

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

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (readinessPercent / 100) * circumference;

  const computedStages = useMemo(() => {
    let foundCurrent = false;
    return ROADMAP_STAGES.map((stage, idx) => {
      const linkedSkills: SkillItem[] = stage.category
        ? skills.filter((s) => s.category === stage.category)
        : [];
      const linkedMastered = linkedSkills.filter((s) => s.mastered).length;

      let stagePercent = 0;
      if (stage.category && linkedSkills.length > 0) {
        const skillRatio = linkedMastered / linkedSkills.length;
        const prevThreshold = idx === 0 ? 0 : ROADMAP_STAGES[idx - 1].targetHoursCumulative;
        const stageSpan = Math.max(1, stage.targetHoursCumulative - prevThreshold);
        const hourRatio = Math.min(1, Math.max(0, (completedHours - prevThreshold) / stageSpan));
        stagePercent = Math.round((skillRatio * 0.65 + hourRatio * 0.35) * 100);
      } else {
        stagePercent = hasGraduated
          ? 100
          : Math.min(95, Math.round((completedHours / totalHours) * 100));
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
      <View style={styles.lockedCard}>
        <View style={styles.lockedIcon}>
          <Lock size={24} color={DREVO_COLORS.cobalt} />
        </View>
        <Text style={styles.lockedTitle}>
          {isRtl
            ? 'يبدأ تتبع التقدم بعد اختيار المدرب والدفع'
            : 'Progress Tracking Unlocks After Driver Selection & Payment'}
        </Text>
        <Text style={styles.lockedDesc}>
          {isRtl
            ? 'اختر الباقة والمدرب المناسب وأكمل عملية الدفع أولاً لتفعيل لوحة تقدمك وخريطة المهارات.'
            : 'Select your coach and complete package payment first to unlock your training hours, skill mastery checklist, and Moroor readiness roadmap.'}
        </Text>
        {onOpenBookingTab ? (
          <DrevoButton isRtl={isRtl} onPress={onOpenBookingTab}>
            {isRtl ? 'اختيار المدرب وإتمام الدفع' : 'Select Coach & Pay'}
          </DrevoButton>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* 1. Hero Readiness & Hours Summary */}
      <View style={styles.heroCard}>
        <View style={[styles.heroTopRow, rtlRow(isRtl)]}>
          <View style={styles.ringWrap}>
            <Svg width={104} height={104} viewBox="0 0 100 100">
              <Circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={DREVO_COLORS.cobaltSoft}
                strokeWidth="8"
              />
              <Circle
                cx="50"
                cy="50"
                r={radius}
                fill="none"
                stroke={hasGraduated ? DREVO_COLORS.emeraldBright : DREVO_COLORS.cobalt}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                rotation="-90"
                origin="50, 50"
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.ringPercent, styles.tabular]}>{readinessPercent}%</Text>
              <Text style={styles.ringLabel}>{isRtl ? 'الجاهزية' : 'READINESS'}</Text>
            </View>
          </View>

          <View style={styles.heroInfo}>
            <View style={[styles.heroKickerRow, rtlRow(isRtl)]}>
              <TrendingUp size={15} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.heroKicker, rtlText(isRtl)]}>
                {isRtl ? 'لوحة تقدم المتدرب وخريطة التعلم' : 'Student Progress & Learning Roadmap'}
              </Text>
            </View>
            <Text style={[styles.heroTitle, rtlText(isRtl)]}>
              {hasGraduated
                ? isRtl
                  ? 'مبارك! أتممت رحلة التأهيل لاختبار المرور'
                  : 'Congratulations — License Readiness Achieved'
                : isRtl
                ? `أتممت ${completedHours} من أصل ${totalHours} ساعة تدريبية`
                : `${completedHours} of ${totalHours} Practical Hours Completed`}
            </Text>
            <Text style={[styles.heroDesc, rtlText(isRtl)]}>
              {hasGraduated
                ? isRtl
                  ? 'يمكنك متابعة الصيانة وخدمة الإنقاذ وكراج سيارتك في منظومة دريفو لايف.'
                  : 'All curriculum milestones completed. Well done.'
                : isRtl
                ? `متبقي ${remainingHours} ساعة و ${Math.max(0, skills.length - masteredCount)} مهارات لإتمام الجاهزية لاختبار المرور.`
                : `${remainingHours} hrs and ${Math.max(0, skills.length - masteredCount)} skills remaining to official Moroor test readiness.`}
            </Text>
          </View>
        </View>

        <View style={[styles.heroBtnsRow, rtlRow(isRtl)]}>
          {packagePass && onOpenCalendar ? (
            <DrevoButton
              size="sm"
              variant="primary"
              isRtl={isRtl}
              onPress={() => onOpenCalendar()}
              leftIcon={<Calendar size={14} color="#FFFFFF" />}
            >
              {isRtl ? 'حجز الحصة التالية' : 'Schedule Next Slot'}
            </DrevoButton>
          ) : !packagePass && onOpenBookingTab ? (
            <DrevoButton
              size="sm"
              variant="primary"
              isRtl={isRtl}
              onPress={onOpenBookingTab}
              leftIcon={<BookOpen size={14} color="#FFFFFF" />}
            >
              {isRtl ? 'استعراض الباقات والمدربين' : 'Explore Packages & Coaches'}
            </DrevoButton>
          ) : null}

          {onOpenSkillPassport ? (
            <DrevoButton
              size="sm"
              variant="outline"
              isRtl={isRtl}
              onPress={onOpenSkillPassport}
              leftIcon={<Award size={14} color={DREVO_COLORS.amberIcon} />}
            >
              {isRtl ? 'جواز المهارات الرقمي' : 'Skill Passport'}
            </DrevoButton>
          ) : null}
        </View>

        {/* 3 Single-Level Metric Columns */}
        <View style={[styles.metricsRow, rtlRow(isRtl)]}>
          <View style={styles.metricTile}>
            <Text style={[styles.metricTileLabel, rtlText(isRtl)]}>
              {isRtl ? 'الساعات المنجزة' : 'Lesson Hours'}
            </Text>
            <View style={[styles.metricValRow, rtlRow(isRtl)]}>
              <Text style={[styles.metricBigVal, styles.tabular]}>{completedHours}</Text>
              <Text style={[styles.metricSmallDenom, styles.tabular]}>/ {totalHours}h</Text>
            </View>
            <View style={styles.miniBarTrack}>
              <View style={[styles.miniBarFillBlue, { width: `${hoursPercent}%` }]} />
            </View>
          </View>

          <View style={styles.metricTile}>
            <Text style={[styles.metricTileLabel, rtlText(isRtl)]}>
              {isRtl ? 'المهارات المتقنة' : 'Skills Mastered'}
            </Text>
            <View style={[styles.metricValRow, rtlRow(isRtl)]}>
              <Text
                style={[styles.metricBigVal, styles.tabular, { color: DREVO_COLORS.emeraldBright }]}
              >
                {masteredCount}
              </Text>
              <Text style={[styles.metricSmallDenom, styles.tabular]}>/ {skills.length}</Text>
            </View>
            <Text style={[styles.metricSubNote, styles.tabular, rtlText(isRtl)]}>
              {isRtl ? `متوسط التقييم ${avgSkillScore}/5` : `Avg score ${avgSkillScore}/5`}
            </Text>
          </View>

          <View style={styles.metricTile}>
            <Text style={[styles.metricTileLabel, rtlText(isRtl)]}>
              {isRtl ? 'حصص الباقة' : 'Package Lessons'}
            </Text>
            <View style={[styles.metricValRow, rtlRow(isRtl)]}>
              <Text style={[styles.metricBigVal, styles.tabular, { color: DREVO_COLORS.cobalt }]}>
                {completedPkgSessions}
              </Text>
              <Text style={[styles.metricSmallDenom, styles.tabular]}>
                / {packagePass.totalSessions}
              </Text>
            </View>
            <Text style={[styles.metricSubNote, styles.tabular, rtlText(isRtl)]} numberOfLines={1}>
              {isRtl
                ? `${scheduledPkgSessions} مجدولة · ${openPkgSessions} متاحة`
                : `${scheduledPkgSessions} booked · ${openPkgSessions} open`}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. Interactive Learning Journey Roadmap */}
      <View style={styles.sectionCard}>
        <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={[styles.sectionTitleRow, rtlRow(isRtl)]}>
              <Compass size={16} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
                {isRtl ? 'خارطة طريق رحلة التعلم (٥ مراحل)' : '5-Stage Learning Journey Roadmap'}
              </Text>
            </View>
            <Text style={[styles.sectionSub, rtlText(isRtl)]}>
              {isRtl
                ? 'مسارك المتدرج من التحكم بالسيارة حتى اجتياز اختبار المرور الرسمي'
                : 'Your structured milestone path from fundamentals to official license readiness'}
            </Text>
          </View>
          <Text style={[styles.clearedCount, styles.tabular]}>
            {computedStages.filter((s) => s.state === 'completed').length} / {computedStages.length}{' '}
            {isRtl ? 'مراحل' : 'cleared'}
          </Text>
        </View>

        <View style={{ gap: 10 }}>
          {computedStages.map((stage, index) => {
            const isExpanded = expandedStageId === stage.id;
            const isLast = index === computedStages.length - 1;
            return (
              <View key={stage.id} style={[styles.stageRow, rtlRow(isRtl)]}>
                <View style={styles.spineCol}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setExpandedStageId(isExpanded ? '' : stage.id)}
                    style={[
                      styles.stepCircle,
                      stage.state === 'completed'
                        ? styles.stepCircleDone
                        : stage.state === 'active'
                        ? styles.stepCircleActive
                        : styles.stepCircleUpcoming,
                    ]}
                  >
                    {stage.state === 'completed' ? (
                      <Check size={14} strokeWidth={3} color="#FFFFFF" />
                    ) : (
                      <Text
                        style={[
                          styles.stepCircleText,
                          {
                            color:
                              stage.state === 'active' ? '#FFFFFF' : DREVO_COLORS.inkMuted,
                          },
                        ]}
                      >
                        {stage.stepNumber}
                      </Text>
                    )}
                  </TouchableOpacity>
                  {!isLast ? (
                    <View
                      style={[
                        styles.spineLine,
                        {
                          backgroundColor:
                            stage.state === 'completed'
                              ? DREVO_COLORS.emeraldBorder
                              : DREVO_COLORS.border,
                        },
                      ]}
                    />
                  ) : null}
                </View>

                <View style={{ flex: 1, minWidth: 0, paddingBottom: 6 }}>
                  <TouchableOpacity accessibilityRole="button"
                    activeOpacity={0.85}
                    onPress={() => setExpandedStageId(isExpanded ? '' : stage.id)}
                    style={[
                      styles.stageCard,
                      stage.state === 'active'
                        ? styles.stageCardActive
                        : stage.state === 'completed'
                        ? styles.stageCardDone
                        : styles.stageCardUpcoming,
                    ]}
                  >
                    <View style={[styles.stageTop, rtlRow(isRtl)]}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <View style={[styles.stageTitleWrap, rtlRow(isRtl)]}>
                          <Text style={[styles.stageTitle, rtlText(isRtl)]}>
                            {isRtl ? stage.titleAr : stage.titleEn}
                          </Text>
                          <Text
                            style={[
                              styles.stageStateTag,
                              {
                                color:
                                  stage.state === 'completed'
                                    ? DREVO_COLORS.emeraldBright
                                    : stage.state === 'active'
                                    ? DREVO_COLORS.cobalt
                                    : DREVO_COLORS.inkMuted,
                              },
                            ]}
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
                          </Text>
                        </View>
                        <Text style={[styles.stageSub, rtlText(isRtl)]}>
                          {isRtl ? stage.subtitleAr : stage.subtitleEn}
                        </Text>
                      </View>

                      <View style={{ alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
                        <Text style={[styles.stagePercent, styles.tabular]}>
                          {stage.stagePercent}%
                        </Text>
                        <Text style={[styles.stageGoal, styles.tabular]}>
                          {stage.targetHoursCumulative}h {isRtl ? 'هدف' : 'goal'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.stageBarTrack}>
                      <View
                        style={[
                          styles.stageBarFill,
                          {
                            width: `${stage.stagePercent}%`,
                            backgroundColor:
                              stage.state === 'completed'
                                ? DREVO_COLORS.emeraldBright
                                : stage.state === 'active'
                                ? DREVO_COLORS.cobalt
                                : DREVO_COLORS.borderStrong,
                          },
                        ]}
                      />
                    </View>
                  </TouchableOpacity>

                  {isExpanded && stage.linkedSkills.length > 0 ? (
                    <View style={styles.linkedSkillsCard}>
                      <Text style={[styles.linkedSkillsTitle, rtlText(isRtl)]}>
                        {isRtl
                          ? `المهارات المرتبطة بهذه المرحلة (${stage.linkedMastered}/${stage.linkedSkills.length}):`
                          : `Milestone Skills (${stage.linkedMastered}/${stage.linkedSkills.length} mastered):`}
                      </Text>
                      {stage.linkedSkills.map((sk) => (
                        <View key={sk.id} style={[styles.linkedSkillRow, rtlRow(isRtl)]}>
                          <TouchableOpacity
                            activeOpacity={0.75}
                            disabled
                            style={[styles.linkedSkillLeft, rtlRow(isRtl)]}
                          >
                            <View
                              style={[
                                styles.checkMini,
                                sk.mastered ? styles.checkMiniOn : styles.checkMiniOff,
                              ]}
                            >
                              {sk.mastered ? (
                                <Check size={11} strokeWidth={3} color="#FFFFFF" />
                              ) : null}
                            </View>
                            <Text
                              style={[
                                styles.linkedSkillName,
                                rtlText(isRtl),
                                {
                                  color: sk.mastered
                                    ? DREVO_COLORS.ink
                                    : DREVO_COLORS.inkMuted,
                                },
                              ]}
                            >
                              {isRtl ? sk.nameAr : sk.name}
                            </Text>
                          </TouchableOpacity>
                          <Text style={[styles.linkedSkillScore, styles.tabular]}>
                            {sk.score}/5 ★
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* 3. Interactive Skills Mastery Matrix */}
      <View style={styles.sectionCard}>
        <View style={{ gap: 10 }}>
          <View>
            <View style={[styles.sectionTitleRow, rtlRow(isRtl)]}>
              <ShieldCheck size={16} color={DREVO_COLORS.emeraldBright} />
              <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
                {isRtl ? 'مصفوفة إتقان مهارات القيادة' : 'Skills Mastery & Proficiency Matrix'}
              </Text>
            </View>
            <Text style={[styles.sectionSub, rtlText(isRtl)]}>
              {isRtl
                ? 'اضغط على أي مهارة لتحديث حالة الإتقان أو تقييم الكفاءة من ١ إلى ٥'
                : 'Tap any skill to mark mastery or adjust your 1–5 proficiency score'}
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.catSegWrap, rtlRow(isRtl)]}
          >
            {(['all', 'fundamental', 'parking', 'traffic', 'advanced'] as const).map((cat) => {
              const on = selectedCategory === cat;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={cat}
                  activeOpacity={0.85}
                  onPress={() => setSelectedCategory(cat)}
                  style={[styles.catSegBtn, on ? styles.catSegBtnOn : styles.catSegBtnOff]}
                >
                  <Text
                    style={[
                      styles.catSegText,
                      { color: on ? DREVO_COLORS.cobalt : DREVO_COLORS.inkMuted },
                    ]}
                  >
                    {isRtl ? categoryLabels[cat].ar : categoryLabels[cat].en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={{ gap: 10 }}>
          {filteredSkills.map((sk) => (
            <View
              key={sk.id}
              style={[
                styles.skillCard,
                sk.mastered ? styles.skillCardOn : styles.skillCardOff,
              ]}
            >
              <View style={[styles.skillTopRow, rtlRow(isRtl)]}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled
                  style={[styles.skillLeftBtn, rtlRow(isRtl)]}
                >
                  <View
                    style={[
                      styles.checkMed,
                      sk.mastered ? styles.checkMiniOn : styles.checkMiniOff,
                    ]}
                  >
                    {sk.mastered ? <Check size={13} strokeWidth={3} color="#FFFFFF" /> : null}
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.skillName, rtlText(isRtl)]}>
                      {isRtl ? sk.nameAr : sk.name}
                    </Text>
                    <Text style={[styles.skillCat, rtlText(isRtl)]}>
                      {isRtl ? categoryLabels[sk.category].ar : categoryLabels[sk.category].en}
                      {sk.lastPracticed ? ` · ${sk.lastPracticed}` : ''}
                    </Text>
                  </View>
                </TouchableOpacity>

                <Text
                  style={[
                    styles.skillBadgeText,
                    { color: sk.mastered ? DREVO_COLORS.emeraldBright : DREVO_COLORS.amberIcon },
                  ]}
                >
                  {sk.mastered
                    ? isRtl
                      ? 'متقنة ✓'
                      : 'Mastered'
                    : isRtl
                    ? 'قيد التدريب'
                    : 'In Training'}
                </Text>
              </View>

              <View style={[styles.profRow, rtlRow(isRtl)]}>
                <Text style={styles.profLabel}>
                  {isRtl ? 'مستوى التقييم:' : 'Score:'}
                </Text>
                <View style={[styles.profBtns, rtlRow(isRtl)]}>
                  {[1, 2, 3, 4, 5].map((lvl) => {
                    const active = lvl <= sk.score;
                    return (
                      <TouchableOpacity
                        key={lvl}
                        activeOpacity={0.8}
                        disabled
                        style={[
                          styles.profBox,
                          active
                            ? {
                                backgroundColor: sk.mastered
                                  ? DREVO_COLORS.emeraldBright
                                  : DREVO_COLORS.cobalt,
                                borderColor: sk.mastered
                                  ? DREVO_COLORS.emeraldBright
                                  : DREVO_COLORS.cobalt,
                              }
                            : styles.profBoxIdle,
                        ]}
                      >
                        <Text
                          style={[
                            styles.profBoxText,
                            styles.tabular,
                            { color: active ? '#FFFFFF' : DREVO_COLORS.inkMuted },
                          ]}
                        >
                          {lvl}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {sk.notes ? (
                <Text style={[styles.skillNotes, rtlText(isRtl)]}>“{sk.notes}”</Text>
              ) : null}
            </View>
          ))}
        </View>
      </View>

      {/* 4. Practical Sessions Timeline */}
      <View style={styles.sectionCard}>
        <View style={[styles.timelineHeader, rtlRow(isRtl)]}>
          <View style={[styles.sectionTitleRow, rtlRow(isRtl)]}>
            <Layers size={16} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
              {isRtl ? 'الجدول الزمني للحصص العملية' : 'Practical Sessions Timeline'}
            </Text>
          </View>
          <Text style={[styles.timelineCount, styles.tabular]}>
            {completedPkgSessions}/{packagePass.totalSessions} {isRtl ? 'مكتملة' : 'done'}
          </Text>
        </View>

        {packagePass.sessions.length > 0 ? (
          <View style={{ gap: 8 }}>
            {packagePass.sessions.map((sess) => {
              const isDone = sess.status === 'completed';
              const isConfirmed = sess.status === 'confirmed';
              const isSched = sess.status === 'scheduled' || sess.status === 'requested';
              return (
                <View
                  key={sess.sessionNumber}
                  style={[
                    styles.sessTile,
                    rtlRow(isRtl),
                    isDone
                      ? styles.stageCardDone
                      : isConfirmed || isSched
                      ? styles.stageCardActive
                      : styles.stageCardUpcoming,
                  ]}
                >
                  <View style={[styles.sessLeft, rtlRow(isRtl)]}>
                    <View
                      style={[
                        styles.sessNumBadge,
                        {
                          backgroundColor: isDone
                            ? DREVO_COLORS.emeraldBright
                            : isConfirmed || isSched
                            ? DREVO_COLORS.cobalt
                            : DREVO_COLORS.surface,
                          borderWidth: !isDone && !isConfirmed && !isSched ? 1 : 0,
                          borderColor: DREVO_COLORS.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.sessNumText,
                          styles.tabular,
                          {
                            color:
                              isDone || isConfirmed || isSched
                                ? '#FFFFFF'
                                : DREVO_COLORS.inkMuted,
                          },
                        ]}
                      >
                        #{sess.sessionNumber}
                      </Text>
                    </View>

                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.sessFocus, rtlText(isRtl)]} numberOfLines={1}>
                        {isRtl ? sess.targetFocusAr : sess.targetFocus}
                      </Text>
                      <Text style={[styles.sessWhen, styles.tabular, rtlText(isRtl)]}>
                        {sess.scheduledDate
                          ? `${sess.scheduledDate} · ${sess.scheduledTime || ''}`
                          : isRtl
                          ? 'لم يُحدد الموعد بعد'
                          : 'Slot not scheduled yet'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.sessRight}>
                    {isDone ? (
                      <CheckCircle2 size={16} color={DREVO_COLORS.emeraldBright} />
                    ) : sess.status === 'pending_booking' && onOpenCalendar ? (
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.8}
                        onPress={() => onOpenCalendar(sess.sessionNumber)}
                        style={styles.bookTinyBtn}
                      >
                        <Text style={styles.bookTinyBtnText}>
                          {isRtl ? 'احجز' : 'Book'}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.sessStatusLabel}>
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
                      </Text>
                    )}

                    {sess.feedbackScore ? (
                      <View style={[styles.ratedRow, rtlRow(isRtl)]}>
                        <Star
                          size={12}
                          color={DREVO_COLORS.amber}
                          fill={DREVO_COLORS.amber}
                        />
                        <Text style={[styles.ratedVal, styles.tabular]}>
                          {sess.feedbackScore}/5
                        </Text>
                      </View>
                    ) : (isDone || isConfirmed) && onRateLesson ? (
                      <TouchableOpacity accessibilityRole="button"
                        activeOpacity={0.85}
                        onPress={() => onRateLesson(sess.sessionNumber)}
                        style={[styles.rateTinyBtn, rtlRow(isRtl)]}
                      >
                        <Star
                          size={12}
                          color={DREVO_COLORS.amberIcon}
                          fill={DREVO_COLORS.amber}
                        />
                        <Text style={styles.rateTinyText}>
                          {isRtl ? 'تقييم الحصة' : 'Rate Lesson'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        ) : activeSession && activeSession.status !== 'cancelled' ? (
          <View style={[styles.activeSessCard, rtlRow(isRtl)]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.activeSessTitle, rtlText(isRtl)]}>
                {isRtl
                  ? `حصة نشطة مع ${activeSession.instructorNameAr || activeSession.instructorName}`
                  : `Active Session with ${activeSession.instructorName}`}
              </Text>
              <Text style={[styles.activeSessWhen, styles.tabular]}>
                {activeSession.date} · {activeSession.timeSlot || activeSession.time}
              </Text>
            </View>
            <Text style={styles.activeSessConfirmed}>
              {isRtl ? 'مؤكدة ✓' : 'Confirmed ✓'}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  root: {
    gap: 16,
    paddingBottom: 24,
  },
  lockedCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 12,
  },
  lockedIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  lockedDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    borderRadius: DREVO_RADII.cardLg,
    padding: 18,
    gap: 14,
    ...DREVO_SHADOWS.card,
  },
  heroTopRow: {
    alignItems: 'center',
    gap: 16,
  },
  ringWrap: {
    width: 104,
    height: 104,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPercent: {
    fontSize: 20,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  ringLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  heroInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  heroKickerRow: {
    alignItems: 'center',
    gap: 6,
  },
  heroKicker: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  heroDesc: {
    fontSize: 12,
    lineHeight: 18,
    color: DREVO_COLORS.inkMuted,
  },
  heroBtnsRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  metricsRow: {
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  metricTile: {
    flex: 1,
    padding: 10,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  metricTileLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  metricValRow: {
    alignItems: 'baseline',
    gap: 3,
    marginTop: 4,
  },
  metricBigVal: {
    fontSize: 16,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  metricSmallDenom: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    ...DREVO_TYPE.mono,
  },
  miniBarTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: DREVO_COLORS.border,
    overflow: 'hidden',
    marginTop: 8,
  },
  miniBarFillBlue: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  metricSubNote: {
    fontSize: 10,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 6,
  },
  sectionCard: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    borderRadius: DREVO_RADII.card,
    padding: 16,
    gap: 14,
  },
  sectionHeaderRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  sectionSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  clearedCount: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  stageRow: {
    gap: 12,
    alignItems: 'stretch',
  },
  spineCol: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCircleDone: {
    backgroundColor: DREVO_COLORS.emeraldBright,
    borderColor: DREVO_COLORS.emeraldBright,
  },
  stepCircleActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  stepCircleUpcoming: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.borderStrong,
  },
  stepCircleText: {
    fontSize: 12,
    fontWeight: '800',
    ...DREVO_TYPE.mono,
  },
  spineLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
    borderRadius: 99,
  },
  stageCard: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  stageCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  stageCardDone: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  stageCardUpcoming: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  stageTop: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  stageTitleWrap: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  stageTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  stageStateTag: {
    fontSize: 10,
    fontWeight: '700',
  },
  stageSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  stagePercent: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  stageGoal: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    ...DREVO_TYPE.mono,
  },
  stageBarTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    overflow: 'hidden',
  },
  stageBarFill: {
    height: '100%',
    borderRadius: 99,
  },
  linkedSkillsCard: {
    marginTop: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  linkedSkillsTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  linkedSkillRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.surfaceMuted,
  },
  linkedSkillLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  checkMini: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMed: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkMiniOn: {
    backgroundColor: DREVO_COLORS.emeraldBright,
    borderColor: DREVO_COLORS.emeraldBright,
  },
  checkMiniOff: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.borderStrong,
  },
  linkedSkillName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  linkedSkillScore: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amberIcon,
    ...DREVO_TYPE.mono,
  },
  catSegWrap: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.well,
    gap: 4,
  },
  catSegBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  catSegBtnOn: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  catSegBtnOff: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  catSegText: {
    fontSize: 11,
    fontWeight: '700',
  },
  skillCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  skillCardOn: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  skillCardOff: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  skillTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  skillLeftBtn: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 10,
  },
  skillName: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  skillCat: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  skillBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  profRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  profLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  profBtns: {
    gap: 4,
  },
  profBox: {
    width: 26,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profBoxIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  profBoxText: {
    fontSize: 10,
    fontWeight: '700',
    ...DREVO_TYPE.mono,
  },
  skillNotes: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  timelineHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  timelineCount: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    ...DREVO_TYPE.mono,
  },
  sessTile: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sessLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 10,
  },
  sessNumBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessNumText: {
    fontSize: 11,
    fontWeight: '800',
    ...DREVO_TYPE.mono,
  },
  sessFocus: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  sessWhen: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  sessRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  bookTinyBtn: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookTinyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  sessStatusLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  ratedRow: {
    alignItems: 'center',
    gap: 3,
  },
  ratedVal: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amberIcon,
  },
  rateTinyBtn: {
    minHeight: 32,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'center',
    gap: 4,
  },
  rateTinyText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amberTextDeep,
  },
  activeSessCard: {
    padding: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  activeSessTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  activeSessWhen: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    marginTop: 2,
  },
  activeSessConfirmed: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
});
