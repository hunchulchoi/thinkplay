import { rotateDirection, rotatePieceCells } from './rotation';
import type { BoardEndpoint, Direction, PieceCell, Placement, PlacementFailure, PlacementValidation, ProblemDefinition, SolutionResult } from './problem';
import type { GridCell } from './placement';

const OPPOSITE: Record<Direction, Direction> = { N: 'S', E: 'W', S: 'N', W: 'E' };
const DELTA: Record<Direction, GridCell> = { N: { row: -1, col: 0 }, E: { row: 0, col: 1 }, S: { row: 1, col: 0 }, W: { row: 0, col: -1 } };

type PlacedCell = PieceCell & { instanceId: string; row: number; col: number };
const coordKey = (row: number, col: number) => `${row}:${col}`;
const nodeKey = (cell: Pick<PlacedCell, 'instanceId' | 'row' | 'col'>) => `${cell.instanceId}@${cell.row}:${cell.col}`;

function placedCells(problem: ProblemDefinition, placement: Placement): PlacedCell[] | null {
  const piece = problem.pieces.find((item) => item.instanceId === placement.instanceId);
  if (!piece || !piece.allowedRotations.includes(placement.rotation)) return null;
  const turns = (placement.rotation / 90) as 0 | 1 | 2 | 3;
  return rotatePieceCells(piece.cells, turns).map((cell) => ({
    instanceId: piece.instanceId,
    row: placement.row + cell.row,
    col: placement.col + cell.col,
    ports: cell.ports.map((port) => rotateDirection(port, turns)),
  }));
}

export function validatePlacement(
  problem: ProblemDefinition,
  candidate: Placement,
  current: readonly Placement[],
): PlacementValidation {
  const piece = problem.pieces.find((item) => item.instanceId === candidate.instanceId);
  if (!piece) return { valid: false, reason: 'unknown-piece' satisfies PlacementFailure };
  if (!piece.allowedRotations.includes(candidate.rotation)) return { valid: false, reason: 'invalid-rotation' };
  const proposed = placedCells(problem, candidate);
  if (!proposed) return { valid: false, reason: 'invalid-rotation' };
  const occupied = new Set<string>();
  for (const placement of current) {
    if (placement.instanceId === candidate.instanceId) continue;
    const cells = placedCells(problem, placement);
    if (!cells) continue;
    for (const cell of cells) occupied.add(coordKey(cell.row, cell.col));
  }
  for (const cell of proposed) {
    if (cell.row < 0 || cell.col < 0 || cell.row >= problem.boardSize || cell.col >= problem.boardSize) {
      return { valid: false, reason: 'outside-board' };
    }
    if (occupied.has(coordKey(cell.row, cell.col))) return { valid: false, reason: 'overlap' };
  }
  return { valid: true, placement: candidate };
}

function endpointNode(endpoint: BoardEndpoint, cellsAt: Map<string, PlacedCell[]>) {
  return (cellsAt.get(coordKey(endpoint.row, endpoint.col)) ?? []).find((cell) => cell.ports.includes(endpoint.port));
}

export function evaluateSolution(problem: ProblemDefinition, placements: readonly Placement[]): SolutionResult {
  const pieceIds = new Set(problem.pieces.map((piece) => piece.instanceId));
  const placementIds = placements.map((placement) => placement.instanceId);
  if (new Set(placementIds).size !== placementIds.length || placementIds.some((id) => !pieceIds.has(id))) {
    return { status: 'incorrect', reason: 'path-not-connected' };
  }
  const placedById = new Map(placements.map((placement) => [placement.instanceId, placement]));
  if (problem.pieces.some((piece) => !placedById.has(piece.instanceId))) {
    return { status: 'incomplete', placed: placedById.size, required: problem.pieces.length };
  }

  const accepted: Placement[] = [];
  const cells: PlacedCell[] = [];
  for (const placement of placements) {
    if (!validatePlacement(problem, placement, accepted).valid) return { status: 'incorrect', reason: 'path-not-connected' };
    accepted.push(placement);
    const transformed = placedCells(problem, placement);
    if (!transformed) return { status: 'incorrect', reason: 'path-not-connected' };
    cells.push(...transformed);
  }

  const cellsAt = new Map<string, PlacedCell[]>();
  for (const cell of cells) {
    const key = coordKey(cell.row, cell.col);
    cellsAt.set(key, [...(cellsAt.get(key) ?? []), cell]);
  }
  const startCell = endpointNode(problem.start, cellsAt);
  const endCell = endpointNode(problem.end, cellsAt);
  if (!startCell || !endCell) return { status: 'incorrect', reason: 'path-not-connected' };

  const adjacency = new Map<string, Set<string>>(cells.map((cell) => [nodeKey(cell), new Set()]));
  for (const cell of cells) {
    for (const port of cell.ports) {
      const delta = DELTA[port];
      const neighborKey = coordKey(cell.row + delta.row, cell.col + delta.col);
      const neighbor = (cellsAt.get(neighborKey) ?? []).find((other) => other.ports.includes(OPPOSITE[port]));
      if (neighbor) {
        adjacency.get(nodeKey(cell))?.add(nodeKey(neighbor));
        adjacency.get(nodeKey(neighbor))?.add(nodeKey(cell));
      }
    }
  }

  const startKey = nodeKey(startCell);
  const endKey = nodeKey(endCell);
  const queue = [startKey];
  const visited = new Set<string>([startKey]);
  const parent = new Map<string, string>();
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    for (const next of adjacency.get(queue[cursor]!) ?? []) {
      if (visited.has(next)) continue;
      visited.add(next);
      parent.set(next, queue[cursor]!);
      queue.push(next);
    }
  }
  if (!visited.has(endKey)) return { status: 'incorrect', reason: 'path-not-connected' };

  const component = cells.filter((cell) => visited.has(nodeKey(cell)));
  if (problem.checkpoints.some((point) => !component.some((cell) => cell.row === point.row && cell.col === point.col))) {
    return { status: 'incorrect', reason: 'checkpoint-missed' };
  }
  if (problem.pieces.some((piece) => !component.some((cell) => cell.instanceId === piece.instanceId))) {
    return { status: 'incorrect', reason: 'piece-unused' };
  }

  for (const cell of cells) {
    for (const port of cell.ports) {
      const neighbor = cellsAt.get(coordKey(cell.row + DELTA[port].row, cell.col + DELTA[port].col))
        ?.some((other) => other.ports.includes(OPPOSITE[port]));
      const isEndpoint = (endpoint: BoardEndpoint) => endpoint.row === cell.row && endpoint.col === cell.col && endpoint.port === port;
      if (!neighbor && !isEndpoint(problem.start) && !isEndpoint(problem.end)) return { status: 'incorrect', reason: 'open-port' };
    }
  }

  const pathKeys = [endKey];
  while (pathKeys[pathKeys.length - 1] !== startKey) {
    const previous = parent.get(pathKeys[pathKeys.length - 1]!);
    if (!previous) return { status: 'incorrect', reason: 'path-not-connected' };
    pathKeys.push(previous);
  }
  pathKeys.reverse();
  return {
    status: 'correct',
    path: pathKeys.map((key) => {
      const cell = cells.find((item) => nodeKey(item) === key)!;
      return { row: cell.row, col: cell.col };
    }),
  };
}
