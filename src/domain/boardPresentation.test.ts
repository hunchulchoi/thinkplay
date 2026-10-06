import { describe, expect, it } from 'vitest';
import pz02 from '../content/problems/pz02.json';
import { boardLayout, displayCells, gridCellAt, nextAllowedRotation, trayPosition } from './boardPresentation';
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
    expect(gridCellAt({ x: 91, y: 71 })).toEqual({ row: 0, col: 0 });
    expect(gridCellAt({ x: 360, y: 40 })).toBeNull();
    expect(gridCellAt({ x: 60, y: 39 })).toBeNull();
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
});
