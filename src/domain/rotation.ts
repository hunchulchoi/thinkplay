import type { Direction } from './problem';
import type { GridCell } from './placement';

export type QuarterTurns = 0 | 1 | 2 | 3;

export function rotatePieceCells<T extends GridCell>(cells: readonly T[], turns: QuarterTurns): T[] {
  let rotated = cells.map((cell) => ({ ...cell }));
  for (let step = 0; step < turns; step += 1) rotated = rotated.map((cell) => ({ ...cell, row: cell.col, col: -cell.row }));
  const minRow = Math.min(...rotated.map((cell) => cell.row));
  const minCol = Math.min(...rotated.map((cell) => cell.col));
  return rotated.map((cell) => ({ ...cell, row: cell.row - minRow, col: cell.col - minCol })) as T[];
}

export function rotateDirection(direction: Direction, turns: QuarterTurns): Direction {
  const order: readonly Direction[] = ['N', 'E', 'S', 'W'];
  return order[(order.indexOf(direction) + turns) % order.length];
}

export function nextQuarterTurn(turns: QuarterTurns): QuarterTurns {
  return ((turns + 1) % 4) as QuarterTurns;
}
