import React, { useEffect, useState } from 'react';
import { ApiService } from '@core/api/apiService';
import type { Instructor, InstructorAssignedPackage, PackageLearnItem } from '@core/types';
import {
  PACKAGE_DURATION_PRESETS,
  computeTotalPackageHours,
  formatPackageDurationShort,
} from '@core/booking/centerPackages';
import { LearnItemsEditor } from './CenterPackagesTab';
import {
  Package,
  X,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  EyeOff,
  SlidersHorizontal,
} from 'lucide-react';

interface DriverPackagesModalProps {
  centerId: string;
  driver: Instructor | null;
  isRtl: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onToast?: (msg: string) => void;
}

interface DraftRow {
  packageId: string;
  enabled: boolean;
  isEditingCustom: boolean;
  hasCustomOverride: boolean;
  resetToDefault: boolean;
  customTitle: string;
  customTitleAr: string;
  customSessionDurationMinutes: number;
  customSessionsCount: number;
  customPriceEgp: string;
  customLearnItems: PackageLearnItem[];
  base: InstructorAssignedPackage;
}

export const DriverPackagesModal: React.FC<DriverPackagesModalProps> = ({
  centerId,
  driver,
  isRtl,
  onClose,
  onSaved,
  onToast,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<DraftRow[]>([]);

  useEffect(() => {
    if (!driver) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const list = await ApiService.getCenterDriverPackages(centerId, driver.id, 'center_manager');
        if (cancelled) return;
        if (!list) {
          setError(
            isRtl
              ? 'تعذر تحميل باقات المدرب. يرجى المحاولة مرة أخرى.'
              : 'Could not load instructor packages. Please try again.'
          );
          setRows([]);
          return;
        }
        setRows(
          list.map((pkg) => ({
            packageId: pkg.packageId,
            enabled: pkg.enabled !== false,
            isEditingCustom: false,
            hasCustomOverride: Boolean(pkg.isOverridden),
            resetToDefault: false,
            customTitle: pkg.title || '',
            customTitleAr: pkg.titleAr || pkg.title || '',
            customSessionDurationMinutes: pkg.sessionDurationMinutes || 120,
            customSessionsCount: pkg.sessionsCount || 1,
            customPriceEgp: String(pkg.priceEgp || ''),
            customLearnItems: Array.isArray(pkg.learnItems) ? [...pkg.learnItems] : [],
            base: pkg,
          }))
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [centerId, driver?.id]);

  if (!driver) return null;

  const updateRow = (packageId: string, updater: (r: DraftRow) => DraftRow) => {
    setRows((prev) => prev.map((r) => (r.packageId === packageId ? updater(r) : r)));
  };

  const handleResetRow = (packageId: string) => {
    updateRow(packageId, (r) => {
      const def = r.base.defaults;
      return {
        ...r,
        enabled: true,
        hasCustomOverride: false,
        resetToDefault: true,
        isEditingCustom: false,
        customTitle: def?.title ?? r.base.title,
        customTitleAr: def?.titleAr ?? r.base.titleAr,
        customSessionDurationMinutes: def?.sessionDurationMinutes ?? r.base.sessionDurationMinutes,
        customSessionsCount: def?.sessionsCount ?? r.base.sessionsCount,
        customPriceEgp: String(def?.priceEgp ?? r.base.priceEgp),
        customLearnItems: Array.isArray(def?.learnItems)
          ? [...def.learnItems]
          : [...r.base.learnItems],
      };
    });
  };

  const handleSave = async () => {
    setError(null);
    for (const r of rows) {
      if (r.hasCustomOverride && !r.resetToDefault) {
        const price = Number(r.customPriceEgp);
        if (!Number.isFinite(price) || price <= 0 || price > 500000) {
          setError(
            isRtl
              ? `يرجى إدخال سعر صحيح للباقة "${r.customTitleAr || r.customTitle}".`
              : `Please enter a valid price for "${r.customTitle}".`
          );
          return;
        }
        if (r.customLearnItems.length === 0) {
          setError(
            isRtl
              ? `يجب اختيار نقطة تعلم واحدة على الأقل للباقة "${r.customTitleAr || r.customTitle}".`
              : `Please select at least one learning item for "${r.customTitle}".`
          );
          return;
        }
      }
    }

    setSaving(true);
    try {
      const assignments = rows.map((r) => {
        if (r.resetToDefault) {
          return {
            packageId: r.packageId,
            enabled: r.enabled,
            resetToDefault: true,
          };
        }
        if (r.hasCustomOverride) {
          return {
            packageId: r.packageId,
            enabled: r.enabled,
            customTitle: r.customTitle.trim() || null,
            customTitleAr: r.customTitleAr.trim() || null,
            customSessionDurationMinutes: Math.round(Number(r.customSessionDurationMinutes)) || null,
            customSessionsCount: Math.round(Number(r.customSessionsCount)) || null,
            customPriceEgp: Math.round(Number(r.customPriceEgp)) || null,
            customLearnItems: r.customLearnItems,
          };
        }
        return {
          packageId: r.packageId,
          enabled: r.enabled,
        };
      });

      const res = await ApiService.saveCenterDriverPackages(
        centerId,
        driver.id,
        assignments,
        'center_manager'
      );
      if (!res.success) {
        setError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ باقات المدرب.'
            : res.error || 'Could not save instructor packages.'
        );
        return;
      }

      await onSaved();
      onToast?.(
        isRtl
          ? `تم حفظ باقات المدرب ${driver.nameAr || driver.name} بنجاح.`
          : `Saved package settings for ${driver.name}.`
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0A1230]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-[24px] border border-[#E4E7EF] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E4E7EF] bg-[#FAFBFC] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2 truncate">
              <Package className="w-5 h-5 text-[#0044FC] shrink-0" />
              <span className="truncate">
                {isRtl
                  ? `باقات المدرب: ${driver.nameAr || driver.name}`
                  : `Instructor Packages: ${driver.name}`}
              </span>
            </h3>
            <p className="text-[11px] text-[#64748B]">
              {isRtl
                ? 'افتراضياً يحصل المدرب على كل باقات المركز بنفس الأسعار. يمكنك تخصيص أي باقة أو إخفاؤها لهذا المدرب فقط.'
                : 'By default this instructor inherits all center packages. Customize price, sessions, duration, or hide any package for this instructor only.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-3">
          {error && (
            <div className="p-3 rounded-[12px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="py-12 text-center text-xs font-bold text-[#64748B]">
              {isRtl ? 'جاري تحميل باقات المدرب...' : 'Loading instructor packages...'}
            </div>
          ) : rows.length === 0 ? (
            <div className="py-10 text-center space-y-2 border border-dashed border-[#CBD2E1] rounded-[16px] p-6">
              <Package className="w-8 h-8 text-[#94A3B8] mx-auto" />
              <div className="text-sm font-bold text-[#0A1230]">
                {isRtl ? 'لا توجد باقات مضافة في المركز بعد' : 'No center packages exist yet'}
              </div>
              <p className="text-xs text-[#64748B]">
                {isRtl
                  ? 'أضف باقات من تبويب "الباقات" وستظهر تلقائياً لهذا المدرب.'
                  : 'Create packages in the Packages tab and they will auto-assign here.'}
              </p>
            </div>
          ) : (
            rows.map((r) => {
              const def = r.base.defaults;
              const displayPrice = r.hasCustomOverride && !r.resetToDefault
                ? Number(r.customPriceEgp) || 0
                : def?.priceEgp ?? r.base.priceEgp;
              const displaySessions = r.hasCustomOverride && !r.resetToDefault
                ? r.customSessionsCount
                : def?.sessionsCount ?? r.base.sessionsCount;
              const displayDuration = r.hasCustomOverride && !r.resetToDefault
                ? r.customSessionDurationMinutes
                : def?.sessionDurationMinutes ?? r.base.sessionDurationMinutes;
              const totalHrs = computeTotalPackageHours(displaySessions, displayDuration);
              const isCustom = r.hasCustomOverride && !r.resetToDefault;

              return (
                <div
                  key={r.packageId}
                  className={`border rounded-[16px] overflow-hidden transition-all ${
                    !r.enabled
                      ? 'border-[#E4E7EF] bg-[#FAFBFC] opacity-75'
                      : isCustom
                      ? 'border-[#0044FC] bg-[#F8FAFF]'
                      : 'border-[#E4E7EF] bg-white'
                  }`}
                >
                  {/* Summary Row */}
                  <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={r.enabled}
                        onChange={(e) =>
                          updateRow(r.packageId, (row) => ({ ...row, enabled: e.target.checked }))
                        }
                        className="mt-1 w-4 h-4 accent-[#0044FC] cursor-pointer"
                        aria-label={isRtl ? 'تفعيل الباقة للمدرب' : 'Enable package for instructor'}
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-[#0A1230] break-words">
                            {isRtl ? r.customTitleAr || r.customTitle : r.customTitle}
                          </span>
                          {!r.enabled ? (
                            <span className="px-2 py-0.5 rounded-[8px] bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold inline-flex items-center gap-1">
                              <EyeOff className="w-3 h-3" />
                              {isRtl ? 'مخفية' : 'Hidden'}
                            </span>
                          ) : isCustom ? (
                            <span className="px-2 py-0.5 rounded-[8px] bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF] text-[10px] font-bold inline-flex items-center gap-1">
                              <SlidersHorizontal className="w-3 h-3" />
                              {isRtl ? 'مخصصة للمدرب' : 'Custom override'}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-[8px] bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] text-[10px] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              {isRtl ? 'افتراضي المركز' : 'Center default'}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#3D4466]">
                          <span className="font-extrabold text-[#0044FC] font-mono">
                            {displayPrice.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                          </span>
                          <span>·</span>
                          <span>
                            {displaySessions} {isRtl ? 'جلسات' : 'sessions'}
                          </span>
                          <span>·</span>
                          <span>
                            {formatPackageDurationShort(displayDuration, isRtl)} ({totalHrs}{' '}
                            {isRtl ? 'س' : 'hrs'})
                          </span>
                        </div>
                        {isCustom && def && (
                          <div className="text-[10px] text-[#64748B]">
                            {isRtl
                              ? `الافتراضي: ${def.priceEgp.toLocaleString()} ج.م · ${def.sessionsCount} جلسات · ${def.sessionDurationMinutes} د`
                              : `Default: ${def.priceEgp.toLocaleString()} EGP · ${def.sessionsCount} sessions · ${def.sessionDurationMinutes} min`}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleResetRow(r.packageId)}
                          className="min-h-[36px] px-2.5 rounded-[10px] bg-white hover:bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{isRtl ? 'استعادة الافتراضي' : 'Reset'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          updateRow(r.packageId, (row) => ({
                            ...row,
                            isEditingCustom: !row.isEditingCustom,
                          }))
                        }
                        className="min-h-[36px] px-3 rounded-[10px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isRtl ? 'تعديل للمدرب' : 'Customize'}</span>
                        {r.isEditingCustom ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Custom Override Editor */}
                  {r.isEditingCustom && (
                    <div className="px-4 pb-4 pt-3 border-t border-[#E4E7EF] bg-white space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-[#3D4466]">
                            {isRtl ? 'سعر خاص (ج.م)' : 'Custom Price (EGP)'}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={500000}
                            value={r.customPriceEgp}
                            onChange={(e) =>
                              updateRow(r.packageId, (row) => ({
                                ...row,
                                hasCustomOverride: true,
                                resetToDefault: false,
                                customPriceEgp: e.target.value,
                              }))
                            }
                            className="w-full min-h-[38px] px-3 rounded-[10px] border border-[#E4E7EF] text-xs font-extrabold font-mono text-[#0044FC] focus:outline-none focus:border-[#0044FC]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-[#3D4466]">
                            {isRtl ? 'عدد الجلسات' : 'Sessions Count'}
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={r.customSessionsCount}
                            onChange={(e) =>
                              updateRow(r.packageId, (row) => ({
                                ...row,
                                hasCustomOverride: true,
                                resetToDefault: false,
                                customSessionsCount: Math.max(1, Math.round(Number(e.target.value) || 1)),
                              }))
                            }
                            className="w-full min-h-[38px] px-3 rounded-[10px] border border-[#E4E7EF] text-xs font-bold font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-[#3D4466]">
                            {isRtl ? 'مدة الجلسة (دقيقة)' : 'Session Duration (min)'}
                          </label>
                          <select
                            value={
                              PACKAGE_DURATION_PRESETS.includes(r.customSessionDurationMinutes as any)
                                ? r.customSessionDurationMinutes
                                : 'custom'
                            }
                            onChange={(e) => {
                              if (e.target.value === 'custom') return;
                              updateRow(r.packageId, (row) => ({
                                ...row,
                                hasCustomOverride: true,
                                resetToDefault: false,
                                customSessionDurationMinutes: Number(e.target.value),
                              }));
                            }}
                            className="w-full min-h-[38px] px-3 rounded-[10px] border border-[#E4E7EF] text-xs font-bold text-[#0A1230] bg-white focus:outline-none focus:border-[#0044FC]"
                          >
                            {PACKAGE_DURATION_PRESETS.map((m) => (
                              <option key={m} value={m}>
                                {m} {isRtl ? 'دقيقة' : 'min'}
                              </option>
                            ))}
                            {!PACKAGE_DURATION_PRESETS.includes(r.customSessionDurationMinutes as any) && (
                              <option value="custom">
                                {r.customSessionDurationMinutes} {isRtl ? 'دقيقة' : 'min'}
                              </option>
                            )}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-[#3D4466]">
                            {isRtl ? 'عنوان مخصص (عربي)' : 'Custom Title (AR)'}
                          </label>
                          <input
                            type="text"
                            value={r.customTitleAr}
                            onChange={(e) =>
                              updateRow(r.packageId, (row) => ({
                                ...row,
                                hasCustomOverride: true,
                                resetToDefault: false,
                                customTitleAr: e.target.value,
                              }))
                            }
                            className="w-full min-h-[38px] px-3 rounded-[10px] border border-[#E4E7EF] text-xs font-semibold text-[#0A1230]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-[#3D4466]">
                            {isRtl ? 'عنوان مخصص (إنجليزي)' : 'Custom Title (EN)'}
                          </label>
                          <input
                            type="text"
                            value={r.customTitle}
                            onChange={(e) =>
                              updateRow(r.packageId, (row) => ({
                                ...row,
                                hasCustomOverride: true,
                                resetToDefault: false,
                                customTitle: e.target.value,
                              }))
                            }
                            className="w-full min-h-[38px] px-3 rounded-[10px] border border-[#E4E7EF] text-xs font-semibold text-[#0A1230]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#0A1230]">
                          {isRtl ? 'ماذا سيتعلم المتدرب مع هذا المدرب؟' : 'What you will learn (override)'}
                        </div>
                        <LearnItemsEditor
                          items={r.customLearnItems}
                          onChange={(next) =>
                            updateRow(r.packageId, (row) => ({
                              ...row,
                              hasCustomOverride: true,
                              resetToDefault: false,
                              customLearnItems: next,
                            }))
                          }
                          isRtl={isRtl}
                          compact
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#E4E7EF] bg-[#FAFBFC] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold cursor-pointer"
          >
            {isRtl ? 'إلغاء' : 'Cancel'}
          </button>
          <button
            type="button"
            disabled={saving || loading || rows.length === 0}
            onClick={handleSave}
            className="min-h-[42px] px-5 rounded-[12px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
          >
            {saving
              ? isRtl
                ? 'جاري الحفظ...'
                : 'Saving...'
              : isRtl
              ? 'حفظ باقات المدرب'
              : 'Save Instructor Packages'}
          </button>
        </div>
      </div>
    </div>
  );
};
