import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { CoursePackage } from '@core/types';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  Clock,
  ShieldCheck,
  Sparkles,
  Layers,
  Check,
  X,
  Eye,
  EyeOff,
  MapPin,
  SlidersHorizontal,
} from 'lucide-react';
import { REGION_OPTIONS, resolveRegionOption } from '@core/booking/pricingPolicy';

export const PackagesManagementView: React.FC = () => {
  const {
    packages,
    createOrUpdatePackage,
    deletePackage,
    isRtl,
    pricingDisplayMode,
    updatePlatformSettings,
    setShowBookingSuccessToast,
  } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<CoursePackage | null>(null);
  const [regionFilter, setRegionFilter] = useState<string>('all_tabs');

  // Form state
  const [title, setTitle] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [hours, setHours] = useState<number>(10);
  const [priceEgp, setPriceEgp] = useState<number>(3200);
  const [region, setRegion] = useState<string>('all');
  const [description, setDescription] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [featuresEnText, setFeaturesEnText] = useState('');
  const [featuresArText, setFeaturesArText] = useState('');
  const [isRecommended, setIsRecommended] = useState(false);
  const [active, setActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditingPkg(null);
    setTitle('');
    setTitleAr('');
    setHours(12);
    setPriceEgp(3900);
    setRegion(regionFilter !== 'all_tabs' ? regionFilter : 'all');
    setDescription('Comprehensive training program designed for confident urban driving and highway merging.');
    setDescriptionAr('برنامج تدريبي شامل مصمم لاكتساب الثقة الكاملة في الشوارع الحيوية والمحاور السريعة.');
    setFeaturesEnText(
      '6 sessions (2 hours each)\nDual-control safety vehicle included\nHighway navigation & lane switching\nParallel & 90-degree parking drills\nLocation shared Session tracking'
    );
    setFeaturesArText(
      '٦ حصص تدريبية (ساعتان لكل حصة)\nسيارة تدريب مجهزة بدواسات أمان إضافية\nإتقان القيادة على الطرق السريعة وتغيير الحارات\nتدريبات الركن الموازي والعمودي\nتوثيق مسار الحصص بالموقع الجغرافي'
    );
    setIsRecommended(false);
    setActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (pkg: CoursePackage) => {
    setEditingPkg(pkg);
    setTitle(pkg.title);
    setTitleAr(pkg.titleAr || pkg.title);
    setHours(pkg.hours);
    setPriceEgp(pkg.priceEgp);
    setRegion(resolveRegionOption(pkg.region).id);
    setDescription(pkg.description || '');
    setDescriptionAr(pkg.descriptionAr || '');
    setFeaturesEnText(pkg.features?.join('\n') || '');
    setFeaturesArText(pkg.featuresAr?.join('\n') || '');
    setIsRecommended(Boolean(pkg.isRecommended || pkg.isPopular));
    setActive(pkg.active !== false);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !titleAr.trim() || hours <= 0 || priceEgp <= 0) return;

    setIsSubmitting(true);
    const features = featuresEnText
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);
    const featuresAr = featuresArText
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    const regionMeta = resolveRegionOption(region);
    const payload: Partial<CoursePackage> = {
      ...(editingPkg ? { id: editingPkg.id } : {}),
      title: title.trim(),
      titleAr: titleAr.trim(),
      hours: Number(hours),
      priceEgp: Number(priceEgp),
      region: regionMeta.id,
      regionAr: regionMeta.ar,
      description: description.trim(),
      descriptionAr: descriptionAr.trim(),
      features: features.length > 0 ? features : ['Hands-on road mastery', 'Certified instructor'],
      featuresAr: featuresAr.length > 0 ? featuresAr : ['تدريب عملي على الطريق', 'مدرب معتمد'],
      targetLessons: Math.max(1, Math.round(Number(hours) / 2)),
      isRecommended,
      isPopular: isRecommended,
      active,
    };

    const success = await createOrUpdatePackage(payload);
    setIsSubmitting(false);
    if (success) {
      setIsModalOpen(false);
    }
  };

  const handleToggleActive = async (pkg: CoursePackage) => {
    const updatedStatus = pkg.active === false;
    await createOrUpdatePackage({ id: pkg.id, active: updatedStatus });
  };

  const handleDelete = async (id: string) => {
    await deletePackage(id);
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-6 yd-rise">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-[#EBF0FF] text-[#0044FC] rounded-[14px]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0A1230]">
                {isRtl ? 'إدارة الباقات والأسعار' : 'Course Packages & Pricing'}
              </h2>
              <p className="text-xs text-[#5F6582] mt-0.5">
                {isRtl
                  ? 'إنشاء وتعديل باقات التدريب، ضبط الأسعار بالجنيه المصري، وتحديد الساعات والحصص المعروضة للطلاب'
                  : 'Create & manage driving curriculum packages, update live pricing in EGP, and control active listings'}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-xs transition-colors shadow-[0_6px_18px_rgba(0,68,252,0.22)] cursor-pointer yd-press"
        >
          <Plus className="w-4 h-4" />
          <span>{isRtl ? 'إضافة باقة جديدة' : 'Create New Package'}</span>
        </button>
      </div>

      {/* Student Pricing Display Mode Switcher (Package Value vs Center Value) */}
      <div className="p-4 rounded-[20px] bg-[#EBF0FF] border border-[#D6E0FF] flex flex-col lg:flex-row lg:items-center justify-between gap-4 yd-card-subtle">
        <div className="flex items-start gap-3">
          <div className="p-2 bg-white text-[#0044FC] border border-[#D6E0FF] rounded-[12px] shrink-0">
            <SlidersHorizontal className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-[#0A1230]">
              {isRtl
                ? 'وضع التسعير المعروض للعميل (قيمة الباقة مقابل قيمة المركز)'
                : 'Customer Pricing Display Mode (Package Value vs. Center Value)'}
            </h3>
            <p className="text-[11px] text-[#3D4466] mt-0.5 leading-relaxed">
              {isRtl
                ? 'تحكم في السعر الذي يراه العميل: إما سعر الباقة المخصص لكل منطقة أو السعر المحسوب للمركز (سعر المركز + نسبة الإدارة).'
                : 'Choose whether students see & pay the regional Course Package Value or each Center’s calculated value (Center Price + Admin %).'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1 p-1 bg-[#E9ECF3] border border-[#D6E0FF] rounded-[14px] text-xs shrink-0 max-w-full">
          <button
            type="button"
            data-testid="admin-pricing-mode-package"
            onClick={async () => {
              const ok = await updatePlatformSettings({ pricingDisplayMode: 'package_value' });
              if (ok) {
                setShowBookingSuccessToast(
                  isRtl ? 'تم التبديل إلى عرض (قيمة الباقة الإقليمية) للعملاء.' : 'Switched student pricing to Package Value.'
                );
              }
            }}
            className={`min-h-[36px] px-3.5 py-2 rounded-[10px] border font-bold transition-all cursor-pointer yd-press ${
              pricingDisplayMode === 'package_value'
                ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
            }`}
          >
            {isRtl ? 'قيمة الباقة (حسب المنطقة)' : 'Package Value (Per Region)'}
          </button>
          <button
            type="button"
            data-testid="admin-pricing-mode-center"
            onClick={async () => {
              const ok = await updatePlatformSettings({ pricingDisplayMode: 'center_value' });
              if (ok) {
                setShowBookingSuccessToast(
                  isRtl ? 'تم التبديل إلى عرض (قيمة المركز المحسوبة) للعملاء.' : 'Switched student pricing to Center Value.'
                );
              }
            }}
            className={`min-h-[36px] px-3.5 py-2 rounded-[10px] border font-bold transition-all cursor-pointer yd-press ${
              pricingDisplayMode === 'center_value'
                ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
            }`}
          >
            {isRtl ? 'قيمة المركز (السعر + النسبة)' : 'Center Value (Base + %)'}
          </button>
        </div>
      </div>

      {/* Region Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
        <button
          type="button"
          onClick={() => setRegionFilter('all_tabs')}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-[14px] border font-bold whitespace-nowrap cursor-pointer transition-colors yd-press ${
            regionFilter === 'all_tabs'
              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
              : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:bg-[#F6F7FA]'
          }`}
        >
          {isRtl ? `كل المناطق (${packages.length})` : `All Regions (${packages.length})`}
        </button>
        {REGION_OPTIONS.map((reg) => {
          const count = packages.filter((p) => resolveRegionOption(p.region).id === reg.id).length;
          return (
            <button
              key={reg.id}
              type="button"
              onClick={() => setRegionFilter(reg.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-[14px] border font-bold whitespace-nowrap cursor-pointer flex items-center gap-1 transition-colors yd-press ${
                regionFilter === reg.id
                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                  : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:bg-[#F6F7FA]'
              }`}
            >
              <MapPin className="w-3 h-3" />
              <span>{isRtl ? reg.ar : reg.en}</span>
              <span className="font-mono tabular-nums opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Transparent Pricing Rules Notice (Anti-Dark Pattern) */}
      <div className="p-4 rounded-[20px] bg-[#E6F6EE] border border-[#A6E2C4] text-[#0A1230] text-xs flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#0B8A4E] shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-[#0A1230]">
            {isRtl ? 'أسعار واضحة' : 'Clear prices'}
          </p>
          <p className="text-[#3D4466] text-[11px] mt-0.5 leading-relaxed">
            {isRtl
              ? 'الأسعار محددة بشفافية تامة دون أي رسوم مخفية. يتم احتساب عدد الحصص تلقائياً بقسمة إجمالي ساعات الباقة على مدة الحصة التي يحددها المركز أو المدرب (٣٠، ٤٥، ٦٠، ٩٠ أو ١٢٠ دقيقة) مع حفظ المبلغ في محفظة الضمان حتى اكتمال التدريب.'
              : 'Zero dark patterns or hidden checkout fees. Package hours automatically divide by the Training Center or Coach’s configured lesson duration (30, 45, 60, 90, or 120 min) with exact hourly escrow protection.'}
          </p>
        </div>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {packages
          .filter((pkg) => regionFilter === 'all_tabs' || resolveRegionOption(pkg.region).id === regionFilter)
          .map((pkg) => {
          const sessionsCount = pkg.targetLessons || Math.max(1, Math.round(pkg.hours / 2));
          const hourlyRate = Math.round(pkg.priceEgp / pkg.hours);
          const isPkgActive = pkg.active !== false;
          const regionMeta = resolveRegionOption(pkg.region);

          return (
            <div
              key={pkg.id}
              className={`flex flex-col justify-between rounded-[20px] border bg-white p-5 transition-all yd-card-subtle ${
                isPkgActive ? 'border-[#E4E7EF] hover:border-[#0044FC]/50' : 'border-[#E4E7EF] opacity-60 bg-[#F6F7FA]'
              }`}
            >
              <div>
                {/* Header row */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-base text-[#0A1230]">
                        {isRtl ? pkg.titleAr || pkg.title : pkg.title}
                      </span>
                      {pkg.isRecommended && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF4DC] text-[#7A4D00] border border-[#F5DFA8]">
                          <Sparkles className="w-3 h-3 text-[#C27803]" />
                          {isRtl ? 'الأكثر طلباً' : 'Popular'}
                        </span>
                      )}
                    </div>
                    {!isRtl && pkg.titleAr && (
                      <span className="text-[11px] font-medium text-[#5F6582] block">
                        {pkg.titleAr}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF] text-[10px] font-bold">
                      <MapPin className="w-3 h-3" />
                      <span>{isRtl ? regionMeta.ar : regionMeta.en}</span>
                    </span>
                  </div>

                  {/* Active status indicator */}
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      isPkgActive ? 'bg-[#E6F6EE] text-[#0B8A4E] border border-[#A6E2C4]' : 'bg-[#F0F2F7] text-[#5F6582]'
                    }`}
                  >
                    {isPkgActive ? (isRtl ? 'نشطة للطلاب' : 'Active') : (isRtl ? 'معطلة' : 'Inactive')}
                  </span>
                </div>

                {/* Price Display */}
                <div className="my-4 p-3.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF]">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-2xl font-black text-[#0A1230] font-mono tabular-nums">
                        {pkg.priceEgp.toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-[#5F6582] mx-1.5">
                        {isRtl ? 'جنيه مصري' : 'EGP'}
                      </span>
                    </div>
                    <div className="text-end">
                      <span className="text-[11px] text-[#5F6582] block">
                        {isRtl ? 'سعر الساعة:' : 'Rate / Hour:'}
                      </span>
                      <span className="text-xs font-bold text-[#0044FC] font-mono tabular-nums">
                        {hourlyRate} {isRtl ? 'ج.م / س' : 'EGP/h'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-2.5 pt-2.5 border-t border-[#E4E7EF] flex items-center justify-between text-[11px] text-[#3D4466] tabular-nums">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[#0044FC]" />
                      {pkg.hours} {isRtl ? 'ساعة تدريبية' : 'Total Hours'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Layers className="w-3.5 h-3.5 text-[#0B8A4E]" />
                      {isRtl ? `مرن (افتراضي ${sessionsCount} حصص × ساعتان)` : `Flexible (~${sessionsCount} × 2h default)`}
                    </span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs text-[#3D4466] leading-relaxed mb-4">
                  {isRtl ? pkg.descriptionAr || pkg.description : pkg.description}
                </p>

                {/* Feature Highlights */}
                <div className="space-y-1.5 mb-5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6582] block">
                    {isRtl ? 'محتويات الباقة والتدريب' : 'Curriculum Features'}
                  </span>
                  {(isRtl ? pkg.featuresAr || pkg.features : pkg.features)?.slice(0, 4).map((f, i) => (
                    <div key={i} className="flex items-start gap-2 text-[11px] text-[#3D4466]">
                      <Check className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => handleToggleActive(pkg)}
                  className={`inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-[12px] text-xs font-semibold transition-colors cursor-pointer yd-press ${
                    isPkgActive
                      ? 'text-[#3D4466] hover:bg-[#F0F2F7]'
                      : 'text-[#0B8A4E] hover:bg-[#E6F6EE]'
                  }`}
                  title={isPkgActive ? (isRtl ? 'تعطيل الباقة' : 'Deactivate') : (isRtl ? 'تفعيل الباقة' : 'Activate')}
                >
                  {isPkgActive ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'تعطيل' : 'Disable'}</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'تفعيل' : 'Enable'}</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(pkg)}
                    className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-[12px] bg-[#F0F2F7] hover:bg-[#EBF0FF] hover:text-[#0044FC] text-[#3D4466] text-xs font-semibold transition-colors cursor-pointer yd-press"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'تعديل' : 'Edit'}</span>
                  </button>

                  {confirmDeleteId === pkg.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDelete(pkg.id)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-[12px] bg-[#B42318] hover:bg-[#911C13] text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap yd-press"
                      >
                        {isRtl ? 'تأكيد الحذف' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-[12px] bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#3D4466] text-[11px] font-semibold transition-colors cursor-pointer yd-press"
                      >
                        {isRtl ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(pkg.id)}
                      className="inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 rounded-[12px] text-[#5F6582] hover:text-[#B42318] hover:bg-[#FDECEA] transition-colors cursor-pointer yd-press"
                      title={isRtl ? 'حذف الباقة' : 'Delete Package'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/55 backdrop-blur-xs"
        >
          <div className="bg-white rounded-t-[28px] sm:rounded-[24px] border border-[#E4E7EF] yd-card-shadow w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5 yd-sheet sm:yd-fade">
            <div className="w-10 h-1 rounded-full bg-[#D9DDE8] mx-auto -mt-1 mb-1 sm:hidden" />
            <div className="flex items-center justify-between pb-3 border-b border-[#E4E7EF]">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-[#EBF0FF] text-[#0044FC] rounded-[12px]">
                  <Package className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-[#0A1230]">
                  {editingPkg
                    ? isRtl ? 'تعديل باقة التدريب والسعر' : 'Edit Package & Pricing'
                    : isRtl ? 'إضافة باقة تدريب جديدة' : 'Create New Driving Package'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                aria-label={isRtl ? 'إغلاق' : 'Close'}
                className="w-9 h-9 rounded-[12px] bg-[#F0F2F7] text-[#5F6582] hover:text-[#0A1230] hover:bg-[#E4E7EF] flex items-center justify-center cursor-pointer yd-press"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              {/* Title En & Ar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#3D4466] block mb-1">
                    {isRtl ? 'اسم الباقة (بالإنجليزية) *' : 'Package Title (English) *'}
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={isRtl ? 'مثال: 15-Hour Highway Mastery' : 'e.g. 15-Hour Highway Mastery'}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] transition-all"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#3D4466] block mb-1">
                    {isRtl ? 'اسم الباقة (بالعربية) *' : 'Package Title (Arabic) *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    placeholder="مثال: باقة المحاور السريعة (١٥ ساعة)"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] transition-all"
                  />
                </div>
              </div>

              {/* Region Assignment */}
              <div>
                <label className="font-bold text-[#3D4466] block mb-1">
                  {isRtl ? 'المنطقة المستهدفة للباقة *' : 'Target Region for This Package *'}
                </label>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] transition-all"
                >
                  {REGION_OPTIONS.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {isRtl ? reg.ar : reg.en}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hours & Price (EGP) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#3D4466] block mb-1">
                    {isRtl ? 'إجمالي الساعات التدريبية *' : 'Total Hours *'}
                  </label>
                  <input
                    type="number"
                    min="2"
                    step="2"
                    required
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] font-mono tabular-nums text-[#0A1230] transition-all"
                  />
                  <span className="text-[10px] text-[#5F6582] mt-0.5 block">
                    {isRtl
                      ? `يُترجم مرناً حسب مدة الحصة التي يحددها المركز أو المدرب (مثلاً: ${hours} ساعة = ${hours} حصة × 60 د، أو ${Math.max(1, Math.round(hours / 2))} حصص × ساعتان)`
                      : `Adapts to Center/Coach duration (e.g. ${hours}×60m or ${Math.max(1, Math.round(hours / 2))}×2h)`}
                  </span>
                </div>
                <div>
                  <label className="font-bold text-[#3D4466] block mb-1">
                    {isRtl ? 'السعر الإجمالي (جنيه مصري) *' : 'Price (EGP) *'}
                  </label>
                  <input
                    type="number"
                    min="500"
                    step="50"
                    required
                    value={priceEgp}
                    onChange={(e) => setPriceEgp(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] font-mono tabular-nums text-[#0A1230] transition-all"
                  />
                  <span className="text-[10px] text-[#0044FC] font-bold font-mono tabular-nums mt-0.5 block">
                    {isRtl
                      ? `معدل الساعة: ${Math.round(priceEgp / Math.max(1, hours))} ج.م / ساعة`
                      : `Rate: ${Math.round(priceEgp / Math.max(1, hours))} EGP / hour`}
                  </span>
                </div>
              </div>

              {/* Descriptions */}
              <div>
                <label className="font-bold text-[#3D4466] block mb-1">
                  {isRtl ? 'الوصف (عربي)' : 'Description (Arabic)'}
                </label>
                <textarea
                  rows={2}
                  value={descriptionAr}
                  onChange={(e) => setDescriptionAr(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] resize-none transition-all"
                  placeholder="وصف مختصر للبرنامج التدريبي والمهارات المكتسبة..."
                />
              </div>

              <div>
                <label className="font-bold text-[#3D4466] block mb-1">
                  {isRtl ? 'الوصف (إنجليزي)' : 'Description (English)'}
                </label>
                <textarea
                  rows={2}
                  dir="ltr"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] resize-none transition-all"
                  placeholder={isRtl ? 'وصف مختصر بالإنجليزية...' : 'Brief curriculum overview...'}
                />
              </div>

              {/* Features List */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-[#3D4466] block mb-1">
                    {isRtl ? 'المميزات بالعربية (سطر لكل ميزة)' : 'Features in Arabic (One per line)'}
                  </label>
                  <textarea
                    rows={4}
                    value={featuresArText}
                    onChange={(e) => setFeaturesArText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] font-sans transition-all"
                    placeholder="سيارة تدريب مجهزة بدواسات أمان إضافية&#10;الركن الموازي والعمودي بدقة&#10;توثيق الحصة بالموقع الجغرافي"
                  />
                </div>
                <div>
                  <label className="font-bold text-[#3D4466] block mb-1">
                    {isRtl ? 'المميزات بالإنجليزية (سطر لكل ميزة)' : 'Features in English (One per line)'}
                  </label>
                  <textarea
                    rows={4}
                    dir="ltr"
                    value={featuresEnText}
                    onChange={(e) => setFeaturesEnText(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] focus:outline-none focus:border-[#0044FC] focus:bg-white focus:ring-4 focus:ring-[#D6E0FF] text-[#0A1230] font-sans transition-all"
                    placeholder={isRtl ? 'أدخل المميزات بالإنجليزية سطراً بسطر...' : 'Dual-control safety vehicle\nParallel and angle parking\nGPS proximity validation'}
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-[#E4E7EF]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isRecommended}
                    onChange={(e) => setIsRecommended(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0044FC]"
                  />
                  <span className="font-medium text-[#3D4466]">
                    {isRtl ? 'تمييز كباقة موصى بها (الأكثر طلباً)' : 'Highlight as Recommended / Popular'}
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => setActive(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0B8A4E]"
                  />
                  <span className="font-medium text-[#3D4466]">
                    {isRtl ? 'عرض الباقة للطلاب فوراً' : 'Active and available to students'}
                  </span>
                </label>
              </div>

              {/* Buttons */}
              <div className="pt-4 border-t border-[#E4E7EF] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-[14px] bg-[#F0F2F7] text-[#3D4466] hover:bg-[#E4E7EF] font-semibold cursor-pointer yd-press"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[44px] px-5 py-2.5 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold transition-colors disabled:opacity-50 cursor-pointer shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press"
                >
                  {isSubmitting
                    ? isRtl ? 'جارٍ الحفظ...' : 'Saving...'
                    : editingPkg
                    ? isRtl ? 'تحديث الباقة والسعر' : 'Update Package'
                    : isRtl ? 'إنشاء الباقة' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
