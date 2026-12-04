// Every plan plandl.org shows is also stored on plandl.com, so its viewer can link to the editor there.
// A plan's plandl.com id is base58(SHA-256(bytes)) of the exact bytes uploaded, so the site computes ids offline at build
// time; the deploy uploads the plans (scripts/upload-plans.mjs) and records which ids plandl.com confirmed it holds.
// scripts/generate-site.mjs then writes docs/static/examples/plans.json, which the plan viewers read for their
// "Open in editor" links: only plans whose id is recorded as stored get one.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export const editorUrl = "https://plandl.com/#";
export const saveUrl = process.env.PLANDL_COM_SAVE_URL ?? "https://plandl.com/api/plans";
// Ids plandl.com confirmed it holds, written by the last upload. Not committed: a build without an upload links only
// the plans an earlier upload on this machine stored, and a fresh checkout links none.
export const storedRecord = ".cache/plandl-com-stored.json";

// The examples shown on the site, in examples/<name>.plandl; the tutorial steps are every examples/step-by-step/*.plandl.
export const examples = ["open-plan", "terrace", "auto-extend", "reference-house", "headline-house", "two-storey", "stair-shapes", "shower-shapes", "table-shapes", "carport"];
export const stepsDirectory = "examples/step-by-step";

/** Every plan the site shows: { name (as plandl-view names it), path }. */
export function sitePlans() {
  const steps = readdirSync(stepsDirectory).filter((file) => file.endsWith(".plandl")).sort();
  return [
    ...examples.map((name) => ({ name, path: `examples/${name}.plandl` })),
    ...steps.map((file) => ({ name: `step-by-step/${file.replace(/\.plandl$/, "")}`, path: `${stepsDirectory}/${file}` }))
  ];
}

const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

/** Base58 with the Bitcoin alphabet: the bytes read as one big-endian number, each leading zero byte written as "1". */
export function base58(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  let value = 0n;
  for (const byte of bytes) value = (value << 8n) | BigInt(byte);
  let digits = "";
  while (value > 0n) {
    digits = alphabet[Number(value % 58n)] + digits;
    value /= 58n;
  }
  return "1".repeat(zeros) + digits;
}

/** The bytes uploaded for a plan: the file as UTF-8 with LF line endings (plandl.com does no normalisation). */
export function planBytes(path) {
  return Buffer.from(readFileSync(path, "utf8").replace(/\r\n?/g, "\n"), "utf8");
}

export function sha256Hex(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function planId(bytes) {
  return base58(createHash("sha256").update(bytes).digest());
}

/** The ids recorded as stored on plandl.com by the last upload, or none. */
export function readStoredIds() {
  try {
    return new Set(JSON.parse(readFileSync(storedRecord, "utf8")).stored ?? []);
  } catch {
    return new Set();
  }
}

export function writeStoredIds(ids) {
  mkdirSync(dirname(storedRecord), { recursive: true });
  writeFileSync(storedRecord, `${JSON.stringify({ updated: new Date().toISOString(), stored: [...ids].sort() }, null, 2)}\n`);
}

/**
 * Saves one plan. Resolves to { status: "stored" | "refused" | "unreachable", id?, created?, code?, message }.
 * 429 (the save function runs one save at a time) is retried with backoff; so are network errors, a few times.
 */
export async function uploadPlan(bytes, { attempts = 6 } = {}) {
  const hash = sha256Hex(bytes);
  for (let attempt = 1; ; attempt += 1) {
    let response;
    try {
      response = await fetch(saveUrl, {
        method: "POST",
        headers: { "content-type": "text/plain; charset=utf-8", "x-amz-content-sha256": hash },
        body: bytes,
        signal: AbortSignal.timeout(20000)
      });
    } catch (error) {
      if (attempt < 3) {
        await sleep(1000 * attempt);
        continue;
      }
      return { status: "unreachable", message: String(error.cause?.message ?? error.message) };
    }
    if (response.status === 429 && attempt < attempts) {
      await sleep(500 * 2 ** (attempt - 1));
      continue;
    }
    const text = await response.text();
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      body = undefined;
    }
    if ((response.status === 200 || response.status === 201) && typeof body?.id === "string") {
      return { status: "stored", id: body.id, created: body.created === true, code: response.status, message: body.created ? "stored" : "already stored" };
    }
    const reasons = {
      404: "refused the request (a missing or wrong content hash comes back as 404)",
      413: "too large (plans must be under 20480 bytes)",
      400: "empty or not UTF-8",
      429: "still throttled after retries"
    };
    const message = typeof body?.error === "string" ? body.error : reasons[response.status] ?? `HTTP ${response.status}`;
    return { status: "refused", code: response.status, message };
  }
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
