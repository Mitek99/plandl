---
title: Stair shapes
seoTitle: "Stair shapes: L and U stairs with landings and winders"
description: "PlanDL stairs that turn: an L stair with a corner landing, an L with winder steps, and a U stair with winders, each joining two storeys and passing plandl check --strict."
---

{{< plandl-view name="stair-shapes" alt="PlanDL plan with three stairs side by side: an L with a landing, an L with winders, and a U with winders, on two storeys" >}}

Three stairs rise side by side from one living room, each to its own bedroom on the storey above. Every stair is one grid rectangle; `SHAPE`, `TURN`, and `WINDERS` say how the flights sit in it.

- **LLanding** is an L: `UP=SOUTH SHAPE=L TURN=LEFT`. The first flight runs south down the west side, the landing fills the south-west corner, and you turn left onto the second flight, which runs east along the south end. The rest of the rectangle, the floor inside the L, is floor on both storeys: upstairs, you step off the head of the stair onto it and walk out through the door to the bedroom.
- **LWinders** is the same L with `WINDERS=TRUE`: three winder steps fan out across the corner instead of a landing, so the flights are shorter and each tread deeper.
- **UWinders** is a U: `SHAPE=U TURN=LEFT WINDERS=TRUE`. The first flight runs south down the west half, six winders turn across the south end, and the second flight climbs back north along the east half, to the door upstairs.

Each drawing shows the treads, the edges where flights meet the floor, and the walking line: a dot in the doorway you step on from, marked UP on the ground storey, and a dot in the doorway you step off at, marked DN upstairs. `plandl check` picks the number of risers for each stair from its flights: here 15 or 16 risers of 175–187 mm with treads of 238–292 mm. It would warn if a stair were entered at the wrong end, too steep, or narrower than 800 mm per flight.

{{< plandl-source name="stair-shapes" >}}
