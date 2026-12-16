import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseLocations } from "../src/data/normalize";

const fixture = JSON.parse(readFileSync("fixtures/locations.json", "utf8"));
// Fixture was captured at about 12:15:30Z on 2026-12-16.
const NOW = Date.parse("2026-12-16T12:16:00Z");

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

  it("has unique ids, including trains from yesterday's departure date", () => {
    expect(new Set(trains.map((t) => t.id)).size).toBe(trains.length);
    expect(trains.find((t) => t.trainNumber === 7185)?.departureDate).toBe("2026-12-15");
  });

  it("flags stale reports and keeps fresh ones", () => {
    expect(trains.find((t) => t.trainNumber === 94)?.stale).toBe(true); // reported 12:01
    expect(trains.find((t) => t.trainNumber === 3)?.stale).toBe(false); // reported 12:15:28
  });

  it("survives junk input", () => {
    expect(parseLocations(null)).toEqual([]);
    expect(parseLocations({ features: [{}] })).toEqual([]);
  });
});
