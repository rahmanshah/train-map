import { STALE_AFTER_MS, type Train } from "../types";

/**
 * Turn the Digitraffic GeoJSON FeatureCollection into Train[].
 * GOTCHA: GeoJSON coordinates are [longitude, latitude]. Leaflet wants [lat, lon].
 */
export function parseLocations(fc: any, now: number = Date.now()): Train[] {
  const features: any[] = Array.isArray(fc?.features) ? fc.features : [];
  const trains: Train[] = [];
  for (const f of features) {
    const coords = f?.geometry?.coordinates;
    const p = f?.properties;
    if (f?.geometry?.type !== "Point" || !Array.isArray(coords) || !p) continue;
    const [lon, lat] = coords;
    if (typeof lat !== "number" || typeof lon !== "number") continue;
    const ts = Date.parse(p.timestamp);
    trains.push({
      id: `${p.departureDate}-${p.trainNumber}`,
      trainNumber: p.trainNumber,
      departureDate: p.departureDate,
      lat,
      lon,
      speed: typeof p.speed === "number" ? p.speed : 0,
      timestamp: p.timestamp,
      stale: Number.isNaN(ts) ? true : now - ts > STALE_AFTER_MS,
    });
  }
  return trains;
}
