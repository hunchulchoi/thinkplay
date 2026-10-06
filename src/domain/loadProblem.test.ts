import { describe, expect, it, vi } from 'vitest';
import { loadProblem, ProblemLoadError } from './loadProblem';

const validJson = {
  schemaVersion: 1, id: 'PZ01', title: '길을 이어요', difficulty: 'easy', boardSize: 5, instruction: '', ruleType: 'connection-path-v1',
  pieces: [{ instanceId: 'road', shapeId: 'straight-5', color: '#F5A65B', cells: Array.from({ length: 5 }, (_, col) => ({ row: 0, col, ports: ['E', 'W'] })), allowedRotations: [0], initialRotation: 0 }],
  start: { row: 2, col: 0, port: 'W' }, end: { row: 2, col: 4, port: 'E' }, checkpoints: [], referenceSolutions: [[{ instanceId: 'road', row: 2, col: 0, rotation: 0 }]],
};
const response = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 404, json: async () => body }) as Response;

describe('problem loader recovery', () => {
  it('returns a typed, rule-validated problem', async () => {
    const fetcher = vi.fn(async () => response(validJson));
    await expect(loadProblem('/problems/pz01.json', fetcher)).resolves.toMatchObject({ id: 'PZ01' });
  });

  it('classifies unavailable assets without leaking a raw fetch error', async () => {
    await expect(loadProblem('/missing.json', async () => response({}, false))).rejects.toMatchObject({ kind: 'network' });
  });

  it('classifies malformed JSON separately', async () => {
    await expect(loadProblem('/broken.json', async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); } }) as unknown as Response)).rejects.toMatchObject({ kind: 'invalid-json' });
  });

  it('rejects schema or reference-solution errors before use', async () => {
    await expect(loadProblem('/bad.json', async () => response({ ...validJson, id: '' }))).rejects.toBeInstanceOf(ProblemLoadError);
  });
});
