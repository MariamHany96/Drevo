import React, { useMemo, useState } from 'react';
import { ApiService } from '@core/api/apiService';
import type { CenterPackage, PackageLearnItem } from '@core/types';
import {
  CENTER_LEARN_ITEM_PRESETS,
  LEARN_ITEM_CATEGORIES,
  PACKAGE_DURATION_PRESETS,
  buildDefaultPackageTitle,
  computeTotalPackageHours,
  formatPackageDurationShort,
  formatPackageLearnItemText,
  type LearnItemPreset,
} from '@core/booking/centerPackages';
import {
  Package,
  Plus,
  Edit3,
  Trash2,
  Clock,
  Layers,
  Check,
  X,
  AlertCircle,
  Car,
  CheckCircle2,
  Sparkles,
  PauseCircle,
  Minus,
} from 'lucide-react';

interface LearnItemsEditorProps {
  items: PackageLearnItem[];
  onChange: (next: PackageLearnItem[]) => void;
  isRtl: boolean;
  compact?: boolean;
}

export const LearnItemsEditor: React.FC<LearnItemsEditorProps> = ({
  items,
  onChange,
  isRtl,
  compact = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | LearnItemPreset['category']>('all');
  const [customInput, setCustomInput] = useState('');

  const selectedIds = useMemo(() => new Set(items.map((it) => it.id)), [items]);

  const visiblePresets = useMemo(() => {
    if (selectedCategory === 'all') return CENTER_LEARN_ITEM_PRESETS;
    return CENTER_LEARN_ITEM_PRESETS.filter((p) => p.category === selectedCategory);
  }, [selectedCategory]);

  const customItems = useMemo(
    () =>
      items.filter(
        (it) => it.isCustom || !CENTER_LEARN_ITEM_PRESETS.some((p) => p.id === it.id)
      ),
    [items]
  );

  const togglePreset = (preset: LearnItemPreset) => {
    if (selectedIds.has(preset.id)) {
      onChange(items.filter((it) => it.id !== preset.id));
    } else {
      onChange([
        ...items,
        {
          id: preset.id,
          labelEn: preset.labelEn,
          labelAr: preset.labelAr,
          isCustom: false,
        },
      ]);
    }
  };

  const addCustomItem = () => {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    const exists = items.some(
      (it) =>
        it.labelEn.toLowerCase() === trimmed.toLowerCase() ||
        it.labelAr.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setCustomInput('');
      return;
    }
    const newItem: PackageLearnItem = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      labelEn: trimmed,
      labelAr: trimmed,
      isCustom: true,
    };
    onChange([...items, newItem]);
    setCustomInput('');
  };

  const removeItem = (id: string) => {
    onChange(items.filter((it) => it.id !== id));
  };

  return (
    <div className="space-y-3">
      {/* Category filter row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-bold border transition-colors cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[#0A1230] border-[#0A1230] text-white'
              : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
          }`}
        >
          {isRtl ? 'الكل' : 'All'} ({CENTER_LEARN_ITEM_PRESETS.length})
        </button>
        {LEARN_ITEM_CATEGORIES.map((cat) => {
          const catCount = CENTER_LEARN_ITEM_PRESETS.filter((p) => p.category === cat.key).length;
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-bold border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0044FC] border-[#0044FC] text-white'
                  : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
              }`}
            >
              {isRtl ? cat.labelAr : cat.labelEn} ({catCount})
            </button>
          );
        })}
      </div>

      {/* Checkable preset grid */}
      <div
        className={`grid gap-2 ${
          compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {visiblePresets.map((preset) => {
          const checked = selectedIds.has(preset.id);
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => togglePreset(preset)}
              className={`p-2.5 rounded-[12px] border text-start flex items-start gap-2.5 transition-all cursor-pointer yd-press ${
                checked
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230]'
                  : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#93B0FF]'
              }`}
            >
              <span
                className={`mt-0.5 w-4.5 h-4.5 min-w-[18px] min-h-[18px] rounded-[6px] border flex items-center justify-center transition-colors ${
                  checked
                    ? 'bg-[#0044FC] border-[#0044FC] text-white'
                    : 'bg-white border-[#CBD2E1]'
                }`}
              >
                {checked && <Check className="w-3 h-3 stroke-[3]" />}
              </span>
              <span className="text-[11px] font-semibold leading-snug">
                {isRtl ? preset.labelAr : preset.labelEn}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom item input */}
      <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2">
        <div className="text-[11px] font-bold text-[#0A1230] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#0044FC]" />
          <span>{isRtl ? 'إضافة نقطة تعلم مخصصة' : 'Add a custom learning item'}</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustomItem();
              }
            }}
            placeholder={
              isRtl
                ? 'مثال: التدريب على طريق السويس أو ركنة الكوبري...'
                : 'e.g. Ring Road lane merges, steep mall ramp...'
            }
            className="flex-1 min-h-[40px] px-3 rounded-[10px] bg-white border border-[#E4E7EF] text-xs font-medium text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
          />
          <button
            type="button"
            onClick={addCustomItem}
            disabled={!customInput.trim()}
            className="min-h-[40px] px-3.5 rounded-[10px] bg-[#0A1230] hover:bg-[#1B264F] disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isRtl ? 'إضافة' : 'Add'}</span>
          </button>
        </div>

        {/* Selected custom items list */}
        {customItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {customItems.map((it) => (
              <span
                key={it.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[10px] bg-white border border-[#D6E0FF] text-[#0044FC] text-[11px] font-bold"
              >
                <span>{formatPackageLearnItemText(it, isRtl)}</span>
                <button
                  type="button"
                  onClick={() => removeItem(it.id)}
                  className="text-[#64748B] hover:text-[#DC2626] cursor-pointer"
                  aria-label={isRtl ? 'حذف العنصر' : 'Remove item'}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Selected summary bar */}
      <div className="flex items-center justify-between text-[11px] text-[#3D4466] px-1">
        <span>
          {isRtl
            ? `تم اختيار ${items.length} ${items.length === 1 ? 'مهارة' : 'مهارات'}`
            : `${items.length} learning ${items.length === 1 ? 'item' : 'items'} selected`}
        </span>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[#DC2626] hover:underline font-bold cursor-pointer"
          >
            {isRtl ? 'مسح الاختيارات' : 'Clear all'}
          </button>
        )}
      </div>
    </div>
  );
};

interface CenterPackagesTabProps {
  centerId: string;
  packages: CenterPackage[];
  driversCount: number;
  isRtl: boolean;
  onPackagesChanged: () => Promise<void>;
  onToast?: (msg: string) => void;
}

interface PackageFormState {
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  sessionDurationMinutes: number;
  sessionsCount: number;
  priceEgp: string;
  learnItems: PackageLearnItem[];
  transmission: 'both' | 'automatic' | 'manual';
  active: boolean;
}

const createEmptyForm = (): PackageFormState => ({
  title: '',
  titleAr: '',
  description: '',
  descriptionAr: '',
  sessionDurationMinutes: 120,
  sessionsCount: 5,
  priceEgp: '2500',
  learnItems: [],
  transmission: 'both',
  active: true,
});

export const CenterPackagesTab: React.FC<CenterPackagesTabProps> = ({
  centerId,
  packages,
  driversCount,
  isRtl,
  onPackagesChanged,
  onToast,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingPkg, setEditingPkg] = useState<CenterPackage | null>(null);
  const [form, setForm] = useState<PackageFormState>(createEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const activePackages = useMemo(() => packages.filter((p) => p.active), [packages]);
  const averagePrice = useMemo(() => {
    if (activePackages.length === 0) return 0;
    const sum = activePackages.reduce((acc, p) => acc + (p.priceEgp || 0), 0);
    return Math.round(sum / activePackages.length);
  }, [activePackages]);

  const openCreateModal = () => {
    setEditingPkg(null);
    setForm(createEmptyForm());
    setFormError(null);
    setShowModal(true);
  };

  const openEditModal = (pkg: CenterPackage) => {
    setEditingPkg(pkg);
    setForm({
      title: pkg.title || '',
      titleAr: pkg.titleAr || '',
      description: pkg.description || '',
      descriptionAr: pkg.descriptionAr || '',
      sessionDurationMinutes: pkg.sessionDurationMinutes || 120,
      sessionsCount: pkg.sessionsCount || 1,
      priceEgp: String(pkg.priceEgp || ''),
      learnItems: Array.isArray(pkg.learnItems) ? [...pkg.learnItems] : [],
      transmission: pkg.transmission || 'both',
      active: pkg.active !== false,
    });
    setFormError(null);
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const duration = Math.round(Number(form.sessionDurationMinutes));
    const sessions = Math.round(Number(form.sessionsCount));
    const price = Number(form.priceEgp);

    if (!Number.isFinite(duration) || duration < 30 || duration > 360) {
      setFormError(
        isRtl
          ? 'مدة الجلسة يجب أن تكون بين 30 و 360 دقيقة.'
          : 'Session duration must be between 30 and 360 minutes.'
      );
      return;
    }
    if (!Number.isFinite(sessions) || sessions < 1 || sessions > 100) {
      setFormError(
        isRtl
          ? 'عدد الجلسات يجب أن يكون بين 1 و 100 جلسة.'
          : 'Number of sessions must be between 1 and 100.'
      );
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 500000) {
      setFormError(
        isRtl
          ? 'يرجى إدخال سعر صحيح للباقة (أكبر من صفر).'
          : 'Please enter a valid package price greater than 0.'
      );
      return;
    }
    if (form.learnItems.length === 0) {
      setFormError(
        isRtl
          ? 'يرجى اختيار نقطة تعلم واحدة على الأقل أو كتابة مهارة مخصصة في قسم "ماذا ستتعلم".'
          : 'Please select or add at least one item under "What you will learn".'
      );
      return;
    }

    const fallbackTitle = buildDefaultPackageTitle(sessions, duration);
    const payload = {
      title: form.title.trim() || fallbackTitle.en,
      titleAr: form.titleAr.trim() || form.title.trim() || fallbackTitle.ar,
      description: form.description.trim(),
      descriptionAr: form.descriptionAr.trim(),
      sessionDurationMinutes: duration,
      sessionsCount: sessions,
      priceEgp: Math.round(price),
      learnItems: form.learnItems,
      transmission: form.transmission,
      active: form.active,
    };

    setSaving(true);
    try {
      const res = editingPkg
        ? await ApiService.updateCenterPackage(centerId, editingPkg.id, payload, 'center_manager')
        : await ApiService.createCenterPackage(centerId, payload, 'center_manager');

      if (!res.success) {
        setFormError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ الباقة.'
            : res.error || 'Could not save package.'
        );
        return;
      }

      setShowModal(false);
      await onPackagesChanged();
      onToast?.(
        editingPkg
          ? isRtl
            ? 'تم تحديث الباقة وتطبيق التعديلات على المدربين غير المعدلين يدوياً.'
            : 'Package updated and synced to instructors using defaults.'
          : isRtl
          ? 'تم إنشاء الباقة وإضافتها تلقائياً لجميع مدربي المركز.'
          : 'Package created and auto-assigned to all center instructors.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (pkg: CenterPackage) => {
    setTogglingId(pkg.id);
    try {
      const res = await ApiService.updateCenterPackage(
        centerId,
        pkg.id,
        { active: !pkg.active },
        'center_manager'
      );
      if (res.success) {
        await onPackagesChanged();
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (pkg: CenterPackage) => {
    setDeletingId(pkg.id);
    try {
      const res = await ApiService.deleteCenterPackage(centerId, pkg.id, 'center_manager');
      if (res.success) {
        setConfirmDeleteId(null);
        await onPackagesChanged();
        onToast?.(isRtl ? 'تم حذف الباقة من المركز.' : 'Package deleted from center.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const liveTotalHours = computeTotalPackageHours(
    form.sessionsCount,
    form.sessionDurationMinutes
  );
  const numericPrice = Number(form.priceEgp) || 0;
  const livePerSession =
    form.sessionsCount > 0 && numericPrice > 0
      ? Math.round(numericPrice / form.sessionsCount)
      : 0;
  const livePerHour =
    liveTotalHours > 0 && numericPrice > 0 ? Math.round(numericPrice / liveTotalHours) : 0;

  return (
    <div className="space-y-4 yd-rise">
      {/* Header & KPI Strip */}
      <div className="bg-white border border-[#E4E7EF] rounded-[20px] p-5 yd-card-subtle space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[#0A1230] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#0044FC]" />
              <span>{isRtl ? 'باقات التدريب بالمركز' : 'Center Training Packages'}</span>
            </h2>
            <p className="text-xs text-[#64748B]">
              {isRtl
                ? 'كل باقة نشطة تُسند تلقائياً لكل مدرب جديد أو حالي، مع إمكانية تعديل السعر أو التفاصيل لأي مدرب من بطاقته.'
                : 'Every active package is auto-assigned to new and existing instructors by default. Override any package per instructor from the Instructors tab.'}
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] px-4 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-bold flex items-center gap-2 cursor-pointer yd-press shadow-[0_6px_18px_rgba(0,68,252,0.22)] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إضافة باقة جديدة' : 'New Package'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="text-[11px] font-bold text-[#64748B]">
              {isRtl ? 'الباقات النشطة' : 'Active Packages'}
            </div>
            <div className="text-xl font-extrabold text-[#0A1230] font-mono tabular-nums mt-0.5">
              {activePackages.length}{' '}
              <span className="text-xs font-semibold text-[#64748B]">
                / {packages.length}
              </span>
            </div>
          </div>
          <div className="p-3.5 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="text-[11px] font-bold text-[#64748B]">
              {isRtl ? 'متوسط سعر الباقة' : 'Avg. Package Price'}
            </div>
            <div className="text-xl font-extrabold text-[#0044FC] font-mono tabular-nums mt-0.5">
              {averagePrice > 0 ? `${averagePrice.toLocaleString()} ${isRtl ? 'ج.م' : 'EGP'}` : '—'}
            </div>
          </div>
          <div className="p-3.5 rounded-[14px] bg-[#EBF0FF] border border-[#D6E0FF]">
            <div className="text-[11px] font-bold text-[#0044FC]">
              {isRtl ? 'التعيين التلقائي للمدربين' : 'Auto-Assigned Team'}
            </div>
            <div className="text-xl font-extrabold text-[#0A1230] font-mono tabular-nums mt-0.5">
              {driversCount}{' '}
              <span className="text-xs font-semibold text-[#3D4466]">
                {isRtl ? 'مدرب' : driversCount === 1 ? 'instructor' : 'instructors'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Packages Grid */}
      {packages.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CBD2E1] rounded-[20px] p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-[14px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center mx-auto">
            <Package className="w-6 h-6" />
          </div>
          <div className="text-sm font-extrabold text-[#0A1230]">
            {isRtl ? 'لم تقم بإضافة أي باقات بعد' : 'No center packages created yet'}
          </div>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            {isRtl
              ? 'أضف أول باقة وحدد مدة الجلسة، عدد الجلسات، السعر، وما سيتعلمه المتدرب لتظهر تلقائياً عند كل مدربي المركز في تطبيق الطلاب.'
              : 'Create your first package with session duration, number of sessions, price, and learning checklist. It will appear automatically on every instructor in the Student App.'}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[42px] px-5 py-2 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer yd-press"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إنشاء أول باقة' : 'Create First Package'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {packages.map((pkg) => {
            const totalHours =
              pkg.totalHours ||
              computeTotalPackageHours(pkg.sessionsCount, pkg.sessionDurationMinutes);
            const perSession =
              pkg.sessionsCount > 0 ? Math.round(pkg.priceEgp / pkg.sessionsCount) : 0;
            return (
              <div
                key={pkg.id}
                className={`bg-white border rounded-[20px] p-5 yd-card-subtle flex flex-col justify-between gap-4 transition-all ${
                  pkg.active ? 'border-[#E4E7EF]' : 'border-[#E4E7EF] opacity-75 bg-[#FAFBFC]'
                }`}
              >
                <div className="space-y-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-[#0A1230] break-words">
                          {isRtl ? pkg.titleAr || pkg.title : pkg.title}
                        </h3>
                        <span
                          className={`px-2 py-0.5 rounded-[8px] text-[10px] font-bold inline-flex items-center gap-1 ${
                            pkg.active
                              ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                              : 'bg-[#F1F5F9] text-[#64748B] border border-[#CBD5E1]'
                          }`}
                        >
                          {pkg.active ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" />
                              {isRtl ? 'نشطة' : 'Active'}
                            </>
                          ) : (
                            <>
                              <PauseCircle className="w-3 h-3" />
                              {isRtl ? 'متوقفة' : 'Paused'}
                            </>
                          )}
                        </span>
                      </div>
                      {(isRtl ? pkg.descriptionAr || pkg.description : pkg.description) && (
                        <p className="text-[11px] text-[#64748B] line-clamp-2">
                          {isRtl ? pkg.descriptionAr || pkg.description : pkg.description}
                        </p>
                      )}
                    </div>

                    <div className="text-end shrink-0">
                      <div className="text-lg font-extrabold text-[#0044FC] font-mono tabular-nums">
                        {pkg.priceEgp.toLocaleString()}{' '}
                        <span className="text-xs font-bold">{isRtl ? 'ج.م' : 'EGP'}</span>
                      </div>
                      <div className="text-[10px] font-semibold text-[#64748B] font-mono">
                        {perSession.toLocaleString()} {isRtl ? 'ج.م / حصة' : 'EGP / session'}
                      </div>
                    </div>
                  </div>

                  {/* Specs row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-[10px] bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] font-bold text-[#0A1230] inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#0044FC]" />
                      {pkg.sessionsCount}{' '}
                      {isRtl
                        ? pkg.sessionsCount === 1
                          ? 'جلسة'
                          : 'جلسات'
                        : pkg.sessionsCount === 1
                        ? 'session'
                        : 'sessions'}
                    </span>
                    <span className="px-2.5 py-1 rounded-[10px] bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] font-bold text-[#0A1230] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                      {formatPackageDurationShort(pkg.sessionDurationMinutes, isRtl)}{' '}
                      <span className="text-[#64748B] font-semibold">
                        ({totalHours} {isRtl ? 'ساعة إجمالي' : 'hrs total'})
                      </span>
                    </span>
                    <span className="px-2.5 py-1 rounded-[10px] bg-[#F6F7FA] border border-[#E4E7EF] text-[11px] font-bold text-[#3D4466] inline-flex items-center gap-1.5">
                      <Car className="w-3.5 h-3.5" />
                      {pkg.transmission === 'automatic'
                        ? isRtl
                          ? 'أوتوماتيك'
                          : 'Automatic'
                        : pkg.transmission === 'manual'
                        ? isRtl
                          ? 'مانيوال'
                          : 'Manual'
                        : isRtl
                        ? 'أوتوماتيك ومانيوال'
                        : 'Auto & Manual'}
                    </span>
                  </div>

                  {/* What you will learn checklist */}
                  <div className="p-3 rounded-[14px] bg-[#F6F7FA] border border-[#E4E7EF] space-y-2">
                    <div className="text-[11px] font-extrabold text-[#0A1230]">
                      {isRtl ? 'ماذا سيتعلم المتدرب' : 'What you will learn'} (
                      {pkg.learnItems.length})
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {pkg.learnItems.map((it) => (
                        <li
                          key={it.id}
                          className="flex items-start gap-1.5 text-[11px] text-[#3D4466] font-medium leading-snug"
                        >
                          <Check className="w-3.5 h-3.5 text-[#059669] mt-0.5 shrink-0 stroke-[2.5]" />
                          <span className="break-words">
                            {formatPackageLearnItemText(it, isRtl)}
                            {it.isCustom && (
                              <span className="ms-1 text-[9px] font-bold text-[#0044FC] bg-[#EBF0FF] px-1 py-0.5 rounded">
                                {isRtl ? 'مخصص' : 'Custom'}
                              </span>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#E4E7EF]">
                  <button
                    type="button"
                    onClick={() => openEditModal(pkg)}
                    className="flex-1 min-h-[40px] px-3 rounded-[12px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] border border-[#D6E0FF] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'تعديل الباقة' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === pkg.id}
                    onClick={() => handleToggleActive(pkg)}
                    className="min-h-[40px] px-3 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] border border-[#E4E7EF] text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {pkg.active ? (isRtl ? 'إيقاف مؤقت' : 'Pause') : isRtl ? 'تفعيل' : 'Activate'}
                  </button>
                  {confirmDeleteId === pkg.id ? (
                    <div className="flex items-center gap-1.5 w-full sm:w-auto">
                      <button
                        type="button"
                        disabled={deletingId === pkg.id}
                        onClick={() => handleDelete(pkg)}
                        className="flex-1 sm:flex-none min-h-[40px] px-3 rounded-[12px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {deletingId === pkg.id
                            ? isRtl
                              ? 'جاري الحذف...'
                              : 'Deleting...'
                            : isRtl
                            ? 'تأكيد الحذف'
                            : 'Confirm'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[40px] px-3 rounded-[12px] bg-[#F0F2F7] text-[#3D4466] border border-[#E4E7EF] text-xs font-bold cursor-pointer"
                      >
                        {isRtl ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(pkg.id)}
                      className="min-h-[40px] px-3 rounded-[12px] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA] text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'حذف' : 'Delete'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Package Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#0A1230]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-3xl bg-white rounded-[24px] border border-[#E4E7EF] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-[#E4E7EF] flex items-center justify-between gap-3 bg-[#FAFBFC]">
              <div>
                <h3 className="text-base font-extrabold text-[#0A1230]">
                  {editingPkg
                    ? isRtl
                      ? 'تعديل باقة التدريب'
                      : 'Edit Training Package'
                    : isRtl
                    ? 'إضافة باقة تدريب جديدة'
                    : 'Create New Training Package'}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {isRtl
                    ? 'الحقول المميزة بعلامة (*) إلزامية. سيتم إسناد الباقة تلقائياً لجميع مدربي المركز.'
                    : 'Fields marked with (*) are required. This package is assigned to all instructors by default.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-5">
              {formError && (
                <div className="p-3 rounded-[12px] bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Mandatory Core Pricing & Structure */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Session Duration * */}
                <div className="space-y-2 md:col-span-3">
                  <label className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                    <span>
                      {isRtl ? 'مدة الجلسة الواحدة (دقيقة) *' : 'Session Duration (minutes) *'}
                    </span>
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {PACKAGE_DURATION_PRESETS.map((mins) => {
                      const active = Number(form.sessionDurationMinutes) === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, sessionDurationMinutes: mins }))}
                          className={`min-h-[40px] px-3.5 rounded-[12px] border text-xs font-bold cursor-pointer transition-all yd-press ${
                            active
                              ? 'bg-[#0044FC] border-[#0044FC] text-white'
                              : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC]'
                          }`}
                        >
                          {mins} {isRtl ? 'دقيقة' : 'min'}
                        </button>
                      );
                    })}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={30}
                        max={360}
                        step={15}
                        required
                        value={form.sessionDurationMinutes}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            sessionDurationMinutes: Number(e.target.value) || 0,
                          }))
                        }
                        className="w-24 min-h-[40px] px-3 rounded-[12px] bg-white border border-[#E4E7EF] text-xs font-bold font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                      />
                      <span className="text-[11px] text-[#64748B] font-semibold">
                        {isRtl ? 'مخصص' : 'custom'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Number of sessions * */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#0044FC]" />
                    <span>{isRtl ? 'عدد الجلسات *' : 'Number of Sessions *'}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          sessionsCount: Math.max(1, (Number(f.sessionsCount) || 1) - 1),
                        }))
                      }
                      className="w-10 h-10 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={form.sessionsCount}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          sessionsCount: Math.max(1, Math.round(Number(e.target.value) || 1)),
                        }))
                      }
                      className="flex-1 min-h-[40px] px-3 text-center rounded-[12px] bg-white border border-[#E4E7EF] text-sm font-extrabold font-mono text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          sessionsCount: Math.min(100, (Number(f.sessionsCount) || 1) + 1),
                        }))
                      }
                      className="w-10 h-10 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Price EGP * */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#0A1230]">
                    {isRtl ? 'السعر الإجمالي (ج.م) *' : 'Total Price (EGP) *'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500000}
                    required
                    value={form.priceEgp}
                    onChange={(e) => setForm((f) => ({ ...f, priceEgp: e.target.value }))}
                    placeholder={isRtl ? 'مثال: 2500' : 'e.g. 2500'}
                    className="w-full min-h-[40px] px-3 rounded-[12px] bg-white border border-[#E4E7EF] text-sm font-extrabold font-mono text-[#0044FC] focus:outline-none focus:border-[#0044FC]"
                  />
                </div>

                {/* Transmission */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-[#0A1230]">
                    {isRtl ? 'نوع السيارة' : 'Transmission'}
                  </label>
                  <select
                    value={form.transmission}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        transmission: e.target.value as 'both' | 'automatic' | 'manual',
                      }))
                    }
                    className="w-full min-h-[40px] px-3 rounded-[12px] bg-white border border-[#E4E7EF] text-xs font-bold text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                  >
                    <option value="both">{isRtl ? 'أوتوماتيك ومانيوال' : 'Auto & Manual'}</option>
                    <option value="automatic">{isRtl ? 'أوتوماتيك فقط' : 'Automatic only'}</option>
                    <option value="manual">{isRtl ? 'مانيوال فقط' : 'Manual only'}</option>
                  </select>
                </div>
              </div>

              {/* Live Calculation Summary Bar */}
              <div className="p-3.5 rounded-[14px] bg-[#EBF0FF] border border-[#D6E0FF] grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] font-bold text-[#3D4466]">
                    {isRtl ? 'إجمالي الساعات' : 'Total Hours'}
                  </div>
                  <div className="text-sm font-extrabold text-[#0A1230] font-mono">
                    {liveTotalHours} {isRtl ? 'ساعة' : 'hrs'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-[#3D4466]">
                    {isRtl ? 'سعر الجلسة' : 'Per Session'}
                  </div>
                  <div className="text-sm font-extrabold text-[#0044FC] font-mono">
                    {livePerSession.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold text-[#3D4466]">
                    {isRtl ? 'سعر الساعة' : 'Per Hour'}
                  </div>
                  <div className="text-sm font-extrabold text-[#0A1230] font-mono">
                    {livePerHour.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </div>
                </div>
              </div>

              {/* Optional Bilingual Title */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#3D4466]">
                    {isRtl ? 'اسم الباقة بالعربية (اختياري)' : 'Package Title - Arabic (optional)'}
                  </label>
                  <input
                    type="text"
                    value={form.titleAr}
                    onChange={(e) => setForm((f) => ({ ...f, titleAr: e.target.value }))}
                    placeholder={buildDefaultPackageTitle(
                      form.sessionsCount,
                      form.sessionDurationMinutes
                    ).ar}
                    className="w-full min-h-[40px] px-3 rounded-[12px] bg-white border border-[#E4E7EF] text-xs font-semibold text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-[#3D4466]">
                    {isRtl ? 'اسم الباقة بالإنجليزية (اختياري)' : 'Package Title - English (optional)'}
                  </label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                    placeholder={buildDefaultPackageTitle(
                      form.sessionsCount,
                      form.sessionDurationMinutes
                    ).en}
                    className="w-full min-h-[40px] px-3 rounded-[12px] bg-white border border-[#E4E7EF] text-xs font-semibold text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                  />
                </div>
              </div>

              {/* Mandatory What you will learn Checklist + Custom */}
              <div className="space-y-2">
                <label className="text-xs font-extrabold text-[#0A1230] block">
                  {isRtl ? 'ماذا سيتعلم المتدرب في هذه الباقة؟ *' : 'What you will learn in this package? *'}
                </label>
                <LearnItemsEditor
                  items={form.learnItems}
                  onChange={(next) => setForm((f) => ({ ...f, learnItems: next }))}
                  isRtl={isRtl}
                />
              </div>

              {/* Optional short description & active toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[11px] font-bold text-[#3D4466]">
                    {isRtl ? 'ملاحظات إضافية للمتدرب (اختياري)' : 'Short note for students (optional)'}
                  </label>
                  <input
                    type="text"
                    value={isRtl ? form.descriptionAr : form.description}
                    onChange={(e) =>
                      setForm((f) =>
                        isRtl
                          ? { ...f, descriptionAr: e.target.value }
                          : { ...f, description: e.target.value }
                      )
                    }
                    placeholder={
                      isRtl
                        ? 'مثال: مثالية للمبتدئين قبل استخراج الرخصة'
                        : 'e.g. Ideal for first-time drivers before Moroor exam'
                    }
                    className="w-full min-h-[40px] px-3 rounded-[12px] bg-white border border-[#E4E7EF] text-xs font-medium text-[#0A1230] focus:outline-none focus:border-[#0044FC]"
                  />
                </div>
                <label className="flex items-center gap-2.5 cursor-pointer select-none sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
                    className="w-4 h-4 accent-[#0044FC]"
                  />
                  <span className="text-xs font-bold text-[#0A1230]">
                    {isRtl
                      ? 'باقة نشطة (تظهر تلقائياً لجميع المدربين وتتاح للطلاب)'
                      : 'Active package (auto-assigned to instructors & visible to students)'}
                  </span>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3.5 border-t border-[#E4E7EF] bg-[#FAFBFC] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="min-h-[42px] px-4 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-xs font-bold cursor-pointer"
              >
                {isRtl ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-[12px] bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-50 text-white text-xs font-bold cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)]"
              >
                {saving
                  ? isRtl
                    ? 'جاري الحفظ...'
                    : 'Saving...'
                  : editingPkg
                  ? isRtl
                    ? 'حفظ تعديلات الباقة'
                    : 'Save Package'
                  : isRtl
                  ? 'إنشاء الباقة وإسنادها للمدربين'
                  : 'Create & Auto-Assign'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
