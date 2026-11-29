---
title: Reference house
seoTitle: "Reference house: a single-storey floor plan"
description: "A single-storey house converted from a raster floor plan to PlanDL with raster-to-plandl: three bedrooms, two bathrooms, utility rooms, and a living room with kitchen, passing plandl check --strict."
aliases:
  - /reference-house/
---

{{< plandl-view name="reference-house" alt="PlanDL plan of a single-storey reference house" >}}

This single-storey house on an 11.875 m square envelope has three bedrooms, a bathroom, a shower room, a utility room, storage, a walk-in wardrobe, two halls, and a living room with an open kitchen.

It was converted from a raster floor plan by [raster-to-plandl](../../history/raster-to-plandl/). Computer vision measured the walls, grid lines, doors with their swings, and windows, and read the overall dimensions from the drawing; a vision model named the rooms and marked the fixtures. The outer dimensions match the drawing exactly, the walls overlap the drawing's walls by 0.85 (IoU), and seven of the eleven room areas are within 5% of the areas printed on the plan, and the rest are within 8%. Two items needed help: the sofa was pinned to the east wall in the labels, because the converter first attached it to the far wall of the open kitchen, and the dining table was moved onto one of the living room's two rectangles and sized by hand, because it straddled the seam between them.

Every room has a `TYPE`, and the plan passes `plandl check --strict`: every room can be reached, no furniture stands in a door swing, and each room has its window and fixtures. The comments in the source record the area printed on the drawing for each room.

The same definition is editable in the [front-page playground](../../#try-plandl).

{{< plandl-source name="reference-house" >}}
