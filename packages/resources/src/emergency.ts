import type { EmergencyNumber } from "./types.ts";

const ambulance = {
  en: "Ambulance, police and fire",
  es: "Ambulancia, policía y bomberos",
};
const eu = {
  en: "Emergency services (any EU country)",
  es: "Emergencias (cualquier país de la UE)",
};

/**
 * Emergency numbers by country, each checked against the country's own government. Countries that are not
 * here fall back to the general note on the Help now page.
 */
export const EMERGENCY_NUMBERS: readonly EmergencyNumber[] = [
  {
    country: "US",
    numbers: [{ tel: "911", display: "911", label: ambulance }],
  },
  {
    country: "CA",
    numbers: [{ tel: "911", display: "911", label: ambulance }],
  },
  {
    country: "MX",
    numbers: [{ tel: "911", display: "911", label: ambulance }],
  },
  {
    country: "GB",
    numbers: [
      { tel: "999", display: "999", label: ambulance },
      {
        tel: "112",
        display: "112",
        label: { en: "Also works", es: "También funciona" },
      },
    ],
  },
  {
    country: "IE",
    numbers: [
      { tel: "999", display: "999", label: ambulance },
      {
        tel: "112",
        display: "112",
        label: { en: "Also works", es: "También funciona" },
      },
    ],
  },
  {
    country: "AU",
    numbers: [{ tel: "000", display: "000", label: ambulance }],
  },
  {
    country: "NZ",
    numbers: [{ tel: "111", display: "111", label: ambulance }],
  },
  { country: "DE", numbers: [{ tel: "112", display: "112", label: eu }] },
  { country: "ES", numbers: [{ tel: "112", display: "112", label: eu }] },
  { country: "FR", numbers: [{ tel: "112", display: "112", label: eu }] },
  { country: "IT", numbers: [{ tel: "112", display: "112", label: eu }] },
  { country: "PT", numbers: [{ tel: "112", display: "112", label: eu }] },
  { country: "NL", numbers: [{ tel: "112", display: "112", label: eu }] },
  {
    country: "BR",
    numbers: [
      {
        tel: "192",
        display: "192",
        label: { en: "Ambulance (SAMU)", es: "Ambulancia (SAMU)" },
      },
      { tel: "190", display: "190", label: { en: "Police", es: "Policía" } },
    ],
  },
  {
    country: "AR",
    numbers: [{ tel: "911", display: "911", label: ambulance }],
  },
  {
    country: "CO",
    numbers: [{ tel: "123", display: "123", label: ambulance }],
  },
  {
    country: "CL",
    numbers: [
      {
        tel: "131",
        display: "131",
        label: { en: "Ambulance", es: "Ambulancia" },
      },
      {
        tel: "133",
        display: "133",
        label: { en: "Police", es: "Carabineros" },
      },
    ],
  },
];

export function emergencyFor(
  country: string | null,
): EmergencyNumber | undefined {
  return country
    ? EMERGENCY_NUMBERS.find((e) => e.country === country)
    : undefined;
}
