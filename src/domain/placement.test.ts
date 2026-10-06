import { describe, expect, it } from 'vitest';
import { snapPointToGrid, validatePlacement, type OccupiedCell } from './placement';

const cells = [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 1 }];
const board = { size: 5, left: 30, top: 20, cellSize: 60 };

describe('grid placement rules', () => {
  it('snaps a grabbed point to the nearest cell origin', () => {
    expect(snapPointToGrid({ x: 119, y: 83 }, board)).toEqual({ row: 1, col: 1, x: 90, y: 80 });
  });

  it('accepts a piece wholly inside the board', () => {
    expect(validatePlacement('a', cells, 2, 2, 5, [])).toEqual({ valid: true });
  });

  it.each([
    { row: 0, col: -1 },
    { row: 4, col: 4 },
    { row: -1, col: 0 },
  ])('rejects a shape that crosses the board edge', ({ row, col }) => {
    expect(validatePlacement('a', cells, row, col, 5, []).valid).toBe(false);
  });

  it('rejects overlap with another piece', () => {
    const occupied: OccupiedCell[] = [{ instanceId: 'b', row: 2, col: 3 }];
    expect(validatePlacement('a', cells, 2, 2, 5, occupied)).toEqual({ valid: false, reason: 'overlap' });
  });

  it('ignores the moving piece own occupied cells', () => {
    const occupied: OccupiedCell[] = [
      { instanceId: 'a', row: 2, col: 2 },
      { instanceId: 'a', row: 2, col: 3 },
      { instanceId: 'b', row: 4, col: 0 },
    ];
    expect(validatePlacement('a', cells, 2, 2, 5, occupied)).toEqual({ valid: true });
  });
});
