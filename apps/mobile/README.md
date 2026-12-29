# Drevo mobile app

Expo 58 / React Native. Students, coaches and centres use it; administrators use the web portal.

```bash
npm ci
cp .env.example .env        # set EXPO_PUBLIC_API_BASE_URL
npx expo run:android        # or run:ios on a Mac
npm run typecheck
```

For local development with Expo Go, install the repository-root dependencies once, then run the web app and API from the repository root in one terminal:

```bash
npm ci
npm run dev
```

Then, in a second terminal:

```bash
cd apps/mobile
npx expo start --go --lan
```

The app uses Expo's LAN host to reach the local server on port `3000`. Keep the phone and computer on the same Wi-Fi. For a different server or port, set `EXPO_PUBLIC_API_BASE_URL` in `.env`. Store builds need the deployed server's HTTPS URL configured as an EAS environment variable.

- `src/core` is a copy of the repository's `src/core`. Edit it there, then run `npm run core:sync` in the main folder. `src/core/config.ts`, `utils/mediaType.ts` and `api/apiBase.ts` are the exceptions and belong to this app.
- The sign-in token is kept in the phone's secure storage. The app lock uses Face ID or a fingerprint and stays locked if the check fails.
- Push needs a development or store build. It does not work in Expo Go on Android.

Building for the stores: [`docs/DEPLOYMENT_GUIDE.md`](../../docs/DEPLOYMENT_GUIDE.md).
