// SHARED CONTRACT. Only the orchestrator edits this file.
// Shape verified against fixtures/locations.json (Digitraffic train-locations.geojson/latest).

/** One live train position, normalized. */
export type Train = {
  /** `${departureDate}-${trainNumber}`. Train numbers repeat across days, so use this as the key. */
  id: string;
  trainNumber: number;
  /** YYYY-MM-DD. Can be yesterday's date for a train still running after midnight. */
  departureDate: string;
  lat: number;
  lon: number;
  /** km/h. 0 means standing still (many trains sit at Helsinki station). */
  speed: number;
  /** ISO timestamp (UTC) of the last position report. */
  timestamp: string;
  /** True if the last report is older than STALE_AFTER_MS. Render dimmed. */
  stale: boolean;
  /** Degrees clockwise from north, 0-359. Computed from successive polls; undefined if unknown or standing still. */
  heading?: number;
};

/** Data layer contract. UI code must call only this, never fetch() directly. */
export type GetTrains = () => Promise<Train[]>;

/** A position report older than this is considered stale. */
export const STALE_AFTER_MS = 5 * 60 * 1000;

/** Minimum time between live API polls. */
export const POLL_INTERVAL_MS = 10_000;

/** URL the browser fetches (proxied to rata.digitraffic.fi by vite.config.ts). */
export const LOCATIONS_URL = "/api/v1/train-locations.geojson/latest";

// ---- Search feature (see SEARCH.md). Shapes below are from third-party docs; verify with `npm run fixture`. ----

/** A passenger station, from /api/v1/metadata/stations. */
export type Station = {
  /** Short code such as "HKI". Used in API URLs. */
  code: string;
  /** Display name without the Finnish " asema" suffix, e.g. "Helsinki". */
  name: string;
  lat: number;
  lon: number;
};

/** One train option between two chosen stations. */
export type Journey = {
  trainNumber: number;
  departureDate: string;
  /** Matches Train.id so the map can find the live train: `${departureDate}-${trainNumber}`. */
  trainId: string;
  /** Human label, e.g. "IC 27" or "Commuter P". */
  label: string;
  /** ISO time the train leaves the FROM station (live estimate if known, else scheduled). */
  departsAt: string;
  /** ISO time the train reaches the TO station (live estimate if known, else scheduled). */
  arrivesAt: string;
  /** Minutes late at the FROM station. 0 = on time. */
  delayMinutes: number;
  cancelled: boolean;
  /** Platform/track at the FROM station, if known. */
  track?: string;
  /** Stops where passengers can board or leave, from FROM to TO in order. Used by the detail view. */
  stops: JourneyStop[];
};

export type JourneyStop = {
  code: string;
  /** Display name; fill from the station list (fall back to the code). */
  name: string;
  lat?: number;
  lon?: number;
  /** ISO planned time (departure time, or arrival time at the last stop). */
  scheduledAt: string;
  /** ISO expected time (live estimate if known, else scheduled). */
  expectedAt: string;
  track?: string;
  /** True once the train has left or reached this stop. */
  passed: boolean;
};

export const STATIONS_URL = "/api/v1/metadata/stations";
export const journeysUrl = (from: string, to: string) =>
  `/api/v1/live-trains/station/${encodeURIComponent(from)}/${encodeURIComponent(to)}?limit=10`;

/** Do not refetch journeys more often than this (server caches about 30 s). */
export const JOURNEY_REFRESH_MS = 30_000;
