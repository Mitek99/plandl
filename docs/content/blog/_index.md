---
title: Blog
seoTitle: "Blog: versions, reviews, and decisions"
description: "How PlanDL got its shape: language versions, the agent reviews that tested them, and the design decisions that followed."
aliases:
  - /history/
---

How PlanDL got its shape: the versions, the reviews that tested them, and the decisions that followed. Newest first.

## Notes

- [Door sets](door-sets/) (3 December 2026). Doors now have a frame on each side and a leaf 100 mm narrower than the opening and 40 mm thick, as real door sets do. `WIDTH` is still the opening in the wall. The drawing, the door-swing checks and the landing in front of a door all use the real leaf.
- [PlanDL 1.0, a work in progress](plandl-1-0/) (3 December 2026). Plans now start with `VERSION 1.0`. Everything the language does so far is PlanDL 1.0, which stays a work in progress, still gaining features, until it is released.
- [Clearances](clearances/) (30 November 2026). Furniture needs free floor to be used: an aisle in front of a counter, room to pull out a chair, space round a bed. `check` now models that floor as clearances, keeps furniture and walls out of them, and lets them overlap. Every example plan failed the new check at first.

## Reviews

- [An agent designs a house](agents/) (4 December 2026). Claude Code with the PlanDL skill and a one-paragraph brief for a 110 m² family house. In four minutes it read the specification, wrote an 86-line plan, fixed one error and three warnings from `check`, and looked at its own drawing before finishing. The one message that gave it no numbers, `FURNITURE_OUTSIDE_ROOM`, now says how much floor there is and what fits.
- [Raster to PlanDL](raster-to-plandl/) (29 November 2026). A converter from floor-plan images to PlanDL, where computer vision measures the geometry and a model names rooms and fixtures. On three test plans it passed `check` with no warnings and got every room, door link and swing right. Its walls fit the drawings better than a model transcribing directly.
- [Agent review of PlanDL 0.2](agent-review-0-2/) (27 November 2026). Eleven LLM agents wrote floor plans from the spec alone. All of them validated, but 8 of 11 had defects that an architect would redline and the validator could not see. The review led to the checks, room types, `BETWEEN` doors and `plandl infer` in 0.4.

## Versions

| Version | Date | What changed |
|---|---|---|
| 1.0 (work in progress) | from 3 December 2026 | Plans declare `VERSION 1.0`. Collects everything since 0.4: storeys with straight, L, U and C stairs, voids and overhangs; clearances and curtains; nightstands, corner sofas, `TABLE CHAIRS`, `TV_STAND` and shaped showers; doors drawn and checked as door sets, with a frame and a real leaf; wall sides `TOP`, `BOTTOM`, `LEFT` and `RIGHT` instead of compass directions; `plandl orient`. Features are still being added before release. |
| 0.4 | 27 November 2026 | `check` reports planning warnings with numbers and a room table, and `--strict` fails on them. Rooms take an optional `TYPE`. Doors connect two named spaces with `BETWEEN`. `plandl infer` writes computed facts back after `INFER`. Adds wardrobe, washer and dishwasher, and door swing arcs. |
| 0.3 | 27 November 2026 | `GRID` takes `LINES_X` and `LINES_Y`, with absolute or relative positions. |
| 0.2 | 23 November 2026 | Redesign around a rectangular grid. Rooms select grid rectangles, furniture and openings attach to named compass walls, and walls take one of three automatic thicknesses. |
| 0.1 | 29 October 2026 | The first language, written wall by wall. Each wall referenced earlier walls by direction and length, and walls could extend automatically. |
