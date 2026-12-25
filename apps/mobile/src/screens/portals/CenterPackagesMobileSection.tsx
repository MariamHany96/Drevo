import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  EyeOff,
  Layers,
  Minus,
  Package,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react-native';
import { DrevoButton, DrevoModal } from '../../components';
import { ApiService } from '../../core/api/apiService';
import {
  CENTER_LEARN_ITEM_PRESETS,
  LEARN_ITEM_CATEGORIES,
  PACKAGE_DURATION_PRESETS,
  buildDefaultPackageTitle,
  computeTotalPackageHours,
  formatPackageDurationShort,
  formatPackageLearnItemText,
  type LearnItemPreset,
} from '../../core/booking/centerPackages';
import type {
  CenterPackage,
  Instructor,
  InstructorAssignedPackage,
  PackageLearnItem,
} from '../../core/types';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface MobileLearnItemsEditorProps {
  items: PackageLearnItem[];
  onChange: (next: PackageLearnItem[]) => void;
  isRtl: boolean;
}

const MobileLearnItemsEditor: React.FC<MobileLearnItemsEditorProps> = ({
  items,
  onChange,
  isRtl,
}) => {
  const [cat, setCat] = useState<'all' | LearnItemPreset['category']>('all');
  const [customText, setCustomText] = useState('');

  const selectedIds = useMemo(() => new Set(items.map((i) => i.id)), [items]);

  const visiblePresets = useMemo(() => {
    if (cat === 'all') return CENTER_LEARN_ITEM_PRESETS;
    return CENTER_LEARN_ITEM_PRESETS.filter((p) => p.category === cat);
  }, [cat]);

  const customItems = useMemo(
    () =>
      items.filter(
        (it) => it.isCustom || !CENTER_LEARN_ITEM_PRESETS.some((p) => p.id === it.id)
      ),
    [items]
  );

  const togglePreset = (preset: LearnItemPreset) => {
    if (selectedIds.has(preset.id)) {
      onChange(items.filter((i) => i.id !== preset.id));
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

  const addCustom = () => {
    const trimmed = customText.trim();
    if (!trimmed) return;
    const exists = items.some(
      (i) =>
        i.labelEn.toLowerCase() === trimmed.toLowerCase() ||
        i.labelAr.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setCustomText('');
      return;
    }
    onChange([
      ...items,
      {
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        labelEn: trimmed,
        labelAr: trimmed,
        isCustom: true,
      },
    ]);
    setCustomText('');
  };

  return (
    <View style={styles.learnEditorWrap}>
      {/* Category selector */}
      <View style={[styles.chipWrap, rtlRow(isRtl)]}>
        <TouchableOpacity accessibilityRole="button"
          onPress={() => setCat('all')}
          style={[styles.catChip, cat === 'all' && styles.catChipActive]}
        >
          <Text style={[styles.catChipText, cat === 'all' && styles.catChipTextActive]}>
            {isRtl ? 'الكل' : 'All'}
          </Text>
        </TouchableOpacity>
        {LEARN_ITEM_CATEGORIES.map((c) => (
          <TouchableOpacity accessibilityRole="button"
            key={c.key}
            onPress={() => setCat(c.key)}
            style={[styles.catChip, cat === c.key && styles.catChipActive]}
          >
            <Text style={[styles.catChipText, cat === c.key && styles.catChipTextActive]}>
              {isRtl ? c.labelAr : c.labelEn}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Checkable list */}
      <View style={styles.presetsList}>
        {visiblePresets.map((preset) => {
          const checked = selectedIds.has(preset.id);
          return (
            <TouchableOpacity accessibilityRole="button"
              key={preset.id}
              activeOpacity={0.85}
              onPress={() => togglePreset(preset)}
              style={[
                styles.presetRow,
                rtlRow(isRtl),
                checked && styles.presetRowChecked,
              ]}
            >
              <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
                {checked && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
              </View>
              <Text style={[styles.presetLabel, rtlText(isRtl)]}>
                {isRtl ? preset.labelAr : preset.labelEn}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Custom input */}
      <View style={styles.customBox}>
        <Text style={[styles.customBoxTitle, rtlText(isRtl)]}>
          {isRtl ? 'إضافة مهارة مخصصة يدوياً' : 'Add a custom learning item'}
        </Text>
        <View style={[styles.customInputRow, rtlRow(isRtl)]}>
          <TextInput
            value={customText}
            onChangeText={setCustomText}
            placeholder={
              isRtl ? 'مثال: طريق السويس، ركنة الكوبري...' : 'e.g. Ring Road merges...'
            }
            placeholderTextColor={DREVO_COLORS.inkMuted}
            style={[styles.customInput, rtlText(isRtl)]}
            onSubmitEditing={addCustom}
          />
          <TouchableOpacity accessibilityRole="button"
            onPress={addCustom}
            disabled={!customText.trim()}
            style={[styles.customAddBtn, !customText.trim() && { opacity: 0.45 }]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.customAddBtnText}>{isRtl ? 'إضافة' : 'Add'}</Text>
          </TouchableOpacity>
        </View>
        {customItems.length > 0 && (
          <View style={[styles.chipWrap, rtlRow(isRtl)]}>
            {customItems.map((it) => (
              <View key={it.id} style={[styles.customPill, rtlRow(isRtl)]}>
                <Text style={styles.customPillText}>
                  {formatPackageLearnItemText(it, isRtl)}
                </Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => onChange(items.filter((x) => x.id !== it.id))}>
                  <X size={12} color={DREVO_COLORS.cobalt} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      <Text style={[styles.selectedCounter, rtlText(isRtl)]}>
        {isRtl
          ? `تم اختيار ${items.length} مهارة`
          : `${items.length} learning item(s) selected`}
      </Text>
    </View>
  );
};

interface CenterPackagesMobileSectionProps {
  centerId: string;
  packages: CenterPackage[];
  driversCount: number;
  isRtl: boolean;
  onPackagesChanged: () => Promise<void>;
  onToast: (msg: string) => void;
}

export const CenterPackagesMobileSection: React.FC<CenterPackagesMobileSectionProps> = ({
  centerId,
  packages,
  driversCount,
  isRtl,
  onPackagesChanged,
  onToast,
}) => {
  const [showModal, setShowModal] = useState(false);
  const [editingPkg, setEditingPkg] = useState<CenterPackage | null>(null);
  const [duration, setDuration] = useState(120);
  const [sessionsCount, setSessionsCount] = useState(5);
  const [priceEgp, setPriceEgp] = useState('2500');
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [transmission, setTransmission] = useState<'both' | 'automatic' | 'manual'>('both');
  const [learnItems, setLearnItems] = useState<PackageLearnItem[]>([]);
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const openCreate = () => {
    setEditingPkg(null);
    setDuration(120);
    setSessionsCount(5);
    setPriceEgp('2500');
    setTitleAr('');
    setTitleEn('');
    setTransmission('both');
    setLearnItems([]);
    setActive(true);
    setError(null);
    setShowModal(true);
  };

  const openEdit = (pkg: CenterPackage) => {
    setEditingPkg(pkg);
    setDuration(pkg.sessionDurationMinutes || 120);
    setSessionsCount(pkg.sessionsCount || 1);
    setPriceEgp(String(pkg.priceEgp || ''));
    setTitleAr(pkg.titleAr || '');
    setTitleEn(pkg.title || '');
    setTransmission(pkg.transmission || 'both');
    setLearnItems(Array.isArray(pkg.learnItems) ? [...pkg.learnItems] : []);
    setActive(pkg.active !== false);
    setError(null);
    setShowModal(true);
  };

  const handleSave = async () => {
    setError(null);
    const dur = Math.round(Number(duration));
    const sess = Math.round(Number(sessionsCount));
    const price = Number(priceEgp);
    if (!Number.isFinite(dur) || dur < 30 || dur > 360) {
      setError(isRtl ? 'مدة الجلسة يجب أن تكون بين 30 و360 دقيقة' : 'Duration must be 30–360 min');
      return;
    }
    if (!Number.isFinite(sess) || sess < 1 || sess > 100) {
      setError(isRtl ? 'عدد الجلسات يجب أن يكون بين 1 و100' : 'Sessions must be 1–100');
      return;
    }
    if (!Number.isFinite(price) || price <= 0 || price > 500000) {
      setError(isRtl ? 'يرجى إدخال سعر صحيح أكبر من صفر' : 'Enter a valid price > 0');
      return;
    }
    if (learnItems.length === 0) {
      setError(
        isRtl
          ? 'اختر مهارة واحدة على الأقل في قسم "ماذا ستتعلم"'
          : 'Select or add at least one "What you will learn" item'
      );
      return;
    }

    const fallback = buildDefaultPackageTitle(sess, dur);
    const payload = {
      title: titleEn.trim() || fallback.en,
      titleAr: titleAr.trim() || titleEn.trim() || fallback.ar,
      sessionDurationMinutes: dur,
      sessionsCount: sess,
      priceEgp: Math.round(price),
      learnItems,
      transmission,
      active,
    };

    setSaving(true);
    try {
      const res = editingPkg
        ? await ApiService.updateCenterPackage(centerId, editingPkg.id, payload, 'center_manager')
        : await ApiService.createCenterPackage(centerId, payload, 'center_manager');
      if (!res.success) {
        setError(
          isRtl
            ? res.errorAr || res.error || 'تعذر حفظ الباقة'
            : res.error || 'Could not save package'
        );
        return;
      }
      setShowModal(false);
      await onPackagesChanged();
      onToast(
        editingPkg
          ? isRtl
            ? 'تم تحديث الباقة'
            : 'Package updated'
          : isRtl
          ? 'تم إنشاء الباقة وإسنادها لكل المدربين تلقائياً'
          : 'Package created & auto-assigned to instructors'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pkg: CenterPackage) => {
    setDeletingId(pkg.id);
    try {
      const res = await ApiService.deleteCenterPackage(centerId, pkg.id, 'center_manager');
      if (res.success) {
        setConfirmDeleteId(null);
        await onPackagesChanged();
        onToast(isRtl ? 'تم حذف الباقة' : 'Package deleted');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const totalHours = computeTotalPackageHours(sessionsCount, duration);
  const perSession =
    sessionsCount > 0 && Number(priceEgp) > 0
      ? Math.round(Number(priceEgp) / sessionsCount)
      : 0;

  return (
    <View style={styles.sectionWrap}>
      <View style={[styles.headerRow, rtlRow(isRtl)]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, rtlText(isRtl)]}>
            {isRtl ? 'باقات التدريب بالمركز' : 'Center Packages'}
          </Text>
          <Text style={[styles.subText, rtlText(isRtl)]}>
            {isRtl
              ? `تُسند تلقائياً لكل المدربين (${driversCount}) ويمكن تخصيصها لأي مدرب`
              : `Auto-assigned to all ${driversCount} instructor(s) with per-instructor override`}
          </Text>
        </View>
        <DrevoButton
          size="xs"
          variant="primary"
          onPress={openCreate}
          leftIcon={<Plus size={12} color="#FFFFFF" />}
          isRtl={isRtl}
        >
          {isRtl ? 'إضافة باقة' : 'Add'}
        </DrevoButton>
      </View>

      {packages.length === 0 ? (
        <View style={styles.emptyCard}>
          <Package size={32} color={DREVO_COLORS.inkMuted} />
          <Text style={styles.emptyTitle}>
            {isRtl ? 'لا توجد باقات مضافة بعد' : 'No packages created yet'}
          </Text>
          <Text style={styles.emptyDesc}>
            {isRtl
              ? 'أضف أول باقة وحدد مدة الجلسة، عدد الجلسات، السعر، وماذا سيتعلم المتدرب.'
              : 'Add your first package with session duration, count, price, and learning items.'}
          </Text>
          <DrevoButton size="sm" variant="primary" onPress={openCreate} isRtl={isRtl}>
            {isRtl ? 'إنشاء أول باقة' : 'Create First Package'}
          </DrevoButton>
        </View>
      ) : (
        packages.map((pkg) => (
          <View key={pkg.id} style={styles.pkgCard}>
            <View style={[styles.pkgTopRow, rtlRow(isRtl)]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.pkgTitle, rtlText(isRtl)]}>
                  {isRtl ? pkg.titleAr || pkg.title : pkg.title}
                </Text>
                <View style={[styles.specRow, rtlRow(isRtl)]}>
                  <View style={[styles.specBadge, rtlRow(isRtl)]}>
                    <Layers size={11} color={DREVO_COLORS.cobalt} />
                    <Text style={styles.specText}>
                      {pkg.sessionsCount} {isRtl ? 'جلسات' : 'sessions'}
                    </Text>
                  </View>
                  <View style={[styles.specBadge, rtlRow(isRtl)]}>
                    <Clock size={11} color={DREVO_COLORS.cobalt} />
                    <Text style={styles.specText}>
                      {formatPackageDurationShort(pkg.sessionDurationMinutes, isRtl)} (
                      {pkg.totalHours} {isRtl ? 'س' : 'hrs'})
                    </Text>
                  </View>
                </View>
              </View>
              <View style={{ alignItems: isRtl ? 'flex-start' : 'flex-end' }}>
                <Text style={styles.pkgPrice}>
                  {pkg.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </Text>
                <Text style={styles.pkgPerSession}>
                  {Math.round(pkg.priceEgp / Math.max(1, pkg.sessionsCount)).toLocaleString()}{' '}
                  {isRtl ? 'ج.م/حصة' : '/session'}
                </Text>
              </View>
            </View>

            <View style={styles.learnPreviewBox}>
              <Text style={[styles.learnPreviewTitle, rtlText(isRtl)]}>
                {isRtl ? 'ماذا سيتعلم المتدرب:' : 'What you will learn:'}
              </Text>
              {pkg.learnItems.map((it) => (
                <View key={it.id} style={[styles.learnItemRow, rtlRow(isRtl)]}>
                  <Check size={12} color="#059669" strokeWidth={2.5} />
                  <Text style={[styles.learnItemText, rtlText(isRtl)]}>
                    {formatPackageLearnItemText(it, isRtl)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={[styles.cardActionsRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => openEdit(pkg)}
                style={[styles.editBtn, rtlRow(isRtl)]}
              >
                <Edit3 size={13} color={DREVO_COLORS.cobalt} />
                <Text style={styles.editBtnText}>{isRtl ? 'تعديل' : 'Edit'}</Text>
              </TouchableOpacity>

              {confirmDeleteId === pkg.id ? (
                <View style={[styles.confirmRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    disabled={deletingId === pkg.id}
                    onPress={() => handleDelete(pkg)}
                    style={styles.confirmDelBtn}
                  >
                    <Text style={styles.confirmDelText}>
                      {deletingId === pkg.id
                        ? isRtl
                          ? 'جاري...'
                          : '...'
                        : isRtl
                        ? 'تأكيد الحذف'
                        : 'Confirm'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity accessibilityRole="button"
                    onPress={() => setConfirmDeleteId(null)}
                    style={styles.cancelDelBtn}
                  >
                    <Text style={styles.cancelDelText}>{isRtl ? 'إلغاء' : 'Cancel'}</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity accessibilityRole="button"
                  onPress={() => setConfirmDeleteId(pkg.id)}
                  style={[styles.deleteBtn, rtlRow(isRtl)]}
                >
                  <Trash2 size={13} color="#DC2626" />
                  <Text style={styles.deleteBtnText}>{isRtl ? 'حذف' : 'Delete'}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))
      )}

      {/* Create / Edit Package Modal */}
      <DrevoModal
        visible={showModal}
        onClose={() => setShowModal(false)}
        title={
          editingPkg
            ? isRtl
              ? 'تعديل باقة التدريب'
              : 'Edit Package'
            : isRtl
            ? 'إضافة باقة جديدة'
            : 'New Package'
        }
        subtitle={
          isRtl
            ? 'المدة، عدد الجلسات، السعر، وما ستتعلمه حقول إلزامية'
            : 'Duration, sessions, price & learning items are required'
        }
        isRtl={isRtl}
        fullHeight
        footer={
          <DrevoButton
            fullWidth
            size="md"
            variant="primary"
            loading={saving}
            onPress={handleSave}
            isRtl={isRtl}
          >
            {editingPkg
              ? isRtl
                ? 'حفظ تعديلات الباقة'
                : 'Save Package'
              : isRtl
              ? 'إنشاء وإسناد تلقائي'
              : 'Create & Auto-Assign'}
          </DrevoButton>
        }
      >
        <View style={styles.modalBody}>
          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Session duration */}
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'مدة الجلسة (دقيقة) *' : 'Session Duration (minutes) *'}
          </Text>
          <View style={[styles.chipWrap, rtlRow(isRtl)]}>
            {PACKAGE_DURATION_PRESETS.map((m) => (
              <TouchableOpacity accessibilityRole="button"
                key={m}
                onPress={() => setDuration(m)}
                style={[styles.presetChip, duration === m && styles.presetChipActive]}
              >
                <Text
                  style={[
                    styles.presetChipText,
                    duration === m && styles.presetChipTextActive,
                  ]}
                >
                  {m} {isRtl ? 'د' : 'min'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Number of sessions */}
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'عدد الجلسات *' : 'Number of Sessions *'}
          </Text>
          <View style={[styles.stepperRow, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setSessionsCount((c) => Math.max(1, c - 1))}
              style={styles.stepperBtn}
            >
              <Minus size={16} color={DREVO_COLORS.ink} />
            </TouchableOpacity>
            <Text style={styles.stepperValue}>{sessionsCount}</Text>
            <TouchableOpacity accessibilityRole="button"
              onPress={() => setSessionsCount((c) => Math.min(100, c + 1))}
              style={styles.stepperBtn}
            >
              <Plus size={16} color={DREVO_COLORS.ink} />
            </TouchableOpacity>
          </View>

          {/* Price */}
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'السعر الإجمالي (ج.م) *' : 'Total Price (EGP) *'}
          </Text>
          <TextInput
            value={priceEgp}
            onChangeText={setPriceEgp}
            keyboardType="numeric"
            placeholder="2500"
            placeholderTextColor={DREVO_COLORS.inkMuted}
            style={[styles.textInput, rtlText(isRtl)]}
          />

          {/* Live Summary */}
          <View style={[styles.summaryBar, rtlRow(isRtl)]}>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>{isRtl ? 'إجمالي الساعات' : 'Total Hours'}</Text>
              <Text style={styles.summaryVal}>
                {totalHours} {isRtl ? 'س' : 'hrs'}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>{isRtl ? 'سعر الجلسة' : 'Per Session'}</Text>
              <Text style={[styles.summaryVal, { color: DREVO_COLORS.cobalt }]}>
                {perSession.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </Text>
            </View>
          </View>

          {/* Optional titles */}
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'اسم الباقة (اختياري)' : 'Package Title (optional)'}
          </Text>
          <TextInput
            value={isRtl ? titleAr : titleEn}
            onChangeText={isRtl ? setTitleAr : setTitleEn}
            placeholder={
              isRtl
                ? buildDefaultPackageTitle(sessionsCount, duration).ar
                : buildDefaultPackageTitle(sessionsCount, duration).en
            }
            placeholderTextColor={DREVO_COLORS.inkMuted}
            style={[styles.textInput, rtlText(isRtl)]}
          />

          {/* What you will learn */}
          <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
            {isRtl ? 'ماذا سيتعلم المتدرب؟ *' : 'What you will learn? *'}
          </Text>
          <MobileLearnItemsEditor
            items={learnItems}
            onChange={setLearnItems}
            isRtl={isRtl}
          />
        </View>
      </DrevoModal>
    </View>
  );
};

interface DriverPackagesMobileModalProps {
  centerId: string;
  driver: Instructor | null;
  isRtl: boolean;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onToast: (msg: string) => void;
}

interface MobileDraftRow {
  packageId: string;
  enabled: boolean;
  expanded: boolean;
  hasCustomOverride: boolean;
  resetToDefault: boolean;
  customPriceEgp: string;
  customSessionsCount: number;
  customSessionDurationMinutes: number;
  customLearnItems: PackageLearnItem[];
  base: InstructorAssignedPackage;
}

export const DriverPackagesMobileModal: React.FC<DriverPackagesMobileModalProps> = ({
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
  const [rows, setRows] = useState<MobileDraftRow[]>([]);

  useEffect(() => {
    if (!driver) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const list = await ApiService.getCenterDriverPackages(centerId, driver.id, 'center_manager');
      if (cancelled) return;
      if (!list) {
        setError(isRtl ? 'تعذر تحميل باقات المدرب' : 'Could not load packages');
        setRows([]);
      } else {
        setRows(
          list.map((p) => ({
            packageId: p.packageId,
            enabled: p.enabled !== false,
            expanded: false,
            hasCustomOverride: Boolean(p.isOverridden),
            resetToDefault: false,
            customPriceEgp: String(p.priceEgp || ''),
            customSessionsCount: p.sessionsCount || 1,
            customSessionDurationMinutes: p.sessionDurationMinutes || 120,
            customLearnItems: Array.isArray(p.learnItems) ? [...p.learnItems] : [],
            base: p,
          }))
        );
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [centerId, driver?.id]);

  const updateRow = (id: string, fn: (r: MobileDraftRow) => MobileDraftRow) => {
    setRows((prev) => prev.map((r) => (r.packageId === id ? fn(r) : r)));
  };

  const handleSave = async () => {
    if (!driver) return;
    setError(null);
    setSaving(true);
    try {
      const assignments = rows.map((r) => {
        if (r.resetToDefault) {
          return { packageId: r.packageId, enabled: r.enabled, resetToDefault: true };
        }
        if (r.hasCustomOverride) {
          return {
            packageId: r.packageId,
            enabled: r.enabled,
            customPriceEgp: Math.round(Number(r.customPriceEgp)) || null,
            customSessionsCount: Math.round(Number(r.customSessionsCount)) || null,
            customSessionDurationMinutes:
              Math.round(Number(r.customSessionDurationMinutes)) || null,
            customLearnItems: r.customLearnItems,
          };
        }
        return { packageId: r.packageId, enabled: r.enabled };
      });
      const res = await ApiService.saveCenterDriverPackages(
        centerId,
        driver.id,
        assignments,
        'center_manager'
      );
      if (!res.success) {
        setError(res.errorAr || res.error || (isRtl ? 'تعذر الحفظ' : 'Could not save'));
        return;
      }
      await onSaved();
      onToast(isRtl ? 'تم حفظ باقات المدرب' : 'Instructor packages saved');
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <DrevoModal
      visible={Boolean(driver)}
      onClose={onClose}
      title={
        driver
          ? isRtl
            ? `باقات ${driver.nameAr || driver.name}`
            : `${driver.name}'s Packages`
          : ''
      }
      subtitle={
        isRtl
          ? 'افتراضياً بنفس أسعار المركز. عدّل أو أخفِ أي باقة لهذا المدرب فقط.'
          : 'Inherits center defaults. Customize or hide any package for this instructor.'
      }
      isRtl={isRtl}
      fullHeight
      footer={
        <DrevoButton
          fullWidth
          size="md"
          variant="primary"
          loading={saving}
          disabled={loading || rows.length === 0}
          onPress={handleSave}
          isRtl={isRtl}
        >
          {isRtl ? 'حفظ باقات المدرب' : 'Save Instructor Packages'}
        </DrevoButton>
      }
    >
      <View style={styles.modalBody}>
        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
        {loading ? (
          <ActivityIndicator color={DREVO_COLORS.cobalt} style={{ marginVertical: 28 }} />
        ) : rows.length === 0 ? (
          <Text style={[styles.emptyDesc, { textAlign: 'center', marginVertical: 24 }]}>
            {isRtl
              ? 'أضف باقات في تبويب الباقات لتظهر هنا تلقائياً.'
              : 'Create packages in the Packages tab first.'}
          </Text>
        ) : (
          rows.map((r) => {
            const isCustom = r.hasCustomOverride && !r.resetToDefault;
            return (
              <View key={r.packageId} style={styles.overrideCard}>
                <View style={[styles.overrideTopRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    onPress={() =>
                      updateRow(r.packageId, (row) => ({ ...row, enabled: !row.enabled }))
                    }
                    style={[styles.checkbox, r.enabled && styles.checkboxChecked]}
                  >
                    {r.enabled && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.pkgTitle, rtlText(isRtl)]}>
                      {isRtl ? r.base.titleAr || r.base.title : r.base.title}
                    </Text>
                    <Text style={[styles.subText, rtlText(isRtl)]}>
                      {Number(r.customPriceEgp || r.base.priceEgp).toLocaleString()}{' '}
                      {isRtl ? 'ج.م' : 'EGP'} · {r.customSessionsCount}{' '}
                      {isRtl ? 'جلسات' : 'sessions'} · {r.customSessionDurationMinutes}{' '}
                      {isRtl ? 'د' : 'min'}
                    </Text>
                    <View style={[styles.statusMiniRow, rtlRow(isRtl)]}>
                      {!r.enabled ? (
                        <>
                          <EyeOff size={11} color="#64748B" />
                          <Text style={[styles.statusMiniText, { color: '#64748B' }]}>
                            {isRtl ? 'مخفية' : 'Hidden'}
                          </Text>
                        </>
                      ) : isCustom ? (
                        <>
                          <SlidersHorizontal size={11} color={DREVO_COLORS.cobalt} />
                          <Text style={[styles.statusMiniText, { color: DREVO_COLORS.cobalt }]}>
                            {isRtl ? 'مخصصة للمدرب' : 'Custom override'}
                          </Text>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={11} color="#059669" />
                          <Text style={[styles.statusMiniText, { color: '#059669' }]}>
                            {isRtl ? 'افتراضي المركز' : 'Center default'}
                          </Text>
                        </>
                      )}
                    </View>
                  </View>
                </View>

                <View style={[styles.cardActionsRow, rtlRow(isRtl)]}>
                  <TouchableOpacity accessibilityRole="button"
                    onPress={() =>
                      updateRow(r.packageId, (row) => ({ ...row, expanded: !row.expanded }))
                    }
                    style={[styles.editBtn, rtlRow(isRtl)]}
                  >
                    <Text style={styles.editBtnText}>
                      {r.expanded
                        ? isRtl
                          ? 'إخفاء التخصيص'
                          : 'Hide'
                        : isRtl
                        ? 'تخصيص للمدرب'
                        : 'Customize'}
                    </Text>
                  </TouchableOpacity>
                  {isCustom && (
                    <TouchableOpacity accessibilityRole="button"
                      onPress={() =>
                        updateRow(r.packageId, (row) => ({
                          ...row,
                          enabled: true,
                          hasCustomOverride: false,
                          resetToDefault: true,
                          expanded: false,
                          customPriceEgp: String(
                            row.base.defaults?.priceEgp ?? row.base.priceEgp
                          ),
                          customSessionsCount:
                            row.base.defaults?.sessionsCount ?? row.base.sessionsCount,
                          customSessionDurationMinutes:
                            row.base.defaults?.sessionDurationMinutes ??
                            row.base.sessionDurationMinutes,
                          customLearnItems: Array.isArray(row.base.defaults?.learnItems)
                            ? [...row.base.defaults.learnItems]
                            : [...row.base.learnItems],
                        }))
                      }
                      style={[styles.cancelDelBtn, rtlRow(isRtl), { gap: 4 }]}
                    >
                      <RotateCcw size={12} color={DREVO_COLORS.ink} />
                      <Text style={styles.cancelDelText}>
                        {isRtl ? 'الافتراضي' : 'Reset'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {r.expanded && (
                  <View style={styles.overrideExpandBox}>
                    <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                      {isRtl ? 'سعر خاص للمدرب (ج.م)' : 'Custom Price (EGP)'}
                    </Text>
                    <TextInput
                      value={r.customPriceEgp}
                      onChangeText={(txt: string) =>
                        updateRow(r.packageId, (row) => ({
                          ...row,
                          hasCustomOverride: true,
                          resetToDefault: false,
                          customPriceEgp: txt,
                        }))
                      }
                      keyboardType="numeric"
                      style={[styles.textInput, rtlText(isRtl)]}
                    />
                    <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                      {isRtl ? 'عدد الجلسات' : 'Sessions Count'}
                    </Text>
                    <View style={[styles.stepperRow, rtlRow(isRtl)]}>
                      <TouchableOpacity accessibilityRole="button"
                        onPress={() =>
                          updateRow(r.packageId, (row) => ({
                            ...row,
                            hasCustomOverride: true,
                            resetToDefault: false,
                            customSessionsCount: Math.max(1, row.customSessionsCount - 1),
                          }))
                        }
                        style={styles.stepperBtn}
                      >
                        <Minus size={14} color={DREVO_COLORS.ink} />
                      </TouchableOpacity>
                      <Text style={styles.stepperValue}>{r.customSessionsCount}</Text>
                      <TouchableOpacity accessibilityRole="button"
                        onPress={() =>
                          updateRow(r.packageId, (row) => ({
                            ...row,
                            hasCustomOverride: true,
                            resetToDefault: false,
                            customSessionsCount: Math.min(100, row.customSessionsCount + 1),
                          }))
                        }
                        style={styles.stepperBtn}
                      >
                        <Plus size={14} color={DREVO_COLORS.ink} />
                      </TouchableOpacity>
                    </View>

                    <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                      {isRtl ? 'مدة الجلسة (دقيقة)' : 'Session Duration (min)'}
                    </Text>
                    <View style={[styles.chipWrap, rtlRow(isRtl)]}>
                      {PACKAGE_DURATION_PRESETS.map((m) => (
                        <TouchableOpacity accessibilityRole="button"
                          key={m}
                          onPress={() =>
                            updateRow(r.packageId, (row) => ({
                              ...row,
                              hasCustomOverride: true,
                              resetToDefault: false,
                              customSessionDurationMinutes: m,
                            }))
                          }
                          style={[
                            styles.presetChip,
                            r.customSessionDurationMinutes === m && styles.presetChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.presetChipText,
                              r.customSessionDurationMinutes === m && styles.presetChipTextActive,
                            ]}
                          >
                            {m}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <Text style={[styles.fieldLabel, rtlText(isRtl)]}>
                      {isRtl ? 'ماذا سيتعلم المتدرب' : 'What you will learn'}
                    </Text>
                    <MobileLearnItemsEditor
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
                    />
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  sectionWrap: { gap: 12 },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heading: {
    fontSize: 16,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
  },
  subText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.card,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: DREVO_COLORS.ink },
  emptyDesc: { fontSize: 12, color: DREVO_COLORS.inkMuted, textAlign: 'center' },
  pkgCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: DREVO_RADII.card,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    padding: 14,
    gap: 10,
    ...DREVO_SHADOWS.card,
  },
  pkgTopRow: {
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  pkgTitle: { fontSize: 14, fontWeight: '800', color: DREVO_COLORS.ink },
  specRow: { flexWrap: 'wrap', gap: 6, marginTop: 6 },
  specBadge: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
  },
  specText: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.ink },
  pkgPrice: { fontSize: 15, fontWeight: '900', color: DREVO_COLORS.cobalt },
  pkgPerSession: { fontSize: 10, fontWeight: '600', color: DREVO_COLORS.inkMuted },
  learnPreviewBox: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 10,
    gap: 5,
  },
  learnPreviewTitle: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.ink },
  learnItemRow: { alignItems: 'center', gap: 6 },
  learnItemText: { flex: 1, fontSize: 11, color: DREVO_COLORS.inkSecondary, fontWeight: '600' },
  cardActionsRow: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
  },
  editBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  editBtnText: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.cobalt },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteBtnText: { fontSize: 12, fontWeight: '800', color: '#DC2626' },
  confirmRow: { alignItems: 'center', gap: 6 },
  confirmDelBtn: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#DC2626',
  },
  confirmDelText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  cancelDelBtn: {
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelDelText: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.ink },
  modalBody: { gap: 10, paddingBottom: 16 },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  errorText: { fontSize: 12, fontWeight: '700', color: '#DC2626' },
  fieldLabel: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink, marginTop: 4 },
  chipWrap: { flexWrap: 'wrap', gap: 6 },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  presetChipActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
  presetChipText: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.inkSecondary },
  presetChipTextActive: { color: '#FFFFFF' },
  stepperRow: { alignItems: 'center', gap: 14 },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontSize: 18,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    minWidth: 36,
    textAlign: 'center',
  },
  textInput: {
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    backgroundColor: '#FFFFFF',
  },
  summaryBar: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-around',
  },
  summaryCell: { alignItems: 'center' },
  summaryLabel: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.inkSecondary },
  summaryVal: { fontSize: 15, fontWeight: '900', color: DREVO_COLORS.ink, marginTop: 2 },
  learnEditorWrap: { gap: 8 },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    backgroundColor: '#FFFFFF',
  },
  catChipActive: {
    backgroundColor: DREVO_COLORS.ink,
    borderColor: DREVO_COLORS.ink,
  },
  catChipText: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.inkSecondary },
  catChipTextActive: { color: '#FFFFFF' },
  presetsList: { gap: 6 },
  presetRow: {
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    backgroundColor: '#FFFFFF',
  },
  presetRowChecked: {
    borderColor: DREVO_COLORS.cobalt,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#CBD2E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: DREVO_COLORS.cobalt,
  },
  presetLabel: { flex: 1, fontSize: 12, fontWeight: '600', color: DREVO_COLORS.ink },
  customBox: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  customBoxTitle: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.ink },
  customInputRow: { alignItems: 'center', gap: 6 },
  customInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    color: DREVO_COLORS.ink,
  },
  customAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.ink,
  },
  customAddBtnText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  customPill: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
  },
  customPillText: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.cobalt },
  selectedCounter: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  overrideCard: {
    borderWidth: 1,
    borderColor: DREVO_COLORS.line,
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  overrideTopRow: { alignItems: 'flex-start', gap: 10 },
  statusMiniRow: { alignItems: 'center', gap: 4, marginTop: 4 },
  statusMiniText: { fontSize: 10, fontWeight: '800' },
  overrideExpandBox: {
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
  },
});
