import "leaflet/dist/leaflet.css";
import "./global.css";
import { startPolling } from "./data";
import { clearRoute, createMap, focusPoint, focusStation, focusTrain, renderTrains, showRoute } from "./map";
import { filterTrains, mountStatsPanel, type TrainFilters } from "./panels";
import { mountSearchPanel } from "./search";
import type { Journey, Station, Train } from "./types";

const mapElement = document.querySelector<HTMLElement>("#map");
const searchElement = document.querySelector<HTMLElement>("#search-panel");
const statsElement = document.querySelector<HTMLElement>("#stats-panel");

if (!mapElement || !searchElement || !statsElement) {
  throw new Error("Train map page is missing a required container.");
}

createMap(mapElement);

let latestTrains: Train[] = [];
let filters: TrainFilters = { movingOnly: false, hideStale: false };

const stats = mountStatsPanel(statsElement, {
  onFocusTrain: (id) => { focusTrain(id); },
  onFilterChange: (next) => {
    filters = next;
    renderTrains(filterTrains(latestTrains, filters));
  },
});

mountSearchPanel(searchElement, {
  onStationPicked: (station: Station) => focusStation(station),
  onJourneyPicked: (journey: Journey, from: Station, to: Station) => {
    showRoute(from, to);
    focusTrain(journey.trainId);
  },
  onReset: () => clearRoute(),
  focusPoint,
  showRoute,
  clearRoute,
});

function update(trains: Train[]): void {
  latestTrains = trains;
  stats.update(trains);
  renderTrains(filterTrains(trains, filters));
}

// Polling emits the first result immediately, then at POLL_INTERVAL_MS cadence.
startPolling(update);

