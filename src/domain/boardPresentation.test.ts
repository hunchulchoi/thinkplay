import { describe, expect, it } from 'vitest';
import pz02 from '../content/problems/pz02.json';
import { BOARD_GRID, boardLayout, displayCells, gridCellAt, nextAllowedRotation, trayPosition } from './boardPresentation';
import type { PieceDefinition, ProblemDefinition } from './problem';

const problem = pz02 as ProblemDefinition;

describe('visible puzzle interactions', () => {
  it('shows the same rotated port directions that the rule engine evaluates', () => {
    expect(displayCells(problem.pieces[0]!, 90).map(({ ports }) => ports)).toEqual([['E', 'W'], ['E', 'W']]);
  });

  it('offers only allowed rotations and no action for a fixed piece', () => {
    expect(nextAllowedRotation(problem.pieces[1]!, 0)).toBeNull();
    const halfTurn: PieceDefinition = { ...problem.pieces[0]!, allowedRotations: [180, 0] };
    expect(nextAllowedRotation(halfTurn, 0)).toBe(180);
    expect(nextAllowedRotation(halfTurn, 180)).toBe(0);
  });

  it('uses the tapped cell rather than snapping the center to its neighbor', () => {
    expect(gridCellAt({ x: BOARD_GRID.left + 31, y: BOARD_GRID.top + 31 })).toEqual({ row: 0, col: 0 });
    expect(gridCellAt({ x: BOARD_GRID.left + 300, y: BOARD_GRID.top })).toBeNull();
    expect(gridCellAt({ x: BOARD_GRID.left, y: BOARD_GRID.top - 1 })).toBeNull();
  });

  it('fits every allowed orientation of a long piece within its tray', () => {
    for (const wide of [false, true]) {
      const layout = boardLayout(problem, wide);
      for (const [index, piece] of problem.pieces.entries()) {
        for (const rotation of piece.allowedRotations) {
          const origin = trayPosition(problem, index, rotation, wide);
          for (const cell of displayCells(piece, rotation)) {
            expect(origin.x + cell.col * 60).toBeGreaterThanOrEqual(layout.tray.left);
            expect(origin.x + (cell.col + 1) * 60).toBeLessThanOrEqual(layout.tray.left + layout.tray.width);
            expect(origin.y + (cell.row + 1) * 60).toBeLessThanOrEqual(layout.height);
          }
        }
      }
    }
  });

  it('keeps the small-screen board wide by packing differently sized tray slots', () => {
    const layout = boardLayout(problem);
    expect(layout.width).toBe(332);
    expect(layout.slots).toHaveLength(3);
    expect(new Set(layout.slots.map((slot) => slot.top)).size).toBe(1);
    expect(layout.slots[0]!.width).toBeGreaterThan(layout.slots[1]!.width);
  });
});
