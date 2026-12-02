import { resolvePlan } from "@plandl/core";
import { parsePlan } from "@plandl/parser";
import { renderSvg } from "@plandl/renderer";
import { gridPreference, setGridPreference } from "./grid-preference.js";
import { syncStoreyPicker } from "./storey-picker.js";

// Renders every <figure class="plandl-view" data-source="..."> on the page in the browser,
// with "Grid lines" and "Clearances" checkboxes. Each kind stays in sync across the page; the grid choice is remembered.
// "Rotate" (a quarter turn clockwise) and "Mirror" (left to right) turn a plan to suit a site; like the storey select of
// a plan with storeys, they apply to their own figure only.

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
  const parsed = parsePlan(view.dataset.source ?? "");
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
  const { rotate, mirror } = orientations[index]!;
  canvas.innerHTML = renderSvg(plan, { grid, clearances: showClearances, storey, rotate, mirror, keepGridSpace: true });
  // Several plans share a page: give each SVG title a unique id and the figure's description.
  const svg = canvas.querySelector("svg");
  const title = svg?.querySelector("title");
  if (svg && title) {
    title.id = `plandl-view-title-${index}`;
    title.textContent = view.dataset.alt || "PlanDL floor plan";
    svg.setAttribute("aria-labelledby", title.id);
  }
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
