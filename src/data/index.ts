import fixture from "../../fixtures/locations.json";
import { LOCATIONS_URL, POLL_INTERVAL_MS, type Train } from "../types";
import { parseLocations } from "./normalize";
import { apiUrl } from "../config";

type TrainSource = "loading" | "live" | "offline";
let trainSource: TrainSource = "loading";
const sourceListeners = new Set<(source: TrainSource) => void>();

export function onTrainSourceChange(listener: (source: TrainSource) => void): () => void {
  sourceListeners.add(listener);
  listener(trainSource);
  return () => { sourceListeners.delete(listener); };
}

function setTrainSource(source: TrainSource): void {
  if (source === trainSource) return;
  trainSource = source;
  for (const listener of sourceListeners) listener(source);
}

const previousPositions = new Map<string, Pick<Train, "lat" | "lon">>();

/** Bearing in degrees clockwise from north, from the first point to the second. */
export function calculateHeading(
  from: Pick<Train, "lat" | "lon">,
  to: Pick<Train, "lat" | "lon">,
): number | undefined {
  if (from.lat === to.lat && from.lon === to.lon) return undefined;
  const radians = Math.PI / 180;
  const lat1 = from.lat * radians;
  const lat2 = to.lat * radians;
  const deltaLon = (to.lon - from.lon) * radians;
  const y = Math.sin(deltaLon) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

function offlineRequested(): boolean {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("offline") === "1";
}

function withOfflineMovement(): Train[] {
  return parseLocations(fixture, Date.now()).map((train) => ({
    ...train,
    // A few tens of metres keeps the demo visibly alive without moving trains out of Finland.
    lat: train.lat + (Math.random() - 0.5) * 0.0005,
    lon: train.lon + (Math.random() - 0.5) * 0.0005,
  }));
}

function addHeadings(trains: Train[]): Train[] {
  const result = trains.map((train) => {
    const previous = previousPositions.get(train.id);
    const heading = train.speed > 0 && previous ? calculateHeading(previous, train) : undefined;
    return { ...train, heading };
  });
  previousPositions.clear();
  for (const train of result) previousPositions.set(train.id, { lat: train.lat, lon: train.lon });
  return result;
}

export async function getTrains(): Promise<Train[]> {
  if (offlineRequested()) {
    setTrainSource("offline");
    return addHeadings(withOfflineMovement());
  }

  try {
    const response = await fetch(apiUrl(LOCATIONS_URL));
    if (!response.ok) throw new Error(`Train locations request failed (${response.status})`);
    const trains = addHeadings(parseLocations(await response.json()));
    setTrainSource("live");
    return trains;
  } catch {
    setTrainSource("offline");
    return addHeadings(withOfflineMovement());
  }
}

/** Poll immediately, then no faster than POLL_INTERVAL_MS. */
export function startPolling(onUpdate: (trains: Train[]) => void): () => void {
  let stopped = false;
  let inFlight = false;
  const poll = async () => {
    if (stopped || inFlight) return;
    inFlight = true;
    try {
      const trains = await getTrains();
      if (!stopped) onUpdate(trains);
    } catch {
      // Keep the polling loop alive if data retrieval or a consumer callback fails.
    } finally {
      inFlight = false;
    }
  };
  void poll();
  const timer = setInterval(() => void poll(), POLL_INTERVAL_MS);
  return () => {
    stopped = true;
    clearInterval(timer);
  };
}
