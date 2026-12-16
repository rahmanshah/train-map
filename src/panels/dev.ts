import fixture from "../../fixtures/locations.json";
import { parseLocations } from "../data/normalize";
import { mountStatsPanel } from "./index";

const panel = document.querySelector<HTMLElement>("#panel");
if (!panel) throw new Error("Missing panel mount point");
const instance = mountStatsPanel(panel, {
  onFocusTrain: (id) => window.alert(`Would focus train ${id}`),
  onFilterChange: (filters) => console.log("Filters", filters),
});
instance.update(parseLocations(fixture));
