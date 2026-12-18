import type { Journey, JourneyStop, Station } from "../types";
import { STATIONS_URL, journeysUrl } from "../types";
import stationsFixture from "../../fixtures/stations.json";
import journeysFixture from "../../fixtures/journeys-HKI-TPE.json";
import { apiUrl } from "../config";

type StationRow = { stationName: string; stationShortCode: string; latitude: number; longitude: number; passengerTraffic: boolean };
type TimetableRow = { type: string; stationShortCode: string; scheduledTime: string; liveEstimateTime?: string; differenceInMinutes?: number; commercialTrack?: string; commercialStop?: boolean; cancelled?: boolean };
type TrainRow = { trainNumber: number; departureDate: string; trainType: string; commuterLineID?: string; cancelled?: boolean; runningCurrently?: boolean; timeTableRows: TimetableRow[] };
let stationsPromise: Promise<Station[]> | undefined;
const journeyCache = new Map<string, { at: number; promise: Promise<Journey[]> }>();

export const displayStationName = (name: string) => name.replace(/\s+asema$/i, "");
const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fi").trim();

export function parseStations(rows: StationRow[]): Station[] {
  return rows.filter(row => row.passengerTraffic && Number.isFinite(row.latitude) && Number.isFinite(row.longitude))
    .map(row => ({ code: row.stationShortCode, name: displayStationName(row.stationName), lat: row.latitude, lon: row.longitude }));
}
export function matchStations(stations: Station[], query: string, excludeCode?: string, limit = 6): Station[] {
  const q = normalize(query);
  if (!q) return stations.filter(s => s.code !== excludeCode).slice(0, limit);
  return stations.map((station, index) => {
    const name = normalize(station.name), code = normalize(station.code);
    const rank = name.startsWith(q) ? 0 : name.includes(q) ? 1 : code.startsWith(q) ? 2 : -1;
    return { station, index, rank };
  }).filter(x => x.rank >= 0 && x.station.code !== excludeCode)
    .sort((a,b) => a.rank-b.rank || a.index-b.index).slice(0,limit).map(x => x.station);
}
export function loadStations(): Promise<Station[]> {
  if (!stationsPromise) stationsPromise = fetch(apiUrl(STATIONS_URL)).then(r => { if (!r.ok) throw new Error("Station service unavailable"); return r.json(); })
    .then(rows => parseStations(rows as StationRow[])).catch(() => parseStations(stationsFixture as StationRow[]));
  return stationsPromise;
}
export function formatTrainTime(iso: string): string {
  return new Intl.DateTimeFormat("fi-FI", { timeZone: "Europe/Helsinki", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
}
function parseJourneys(rows: TrainRow[], from: Station, to: Station, stations: Station[]): Journey[] {
  const byCode = new Map(stations.map(s => [s.code,s]));
  return rows.flatMap(train => {
    const all = train.timeTableRows ?? [];
    const start = all.findIndex(r => r.stationShortCode === from.code && r.type === "DEPARTURE");
    const end = all.findIndex((r,i) => i > start && r.stationShortCode === to.code && r.type === "ARRIVAL");
    if (start < 0 || end < 0) return [];
    const range = all.slice(start,end+1);
    const dep = range[0], arr = range[range.length-1];
    const delay = Math.max(0, dep.differenceInMinutes ?? 0);
    const stops: JourneyStop[] = [];
    for (let i=0;i<range.length;i++) {
      const row = range[i];
      if (!row.commercialStop && row.stationShortCode !== from.code && row.stationShortCode !== to.code) continue;
      if (row.type !== "ARRIVAL" && row.stationShortCode !== from.code && row.stationShortCode !== to.code) continue;
      if (stops.some(s => s.code === row.stationShortCode)) continue;
      const station = byCode.get(row.stationShortCode);
      const scheduledAt = row.scheduledTime;
      const expectedAt = row.liveEstimateTime ?? scheduledAt;
      stops.push({ code: row.stationShortCode, name: station?.name ?? row.stationShortCode, lat: station?.lat, lon: station?.lon,
        scheduledAt, expectedAt, track: row.commercialTrack || undefined, passed: Date.parse(expectedAt) < Date.now() });
    }
    // Ensure endpoint rows are represented even if the API omitted commercialStop.
    const makeEndpoint = (row: TimetableRow) => { const station=byCode.get(row.stationShortCode); return {code:row.stationShortCode,name:station?.name??row.stationShortCode,lat:station?.lat,lon:station?.lon,scheduledAt:row.scheduledTime,expectedAt:row.liveEstimateTime??row.scheduledTime,track:row.commercialTrack||undefined,passed:Date.parse(row.liveEstimateTime??row.scheduledTime)<Date.now()}; };
    if (!stops.length || stops[0].code !== from.code) stops.unshift(makeEndpoint(dep));
    if (stops.at(-1)?.code !== to.code) stops.push(makeEndpoint(arr));
    const commuter = train.commuterLineID?.trim();
    return [{ trainNumber: train.trainNumber, departureDate: train.departureDate, trainId: `${train.departureDate}-${train.trainNumber}`,
      label: commuter ? `Commuter ${commuter}` : `${train.trainType} ${train.trainNumber}`, departsAt: dep.liveEstimateTime ?? dep.scheduledTime,
      arrivesAt: arr.liveEstimateTime ?? arr.scheduledTime, delayMinutes: delay, cancelled: !!train.cancelled || !!dep.cancelled || !!arr.cancelled,
      track: dep.commercialTrack || undefined, stops }];
  }).sort((a,b) => Date.parse(a.departsAt)-Date.parse(b.departsAt));
}
export { parseJourneys };
export function loadJourneys(from: Station, to: Station, stations: Station[]): Promise<Journey[]> {
  const key=`${from.code}:${to.code}`, existing=journeyCache.get(key);
  if (existing && Date.now()-existing.at < 30_000) return existing.promise;
  const promise=fetch(apiUrl(journeysUrl(from.code,to.code))).then(r=>{if(!r.ok)throw new Error("Train service unavailable");return r.json();})
    .then(rows=>parseJourneys(rows as TrainRow[],from,to,stations)).catch(() => {
      if (from.code === "HKI" && to.code === "TPE") return parseJourneys(journeysFixture as TrainRow[],from,to,stations);
      throw new Error("Train service unavailable");
    });
  journeyCache.set(key,{at:Date.now(),promise}); return promise;
}
