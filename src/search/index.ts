import type { Journey, Station } from "../types";
import { loadJourneys, loadStations, matchStations, formatTrainTime } from "./data";
import { onTrainSourceChange } from "../data";
import "./search.css";

export type SearchHandlers = {
  onStationPicked(station: Station): void;
  onJourneyPicked(journey: Journey, from: Station, to: Station): void;
  onReset(): void;
  focusPoint?(lat: number, lon: number): void;
  showRoute?(from: Station, to: Station): void;
  clearRoute?(): void;
};
export function mountSearchPanel(container: HTMLElement, handlers: SearchHandlers): void {
  let stations: Station[]=[]; let from: Station|undefined, to: Station|undefined;
  let step=1, query="", journeys: Journey[]=[]; let loading=false, error="", selected: Journey|undefined;
  let activeIndex=0, live = false, offline = false;
  container.classList.add("search-panel");
  const render=() => {
    const progress=[1,2,3].map(n=>`<button class="step ${n===step?"current":""}" data-step="${n}" aria-current="${n===step?"step":"false"}"><span>${n<step?"✓":n}</span><b>${n===1&&from?escape(from.name):n===2&&to?escape(to.name):n===3?"Train":"Step " + n}</b></button>`).join("");
    const card=from&&to?`<div class="route-card"><button data-edit="1"><i>●</i> From <b>${escape(from.name)}</b></button><button data-edit="2"><i>◆</i> To <b>${escape(to.name)}</b></button><button class="swap" data-swap aria-label="Swap direction">⇄</button></div>`:"";
    let body="";
    if(step<3) {
      const heading=step===1?"Where are you leaving from?":"Where are you going?";
      const found=matchStations(stations,query,step===2?from?.code:undefined);
      body=`<h2>${heading}</h2><label class="sr-only" for="station-query">Search stations</label><input id="station-query" role="combobox" aria-autocomplete="list" aria-expanded="${!!query}" aria-controls="station-options" aria-activedescendant="option-${activeIndex}" placeholder="Start typing a station, e.g. Helsinki" value="${escape(query)}" autocomplete="off" />`+
        `<div class="chips">${["HKI","TPE","TKU","OL","ROI"].map(code=>stations.find(s=>s.code===code)).filter((s):s is Station=>!!s).map(s=>`<button data-code="${s.code}">${escape(s.name)}</button>`).join("")}</div>`+
        `<div id="station-options" role="listbox">${query?found.map((s,i)=>`<button id="option-${i}" role="option" aria-selected="${i===activeIndex}" data-code="${s.code}" class="suggestion">${escape(s.name)} <small>${s.code}</small></button>`).join("")||`<p class="muted">No station found. Check the spelling or try a nearby town.</p>`:""}</div>`;
    } else if(selected) {
      body=`<button class="back" data-back>‹ Back to trains</button><div class="detail-heading"><div><strong>${escape(selected.label)}</strong><span>${escape(from!.name)} → ${escape(to!.name)}</span></div>${badge(selected)}</div><ol class="timeline">${selected.stops.map((s,i)=>`<li class="${s.passed?"passed":""} ${i===0||i===selected!.stops.length-1?"endpoint":""}"><button data-stop="${i}"><span class="stop-dot"></span><span class="stop-name">${escape(s.name)}${s.track?` <small>Track ${escape(s.track)}</small>`:""}</span><time>${selected!.delayMinutes&&i===0?`<del>${formatTrainTime(s.scheduledAt)}</del> <b class="late">${formatTrainTime(s.expectedAt)}</b>`:formatTrainTime(s.expectedAt)}</time></button></li>`).join("")}</ol>`;
    } else {
      const heading=`${escape(from!.name)} → ${escape(to!.name)} · next trains`;
      body=`<h2>Choose your train</h2><p class="route-title">${heading}</p>`+
        (loading?`<p class="state"><span class="spinner"></span>Looking for trains…</p>`:error?`<div class="state error">Couldn't reach the train service. Check your connection.<button data-retry>Try again</button></div>`:journeys.length?`<div class="journeys">${journeys.slice(0,8).map(j=>`<button class="journey" data-journey="${journeys.indexOf(j)}"><span class="times">${formatTrainTime(j.departsAt)} → ${formatTrainTime(j.arrivesAt)}</span><b>${escape(j.label)}</b><span class="track">${j.track?`Track ${escape(j.track)}`:""}</span>${badge(j)}<small>${Date.parse(j.departsAt)>Date.now()?`in ${Math.max(1,Math.round((Date.parse(j.departsAt)-Date.now())/60000))} min`:"On its way"}</small></button>`).join("")}</div>`:`<div class="state">No direct trains between ${escape(from!.name)} and ${escape(to!.name)} in the next 24 hours.<div><button data-edit="2">Change destination</button><button data-swap>Swap direction</button></div></div>`);
    }
    container.innerHTML=`<header class="search-head"><div class="eyebrow">FINLAND RAIL</div><div class="head-row"><h1>Find my train</h1><button class="reset" data-reset>Start over</button></div><div class="progress">${progress}</div><p class="step-count">Step ${step} of 3</p><p style="font-size: 0.8rem; color: #445963">Source: Fintraffic / digitraffic.fi, license CC 4.0 BY</p>${offline?'<p role="status">Live positions are unavailable. Showing saved demo positions. We’ll retry automatically.</p>':""}</header>${card}<section class="search-body">${body}</section>`;
    const input=container.querySelector<HTMLInputElement>("#station-query"); if(input && !currentFocus) { input.focus(); currentFocus=true; }
  };
  let currentFocus=false;
  const fetchResults=async()=>{if(!from||!to)return; loading=true;error="";render();try{journeys=await loadJourneys(from,to,stations);error="";}catch{journeys=[];error="service";}finally{loading=false;step=3;render();}};
  const choose=(station:Station)=>{currentFocus=false;query="";activeIndex=0;if(step===1){from=station;handlers.onStationPicked(station);step=2;}else{to=station;step=3;handlers.onStationPicked(station);handlers.showRoute?.(from!,to);void fetchResults();}render();};
  container.addEventListener("input",e=>{const target=e.target as HTMLInputElement;if(target.id==="station-query"){query=target.value;activeIndex=0;currentFocus=true;render();const i=container.querySelector<HTMLInputElement>("#station-query");i?.focus();i?.setSelectionRange(query.length,query.length);}});
  container.addEventListener("keydown",e=>{const t=e.target as HTMLInputElement;if(t.id!=="station-query")return;const found=matchStations(stations,query,step===2?from?.code:undefined);if(e.key==="ArrowDown"){e.preventDefault();activeIndex=Math.min(activeIndex+1,found.length-1);render();container.querySelector<HTMLInputElement>("#station-query")?.focus();}else if(e.key==="ArrowUp"){e.preventDefault();activeIndex=Math.max(0,activeIndex-1);render();container.querySelector<HTMLInputElement>("#station-query")?.focus();}else if(e.key==="Enter"&&found[activeIndex]){e.preventDefault();choose(found[activeIndex]);}else if(e.key==="Escape"){query="";render();}});
  container.addEventListener("click",e=>{const target=(e.target as HTMLElement).closest<HTMLElement>("button");if(!target)return;
    if(target.dataset.code){const s=stations.find(x=>x.code===target.dataset.code);if(s)choose(s);}
    else if(target.dataset.step){const n=Number(target.dataset.step);if(n===1||n===2){step=n;query="";currentFocus=false;render();}else if(from&&to){step=3;selected=undefined;void fetchResults();}}
    else if(target.dataset.edit){step=Number(target.dataset.edit);query="";selected=undefined;currentFocus=false;render();}
    else if(target.hasAttribute("data-swap")&&from&&to){[from,to]=[to,from];handlers.onStationPicked(from);handlers.showRoute?.(from,to);selected=undefined;void fetchResults();}
    else if(target.dataset.journey&&from&&to){selected=journeys[Number(target.dataset.journey)];step=3;if(selected){handlers.onJourneyPicked(selected,from,to);live=Date.now()>=Date.parse(selected.departsAt);render();}}
    else if(target.hasAttribute("data-back")){selected=undefined;render();}
    else if(target.dataset.stop&&selected){const stop=selected.stops[Number(target.dataset.stop)];if(stop?.lat!==undefined&&stop.lon!==undefined)handlers.focusPoint?.(stop.lat,stop.lon);}
    else if(target.hasAttribute("data-retry"))void fetchResults();
    else if(target.hasAttribute("data-reset")){from=undefined;to=undefined;selected=undefined;journeys=[];step=1;query="";error="";currentFocus=false;handlers.onReset();handlers.clearRoute?.();render();}
  });
  void loadStations().then(list=>{stations=list;render();});
  render();
  onTrainSourceChange(source => { const next = source === "offline"; if (next !== offline) { offline = next; render(); } });
}
function badge(j:Journey):string {return j.cancelled?`<span class="badge cancelled">Cancelled</span>`:j.delayMinutes>0?`<span class="badge late">+${j.delayMinutes} min</span>`:`<span class="badge on-time">● On time</span>`;}
function escape(s:string):string{return s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));}
