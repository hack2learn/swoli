export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * The "use my location" button (#use-location, with its status line #location-status): opens the nearest of
 * the cities listed in `data-cities`, or says how far away it is.
 */
export function initNearestCity(): void {
  const button = document.getElementById("use-location");
  const status = document.getElementById("location-status");
  if (!button || !status) return;

  button.addEventListener("click", () => {
    const cities = JSON.parse(button.getAttribute("data-cities") ?? "[]") as {
      name: string;
      lat: number;
      lng: number;
      href: string;
    }[];
    if (!navigator.geolocation) {
      status.textContent = button.getAttribute("data-fail");
      return;
    }
    status.textContent = button.getAttribute("data-locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        let nearest:
          | { name: string; lat: number; lng: number; href: string; km: number }
          | undefined;
        for (const city of cities) {
          const km = distanceKm(latitude, longitude, city.lat, city.lng);
          if (!nearest || km < nearest.km) nearest = { ...city, km };
        }
        if (!nearest) {
          status.textContent = button.getAttribute("data-none");
          return;
        }
        if (nearest.km <= 300) {
          window.location.assign(nearest.href);
          return;
        }
        status.textContent = (button.getAttribute("data-near") ?? "")
          .replace("{city}", nearest.name)
          .replace("{distance}", `${Math.round(nearest.km)} km`);
      },
      () => {
        status.textContent = button.getAttribute("data-fail");
      },
      { maximumAge: 600000, timeout: 10000 },
    );
  });
}
