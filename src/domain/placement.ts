import type { Point } from '../input/dragSession';

export type GridCell = { row: number; col: number };
export type OccupiedCell = GridCell & { instanceId: string };
export type GridSpec = { size: number; left: number; top: number; cellSize: number };
export type PlacementCheck = { valid: true } | { valid: false; reason: 'outside-board' | 'overlap' };

export function snapPointToGrid(point: Point, grid: GridSpec) {
  const col = Math.round((point.x - grid.left) / grid.cellSize);
  const row = Math.round((point.y - grid.top) / grid.cellSize);
  return { row, col, x: grid.left + col * grid.cellSize, y: grid.top + row * grid.cellSize };
}

export function validatePlacement(
  instanceId: string,
  cells: readonly GridCell[],
  row: number,
  col: number,
  boardSize: number,
  occupied: readonly OccupiedCell[],
): PlacementCheck {
  const otherCells = new Set(occupied.filter((cell) => cell.instanceId !== instanceId).map((cell) => `${cell.row}:${cell.col}`));
  const candidate = cells.map((cell) => ({ row: row + cell.row, col: col + cell.col }));
  if (candidate.some((cell) => cell.row < 0 || cell.col < 0 || cell.row >= boardSize || cell.col >= boardSize)) {
    return { valid: false, reason: 'outside-board' };
  }
  if (candidate.some((cell) => otherCells.has(`${cell.row}:${cell.col}`))) return { valid: false, reason: 'overlap' };
  return { valid: true };
}

export function toOccupiedCells(
  placements: Readonly<Record<string, { row: number; col: number } | null>>,
  pieces: readonly { instanceId: string; cells: readonly GridCell[] }[],
): OccupiedCell[] {
  return pieces.flatMap((piece) => {
    const placement = placements[piece.instanceId];
    return placement ? piece.cells.map((cell) => ({ instanceId: piece.instanceId, row: placement.row + cell.row, col: placement.col + cell.col })) : [];
  });
}
