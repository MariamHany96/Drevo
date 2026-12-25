# Drevo mobile app

Expo 58 / React Native. Students, coaches and centres use it; administrators use the web portal.

```bash
npm ci
cp .env.example .env        # set EXPO_PUBLIC_API_BASE_URL
npx expo run:android        # or run:ios on a Mac
npm run typecheck
```

- `src/core` is a copy of the repository's `src/core`. Edit it there, then run `npm run core:sync` in the main folder. `src/core/config.ts`, `utils/mediaType.ts` and `api/apiBase.ts` are the exceptions and belong to this app.
- The sign-in token is kept in the phone's secure storage. The app lock uses Face ID or a fingerprint and stays locked if the check fails.
- Push needs a development or store build. It does not work in Expo Go on Android.

Building for the stores: [`docs/DEPLOYMENT_GUIDE.md`](../../docs/DEPLOYMENT_GUIDE.md).
