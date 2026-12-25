/** Web push through Firebase Cloud Messaging. It stays off until the VITE_FIREBASE_* values are set. */
const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
const vapidKey = env.VITE_FIREBASE_VAPID_KEY;

export const isWebPushConfigured = Boolean(config.apiKey && config.projectId && config.messagingSenderId && config.appId && vapidKey);

export async function requestWebFcmToken(): Promise<string | null> {
  if (!isWebPushConfigured || typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    // Loaded only when needed, so visitors who never enable notifications do not download it.
    const [{ initializeApp, getApps }, { getMessaging, getToken, isSupported }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
    if (!(await isSupported())) return null;
    const app = getApps()[0] ?? initializeApp(config);
    const serviceWorkerRegistration = await navigator.serviceWorker.register('/push-sw.js', { scope: '/push-scope/' });
    return (await getToken(getMessaging(app), { vapidKey, serviceWorkerRegistration })) || null;
  } catch {
    return null;
  }
}
