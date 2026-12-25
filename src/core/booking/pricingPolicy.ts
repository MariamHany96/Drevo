import type {
  CenterPackagePriceConfig,
  CoursePackage,
  Instructor,
  PricingDisplayMode,
  TrainingCenter,
} from '../types';

export interface RegionOption {
  id: string;
  en: string;
  ar: string;
}

export const REGION_OPTIONS: RegionOption[] = [
  { id: 'all', en: 'All Cairo & Giza', ar: 'كل المناطق (عامة)' },
  { id: 'New Cairo', en: 'New Cairo & 5th Settlement', ar: 'التجمع الخامس والقاهرة الجديدة' },
  { id: 'Maadi', en: 'Maadi & Degla', ar: 'المعادي ودجلة' },
  { id: 'Nasr City', en: 'Nasr City & Heliopolis', ar: 'مدينة نصر ومصر الجديدة' },
  { id: 'Sheikh Zayed', en: 'Sheikh Zayed & 6th of October', ar: 'الشيخ زايد وأكتوبر' },
  { id: 'Dokki', en: 'Dokki, Mohandessin & Zamalek', ar: 'الدقي والمهندسين والزمالك' },
  { id: 'Alexandria', en: 'Alexandria (Smouha & Corniche)', ar: 'الإسكندرية (سموحة والكورنيش)' },
];

export function resolveRegionOption(region?: string): RegionOption {
  const needle = (region || 'all').trim().toLowerCase();
  if (!needle || needle === 'all' || needle.includes('all cairo')) {
    return REGION_OPTIONS[0];
  }
  const found = REGION_OPTIONS.find((r) => {
    if (r.id === 'all') return false;
    const idLower = r.id.toLowerCase();
    const enLower = r.en.toLowerCase();
    return (
      needle === idLower ||
      needle.includes(idLower) ||
      enLower.includes(needle) ||
      r.ar === region
    );
  });
  return found || REGION_OPTIONS[0];
}

export function calculateCustomerPrice(basePriceEgp: number, commissionRate: number): number {
  const safeBase = Math.max(0, Number(basePriceEgp) || 0);
  const safeRate = Math.max(0, Number(commissionRate) || 0);
  return Math.round(safeBase * (1 + safeRate));
}

export function getPackageTierHours(packages: CoursePackage[]): number[] {
  const hoursSet = new Set<number>([10, 20, 30]);
  packages
    .filter((p) => p.active !== false && Number(p.hours) > 0)
    .forEach((p) => hoursSet.add(Number(p.hours)));
  return Array.from(hoursSet).sort((a, b) => a - b);
}

export function buildDefaultCenterPackagePricing(
  packages: CoursePackage[],
  base10hEgp: number = 3000,
  commissionRate: number = 0.15
): Record<string, CenterPackagePriceConfig> {
  const tiers = getPackageTierHours(packages);
  const result: Record<string, CenterPackagePriceConfig> = {};
  const safeBase10 = Math.max(500, Number(base10hEgp) || 3000);

  for (const h of tiers) {
    const key = `${h}h`;
    const scaledBase = Math.round((safeBase10 * h) / 10);
    result[key] = {
      packageId: key,
      hours: h,
      title: `${h} Hours Package`,
      titleAr: `باقة ${h} ساعة تدريبية`,
      basePriceEgp: scaledBase,
      customerPriceEgp: calculateCustomerPrice(scaledBase, commissionRate),
    };
  }
  return result;
}

export function resolveCenterPackagePrice(
  packagePricing: Record<string, CenterPackagePriceConfig> | undefined,
  pkg?: Partial<CoursePackage> | null,
  fallbackBaseOrCustomerEgp?: number,
  commissionRate?: number
): number | null {
  const hours = Number(pkg?.hours || 0);
  if (packagePricing && typeof packagePricing === 'object') {
    const candidates: Array<CenterPackagePriceConfig | undefined> = [
      pkg?.id ? packagePricing[pkg.id] : undefined,
      hours > 0 ? packagePricing[`${hours}h`] : undefined,
      hours > 0 ? packagePricing[String(hours)] : undefined,
      hours > 0
        ? Object.values(packagePricing).find((entry) => Number(entry?.hours) === hours)
        : undefined,
    ];
    const matched = candidates.find((c) => c && (c.customerPriceEgp > 0 || c.basePriceEgp > 0));
    if (matched) {
      if (matched.customerPriceEgp > 0) return matched.customerPriceEgp;
      return calculateCustomerPrice(matched.basePriceEgp, commissionRate ?? 0.15);
    }
  }

  if (fallbackBaseOrCustomerEgp && fallbackBaseOrCustomerEgp > 0) {
    if (hours > 0) {
      return Math.round((fallbackBaseOrCustomerEgp * hours) / 10);
    }
    return fallbackBaseOrCustomerEgp;
  }

  return null;
}

export function filterPackagesByRegion(
  packages: CoursePackage[],
  selectedRegion?: string
): CoursePackage[] {
  const active = packages.filter((p) => p.active !== false);
  const resolved = resolveRegionOption(selectedRegion);
  if (resolved.id === 'all') {
    const general = active.filter((p) => !p.region || p.region === 'all');
    const source = general.length > 0 ? general : active;
    return [...source].sort((a, b) => a.priceEgp - b.priceEgp);
  }

  const regional = active.filter(
    (p) => resolveRegionOption(p.region).id.toLowerCase() === resolved.id.toLowerCase()
  );
  const general = active.filter((p) => !p.region || p.region === 'all');

  if (regional.length > 0) {
    // Show region-specific packages first, followed by general fallback options that have different hours
    const regionalHours = new Set(regional.map((p) => p.hours));
    const extras = general.filter((g) => !regionalHours.has(g.hours));
    return [...regional, ...extras].sort((a, b) => a.hours - b.hours || a.priceEgp - b.priceEgp);
  }

  return [...general].sort((a, b) => a.priceEgp - b.priceEgp);
}

export function resolveCustomerDisplayPrice(params: {
  pkg?: CoursePackage | null;
  coach?: (Partial<Instructor> & { isCenterManaged?: boolean }) | null;
  center?: Partial<TrainingCenter> | null;
  requestAmountEgp?: number;
  mode: PricingDisplayMode;
}): number {
  const { pkg, coach, center, requestAmountEgp, mode } = params;
  const isCenterManaged =
    Boolean(center) ||
    coach?.providerType === 'center_driver' ||
    Boolean(coach?.isCenterManaged) ||
    Boolean(coach?.centerId) ||
    Boolean(coach?.centerPackagePricing) ||
    Boolean(coach?.centerCustomerPriceEgp && coach.centerCustomerPriceEgp > 0);

  // Center pricing strictly applies ONLY to center-managed drivers / centers when admin sets 'center_value'
  if (isCenterManaged && mode === 'center_value') {
    const centerPkgPricing = center?.packagePricing || coach?.centerPackagePricing;
    const fallbackCenterPrice = center?.customerPriceEgp || coach?.centerCustomerPriceEgp;
    const resolvedCenterPrice = resolveCenterPackagePrice(
      centerPkgPricing,
      pkg,
      fallbackCenterPrice,
      center?.commissionRate
    );
    if (resolvedCenterPrice && resolvedCenterPrice > 0) {
      return resolvedCenterPrice;
    }
    if (typeof requestAmountEgp === 'number' && requestAmountEgp > 0) {
      return requestAmountEgp;
    }
  }

  // Independent drivers ALWAYS use region-based platform packages, and centers use them in 'package_value' mode
  if (pkg?.priceEgp && pkg.priceEgp > 0) {
    return pkg.priceEgp;
  }

  if (isCenterManaged) {
    const resolvedCenterFallback = resolveCenterPackagePrice(
      center?.packagePricing || coach?.centerPackagePricing,
      pkg,
      center?.customerPriceEgp || coach?.centerCustomerPriceEgp,
      center?.commissionRate
    );
    if (resolvedCenterFallback && resolvedCenterFallback > 0) {
      return resolvedCenterFallback;
    }
  }

  return requestAmountEgp || 3200;
}
