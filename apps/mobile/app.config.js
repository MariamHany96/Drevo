function cleanEnv(value) {
  return typeof value === 'string' ? value.trim() : '';
}

module.exports = ({ config }) => {
  const base = config;
  const androidMapsKey =
    cleanEnv(process.env.EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_API_KEY) ||
    cleanEnv(process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY);

  const iosMapsKey =
    cleanEnv(process.env.EXPO_PUBLIC_GOOGLE_MAPS_IOS_API_KEY) ||
    cleanEnv(process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY);

  const apiBaseUrl = cleanEnv(process.env.EXPO_PUBLIC_API_BASE_URL).replace(/\/+$/, '');
  const easProjectId =
    cleanEnv(process.env.EXPO_PUBLIC_EAS_PROJECT_ID) ||
    cleanEnv(base?.extra?.eas?.projectId);

  return {
    ...base,
    ios: {
      ...base.ios,
      ...(iosMapsKey
        ? {
          config: {
            ...(base.ios && base.ios.config ? base.ios.config : {}),
            googleMapsApiKey: iosMapsKey,
          },
        }
        : {}),
    },
    android: {
      ...base.android,
      ...(androidMapsKey
        ? {
          config: {
            ...(base.android && base.android.config ? base.android.config : {}),
            googleMaps: {
              ...(base.android && base.android.config && base.android.config.googleMaps
                ? base.android.config.googleMaps
                : {}),
              apiKey: androidMapsKey,
            },
          },
        }
        : {}),
    },
    extra: {
      ...(base.extra || {}),
      apiBaseUrl,
      googleMapsAndroidConfigured: Boolean(androidMapsKey),
      googleMapsIosConfigured: Boolean(iosMapsKey),
      eas: {
        ...(base.extra && base.extra.eas ? base.extra.eas : {}),
        ...(easProjectId ? { projectId: easProjectId } : {}),
      },
    },
  };
};
