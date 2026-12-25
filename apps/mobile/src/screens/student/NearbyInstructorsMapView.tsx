import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Calendar,
  Clock,
  Crosshair,
  MapPin,
  MessageSquare,
  Navigation,
  Play,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react-native';
import type { Instructor } from '../../core/types';
import { useApp } from '../../context/MobileAppContext';
import { doesInstructorCoverArea } from '../../core/booking/matchingAlgorithm';
import {
  formatSessionDurationLabel,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { calculateHaversineDistance } from '../../core/utils/geoDistance';
import {
  resolveHubCoordinatesForArea,
  useStudentLocation,
} from '../../services/studentLocation';
import { triggerHaptic } from '../../services/nativeBridge';
import { Avatar, MapViewCard, type MapDiscoveryMarker } from '../../components';
import { DREVO_COLORS, DREVO_SHADOWS, rtlRow, rtlText } from '../../theme/drevoTheme';

export interface NearbyInstructorsMapViewProps {
  instructors: Instructor[];
  isRtl?: boolean;
  onBookInstructor: (instructor: Instructor) => void;
  onOpenChatWithInstructor?: (instructor: Instructor) => void;
  onViewMediaProfile?: (instructor: Instructor) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export const NearbyInstructorsMapView: React.FC<NearbyInstructorsMapViewProps> = ({
  instructors,
  isRtl = false,
  onBookInstructor,
  onOpenChatWithInstructor,
  onViewMediaProfile,
  onClose,
  isModal = false,
}) => {
  const { studentProfile } = useApp();
  const {
    coords: studentCoords,
    labelAr,
    labelEn,
    isLocating,
    refreshGps,
  } = useStudentLocation(studentProfile.area, studentProfile.areaAr);

  const [locationSuccessNotice, setLocationSuccessNotice] = useState<string | null>(null);
  const [proximityRadiusKm, setProximityRadiusKm] = useState<number>(15);
  const [transmissionFilter, setTransmissionFilter] = useState<'all' | 'automatic' | 'manual'>('all');
  const [selectedInstructorId, setSelectedInstructorId] = useState<string | null>(null);
  const [selectedPointId, setSelectedPointId] = useState<string | undefined>(undefined);

  const handleRequestGeolocation = async () => {
    const live = await refreshGps();
    if (live) {
      triggerHaptic('success');
      setLocationSuccessNotice(
        isRtl ? 'تم تحديد موقعك عبر نظام تحديد المواقع' : 'GPS location updated'
      );
    } else {
      setLocationSuccessNotice(
        isRtl ? 'تم ضبط الموقع على مركز المنطقة المختارة' : 'Centered on selected area hub'
      );
    }
    setTimeout(() => setLocationSuccessNotice(null), 3000);
  };

  const areaHub = useMemo(
    () => resolveHubCoordinatesForArea(studentProfile.area, studentProfile.areaAr),
    [studentProfile.area, studentProfile.areaAr]
  );

  const instructorsWithDistance = useMemo(() => {
    return instructors
      .filter((inst) => {
        if (
          (studentProfile.area || studentProfile.areaAr) &&
          !doesInstructorCoverArea(inst, studentProfile.area, studentProfile.areaAr)
        ) {
          return false;
        }
        return true;
      })
      .map((inst) => {
        const instHub =
          inst.coordinates ||
          (typeof inst.lat === 'number' && typeof inst.lng === 'number'
            ? { lat: inst.lat, lng: inst.lng }
            : resolveHubCoordinatesForArea(inst.locationArea, inst.locationAreaAr) || areaHub);
        const dist = calculateHaversineDistance(
          studentCoords.lat,
          studentCoords.lng,
          instHub.lat,
          instHub.lng
        );
        return {
          ...inst,
          distanceKm: dist,
          coords: instHub,
          drivingEtaMinutes: Math.max(3, Math.round(dist * 2.2)),
        };
      });
  }, [instructors, studentCoords.lat, studentCoords.lng, areaHub, studentProfile.area, studentProfile.areaAr]);

  const filteredInstructors = useMemo(() => {
    return instructorsWithDistance
      .filter((inst) => {
        if (transmissionFilter !== 'all') {
          if (inst.transmission !== 'both' && inst.transmission !== transmissionFilter) {
            return false;
          }
        }
        if (proximityRadiusKm < 50 && inst.distanceKm > proximityRadiusKm) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [instructorsWithDistance, transmissionFilter, proximityRadiusKm]);

  useEffect(() => {
    if (
      filteredInstructors.length > 0 &&
      !filteredInstructors.some((i) => i.id === selectedInstructorId)
    ) {
      setSelectedInstructorId(filteredInstructors[0].id);
    }
  }, [filteredInstructors, selectedInstructorId]);

  const selectedInstructor = useMemo(() => {
    return (
      instructorsWithDistance.find((inst) => inst.id === selectedInstructorId) ||
      filteredInstructors[0]
    );
  }, [instructorsWithDistance, filteredInstructors, selectedInstructorId]);

  useEffect(() => {
    setSelectedPointId(selectedInstructor?.points?.[0]?.id);
  }, [selectedInstructor?.id]);

  const mapMarkers: MapDiscoveryMarker[] = useMemo(() => {
    return filteredInstructors.map((inst) => ({
      id: inst.id,
      title: isRtl ? inst.nameAr || inst.name : inst.name,
      subtitle: `${inst.vehicleModel} · ${
        isRtl ? inst.locationAreaAr || inst.locationArea : inst.locationArea
      }`,
      coordinates: inst.coords,
      distanceKm: inst.distanceKm,
      avatarUrl: inst.avatar,
      isSelected: inst.id === selectedInstructor?.id,
      points: inst.points,
    }));
  }, [filteredInstructors, isRtl, selectedInstructor?.id]);

  return (
    <View style={[styles.container, isModal ? styles.modalCard : styles.inlineCard]}>
      {isModal && (
        <View style={[styles.modalHeader, rtlRow(isRtl)]}>
          <View style={styles.modalHeaderTitleWrap}>
            <Text style={[styles.modalTitle, rtlText(isRtl)]} numberOfLines={1}>
              {isRtl ? 'خريطة المدربين القريبين' : 'Coaches nearby map'}
            </Text>
            <View style={[styles.modalSubRow, rtlRow(isRtl)]}>
              <MapPin size={13} color={DREVO_COLORS.cobalt} />
              <Text style={[styles.modalSubText, rtlText(isRtl)]} numberOfLines={1}>
                {isRtl ? labelAr : labelEn} ·{' '}
                <Text style={styles.modalSubCount}>
                  {filteredInstructors.length} {isRtl ? 'متاح' : 'available'}
                </Text>
              </Text>
            </View>
          </View>
          {onClose && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.75}
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel={isRtl ? 'إغلاق' : 'Close'}
            >
              <X size={16} color={DREVO_COLORS.ink} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Map Controls Strip */}
      <View style={styles.controlsStrip}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.controlsRow, rtlRow(isRtl)]}
        >
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.8}
            disabled={isLocating}
            onPress={() => void handleRequestGeolocation()}
            style={[styles.locateBtn, rtlRow(isRtl), isLocating && { opacity: 0.6 }]}
          >
            <Crosshair size={14} color={DREVO_COLORS.cobalt} />
            <Text style={styles.locateBtnText}>
              {isLocating
                ? isRtl
                  ? 'رصد...'
                  : 'Locating...'
                : isRtl
                ? 'موقعي'
                : 'Locate'}
            </Text>
          </TouchableOpacity>

          {[
            { km: 5, label: isRtl ? '٥ كم' : '5 km' },
            { km: 10, label: isRtl ? '١٠ كم' : '10 km' },
            { km: 15, label: isRtl ? '١٥ كم' : '15 km' },
            { km: 50, label: isRtl ? 'الكل' : 'All' },
          ].map((r) => {
            const active = proximityRadiusKm === r.km;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={r.km}
                activeOpacity={0.8}
                onPress={() => setProximityRadiusKm(r.km)}
                style={[styles.radiusBtn, active && styles.radiusBtnActive]}
              >
                <Text style={[styles.radiusBtnText, active && styles.radiusBtnTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={[styles.transSwitchWrap, rtlRow(isRtl)]}>
          {(
            [
              { id: 'all', label: isRtl ? 'الكل' : 'All' },
              { id: 'automatic', label: isRtl ? 'أوتوماتيك' : 'Auto' },
              { id: 'manual', label: isRtl ? 'مانيوال' : 'Manual' },
            ] as const
          ).map((t) => {
            const active = transmissionFilter === t.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={t.id}
                activeOpacity={0.8}
                onPress={() => setTransmissionFilter(t.id)}
                style={[styles.transBtn, active && styles.transBtnActive]}
              >
                <Text style={[styles.transBtnText, active && styles.transBtnTextActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {locationSuccessNotice && (
        <View style={styles.noticeBar}>
          <Text style={styles.noticeBarText}>✓ {locationSuccessNotice}</Text>
        </View>
      )}

      {/* Map Viewport + Selected Coach Summary Card */}
      <View style={styles.body}>
        <View style={[styles.areaHeaderRow, rtlRow(isRtl)]}>
          <View style={[styles.areaLeft, rtlRow(isRtl)]}>
            <MapPin size={13} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.areaLabel, rtlText(isRtl)]} numberOfLines={1}>
              {isRtl ? labelAr : labelEn}
            </Text>
          </View>
          <Text style={styles.nearbyCountText}>
            {filteredInstructors.length} {isRtl ? 'مدرب قريب' : 'coaches nearby'}
          </Text>
        </View>

        <MapViewCard
          centerName={
            selectedInstructor
              ? isRtl
                ? selectedInstructor.nameAr || selectedInstructor.name
                : selectedInstructor.name
              : isRtl
              ? labelAr
              : labelEn
          }
          address={selectedInstructor?.addressAr || selectedInstructor?.address}
          coordinates={selectedInstructor?.coords || studentCoords}
          studentCoordinates={studentCoords}
          markers={mapMarkers}
          selectedMarkerId={selectedInstructor?.id || null}
          onSelectMarker={(id) => setSelectedInstructorId(id)}
          points={selectedInstructor?.points || []}
          selectedPointId={selectedPointId}
          onSelectPoint={(ptId) => setSelectedPointId(ptId)}
          hidePointsList={!(selectedInstructor?.points && selectedInstructor.points.length > 0)}
          height={isModal ? 300 : 280}
          isRtl={isRtl}
        />

        {selectedInstructor ? (
          <View style={styles.coachCard}>
            <View style={[styles.coachTopRow, rtlRow(isRtl)]}>
              <Avatar
                src={selectedInstructor.avatar}
                name={
                  isRtl
                    ? selectedInstructor.nameAr || selectedInstructor.name
                    : selectedInstructor.name
                }
                size="md"
                verified
              />
              <View style={styles.coachInfoCol}>
                <View style={[styles.coachNameRow, rtlRow(isRtl)]}>
                  <Text style={[styles.coachName, rtlText(isRtl)]} numberOfLines={1}>
                    {isRtl ? selectedInstructor.nameAr : selectedInstructor.name}
                  </Text>
                  <ShieldCheck size={15} color={DREVO_COLORS.emerald} />
                </View>
                <Text style={[styles.coachSub, rtlText(isRtl)]} numberOfLines={1}>
                  {selectedInstructor.vehicleModel} ·{' '}
                  {isRtl
                    ? selectedInstructor.addressAr ||
                      selectedInstructor.locationAreaAr ||
                      selectedInstructor.locationArea
                    : selectedInstructor.address || selectedInstructor.locationArea}
                </Text>
                <View style={[styles.coachStatsRow, rtlRow(isRtl)]}>
                  <View style={[styles.statItem, rtlRow(isRtl)]}>
                    <Star size={13} color={DREVO_COLORS.amberText} fill={DREVO_COLORS.amber} />
                    <Text style={styles.statRating}>{selectedInstructor.rating ? selectedInstructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}</Text>
                  </View>
                  <Text style={styles.dotSep}>·</Text>
                  <View style={[styles.statItem, rtlRow(isRtl)]}>
                    <Navigation size={11} color={DREVO_COLORS.emerald} />
                    <Text style={styles.statDist}>
                      {selectedInstructor.distanceKm} {isRtl ? 'كم' : 'km'} (~
                      {selectedInstructor.drivingEtaMinutes} {isRtl ? 'د' : 'min'})
                    </Text>
                  </View>
                  <Text style={styles.dotSep}>·</Text>
                  <View style={[styles.statItem, rtlRow(isRtl)]}>
                    <Clock size={11} color={DREVO_COLORS.cobalt} />
                    <Text style={styles.statDur}>
                      {formatSessionDurationLabel(
                        resolveSessionDurationMinutes(selectedInstructor),
                        isRtl,
                        true
                      )}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={[styles.coachActionsRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => onBookInstructor(selectedInstructor)}
                style={[styles.primaryBookBtn, rtlRow(isRtl)]}
              >
                <Calendar size={16} color="#FFFFFF" />
                <Text style={styles.primaryBookText}>
                  {isRtl ? 'عرض الباقات والحجز' : 'View & Book'}
                </Text>
              </TouchableOpacity>

              {onViewMediaProfile && (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => onViewMediaProfile(selectedInstructor)}
                  accessibilityLabel={isRtl ? 'فيديوهات المدرب' : 'Coach reels'}
                  style={styles.reelBtn}
                >
                  <Play size={16} color={DREVO_COLORS.amberInk} fill={DREVO_COLORS.amberInk} />
                </TouchableOpacity>
              )}

              {onOpenChatWithInstructor && (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.8}
                  onPress={() => onOpenChatWithInstructor(selectedInstructor)}
                  accessibilityLabel={isRtl ? 'رسالة' : 'Chat'}
                  style={styles.chatBtn}
                >
                  <MessageSquare size={16} color={DREVO_COLORS.cobalt} />
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={[styles.emptyText, rtlText(isRtl)]}>
              {isRtl
                ? 'لا يوجد مدربون في هذا النطاق. جرب توسيع نطاق المسافة إلى الكل.'
                : 'No coaches in this radius. Try expanding the distance filter to All.'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    overflow: 'hidden',
  },
  inlineCard: {
    borderRadius: 22,
  },
  modalCard: {
    borderRadius: 24,
    ...DREVO_SHADOWS.card,
  },
  modalHeader: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  modalHeaderTitleWrap: {
    flex: 1,
    minWidth: 0,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  modalSubRow: {
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  modalSubText: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  modalSubCount: {
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsStrip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    gap: 8,
  },
  controlsRow: {
    alignItems: 'center',
    gap: 6,
  },
  locateBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 5,
  },
  locateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  radiusBtn: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radiusBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  radiusBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  radiusBtnTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  transSwitchWrap: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  transBtn: {
    flex: 1,
    minHeight: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  transBtnActive: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  transBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  transBtnTextActive: {
    color: DREVO_COLORS.cobalt,
  },
  noticeBar: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.emeraldBorder,
  },
  noticeBarText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    textAlign: 'center',
  },
  body: {
    padding: 14,
    gap: 12,
    backgroundColor: DREVO_COLORS.canvas,
  },
  areaHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 2,
  },
  areaLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 5,
  },
  areaLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
  },
  nearbyCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    fontVariant: ['tabular-nums'],
  },
  coachCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 14,
    gap: 12,
  },
  coachTopRow: {
    alignItems: 'center',
    gap: 12,
  },
  coachInfoCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  coachNameRow: {
    alignItems: 'center',
    gap: 5,
  },
  coachName: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  coachSub: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  coachStatsRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  statItem: {
    alignItems: 'center',
    gap: 3,
  },
  statRating: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    fontVariant: ['tabular-nums'],
  },
  statDist: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    fontVariant: ['tabular-nums'],
  },
  statDur: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    fontVariant: ['tabular-nums'],
  },
  dotSep: {
    color: DREVO_COLORS.borderStrong,
    fontWeight: '700',
  },
  coachActionsRow: {
    alignItems: 'center',
    gap: 8,
  },
  primaryBookBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryBookText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  reelBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
});
