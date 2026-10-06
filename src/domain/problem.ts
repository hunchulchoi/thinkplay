/** Four cardinal directions used by the connection-path demo rule. */
export const DIRECTIONS = ['N', 'E', 'S', 'W'] as const;
export type Direction = (typeof DIRECTIONS)[number];
export type QuarterTurn = 0 | 90 | 180 | 270;
export type Difficulty = 'easy' | 'medium' | 'hard';

/** Coordinates are relative to a piece's normalized top-left cell. */
export type PieceCell = {
  row: number;
  col: number;
  ports: Direction[];
};

export type PieceDefinition = {
  instanceId: string;
  shapeId: string;
  color: string;
  cells: PieceCell[];
  allowedRotations: QuarterTurn[];
  initialRotation: QuarterTurn;
};

/** Board coordinates are zero-based. Rotation is clockwise from the source shape. */
export type Placement = {
  instanceId: string;
  row: number;
  col: number;
  rotation: QuarterTurn;
};

export type BoardEndpoint = {
  row: number;
  col: number;
  port: Direction;
};

export type ProblemDefinition = {
  schemaVersion: 1;
  id: string;
  title: string;
  difficulty: Difficulty;
  boardSize: 5;
  instruction: string;
  cardAsset?: string;
  ruleType: 'connection-path-v1';
  pieces: PieceDefinition[];
  start: BoardEndpoint;
  end: BoardEndpoint;
  checkpoints: Array<Pick<BoardEndpoint, 'row' | 'col'>>;
  referenceSolutions: Placement[][];
};

export type PlacementFailure =
  | 'unknown-piece'
  | 'already-placed'
  | 'invalid-rotation'
  | 'outside-board'
  | 'overlap';

export type PlacementValidation =
  | { valid: true; placement: Placement }
  | { valid: false; reason: PlacementFailure };

export type SolutionResult =
  | { status: 'incomplete'; placed: number; required: number }
  | { status: 'incorrect'; reason: 'path-not-connected' | 'checkpoint-missed' | 'piece-unused' | 'open-port' }
  | { status: 'correct'; path: Array<{ row: number; col: number }> };

export type GameScreen = 'welcome' | 'problem-list' | 'puzzle' | 'complete';
export type PuzzleSession = {
  screen: GameScreen;
  problemId: string | null;
  placements: Record<string, Placement>;
  selectedPieceId: string | null;
  assessment: 'idle' | 'incomplete' | 'incorrect' | 'correct';
};

/** Implemented by the rule module; pure functions keep it independent of SVG/Canvas. */
export type PuzzleRuleEngine = {
  validatePlacement(
    problem: ProblemDefinition,
    candidate: Placement,
    current: readonly Placement[],
  ): PlacementValidation;
  evaluateSolution(
    problem: ProblemDefinition,
    placements: readonly Placement[],
  ): SolutionResult;
};

export function createPuzzleSession(problemId: string): PuzzleSession {
  return {
    screen: 'puzzle',
    problemId,
    placements: {},
    selectedPieceId: null,
    assessment: 'idle',
  };
}
