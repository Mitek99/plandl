import type { ResolvedPlan } from "@plandl/core";

// The storey switch shared by the examples viewer and the playground. A plan with storeys is drawn
// all storeys side by side by default; the select narrows the drawing to one storey.

const ALL = "";

/**
 * Fills a storey <select> with "All storeys" and the plan's storeys, keeping the current choice while it exists,
 * and shows the control only for plans with two or more storeys. Returns the storey to draw, or undefined for all.
 */
export function syncStoreyPicker(select: HTMLSelectElement, control: HTMLElement, plan: ResolvedPlan): string | undefined {
  const names = plan.storeys?.map((storey) => storey.name) ?? [];
  const labels = new Map(plan.storeys?.map((storey) => [storey.name, storey.label ?? storey.name]));
  control.hidden = names.length < 2;
  const wanted = [ALL, ...names];
  const present = [...select.options].map((option) => option.value);
  if (present.join("\n") !== wanted.join("\n")) {
    const previous = select.value;
    select.replaceChildren(...wanted.map((value) => new Option(value === ALL ? "All storeys" : labels.get(value) ?? value, value)));
    select.value = wanted.includes(previous) ? previous : ALL;
  }
  return names.length > 1 && select.value !== ALL ? select.value : undefined;
}
