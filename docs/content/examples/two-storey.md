---
title: Two-storey house
seoTitle: "Two-storey house: storeys, a stair, and a porch"
description: "A schematic two-storey house in PlanDL: two storeys on one grid, a straight stair that lines up on both floors, an entrance porch, passing plandl check --strict."
---

{{< plandl-view name="two-storey" alt="PlanDL plan of a two-storey house, ground and upper storeys side by side" >}}

This is a schematic two-storey house on a 10 × 10 m block, with an entrance porch on the south side. Use the **Storey** menu under the drawing to show one storey at a time.

- **Ground** (3.2 m floor to floor): a hall from the porch, a boiler room, a pantry off the kitchen, a guest shower room, a guest bedroom, and a living room with an open kitchen across the north side.
- **Upper** (2.8 m): a landing at the head of the stair, a main bedroom with its own bathroom and dressing room, two more bedrooms, a family bathroom, and a linen store.

Both storeys share one `GRID`, so every wall of the upper storey stands on a grid line of the ground storey. `STOREY` lines start each floor, and every room, door, window, and piece of furniture after one belongs to it. Room names are unique across the house, so `Master_SOUTH` and `DOOR BETWEEN=[Landing,Master]` need no storey prefix.

The stair is written once, on the storey it starts from:

```text
STAIR NAME=Stair X=[3,4] Y=[3,4] UP=WEST
```

It occupies the same cells on the storey above, where it is the stairwell, and keeps its name there. An opening on each storey connects it: from the living room at its foot (the east end, `AT=END`) and to the landing at its head (the west end). `plandl check` follows the stair from the porch to every room upstairs, and works out the flight: 16 risers of 200 mm over a 3.6 m run, so each tread is 240 mm deep. The stair counts toward the circulation share on the ground storey; the stairwell above it has no floor area.

Every upper room stands over a ground-floor room, so no `OVERHANG` is needed. The plan passes `plandl check --strict`.

{{< plandl-source name="two-storey" >}}
