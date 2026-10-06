import type { Point } from '../input/dragSession';
import type { Direction, PieceDefinition, ProblemDefinition, QuarterTurn } from './problem';
import { rotateDirection, rotatePieceCells } from './rotation';

export const BOARD_GRID = { left: 60, top: 40, cell: 60, size: 5 };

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
  const maxSpan = Math.max(...problem.pieces.flatMap((piece) => piece.allowedRotations.flatMap((rotation) => displayCells(piece, rotation).flatMap((cell) => [cell.row + 1, cell.col + 1]))));
  const columns = Math.max(1, Math.min(3, Math.floor(396 / (maxSpan * BOARD_GRID.cell + 12))));
  const slotHeight = maxSpan * BOARD_GRID.cell + 40;
  const height = Math.ceil(problem.pieces.length / columns) * slotHeight;
  const tray = { left: wide ? 420 : 12, top: wide ? 40 + Math.max(0, (300 - height) / 2) : 380, width: 396, height };
  return { width: wide ? 840 : 420, height: Math.max(340, tray.top + tray.height) + 12, tray, columns, slotWidth: tray.width / columns, slotHeight };
}

export function trayPosition(problem: ProblemDefinition, index: number, rotation: QuarterTurn, wide = false): Point {
  const layout = boardLayout(problem, wide);
  const cells = displayCells(problem.pieces[index]!, rotation);
  const width = (Math.max(...cells.map((cell) => cell.col)) + 1) * BOARD_GRID.cell;
  const height = (Math.max(...cells.map((cell) => cell.row)) + 1) * BOARD_GRID.cell;
  return {
    x: layout.tray.left + (index % layout.columns) * layout.slotWidth + (layout.slotWidth - width) / 2,
    y: layout.tray.top + Math.floor(index / layout.columns) * layout.slotHeight + 28 + (layout.slotHeight - 40 - height) / 2,
  };
}

const PORT_DELTA: Record<Direction, Point> = { N: { x: 0, y: -30 }, E: { x: 30, y: 0 }, S: { x: 0, y: 30 }, W: { x: -30, y: 0 } };

export function roadSegments(ports: Direction[], center: Point) {
  return ports.map((port) => ({ from: center, to: { x: center.x + PORT_DELTA[port].x, y: center.y + PORT_DELTA[port].y } }));
}

export function roadPath(ports: Direction[], center: Point) {
  return roadSegments(ports, center).map(({ from, to }) => `M${from.x} ${from.y}L${to.x} ${to.y}`).join(' ');
}
