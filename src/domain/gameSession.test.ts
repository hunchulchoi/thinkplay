import { describe, expect, it } from 'vitest';
import { advanceAfterSuccess, assessSession, createPuzzleSession, resetPuzzleSession, setSessionPlacement, placeWithAutoCheck } from './gameSession';
import type { Placement, ProblemDefinition } from './problem';

const problem: ProblemDefinition = {
  schemaVersion: 1, id: 'PZ01', title: 'test', difficulty: 'easy', boardSize: 5, instruction: '', ruleType: 'connection-path-v1',
  pieces: ['a', 'b', 'c'].map((instanceId) => ({ instanceId, shapeId: 'cell', color: '#123456', cells: [{ row: 0, col: 0, ports: ['E', 'W'] as Array<'E' | 'W'> }], allowedRotations: [0], initialRotation: 0 })),
  start: { row: 2, col: 1, port: 'W' }, end: { row: 2, col: 3, port: 'E' }, checkpoints: [], referenceSolutions: [],
};
const solution: Placement[] = ['a', 'b', 'c'].map((instanceId, index) => ({ instanceId, row: 2, col: index + 1, rotation: 0 }));

describe('problem session flow', () => {
  it('starts empty and clears the assessment whenever a piece moves', () => {
    const filled = solution.reduce((session, item) => setSessionPlacement(session, item.instanceId, item), createPuzzleSession('PZ01'));
    const checked = assessSession(filled, problem);
    expect(checked.assessment).toBe('correct');
    expect(setSessionPlacement(checked, 'a', null).assessment).toBe('idle');
  });

  it('keeps wrong and incomplete placements so the child can retry', () => {
    const incomplete = setSessionPlacement(createPuzzleSession('PZ01'), 'a', solution[0]!);
    expect(assessSession(incomplete, problem)).toMatchObject({ assessment: 'incomplete', placements: { a: solution[0] } });
    const wrong = solution.map((item) => ({ ...item, row: item.row + 1 })).reduce((session, item) => setSessionPlacement(session, item.instanceId, item), createPuzzleSession('PZ01'));
    expect(assessSession(wrong, problem)).toMatchObject({ assessment: 'incorrect', placements: wrong.placements });
  });

  it('only advances on a correct result and completes after the final problem', () => {
    const filled = solution.reduce((session, item) => setSessionPlacement(session, item.instanceId, item), createPuzzleSession('PZ01'));
    const checked = assessSession(filled, problem);
    expect(advanceAfterSuccess(checked, 'PZ02')).toEqual(createPuzzleSession('PZ02'));
    expect(advanceAfterSuccess(checked, null).screen).toBe('complete');
    expect(advanceAfterSuccess(filled, 'PZ02')).toBe(filled);
  });

  it('resets to a clean state for the selected problem', () => {
    const filled = solution.reduce((session, item) => setSessionPlacement(session, item.instanceId, item), createPuzzleSession('PZ01'));
    expect(resetPuzzleSession(filled, 'PZ02')).toEqual(createPuzzleSession('PZ02'));
  });

  it('automatically celebrates only a complete connected path, preserving free retries', () => {
   let session = createPuzzleSession(problem.id);
   for (const piece of solution.slice(0, 2)) session = placeWithAutoCheck(session, problem, piece.instanceId, piece);
   expect(session.assessment).toBe('idle');
   session = placeWithAutoCheck(session, problem, 'c', { ...solution[2]!, row: 1 });
   expect(session.assessment).toBe('idle');
   session = placeWithAutoCheck(session, problem, 'c', solution[2]!);
   expect(session.assessment).toBe('correct');
   expect(placeWithAutoCheck(session, problem, 'c', null).assessment).toBe('idle');
 });
});
