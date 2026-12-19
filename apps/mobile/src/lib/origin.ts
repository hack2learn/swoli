/** The app's API: the beta site in release builds, staging while developing. EXPO_PUBLIC_API_ORIGIN overrides both. */
export const API_ORIGIN =
  process.env.EXPO_PUBLIC_API_ORIGIN ??
  (__DEV__
    ? "https://staging.soberwayoflife.org"
    : "https://beta.soberwayoflife.org");
