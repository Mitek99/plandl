import { resolvePlan } from "@plandl/core";
import { orientSource, parsePlan } from "@plandl/parser";
import { renderSvg } from "@plandl/renderer";
import { gridPreference, setGridPreference } from "./grid-preference.js";
import { syncStoreyPicker } from "./storey-picker.js";

// Renders every <figure class="plandl-view" data-source="..."> on the page in the browser,
// with "Grid lines" and "Clearances" checkboxes. Each kind stays in sync across the page; the grid choice is remembered.
// "Rotate" (a quarter turn clockwise) and "Mirror" (left to right) turn a plan to suit a site; like the storey select of
// a plan with storeys, they apply to their own figure only. They turn the source (orientSource), not the picture, so the
// wall named _TOP is always the one drawn at the top. Under a tutorial step, the Source tab shows the turned source too.

const views = [...document.querySelectorAll<HTMLElement>(".plandl-view[data-source]")];
const toggles = views
  .map((view) => view.querySelector<HTMLInputElement>(".plandl-grid-toggle"))
  .filter((toggle): toggle is HTMLInputElement => toggle !== null);

const clearanceToggles = views
  .map((view) => view.querySelector<HTMLInputElement>(".plandl-clearance-toggle"))
  .filter((toggle): toggle is HTMLInputElement => toggle !== null);

let showGrid = gridPreference();
let showClearances = false;
const orientations = views.map(() => ({ rotate: 0, mirror: false }));

function render(view: HTMLElement, index: number, grid: boolean): void {
  const canvas = view.querySelector<HTMLElement>(".plandl-view-canvas");
  if (!canvas) return;
  const { rotate, mirror } = orientations[index]!;
  const source = orientSource(view.dataset.source ?? "", rotate / 90, mirror);
  showStepSource(view, source, rotate !== 0 || mirror);
  const parsed = parsePlan(source);
  const plan = resolvePlan(parsed.document, parsed.diagnostics);
  const errors = plan.diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  if (errors.length > 0) {
    const message = document.createElement("p");
    message.className = "plandl-view-error";
    message.textContent = errors
      .map((diagnostic) => `${diagnostic.location ? `${diagnostic.location.line}:${diagnostic.location.column} ` : ""}${diagnostic.code} ${diagnostic.message}`)
      .join("\n");
    canvas.replaceChildren(message);
    return;
  }
  const select = view.querySelector<HTMLSelectElement>(".plandl-storey-select");
  const control = select?.closest<HTMLElement>(".plandl-storey-label");
  const storey = select && control ? syncStoreyPicker(select, control, plan) : undefined;
  canvas.innerHTML = renderSvg(plan, { grid, clearances: showClearances, storey, keepGridSpace: true });
  // Several plans share a page: give each SVG title a unique id and the figure's description.
  const svg = canvas.querySelector("svg");
  const title = svg?.querySelector("title");
  if (svg && title) {
    title.id = `plandl-view-title-${index}`;
    title.textContent = view.dataset.alt || "PlanDL floor plan";
    svg.setAttribute("aria-labelledby", title.id);
  }
}

/**
 * A tutorial step (plandl-step) puts tabs after its figure. While the plan is turned, its Source tab shows the turned
 * source and a note says the other tabs still describe the plan as written.
 */
function showStepSource(view: HTMLElement, source: string, turned: boolean): void {
  const tabs = view.nextElementSibling;
  if (!tabs?.classList.contains("plandl-step-views")) return;
  const button = [...tabs.querySelectorAll<HTMLElement>("[role=tab]")].find((tab) => tab.textContent?.trim() === "Source");
  const panelId = button?.getAttribute("aria-controls");
  const code = panelId ? document.getElementById(panelId)?.querySelector<HTMLElement>("pre code") : undefined;
  if (code) {
    code.dataset.written ??= code.textContent ?? "";
    code.textContent = turned ? source : code.dataset.written;
  }
  let note = tabs.querySelector<HTMLElement>(".plandl-turned-note");
  if (turned && !note) {
    note = document.createElement("p");
    note.className = "plandl-turned-note";
    note.textContent = "The plan is turned: Source shows it turned; Changes, Inferred and Check show it as written.";
    tabs.prepend(note);
  }
  if (!turned) note?.remove();
}

function renderAll(grid: boolean): void {
  showGrid = grid;
  views.forEach((view, index) => render(view, index, grid));
  for (const toggle of toggles) toggle.checked = grid;
}

for (const toggle of toggles) {
  toggle.closest<HTMLElement>(".plandl-view-controls")?.removeAttribute("hidden");
  toggle.addEventListener("change", () => {
    setGridPreference(toggle.checked);
    renderAll(toggle.checked);
  });
}

for (const toggle of clearanceToggles) {
  toggle.addEventListener("change", () => {
    showClearances = toggle.checked;
    for (const other of clearanceToggles) other.checked = showClearances;
    renderAll(showGrid);
  });
}

views.forEach((view, index) => {
  view.querySelector<HTMLSelectElement>(".plandl-storey-select")?.addEventListener("change", () => render(view, index, showGrid));
  const orientation = orientations[index]!;
  const rotateButton = view.querySelector<HTMLButtonElement>(".plandl-rotate");
  rotateButton?.addEventListener("click", () => {
    orientation.rotate = (orientation.rotate + 90) % 360;
    rotateButton.title = orientation.rotate === 0 ? "Rotate 90° clockwise" : `Turned ${orientation.rotate}° clockwise; rotate another 90°`;
    render(view, index, showGrid);
  });
  const mirrorButton = view.querySelector<HTMLButtonElement>(".plandl-mirror");
  mirrorButton?.addEventListener("click", () => {
    orientation.mirror = !orientation.mirror;
    mirrorButton.setAttribute("aria-pressed", String(orientation.mirror));
    render(view, index, showGrid);
  });
});

renderAll(showGrid);
