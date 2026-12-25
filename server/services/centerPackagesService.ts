import { db } from '../db/client.ts';
import {
  buildDefaultPackageTitle,
  computeTotalPackageHours,
} from '../../src/core/booking/centerPackages.ts';
import type {
  CenterPackage,
  InstructorAssignedPackage,
  PackageLearnItem,
} from '../../src/core/types/index.ts';

const VALID_TRANSMISSIONS = new Set(['both', 'automatic', 'manual']);

function sanitizeText(input: unknown, maxLen = 180): string {
  if (typeof input !== 'string') return '';
  return input
  // eslint-disable-next-line no-control-regex -- removing control characters is the purpose
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeLearnItems(raw: unknown): PackageLearnItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: PackageLearnItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (typeof entry === 'string') {
      const text = sanitizeText(entry, 160);
      if (!text) continue;
      const key = text.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ id: `custom-${i}-${Date.now()}`, labelEn: text, labelAr: text, isCustom: true });
      continue;
    }
    if (entry && typeof entry === 'object') {
      const e = entry as Record<string, unknown>;
      const labelEn = sanitizeText(e.labelEn ?? e.label_en ?? e.labelAr ?? e.label_ar, 160);
      const labelAr = sanitizeText(e.labelAr ?? e.label_ar ?? e.labelEn ?? e.label_en, 160);
      if (!labelEn && !labelAr) continue;
      const dedupeKey = (labelEn || labelAr).toLowerCase();
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const id = sanitizeText(e.id, 80) || `item-${i}-${Date.now()}`;
      out.push({
        id,
        labelEn: labelEn || labelAr,
        labelAr: labelAr || labelEn,
        isCustom: Boolean(e.isCustom),
      });
    }
  }
  return out;
}

function parseLearnItemsJson(rawJson: unknown): PackageLearnItem[] {
  if (typeof rawJson !== 'string' || !rawJson.trim()) return [];
  try {
    return sanitizeLearnItems(JSON.parse(rawJson));
  } catch {
    return [];
  }
}

export function mapCenterPackageRow(r: any): CenterPackage {
  const sessionDurationMinutes = Math.max(30, Number(r.session_duration_minutes) || 120);
  const sessionsCount = Math.max(1, Number(r.sessions_count) || 1);
  return {
    id: String(r.id),
    centerId: String(r.center_id),
    title: String(r.title || ''),
    titleAr: String(r.title_ar || r.title || ''),
    description: String(r.description || ''),
    descriptionAr: String(r.description_ar || r.description || ''),
    sessionDurationMinutes,
    sessionsCount,
    totalHours: computeTotalPackageHours(sessionsCount, sessionDurationMinutes),
    priceEgp: Math.max(0, Number(r.price_egp) || 0),
    learnItems: parseLearnItemsJson(r.learn_items_json),
    transmission: VALID_TRANSMISSIONS.has(String(r.transmission))
      ? (String(r.transmission) as 'both' | 'automatic' | 'manual')
      : 'both',
    active: r.active !== 0,
    sortOrder: Number(r.sort_order) || 0,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export interface PackageValidationResult {
  valid: boolean;
  errorEn?: string;
  errorAr?: string;
  sanitized?: {
    title: string;
    titleAr: string;
    description: string;
    descriptionAr: string;
    sessionDurationMinutes: number;
    sessionsCount: number;
    priceEgp: number;
    learnItems: PackageLearnItem[];
    transmission: 'both' | 'automatic' | 'manual';
    active: boolean;
    sortOrder: number;
  };
}

export function validateCenterPackagePayload(
  body: any,
  existing?: CenterPackage
): PackageValidationResult {
  const b = body && typeof body === 'object' ? body : {};

  const rawDuration =
    b.sessionDurationMinutes !== undefined
      ? Number(b.sessionDurationMinutes)
      : existing?.sessionDurationMinutes;
  if (typeof rawDuration !== 'number' || !Number.isFinite(rawDuration) || rawDuration < 30 || rawDuration > 360) {
    return {
      valid: false,
      errorEn: 'Session duration is required and must be between 30 and 360 minutes.',
      errorAr: 'مدة الحصة مطلوبة ويجب أن تكون بين 30 و360 دقيقة.',
    };
  }
  const sessionDurationMinutes = Math.round(rawDuration);

  const rawSessions =
    b.sessionsCount !== undefined ? Number(b.sessionsCount) : existing?.sessionsCount;
  if (
    typeof rawSessions !== 'number' ||
    !Number.isFinite(rawSessions) ||
    !Number.isInteger(rawSessions) ||
    rawSessions < 1 ||
    rawSessions > 100
  ) {
    return {
      valid: false,
      errorEn: 'Number of sessions is required and must be a whole number between 1 and 100.',
      errorAr: 'عدد الحصص مطلوب ويجب أن يكون رقماً صحيحاً بين 1 و100.',
    };
  }
  const sessionsCount = rawSessions;

  const rawPrice = b.priceEgp !== undefined ? Number(b.priceEgp) : existing?.priceEgp;
  if (typeof rawPrice !== 'number' || !Number.isFinite(rawPrice) || rawPrice <= 0 || rawPrice > 500000) {
    return {
      valid: false,
      errorEn: 'Package price is required and must be greater than 0 EGP.',
      errorAr: 'سعر الباقة مطلوب ويجب أن يكون أكبر من 0 ج.م.',
    };
  }
  const priceEgp = Math.round(rawPrice);

  const learnItems =
    b.learnItems !== undefined ? sanitizeLearnItems(b.learnItems) : existing?.learnItems || [];
  if (learnItems.length === 0) {
    return {
      valid: false,
      errorEn: 'Please select or add at least one item in "What you will learn".',
      errorAr: 'يرجى اختيار أو إضافة عنصر واحد على الأقل في "ماذا سيتعلم المتدرب".',
    };
  }

  const defaults = buildDefaultPackageTitle(sessionsCount, sessionDurationMinutes);
  const titleInput = sanitizeText(b.title ?? existing?.title, 120);
  const titleArInput = sanitizeText(b.titleAr ?? existing?.titleAr, 120);
  const title = titleInput || titleArInput || defaults.en;
  const titleAr = titleArInput || titleInput || defaults.ar;

  const description = sanitizeText(b.description ?? existing?.description, 320);
  const descriptionAr = sanitizeText(b.descriptionAr ?? existing?.descriptionAr, 320);
  const rawTrans = String(b.transmission ?? existing?.transmission ?? 'both').toLowerCase();
  const transmission = (VALID_TRANSMISSIONS.has(rawTrans) ? rawTrans : 'both') as
    | 'both'
    | 'automatic'
    | 'manual';
  const active = b.active !== undefined ? Boolean(b.active) : existing?.active ?? true;
  const sortOrder =
    b.sortOrder !== undefined && Number.isFinite(Number(b.sortOrder))
      ? Math.round(Number(b.sortOrder))
      : existing?.sortOrder ?? 0;

  return {
    valid: true,
    sanitized: {
      title,
      titleAr,
      description,
      descriptionAr,
      sessionDurationMinutes,
      sessionsCount,
      priceEgp,
      learnItems,
      transmission,
      active,
      sortOrder,
    },
  };
}

function buildResolvedPackage(
  pkgRow: any,
  overrideRow: any | undefined
): InstructorAssignedPackage {
  const base = mapCenterPackageRow(pkgRow);
  const enabled = overrideRow ? overrideRow.enabled !== 0 : true;

  const hasCustomTitle = Boolean(
    overrideRow &&
      ((overrideRow.custom_title !== null && overrideRow.custom_title !== undefined && String(overrideRow.custom_title).trim()) ||
        (overrideRow.custom_title_ar !== null && overrideRow.custom_title_ar !== undefined && String(overrideRow.custom_title_ar).trim()))
  );
  const hasCustomDuration = Boolean(
    overrideRow &&
      overrideRow.custom_session_duration_minutes !== null &&
      overrideRow.custom_session_duration_minutes !== undefined
  );
  const hasCustomSessions = Boolean(
    overrideRow &&
      overrideRow.custom_sessions_count !== null &&
      overrideRow.custom_sessions_count !== undefined
  );
  const hasCustomPrice = Boolean(
    overrideRow &&
      overrideRow.custom_price_egp !== null &&
      overrideRow.custom_price_egp !== undefined
  );
  const hasCustomLearnItems = Boolean(
    overrideRow &&
      overrideRow.custom_learn_items_json !== null &&
      overrideRow.custom_learn_items_json !== undefined
  );

  const sessionDurationMinutes = hasCustomDuration
    ? Math.max(30, Number(overrideRow.custom_session_duration_minutes))
    : base.sessionDurationMinutes;
  const sessionsCount = hasCustomSessions
    ? Math.max(1, Number(overrideRow.custom_sessions_count))
    : base.sessionsCount;
  const priceEgp = hasCustomPrice ? Math.max(0, Number(overrideRow.custom_price_egp)) : base.priceEgp;
  const learnItems = hasCustomLearnItems
    ? parseLearnItemsJson(overrideRow.custom_learn_items_json)
    : base.learnItems;
  const title = hasCustomTitle
    ? String(overrideRow.custom_title || overrideRow.custom_title_ar || base.title)
    : base.title;
  const titleAr = hasCustomTitle
    ? String(overrideRow.custom_title_ar || overrideRow.custom_title || base.titleAr)
    : base.titleAr;

  const isOverridden = Boolean(
    overrideRow &&
      (!enabled ||
        hasCustomTitle ||
        hasCustomDuration ||
        hasCustomSessions ||
        hasCustomPrice ||
        hasCustomLearnItems)
  );

  return {
    packageId: base.id,
    centerId: base.centerId,
    title,
    titleAr,
    description: base.description,
    descriptionAr: base.descriptionAr,
    sessionDurationMinutes,
    sessionsCount,
    totalHours: computeTotalPackageHours(sessionsCount, sessionDurationMinutes),
    priceEgp,
    learnItems: learnItems.length > 0 ? learnItems : base.learnItems,
    transmission: base.transmission,
    active: base.active,
    enabled,
    isOverridden,
    defaults: {
      title: base.title,
      titleAr: base.titleAr,
      sessionDurationMinutes: base.sessionDurationMinutes,
      sessionsCount: base.sessionsCount,
      priceEgp: base.priceEgp,
      learnItems: base.learnItems,
    },
  };
}

function isCenterInstructorRow(row: { center_id?: string | null; provider_type?: string | null }): boolean {
  if (!row?.center_id) return false;
  const ptype = String(row.provider_type || '').trim().toLowerCase();
  return !ptype || ptype === 'center_driver';
}

export async function getEffectivePackagesForInstructor(
  instructorRow: { id: string; center_id?: string | null; provider_type?: string | null },
  options?: { includeDisabled?: boolean }
): Promise<InstructorAssignedPackage[]> {
  if (!isCenterInstructorRow(instructorRow)) {
    return [];
  }
  const centerId = String(instructorRow.center_id);
  const includeDisabled = Boolean(options?.includeDisabled);
  const pkgRows = await db
    .prepare(
      includeDisabled
        ? 'SELECT * FROM center_packages WHERE center_id = ? ORDER BY sort_order ASC, created_at ASC'
        : 'SELECT * FROM center_packages WHERE center_id = ? AND active = 1 ORDER BY sort_order ASC, created_at ASC'
    )
    .all(centerId) as any[];
  if (pkgRows.length === 0) return [];

  const overrideRows = await db
    .prepare('SELECT * FROM instructor_package_assignments WHERE center_id = ? AND instructor_id = ?')
    .all(centerId, instructorRow.id) as any[];
  const overrideByPkg = new Map<string, any>();
  for (const ov of overrideRows) overrideByPkg.set(String(ov.package_id), ov);

  return pkgRows
    .map((pkg) => buildResolvedPackage(pkg, overrideByPkg.get(String(pkg.id))))
    .filter((resolved) => (includeDisabled ? true : resolved.enabled && resolved.active));
}

export async function getEffectivePackagesMapForInstructors(
  instructorRows: Array<{ id: string; center_id?: string | null; provider_type?: string | null }>
): Promise<Map<string, InstructorAssignedPackage[]>> {
  const result = new Map<string, InstructorAssignedPackage[]>();
  const centerIds = Array.from(
    new Set(
      instructorRows
        .filter((r) => isCenterInstructorRow(r))
        .map((r) => String(r.center_id))
    )
  );
  if (centerIds.length === 0) return result;

  const placeholders = centerIds.map(() => '?').join(', ');
  const allPkgRows = await db
    .prepare(
      `SELECT * FROM center_packages WHERE center_id IN (${placeholders}) AND active = 1 ORDER BY sort_order ASC, created_at ASC`
    )
    .all(...centerIds) as any[];
  const pkgsByCenter = new Map<string, any[]>();
  for (const p of allPkgRows) {
    const cid = String(p.center_id);
    const list = pkgsByCenter.get(cid) || [];
    list.push(p);
    pkgsByCenter.set(cid, list);
  }

  const allOverrides = await db
    .prepare(`SELECT * FROM instructor_package_assignments WHERE center_id IN (${placeholders})`)
    .all(...centerIds) as any[];
  const ovMap = new Map<string, any>();
  for (const ov of allOverrides) {
    ovMap.set(`${ov.instructor_id}::${ov.package_id}`, ov);
  }

  for (const r of instructorRows) {
    if (!isCenterInstructorRow(r)) continue;
    const cPkgs = pkgsByCenter.get(String(r.center_id)) || [];
    if (cPkgs.length === 0) {
      result.set(r.id, []);
      continue;
    }
    const resolved = cPkgs
      .map((pkg) => buildResolvedPackage(pkg, ovMap.get(`${r.id}::${pkg.id}`)))
      .filter((item) => item.enabled && item.active);
    result.set(r.id, resolved);
  }
  return result;
}

export async function assignDefaultPackagesToNewDriver(centerId: string, instructorId: string): Promise<void> {
  const pkgRows = await db
    .prepare('SELECT id FROM center_packages WHERE center_id = ? AND active = 1')
    .all(centerId) as Array<{ id: string }>;
  if (pkgRows.length === 0) return;

  const nowTs = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO instructor_package_assignments (
      id, center_id, instructor_id, package_id, enabled, updated_at
    ) VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT DO NOTHING
  `);
  for (const pkg of pkgRows) {
    await stmt.run(`ipa-${instructorId}-${pkg.id}`, centerId, instructorId, pkg.id, nowTs);
  }
}
