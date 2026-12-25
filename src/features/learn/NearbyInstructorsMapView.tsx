import React, { useState, useEffect, useMemo } from 'react';
import { triggerHaptic } from '@platform/nativeBridge';
import {
  MapPin,
  Navigation,
  Star,
  Calendar,
  MessageSquare,
  X,
  Crosshair,
  Play,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { Instructor } from '@core/types';
import { useApp } from '@core/store/AppContext';
import { doesInstructorCoverArea } from '@core/booking/matchingAlgorithm';
import { resolveSessionDurationMinutes, formatSessionDurationLabel } from '@core/booking/sessionDuration';
import { calculateHaversineDistance } from '@core/utils/geoDistance';
import {
  resolveHubCoordinatesForArea,
  useStudentLocation,
} from '@core/hooks/useStudentLocation';
import { Avatar, ErrorBanner, MapComponent, type MapDiscoveryMarker } from '@shared/ui';

interface NearbyInstructorsMapViewProps {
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
  isRtl = true,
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
  const [locationErrorNotice, setLocationErrorNotice] = useState<string | null>(null);

  const [proximityRadiusKm, setProximityRadiusKm] = useState<number>(15);
  const [transmissionFilter, setTransmissionFilter] = useState<'all' | 'automatic' | 'manual'>('all');
  const [selectedInstructorId, setSelectedInstructorId] = useState<string | null>(null);
  const [selectedPointId, setSelectedPointId] = useState<string | undefined>(undefined);

  const handleRequestGeolocation = async () => {
    setLocationErrorNotice(null);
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
    <div
      data-testid="nearby-instructors-map-view"
      className={`bg-white border border-[#E4E7EF] overflow-hidden flex flex-col ${
        isModal
          ? 'rounded-[24px] yd-card-shadow max-w-2xl w-full max-h-[90vh] h-[720px]'
          : 'rounded-[22px] w-full yd-card-subtle'
      }`}
    >
      {/* Modal Header only if launched inside a modal */}
      {isModal && (
        <div className="px-5 py-4 border-b border-[#E4E7EF] bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-[17px] font-extrabold text-[#0A1230] truncate">
              {isRtl ? 'خريطة المدربين القريبين' : 'Coaches nearby map'}
            </h3>
            <p className="text-[12px] font-medium text-[#5F6582] flex items-center gap-1.5 mt-0.5 truncate">
              <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
              <span>{isRtl ? labelAr : labelEn}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-bold text-[#0A1230]">
                {filteredInstructors.length} {isRtl ? 'متاح' : 'available'}
              </span>
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={isRtl ? 'إغلاق' : 'Close'}
              className="w-11 h-11 rounded-[12px] bg-[#F6F7FA] hover:bg-[#E4E7EF] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Map Controls Strip (Clean Drevo rounded-[12px] controls, zero pill clutter) */}
      <div className="px-3.5 py-2.5 bg-white border-b border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={handleRequestGeolocation}
            disabled={isLocating}
            className="min-h-[38px] px-3 rounded-[11px] bg-[#EBF0FF] hover:bg-[#D6E0FF] text-[#0044FC] font-bold text-[12px] flex items-center gap-1.5 cursor-pointer shrink-0 yd-press disabled:opacity-50"
          >
            <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>
              {isLocating
                ? isRtl
                  ? 'رصد...'
                  : 'Locating...'
                : isRtl
                ? 'موقعي'
                : 'Locate'}
            </span>
          </button>

          {[
            { km: 5, label: isRtl ? '٥ كم' : '5 km' },
            { km: 10, label: isRtl ? '١٠ كم' : '10 km' },
            { km: 15, label: isRtl ? '١٥ كم' : '15 km' },
            { km: 50, label: isRtl ? 'الكل' : 'All' },
          ].map((r) => (
            <button
              key={r.km}
              type="button"
              onClick={() => setProximityRadiusKm(r.km)}
              className={`min-h-[38px] px-3 rounded-[11px] text-[12px] font-bold border transition-colors cursor-pointer shrink-0 ${
                proximityRadiusKm === r.km
                  ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0044FC]'
                  : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:bg-white'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 bg-[#F0F2F7] p-1 rounded-[12px] text-[11px] font-bold">
          {[
            { id: 'all', label: isRtl ? 'الكل' : 'All' },
            { id: 'automatic', label: isRtl ? 'أوتوماتيك' : 'Auto' },
            { id: 'manual', label: isRtl ? 'مانيوال' : 'Manual' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTransmissionFilter(t.id as 'all' | 'automatic' | 'manual')}
              className={`min-h-[30px] px-2.5 py-1 rounded-[9px] border transition-colors cursor-pointer ${
                transmissionFilter === t.id
                  ? 'bg-white border-[#E4E7EF] text-[#0044FC] shadow-2xs'
                  : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {locationSuccessNotice && (
        <div className="px-4 py-1.5 bg-[#E6F5EC] border-b border-[#A6E2C4] text-[11px] font-bold text-[#0B7A4B] text-center">
          ✓ {locationSuccessNotice}
        </div>
      )}
      {locationErrorNotice && (
        <div className="p-2 bg-white border-b border-[#E4E7EF]">
          <ErrorBanner message={locationErrorNotice} />
        </div>
      )}

      {/* Map Viewport + Selected Coach Card */}
      <div className="relative flex-1 p-3.5 space-y-3 overflow-y-auto bg-[#F6F7FA]">
        <div className="flex items-center justify-between gap-2 px-1 text-[12px] text-[#5F6582] font-medium">
          <span className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
            <span className="truncate font-semibold text-[#0A1230]">{isRtl ? labelAr : labelEn}</span>
          </span>
          <span className="tabular-nums font-bold text-[#0044FC] shrink-0">
            {filteredInstructors.length} {isRtl ? 'مدرب قريب' : 'coaches nearby'}
          </span>
        </div>

        <MapComponent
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
          heightClassName={isModal ? 'h-[320px] sm:h-[360px]' : 'h-[330px] sm:h-[380px]'}
          zoom={12}
          isRtl={isRtl}
        />

        {/* Selected Coach Summary Card */}
        {selectedInstructor ? (
          <div className="bg-white rounded-[20px] border border-[#E4E7EF] p-4 space-y-3">
            <div className="flex items-center gap-3">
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
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4 className="text-[15px] font-extrabold text-[#0A1230] truncate">
                    {isRtl ? selectedInstructor.nameAr : selectedInstructor.name}
                  </h4>
                  <ShieldCheck className="w-4 h-4 text-[#0B7A4B] shrink-0" />
                </div>
                <p className="text-[12px] font-medium text-[#5F6582] truncate">
                  {selectedInstructor.vehicleModel} ·{' '}
                  {isRtl
                    ? selectedInstructor.addressAr ||
                      selectedInstructor.locationAreaAr ||
                      selectedInstructor.locationArea
                    : selectedInstructor.address || selectedInstructor.locationArea}
                </p>
                <div className="flex items-center gap-2 text-[12px] font-bold mt-1 tabular-nums flex-wrap">
                  <span className="inline-flex items-center gap-0.5 text-[#0A1230]">
                    <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#B26A00]" />
                    {selectedInstructor.rating ? selectedInstructor.rating.toFixed(1) : isRtl ? 'جديد' : 'New'}
                  </span>
                  <span className="text-[#C9CEDB]">·</span>
                  <span className="text-[#0B7A4B] inline-flex items-center gap-0.5">
                    <Navigation className="w-3 h-3" />
                    {selectedInstructor.distanceKm} {isRtl ? 'كم' : 'km'} (~
                    {selectedInstructor.drivingEtaMinutes} {isRtl ? 'د' : 'min'})
                  </span>
                  <span className="text-[#C9CEDB]">·</span>
                  <span className="text-[#0044FC] inline-flex items-center gap-0.5">
                    <Clock className="w-3 h-3" />
                    {formatSessionDurationLabel(resolveSessionDurationMinutes(selectedInstructor), isRtl, true)}
                  </span>
                  {selectedInstructor.points && selectedInstructor.points.length > 0 && (
                    <>
                      <span className="text-[#C9CEDB]">·</span>
                      <span className="text-[#3D4466]">
                        {selectedInstructor.points.length}{' '}
                        {isRtl ? 'نقاط تجمع' : 'pickup points'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onBookInstructor(selectedInstructor)}
                className="flex-1 min-h-[46px] px-4 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white text-[14px] font-bold flex items-center justify-center gap-1.5 cursor-pointer yd-press"
              >
                <Calendar className="w-4 h-4" />
                <span>{isRtl ? 'عرض الباقات والحجز' : 'View & Book'}</span>
              </button>

              {onViewMediaProfile && (
                <button
                  type="button"
                  onClick={() => onViewMediaProfile(selectedInstructor)}
                  aria-label={isRtl ? 'فيديوهات المدرب' : 'Coach reels'}
                  className="w-[46px] h-[46px] rounded-[14px] bg-[#FFF4DC] hover:bg-[#FFE9BA] border border-[#F5DFA8] text-[#B26A00] flex items-center justify-center cursor-pointer yd-press shrink-0"
                >
                  <Play className="w-4 h-4 fill-[#B26A00] text-[#B26A00]" />
                </button>
              )}

              {onOpenChatWithInstructor && (
                <button
                  type="button"
                  onClick={() => onOpenChatWithInstructor(selectedInstructor)}
                  aria-label={isRtl ? 'رسالة' : 'Chat'}
                  className="w-[46px] h-[46px] rounded-[14px] bg-[#F6F7FA] hover:bg-[#EBF0FF] border border-[#E4E7EF] text-[#0044FC] flex items-center justify-center cursor-pointer yd-press shrink-0"
                >
                  <MessageSquare className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-[20px] border border-[#E4E7EF] p-5 text-center text-xs text-[#5F6582]">
            {isRtl
              ? 'لا يوجد مدربون في هذا النطاق. جرب توسيع نطاق المسافة إلى الكل.'
              : 'No coaches in this radius. Try expanding the distance filter to All.'}
          </div>
        )}
      </div>
    </div>
  );
};
