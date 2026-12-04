// Uploads every plan plandl.org shows to plandl.com, one at a time, and records the ids plandl.com confirms it stores
// in .cache/plandl-com-stored.json; the next site build links those plans to the editor (see scripts/plandl-com.mjs).
// Exits 0 whatever plandl.com says, so publishing the site never stops on it: a refused plan is reported with plandl.com's reason and gets no link, and if plandl.com cannot
// be reached the site is published without links.
// Usage: npm run site:plans -- [plan names, e.g. open-plan step-by-step/03-windows]
// With names, only those plans are uploaded and the record keeps the results for the others.
import { planBytes, planId, readStoredIds, saveUrl, sitePlans, uploadPlan, writeStoredIds } from "./plandl-com.mjs";

const only = process.argv.slice(2);
const all = sitePlans();
const unknown = only.filter((name) => !all.some((plan) => plan.name === name));
if (unknown.length > 0) {
  console.error(`upload-plans: no plan named ${unknown.join(", ")}`);
  process.exit(1);
}
const plans = only.length > 0 ? all.filter((plan) => only.includes(plan.name)) : all;
const stored = only.length > 0 ? readStoredIds() : new Set();

console.log(`Uploading ${plans.length} plan${plans.length === 1 ? "" : "s"} to ${saveUrl}:`);
const refused = [];
let unreachable;
for (const { name, path } of plans) {
  const bytes = planBytes(path);
  const id = planId(bytes);
  stored.delete(id);
  if (unreachable) continue;
  const result = await uploadPlan(bytes);
  if (result.status === "unreachable") {
    unreachable = result.message;
    console.log(`  ${name}: plandl.com is unreachable (${result.message})`);
  } else if (result.status === "refused") {
    refused.push(name);
    console.log(`  ${name}: refused, HTTP ${result.code}: ${result.message}`);
  } else if (result.id !== id) {
    refused.push(name);
    console.log(`  ${name}: plandl.com answered with id ${result.id}, but the bytes hash to ${id}; no link`);
  } else {
    stored.add(id);
    console.log(`  ${name}: ${result.message} (${id})`);
  }
}
writeStoredIds(stored);

const linked = plans.filter(({ path }) => stored.has(planId(planBytes(path)))).length;
if (unreachable) {
  console.log(`plandl.com could not be reached: ${linked} of ${plans.length} plans get an "Open in editor" link in this build.`);
} else {
  console.log(`plandl.com stores ${linked} of ${plans.length} plans; they get an "Open in editor" link.`);
  if (refused.length > 0) console.log(`Refused, so without a link: ${refused.join(", ")}.`);
}
