import { useCallback, useEffect, useMemo, useState } from 'react';
import { getNativeLocation, isLocationAllowed } from './nativeBridge';
import { doesAreaMatch } from '../core/booking/areaMatcher';
import { calculateHaversineDistance, type Coordinates } from '../core/utils/geoDistance';

export interface CairoRegionCoordinateHub {
  id: string;
  nameEn: string;
  nameAr: string;
  lat: number;
  lng: number;
}

export const CAIRO_REGION_COORDINATE_HUBS: CairoRegionCoordinateHub[] = [
  {
    id: 'new_cairo',
    nameEn: 'New Cairo & 5th Settlement',
    nameAr: 'التجمع الخامس والقاهرة الجديدة',
    lat: 30.0195,
    lng: 31.4285,
  },
  {
    id: 'maadi',
    nameEn: 'Maadi & Degla',
    nameAr: 'المعادي ودجلة',
    lat: 29.958,
    lng: 31.272,
  },
  {
    id: 'sheikh_zayed',
    nameEn: 'Sheikh Zayed & 6th October',
    nameAr: 'الشيخ زايد و٦ أكتوبر',
    lat: 30.041,
    lng: 31.002,
  },
  {
    id: 'nasr_city',
    nameEn: 'Nasr City & Heliopolis',
    nameAr: 'مدينة نصر ومصر الجديدة',
    lat: 30.075,
    lng: 31.334,
  },
  {
    id: 'dokki',
    nameEn: 'Dokki & Mohandessin',
    nameAr: 'الدقي والمهندسين',
    lat: 30.052,
    lng: 31.205,
  },
  {
    id: 'zamalek',
    nameEn: 'Zamalek & Downtown',
    nameAr: 'الزمالك ووسط البلد',
    lat: 30.061,
    lng: 31.219,
  },
  {
    id: 'alexandria',
    nameEn: 'Alexandria (Smouha & Corniche)',
    nameAr: 'الإسكندرية (سموحة والكورنيش)',
    lat: 31.2156,
    lng: 29.9553,
  },
];

export function resolveHubCoordinatesForArea(area?: string, areaAr?: string): CairoRegionCoordinateHub {
  return (
    CAIRO_REGION_COORDINATE_HUBS.find((hub) =>
      doesAreaMatch([hub.nameEn, hub.nameAr], [area || '', areaAr || ''])
    ) || CAIRO_REGION_COORDINATE_HUBS[0]
  );
}

export function resolveCairoHubCoords(area?: string, areaAr?: string): Coordinates {
  const hub = resolveHubCoordinatesForArea(area, areaAr);
  return { lat: hub.lat, lng: hub.lng };
}

export function useStudentLocation(area?: string, areaAr?: string) {
  const areaHub = useMemo(() => resolveHubCoordinatesForArea(area, areaAr), [area, areaAr]);

  const [coords, setCoords] = useState<Coordinates>({ lat: areaHub.lat, lng: areaHub.lng });
  const [labelEn, setLabelEn] = useState<string>(area || areaHub.nameEn);
  const [labelAr, setLabelAr] = useState<string>(areaAr || areaHub.nameAr);
  const [isGps, setIsGps] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isGps) {
      setCoords({ lat: areaHub.lat, lng: areaHub.lng });
      setLabelEn(area || areaHub.nameEn);
      setLabelAr(areaAr || areaHub.nameAr);
    }
  }, [areaHub, area, areaAr, isGps]);

  const refreshGps = useCallback(async (): Promise<Coordinates | null> => {
    setError(null);
    setIsLocating(true);
    try {
      const live = await getNativeLocation();
      if (live.source === 'gps') {
        const next = { lat: Number(live.lat), lng: Number(live.lng) };
        setCoords(next);
        setLabelEn('Live GPS Location');
        setLabelAr('موقعي الحالي (نظام تحديد المواقع)');
        setIsGps(true);
        return next;
      }
      setCoords({ lat: areaHub.lat, lng: areaHub.lng });
      setLabelEn(area || areaHub.nameEn);
      setLabelAr(areaAr || areaHub.nameAr);
      setIsGps(false);
      return null;
    } catch {
      setError('Using selected area hub');
      setCoords({ lat: areaHub.lat, lng: areaHub.lng });
      setLabelEn(area || areaHub.nameEn);
      setLabelAr(areaAr || areaHub.nameAr);
      setIsGps(false);
      return null;
    } finally {
      setIsLocating(false);
    }
  }, [areaHub, area, areaAr]);

  useEffect(() => {
    let mounted = true;
    // Only when it was allowed before. The question itself comes when the person presses the location button.
    isLocationAllowed()
      .then((isAllowed) => (isAllowed ? getNativeLocation() : null))
      .then((loc) => {
        if (mounted && loc && loc.source === 'gps') {
          setCoords({ lat: loc.lat, lng: loc.lng });
          setLabelEn('Live GPS Location');
          setLabelAr('موقعي الحالي (نظام تحديد المواقع)');
          setIsGps(true);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [area]);

  const distanceFrom = useCallback(
    (target?: { lat?: number; lng?: number } | null): number | null => {
      if (
        !target ||
        typeof target.lat !== 'number' ||
        typeof target.lng !== 'number' ||
        isNaN(target.lat) ||
        isNaN(target.lng)
      ) {
        return null;
      }
      return calculateHaversineDistance(coords.lat, coords.lng, target.lat, target.lng);
    },
    [coords.lat, coords.lng]
  );

  return {
    coords,
    labelEn,
    labelAr,
    isGps,
    isLocating,
    error,
    refreshGps,
    distanceFrom,
  };
}
