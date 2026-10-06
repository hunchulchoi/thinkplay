import { describe, expect, it } from 'vitest';
import { parseProblem } from './problemSchema';

const validProblem = () => ({
  schemaVersion: 1,
  id: 'PZ01',
  title: '길을 이어요',
  difficulty: 'easy',
  boardSize: 5,
  instruction: '시작에서 끝까지 연결해 보세요.',
  ruleType: 'connection-path-v1',
  pieces: [{
    instanceId: 'road', shapeId: 'straight-5', color: '#F5A65B',
    cells: Array.from({ length: 5 }, (_, col) => ({ row: 0, col, ports: ['E', 'W'] })),
    allowedRotations: [0], initialRotation: 0,
  }],
  start: { row: 2, col: 0, port: 'W' },
  end: { row: 2, col: 4, port: 'E' },
  checkpoints: [{ row: 2, col: 2 }],
  referenceSolutions: [[{ instanceId: 'road', row: 2, col: 0, rotation: 0 }]],
});

describe('problem JSON runtime schema', () => {
  it('accepts a structurally valid problem with a rule-valid reference solution', () => {
    expect(parseProblem(validProblem()).success).toBe(true);
  });

  it.each([
    ['schema version', (p: ReturnType<typeof validProblem>) => ({ ...p, schemaVersion: 2 })],
    ['board size', (p: ReturnType<typeof validProblem>) => ({ ...p, boardSize: 6 })],
    ['port name', (p: ReturnType<typeof validProblem>) => ({ ...p, pieces: [{ ...p.pieces[0], cells: [{ row: 0, col: 0, ports: ['NE'] }] }] })],
    ['initial rotation', (p: ReturnType<typeof validProblem>) => ({ ...p, pieces: [{ ...p.pieces[0], allowedRotations: [90] }] })],
    ['out of board endpoint', (p: ReturnType<typeof validProblem>) => ({ ...p, end: { ...p.end, col: 5 } })],
    ['unknown solution piece', (p: ReturnType<typeof validProblem>) => ({ ...p, referenceSolutions: [[{ instanceId: 'ghost', row: 2, col: 0, rotation: 0 }]] })],
    ['rule-invalid reference solution', (p: ReturnType<typeof validProblem>) => ({ ...p, referenceSolutions: [[{ instanceId: 'road', row: 3, col: 0, rotation: 0 }]] })],
    ['unknown field', (p: ReturnType<typeof validProblem>) => ({ ...p, extra: true })],
  ] as const)('rejects invalid %s', (_name, mutate) => {
    expect(parseProblem(mutate(validProblem())).success).toBe(false);
  });

  it('rejects duplicate piece IDs and duplicate cells in one shape', () => {
    const p = validProblem();
    const duplicatedId = { ...p, pieces: [p.pieces[0], { ...p.pieces[0] }] };
    const duplicatedCell = { ...p, pieces: [{ ...p.pieces[0], cells: [p.pieces[0].cells[0], p.pieces[0].cells[0]] }] };
    expect(parseProblem(duplicatedId).success).toBe(false);
    expect(parseProblem(duplicatedCell).success).toBe(false);
  });
});
