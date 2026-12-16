// Refresh fixtures from the live API.  Run: npm run fixture
// Node's fetch sends Accept-Encoding: gzip automatically, which Digitraffic requires.
import { writeFileSync } from "node:fs";

const base = "https://rata.digitraffic.fi/api/v1";
const headers = { "Digitraffic-User": "shah-hackathon-train-map" };

async function save(path, file) {
  const res = await fetch(base + path, { headers });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const data = await res.json();
  writeFileSync(file, JSON.stringify(data));
  const n = Array.isArray(data) ? data.length : data.features?.length;
  console.log(`Saved ${file} (${n} items)`);
  return data;
}

await save("/train-locations.geojson/latest", "fixtures/locations.json");
const stations = await save("/metadata/stations", "fixtures/stations.json");
await save("/live-trains/station/HKI/TPE?limit=10", "fixtures/journeys-HKI-TPE.json");

// Quick look at the real field names, to compare with src/types.ts
console.log("Station sample:", JSON.stringify(stations.find((s) => s.stationShortCode === "TPE")));
