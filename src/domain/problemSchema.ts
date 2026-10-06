import { z } from 'zod';
import { DIRECTIONS, type ProblemDefinition } from './problem';
import { evaluateSolution } from './rules';

const DirectionSchema = z.enum(DIRECTIONS);
const RotationSchema = z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]);
const CoordinateSchema = z.object({ row: z.number().int().min(0).max(4), col: z.number().int().min(0).max(4) }).strict();
const EndpointSchema = CoordinateSchema.extend({ port: DirectionSchema }).strict();
const CellSchema = z.object({
  row: z.number().int().min(0),
  col: z.number().int().min(0),
  ports: z.array(DirectionSchema).refine((ports) => new Set(ports).size === ports.length, '포트 방향은 중복될 수 없습니다.'),
}).strict();
const PieceSchema = z.object({
  instanceId: z.string().min(1),
  shapeId: z.string().min(1),
  color: z.string().regex(/^#[\da-fA-F]{6}$/),
  cells: z.array(CellSchema).min(1).refine((cells) => new Set(cells.map((cell) => `${cell.row}:${cell.col}`)).size === cells.length, '조각 내부 셀 좌표는 중복될 수 없습니다.'),
  allowedRotations: z.array(RotationSchema).min(1).refine((values) => new Set(values).size === values.length, '회전값은 중복될 수 없습니다.'),
  initialRotation: RotationSchema,
}).strict().refine((piece) => piece.allowedRotations.includes(piece.initialRotation), {
  path: ['initialRotation'], message: '초기 회전값은 허용 회전 목록에 포함되어야 합니다.',
});
const PlacementSchema = z.object({ instanceId: z.string().min(1), row: z.number().int().min(0).max(4), col: z.number().int().min(0).max(4), rotation: RotationSchema }).strict();

const ProblemSchema = z.object({
  schemaVersion: z.literal(1),
  id: z.string().min(1),
  title: z.string().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  boardSize: z.literal(5),
  instruction: z.string(),
  cardAsset: z.string().optional(),
  ruleType: z.literal('connection-path-v1'),
  pieces: z.array(PieceSchema).min(1),
  start: EndpointSchema,
  end: EndpointSchema,
  checkpoints: z.array(CoordinateSchema),
  referenceSolutions: z.array(z.array(PlacementSchema).min(1)).min(1),
}).strict().superRefine((problem, context) => {
  const ids = problem.pieces.map((piece) => piece.instanceId);
  if (new Set(ids).size !== ids.length) {
    context.addIssue({ code: 'custom', path: ['pieces'], message: 'instanceId는 문제 안에서 고유해야 합니다.' });
  }
  for (const [solutionIndex, solution] of problem.referenceSolutions.entries()) {
    const solutionIds = solution.map((placement) => placement.instanceId);
    if (new Set(solutionIds).size !== solutionIds.length || ids.length !== solutionIds.length || ids.some((id) => !solutionIds.includes(id))) {
      context.addIssue({ code: 'custom', path: ['referenceSolutions', solutionIndex], message: '해답마다 각 필수 조각을 정확히 한 번 배치해야 합니다.' });
      continue;
    }
    const result = evaluateSolution(problem as ProblemDefinition, solution as ProblemDefinition['referenceSolutions'][number]);
    if (result.status !== 'correct') {
      context.addIssue({ code: 'custom', path: ['referenceSolutions', solutionIndex], message: `참조 해답이 데모 규칙을 만족하지 않습니다 (${result.status === 'incorrect' ? result.reason : result.status}).` });
    }
  }
});

export type ProblemParseResult = ReturnType<typeof ProblemSchema.safeParse>;

/** Validates untrusted JSON before it reaches the session or renderer. */
export function parseProblem(input: unknown): ProblemParseResult {
  return ProblemSchema.safeParse(input);
}
