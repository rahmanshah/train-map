import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Station, Train } from "../types";

const MOVE_MS = 1_000;
const COLORS = { parked: "#737b82", slow: "#0072b2", medium: "#e69f00", fast: "#009e73" };
type Position = [number, number];
type TrainMarker = { layer: L.CircleMarker; frame?: number; position: Position };

let map: L.Map | undefined;
const trains = new Map<string, TrainMarker>();
const searchLayers = L.layerGroup();

/** Return the color used for the four speed bands. */
export function speedColor(speed: number): string {
  if (speed <= 0) return COLORS.parked;
  if (speed < 60) return COLORS.slow;
  if (speed < 120) return COLORS.medium;
  return COLORS.fast;
}

/** Linear interpolation between two Leaflet [lat, lon] points. */
export function interpolatePosition(from: Position, to: Position, progress: number): Position {
  const t = Math.max(0, Math.min(1, progress));
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
}

export function createMap(container: HTMLElement): L.Map {
  if (map) map.remove();
  map = L.map(container, { zoomControl: true }).setView([64.5, 26], 5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  searchLayers.addTo(map);
  trains.clear();
  return map;
}

function popupContent(train: Train): HTMLElement {
  const root = document.createElement("div");
  const rows: [string, string][] = [
    ["Train", String(train.trainNumber)],
    ["Speed", `${Math.round(train.speed)} km/h`],
    ["Last update", Number.isNaN(Date.parse(train.timestamp)) ? train.timestamp : new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Helsinki", dateStyle: "medium", timeStyle: "short",
    }).format(new Date(train.timestamp))],
  ];
  if (train.heading !== undefined) rows.push(["Heading", `${Math.round(train.heading)}°`]);
  for (const [label, value] of rows) {
    const line = document.createElement("div");
    line.textContent = `${label}: ${value}`;
    root.append(line);
  }
  return root;
}

function styleMarker(marker: L.CircleMarker, train: Train): void {
  const color = speedColor(train.speed);
  marker.setStyle({ color, fillColor: color, fillOpacity: train.stale ? 0.22 : 0.9, opacity: train.stale ? 0.4 : 1 });
}

function animate(entry: TrainMarker, target: Position): void {
  if (entry.frame !== undefined) cancelAnimationFrame(entry.frame);
  const from = entry.position;
  const started = performance.now();
  const tick = (now: number) => {
    const progress = Math.min(1, (now - started) / MOVE_MS);
    const position = interpolatePosition(from, target, progress);
    entry.layer.setLatLng(position);
    if (progress < 1) entry.frame = requestAnimationFrame(tick);
    else {
      entry.position = target;
      entry.frame = undefined;
    }
  };
  entry.frame = requestAnimationFrame(tick);
}

export function renderTrains(items: Train[]): void {
  if (!map) throw new Error("Call createMap() before renderTrains().");
  const liveIds = new Set(items.map((train) => train.id));
  for (const [id, entry] of trains) {
    if (!liveIds.has(id)) {
      if (entry.frame !== undefined) cancelAnimationFrame(entry.frame);
      entry.layer.remove();
      trains.delete(id);
    }
  }

  for (const train of items) {
    const position: Position = [train.lat, train.lon];
    let entry = trains.get(train.id);
    if (!entry) {
      const marker = L.circleMarker(position, { radius: 4, weight: 1, color: COLORS.parked, fillColor: COLORS.parked, fillOpacity: 0.9 })
        .bindPopup(popupContent(train), { className: "train-popup" })
        .addTo(map);
      entry = { layer: marker, position };
      trains.set(train.id, entry);
    } else if (entry.position[0] !== position[0] || entry.position[1] !== position[1]) {
      animate(entry, position);
    }
    styleMarker(entry.layer, train);
    entry.layer.setPopupContent(popupContent(train));
  }
}

function stationMarker(station: Station, label: string): L.CircleMarker {
  const marker = L.circleMarker([station.lat, station.lon], { radius: 7, color: "#172b4d", weight: 2, fillColor: "#fff", fillOpacity: 1 });
  marker.bindTooltip(label, { permanent: true, direction: "top", offset: [0, -6] });
  return marker;
}

export function focusStation(station: Station): void {
  if (!map) return;
  searchLayers.clearLayers();
  stationMarker(station, station.name).addTo(searchLayers);
  map.flyTo([station.lat, station.lon], 10);
}

export function showRoute(from: Station, to: Station): void {
  if (!map) return;
  searchLayers.clearLayers();
  stationMarker(from, `A · ${from.name}`).addTo(searchLayers);
  stationMarker(to, `B · ${to.name}`).addTo(searchLayers);
  L.polyline([[from.lat, from.lon], [to.lat, to.lon]], { color: "#3b5ccc", weight: 3, dashArray: "7 8", opacity: 0.85 }).addTo(searchLayers);
  map.fitBounds([[from.lat, from.lon], [to.lat, to.lon]], { padding: [48, 48], maxZoom: 9 });
}

export function focusTrain(id: string): boolean {
  const entry = trains.get(id);
  if (!map || !entry) return false;
  map.flyTo(entry.position, Math.max(map.getZoom(), 9));
  entry.layer.openPopup();
  return true;
}

export function focusPoint(lat: number, lon: number): void {
  map?.flyTo([lat, lon], Math.max(map.getZoom(), 10));
}

export function clearRoute(): void {
  searchLayers.clearLayers();
}

