// Builds the publishable `plandl` npm package in packages/plandl: the CLI and the @plandl/* workspaces it uses,
// bundled into one ES module with esbuild, plus the fonts plandl png sets its text in. Run `npm run build` first
// (npm run package:build does both). The @plandl/* workspaces stay internal; only `plandl` is published.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";

const packageDirectory = "packages/plandl";
const manifest = JSON.parse(readFileSync(`${packageDirectory}/package.json`, "utf8"));

// Generated output only (gitignored): start clean.
for (const directory of ["dist", "fonts"]) rmSync(`${packageDirectory}/${directory}`, { recursive: true, force: true });

await build({
  entryPoints: ["modules/cli/src/cli.ts"],
  outfile: `${packageDirectory}/dist/plandl.js`,
  bundle: true,
  platform: "node",
  format: "esm",
  // engines in packages/plandl/package.json says >=16.18: the oldest Node the bundle was run on (every command, every
  // example). Syntax is lowered to this target, but newer runtime APIs are not polyfilled: the newest the bundle uses
  // is Array.prototype.at (16.6). Raise both when the code starts to use something newer, such as toSorted (20).
  target: "node16",
  // Native module with prebuilt binaries per platform: installed as a dependency, loaded only by plandl png.
  external: ["@resvg/resvg-js"],
  legalComments: "none",
  logLevel: "warning"
});

mkdirSync(`${packageDirectory}/fonts`, { recursive: true });
for (const file of readdirSync("modules/cli/fonts")) copyFileSync(`modules/cli/fonts/${file}`, `${packageDirectory}/fonts/${file}`);

// The bundle's runtime dependency must match the one the CLI is built and tested with.
const cliManifest = JSON.parse(readFileSync("modules/cli/package.json", "utf8"));
const resvg = cliManifest.dependencies["@resvg/resvg-js"];
if (manifest.dependencies?.["@resvg/resvg-js"] !== resvg) {
  manifest.dependencies = { ...manifest.dependencies, "@resvg/resvg-js": resvg };
  writeFileSync(`${packageDirectory}/package.json`, `${JSON.stringify(manifest, null, 2)}\n`);
}
// The example plan in the agent skill must keep checking clean with the bundle that ships beside it.
const skill = readFileSync("skills/plandl/SKILL.md", "utf8");
const example = /```text\n([\s\S]*?)```/.exec(skill)?.[1];
if (!example) throw new Error("skills/plandl/SKILL.md has no ```text example plan.");
const scratch = mkdtempSync(join(tmpdir(), "plandl-skill-"));
try {
  writeFileSync(join(scratch, "example.plandl"), example);
  execFileSync(process.execPath, [`${packageDirectory}/dist/plandl.js`, "check", join(scratch, "example.plandl"), "--strict", "--quiet"], { stdio: "inherit" });
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

console.log(`${packageDirectory}: plandl ${manifest.version} built (dist/plandl.js, fonts/)`);
