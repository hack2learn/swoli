# Mobile app plan (iOS and Android)

A native companion to the web site, built with Expo, React Native and TypeScript. Version 1 is read-only: no accounts, nothing to sign in to.

## Principles

- Same privacy rules as the web: no analytics, no crash-reporting SDKs, no trackers. Searches and coordinates are never logged.
- Country is only ever an explicit choice stored on the device, never taken from IP or location.
- Location is opt-in and requested only when someone taps "Near me".
- English and Spanish at launch, ready for more languages. US spelling in English.
- Accessible by default: Dynamic Type, 44 pt touch targets, screen-reader labels, dark mode, color-blind palette, reduced motion.

## Stack

- Expo (EAS development builds) with Expo Router
- MapLibre React Native, using the same Amazon Location style as the web
- TanStack Query for network data, with an offline banner
- AsyncStorage for preferences, `expo-secure-store` for the app lock
- `expo-location` (on demand only), `expo-localization`
- Identity: "Sober Way of Life", bundle ID `org.soberwayoflife.app`, URL scheme `swoli`

## Shared code

- `packages/i18n`: messages and locales moved out of `apps/web`; the web re-exports them.
- `packages/theme`: color tokens and display options moved out of `apps/web`.
- `@swoli/resources`: gains the pure activity helpers (filters, price and category labels) so web and app share them.
- Static content (resources, coping guides, therapies, activities, help numbers) ships inside the app and works offline.

## API (read-only, on the existing web Lambda)

| Method | Path                      | Purpose                         |
| ------ | ------------------------- | ------------------------------- |
| GET    | `/api/v1/meta`            | Languages, topics, data version |
| POST   | `/api/v1/meetings/search` | Meeting search                  |
| GET    | `/api/v1/meetings/:id`    | Meeting detail                  |
| POST   | `/api/v1/meeting-points`  | Map points                      |

Searches use POST so queries and coordinates never appear in URLs or access logs.

## Layout

Five bottom tabs, with Quick exit and Settings in the header on every screen.

1. **Home**: daily reading, shortcuts to Near me, Help now and Activities.
2. **Meetings**: search, Near me, filter sheet, List/Map toggle. Detail shows Directions, Call, Share and Add to calendar.
3. **Activities**: city search and world map; city screen with category chips, filter sheet (cost, neighborhood, alcohol toggle), List/Map toggle, same badges as the web.
4. **Learn**: Resources, Coping, Health and Therapy as chips.
5. **Help**: emergency numbers, crisis lines, overdose steps, country picker.

**Settings**: language, country, topic, appearance (theme, text size, color-blind), privacy (Face ID/biometric lock, hide app-switcher preview, clear data), about.

## Phases

1. **Foundation**: `apps/mobile` with the Expo Router shell; extract `packages/i18n` and `packages/theme`; Home, Learn, Help and Activities from bundled data; offline support.
2. **Meetings**: `/api/v1` routes and the meeting screens.
3. **Polish**: caching, settings, app lock, Quick exit, deep links, accessibility pass, Jest + React Native Testing Library, Maestro flows.
4. **Release**: EAS builds, TestFlight and Play internal testing, privacy labels. Store accounts: Apple $99/year, Google $25 once.

## Later

Accounts and user-added activities follow the web's Phase 3, which is blocked on the AWS Lambda concurrency increase.
