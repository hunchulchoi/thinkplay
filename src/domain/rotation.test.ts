import { describe, expect, it } from 'vitest';
import { rotateDirection, rotatePieceCells } from './rotation';

describe('quarter-turn piece rotation', () => {
  const l = [{ row: 0, col: 0 }, { row: 0, col: 1 }, { row: 1, col: 1 }];

  it('rotates cells clockwise and normalizes the top-left origin', () => {
    expect(rotatePieceCells(l, 1)).toEqual([{ row: 0, col: 1 }, { row: 1, col: 1 }, { row: 1, col: 0 }]);
  });

  it('returns the shape to its original cells after four turns', () => {
    expect(rotatePieceCells(rotatePieceCells(rotatePieceCells(rotatePieceCells(l, 1), 1), 1), 1)).toEqual(l);
  });

  it.each([['N', 'E'], ['E', 'S'], ['S', 'W'], ['W', 'N']] as const)(
    'rotates port %s to %s', (from, to) => expect(rotateDirection(from, 1)).toBe(to),
  );
});
