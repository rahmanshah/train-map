import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseLocations } from "../src/data/normalize";
import { STALE_AFTER_MS } from "../src/types";

const fixture = JSON.parse(readFileSync("fixtures/locations.json", "utf8"));

// Use the newest report in the fixture as "now", so these tests pass
// no matter when the fixture was captured (npm run fixture replaces it).
const newest = Math.max(...fixture.features.map((f: any) => Date.parse(f.properties.timestamp)));
const NOW = newest + 1000;

describe("parseLocations (real fixture)", () => {
  const trains = parseLocations(fixture, NOW);

  it("keeps every feature", () => {
    expect(trains.length).toBe(fixture.features.length);
  });

  it("uses lat/lon in the right order (Finland: lat 59-70, lon 19-32)", () => {
    for (const t of trains) {
      expect(t.lat).toBeGreaterThan(59);
      expect(t.lat).toBeLessThan(70);
      expect(t.lon).toBeGreaterThan(19);
      expect(t.lon).toBeLessThan(32);
    }
  });

  it("builds unique ids from departure date and train number", () => {
    expect(new Set(trains.map((t) => t.id)).size).toBe(trains.length);
    for (const t of trains) expect(t.id).toBe(`${t.departureDate}-${t.trainNumber}`);
  });

  it("flags stale reports exactly by the age threshold", () => {
    for (const t of trains) {
      const age = NOW - Date.parse(t.timestamp);
      expect(t.stale).toBe(age > STALE_AFTER_MS);
    }
    expect(trains.some((t) => !t.stale)).toBe(true);
  });

  it("survives junk input", () => {
    expect(parseLocations(null)).toEqual([]);
    expect(parseLocations({ features: [{}] })).toEqual([]);
  });
});
