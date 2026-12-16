import { afterEach, describe, expect, it, vi } from "vitest";
import fixture from "../fixtures/locations.json";
import { LOCATIONS_URL, POLL_INTERVAL_MS } from "../src/types";
import { calculateHeading, getTrains, startPolling } from "../src/data";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("train data", () => {
  it("calculates bearings clockwise from north", () => {
    expect(calculateHeading({ lat: 60, lon: 24 }, { lat: 61, lon: 24 })).toBeCloseTo(0);
    expect(calculateHeading({ lat: 60, lon: 24 }, { lat: 60, lon: 25 })).toBeCloseTo(90, 0);
    expect(calculateHeading({ lat: 60, lon: 24 }, { lat: 59, lon: 24 })).toBeCloseTo(180);
    expect(calculateHeading({ lat: 60, lon: 24 }, { lat: 60, lon: 24 })).toBeUndefined();
  });

  it("falls back to moving fixture data when fetch fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const trains = await getTrains();
    expect(trains).toHaveLength(fixture.features.length);
    expect(trains[0].lat).not.toBe(fixture.features[0].geometry.coordinates[1]);
  });

  it("does not overlap requests and stops polling", async () => {
    vi.useFakeTimers();
    let resolveRequest!: (response: Response) => void;
    const fetchMock = vi.fn(() => new Promise<Response>((resolve) => { resolveRequest = resolve; }));
    vi.stubGlobal("fetch", fetchMock);
    const updates = vi.fn();
    const stop = startPolling(updates);

    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveRequest({ ok: true, json: async () => fixture } as Response);
    await vi.waitFor(() => expect(updates).toHaveBeenCalledTimes(1));
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledWith(LOCATIONS_URL);
    stop();
    resolveRequest({ ok: true, json: async () => fixture } as Response);
    await vi.advanceTimersByTimeAsync(POLL_INTERVAL_MS * 2);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
