/** The app's API: the www site in release builds, staging while developing. EXPO_PUBLIC_API_ORIGIN overrides both. */
export const API_ORIGIN =
  process.env.EXPO_PUBLIC_API_ORIGIN ??
  (__DEV__
    ? "https://staging.soberwayoflife.org"
    : "https://www.soberwayoflife.org");
