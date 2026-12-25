export interface CanonicalRegionPattern {
  key: string;
  en: string;
  ar: string;
  keywords: string[];
}

export const CANONICAL_EGYPT_REGIONS: CanonicalRegionPattern[] = [
  {
    key: 'new_cairo',
    en: 'New Cairo & 5th Settlement',
    ar: 'التجمع الخامس والقاهرة الجديدة',
    keywords: [
      'new cairo',
      '5th settlement',
      'fifth settlement',
      '3rd settlement',
      'third settlement',
      '1st settlement',
      'first settlement',
      'tagamoa',
      'tagamoo',
      'tagamo3',
      'tagmo3',
      'rehab',
      'el rehab',
      'madinaty',
      'katameya',
      'kattameya',
      'qatameya',
      'shorouk',
      'el shorouk',
      'التجمع الخامس',
      'التجمع الثالث',
      'التجمع الأول',
      'التجمع',
      'القاهرة الجديدة',
      'الرحاب',
      'مدينتي',
      'القطامية',
      'قطامية',
      'الشروق',
    ],
  },
  {
    key: 'maadi',
    en: 'Maadi & Degla',
    ar: 'المعادي ودجلة',
    keywords: [
      'maadi',
      'new maadi',
      'sarayat',
      'degla',
      'zahraa',
      'mokattam',
      'ring road',
      'المعادي الجديدة',
      'المعادي',
      'معادي',
      'سرايات المعادي',
      'دجلة',
      'زهراء المعادي',
      'المقطم',
      'الطريق الدائري',
    ],
  },
  {
    key: 'nasr_city',
    en: 'Nasr City & Heliopolis',
    ar: 'مدينة نصر ومصر الجديدة',
    keywords: [
      'nasr city',
      'heliopolis',
      'sheraton',
      'nozha',
      'مدينة نصر',
      'مصر الجديدة',
      'شيراتون',
      'النزهة',
    ],
  },
  {
    key: 'sheikh_zayed',
    en: 'Sheikh Zayed & 6th of October',
    ar: 'الشيخ زايد وأكتوبر',
    keywords: [
      'sheikh zayed',
      'zayed',
      '6th of october',
      '6th october',
      'october',
      'hadayek',
      'الشيخ زايد',
      'زايد',
      '٦ أكتوبر',
      '6 أكتوبر',
      'أكتوبر',
      'اكتوبر',
      'حدائق الأهرام',
    ],
  },
  {
    key: 'dokki',
    en: 'Dokki, Mohandessin & Zamalek',
    ar: 'الدقي والمهندسين والزمالك',
    keywords: [
      'dokki',
      'mohandessin',
      'zamalek',
      'agouza',
      'downtown',
      'garden city',
      'الدقي',
      'المهندسين',
      'الزمالك',
      'العجوزة',
      'وسط البلد',
      'جاردن سيتي',
    ],
  },
  {
    key: 'alexandria',
    en: 'Alexandria (Smouha & Corniche)',
    ar: 'الإسكندرية (سموحة والكورنيش)',
    keywords: [
      'alexandria',
      'corniche',
      'smouha',
      'miami',
      'gleem',
      'san stefano',
      'louran',
      'الإسكندرية',
      'الاسكندرية',
      'اسكندرية',
      'سموحة',
      'كورنيش',
      'ميامي',
      'جليم',
      'لوران',
    ],
  },
];

function normalizeText(value?: string | null): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ');
}

export function isWildcardAllArea(value?: string | null): boolean {
  const norm = normalizeText(value);
  return (
    !norm ||
    norm === 'all' ||
    norm === 'all areas' ||
    norm === 'all egypt' ||
    norm === 'cairo' ||
    norm === 'egypt' ||
    norm === 'القاهره' ||
    norm === 'مصر' ||
    norm.startsWith('all cairo') ||
    norm.includes('كل المناطق') ||
    norm.includes('جميع المناطق')
  );
}

export function resolveCanonicalRegionKeys(value?: string | null): string[] {
  const norm = normalizeText(value);
  if (!norm || isWildcardAllArea(norm)) return [];

  const matchedKeys: string[] = [];
  for (const region of CANONICAL_EGYPT_REGIONS) {
    if (region.keywords.some((kw) => norm.includes(normalizeText(kw)))) {
      matchedKeys.push(region.key);
    }
  }
  return matchedKeys;
}

export function resolveAreaBilingualLabels(areaInput?: string | null): { en: string; ar: string } {
  const keys = resolveCanonicalRegionKeys(areaInput);
  if (keys.length > 0) {
    const matches = keys
      .map((k) => CANONICAL_EGYPT_REGIONS.find((r) => r.key === k))
      .filter((r): r is CanonicalRegionPattern => Boolean(r));
    if (matches.length > 0) {
      return {
        en: matches.map((m) => m.en).join(', '),
        ar: matches.map((m) => m.ar).join('، '),
      };
    }
  }
  const clean = String(areaInput || '').trim();
  return {
    en: clean || 'New Cairo & 5th Settlement',
    ar: clean || 'التجمع الخامس والقاهرة الجديدة',
  };
}

function splitAreaPhrases(value?: string | null): string[] {
  const norm = normalizeText(value);
  if (!norm) return [];
  return norm
    .split(/[&,/()-]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s !== 'cairo' && s !== 'egypt' && s !== 'القاهرة' && s !== 'مصر');
}

/**
 * Strictly checks whether a target center/instructor's covered areas match the requested student area.
 * Handles bilingual Egyptian area names (e.g. "New Cairo" <-> "التجمع الخامس" <-> "القاهرة الجديدة"),
 * while guaranteeing zero cross-region leakage (e.g. "New Cairo" never matches "Maadi").
 */
export function doesAreaMatch(
  targetAreas: Array<string | null | undefined>,
  requestedAreas: Array<string | null | undefined>,
  options?: { allowWildcardRequest?: boolean }
): boolean {
  const cleanRequested = requestedAreas.map(normalizeText).filter(Boolean);
  const nonWildcardRequested = cleanRequested.filter((r) => !isWildcardAllArea(r));

  if (nonWildcardRequested.length === 0) {
    return Boolean(options?.allowWildcardRequest);
  }

  const cleanTargets = targetAreas
    .map(normalizeText)
    .filter((t) => Boolean(t) && !isWildcardAllArea(t));

  if (cleanTargets.length === 0) return false;

  const reqKeys = new Set<string>();
  for (const r of nonWildcardRequested) {
    for (const k of resolveCanonicalRegionKeys(r)) {
      reqKeys.add(k);
    }
  }

  const targetKeys = new Set<string>();
  for (const t of cleanTargets) {
    for (const k of resolveCanonicalRegionKeys(t)) {
      targetKeys.add(k);
    }
  }

  // When both sides resolve to canonical regions, require an exact canonical region key overlap
  if (reqKeys.size > 0 && targetKeys.size > 0) {
    for (const k of reqKeys) {
      if (targetKeys.has(k)) return true;
    }
    return false;
  }

  // Fallback for custom unmapped city/district names: require exact normalized phrase match
  const reqPhrases = nonWildcardRequested.flatMap(splitAreaPhrases);
  const targetPhrases = cleanTargets.flatMap(splitAreaPhrases);
  if (reqPhrases.length === 0 || targetPhrases.length === 0) return false;

  return reqPhrases.some((rp) =>
    targetPhrases.some((tp) => tp === rp || (rp.length >= 4 && tp.length >= 4 && (tp.includes(rp) || rp.includes(tp))))
  );
}
