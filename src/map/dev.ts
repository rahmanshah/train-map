import fixture from "../../fixtures/locations.json";
import { parseLocations } from "../data/normalize";
import { createMap, renderTrains } from "./index";

const trains = parseLocations(fixture);
createMap(document.querySelector<HTMLElement>("#map")!);
renderTrains(trains);
document.querySelector<HTMLElement>("#count")!.textContent = `${trains.length} fixture trains · click a dot for details`;
