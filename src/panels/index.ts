import type { Train } from "../types";
import "./panels.css";

export type SpeedBand = "parked" | "slow" | "medium" | "fast";
export const SPEED_BAND_LABELS: Record<SpeedBand, string> = {
  parked: "Parked · 0 km/h",
  slow: "Slow · 1–59 km/h",
  medium: "Medium · 60–119 km/h",
  fast: "Fast · 120 km/h and above",
};

export function speedBand(speed: number): SpeedBand {
  if (speed <= 0) return "parked";
  if (speed < 60) return "slow";
  if (speed < 120) return "medium";
  return "fast";
}

export function computeStats(trains: Train[]): { total: number; moving: number; fastest: Train | null } {
  let fastest: Train | null = null;
  let moving = 0;
  for (const train of trains) {
    if (train.speed > 0) moving += 1;
    if (!fastest || train.speed > fastest.speed) fastest = train;
  }
  return { total: trains.length, moving, fastest };
}

export type TrainFilters = { movingOnly: boolean; hideStale: boolean };
export function filterTrains(trains: Train[], filters: TrainFilters): Train[] {
  return trains.filter((train) => (!filters.movingOnly || train.speed > 0) && (!filters.hideStale || !train.stale));
}

export type StatsPanelHandlers = {
  onFocusTrain: (id: string) => void;
  onFilterChange: (filters: TrainFilters) => void;
};

export function mountStatsPanel(container: HTMLElement, handlers: StatsPanelHandlers) {
  let filters: TrainFilters = { movingOnly: false, hideStale: false };
  const root = document.createElement("section");
  root.className = "train-insights";
  root.setAttribute("aria-label", "Train stats and filters");

  const heading = document.createElement("h2");
  heading.textContent = "Live train overview";
  const summary = document.createElement("p");
  summary.className = "train-insights__summary";
  const fastest = document.createElement("button");
  fastest.type = "button";
  fastest.className = "train-insights__fastest";
  fastest.hidden = true;
  fastest.addEventListener("click", () => {
    if (fastest.dataset.trainId) handlers.onFocusTrain(fastest.dataset.trainId);
  });

  const filtersSection = document.createElement("fieldset");
  filtersSection.className = "train-insights__filters";
  const legend = document.createElement("legend");
  legend.textContent = "Show trains";
  filtersSection.append(legend);
  const makeToggle = (labelText: string, key: keyof TrainFilters) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "checkbox";
    input.addEventListener("change", () => {
      filters = { ...filters, [key]: input.checked };
      handlers.onFilterChange({ ...filters });
    });
    const text = document.createElement("span");
    text.textContent = labelText;
    label.append(input, text);
    filtersSection.append(label);
  };
  makeToggle("Moving trains only", "movingOnly");
  makeToggle("Hide old positions", "hideStale");

  const colorLegend = document.createElement("div");
  colorLegend.className = "train-insights__legend";
  const legendTitle = document.createElement("h3");
  legendTitle.textContent = "Speed colours";
  colorLegend.append(legendTitle);
  for (const band of Object.keys(SPEED_BAND_LABELS) as SpeedBand[]) {
    const item = document.createElement("p");
    const swatch = document.createElement("span");
    swatch.className = `train-insights__swatch train-insights__swatch--${band}`;
    swatch.setAttribute("aria-hidden", "true");
    const text = document.createElement("span");
    text.textContent = SPEED_BAND_LABELS[band];
    item.append(swatch, text);
    colorLegend.append(item);
  }

  root.append(heading, summary, fastest, filtersSection, colorLegend);
  container.replaceChildren(root);

  return {
    update(trains: Train[]) {
      const stats = computeStats(trains);
      summary.textContent = `${stats.total} trains running, ${stats.moving} moving`;
      fastest.hidden = !stats.fastest;
      fastest.textContent = stats.fastest
        ? `Fastest right now: train ${stats.fastest.trainNumber} at ${stats.fastest.speed} km/h`
        : "";
      if (stats.fastest) fastest.dataset.trainId = stats.fastest.id;
      else delete fastest.dataset.trainId;
    },
    getFilters: () => ({ ...filters }),
  };
}
