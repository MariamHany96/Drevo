import React, { useMemo, useState } from 'react';
import { Crosshair, MapPin, Plus, Trash2, CheckCircle2, Navigation } from 'lucide-react';
import { MapComponent } from './MapComponent';
import { getNativeLocation } from '@platform/nativeBridge';
import type { CenterPoint, Coordinates } from '@core/utils/geoDistance';
import { resolveHubCoordinatesForArea } from '@core/hooks/useStudentLocation';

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
  const areaHub = useMemo(
    () => resolveHubCoordinatesForArea(locationArea),
    [locationArea]
  );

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
        points.map((pt) =>
          pt.id === placementTarget ? { ...pt, coordinates: rounded } : pt
        )
      );
    }
  };

  const handleSnapToGps = async () => {
    setIsLocating(true);
    setGpsStatus(null);
    try {
      const live = await getNativeLocation();
      const next = {
        lat: Number(live.lat.toFixed(6)),
        lng: Number(live.lng.toFixed(6)),
      };
      handleMapCoordinatePick(next);
      setGpsStatus(
        isRtl
          ? 'تم تحديد موقعك الحالي بدقة'
          : 'Snapped to current GPS location'
      );
    } catch {
      setGpsStatus(
        isRtl
          ? 'تعذر الوصول للموقع التلقائي — اضغط مباشرة على الخريطة لتحديد الموقع'
          : 'GPS unavailable — click directly on the map to set pin'
      );
    } finally {
      setIsLocating(false);
    }
  };

  const handleSnapToAreaHub = () => {
    handleMapCoordinatePick({ lat: areaHub.lat, lng: areaHub.lng });
  };

  const handleAddPoint = () => {
    const labelEn = newPointName.trim() || newPointNameAr.trim();
    if (!labelEn) return;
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
    <div
      className={`rounded-[20px] border border-[#E4E7EF] bg-[#F6F7FA] ${
        compact ? 'p-3.5 space-y-3' : 'p-4 sm:p-5 space-y-4'
      }`}
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-[12px] bg-[#0044FC] text-white flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-[13px] sm:text-sm font-extrabold text-[#0A1230]">
              {title ||
                (isRtl
                  ? 'الموقع على خرائط جوجل ونقاط التجمع / التوصيل'
                  : 'Google Maps Location & Pickup Points')}
            </h4>
            <p className="text-[11px] font-medium text-[#5F6582]">
              {isRtl
                ? 'اضغط على الخريطة أو اسحب الدبوس لتحديد الموقع الدقيق وحساب المسافة للطلاب'
                : 'Click the map or drag the pin so students see exact distance & meeting spots'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleSnapToGps}
            disabled={isLocating}
            className="min-h-[36px] px-3 py-1.5 rounded-[10px] bg-white border border-[#D6E0FF] hover:border-[#0044FC] text-[11px] font-bold text-[#0044FC] flex items-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer yd-press"
          >
            <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
            <span>{isRtl ? 'موقعي الحالي' : 'Use My GPS'}</span>
          </button>
          <button
            type="button"
            onClick={handleSnapToAreaHub}
            className="min-h-[36px] px-3 py-1.5 rounded-[10px] bg-white border border-[#E4E7EF] hover:border-[#C9CEDB] text-[11px] font-bold text-[#3D4466] flex items-center gap-1 transition-colors cursor-pointer yd-press"
          >
            <Navigation className="w-3 h-3 text-[#5F6582]" />
            <span>{isRtl ? `مركز ${areaHub.nameAr}` : `${areaHub.nameEn} Hub`}</span>
          </button>
        </div>
      </div>

      {gpsStatus && (
        <p className="text-[11px] font-bold text-[#0044FC] bg-[#EBF0FF] border border-[#D6E0FF] px-3 py-2 rounded-[12px]">
          {gpsStatus}
        </p>
      )}

      {/* Street Address Fields */}
      <div className={`grid gap-2.5 ${showArabicAddress ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
        <div>
          <label className="block text-[11px] font-bold text-[#0A1230] mb-1">
            {isRtl
              ? showArabicAddress
                ? 'العنوان التفصيلي (بالإنجليزية)'
                : 'العنوان التفصيلي / العلامة المميزة'
              : 'Detailed Street Address / Landmark'}
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) =>
              onChangeAddress(
                e.target.value,
                showArabicAddress ? addressAr : e.target.value
              )
            }
            placeholder={
              isRtl
                ? 'مثال: شارع التسعين الشمالي، أمام بوابة كايرو فيستيفال'
                : 'e.g. North 90 St, Cairo Festival Gate 2'
            }
            className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] border border-[#C9CEDB] bg-white text-xs font-semibold text-[#0A1230] focus:outline-none focus:ring-4 focus:ring-[#D6E0FF] focus:border-[#0044FC]"
          />
        </div>

        {showArabicAddress && (
          <div>
            <label className="block text-[11px] font-bold text-[#0A1230] mb-1">
              {isRtl ? 'العنوان التفصيلي (بالعربية)' : 'Street Address (Arabic)'}
            </label>
            <input
              type="text"
              value={addressAr}
              onChange={(e) => onChangeAddress(address, e.target.value)}
              placeholder="مثال: التجمع الخامس - محور التسعين الشمالي"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-[14px] border border-[#C9CEDB] bg-white text-xs font-semibold text-[#0A1230] focus:outline-none focus:ring-4 focus:ring-[#D6E0FF] focus:border-[#0044FC]"
            />
          </div>
        )}
      </div>

      {/* Placement Mode Selector */}
      <div className="flex flex-wrap items-center gap-1.5 bg-white p-2 rounded-[14px] border border-[#E4E7EF]">
        <span className="text-[11px] font-bold text-[#5F6582] px-1">
          {isRtl ? 'النقر على الخريطة يحدد:' : 'Map click updates:'}
        </span>
        <button
          type="button"
          onClick={() => setPlacementTarget('main')}
          className={`min-h-[34px] px-3 py-1 rounded-[10px] text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer ${
            placementTarget === 'main'
              ? 'bg-[#0044FC] text-white'
              : 'bg-[#F0F2F7] text-[#3D4466] hover:bg-[#E4E7EF]'
          }`}
        >
          <MapPin className="w-3 h-3" />
          <span>{isRtl ? 'المقر / الموقع الرئيسي' : 'Main Location'}</span>
        </button>
        {points.map((pt, idx) => (
          <button
            key={pt.id}
            type="button"
            onClick={() => setPlacementTarget(pt.id)}
            className={`min-h-[34px] px-3 py-1 rounded-[10px] text-[11px] font-bold transition-colors flex items-center gap-1 cursor-pointer ${
              placementTarget === pt.id
                ? 'bg-[#0B7A4B] text-white'
                : 'bg-[#F0F2F7] text-[#3D4466] hover:bg-[#E4E7EF]'
            }`}
          >
            <span>#{idx + 1}</span>
            <span className="truncate max-w-[120px]">
              {isRtl ? pt.nameAr || pt.nameEn : pt.nameEn}
            </span>
          </button>
        ))}
      </div>

      {/* Interactive Map Picker */}
      <MapComponent
        centerName={entityName || (isRtl ? 'الموقع المحدد' : 'Selected Location')}
        address={addressAr && isRtl ? addressAr : address || locationArea}
        coordinates={activePointCoords}
        points={points}
        selectedPointId={placementTarget !== 'main' ? placementTarget : undefined}
        onSelectPoint={(ptId) => setPlacementTarget(ptId)}
        editable
        onCoordinatesChange={handleMapCoordinatePick}
        hidePointsList
        heightClassName={compact ? 'h-[220px]' : 'h-[260px]'}
        isRtl={isRtl}
      />

      {/* Coordinate Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5F6582] bg-white px-3.5 py-2 rounded-[12px] border border-[#E4E7EF]">
        <span>
          {isRtl ? 'الإحداثيات المحفوظة:' : 'Saved Coords:'}{' '}
          <strong dir="ltr" className="text-[#0A1230] tabular-nums">
            {effectiveCoords.lat.toFixed(5)}, {effectiveCoords.lng.toFixed(5)}
          </strong>
        </span>
        <span className="font-sans font-bold text-[#0044FC]">
          {points.length}{' '}
          {isRtl ? 'نقطة تجمع مضافة' : `pickup point${points.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {/* Multiple Pickup / Dropoff Points Manager */}
      <div className="bg-white rounded-[16px] border border-[#E4E7EF] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-xs font-extrabold text-[#0A1230]">
            {isRtl
              ? 'نقاط التجمع / التوصيل المتاحة للطلاب'
              : 'Configurable Student Pickup / Meeting Points'}
          </p>
          <span className="text-[11px] font-medium text-[#5F6582]">
            {isRtl
              ? 'يمكن للطالب اختيار النقطة الأقرب إليه على الخريطة'
              : 'Students pick their preferred point on the map'}
          </span>
        </div>

        {points.length > 0 && (
          <div className="space-y-2">
            {points.map((pt, idx) => {
              const isEditingThis = placementTarget === pt.id;
              return (
                <div
                  key={pt.id}
                  onClick={() => setPlacementTarget(pt.id)}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-[12px] border-2 cursor-pointer transition-colors ${
                    isEditingThis
                      ? 'border-[#0B7A4B] bg-[#E6F5EC]'
                      : 'border-[#E4E7EF] bg-[#F6F7FA] hover:border-[#C9CEDB]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 ${
                        isEditingThis
                          ? 'bg-[#0B7A4B] text-white'
                          : 'bg-[#E4E7EF] text-[#0A1230]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0A1230] truncate">
                        {isRtl ? pt.nameAr || pt.nameEn : pt.nameEn}
                      </p>
                      <p className="text-[11px] text-[#5F6582] truncate">
                        {isRtl ? pt.addressAr || pt.addressEn : pt.addressEn || pt.addressAr} ·{' '}
                        <span dir="ltr" className="font-mono tabular-nums">
                          {pt.coordinates.lat.toFixed(4)}, {pt.coordinates.lng.toFixed(4)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isEditingThis && (
                      <span className="text-[11px] font-bold text-[#0B7A4B] flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'حدد على الخريطة' : 'Pinning'}</span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemovePoint(pt.id);
                      }}
                      className="w-8 h-8 rounded-[10px] text-[#B42318] hover:bg-[#FDECEA] flex items-center justify-center transition-colors cursor-pointer"
                      title={isRtl ? 'حذف النقطة' : 'Remove point'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Add New Pickup Point Form */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
          <input
            type="text"
            value={newPointName}
            onChange={(e) => setNewPointName(e.target.value)}
            placeholder={
              isRtl ? 'اسم النقطة (مثال: أمام مول بوينت 90)' : 'Point name (e.g. Point 90 Mall)'
            }
            className="sm:col-span-4 min-h-[42px] px-3 py-2 rounded-[12px] border border-[#C9CEDB] text-xs font-medium text-[#0A1230] bg-[#F6F7FA] focus:bg-white focus:outline-none focus:border-[#0044FC]"
          />
          <input
            type="text"
            value={newPointNameAr}
            onChange={(e) => setNewPointNameAr(e.target.value)}
            placeholder={
              isRtl ? 'الاسم بالعربي (اختياري)' : 'Arabic label (optional)'
            }
            className="sm:col-span-3 min-h-[42px] px-3 py-2 rounded-[12px] border border-[#C9CEDB] text-xs font-medium text-[#0A1230] bg-[#F6F7FA] focus:bg-white focus:outline-none focus:border-[#0044FC]"
          />
          <input
            type="text"
            value={newPointAddress}
            onChange={(e) => setNewPointAddress(e.target.value)}
            placeholder={
              isRtl ? 'تفاصيل الوصول / البوابة' : 'Landmark / Gate details'
            }
            className="sm:col-span-3 min-h-[42px] px-3 py-2 rounded-[12px] border border-[#C9CEDB] text-xs font-medium text-[#0A1230] bg-[#F6F7FA] focus:bg-white focus:outline-none focus:border-[#0044FC]"
          />
          <button
            type="button"
            onClick={handleAddPoint}
            disabled={!newPointName.trim() && !newPointNameAr.trim()}
            className="sm:col-span-2 min-h-[42px] px-3 py-2 rounded-[12px] bg-[#0A1230] hover:bg-[#0044FC] text-white text-xs font-bold flex items-center justify-center gap-1 disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isRtl ? 'إضافة' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
