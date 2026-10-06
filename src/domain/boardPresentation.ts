import type { Point } from '../input/dragSession';
import type { Direction, PieceDefinition, ProblemDefinition, QuarterTurn } from './problem';
import { rotateDirection, rotatePieceCells } from './rotation';

export const BOARD_GRID = { left: 16, top: 40, cell: 60, size: 5 };

export function displayCells(piece: PieceDefinition, rotation: QuarterTurn) {
  const turns = (rotation / 90) as 0 | 1 | 2 | 3;
  return rotatePieceCells(piece.cells, turns).map((cell) => ({ ...cell, ports: cell.ports.map((port) => rotateDirection(port, turns)) }));
}

export function nextAllowedRotation(piece: PieceDefinition, current: QuarterTurn): QuarterTurn | null {
  if (piece.allowedRotations.length < 2) return null;
  for (const offset of [90, 180, 270]) {
    const rotation = (current + offset) % 360 as QuarterTurn;
    if (piece.allowedRotations.includes(rotation)) return rotation;
  }
  return null;
}

export function gridCellAt(point: Point) {
  const col = Math.floor((point.x - BOARD_GRID.left) / BOARD_GRID.cell);
  const row = Math.floor((point.y - BOARD_GRID.top) / BOARD_GRID.cell);
  return row >= 0 && col >= 0 && row < BOARD_GRID.size && col < BOARD_GRID.size ? { row, col } : null;
}

export function boardLayout(problem: ProblemDefinition, wide = false) {
  const tray = { left: wide ? 344 : 8, top: wide ? 40 : 380, width: wide ? 396 : 316, height: 0 };
  const sizes = problem.pieces.map((piece) => {
    const cells = piece.allowedRotations.flatMap((rotation) => displayCells(piece, rotation));
    return { width: (Math.max(...cells.map((cell) => cell.col)) + 1) * 60 + 16, height: (Math.max(...cells.map((cell) => cell.row)) + 1) * 60 + 40 };
  });
  const slots: Array<{ left: number; top: number; width: number; height: number }> = [];
  let row: number[] = [];
  let rowWidth = 0;
  let rowHeight = 0;
  let top = tray.top;
  const finishRow = () => {
    let left = tray.left + (tray.width - rowWidth) / 2;
    for (const index of row) {
      slots[index] = { left, top, width: sizes[index]!.width, height: rowHeight };
      left += sizes[index]!.width + 6;
    }
    top += rowHeight;
    row = [];
    rowWidth = 0;
    rowHeight = 0;
  };
  for (const [index, size] of sizes.entries()) {
    if (row.length > 0 && rowWidth + 6 + size.width > tray.width) finishRow();
    rowWidth += (row.length > 0 ? 6 : 0) + size.width;
    rowHeight = Math.max(rowHeight, size.height);
    row.push(index);
  }
  if (row.length > 0) finishRow();
  tray.height = top - tray.top;
  // Landscape buttons fit three per row at the minimum supported wide viewport.
  // Reserve another row when content adds more pieces so controls stay in the surface.
  const controlsHeight = wide ? 120 + 72 * (Math.ceil(problem.pieces.length / 3) - 1) : 0;
  return { width: wide ? 756 : 332, height: Math.max(340, top + controlsHeight) + 12, tray, slots };
}

export function trayPosition(problem: ProblemDefinition, index: number, rotation: QuarterTurn, wide = false): Point {
  const layout = boardLayout(problem, wide);
  const cells = displayCells(problem.pieces[index]!, rotation);
  const width = (Math.max(...cells.map((cell) => cell.col)) + 1) * BOARD_GRID.cell;
  const height = (Math.max(...cells.map((cell) => cell.row)) + 1) * BOARD_GRID.cell;
  const slot = layout.slots[index]!;
  return {
    x: slot.left + (slot.width - width) / 2,
    y: slot.top + 28 + (slot.height - 40 - height) / 2,
  };
}

const PORT_DELTA: Record<Direction, Point> = { N: { x: 0, y: -30 }, E: { x: 30, y: 0 }, S: { x: 0, y: 30 }, W: { x: -30, y: 0 } };

export function roadSegments(ports: Direction[], center: Point) {
  return ports.map((port) => ({ from: center, to: { x: center.x + PORT_DELTA[port].x, y: center.y + PORT_DELTA[port].y } }));
}

export function roadPath(ports: Direction[], center: Point) {
  return roadSegments(ports, center).map(({ from, to }) => `M${from.x} ${from.y}L${to.x} ${to.y}`).join(' ');
}
