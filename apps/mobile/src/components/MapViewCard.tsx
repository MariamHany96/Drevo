import React, { useMemo, useState } from 'react';
import { Linking, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Check, Compass, Crosshair, ExternalLink, MapPin, Navigation } from 'lucide-react-native';
import { canUseAndroidNativeGoogleMaps } from '../core/config/mobileEnv';
import { calculateHaversineDistance, type CenterPoint, type Coordinates } from '../core/utils/geoDistance';
import { getNativeLocation, triggerHaptic } from '../services/nativeBridge';
import { DREVO_COLORS, DREVO_TYPE, rtlRow, rtlText } from '../theme/drevoTheme';
import { translate } from '../helpers/translate';

// Lazily load react-native-maps only when native map rendering is supported so
// missing native modules or unconfigured Android Google Maps keys never crash.
let NativeMapView: any = null;
let NativeMarker: any = null;
try {
  if (Platform.OS === 'ios' || (Platform.OS === 'android' && canUseAndroidNativeGoogleMaps())) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const RNMaps = require('react-native-maps');
    NativeMapView = RNMaps?.default || RNMaps;
    NativeMarker = RNMaps?.Marker || null;
  }
} catch {
  NativeMapView = null;
  NativeMarker = null;
}

class MapErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.warn('MapViewCard native map fallback activated:', error?.message);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export interface MapDiscoveryMarker {
  id: string;
  title: string;
  subtitle?: string;
  coordinates: Coordinates;
  distanceKm?: number | null;
  badgeText?: string;
  avatarUrl?: string;
  isSelected?: boolean;
  points?: CenterPoint[];
}

export interface MapViewCardProps {
  centerName: string;
  address?: string;
  coordinates?: Coordinates;
  studentCoordinates?: Coordinates | null;
  points?: CenterPoint[];
  selectedPointId?: string;
  onSelectPoint?: (pointId: string, point?: CenterPoint) => void;
  markers?: MapDiscoveryMarker[];
  selectedMarkerId?: string | null;
  onSelectMarker?: (markerId: string) => void;
  editable?: boolean;
  onCoordinatesChange?: (coords: Coordinates) => void;
  hidePointsList?: boolean;
  height?: number;
  isRtl?: boolean;
}

const DEFAULT_CAIRO_COORDS: Coordinates = { lat: 30.0195, lng: 31.4285 };

function isValidCoord(c?: Partial<Coordinates> | null): c is Coordinates {
  return Boolean(
    c &&
      typeof c.lat === 'number' &&
      typeof c.lng === 'number' &&
      !isNaN(c.lat) &&
      !isNaN(c.lng) &&
      c.lat >= -90 &&
      c.lat <= 90 &&
      c.lng >= -180 &&
      c.lng <= 180
  );
}

interface PlottedPin {
  id: string;
  label: string;
  coords: Coordinates;
  isSelected: boolean;
  kind: 'student' | 'marker' | 'point' | 'primary';
  onPress?: () => void;
}

function projectPinPercent(
  coord: Coordinates,
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }
): { leftPct: number; topPct: number } {
  const latSpan = Math.max(bounds.maxLat - bounds.minLat, 0.012);
  const lngSpan = Math.max(bounds.maxLng - bounds.minLng, 0.012);
  const normX = (coord.lng - bounds.minLng) / lngSpan;
  const normY = 1 - (coord.lat - bounds.minLat) / latSpan;
  return {
    leftPct: Math.max(14, Math.min(86, 18 + normX * 64)),
    topPct: Math.max(22, Math.min(78, 24 + normY * 52)),
  };
}

export const MapViewCard: React.FC<MapViewCardProps> = ({
  centerName,
  address = '',
  coordinates,
  studentCoordinates,
  points = [],
  selectedPointId,
  onSelectPoint,
  markers,
  selectedMarkerId,
  onSelectMarker,
  editable = false,
  onCoordinatesChange,
  hidePointsList = false,
  height = 240,
  isRtl = false,
}) => {
  const [nativeMapFailed, setNativeMapFailed] = useState(false);

  const primaryCoords: Coordinates = isValidCoord(coordinates)
    ? coordinates
    : isValidCoord(studentCoordinates)
    ? studentCoordinates
    : DEFAULT_CAIRO_COORDS;

  const selectedPoint = useMemo(
    () => points.find((pt) => pt.id === selectedPointId) || null,
    [points, selectedPointId]
  );

  const selectedMarker = useMemo(
    () => markers?.find((m) => m.id === selectedMarkerId) || null,
    [markers, selectedMarkerId]
  );

  const cameraTarget: Coordinates = useMemo(() => {
    if (selectedPoint && isValidCoord(selectedPoint.coordinates)) return selectedPoint.coordinates;
    if (selectedMarker && isValidCoord(selectedMarker.coordinates)) return selectedMarker.coordinates;
    return primaryCoords;
  }, [selectedPoint, selectedMarker, primaryCoords]);

  const activeTargetCoords =
    selectedPoint?.coordinates || selectedMarker?.coordinates || primaryCoords;

  const primaryDistanceKm = useMemo(() => {
    if (!isValidCoord(studentCoordinates) || !isValidCoord(activeTargetCoords)) return null;
    return calculateHaversineDistance(
      studentCoordinates.lat,
      studentCoordinates.lng,
      activeTargetCoords.lat,
      activeTargetCoords.lng
    );
  }, [studentCoordinates, activeTargetCoords]);

  const activeLocationLabel = selectedPoint
    ? isRtl
      ? selectedPoint.nameAr || selectedPoint.nameEn
      : selectedPoint.nameEn || selectedPoint.nameAr
    : selectedMarker
    ? selectedMarker.title
    : centerName;

  const activeAddressLabel = selectedPoint
    ? isRtl
      ? selectedPoint.addressAr || selectedPoint.addressEn
      : selectedPoint.addressEn || selectedPoint.addressAr
    : selectedMarker
    ? selectedMarker.subtitle || address
    : address;

  const canRenderNativeMap =
    !nativeMapFailed &&
    Boolean(NativeMapView && NativeMarker) &&
    (Platform.OS === 'ios' || (Platform.OS === 'android' && canUseAndroidNativeGoogleMaps()));

  const plottedPins = useMemo<PlottedPin[]>(() => {
    const list: PlottedPin[] = [];
    if (isValidCoord(studentCoordinates)) {
      list.push({
        id: '__student__',
        label: translate('common.ui_you'),
        coords: studentCoordinates,
        isSelected: false,
        kind: 'student',
      });
    }
    if (markers && markers.length > 0) {
      markers.forEach((m) => {
        if (!isValidCoord(m.coordinates)) return;
        list.push({
          id: `marker-${m.id}`,
          label: m.title,
          coords: m.coordinates,
          isSelected: m.id === selectedMarkerId || Boolean(m.isSelected),
          kind: 'marker',
          onPress: () => onSelectMarker?.(m.id),
        });
      });
    } else if (points.length > 0) {
      points.forEach((pt) => {
        if (!isValidCoord(pt.coordinates)) return;
        list.push({
          id: `point-${pt.id}`,
          label: isRtl ? pt.nameAr || pt.nameEn : pt.nameEn || pt.nameAr,
          coords: pt.coordinates,
          isSelected: selectedPointId === pt.id,
          kind: 'point',
          onPress: () => onSelectPoint?.(pt.id, pt),
        });
      });
    } else {
      list.push({
        id: '__primary__',
        label: centerName,
        coords: primaryCoords,
        isSelected: true,
        kind: 'primary',
      });
    }
    return list;
  }, [
    studentCoordinates,
    markers,
    selectedMarkerId,
    onSelectMarker,
    points,
    selectedPointId,
    onSelectPoint,
    centerName,
    primaryCoords,
    isRtl,
  ]);

  const pinBounds = useMemo(() => {
    const coords = plottedPins.map((p) => p.coords);
    if (coords.length === 0) {
      return {
        minLat: cameraTarget.lat - 0.01,
        maxLat: cameraTarget.lat + 0.01,
        minLng: cameraTarget.lng - 0.01,
        maxLng: cameraTarget.lng + 0.01,
      };
    }
    let minLat = coords[0].lat;
    let maxLat = coords[0].lat;
    let minLng = coords[0].lng;
    let maxLng = coords[0].lng;
    coords.forEach((c) => {
      if (c.lat < minLat) minLat = c.lat;
      if (c.lat > maxLat) maxLat = c.lat;
      if (c.lng < minLng) minLng = c.lng;
      if (c.lng > maxLng) maxLng = c.lng;
    });
    return { minLat, maxLat, minLng, maxLng };
  }, [plottedPins, cameraTarget]);

  const handleOpenExternalMaps = () => {
    const url = `https://www.google.com/maps/search/?api=1&query=${activeTargetCoords.lat},${activeTargetCoords.lng}`;
    void Linking.openURL(url).catch(() => {});
  };

  const handleUseCurrentGps = async () => {
    if (!editable || !onCoordinatesChange) return;
    triggerHaptic('light');
    const coords = await getNativeLocation().catch(() => null);
    if (!coords) return;
    onCoordinatesChange({ lat: coords.lat, lng: coords.lng });
  };

  const interactivePreviewCanvas = (
    <View style={styles.previewCanvas}>
      {/* Stylized Cairo street-grid backdrop */}
      <View style={styles.gridRoadH1} pointerEvents="none" />
      <View style={styles.gridRoadH2} pointerEvents="none" />
      <View style={styles.gridRoadH3} pointerEvents="none" />
      <View style={styles.gridRoadV1} pointerEvents="none" />
      <View style={styles.gridRoadV2} pointerEvents="none" />
      <View style={styles.gridRoadV3} pointerEvents="none" />
      <View style={styles.gridRingAccent} pointerEvents="none" />

      {/* Plotted interactive pins */}
      {plottedPins.map((pin) => {
        const { leftPct, topPct } =
          plottedPins.length === 1
            ? { leftPct: 50, topPct: 52 }
            : projectPinPercent(pin.coords, pinBounds);

        if (pin.kind === 'student') {
          return (
            <View
              key={pin.id}
              style={[
                styles.studentPinWrap,
                { left: `${leftPct}%`, top: `${topPct}%` },
              ]}
            >
              <View style={styles.studentPinPulse} />
              <View style={styles.studentPinDot} />
            </View>
          );
        }

        const isEmerald = pin.kind === 'point' && pin.isSelected;
        return (
          <TouchableOpacity accessibilityRole="button"
            key={pin.id}
            activeOpacity={0.85}
            disabled={!pin.onPress}
            onPress={() => {
              if (!pin.onPress) return;
              triggerHaptic('light');
              pin.onPress();
            }}
            style={[
              styles.canvasPinWrap,
              { left: `${leftPct}%`, top: `${topPct}%` },
            ]}
          >
            <View
              style={[
                styles.canvasPinBubble,
                isEmerald
                  ? styles.canvasPinBubbleEmerald
                  : pin.isSelected
                  ? styles.canvasPinBubbleActive
                  : styles.canvasPinBubbleIdle,
              ]}
            >
              <MapPin
                size={12}
                color={pin.isSelected ? '#FFFFFF' : DREVO_COLORS.cobalt}
              />
              <Text
                style={[
                  styles.canvasPinLabel,
                  pin.isSelected ? styles.canvasPinLabelActive : styles.canvasPinLabelIdle,
                ]}
                numberOfLines={1}
              >
                {pin.label}
              </Text>
            </View>
            <View
              style={[
                styles.canvasPinStem,
                isEmerald
                  ? { backgroundColor: DREVO_COLORS.emerald }
                  : pin.isSelected
                  ? { backgroundColor: DREVO_COLORS.cobalt }
                  : { backgroundColor: DREVO_COLORS.ink },
              ]}
            />
          </TouchableOpacity>
        );
      })}

      {/* Subtle bottom-start coordinates badge */}
      <View
        style={[
          styles.previewCoordBadge,
          isRtl ? { right: 12 } : { left: 12 },
          rtlRow(isRtl),
        ]}
      >
        <Compass size={12} color={DREVO_COLORS.cobalt} />
        <Text style={styles.previewCoordText}>
          {activeTargetCoords.lat.toFixed(4)}, {activeTargetCoords.lng.toFixed(4)}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <View style={[styles.mapViewport, { height }]}>
          {canRenderNativeMap ? (
            <MapErrorBoundary fallback={interactivePreviewCanvas}>
              <NativeMapView
                style={StyleSheet.absoluteFill}
                region={{
                  latitude: cameraTarget.lat,
                  longitude: cameraTarget.lng,
                  latitudeDelta: markers && markers.length > 1 ? 0.08 : 0.025,
                  longitudeDelta: markers && markers.length > 1 ? 0.08 : 0.025,
                }}
                onError={() => setNativeMapFailed(true)}
                onPress={(ev: any) => {
                  if (editable && onCoordinatesChange && ev.nativeEvent?.coordinate) {
                    const { latitude, longitude } = ev.nativeEvent.coordinate;
                    onCoordinatesChange({
                      lat: Number(latitude.toFixed(6)),
                      lng: Number(longitude.toFixed(6)),
                    });
                  }
                }}
              >
                {isValidCoord(studentCoordinates) && (
                  <NativeMarker
                    coordinate={{
                      latitude: studentCoordinates.lat,
                      longitude: studentCoordinates.lng,
                    }}
                    title={translate('common.ui_your_location')}
                    pinColor={DREVO_COLORS.cobalt}
                  />
                )}

                {markers && markers.length > 0 ? (
                  markers.map((m) => {
                    if (!isValidCoord(m.coordinates)) return null;
                    const active = m.id === selectedMarkerId || m.isSelected;
                    return (
                      <NativeMarker
                        key={m.id}
                        coordinate={{
                          latitude: m.coordinates.lat,
                          longitude: m.coordinates.lng,
                        }}
                        title={m.title}
                        description={m.subtitle}
                        pinColor={active ? DREVO_COLORS.cobalt : DREVO_COLORS.ink}
                        onPress={() => onSelectMarker?.(m.id)}
                      />
                    );
                  })
                ) : (
                  <NativeMarker
                    coordinate={{
                      latitude: primaryCoords.lat,
                      longitude: primaryCoords.lng,
                    }}
                    draggable={editable}
                    title={centerName}
                    description={address}
                    pinColor={DREVO_COLORS.cobalt}
                    onDragEnd={(ev: any) => {
                      if (editable && onCoordinatesChange && ev.nativeEvent?.coordinate) {
                        const { latitude, longitude } = ev.nativeEvent.coordinate;
                        onCoordinatesChange({
                          lat: Number(latitude.toFixed(6)),
                          lng: Number(longitude.toFixed(6)),
                        });
                      }
                    }}
                  />
                )}

                {points.map((pt) => {
                  if (!isValidCoord(pt.coordinates)) return null;
                  const isSelected = selectedPointId === pt.id;
                  return (
                    <NativeMarker
                      key={pt.id}
                      coordinate={{
                        latitude: pt.coordinates.lat,
                        longitude: pt.coordinates.lng,
                      }}
                      title={isRtl ? pt.nameAr || pt.nameEn : pt.nameEn || pt.nameAr}
                      description={isRtl ? pt.addressAr || pt.addressEn : pt.addressEn || pt.addressAr}
                      pinColor={isSelected ? DREVO_COLORS.emerald : DREVO_COLORS.ink}
                      onPress={() => onSelectPoint?.(pt.id, pt)}
                    />
                  );
                })}
              </NativeMapView>
            </MapErrorBoundary>
          ) : (
            interactivePreviewCanvas
          )}

          {/* Top-end controls */}
          <View style={[styles.topControls, isRtl ? { left: 12 } : { right: 12 }, rtlRow(isRtl)]}>
            {editable && onCoordinatesChange && (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={handleUseCurrentGps}
                style={[styles.mapChipBtn, rtlRow(isRtl)]}
              >
                <Crosshair size={14} color={DREVO_COLORS.cobalt} />
                <Text style={styles.mapChipGpsText}>{translate('common.ui_use_gps')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              onPress={handleOpenExternalMaps}
              style={[styles.mapChipBtn, rtlRow(isRtl)]}
            >
              <ExternalLink size={14} color={DREVO_COLORS.cobalt} />
              <Text style={styles.mapChipText}>{translate('common.ui_google_maps')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Caption strip */}
        <View style={[styles.captionStrip, rtlRow(isRtl)]}>
          <View style={[styles.captionLeft, rtlRow(isRtl)]}>
            <View style={styles.captionPinBox}>
              <MapPin size={16} color={DREVO_COLORS.cobalt} />
            </View>
            <View style={styles.captionTextWrap}>
              <Text style={[styles.captionTitle, rtlText(isRtl)]} numberOfLines={1}>
                {activeLocationLabel}
              </Text>
              <Text style={[styles.captionAddr, rtlText(isRtl)]} numberOfLines={1}>
                {activeAddressLabel ||
                  `${activeTargetCoords.lat.toFixed(4)}, ${activeTargetCoords.lng.toFixed(4)}`}
              </Text>
            </View>
          </View>

          {primaryDistanceKm !== null ? (
            <View style={[styles.distBadge, rtlRow(isRtl)]}>
              <Navigation size={13} color={DREVO_COLORS.cobalt} />
              <Text style={styles.distText}>
                {primaryDistanceKm} {translate('common.ui_km')}
              </Text>
            </View>
          ) : editable ? (
            <Text style={styles.coordText}>
              {primaryCoords.lat.toFixed(4)}, {primaryCoords.lng.toFixed(4)}
            </Text>
          ) : null}
        </View>
      </View>

      {!hidePointsList && points.length > 0 && (
        <View style={styles.pointsSection}>
          <View style={[styles.pointsHeader, rtlRow(isRtl)]}>
            <View style={[styles.pointsTitleRow, rtlRow(isRtl)]}>
              <Compass size={14} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.pointsTitle, rtlText(isRtl)]}>
                {translate('common.ui_meeting_pickup_point')}
              </Text>
            </View>
            <Text style={styles.pointsCount}>
              {points.length} {translate('common.ui_spots')}
            </Text>
          </View>

          <View style={styles.pointsList}>
            {points.map((pt, idx) => {
              const isSelected = selectedPointId === pt.id;
              const distKm =
                isValidCoord(studentCoordinates) && isValidCoord(pt.coordinates)
                  ? calculateHaversineDistance(
                      studentCoordinates.lat,
                      studentCoordinates.lng,
                      pt.coordinates.lat,
                      pt.coordinates.lng
                    )
                  : null;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={pt.id}
                  activeOpacity={0.8}
                  onPress={() => {
                    triggerHaptic('light');
                    onSelectPoint?.(pt.id, pt);
                  }}
                  style={[
                    styles.pointCard,
                    rtlRow(isRtl),
                    isSelected ? styles.pointCardActive : styles.pointCardIdle,
                  ]}
                >
                  <View
                    style={[
                      styles.pointIndex,
                      isSelected ? styles.pointIndexActive : styles.pointIndexIdle,
                    ]}
                  >
                    {isSelected ? (
                      <Check size={14} strokeWidth={2.5} color="#FFFFFF" />
                    ) : (
                      <Text style={styles.pointIndexText}>{idx + 1}</Text>
                    )}
                  </View>
                  <View style={styles.pointBody}>
                    <View style={[styles.pointTop, rtlRow(isRtl)]}>
                      <Text style={[styles.pointName, rtlText(isRtl)]} numberOfLines={1}>
                        {isRtl ? pt.nameAr || pt.nameEn : pt.nameEn || pt.nameAr}
                      </Text>
                      {distKm !== null && (
                        <Text style={styles.pointDist}>
                          {distKm} {translate('common.ui_km')}
                        </Text>
                      )}
                    </View>
                    {(pt.addressAr || pt.addressEn) && (
                      <Text style={[styles.pointAddr, rtlText(isRtl)]} numberOfLines={1}>
                        {isRtl ? pt.addressAr || pt.addressEn : pt.addressEn || pt.addressAr}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: 10,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
  },
  mapViewport: {
    width: '100%',
    backgroundColor: '#EAF0FA',
    position: 'relative',
    overflow: 'hidden',
  },
  previewCanvas: {
    flex: 1,
    backgroundColor: '#E9F0FB',
    position: 'relative',
    overflow: 'hidden',
  },
  gridRoadH1: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '26%',
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-4deg' }],
  },
  gridRoadH2: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '56%',
    height: 14,
    backgroundColor: 'rgba(255,255,255,0.88)',
    transform: [{ rotate: '2deg' }],
  },
  gridRoadH3: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '80%',
    height: 8,
    backgroundColor: 'rgba(255,255,255,0.6)',
  },
  gridRoadV1: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '22%',
    width: 10,
    backgroundColor: 'rgba(255,255,255,0.72)',
    transform: [{ rotate: '5deg' }],
  },
  gridRoadV2: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '58%',
    width: 14,
    backgroundColor: 'rgba(255,255,255,0.85)',
    transform: [{ rotate: '-3deg' }],
  },
  gridRoadV3: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '84%',
    width: 8,
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
  gridRingAccent: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: 'rgba(0, 68, 252, 0.14)',
    backgroundColor: 'rgba(0, 68, 252, 0.05)',
    left: '50%',
    top: '50%',
    marginLeft: -60,
    marginTop: -60,
  },
  studentPinWrap: {
    position: 'absolute',
    width: 22,
    height: 22,
    marginLeft: -11,
    marginTop: -11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studentPinPulse: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0, 68, 252, 0.22)',
  },
  studentPinDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: DREVO_COLORS.cobalt,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  canvasPinWrap: {
    position: 'absolute',
    alignItems: 'center',
    transform: [{ translateX: -52 }, { translateY: -28 }],
    maxWidth: 132,
  },
  canvasPinBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  canvasPinBubbleActive: {
    backgroundColor: DREVO_COLORS.cobalt,
    borderColor: '#FFFFFF',
  },
  canvasPinBubbleEmerald: {
    backgroundColor: DREVO_COLORS.emerald,
    borderColor: '#FFFFFF',
  },
  canvasPinBubbleIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  canvasPinLabel: {
    fontSize: 10,
    fontWeight: '800',
    maxWidth: 96,
  },
  canvasPinLabelActive: {
    color: '#FFFFFF',
  },
  canvasPinLabelIdle: {
    color: DREVO_COLORS.ink,
  },
  canvasPinStem: {
    width: 4,
    height: 7,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  previewCoordBadge: {
    position: 'absolute',
    bottom: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 5,
  },
  previewCoordText: {
    fontSize: 10,
    ...DREVO_TYPE.mono,
    color: DREVO_COLORS.inkMuted,
  },
  topControls: {
    position: 'absolute',
    top: 12,
    gap: 6,
  },
  mapChipBtn: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 6,
  },
  mapChipGpsText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  mapChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  captionStrip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  captionLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  captionPinBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captionTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  captionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  captionAddr: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  distBadge: {
    alignItems: 'center',
    gap: 4,
  },
  distText: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    fontVariant: ['tabular-nums'],
  },
  coordText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  pointsSection: {
    gap: 8,
  },
  pointsHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pointsTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  pointsTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  pointsCount: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  pointsList: {
    gap: 8,
  },
  pointCard: {
    minHeight: 52,
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    gap: 10,
  },
  pointCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pointCardIdle: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  pointIndex: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointIndexActive: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  pointIndexIdle: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  pointIndexText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pointBody: {
    flex: 1,
    minWidth: 0,
  },
  pointTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  pointName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  pointDist: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    fontVariant: ['tabular-nums'],
  },
  pointAddr: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
});
