export interface Frame {
  minX: number;
  maxY: number;
  margin: number;
}

/** Plan coordinates (millimetres, Y up) to sheet coordinates (Y down). */
export function project(point: { x: number; y: number }, frame: Frame): { x: number; y: number } {
  return { x: point.x - frame.minX + frame.margin, y: frame.maxY - point.y + frame.margin };
}
