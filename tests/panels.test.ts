import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { parseLocations } from "../src/data/normalize";
import { computeStats, filterTrains, speedBand } from "../src/panels";

const fixture = JSON.parse(readFileSync("fixtures/locations.json", "utf8"));
const trains = parseLocations(fixture, Date.parse("2026-12-16T12:16:00Z"));

describe("insights pure functions", () => {
  it("computes fixture counts and selects its fastest train", () => {
    const stats = computeStats(trains);
    expect(stats.total).toBe(fixture.features.length);
    expect(stats.moving).toBe(trains.filter((train) => train.speed > 0).length);
    expect(stats.fastest?.speed).toBe(Math.max(...trains.map((train) => train.speed)));
    expect(stats.fastest?.speed).toBeGreaterThan(0);
    expect(stats.fastest).toEqual(trains.find((train) => train.speed === stats.fastest?.speed));
  });

  it("returns null for an empty list", () => {
    expect(computeStats([])).toEqual({ total: 0, moving: 0, fastest: null });
  });

  it("filters moving and stale trains independently", () => {
    const result = filterTrains(trains, { movingOnly: true, hideStale: true });
    expect(result.every((train) => train.speed > 0 && !train.stale)).toBe(true);
    expect(result.length).toBe(trains.filter((train) => train.speed > 0 && !train.stale).length);
    expect(filterTrains(trains, { movingOnly: false, hideStale: false })).toEqual(trains);
  });

  it("uses the shared speed thresholds", () => {
    expect([0, 1, 59, 60, 119, 120].map(speedBand)).toEqual([
      "parked", "slow", "slow", "medium", "medium", "fast",
    ]);
  });
});
