/** Public settings of the web app. Nothing secret belongs here: every visitor can read these values. */
const env = import.meta.env;
/** Unfinished features (Drevo Life, the sales demo). Off unless a build turns them on. */
export const PREVIEW_FEATURES = env.VITE_PREVIEW_FEATURES === 'true';
export const TERMS_URL: string = env.VITE_TERMS_URL ?? '';
export const PRIVACY_URL: string = env.VITE_PRIVACY_URL ?? '';
export const SUPPORT_PHONE: string = env.VITE_SUPPORT_PHONE ?? '';
