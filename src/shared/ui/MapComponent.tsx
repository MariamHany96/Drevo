import React, { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMapView,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Check,
  Compass,
  Crosshair,
  ExternalLink,
  MapPin,
  Navigation,
} from 'lucide-react';
import {
  calculateHaversineDistance,
  type CenterPoint,
  type Coordinates,
} from '@core/utils/geoDistance';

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

export interface MapComponentProps {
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
  heightClassName?: string;
  zoom?: number;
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

/** Keeps the Google Map viewport smoothly synced when center coordinates or selected pin changes. */
const MapCameraController: React.FC<{ target: Coordinates; zoom: number }> = ({ target, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (!map || !isValidCoord(target)) return;
    map.panTo(target);
    if (typeof map.getZoom() === 'number' && Math.abs((map.getZoom() || 13) - zoom) >= 1) {
      map.setZoom(zoom);
    }
  }, [map, target.lat, target.lng, zoom]);
  return null;
};

/** Converts lat/lng coordinates into bounded percentage positions for the interactive Drevo vector map canvas. */
function projectToCanvas(
  coord: Coordinates,
  center: Coordinates,
  spanDeg: number
): { xPct: number; yPct: number } {
  const dx = (coord.lng - center.lng) / spanDeg;
  const dy = (center.lat - coord.lat) / spanDeg;
  return {
    xPct: Math.min(88, Math.max(12, 50 + dx * 68)),
    yPct: Math.min(84, Math.max(16, 50 + dy * 68)),
  };
}

export const MapComponent: React.FC<MapComponentProps> = ({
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
  heightClassName = 'h-[250px]',
  zoom = 14,
  isRtl = true,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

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
    if (selectedPoint && isValidCoord(selectedPoint.coordinates)) {
      return selectedPoint.coordinates;
    }
    if (selectedMarker && isValidCoord(selectedMarker.coordinates)) {
      return selectedMarker.coordinates;
    }
    return primaryCoords;
  }, [selectedPoint, selectedMarker, primaryCoords]);

  const [infoTarget, setInfoTarget] = useState<{
    title: string;
    subtitle?: string;
    coordinates: Coordinates;
    distanceKm?: number | null;
  } | null>(null);

  const activeTargetCoords = selectedPoint?.coordinates || selectedMarker?.coordinates || primaryCoords;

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

  const googleMapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${activeTargetCoords.lat},${activeTargetCoords.lng}`;

  const handleUseCurrentGpsForEdit = () => {
    if (!editable || !onCoordinatesChange || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onCoordinatesChange({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
      },
      () => {}
    );
  };

  // Bounding center & span for vector cartography fallback when Google Maps API key is absent
  const vectorBounds = useMemo(() => {
    const allCoords: Coordinates[] = [cameraTarget];
    if (isValidCoord(studentCoordinates)) allCoords.push(studentCoordinates);
    if (markers) {
      markers.forEach((m) => {
        if (isValidCoord(m.coordinates)) allCoords.push(m.coordinates);
      });
    }
    points.forEach((p) => {
      if (isValidCoord(p.coordinates)) allCoords.push(p.coordinates);
    });

    const minLat = Math.min(...allCoords.map((c) => c.lat));
    const maxLat = Math.max(...allCoords.map((c) => c.lat));
    const minLng = Math.min(...allCoords.map((c) => c.lng));
    const maxLng = Math.max(...allCoords.map((c) => c.lng));

    const center = {
      lat: (minLat + maxLat) / 2,
      lng: (minLng + maxLng) / 2,
    };
    const spanDeg = Math.max(0.035, Math.max(maxLat - minLat, maxLng - minLng) * 1.45);
    return { center, spanDeg };
  }, [cameraTarget, studentCoordinates, markers, points]);

  const handleVectorCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editable || !onCoordinatesChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const nextLng = vectorBounds.center.lng + ((relX - 0.5) / 0.68) * vectorBounds.spanDeg;
    const nextLat = vectorBounds.center.lat - ((relY - 0.5) / 0.68) * vectorBounds.spanDeg;
    onCoordinatesChange({
      lat: Number(nextLat.toFixed(6)),
      lng: Number(nextLng.toFixed(6)),
    });
  };

  const studentVecPos = isValidCoord(studentCoordinates)
    ? projectToCanvas(studentCoordinates, vectorBounds.center, vectorBounds.spanDeg)
    : null;
  const primaryVecPos = projectToCanvas(primaryCoords, vectorBounds.center, vectorBounds.spanDeg);
  const activeVecPos = projectToCanvas(activeTargetCoords, vectorBounds.center, vectorBounds.spanDeg);

  return (
    <div className="space-y-2.5">
      {/* Unified Drevo Map Card */}
      <div className="rounded-[20px] overflow-hidden border border-[#E4E7EF] bg-white">
        {/* Interactive Map Viewport */}
        <div className={`relative w-full ${heightClassName} bg-[#EEF2FA] overflow-hidden`}>
          {apiKey ? (
            <APIProvider
              apiKey={apiKey}
              libraries={['marker']}
              language={isRtl ? 'ar' : 'en'}
              region="EG"
            >
              <GoogleMapView
                mapId="DEMO_MAP_ID"
                defaultCenter={cameraTarget}
                defaultZoom={zoom}
                gestureHandling="greedy"
                streetViewControl={false}
                mapTypeControl={false}
                fullscreenControl={true}
                onClick={(ev) => {
                  if (editable && onCoordinatesChange && ev.detail.latLng) {
                    onCoordinatesChange({
                      lat: Number(ev.detail.latLng.lat.toFixed(6)),
                      lng: Number(ev.detail.latLng.lng.toFixed(6)),
                    });
                  } else {
                    setInfoTarget(null);
                  }
                }}
                className="w-full h-full"
              >
                <MapCameraController target={cameraTarget} zoom={zoom} />

                {/* Student Location Beacon */}
                {isValidCoord(studentCoordinates) && (
                  <AdvancedMarker
                    position={studentCoordinates}
                    title={isRtl ? 'موقعك الحالي' : 'Your location'}
                    onClick={() =>
                      setInfoTarget({
                        title: isRtl ? 'موقعك الحالي' : 'Your Location',
                        subtitle: isRtl ? 'نقطة انطلاق حساب المسافة' : 'Distance reference point',
                        coordinates: studentCoordinates,
                      })
                    }
                  >
                    <div className="relative flex items-center justify-center">
                      <span className="w-7 h-7 rounded-full bg-[#0044FC]/20 flex items-center justify-center">
                        <span className="w-4 h-4 rounded-full bg-[#0044FC] border-[2.5px] border-white shadow-md" />
                      </span>
                    </div>
                  </AdvancedMarker>
                )}

                {/* Discovery Multi-Marker Mode OR Single Coach/Center Pin */}
                {markers && markers.length > 0 ? (
                  markers.map((m) => {
                    if (!isValidCoord(m.coordinates)) return null;
                    const active = m.id === selectedMarkerId || m.isSelected;
                    const dist =
                      typeof m.distanceKm === 'number'
                        ? m.distanceKm
                        : isValidCoord(studentCoordinates)
                        ? calculateHaversineDistance(
                            studentCoordinates.lat,
                            studentCoordinates.lng,
                            m.coordinates.lat,
                            m.coordinates.lng
                          )
                        : null;

                    return (
                      <AdvancedMarker
                        key={m.id}
                        position={m.coordinates}
                        title={m.title}
                        onClick={() => {
                          onSelectMarker?.(m.id);
                          setInfoTarget({
                            title: m.title,
                            subtitle: m.subtitle,
                            coordinates: m.coordinates,
                            distanceKm: dist,
                          });
                        }}
                      >
                        <div
                          className={`flex flex-col items-center transition-transform ${
                            active ? 'scale-110 z-20' : 'hover:scale-105'
                          }`}
                        >
                          <div
                            className={`px-2 py-0.5 rounded-[8px] text-[10px] font-extrabold shadow-sm border mb-0.5 whitespace-nowrap ${
                              active
                                ? 'bg-[#0044FC] text-white border-white'
                                : 'bg-white text-[#0A1230] border-[#E4E7EF]'
                            }`}
                          >
                            {dist !== null
                              ? `${dist} ${isRtl ? 'كم' : 'km'}`
                              : m.badgeText || m.title.split(' ')[0]}
                          </div>
                          <Pin
                            background={active ? '#0044FC' : '#0A1230'}
                            borderColor="#FFFFFF"
                            glyphColor="#FFFFFF"
                            scale={active ? 1.05 : 0.85}
                          />
                        </div>
                      </AdvancedMarker>
                    );
                  })
                ) : (
                  <AdvancedMarker
                    position={primaryCoords}
                    draggable={editable}
                    title={centerName}
                    onDragEnd={(ev) => {
                      if (editable && onCoordinatesChange && ev.latLng) {
                        onCoordinatesChange({
                          lat: Number(ev.latLng.lat().toFixed(6)),
                          lng: Number(ev.latLng.lng().toFixed(6)),
                        });
                      }
                    }}
                    onClick={() =>
                      setInfoTarget({
                        title: centerName,
                        subtitle: address,
                        coordinates: primaryCoords,
                        distanceKm: primaryDistanceKm,
                      })
                    }
                  >
                    <Pin
                      background="#0044FC"
                      borderColor="#0030B8"
                      glyphColor="#FFFFFF"
                      scale={1.1}
                    />
                  </AdvancedMarker>
                )}

                {/* Configured Pickup / Meeting Points */}
                {points.map((pt, index) => {
                  if (!isValidCoord(pt.coordinates)) return null;
                  const isSelected = selectedPointId === pt.id;
                  const ptDist = isValidCoord(studentCoordinates)
                    ? calculateHaversineDistance(
                        studentCoordinates.lat,
                        studentCoordinates.lng,
                        pt.coordinates.lat,
                        pt.coordinates.lng
                      )
                    : null;
                  const ptTitle = isRtl ? pt.nameAr || pt.nameEn : pt.nameEn || pt.nameAr;
                  const ptAddr = isRtl ? pt.addressAr || pt.addressEn : pt.addressEn || pt.addressAr;

                  return (
                    <AdvancedMarker
                      key={pt.id}
                      position={pt.coordinates}
                      title={ptTitle}
                      onClick={() => {
                        onSelectPoint?.(pt.id, pt);
                        setInfoTarget({
                          title: ptTitle,
                          subtitle: ptAddr,
                          coordinates: pt.coordinates,
                          distanceKm: ptDist,
                        });
                      }}
                    >
                      <Pin
                        background={isSelected ? '#0B7A4B' : '#0A1230'}
                        borderColor="#FFFFFF"
                        glyphColor="#FFFFFF"
                        glyph={String(index + 1)}
                        scale={isSelected ? 1.15 : 0.92}
                      />
                    </AdvancedMarker>
                  );
                })}

                {infoTarget && isValidCoord(infoTarget.coordinates) && (
                  <InfoWindow
                    position={infoTarget.coordinates}
                    onCloseClick={() => setInfoTarget(null)}
                  >
                    <div className="p-1 max-w-[220px] text-[#0A1230] space-y-1">
                      <div className="font-bold text-xs">{infoTarget.title}</div>
                      {infoTarget.subtitle && (
                        <div className="text-[11px] text-[#5F6582] leading-snug">
                          {infoTarget.subtitle}
                        </div>
                      )}
                      {typeof infoTarget.distanceKm === 'number' && (
                        <div className="text-[11px] font-bold text-[#0044FC] tabular-nums">
                          {isRtl
                            ? `يبعد عنك ${infoTarget.distanceKm} كم`
                            : `${infoTarget.distanceKm} km from your location`}
                        </div>
                      )}
                    </div>
                  </InfoWindow>
                )}
              </GoogleMapView>
            </APIProvider>
          ) : (
            /* Sleek Interactive Drevo Vector Cartography Viewport */
            <div
              onClick={handleVectorCanvasClick}
              className={`relative w-full h-full select-none ${
                editable ? 'cursor-crosshair' : 'cursor-default'
              }`}
            >
              {/* Crisp Stylized Cairo Street & District Grid SVG */}
              <svg
                aria-hidden="true"
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 600 320"
                preserveAspectRatio="none"
              >
                <rect width="600" height="320" fill="#EDF1FA" />
                {/* Urban Blocks */}
                <rect x="28" y="24" width="110" height="72" rx="14" fill="#E4EAF6" />
                <rect x="172" y="20" width="136" height="66" rx="14" fill="#E6ECF8" />
                <rect x="346" y="26" width="108" height="78" rx="14" fill="#E4EAF6" />
                <rect x="484" y="22" width="90" height="74" rx="14" fill="#E6ECF8" />
                <rect x="34" y="130" width="96" height="84" rx="14" fill="#E6ECF8" />
                <rect x="164" y="122" width="144" height="88" rx="14" fill="#E3E9F5" />
                <rect x="348" y="134" width="118" height="82" rx="14" fill="#E6ECF8" />
                <rect x="488" y="128" width="84" height="86" rx="14" fill="#E4EAF6" />
                <rect x="40" y="238" width="112" height="58" rx="14" fill="#E4EAF6" />
                <rect x="190" y="236" width="138" height="60" rx="14" fill="#E6ECF8" />
                <rect x="364" y="234" width="194" height="62" rx="14" fill="#E3E9F5" />

                {/* Minor Streets */}
                <g stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round">
                  <line x1="0" y1="108" x2="600" y2="112" />
                  <line x1="0" y1="222" x2="600" y2="218" />
                  <line x1="152" y1="0" x2="148" y2="320" />
                  <line x1="328" y1="0" x2="334" y2="320" />
                  <line x1="472" y1="0" x2="466" y2="320" />
                </g>

                {/* Major Arterial Corridor / Ring Road Curve */}
                <path
                  d="M-20 194 C135 162, 270 144, 425 96 C505 70, 560 44, 620 26"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M-20 194 C135 162, 270 144, 425 96 C505 70, 560 44, 620 26"
                  fill="none"
                  stroke="#D6E0FF"
                  strokeWidth="3"
                  strokeDasharray="8 8"
                />
              </svg>

              {/* Dashed Route Line from Student to Active Pin */}
              {studentVecPos && (
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  <line
                    x1={studentVecPos.xPct}
                    y1={studentVecPos.yPct}
                    x2={activeVecPos.xPct}
                    y2={activeVecPos.yPct}
                    stroke="#0044FC"
                    strokeOpacity="0.45"
                    strokeWidth="0.7"
                    strokeDasharray="1.8 1.4"
                  />
                </svg>
              )}

              {/* Student GPS Beacon */}
              {studentVecPos && (
                <div
                  style={{ left: `${studentVecPos.xPct}%`, top: `${studentVecPos.yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none flex flex-col items-center"
                >
                  <span className="w-7 h-7 rounded-full bg-[#0044FC]/20 flex items-center justify-center">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#0044FC] border-2 border-white shadow-sm" />
                  </span>
                  <span className="mt-0.5 px-1.5 py-0.5 rounded bg-white/95 border border-[#E4E7EF] text-[9px] font-bold text-[#0A1230] shadow-xs whitespace-nowrap">
                    {isRtl ? 'موقعك' : 'You'}
                  </span>
                </div>
              )}

              {/* Discovery Markers OR Single Primary Coach/Center Pin */}
              {markers && markers.length > 0 ? (
                markers.map((m) => {
                  if (!isValidCoord(m.coordinates)) return null;
                  const active = m.id === selectedMarkerId || m.isSelected;
                  const pos = projectToCanvas(
                    m.coordinates,
                    vectorBounds.center,
                    vectorBounds.spanDeg
                  );
                  const dist =
                    typeof m.distanceKm === 'number'
                      ? m.distanceKm
                      : isValidCoord(studentCoordinates)
                      ? calculateHaversineDistance(
                          studentCoordinates.lat,
                          studentCoordinates.lng,
                          m.coordinates.lat,
                          m.coordinates.lng
                        )
                      : null;

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMarker?.(m.id);
                      }}
                      style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer transition-transform ${
                        active ? 'z-20 scale-110' : 'z-10 hover:scale-105'
                      }`}
                    >
                      <span
                        className={`px-2 py-0.5 rounded-[8px] text-[10px] font-extrabold border shadow-xs whitespace-nowrap mb-1 ${
                          active
                            ? 'bg-[#0044FC] text-white border-[#0044FC]'
                            : 'bg-white text-[#0A1230] border-[#E4E7EF]'
                        }`}
                      >
                        {m.title.split(' ')[0]}
                        {dist !== null ? ` · ${dist} ${isRtl ? 'كم' : 'km'}` : ''}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-full border-2 border-white shadow-md flex items-center justify-center ${
                          active ? 'bg-[#0044FC] text-white' : 'bg-[#0A1230] text-white'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })
              ) : (
                <div
                  style={{ left: `${primaryVecPos.xPct}%`, top: `${primaryVecPos.yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-full z-20 pointer-events-none flex flex-col items-center"
                >
                  <span className="px-2 py-0.5 rounded-[8px] bg-[#0044FC] text-white text-[10px] font-extrabold shadow-sm whitespace-nowrap mb-1">
                    {centerName}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[#0044FC] border-2 border-white text-white shadow-md flex items-center justify-center">
                    <MapPin className="w-4 h-4" />
                  </span>
                </div>
              )}

              {/* Pickup Point Pins on Vector Map */}
              {points.map((pt, index) => {
                if (!isValidCoord(pt.coordinates)) return null;
                const isSelected = selectedPointId === pt.id;
                const pos = projectToCanvas(
                  pt.coordinates,
                  vectorBounds.center,
                  vectorBounds.spanDeg
                );
                return (
                  <button
                    key={pt.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPoint?.(pt.id, pt);
                    }}
                    style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform ${
                      isSelected ? 'z-30 scale-110' : 'z-20 hover:scale-105'
                    }`}
                    title={isRtl ? pt.nameAr || pt.nameEn : pt.nameEn || pt.nameAr}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border-2 border-white text-[10px] font-extrabold flex items-center justify-center shadow-sm ${
                        isSelected
                          ? 'bg-[#0B7A4B] text-white ring-2 ring-[#0B7A4B]/30'
                          : 'bg-[#0A1230] text-white'
                      }`}
                    >
                      {index + 1}
                    </span>
                  </button>
                );
              })}

              {/* Bottom-Start Map Scale Indicator */}
              <div className="pointer-events-none absolute bottom-2.5 start-3 flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#3D4466] bg-white/90 px-2 py-1 rounded-[8px] border border-[#E4E7EF]">
                <span className="w-6 h-0.5 bg-[#0A1230] rounded-full" />
                <span>{isRtl ? 'نطاق الخريطة' : 'Cairo Grid'}</span>
              </div>
            </div>
          )}

          {/* Top-End Action: Open in Google Maps OR Editable GPS Snap */}
          <div className="absolute top-3 end-3 z-20 flex items-center gap-1.5">
            {editable && onCoordinatesChange && (
              <button
                type="button"
                onClick={handleUseCurrentGpsForEdit}
                className="h-9 px-3 rounded-[10px] bg-white/95 hover:bg-white border border-[#E4E7EF] text-[11px] font-bold text-[#0044FC] shadow-xs flex items-center gap-1.5 cursor-pointer yd-press"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{isRtl ? 'موقعي الحالي' : 'Use GPS'}</span>
              </button>
            )}
            <a
              href={googleMapsExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-[10px] bg-white/95 hover:bg-white border border-[#E4E7EF] text-[11px] font-bold text-[#0A1230] shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#0044FC]" />
              <span>{isRtl ? 'خرائط جوجل' : 'Google Maps'}</span>
            </a>
          </div>
        </div>

        {/* Structured Map Caption Strip (no floating map clutter) */}
        <div className="px-3.5 py-2.5 bg-white border-t border-[#E4E7EF] flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="text-[12px] font-bold text-[#0A1230] truncate block">
                {activeLocationLabel}
              </span>
              <span className="text-[11px] text-[#5F6582] truncate block">
                {activeAddressLabel ||
                  `${activeTargetCoords.lat.toFixed(4)}, ${activeTargetCoords.lng.toFixed(4)}`}
              </span>
            </div>
          </div>

          {primaryDistanceKm !== null ? (
            <span className="text-[12px] font-mono tabular-nums font-extrabold text-[#0044FC] shrink-0 flex items-center gap-1">
              <Navigation className="w-3.5 h-3.5" />
              <span>
                {primaryDistanceKm} {isRtl ? 'كم' : 'km'}
              </span>
            </span>
          ) : editable ? (
            <span dir="ltr" className="text-[11px] font-mono font-bold text-[#5F6582] tabular-nums shrink-0">
              {primaryCoords.lat.toFixed(4)}, {primaryCoords.lng.toFixed(4)}
            </span>
          ) : null}
        </div>
      </div>

      {/* Editable Coordinate Instruction Footer */}
      {editable && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5F6582] bg-[#F6F7FA] px-3 py-2 rounded-[12px] border border-[#E4E7EF]">
          <span>
            {isRtl
              ? 'اضغط على الخريطة أو اسحب الدبوس الأزرق لتحديد الموقع الدقيق.'
              : 'Click on the map or drag the blue pin to set exact coordinates.'}
          </span>
          <span dir="ltr" className="font-mono font-bold text-[#0A1230] tabular-nums">
            {primaryCoords.lat.toFixed(5)}, {primaryCoords.lng.toFixed(5)}
          </span>
        </div>
      )}

      {/* Configured Pickup / Meeting Points Selector List */}
      {!hidePointsList && points && points.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-bold text-[#0A1230] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-[#0044FC]" />
              <span>
                {isRtl
                  ? 'نقطة اللقاء والتدريب (اختر نقطة):'
                  : 'Meeting & pickup point:'}
              </span>
            </span>
            <span className="text-[11px] font-semibold text-[#5F6582] tabular-nums">
              {points.length} {isRtl ? 'نقاط' : 'spots'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => onSelectPoint?.(pt.id, pt)}
                  className={`min-h-[52px] p-3 rounded-[14px] border-2 text-start transition-colors cursor-pointer flex items-center gap-2.5 yd-press ${
                    isSelected
                      ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230]'
                      : 'bg-white border-[#E4E7EF] text-[#3D4466] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-[#0044FC] text-white' : 'bg-[#F0F2F7] text-[#0A1230]'
                    }`}
                  >
                    {isSelected ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-bold text-[12px] text-[#0A1230] truncate">
                        {isRtl ? pt.nameAr || pt.nameEn : pt.nameEn || pt.nameAr}
                      </span>
                      {distKm !== null && (
                        <span className="text-[11px] font-bold text-[#0044FC] font-mono tabular-nums shrink-0">
                          {distKm} {isRtl ? 'كم' : 'km'}
                        </span>
                      )}
                    </div>
                    {(pt.addressAr || pt.addressEn) && (
                      <span className="text-[11px] text-[#5F6582] block truncate mt-0.5">
                        {isRtl ? pt.addressAr || pt.addressEn : pt.addressEn || pt.addressAr}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
