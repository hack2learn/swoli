import { GeocodeCommand, GeoPlacesClient } from "@aws-sdk/client-geo-places";
import type { Locale } from "../i18n/index.ts";
import { roundCoordinate } from "./meeting-query.ts";

export interface Place {
  label: string;
  lat: number;
  lng: number;
}

let client: GeoPlacesClient | undefined;

/**
 * Turns "Berlin" or "10001" into a point using Amazon Location, from the server, so what people search for
 * is not sent to a third party. The text is never stored or logged; the point is rounded to about 1 km.
 */
export async function geocodePlace(
  text: string,
  locale: Locale,
): Promise<Place | null> {
  const query = text.trim().slice(0, 100);
  if (!query) return null;

  client ??= new GeoPlacesClient({
    region: process.env.AWS_REGION ?? "us-east-1",
  });
  try {
    const result = await client.send(
      new GeocodeCommand({
        QueryText: query,
        MaxResults: 1,
        Language: locale,
        IntendedUse: "SingleUse",
      }),
    );
    const item = result.ResultItems?.[0];
    const [lng, lat] = item?.Position ?? [];
    if (lat == null || lng == null) return null;
    return {
      label: item?.Address?.Label ?? item?.Title ?? query,
      lat: roundCoordinate(lat),
      lng: roundCoordinate(lng),
    };
  } catch (error) {
    console.error(
      "Place search failed",
      error instanceof Error ? error.name : "unknown",
    );
    return null;
  }
}
