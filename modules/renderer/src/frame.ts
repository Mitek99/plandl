export interface Frame {
  minX: number;
  maxY: number;
  margin: number;
  /** Turns and mirrors the drawing on the sheet: x' = a·x + c·y + e, y' = b·x + d·y + f, in sheet coordinates. */
  orient?: Affine;
}

export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

/** Plan coordinates (millimetres, Y up) to sheet coordinates (Y down), turned and mirrored when the frame says so. */
export function project(point: { x: number; y: number }, frame: Frame): { x: number; y: number } {
  const x = point.x - frame.minX + frame.margin;
  const y = frame.maxY - point.y + frame.margin;
  const m = frame.orient;
  return m ? { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f } : { x, y };
}

/**
 * The affine map that turns a sheet region (x, y, width, height) clockwise by quarter turns, after mirroring it left
 * to right, and puts the result back at the region's top-left corner. Returns the map and the turned region's size.
 */
export function orientRegion(
  region: { x: number; y: number; width: number; height: number },
  quarterTurns: number,
  mirror: boolean
): { orient: Affine; width: number; height: number } {
  // Linear part, as columns: where the unit X and unit Y vectors go. Clockwise on screen (Y down) is (x, y) -> (-y, x).
  let ux = { x: mirror ? -1 : 1, y: 0 };
  let uy = { x: 0, y: 1 };
  const turns = ((quarterTurns % 4) + 4) % 4;
  for (let index = 0; index < turns; index += 1) {
    ux = { x: -ux.y, y: ux.x };
    uy = { x: -uy.y, y: uy.x };
  }
  const width = turns % 2 === 0 ? region.width : region.height;
  const height = turns % 2 === 0 ? region.height : region.width;
  const center = { x: region.x + region.width / 2, y: region.y + region.height / 2 };
  const target = { x: region.x + width / 2, y: region.y + height / 2 };
  return {
    orient: {
      a: ux.x,
      b: ux.y,
      c: uy.x,
      d: uy.y,
      e: target.x - (ux.x * center.x + uy.x * center.y),
      f: target.y - (ux.y * center.x + uy.y * center.y)
    },
    width,
    height
  };
}
