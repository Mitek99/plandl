---
title: Stair shapes
seoTitle: "Stair shapes: C and U stairs, landings, winders"
description: "PlanDL stairs that turn: a C stair with two corner landings, a C with winders, and a U stair with winders, each joining two storeys and passing check."
---

{{< plandl-view name="stair-shapes" alt="PlanDL plan with three stairs side by side: a C with landings, a C with winders, and a U with winders, on two storeys" >}}

Three stairs rise side by side from one living room, each to its own bedroom on the storey above. Every stair is one grid rectangle; `SHAPE`, `TURN`, and `WINDERS` say how the flights sit in it.

- **CLanding** is a C: `UP=SOUTH SHAPE=C TURN=LEFT`. The first flight runs south down the west side to a landing in the south-west corner. You turn left onto the second flight, east along the south end, to a landing in the south-east corner, and turn left again onto the third flight, north up the east side. You step off at its head facing north, straight through the door into the bedroom. The rest of the rectangle, the floor inside the C, is floor on both storeys.
- **CWinders** is the same C with `WINDERS=TRUE`: three winder steps fan out across each corner instead of a landing, so more of the climb happens in the turns.
- **UWinders** is a U: `SHAPE=U TURN=LEFT WINDERS=TRUE`. The first flight runs south down the west half, six winders turn across the south end, and the second flight climbs back north along the east half, to the door upstairs.

Each drawing shows the treads, the edges where flights meet the floor, and the walking line: a dot in the doorway you step on from, marked UP on the ground storey, and a dot in the doorway you step off at, marked DN upstairs. `plandl check` picks the number of risers for each stair from its flights: here 15 to 18 risers of 156–187 mm with treads of 238–373 mm. It would warn if a stair were entered at the wrong end, too steep, or narrower than 800 mm per flight.

{{< plandl-source name="stair-shapes" >}}
