---
title: Reference house
seoTitle: "Reference house: a single-storey floor plan"
description: "A single-storey PlanDL house converted from a raster floor plan, then simplified: two bedrooms, a study, two bathrooms, and a living room with kitchen, passing plandl check --strict."
aliases:
  - /reference-house/
---

{{< plandl-view name="reference-house" alt="PlanDL plan of a single-storey reference house" source=true >}}

This single-storey house on an 11.875 m square envelope has two bedrooms, a study, a bathroom, a shower room, a utility room, storage, a walk-in wardrobe, two halls, and a living room with an open kitchen.

It was converted from a raster floor plan by [raster-to-plandl](../../blog/raster-to-plandl/). Computer vision measured the walls, grid lines, doors with their swings, and windows, and read the overall dimensions from the drawing; a vision model named the rooms and marked the fixtures. The outer dimensions match the drawing exactly, the walls overlap the drawing's walls by 0.85 (IoU), and seven of the eleven room areas are within 5% of the areas printed on the plan, and the rest are within 8%. Two items needed help: the sofa was pinned to the right wall in the labels, because the converter first attached it to the far wall of the open kitchen, and the dining table was moved onto one of the living room's two rectangles and sized by hand, because it straddled the seam between them.

Every room has a `TYPE`, and the plan passes `plandl check --strict`: every room can be reached, no furniture stands in a door swing or in another item's [clearance](../../docs/language/#clearances), and each room has its window and fixtures. Meeting the clearances took a few hand edits after conversion: the dining table moved out of the kitchen aisle into the living room, the beds lost the bedside tables the converter had measured into their width (they are back now as `NIGHTSTANDS=BOTH`), and two bathroom fixtures moved. The bathroom fits a bath, a shower, a toilet and a basin into 4.9 m², so the bath's clearance is switched off with `CLEARANCE=0`, and a comment in the source says why. Turn on Clearances under the drawing to see them. Open **Source** under the drawing to read the plan: its comments record the area printed on the drawing for each room.

After conversion the plan was simplified by hand. Grid lines that ran only 525 mm and 550 mm apart were merged, so the Y axis has five lines instead of seven and more walls line up across the house. That shrank the third bedroom to 8.6 m², so it became a study (`TYPE=OFFICE`) with a sofa in one corner and a desk under the window in another. The kitchen units keep their places: their offsets grew by the 550 mm their wall now starts lower. Both beds have a nightstand on each side, and the main bed and a wardrobe moved a little to keep the nightstands out of the wardrobes' clearances. The room areas in the source comments are still the ones printed on the original drawing.

The same definition is editable in the [front-page playground](../../#try-plandl).
