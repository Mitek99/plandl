---
title: Tooling
seoTitle: "Tooling: the plandl CLI and npm packages"
description: "The PlanDL toolchain: npm packages and the plandl CLI commands check, infer, orient, compile, describe, defaults, spec, and version, with JSON output for agent workflows."
weight: 7
---

PlanDL provides deterministic output, normalized data, structured diagnostics, generated examples, and a compact specification suitable for agent workflows.

## npm workspaces

| Package | Responsibility |
|---|---|
| `@plandl/parser` | Tokenizes and parses line-oriented commands and `KEY=value` parameters into an AST. |
| `@plandl/core` | Provides types, defaults, grid and room resolution, inference, normalized JSON, and validation. |
| `@plandl/renderer` | Produces deterministic SVG from a valid resolved plan. |
| `@plandl/cli` | Exposes the parser, resolver, validator, and renderer as command-line tools. |
| `@plandl/playground` | Runs the same packages in the browser for the front-page live editor. |

## Commands

```text
plandl check <file> [--json] [--strict] [--quiet]
plandl infer <file> [--write | -o file]
plandl orient <file> [--rotate degrees] [--mirror] [--write | -o file]
plandl compile <file> [--output file.svg] [--grid] [--clearances] [--no-labels] [--storey name] [--rotate degrees] [--mirror]
plandl describe <file>
plandl defaults [--json]
plandl spec
plandl version
```

In this repository, invoke the CLI with `node modules/cli/dist/cli.js` after `npm run build`.

`check` validates the plan, prints its [warnings](../checks/), and ends with a table of rooms, areas, and access. `--strict` makes warnings fail the command; `--quiet` omits the table; `--json` returns the diagnostics and the summary as data.

`orient` rewrites the source turned clockwise by `--rotate` degrees and mirrored left to right by `--mirror`. Wall sides are named as drawn, so it renames them too: the wall drawn at the top is always `_TOP`. It rewrites the grid lines and indexes, `WALL`, `SIDE`, `UP`, `OFFSET`, `AT`, the `START` and `END` of nightstands and sofas, door hinges, and a stair's `TURN`, drops `INFER` facts, and keeps comments as written. `compile --rotate` and the Rotate and Mirror buttons on this site draw the same turned source. In the playground, the buttons rewrite the code in the editor.

`infer` and `orient` keep the `VERSION` line as written. `infer` rewrites the source with the facts the compiler computes, after `INFER` on each line: areas and access for rooms, the chosen wall and offset for `BETWEEN` doors, standard furniture depths. It prints to standard output, or updates the file with `--write`. The loop that works well for agents is edit, `check`, `infer`, read the annotated source, and edit again.

`compile` writes SVG to standard output unless `--output` or `-o` is supplied. `--grid` also draws the grid lines with numbered markers, X along the top and Y down the left, matching the indexes rooms use. `--clearances` shades the [clearances](../language/#clearances) furniture, doors, and windows need: furniture amber, doors and openings green, windows blue, darker where two overlap. `--no-labels` leaves out the room names (or `LABEL`s) and areas. A plan with storeys is drawn storey by storey, side by side and lowest first, each titled with its name, height, and area, and each stair with its treads and an UP or DN arrow; `--storey Upper` draws one storey. `--rotate 90` (or 180, 270) turns the plan clockwise and `--mirror` flips it left to right first, to see a plan the way it would sit on a site; the file is not changed. The documentation renders plans in the browser with the same renderer, Grid lines, Clearances and Labels toggles, Rotate and Mirror buttons, a Storey menu for plans with storeys, and an Open in editor link that opens the plan, as written rather than turned, in the [plandl.com](https://plandl.com/) editor. `describe` writes the complete resolved model, starting with the language version the plan was read as. `spec` prints the compact grammar and semantic rules of PlanDL 1.0 (work in progress); a generated copy is available at [spec.txt](../../spec.txt). `version` (or `--version`) prints the CLI version and the language version it reads, for example `plandl 0.1.0, PlanDL 1.0 (work in progress)`.

## Converting plan images

`tools/raster-to-plandl` converts a raster floor plan (PNG, JPEG or WebP) into a `.plandl` file and scores the result against the image. It needs Python, OpenCV and Tesseract. See [Raster to PlanDL](../../blog/raster-to-plandl/) for how it works and how accurate it is.

## Furniture symbols

The renderer includes pictograms for `BED`, `DESK`, `CABINET`, `SINK`, `FRIDGE`, `OVEN`, `SOFA`, `ARMCHAIR`, `TV_STAND`, `TABLE`, `ISLAND`, `TOILET`, `SHOWER`, `BATHTUB`, `WARDROBE`, `WASHER`, `DISHWASHER`, `LOUNGER`, and `CAR`. Symbols use the declared footprint and rotate to point into the room from the host wall. Doors are drawn as a door set: a jamb on each side of the opening, the leaf open at 90° and hinged on the inner edge of one jamb at the wall face, and the arc its free end sweeps back to the other jamb; windows with their glass and the reveal through the wall; curtains as a gathered line along the wall. A shaped shower is drawn as its tray: `QUADRANT` with its curved front and sliding door, `PENTAGON` with the door on its diagonal, `CORNER` with a fixed panel and a sliding door on each front side meeting at the outer corner, and `WALK_IN` with its screen along the front up to the open entry; its `<g>` carries `data-shape` like a corner sofa's.

## Deliberate non-goals

The current toolchain does not attempt off-grid or curved geometry, DXF/PDF export, IFC/BIM exchange, automatic layout, a runtime scripting language, or a plugin system. The [checks](../checks/) catch common planning mistakes; they are not a building code.
