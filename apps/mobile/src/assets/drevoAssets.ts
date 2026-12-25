import type { ImageSourcePropType } from 'react-native';

export const DREVO_ASSETS = {
  logoColour: require('../../assets/drevo/logoColour.png'),
  logoWhite: require('../../assets/drevo/logoWhite.png'),
  markColour: require('../../assets/drevo/markColour.png'),
  markWhite: require('../../assets/drevo/markWhite.png'),
  wordColour: require('../../assets/drevo/wordColour.png'),
  wordWhite: require('../../assets/drevo/wordWhite.png'),
  welcome: require('../../assets/drevo/welcome.jpg'),
  cardBg: require('../../assets/drevo/cardBg.jpg'),
  care: require('../../assets/drevo/care.jpg'),
  rescue: require('../../assets/drevo/rescue.jpg'),
  cars: require('../../assets/drevo/cars.jpg'),
  posterMoroor: require('../../assets/drevo/poster-moroor.jpg'),
  posterEngine: require('../../assets/drevo/poster-engine.jpg'),
  posterBrakes: require('../../assets/drevo/poster-brakes.jpg'),
  posterFaults: require('../../assets/drevo/poster-faults.jpg'),
  photoZiad: require('../../assets/drevo/photo_ziad.jpg'),
  photoC1: require('../../assets/drevo/photo_c1.jpg'),
  photoC2: require('../../assets/drevo/photo_c2.jpg'),
  photoC3: require('../../assets/drevo/photo_c3.jpg'),
  photoC4: require('../../assets/drevo/photo_c4.jpg'),
  photoC5: require('../../assets/drevo/photo_c5.jpg'),
  imgHero: require('../../assets/images/app_hero_drivemate_1792693240178.jpg'),
  imgInspection: require('../../assets/images/inspection_center_1792693241280.jpg'),
  imgMarketplace: require('../../assets/images/marketplace_car_1792693242183.jpg'),
  imgRescue: require('../../assets/images/rescue_patrol_1792693241908.jpg'),
  imgPosterBrakes: require('../../assets/images/theory_brakes_cooling_poster_1795184807581.jpg'),
  imgPosterEngine: require('../../assets/images/theory_engine_bay_poster_1795184807750.jpg'),
  imgPosterFaults: require('../../assets/images/theory_faults_poster_1795184807917.jpg'),
  imgPosterMoroor: require('../../assets/images/theory_moroor_signs_poster_1795184807842.jpg'),
} as const;

export const COACH_PHOTOS: ImageSourcePropType[] = [
  DREVO_ASSETS.photoC1,
  DREVO_ASSETS.photoC2,
  DREVO_ASSETS.photoC3,
  DREVO_ASSETS.photoC4,
  DREVO_ASSETS.photoC5,
];

const LOCAL_PATH_MAP: Array<[string, ImageSourcePropType]> = [
  ['marketplace_car_1792693242183', DREVO_ASSETS.imgMarketplace],
  ['app_hero_drivemate_1792693240178', DREVO_ASSETS.imgHero],
  ['inspection_center_1792693241280', DREVO_ASSETS.imgInspection],
  ['rescue_patrol_1792693241908', DREVO_ASSETS.imgRescue],
  ['theory_brakes_cooling_poster', DREVO_ASSETS.imgPosterBrakes],
  ['theory_engine_bay_poster', DREVO_ASSETS.imgPosterEngine],
  ['theory_faults_poster', DREVO_ASSETS.imgPosterFaults],
  ['theory_moroor_signs_poster', DREVO_ASSETS.imgPosterMoroor],
  ['poster-moroor', DREVO_ASSETS.posterMoroor],
  ['poster-engine', DREVO_ASSETS.posterEngine],
  ['poster-brakes', DREVO_ASSETS.posterBrakes],
  ['poster-faults', DREVO_ASSETS.posterFaults],
  ['photo_ziad', DREVO_ASSETS.photoZiad],
  ['photo_c1', DREVO_ASSETS.photoC1],
  ['photo_c2', DREVO_ASSETS.photoC2],
  ['photo_c3', DREVO_ASSETS.photoC3],
  ['photo_c4', DREVO_ASSETS.photoC4],
  ['photo_c5', DREVO_ASSETS.photoC5],
  ['cardBg', DREVO_ASSETS.cardBg],
  ['welcome', DREVO_ASSETS.welcome],
  ['care.jpg', DREVO_ASSETS.care],
  ['rescue.jpg', DREVO_ASSETS.rescue],
  ['cars.jpg', DREVO_ASSETS.cars],
];

export function resolveImageSource(
  raw?: string | ImageSourcePropType | null,
  fallback?: ImageSourcePropType
): ImageSourcePropType | undefined {
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  for (const [needle, asset] of LOCAL_PATH_MAP) {
    if (trimmed.includes(needle)) return asset;
  }

  if (/^(https?:\/\/|data:image\/|file:\/\/|content:\/\/)/i.test(trimmed)) {
    return { uri: trimmed };
  }

  return fallback;
}

export function getCoachPhoto(coachId?: string, index = 0): ImageSourcePropType {
  if (!coachId) return COACH_PHOTOS[index % COACH_PHOTOS.length];
  if (coachId.includes('1') || coachId.includes('tariq')) return DREVO_ASSETS.photoC1;
  if (coachId.includes('2') || coachId.includes('dina')) return DREVO_ASSETS.photoC2;
  if (coachId.includes('3') || coachId.includes('karim')) return DREVO_ASSETS.photoC3;
  if (coachId.includes('4') || coachId.includes('sherif')) return DREVO_ASSETS.photoC4;
  if (coachId.includes('5') || coachId.includes('sara')) return DREVO_ASSETS.photoC5;
  return COACH_PHOTOS[index % COACH_PHOTOS.length];
}

export function extractYouTubeVideoId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const cleaned = rawUrl.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(cleaned)) return cleaned;
  const match = cleaned.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return match ? match[1] : null;
}

export function getYouTubeThumbnailUrl(rawUrl?: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

export function getYouTubeWatchUrl(rawUrl?: string): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  if (rawUrl && /^https?:\/\//i.test(rawUrl)) return rawUrl;
  return null;
}

/** A neutral picture shown while a video has no preview of its own. */
export const COVER_PHOTO = 'app_hero_drivemate_1792693240178';

