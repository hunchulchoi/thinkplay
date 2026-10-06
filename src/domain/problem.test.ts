import { describe, expect, it } from 'vitest';
import { createPuzzleSession } from './problem';

describe('puzzle session contract', () => {
  it('starts a clean puzzle session for the selected problem', () => {
    expect(createPuzzleSession('PZ01')).toEqual({
      screen: 'puzzle',
      problemId: 'PZ01',
      placements: {},
      selectedPieceId: null,
      assessment: 'idle',
    });
  });
});
