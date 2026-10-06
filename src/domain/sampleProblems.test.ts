import pz01 from '../content/problems/pz01.json?raw';
import pz02 from '../content/problems/pz02.json?raw';
import pz03 from '../content/problems/pz03.json?raw';
import { describe, expect, it } from 'vitest';
import { evaluateSolution } from './rules';
import { parseProblem } from './problemSchema';
import { rotatePieceCells } from './rotation';
import type { Placement, ProblemDefinition } from './problem';

function readProblem(id: string) {
  const source = { PZ01: pz01, PZ02: pz02, PZ03: pz03 }[id as 'PZ01' | 'PZ02' | 'PZ03'];
  return JSON.parse(source) as unknown;
}
function validated(id: string) {
  const parsed = parseProblem(readProblem(id));
  expect(parsed.success, parsed.success ? '' : JSON.stringify(parsed.error.issues)).toBe(true);
  if (!parsed.success) throw new Error('Invalid fixture');
  return parsed.data as ProblemDefinition;
}
const noRotation = (problem: ProblemDefinition): Placement[] => problem.referenceSolutions[0]!.map((placement) => ({ ...placement, rotation: 0 }));

describe('three original sample puzzles', () => {
  it('provides a rule-valid basic path and an incorrect retry fixture', () => {
    const p = validated('PZ01');
    expect(evaluateSolution(p, p.referenceSolutions[0]!).status).toBe('correct');
    expect(evaluateSolution(p, p.referenceSolutions[0]!.map((placement) => ({ ...placement, col: placement.col + 1 }))).status).toBe('incorrect');
  });

  it('requires a quarter turn in the rotation puzzle', () => {
    const p = validated('PZ02');
    const turningPiece = p.pieces.find((piece) => piece.instanceId === 'turn')!;
    expect(turningPiece.cells).toHaveLength(2);
    expect(rotatePieceCells(turningPiece.cells, 0).map(({ row, col }) => [row, col])).toEqual([[0, 0], [1, 0]]);
    expect(rotatePieceCells(turningPiece.cells, 1).map(({ row, col }) => [row, col])).toEqual([[0, 1], [0, 0]]);
    expect(evaluateSolution(p, p.referenceSolutions[0]!).status).toBe('correct');
    expect(evaluateSolution(p, noRotation(p))).toMatchObject({ status: 'incorrect', reason: 'path-not-connected' });
  });

  it('accepts two distinct solutions to the multi-solution puzzle', () => {
    const p = validated('PZ03');
    expect(p.referenceSolutions.length).toBeGreaterThanOrEqual(2);
    expect(new Set(p.referenceSolutions.map((solution) => JSON.stringify(solution))).size).toBeGreaterThanOrEqual(2);
    for (const solution of p.referenceSolutions) expect(evaluateSolution(p, solution).status).toBe('correct');
    const broken = p.referenceSolutions[0]!.map((placement) => placement.instanceId === 'single-b' ? { ...placement, row: 3 } : placement);
    expect(evaluateSolution(p, broken).status).toBe('incorrect');
  });
});
