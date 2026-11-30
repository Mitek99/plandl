---
title: Stair shapes
seoTitle: "Stair shapes: L, C and U stairs, landings, winders"
description: "PlanDL stairs that turn: L stairs with a landing or winders, C stairs that turn twice, and a U stair with winders, each joining two storeys and passing check."
---

{{< plandl-view name="stair-shapes" alt="PlanDL plan of a living room with five stairs: two L stairs on the north side, two C stairs and a U stair on the south side, each rising to its own bedroom" >}}

Five stairs rise from one living room, each to its own bedroom on the storey above. Every stair is one grid rectangle; `SHAPE`, `TURN`, and `WINDERS` say how the flights sit in it. Each one ends with you stepping off the top step straight through the bedroom door ahead.

- **LLanding** is an L: `UP=WEST SHAPE=L TURN=LEFT`. You step on from the bay at the east end of its north side and climb west along the north side to a landing in the north-west corner. Then you turn left onto the second flight, which runs south down the west side, and arrive facing south at the door of BedroomA. The rest of the rectangle, the floor inside the L, is floor on both storeys.
- **LWinders** is its mirror image, `UP=EAST SHAPE=L TURN=RIGHT WINDERS=TRUE`: east along the north side, three winder steps across the north-east corner instead of a landing, then south to BedroomB. The two Ls share the bay between them, the part of the living room that reaches north to their feet.
- **CLanding** is a C: `UP=SOUTH SHAPE=C TURN=LEFT`. The first flight runs south down the west side to a landing in the south-west corner. You turn left onto the second flight, east along the south end, to a landing in the south-east corner, and turn left again onto the third flight, north up the east side, to the door of BedroomC.
- **CWinders** is the same C with `WINDERS=TRUE`: three winders fan out across each corner instead of a landing, so more of the climb happens in the turns.
- **UWinders** is a U: `SHAPE=U TURN=LEFT WINDERS=TRUE`. The first flight runs south down the west half, six winders turn across the south end, and the second flight climbs back north along the east half, to the door upstairs.

An L ends at the far corner from where it starts, facing across the stair, so it suits a room that sits beyond that corner. Here the Ls climb along the north side and turn south, toward the bedrooms over the living room. A C or a U turns all the way round and ends facing the way you came in.

Each drawing shows the treads, the edges where flights meet the floor, and the walking line: a dot in the doorway you step on from, marked UP on the ground storey, and a dot in the doorway you step off at, marked DN upstairs. `plandl check` picks the number of risers for each stair from its flights: here 15 to 18 risers of 156–187 mm with treads of 238–373 mm. It would warn if a stair were entered at the wrong end, too steep, or narrower than 800 mm per flight.

{{< plandl-source name="stair-shapes" >}}
