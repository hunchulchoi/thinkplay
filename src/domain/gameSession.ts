import { createPuzzleSession, type PuzzleSession, type ProblemDefinition, type Placement } from './problem';
import { evaluateSolution } from './rules';

export function setSessionPlacement(session: PuzzleSession, instanceId: string, placement: Placement | null): PuzzleSession {
  const placements = { ...session.placements };
  if (placement) placements[instanceId] = placement;
  else delete placements[instanceId];
  return { ...session, placements, selectedPieceId: instanceId, assessment: 'idle' };
}

export function assessSession(session: PuzzleSession, problem: ProblemDefinition): PuzzleSession {
  if (session.problemId !== problem.id) return session;
  const result = evaluateSolution(problem, Object.values(session.placements));
  return { ...session, assessment: result.status };
}

export function resetPuzzleSession(_session: PuzzleSession, problemId: string): PuzzleSession {
  return createPuzzleSession(problemId);
}

export function advanceAfterSuccess(session: PuzzleSession, nextProblemId: string | null): PuzzleSession {
  if (session.assessment !== 'correct') return session;
  if (!nextProblemId) return { ...session, screen: 'complete' };
  return createPuzzleSession(nextProblemId);
}

export { createPuzzleSession };
