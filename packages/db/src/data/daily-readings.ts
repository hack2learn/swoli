import type { AddictionSlug } from "../addictions.ts";
import { ALCOHOL_DAILY_READINGS } from "./daily-readings-alcohol.ts";
import { CANNABIS_DAILY_READINGS } from "./daily-readings-cannabis.ts";
import { CODEPENDENCY_DAILY_READINGS } from "./daily-readings-codependency.ts";
import { FOOD_DAILY_READINGS } from "./daily-readings-food.ts";
import { GAMBLING_DAILY_READINGS } from "./daily-readings-gambling.ts";
import { GENERAL_DAILY_READINGS } from "./daily-readings-general.ts";
import type { DailyReadingSeed } from "./daily-readings-general.ts";
import { INTERNET_GAMING_DAILY_READINGS } from "./daily-readings-internet-gaming.ts";
import { NARCOTICS_DAILY_READINGS } from "./daily-readings-narcotics.ts";
import { NICOTINE_DAILY_READINGS } from "./daily-readings-nicotine.ts";
import { SEX_AND_LOVE_DAILY_READINGS } from "./daily-readings-sex-and-love.ts";
import { ALCOHOL_DAILY_READINGS_ES } from "./daily-readings-alcohol-es.ts";
import { CANNABIS_DAILY_READINGS_ES } from "./daily-readings-cannabis-es.ts";
import { CODEPENDENCY_DAILY_READINGS_ES } from "./daily-readings-codependency-es.ts";
import { FOOD_DAILY_READINGS_ES } from "./daily-readings-food-es.ts";
import { GAMBLING_DAILY_READINGS_ES } from "./daily-readings-gambling-es.ts";
import { GENERAL_DAILY_READINGS_ES } from "./daily-readings-general-es.ts";
import type { DailyReadingTranslation } from "./daily-readings-general-es.ts";
import { INTERNET_GAMING_DAILY_READINGS_ES } from "./daily-readings-internet-gaming-es.ts";
import { NARCOTICS_DAILY_READINGS_ES } from "./daily-readings-narcotics-es.ts";
import { NICOTINE_DAILY_READINGS_ES } from "./daily-readings-nicotine-es.ts";
import { SEX_AND_LOVE_DAILY_READINGS_ES } from "./daily-readings-sex-and-love-es.ts";

export const DAILY_READING_SETS: Record<
  AddictionSlug | "general",
  DailyReadingSeed[]
> = {
  general: GENERAL_DAILY_READINGS,
  alcohol: ALCOHOL_DAILY_READINGS,
  narcotics: NARCOTICS_DAILY_READINGS,
  cannabis: CANNABIS_DAILY_READINGS,
  gambling: GAMBLING_DAILY_READINGS,
  nicotine: NICOTINE_DAILY_READINGS,
  food: FOOD_DAILY_READINGS,
  "sex-and-love": SEX_AND_LOVE_DAILY_READINGS,
  codependency: CODEPENDENCY_DAILY_READINGS,
  "internet-gaming": INTERNET_GAMING_DAILY_READINGS,
};

// Spanish translations, keyed like DAILY_READING_SETS. Each entry pairs by index with the English day.
export const DAILY_READING_SETS_ES: Record<
  AddictionSlug | "general",
  DailyReadingTranslation[]
> = {
  general: GENERAL_DAILY_READINGS_ES,
  alcohol: ALCOHOL_DAILY_READINGS_ES,
  narcotics: NARCOTICS_DAILY_READINGS_ES,
  cannabis: CANNABIS_DAILY_READINGS_ES,
  gambling: GAMBLING_DAILY_READINGS_ES,
  nicotine: NICOTINE_DAILY_READINGS_ES,
  food: FOOD_DAILY_READINGS_ES,
  "sex-and-love": SEX_AND_LOVE_DAILY_READINGS_ES,
  codependency: CODEPENDENCY_DAILY_READINGS_ES,
  "internet-gaming": INTERNET_GAMING_DAILY_READINGS_ES,
};
