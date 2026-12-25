/** Public settings of the mobile app. Nothing secret belongs here: anyone with the app can read these values. */

/** Unfinished features (Drevo Life, the sales demo). Off unless a build turns them on. */
export const PREVIEW_FEATURES = process.env.EXPO_PUBLIC_PREVIEW_FEATURES === 'true';
export const TERMS_URL: string = process.env.EXPO_PUBLIC_TERMS_URL ?? '';
export const PRIVACY_URL: string = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';
export const SUPPORT_PHONE: string = process.env.EXPO_PUBLIC_SUPPORT_PHONE ?? '';
