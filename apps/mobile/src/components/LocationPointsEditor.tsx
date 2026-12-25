import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CheckCircle2,
  Crosshair,
  MapPin,
  Navigation,
  Plus,
  Trash2,
} from 'lucide-react-native';
import type { CenterPoint, Coordinates } from '../core/types';
import { resolveHubCoordinatesForArea } from '../services/studentLocation';
import { getNativeLocation, triggerHaptic } from '../services/nativeBridge';
import { DREVO_COLORS, DREVO_RADII, rtlRow, rtlText } from '../theme/drevoTheme';
import { MapViewCard } from './MapViewCard';

export interface LocationPointsEditorProps {
  title?: string;
  entityName: string;
  locationArea?: string;
  address: string;
  addressAr?: string;
  coordinates?: Coordinates;
  points: CenterPoint[];
  onChangeAddress: (address: string, addressAr?: string) => void;
  onChangeCoordinates: (coords: Coordinates) => void;
  onChangePoints: (points: CenterPoint[]) => void;
  isRtl?: boolean;
  compact?: boolean;
  showArabicAddress?: boolean;
}

export const LocationPointsEditor: React.FC<LocationPointsEditorProps> = ({
  title,
  entityName,
  locationArea,
  address,
  addressAr = '',
  coordinates,
  points,
  onChangeAddress,
  onChangeCoordinates,
  onChangePoints,
  isRtl = true,
  compact = false,
  showArabicAddress = false,
}) => {
  const areaHub = useMemo(() => resolveHubCoordinatesForArea(locationArea), [locationArea]);

  const effectiveCoords: Coordinates =
    coordinates &&
    typeof coordinates.lat === 'number' &&
    typeof coordinates.lng === 'number' &&
    !isNaN(coordinates.lat) &&
    !isNaN(coordinates.lng)
      ? coordinates
      : { lat: areaHub.lat, lng: areaHub.lng };

  const [placementTarget, setPlacementTarget] = useState<'main' | string>('main');
  const [newPointName, setNewPointName] = useState('');
  const [newPointNameAr, setNewPointNameAr] = useState('');
  const [newPointAddress, setNewPointAddress] = useState('');
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  const handleMapCoordinatePick = (picked: Coordinates) => {
    const rounded = {
      lat: Number(picked.lat.toFixed(6)),
      lng: Number(picked.lng.toFixed(6)),
    };
    if (placementTarget === 'main') {
      onChangeCoordinates(rounded);
    } else {
      onChangePoints(
        points.map((pt) => (pt.id === placementTarget ? { ...pt, coordinates: rounded } : pt))
      );
    }
  };

  const handleSnapToGps = async () => {
    setIsLocating(true);
    setGpsStatus(null);
    triggerHaptic('light');
    try {
      const live = await getNativeLocation();
      const next = {
        lat: Number(live.lat.toFixed(6)),
        lng: Number(live.lng.toFixed(6)),
      };
      handleMapCoordinatePick(next);
      setGpsStatus(
        isRtl ? 'تم تحديد موقعك الحالي بدقة' : 'Snapped to current GPS location'
      );
    } catch {
      setGpsStatus(
        isRtl
          ? 'تعذر الوصول للموقع التلقائي — اضغط مباشرة على الخريطة لتحديد الموقع'
          : 'GPS unavailable — tap directly on the map to set pin'
      );
    } finally {
      setIsLocating(false);
    }
  };

  const handleSnapToAreaHub = () => {
    triggerHaptic('light');
    handleMapCoordinatePick({ lat: areaHub.lat, lng: areaHub.lng });
  };

  const handleAddPoint = () => {
    const labelEn = newPointName.trim() || newPointNameAr.trim();
    if (!labelEn) return;
    triggerHaptic('medium');
    const labelAr = newPointNameAr.trim() || labelEn;
    const addr = newPointAddress.trim() || address || locationArea || '';
    const offset = points.length * 0.004;
    const nextPoint: CenterPoint = {
      id: `pt-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      nameEn: labelEn,
      nameAr: labelAr,
      addressEn: addr,
      addressAr: addr,
      coordinates: {
        lat: Number((effectiveCoords.lat + offset).toFixed(6)),
        lng: Number((effectiveCoords.lng + offset).toFixed(6)),
      },
    };
    onChangePoints([...points, nextPoint]);
    setPlacementTarget(nextPoint.id);
    setNewPointName('');
    setNewPointNameAr('');
    setNewPointAddress('');
  };

  const handleRemovePoint = (id: string) => {
    triggerHaptic('light');
    onChangePoints(points.filter((p) => p.id !== id));
    if (placementTarget === id) {
      setPlacementTarget('main');
    }
  };

  const activePointCoords =
    placementTarget !== 'main'
      ? points.find((p) => p.id === placementTarget)?.coordinates || effectiveCoords
      : effectiveCoords;

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      {/* Header */}
      <View style={[styles.headerRow, rtlRow(isRtl)]}>
        <View style={styles.iconBox}>
          <MapPin size={18} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, rtlText(isRtl)]}>
            {title ||
              (isRtl
                ? 'الموقع على الخريطة ونقاط التجمع / التوصيل'
                : 'Map Location & Pickup Points')}
          </Text>
          <Text style={[styles.subtitle, rtlText(isRtl)]}>
            {isRtl
              ? 'اضغط على الخريطة أو اسحب الدبوس لتحديد الموقع الدقيق وحساب المسافة للطلاب'
              : 'Tap the map or drag the pin so students see exact distance & meeting spots'}
          </Text>
        </View>
      </View>

      <View style={[styles.actionsRow, rtlRow(isRtl)]}>
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.8}
          disabled={isLocating}
          onPress={handleSnapToGps}
          style={[styles.gpsBtn, rtlRow(isRtl), isLocating && { opacity: 0.6 }]}
        >
          {isLocating ? (
            <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
          ) : (
            <Crosshair size={14} color={DREVO_COLORS.cobalt} />
          )}
          <Text style={styles.gpsBtnText}>
            {isRtl ? 'موقعي الحالي' : 'Use My GPS'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.8}
          onPress={handleSnapToAreaHub}
          style={[styles.hubBtn, rtlRow(isRtl)]}
        >
          <Navigation size={13} color={DREVO_COLORS.inkMuted} />
          <Text style={styles.hubBtnText}>
            {isRtl ? `مركز ${areaHub.nameAr}` : `${areaHub.nameEn} Hub`}
          </Text>
        </TouchableOpacity>
      </View>

      {gpsStatus ? (
        <View style={styles.statusBanner}>
          <Text style={[styles.statusText, rtlText(isRtl)]}>{gpsStatus}</Text>
        </View>
      ) : null}

      {/* Street Address Fields */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.label, rtlText(isRtl)]}>
          {isRtl
            ? showArabicAddress
              ? 'العنوان التفصيلي (بالإنجليزية)'
              : 'العنوان التفصيلي / العلامة المميزة'
            : 'Detailed Street Address / Landmark'}
        </Text>
        <TextInput
          value={address}
          onChangeText={(txt: string) =>
            onChangeAddress(txt, showArabicAddress ? addressAr : txt)
          }
          placeholder={
            isRtl
              ? 'مثال: شارع التسعين الشمالي، أمام بوابة كايرو فيستيفال'
              : 'e.g. North 90 St, Cairo Festival Gate 2'
          }
          placeholderTextColor="#6B7189"
          style={[styles.input, rtlText(isRtl)]}
        />
      </View>

      {showArabicAddress && (
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, rtlText(isRtl)]}>
            {isRtl ? 'العنوان التفصيلي (بالعربية)' : 'Street Address (Arabic)'}
          </Text>
          <TextInput
            value={addressAr}
            onChangeText={(txt: string) => onChangeAddress(address, txt)}
            placeholder="مثال: التجمع الخامس - محور التسعين الشمالي"
            placeholderTextColor="#6B7189"
            style={[styles.input, rtlText(true)]}
          />
        </View>
      )}

      {/* Placement Mode Selector */}
      <View style={[styles.targetBar, rtlRow(isRtl)]}>
        <Text style={[styles.targetHint, rtlText(isRtl)]}>
          {isRtl ? 'النقر على الخريطة يحدد:' : 'Map tap updates:'}
        </Text>
        <TouchableOpacity accessibilityRole="button"
          activeOpacity={0.8}
          onPress={() => setPlacementTarget('main')}
          style={[
            styles.targetChip,
            rtlRow(isRtl),
            placementTarget === 'main' && styles.targetChipPrimaryActive,
          ]}
        >
          <MapPin
            size={12}
            color={placementTarget === 'main' ? '#FFFFFF' : DREVO_COLORS.inkSecondary}
          />
          <Text
            style={[
              styles.targetChipText,
              placementTarget === 'main' && { color: '#FFFFFF' },
            ]}
          >
            {isRtl ? 'الموقع الرئيسي' : 'Main Location'}
          </Text>
        </TouchableOpacity>
        {points.map((pt, idx) => {
          const active = placementTarget === pt.id;
          return (
            <TouchableOpacity accessibilityRole="button"
              key={pt.id}
              activeOpacity={0.8}
              onPress={() => setPlacementTarget(pt.id)}
              style={[
                styles.targetChip,
                rtlRow(isRtl),
                active && styles.targetChipPointActive,
              ]}
            >
              <Text
                style={[styles.targetChipText, active && { color: '#FFFFFF' }]}
                numberOfLines={1}
              >
                #{idx + 1} {isRtl ? pt.nameAr || pt.nameEn : pt.nameEn}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Interactive Map Picker */}
      <MapViewCard
        centerName={entityName || (isRtl ? 'الموقع المحدد' : 'Selected Location')}
        address={addressAr && isRtl ? addressAr : address || locationArea}
        coordinates={activePointCoords}
        points={points}
        selectedPointId={placementTarget !== 'main' ? placementTarget : undefined}
        onSelectPoint={(ptId) => setPlacementTarget(ptId)}
        editable
        onCoordinatesChange={handleMapCoordinatePick}
        hidePointsList
        height={compact ? 210 : 250}
        isRtl={isRtl}
      />

      {/* Coordinate Readout */}
      <View style={[styles.coordBar, rtlRow(isRtl)]}>
        <Text style={styles.coordLabel}>
          {isRtl ? 'الإحداثيات المحفوظة:' : 'Saved Coords:'}{' '}
          <Text style={styles.coordValue}>
            {effectiveCoords.lat.toFixed(5)}, {effectiveCoords.lng.toFixed(5)}
          </Text>
        </Text>
        <Text style={styles.pointsCount}>
          {points.length}{' '}
          {isRtl
            ? 'نقطة تجمع مضافة'
            : `pickup point${points.length === 1 ? '' : 's'}`}
        </Text>
      </View>

      {/* Configurable Student Pickup Points */}
      <View style={styles.pointsCard}>
        <Text style={[styles.pointsTitle, rtlText(isRtl)]}>
          {isRtl
            ? 'نقاط التجمع / التوصيل المتاحة للطلاب'
            : 'Configurable Student Pickup / Meeting Points'}
        </Text>
        <Text style={[styles.pointsSub, rtlText(isRtl)]}>
          {isRtl
            ? 'يمكن للطالب اختيار النقطة الأقرب إليه على الخريطة'
            : 'Students pick their preferred point on the map'}
        </Text>

        {points.map((pt, idx) => {
          const isEditingThis = placementTarget === pt.id;
          return (
            <TouchableOpacity accessibilityRole="button"
              key={pt.id}
              activeOpacity={0.85}
              onPress={() => setPlacementTarget(pt.id)}
              style={[
                styles.pointRow,
                rtlRow(isRtl),
                isEditingThis && styles.pointRowActive,
              ]}
            >
              <View
                style={[
                  styles.pointBadge,
                  isEditingThis && { backgroundColor: DREVO_COLORS.emerald },
                ]}
              >
                <Text
                  style={[
                    styles.pointBadgeText,
                    isEditingThis && { color: '#FFFFFF' },
                  ]}
                >
                  {idx + 1}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.pointName, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? pt.nameAr || pt.nameEn : pt.nameEn}
                </Text>
                <Text style={[styles.pointAddr, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl ? pt.addressAr || pt.addressEn : pt.addressEn || pt.addressAr} ·{' '}
                  {pt.coordinates.lat.toFixed(4)}, {pt.coordinates.lng.toFixed(4)}
                </Text>
              </View>
              {isEditingThis && (
                <View style={[styles.pinningTag, rtlRow(isRtl)]}>
                  <CheckCircle2 size={13} color={DREVO_COLORS.emerald} />
                  <Text style={styles.pinningText}>
                    {isRtl ? 'حدد' : 'Pinning'}
                  </Text>
                </View>
              )}
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={() => handleRemovePoint(pt.id)}
                style={styles.deleteBtn}
              >
                <Trash2 size={15} color={DREVO_COLORS.crimson} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        })}

        {/* Add New Point Form */}
        <View style={styles.addForm}>
          <TextInput
            value={newPointName}
            onChangeText={setNewPointName}
            placeholder={
              isRtl ? 'اسم النقطة (مثال: أمام مول بوينت 90)' : 'Point name (e.g. Point 90 Mall)'
            }
            placeholderTextColor="#6B7189"
            style={[styles.smallInput, rtlText(isRtl)]}
          />
          <View style={[styles.addRow, rtlRow(isRtl)]}>
            <TextInput
              value={newPointNameAr}
              onChangeText={setNewPointNameAr}
              placeholder={isRtl ? 'الاسم بالعربي (اختياري)' : 'Arabic label (optional)'}
              placeholderTextColor="#6B7189"
              style={[styles.smallInput, { flex: 1 }, rtlText(isRtl)]}
            />
            <TextInput
              value={newPointAddress}
              onChangeText={setNewPointAddress}
              placeholder={isRtl ? 'تفاصيل البوابة' : 'Gate details'}
              placeholderTextColor="#6B7189"
              style={[styles.smallInput, { flex: 1 }, rtlText(isRtl)]}
            />
          </View>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            disabled={!newPointName.trim() && !newPointNameAr.trim()}
            onPress={handleAddPoint}
            style={[
              styles.addBtn,
              rtlRow(isRtl),
              !newPointName.trim() && !newPointNameAr.trim() && { opacity: 0.4 },
            ]}
          >
            <Plus size={14} color="#FFFFFF" />
            <Text style={styles.addBtnText}>
              {isRtl ? 'إضافة نقطة تجمع' : 'Add pickup point'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: DREVO_RADII.card,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    padding: 16,
    gap: 12,
  },
  containerCompact: {
    padding: 14,
    gap: 10,
  },
  headerRow: {
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  actionsRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  gpsBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    gap: 6,
  },
  gpsBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  hubBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 5,
  },
  hubBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  statusBanner: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  fieldGroup: {
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  input: {
    minHeight: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  targetBar: {
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  targetHint: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  targetChip: {
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    gap: 4,
  },
  targetChipPrimaryActive: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  targetChipPointActive: {
    backgroundColor: DREVO_COLORS.emerald,
  },
  targetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
    maxWidth: 120,
  },
  coordBar: {
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexWrap: 'wrap',
    gap: 6,
  },
  coordLabel: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  coordValue: {
    color: DREVO_COLORS.ink,
    fontWeight: '800',
  },
  pointsCount: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  pointsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 12,
    gap: 8,
  },
  pointsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pointsSub: {
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  pointRow: {
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
  },
  pointRowActive: {
    borderColor: DREVO_COLORS.emerald,
    backgroundColor: DREVO_COLORS.emeraldSoft,
  },
  pointBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pointName: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  pointAddr: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  pinningTag: {
    alignItems: 'center',
    gap: 3,
  },
  pinningText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addForm: {
    gap: 8,
    paddingTop: 4,
  },
  addRow: {
    gap: 8,
  },
  smallInput: {
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: DREVO_COLORS.canvas,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  addBtn: {
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
