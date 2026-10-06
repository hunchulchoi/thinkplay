import { describe, expect, it } from 'vitest';
import { evaluateSolution, validatePlacement } from './rules';
import type { Placement, ProblemDefinition, PieceDefinition } from './problem';

function piece(instanceId: string, ports: Array<'N' | 'E' | 'S' | 'W'> = ['E', 'W']): PieceDefinition {
  return { instanceId, shapeId: 'cell', color: '#88aa88', cells: [{ row: 0, col: 0, ports }], allowedRotations: [0, 90, 180, 270], initialRotation: 0 };
}
function problem(pieces: PieceDefinition[], checkpoints: Array<{ row: number; col: number }> = []): ProblemDefinition {
  return { schemaVersion: 1, id: 'test', title: 'test', difficulty: 'easy', boardSize: 5, instruction: '', ruleType: 'connection-path-v1', pieces, start: { row: 2, col: 1, port: 'W' }, end: { row: 2, col: 3, port: 'E' }, checkpoints, referenceSolutions: [] };
}
const line: Placement[] = [
  { instanceId: 'a', row: 2, col: 1, rotation: 0 },
  { instanceId: 'b', row: 2, col: 2, rotation: 0 },
  { instanceId: 'c', row: 2, col: 3, rotation: 0 },
];
const three = problem([piece('a'), piece('b'), piece('c')], [{ row: 2, col: 2 }]);

describe('connection path rule', () => {
  it('accepts a complete endpoint path that crosses every checkpoint', () => {
    expect(evaluateSolution(three, line)).toMatchObject({ status: 'correct' });
  });

  it('reports incomplete while required pieces remain in the tray', () => {
    expect(evaluateSolution(three, line.slice(0, 2))).toMatchObject({ status: 'incomplete', placed: 2, required: 3 });
  });

  it('rejects a disconnected endpoint path', () => {
    expect(evaluateSolution(three, [line[0], line[1], { ...line[2], row: 3 }])).toEqual({ status: 'incorrect', reason: 'path-not-connected' });
  });

  it('rejects a path that misses a checkpoint', () => {
    const withRemoteCheckpoint = problem([piece('a'), piece('b'), piece('c')], [{ row: 1, col: 2 }]);
    expect(evaluateSolution(withRemoteCheckpoint, line)).toEqual({ status: 'incorrect', reason: 'checkpoint-missed' });
  });

  it('rejects required pieces that are not in the solution path', () => {
    const withUnused = problem([piece('a'), piece('b'), piece('c'), piece('extra', [])]);
    const placements = [...line, { instanceId: 'extra', row: 4, col: 4, rotation: 0 as const }];
    expect(evaluateSolution(withUnused, placements)).toEqual({ status: 'incorrect', reason: 'piece-unused' });
  });

  it('rejects unmatched ports other than the designated endpoints', () => {
    const openPiece = { ...piece('b'), cells: [{ row: 0, col: 0, ports: ['N', 'E', 'W'] as Array<'N' | 'E' | 'W'> }] };
    expect(evaluateSolution(problem([piece('a'), openPiece, piece('c')]), line)).toEqual({ status: 'incorrect', reason: 'open-port' });
  });

  it('accepts another arrangement that follows the rule instead of matching a saved layout', () => {
    const alternate = [line[2], line[1], line[0]];
    const puzzle = { ...three, referenceSolutions: [line] };
    expect(evaluateSolution(puzzle, alternate).status).toBe('correct');
  });

  it('rotates cell ports with geometry', () => {
    const northSouth = { ...piece('a'), cells: [{ row: 0, col: 0, ports: ['N', 'S'] as Array<'N' | 'S'> }] };
    const oneCell = { ...problem([northSouth]), start: { row: 2, col: 2, port: 'W' as const }, end: { row: 2, col: 2, port: 'E' as const } };
    expect(evaluateSolution(oneCell, [{ instanceId: 'a', row: 2, col: 2, rotation: 90 }]).status).toBe('correct');
  });

  it('rejects overlaps and board edges while ignoring the moving piece own cells', () => {
    expect(validatePlacement(three, line[0], line)).toEqual({ valid: true, placement: line[0] });
    const twoCell = { ...piece('a'), cells: [{ row: 0, col: 0, ports: ['E', 'W'] as Array<'E' | 'W'> }, { row: 0, col: 1, ports: ['E', 'W'] as Array<'E' | 'W'> }] };
    const edgeProblem = problem([twoCell]);
    expect(validatePlacement(edgeProblem, { instanceId: 'a', row: 2, col: 4, rotation: 0 }, [])).toEqual({ valid: false, reason: 'outside-board' });
    expect(validatePlacement(three, { ...line[0], col: 2 }, line)).toEqual({ valid: false, reason: 'overlap' });
  });
});
