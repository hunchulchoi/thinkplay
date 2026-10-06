import pz01 from '../content/problems/pz01.json?raw';
import pz02 from '../content/problems/pz02.json?raw';
import pz03 from '../content/problems/pz03.json?raw';
import { describe, expect, it } from 'vitest';
import { advanceAfterSuccess, assessSession, createPuzzleSession, setSessionPlacement } from './gameSession';
import { parseProblem } from './problemSchema';

const fixtures = [pz01, pz02, pz03];
function fixture(source: string) {
  const result = parseProblem(JSON.parse(source));
  if (!result.success) throw new Error(JSON.stringify(result.error.issues));
  return result.data;
}

describe('demo content to session flow', () => {
  it('loads each fixture, preserves an incorrect attempt for editing, and completes the sequence', () => {
    const problems = fixtures.map(fixture);
    let session = createPuzzleSession(problems[0]!.id);

    for (const [index, problem] of problems.entries()) {
      const solution = problem.referenceSolutions[0]!;
      if (index === 0) {
        const wrong = solution.map((placement) => ({ ...placement, col: placement.col + 1 }));
        const wrongSession = wrong.reduce((current, placement) => setSessionPlacement(current, placement.instanceId, placement), session);
        const assessedWrong = assessSession(wrongSession, problem);
        expect(assessedWrong.assessment).toBe('incorrect');
        expect(Object.keys(assessedWrong.placements)).toHaveLength(solution.length);
        session = setSessionPlacement(assessedWrong, solution[0]!.instanceId, null);
        expect(session.assessment).toBe('idle');
      }

      session = solution.reduce((current, placement) => setSessionPlacement(current, placement.instanceId, placement), session);
      const correct = assessSession(session, problem);
      expect(correct.assessment, problem.id).toBe('correct');
      session = advanceAfterSuccess(correct, problems[index + 1]?.id ?? null);
    }

    expect(session.screen).toBe('complete');
  });
});
