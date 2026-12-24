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
