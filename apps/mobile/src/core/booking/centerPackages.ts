import type { CoursePackage, Instructor, InstructorAssignedPackage, PackageLearnItem } from '../types';
import { translate, type TextKey } from '../../helpers/translate';

export interface LearnItemPreset extends PackageLearnItem {
  category: 'basics' | 'control' | 'parking' | 'traffic' | 'test';
  categoryEn: string;
  categoryAr: string;
}

export const PACKAGE_DURATION_PRESETS = [60, 90, 120, 150, 180] as const;

export const CENTER_LEARN_ITEM_PRESETS: LearnItemPreset[] = [
  {
    id: 'cockpit_setup',
    labelEn: 'Seat, mirrors & cockpit basics',
    labelAr: 'ضبط الكرسي والمرايات وأساسيات السيارة',
    category: 'basics',
    categoryEn: 'Fundamentals',
    categoryAr: 'الأساسيات',
  },
  {
    id: 'steering_turns',
    labelEn: 'Steering control & smooth turns',
    labelAr: 'التحكم في الدركسيون والملفات السلسة',
    category: 'basics',
    categoryEn: 'Fundamentals',
    categoryAr: 'الأساسيات',
  },
  {
    id: 'braking_distance',
    labelEn: 'Smooth braking & safe distance',
    labelAr: 'الفرملة المتدرجة ومسافة الأمان',
    category: 'basics',
    categoryEn: 'Fundamentals',
    categoryAr: 'الأساسيات',
  },
  {
    id: 'lane_discipline',
    labelEn: 'Lane discipline & blind spots',
    labelAr: 'الالتزام بالحارة والنقاط العمياء',
    category: 'basics',
    categoryEn: 'Fundamentals',
    categoryAr: 'الأساسيات',
  },
  {
    id: 'clutch_manual',
    labelEn: 'Clutch balance & manual shifting',
    labelAr: 'توازن الدبرياج ونقلات المانيوال',
    category: 'control',
    categoryEn: 'Vehicle Control',
    categoryAr: 'التحكم بالسيارة',
  },
  {
    id: 'hill_starts',
    labelEn: 'Hill starts without rollback',
    labelAr: 'الطالع في المطالع بدون رجوع للخلف',
    category: 'control',
    categoryEn: 'Vehicle Control',
    categoryAr: 'التحكم بالسيارة',
  },
  {
    id: 'emergency_stop',
    labelEn: 'Emergency braking & hazard response',
    labelAr: 'الفرملة المفاجئة والتصرف في الطوارئ',
    category: 'control',
    categoryEn: 'Vehicle Control',
    categoryAr: 'التحكم بالسيارة',
  },
  {
    id: 'parallel_parking',
    labelEn: 'Parallel street parking',
    labelAr: 'الركنة الموازية بين سيارتين',
    category: 'parking',
    categoryEn: 'Parking',
    categoryAr: 'الركن والمناورات',
  },
  {
    id: 'reverse_garage_parking',
    labelEn: 'Reverse & mall garage parking',
    labelAr: 'الركنة بالخلف وركن المولات والجراجات',
    category: 'parking',
    categoryEn: 'Parking',
    categoryAr: 'الركن والمناورات',
  },
  {
    id: 'roundabouts_intersections',
    labelEn: 'Roundabouts & busy intersections',
    labelAr: 'الصواني والتقاطعات المزدحمة',
    category: 'traffic',
    categoryEn: 'Road & Traffic',
    categoryAr: 'الطرق والزحام',
  },
  {
    id: 'highway_ring_road',
    labelEn: 'Highway & Ring Road driving',
    labelAr: 'القيادة على الطرق السريعة والدائري',
    category: 'traffic',
    categoryEn: 'Road & Traffic',
    categoryAr: 'الطرق والزحام',
  },
  {
    id: 'city_defensive',
    labelEn: 'Defensive driving in heavy traffic',
    labelAr: 'القيادة الوقائية وسط الزحام اليومي',
    category: 'traffic',
    categoryEn: 'Road & Traffic',
    categoryAr: 'الطرق والزحام',
  },
  {
    id: 'night_driving',
    labelEn: 'Night driving & headlight rules',
    labelAr: 'القيادة الليلية واستخدام الإضاءة',
    category: 'traffic',
    categoryEn: 'Road & Traffic',
    categoryAr: 'الطرق والزحام',
  },
  {
    id: 'moroor_test_prep',
    labelEn: 'Moroor driving test simulation',
    labelAr: 'محاكاة اختبار المرور العملي',
    category: 'test',
    categoryEn: 'Exam Prep',
    categoryAr: 'الاستعداد للاختبار',
  },
];

export const LEARN_ITEM_CATEGORIES: Array<{
  key: LearnItemPreset['category'];
  labelKey: TextKey;
}> = [
  { key: 'basics', labelKey: 'learning.categoryFundamentals' },
  { key: 'control', labelKey: 'learning.categoryVehicleControl' },
  { key: 'parking', labelKey: 'learning.categoryParking' },
  { key: 'traffic', labelKey: 'learning.categoryRoadTraffic' },
  { key: 'test', labelKey: 'learning.categoryExamPrep' },
];

export function computeTotalPackageHours(
  sessionsCount: number,
  sessionDurationMinutes: number
): number {
  const safeSessions = Math.max(1, Math.round(Number(sessionsCount) || 1));
  const safeDuration = Math.max(30, Math.round(Number(sessionDurationMinutes) || 60));
  const rawHours = (safeSessions * safeDuration) / 60;
  return Math.round(rawHours * 10) / 10;
}

export function buildDefaultPackageTitle(
  sessionsCount: number,
  sessionDurationMinutes: number
): { en: string; ar: string } {
  const safeSessions = Math.max(1, Math.round(Number(sessionsCount) || 1));
  const safeDuration = Math.max(30, Math.round(Number(sessionDurationMinutes) || 60));
  return {
    en: `${safeSessions} Sessions · ${safeDuration} min`,
    ar: `${safeSessions} حصص · ${safeDuration} دقيقة`,
  };
}

export function formatPackageDurationShort(minutes: number): string {
  const safe = Math.max(30, Math.round(Number(minutes) || 60));
  if (safe % 60 === 0) {
    const hrs = safe / 60;
    if (hrs === 1) return translate('common.ui_1_hr');
    if (hrs === 2) return translate('common.ui_2_hrs');
    return translate('common.ui_package_duration_value0_hours', { value0: String(hrs) });
  }
  return translate('common.ui_value0_min', { value0: String(safe) });
}

export function formatPackageLearnItemText(item: PackageLearnItem, isRtl: boolean): string {
  return isRtl ? item.labelAr || item.labelEn : item.labelEn || item.labelAr;
}

export function mapAssignedPackageToCoursePackage(
  pkg: InstructorAssignedPackage
): CoursePackage {
  const hours = pkg.totalHours || computeTotalPackageHours(pkg.sessionsCount, pkg.sessionDurationMinutes);
  const learnEn = (pkg.learnItems || []).map((it) => it.labelEn || it.labelAr).filter(Boolean);
  const learnAr = (pkg.learnItems || []).map((it) => it.labelAr || it.labelEn).filter(Boolean);
  return {
    id: pkg.packageId,
    title: pkg.title,
    titleAr: pkg.titleAr || pkg.title,
    hours,
    priceEgp: pkg.priceEgp,
    description: pkg.description || '',
    descriptionAr: pkg.descriptionAr || pkg.description || '',
    features: learnEn,
    featuresAr: learnAr,
    targetLessons: pkg.sessionsCount,
    sessionsCount: pkg.sessionsCount,
    sessionDurationMinutes: pkg.sessionDurationMinutes,
    learnItems: pkg.learnItems || [],
    isCenterPackage: true,
    active: pkg.enabled && pkg.active !== false,
  };
}

export function resolveCoachPackages(
  coach: Instructor | null | undefined,
  fallbackPackages: CoursePackage[]
): CoursePackage[] {
  if (coach?.assignedPackages && coach.assignedPackages.length > 0) {
    const activeAssigned = coach.assignedPackages.filter(
      (p) => p.enabled !== false && p.active !== false
    );
    if (activeAssigned.length > 0) {
      return activeAssigned.map(mapAssignedPackageToCoursePackage);
    }
  }
  return fallbackPackages;
}
