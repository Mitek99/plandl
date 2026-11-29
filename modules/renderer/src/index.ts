import { allSpaces, storeyPlan, wallPoints } from "@plandl/core";
import type { Point, ResolvedOpening, ResolvedPlan, ResolvedRoom } from "@plandl/core";
import type { Frame } from "./frame.js";
import { renderFurniture } from "./furniture.js";

function format(value: number): string {
  return Number(value.toFixed(2)).toString();
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function project(point: Point, frame: Frame): Point {
  return { x: point.x - frame.minX + frame.margin, y: frame.maxY - point.y + frame.margin };
}

function pointsAttribute(points: Point[], frame: Frame): string {
  return points.map((point) => {
    const projected = project(point, frame);
    return `${format(projected.x)},${format(projected.y)}`;
  }).join(" ");
}

function polygon(points: Point[], frame: Frame, attributes: string): string {
  return `<polygon points="${pointsAttribute(points, frame)}" ${attributes}/>`;
}

function line(start: Point, end: Point, frame: Frame, attributes: string): string {
  const a = project(start, frame);
  const b = project(end, frame);
  return `<line x1="${format(a.x)}" y1="${format(a.y)}" x2="${format(b.x)}" y2="${format(b.y)}" ${attributes}/>`;
}

function text(point: Point, frame: Frame, value: string, size = 160, weight = 400): string {
  const projected = project(point, frame);
  return `<text x="${format(projected.x)}" y="${format(projected.y)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="${format(size)}" font-weight="${weight}" fill="#1a202c" stroke="#f7fafc" stroke-width="${format(size * 0.25)}" stroke-linejoin="round" paint-order="stroke">${escapeXml(value)}</text>`;
}

function endpointKey(point: Point): string {
  return `${Math.round(point.x * 1e7)}:${Math.round(point.y * 1e7)}`;
}

function roomRectangle(room: ResolvedRoom): Point[] {
  return [
    { x: room.bounds.minX, y: room.bounds.minY },
    { x: room.bounds.maxX, y: room.bounds.minY },
    { x: room.bounds.maxX, y: room.bounds.maxY },
    { x: room.bounds.minX, y: room.bounds.maxY }
  ];
}

function wallJoins(plan: ResolvedPlan): Point[][] {
  const endpoints = new Map<string, { walls: number; points: Point[] }>();
  for (const wall of plan.walls) {
    if (wall.thickness <= 0) continue;
    const points = wallPoints(wall);
    for (const [endpoint, indices] of [[wall.start, [0, 3]], [wall.end, [1, 2]]] as const) {
      const key = endpointKey(endpoint);
      const join = endpoints.get(key) ?? { walls: 0, points: [] };
      join.walls += 1;
      join.points.push(...indices.map((index) => points[index]!));
      endpoints.set(key, join);
    }
  }
  const joins: Point[][] = [];
  for (const join of endpoints.values()) {
    if (join.walls < 2) continue;
    const minX = Math.min(...join.points.map((point) => point.x));
    const maxX = Math.max(...join.points.map((point) => point.x));
    const minY = Math.min(...join.points.map((point) => point.y));
    const maxY = Math.max(...join.points.map((point) => point.y));
    joins.push([{ x: minX, y: minY }, { x: maxX, y: minY }, { x: maxX, y: maxY }, { x: minX, y: maxY }]);
  }
  return joins;
}

function openingGap(opening: ResolvedOpening): Point[] {
  const dx = opening.end.x - opening.start.x;
  const dy = opening.end.y - opening.start.y;
  const length = Math.hypot(dx, dy);
  const left = { x: -dy / length, y: dx / length };
  const depth = Math.max(10, opening.wallThickness + 2);
  const shift = (point: Point, amount: number): Point => ({ x: point.x + left.x * amount, y: point.y + left.y * amount });
  return [shift(opening.start, depth), shift(opening.end, depth), shift(opening.end, -depth), shift(opening.start, -depth)];
}

function inwardNormal(opening: ResolvedOpening): Point {
  if (opening.side === "SOUTH") return { x: 0, y: 1 };
  if (opening.side === "NORTH") return { x: 0, y: -1 };
  if (opening.side === "WEST") return { x: 1, y: 0 };
  return { x: -1, y: 0 };
}

function doorLeaf(opening: ResolvedOpening): { hinge: Point; end: Point } {
  const leftAtEnd = opening.side === "SOUTH" || opening.side === "EAST";
  const atEnd = opening.hinge === "LEFT" ? leftAtEnd : !leftAtEnd;
  const hinge = atEnd ? opening.end : opening.start;
  const inward = inwardNormal(opening);
  const direction = opening.swing === "INWARD" ? 1 : -1;
  return {
    hinge,
    end: { x: hinge.x + inward.x * opening.width * direction, y: hinge.y + inward.y * opening.width * direction }
  };
}

export interface RenderOptions {
  /** Draw the grid lines with their index markers (X along the top, Y down the left). Off by default. */
  grid?: boolean;
  /** For a plan with storeys: draw only this storey. Without it every storey is drawn side by side, lowest first. */
  storey?: string;
}

/** Tread lines, the walking line with its arrow, and UP or DN, for one part of a stair. */
function stairSymbol(stair: ResolvedRoom, inset: number, frame: Frame, labelSize: number): string {
  const flight = stair.stair!;
  const minX = stair.bounds.minX + inset;
  const maxX = stair.bounds.maxX - inset;
  const minY = stair.bounds.minY + inset;
  const maxY = stair.bounds.maxY - inset;
  const alongX = flight.up === "EAST" || flight.up === "WEST";
  const ascending = flight.up === "EAST" || flight.up === "NORTH";
  const start = alongX ? (ascending ? minX : maxX) : (ascending ? minY : maxY);
  const direction = ascending ? 1 : -1;
  const length = alongX ? maxX - minX : maxY - minY;
  const at = (along: number, across: number): Point => alongX ? { x: along, y: across } : { x: across, y: along };
  const [low, high] = alongX ? [minY, maxY] : [minX, maxX];
  const output = ['<g class="plandl-stair">'];
  const style = 'stroke="#4a5568" stroke-width="14"';
  const tread = (along: number, from: number, to: number): void => {
    output.push(line(at(along, from), at(along, to), frame, style));
  };
  const point = (along: number): number => start + direction * along;

  // The walking line, from the foot to the head, as distances along the stair and positions across it.
  let path: Array<[number, number]>;
  let going: number;
  if (flight.flights === 1) {
    const treads = Math.max(1, flight.risers - 1);
    going = length / treads;
    for (let step = 1; step < treads; step += 1) tread(point(going * step), low, high);
    const middle = (low + high) / 2;
    path = [[going * 0.5, middle], [length - going * 0.5, middle]];
  } else {
    // Two flights side by side, split by a line down the middle, with a landing across the far end.
    const middle = (low + high) / 2;
    const landing = (high - low) / 2;
    const run = length - landing;
    const firstTreads = Math.max(1, Math.ceil(flight.risers / 2) - 1);
    const secondTreads = Math.max(1, Math.floor(flight.risers / 2) - 1);
    going = run / firstTreads;
    // Turning right on the landing puts the first flight on the left of UP.
    const leftIsHigh = flight.up === "EAST" || flight.up === "SOUTH";
    const firstOnLeft = flight.turn === "RIGHT";
    const firstHigh = firstOnLeft === leftIsHigh;
    const [firstLow, firstHigh2] = firstHigh ? [middle, high] : [low, middle];
    const [secondLow, secondHigh] = firstHigh ? [low, middle] : [middle, high];
    output.push(line(at(point(0), middle), at(point(run), middle), frame, 'stroke="#4a5568" stroke-width="22"'));
    tread(point(run), low, high);
    for (let step = 1; step < firstTreads; step += 1) tread(point(going * step), firstLow, firstHigh2);
    for (let step = 1; step <= secondTreads; step += 1) {
      const along = run - going * step;
      if (along > going * 0.25) tread(point(along), secondLow, secondHigh);
    }
    const firstMiddle = (firstLow + firstHigh2) / 2;
    const secondMiddle = (secondLow + secondHigh) / 2;
    const turnAt = run + landing / 2;
    path = [[going * 0.5, firstMiddle], [turnAt, firstMiddle], [turnAt, secondMiddle], [run - going * (secondTreads - 0.5), secondMiddle]];
  }

  // On the upper storey the walking line points down the stair, from the head.
  const route = (flight.part === "BOTTOM" ? path : [...path].reverse()).map(([along, across]) => at(point(along), across));
  const head = Math.min(going * 0.9, (high - low) * (flight.flights === 1 ? 0.25 : 0.15));
  const arrow = 'stroke="#2d3748" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  output.push(`<polyline points="${pointsAttribute(route, frame)}" ${arrow}/>`);
  const tip = route[route.length - 1]!;
  const before = route[route.length - 2]!;
  const distance = Math.hypot(tip.x - before.x, tip.y - before.y) || 1;
  const back = { x: (before.x - tip.x) / distance, y: (before.y - tip.y) / distance };
  const side = { x: -back.y, y: back.x };
  const barb = (sign: number): Point => ({ x: tip.x + back.x * head + side.x * head * 0.6 * sign, y: tip.y + back.y * head + side.y * head * 0.6 * sign });
  output.push(`<polyline points="${pointsAttribute([barb(1), tip, barb(-1)], frame)}" ${arrow}/>`);
  const origin = project(route[0]!, frame);
  output.push(`<circle cx="${format(origin.x)}" cy="${format(origin.y)}" r="45" fill="#2d3748"/>`);
  // UP or DN sits just past the start of the walking line, beside it.
  const ordered = flight.part === "BOTTOM" ? path : [...path].reverse();
  const [startAlong, startAcross] = ordered[0]!;
  const nudge = Math.sign(ordered[1]![0] - startAlong) || 1;
  const besideAcross = flight.flights === 1 ? startAcross - (high - low) * 0.22 : startAcross - (high - low) * 0.12;
  const labelAt = at(point(startAlong + nudge * Math.max(going * 1.5, labelSize * 1.2)), besideAcross);
  output.push(text({ x: labelAt.x, y: labelAt.y - labelSize * 0.35 }, frame, flight.part === "BOTTOM" ? "UP" : "DN", labelSize, 600));
  output.push("</g>");
  return output.join("");
}

/** The two diagonals drawn across an opening in the floor. */
function voidSymbol(space: ResolvedRoom, inset: number, frame: Frame): string {
  const { minX, maxX, minY, maxY } = space.bounds;
  const style = 'stroke="#718096" stroke-width="14" stroke-dasharray="80 50"';
  return [
    line({ x: minX + inset, y: minY + inset }, { x: maxX - inset, y: maxY - inset }, frame, style),
    line({ x: minX + inset, y: maxY - inset }, { x: maxX - inset, y: minY + inset }, frame, style)
  ].join("");
}

function gridOverlay(
  plan: ResolvedPlan,
  frame: Frame,
  bounds: { minX: number; maxX: number; minY: number; maxY: number },
  radius: number
): string {
  const grid = plan.grid!;
  const stroke = Math.max(12, radius / 9);
  const lineStyle = `stroke="#c05621" stroke-width="${format(stroke)}" stroke-dasharray="${format(stroke * 8)} ${format(stroke * 5)}" stroke-opacity="0.7"`;
  const bubbleStyle = `fill="white" stroke="#c05621" stroke-width="${format(stroke)}"`;
  const gap = radius * 1.1;
  const output = ['<g class="plandl-grid">'];
  const bubble = (center: Point, label: string, tooltip: string): string => {
    const projected = project(center, frame);
    return [
      "<g>",
      `<title>${escapeXml(tooltip)}</title>`,
      `<circle cx="${format(projected.x)}" cy="${format(projected.y)}" r="${format(radius)}" ${bubbleStyle}/>`,
      `<text x="${format(projected.x)}" y="${format(projected.y)}" text-anchor="middle" dominant-baseline="central" font-family="system-ui, sans-serif" font-size="${format(radius * 1.1)}" font-weight="600" fill="#9c4221">${escapeXml(label)}</text>`,
      "</g>"
    ].join("");
  };
  const metres = (value: number): string => `${format(value / 1000)} m`;
  grid.x.forEach((x, index) => {
    const top = bounds.maxY + gap;
    output.push(line({ x, y: bounds.minY - gap }, { x, y: top }, frame, lineStyle));
    output.push(bubble({ x, y: top + radius }, String(index), `X grid line ${index} at ${metres(x)}`));
  });
  grid.y.forEach((y, index) => {
    const left = bounds.minX - gap;
    output.push(line({ x: left, y }, { x: bounds.maxX + gap, y }, frame, lineStyle));
    output.push(bubble({ x: left - radius, y }, String(index), `Y grid line ${index} at ${metres(y)}`));
  });
  output.push("</g>");
  return output.join("\n");
}

function storeyLabel(plan: ResolvedPlan, name: string): string {
  const storey = plan.storeys?.find((candidate) => candidate.name === name);
  return storey ? `${storey.name} · ${format(storey.height / 1000)} m · ${format(storey.area / 1e6)} m²` : name;
}

function planPoints(plan: ResolvedPlan, joins: Point[][]): Point[] {
  return [
    ...allSpaces(plan).flatMap(roomRectangle),
    ...plan.walls.flatMap(wallPoints),
    ...plan.walls.flatMap((wall) => [wall.start, wall.end]),
    ...joins.flat(),
    ...plan.furniture.flatMap((furniture) => furniture.footprint),
    ...plan.openings.flatMap(openingGap),
    ...plan.openings.filter((opening) => opening.type === "DOOR").flatMap((opening) => {
      const leaf = doorLeaf(opening);
      return [leaf.hinge, leaf.end];
    })
  ];
}

interface Bounds { minX: number; maxX: number; minY: number; maxY: number }

/**
 * Renders a plan as SVG. A plan without storeys is one drawing. A plan with storeys is drawn storey by storey,
 * side by side and lowest first, each labelled with its name, height and area; options.storey draws just one.
 * All storeys share one frame, so the same grid line sits at the same place in every drawing.
 */
export function renderSvg(plan: ResolvedPlan, options: RenderOptions = {}): string {
  if (plan.diagnostics.some((diagnostic) => diagnostic.severity === "error")) {
    throw new Error("Cannot render a plan with validation errors.");
  }
  if (!plan.grid) throw new Error("Cannot render a plan without a grid.");

  const storeys = plan.storeys ? (options.storey ? [options.storey] : plan.storeys.map((storey) => storey.name)) : [undefined];
  const parts = storeys.map((name) => name === undefined ? plan : storeyPlan(plan, name));
  const joins = parts.map(wallJoins);
  const allPoints = parts.flatMap((part, index) => planPoints(part, joins[index]!));
  if (allPoints.length === 0) {
    allPoints.push(
      { x: 0, y: 0 },
      { x: plan.grid.x[plan.grid.x.length - 1]!, y: plan.grid.y[plan.grid.y.length - 1]! }
    );
  }
  const planBounds: Bounds = {
    minX: Math.min(...allPoints.map((point) => point.x)),
    maxX: Math.max(...allPoints.map((point) => point.x)),
    minY: Math.min(...allPoints.map((point) => point.y)),
    maxY: Math.max(...allPoints.map((point) => point.y))
  };
  // Grid markers sit outside the plan: X markers above it, Y markers to its left.
  const gridRadius = Math.max(140, (planBounds.maxX - planBounds.minX) / 70);
  const gridSpace = options.grid ? gridRadius * 3.4 : 0;
  const panelWidth = planBounds.maxX - planBounds.minX + gridSpace;
  const gap = parts.length > 1 ? Math.max(1200, panelWidth * 0.12) : 0;
  // Label sizes follow the drawing width so labels stay readable once the SVG is scaled to fit a page:
  // a name is 1/32 of the width (about 18px when the drawing is shown 580px wide), never below the old fixed sizes.
  // Storeys drawn side by side keep the size of a single storey, so labels still fit their rooms.
  const sheetWidth = panelWidth + 1000;
  const nameSize = Math.max(180, sheetWidth / 32);
  const areaSize = Math.max(140, sheetWidth / 40);
  const titleSpace = plan.storeys ? nameSize * 2.2 : 0;
  const minX = planBounds.minX - gridSpace;
  const maxX = minX + panelWidth * parts.length + gap * (parts.length - 1);
  const minY = planBounds.minY;
  const maxY = planBounds.maxY + gridSpace + titleSpace;
  const margin = 500;
  const frame: Frame = { minX, maxY, margin };
  const width = Math.max(1, maxX - minX + margin * 2);
  const height = Math.max(1, maxY - minY + margin * 2);
  const pixelHeight = Math.max(1, Math.round(1200 * height / width));
  const output: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${pixelHeight}" viewBox="0 0 ${format(width)} ${format(height)}" role="img" aria-labelledby="title">`,
    `<title id="title">PlanDL floor plan</title>`,
    `<rect width="100%" height="100%" fill="white"/>`
  ];
  parts.forEach((part, index) => {
    const offset = index * (panelWidth + gap);
    const storey = storeys[index];
    if (storey !== undefined) {
      output.push(`<g class="plandl-storey" data-storey="${escapeXml(storey)}" transform="translate(${format(offset)} 0)">`);
      const label = text({ x: planBounds.minX - gridSpace, y: planBounds.maxY + gridSpace + titleSpace * 0.35 }, frame, storeyLabel(plan, storey), nameSize * 1.1, 700);
      output.push(label.replace('text-anchor="middle"', 'text-anchor="start"'));
    }
    output.push(drawPart(part, joins[index]!, frame, options, planBounds, gridRadius, nameSize, areaSize));
    if (storey !== undefined) output.push("</g>");
  });
  output.push("</svg>");
  return `${output.join("\n")}\n`;
}

function drawPart(
  plan: ResolvedPlan,
  joins: Point[][],
  frame: Frame,
  options: RenderOptions,
  planBounds: Bounds,
  gridRadius: number,
  nameSize: number,
  areaSize: number
): string {
  const output: string[] = [];
  const spaces = allSpaces(plan);
  const inset = plan.defaults.innerThickness / 2;
  for (const room of spaces) {
    const fill = room.type === "TERRACE" ? "#edf2f7" : room.type === "VOID" ? "white" : "#f7fafc";
    output.push(polygon(roomRectangle(room), frame, `fill="${fill}" stroke="none"`));
  }
  for (const room of spaces) {
    if (room.type === "VOID") output.push(voidSymbol(room, inset, frame));
    if (room.stair) output.push(stairSymbol(room, inset, frame, areaSize));
  }
  for (const wall of plan.walls) {
    if (wall.type === "TERRACE") {
      output.push(line(wall.start, wall.end, frame, 'stroke="#718096" stroke-width="18"'));
    } else {
      output.push(polygon(wallPoints(wall), frame, `fill="${wall.type === "OUTER" ? "#2d3748" : "#4a5568"}" stroke="none"`));
    }
  }
  for (const join of joins) {
    output.push(polygon(join, frame, 'fill="#2d3748" stroke="none"'));
  }
  for (const opening of plan.openings) {
    const gap = openingGap(opening);
    output.push(polygon(gap, frame, 'fill="white" stroke="none"'));
    output.push(line(gap[0]!, gap[3]!, frame, 'stroke="#4a5568" stroke-width="18"'));
    output.push(line(gap[1]!, gap[2]!, frame, 'stroke="#4a5568" stroke-width="18"'));
    if (opening.type === "WINDOW") {
      output.push(line(opening.start, opening.end, frame, 'stroke="#3182ce" stroke-width="24"'));
      if (opening.wallThickness > 0) {
        output.push(line(gap[0]!, gap[1]!, frame, 'stroke="#3182ce" stroke-width="18"'));
        output.push(line(gap[3]!, gap[2]!, frame, 'stroke="#3182ce" stroke-width="18"'));
      }
    } else if (opening.type === "DOOR") {
      const leaf = doorLeaf(opening);
      // The quarter arc the leaf sweeps, from the open leaf back to the closed position.
      const closed = leaf.hinge === opening.end ? opening.start : opening.end;
      const h = project(leaf.hinge, frame);
      const a = project(leaf.end, frame);
      const b = project(closed, frame);
      const sweep = (a.x - h.x) * (b.y - h.y) - (a.y - h.y) * (b.x - h.x) > 0 ? 1 : 0;
      output.push(`<path d="M ${format(a.x)} ${format(a.y)} A ${format(opening.width)} ${format(opening.width)} 0 0 ${sweep} ${format(b.x)} ${format(b.y)}" fill="none" stroke="#2f855a" stroke-width="12" stroke-dasharray="40 30"/>`);
      output.push(line(leaf.hinge, leaf.end, frame, 'stroke="#2f855a" stroke-width="24"'));
    }
  }
  for (const furniture of plan.furniture) {
    output.push(renderFurniture(furniture, frame));
  }
  if (options.grid) output.push(gridOverlay(plan, frame, planBounds, gridRadius));

  const mergedChildren = new Set(spaces.flatMap((room) => room.merge));
  for (const room of spaces) {
    if (mergedChildren.has(room.name)) continue;
    const members = spaces.filter((candidate) => candidate.compound === room.compound);
    let weight = 0;
    const center = { x: 0, y: 0 };
    for (const member of members) {
      const area = (member.bounds.maxX - member.bounds.minX) * (member.bounds.maxY - member.bounds.minY);
      center.x += (member.bounds.minX + member.bounds.maxX) / 2 * area;
      center.y += (member.bounds.minY + member.bounds.maxY) / 2 * area;
      weight += area;
    }
    if (weight > 0) {
      center.x /= weight;
      center.y /= weight;
    }
    output.push(text(center, frame, room.name, nameSize, 600));
    // A stairwell and a void are holes in this floor: they have no floor area of their own here.
    const note = room.type === "VOID" ? "open below" : room.stair?.part === "TOP" ? undefined : `${format(room.area / 1e6)} m²`;
    if (note) output.push(text({ x: center.x, y: center.y - nameSize * 1.25 }, frame, note, areaSize));
  }
  return output.join("\n");
}
