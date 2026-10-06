import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { beginDrag, endDrag, moveDrag, type DragSession, type Point } from './input/dragSession';
import { snapPointToGrid } from './domain/placement';
import { nextQuarterTurn, rotatePieceCells, type QuarterTurns } from './domain/rotation';
import { validatePlacement as validatePiecePlacement } from './domain/rules';
import type { Placement, ProblemDefinition } from './domain/problem';

const DESIGN = { width: 420, height: 480, left: 30, top: 20, cell: 60, size: 5 };
const GRID = { size: DESIGN.size, left: DESIGN.left, top: DESIGN.top, cellSize: DESIGN.cell };
type Preview = { instanceId: string; position: Point; rotation: number; valid: boolean };
type Props = {
  renderer: 'pixi' | 'svg';
  problem: ProblemDefinition;
  placements: Record<string, Placement>;
  onPlacementChange: (instanceId: string, placement: Placement | null) => void;
};

function trayPosition(index: number): Point {
  return { x: 45 + (index % 3) * 120, y: 345 + Math.floor(index / 3) * 120 };
}
function pieceCells(problem: ProblemDefinition, instanceId: string, rotation: number) {
  const piece = problem.pieces.find((item) => item.instanceId === instanceId)!;
  return rotatePieceCells(piece.cells, (rotation / 90) as QuarterTurns);
}
function rotationFor(problem: ProblemDefinition, placements: Record<string, Placement>, trayTurns: Record<string, number>, id: string) {
  return placements[id]?.rotation ?? trayTurns[id] ?? problem.pieces.find((piece) => piece.instanceId === id)!.initialRotation;
}
function placementPosition(placement: Placement) {
  return { x: DESIGN.left + placement.col * DESIGN.cell, y: DESIGN.top + placement.row * DESIGN.cell };
}
function candidateAt(problem: ProblemDefinition, instanceId: string, position: Point, rotation: number, placements: Record<string, Placement>) {
  const snapped = snapPointToGrid(position, GRID);
  const candidate: Placement = { instanceId, row: snapped.row, col: snapped.col, rotation: rotation as Placement['rotation'] };
  const current = Object.values(placements).filter((item) => item.instanceId !== instanceId);
  const check = validatePiecePlacement(problem, candidate, current);
  return { candidate, position: { x: snapped.x, y: snapped.y }, valid: check.valid };
}
function drawScene(root: import('pixi.js').Container, pixi: typeof import('pixi.js'), problem: ProblemDefinition, placements: Record<string, Placement>, trayTurns: Record<string, number>, preview: Preview | null, selectedId: string | null) {
  root.removeChildren();
  const grid = new pixi.Graphics();
  grid.roundRect(DESIGN.left, DESIGN.top, DESIGN.cell * DESIGN.size, DESIGN.cell * DESIGN.size, 20).fill({ color: 0xf4f7ee });
  for (let i = 0; i <= DESIGN.size; i += 1) {
    const offset = i * DESIGN.cell;
    grid.moveTo(DESIGN.left + offset, DESIGN.top).lineTo(DESIGN.left + offset, DESIGN.top + DESIGN.cell * DESIGN.size);
    grid.moveTo(DESIGN.left, DESIGN.top + offset).lineTo(DESIGN.left + DESIGN.cell * DESIGN.size, DESIGN.top + offset);
  }
  grid.stroke({ color: 0xb9c6b0, width: 2 });
  grid.roundRect(30, 338, 360, 120 + Math.max(0, Math.ceil(problem.pieces.length / 3) - 1) * 120, 20).fill({ color: 0xf3ead8 });
  grid.stroke({ color: 0xe2d5bd, width: 2 });
  root.addChild(grid);
  const endpoints = new pixi.Graphics();
  endpoints.circle(DESIGN.left + (problem.start.col + 0.5) * DESIGN.cell, DESIGN.top + (problem.start.row + 0.5) * DESIGN.cell, 8).fill({ color: 0x557b59 });
  endpoints.circle(DESIGN.left + (problem.end.col + 0.5) * DESIGN.cell, DESIGN.top + (problem.end.row + 0.5) * DESIGN.cell, 8).fill({ color: 0xd7833f });
  root.addChild(endpoints);
  if (preview) {
    const info = candidateAt(problem, preview.instanceId, preview.position, preview.rotation, placements);
    const hint = new pixi.Graphics();
    for (const cell of pieceCells(problem, preview.instanceId, preview.rotation)) {
      hint.roundRect(info.position.x + cell.col * DESIGN.cell + 3, info.position.y + cell.row * DESIGN.cell + 3, DESIGN.cell - 6, DESIGN.cell - 6, 13).fill({ color: info.valid ? 0xcdebd8 : 0xf5d2c4, alpha: 0.75 });
      hint.roundRect(info.position.x + cell.col * DESIGN.cell + 3, info.position.y + cell.row * DESIGN.cell + 3, DESIGN.cell - 6, DESIGN.cell - 6, 13).stroke({ color: info.valid ? 0x356b46 : 0x963f2e, width: info.valid ? 2 : 5 });
    }
    root.addChild(hint);
  }
  for (const [index, piece] of problem.pieces.entries()) {
    const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
    const placement = placements[piece.instanceId];
    const pos = preview?.instanceId === piece.instanceId ? candidateAt(problem, piece.instanceId, preview.position, preview.rotation, placements).position : placement ? placementPosition(placement) : trayPosition(index);
    const graphic = new pixi.Graphics();
    for (const cell of pieceCells(problem, piece.instanceId, rotation)) graphic.roundRect(pos.x + cell.col * DESIGN.cell + 5, pos.y + cell.row * DESIGN.cell + 5, DESIGN.cell - 10, DESIGN.cell - 10, 15).fill({ color: Number.parseInt(piece.color.slice(1), 16) });
    graphic.stroke({ color: selectedId === piece.instanceId ? 0x456c52 : 0x8a795e, width: selectedId === piece.instanceId ? 4 : 2 });
    root.addChild(graphic);
  }
}

export function Board({ renderer, problem, placements, onPlacementChange }: Props) {
  const [displayPreview, setDisplayPreview] = useState<Preview | null>(null);
  const [trayTurns, setTrayTurns] = useState<Record<string, number>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState('조각을 골라 보드에 놓아 보세요.');
  const currentFrame = useRef({ problem, placements, trayTurns, selectedId });
  const host = useRef<HTMLDivElement>(null);
  const captureTarget = useRef<HTMLDivElement | null>(null);
  const scene = useRef<import('pixi.js').Container | null>(null);
  const pixiModule = useRef<typeof import('pixi.js') | null>(null);
  const session = useRef<DragSession | null>(null);
  const activeId = useRef<string | null>(null);
  const preview = useRef<Preview | null>(null);
  const grabOffset = useRef<Point>({ x: 0, y: 0 });

  useEffect(() => {
    currentFrame.current = { problem, placements, trayTurns, selectedId };
  }, [problem, placements, trayTurns, selectedId]);

  useEffect(() => {
    if (renderer === 'svg' || !host.current) return;
    let cancelled = false;
    let app: import('pixi.js').Application | null = null;
    void import('pixi.js').then(async (pixi) => {
      if (cancelled || !host.current) return;
      pixiModule.current = pixi;
      app = new pixi.Application();
      await app.init({ backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: window.devicePixelRatio || 1, resizeTo: host.current });
      if (cancelled || !host.current) { app.destroy(true); return; }
      host.current.appendChild(app.canvas);
      scene.current = app.stage;
      const frame = currentFrame.current;
      drawScene(app.stage, pixi, frame.problem, frame.placements, frame.trayTurns, preview.current, frame.selectedId);
    });
    return () => { cancelled = true; scene.current = null; pixiModule.current = null; app?.destroy(true, { children: true, texture: true }); };
  }, [renderer, problem]);

  const paint = () => { if (scene.current && pixiModule.current) drawScene(scene.current, pixiModule.current, problem, placements, trayTurns, preview.current, selectedId); };
  useEffect(() => {
    paint();
  });

  useEffect(() => {
    const onResize = () => {
      if (session.current) {
        const pointerId = session.current.pointerId;
        session.current = null;
        activeId.current = null;
        setIsDragging(false);
        const target = captureTarget.current;
        if (target?.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId);
        captureTarget.current = null;
      }
      preview.current = null;
      setDisplayPreview(null);
      paint();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });

  const toDesignPoint = (event: ReactPointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = Math.min(rect.width / DESIGN.width, rect.height / DESIGN.height);
    const xOffset = (rect.width - DESIGN.width * scale) / 2;
    const yOffset = (rect.height - DESIGN.height * scale) / 2;
    return { x: (event.clientX - rect.left - xOffset) / scale, y: (event.clientY - rect.top - yOffset) / scale };
  };
  const pieceAt = (point: Point) => problem.pieces.find((piece, index) => {
    const placement = placements[piece.instanceId];
    const origin = placement ? placementPosition(placement) : trayPosition(index);
    const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
    return pieceCells(problem, piece.instanceId, rotation).some((cell) => point.x >= origin.x + cell.col * DESIGN.cell && point.x <= origin.x + (cell.col + 1) * DESIGN.cell && point.y >= origin.y + cell.row * DESIGN.cell && point.y <= origin.y + (cell.row + 1) * DESIGN.cell);
  });
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const point = toDesignPoint(event);
    const piece = pieceAt(point);
    if (session.current || !piece) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    captureTarget.current = event.currentTarget;
    const existing = placements[piece.instanceId];
    const origin = existing ? placementPosition(existing) : null;
    const topLeft = origin ?? trayPosition(problem.pieces.findIndex((item) => item.instanceId === piece.instanceId));
    setSelectedId(piece.instanceId);
    setIsDragging(true);
    grabOffset.current = { x: point.x - topLeft.x, y: point.y - topLeft.y };
    session.current = beginDrag(event.pointerId, origin, topLeft);
    activeId.current = piece.instanceId;
    event.preventDefault();
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!session.current || session.current.cancelled || event.pointerId !== session.current.pointerId || !activeId.current) return;
    const point = toDesignPoint(event);
    const topLeft = { x: point.x - grabOffset.current.x, y: point.y - grabOffset.current.y };
    session.current = moveDrag(session.current, event.pointerId, topLeft);
    const rotation = rotationFor(problem, placements, trayTurns, activeId.current);
    const candidate = candidateAt(problem, activeId.current, topLeft, rotation, placements);
    preview.current = { instanceId: activeId.current, position: candidate.position, rotation, valid: candidate.valid };
    setDisplayPreview(preview.current);
    paint();
  };
  const finish = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!session.current || session.current.cancelled || event.pointerId !== session.current.pointerId || !activeId.current) return;
    const id = activeId.current;
    const p = toDesignPoint(event);
    const zone = p.x >= 30 && p.x <= 330 && p.y >= 20 && p.y <= 320 ? 'board' : p.x >= 30 && p.x <= 390 && p.y >= 338 && p.y <= 458 ? 'tray' : 'outside';
    const rotation = rotationFor(problem, placements, trayTurns, id);
    let candidate = preview.current;
    if (zone === 'board') {
      const topLeft = { x: p.x - grabOffset.current.x, y: p.y - grabOffset.current.y };
      const found = candidateAt(problem, id, topLeft, rotation, placements);
      candidate = { instanceId: id, position: found.position, rotation, valid: found.valid };
    }
    const active = cancelled ? { ...session.current, cancelled: true } : session.current;
    const result = endDrag(active, event.pointerId, { zone, valid: zone === 'board' && Boolean(candidate?.valid) });
    if (result.status === 'placed' && candidate) {
      const row = Math.round((candidate.position.y - DESIGN.top) / DESIGN.cell);
      const col = Math.round((candidate.position.x - DESIGN.left) / DESIGN.cell);
      onPlacementChange(id, { instanceId: id, row, col, rotation: rotation as Placement['rotation'] });
      setMessage('좋아요. 다른 조각도 이어 보세요.');
    } else if (result.status === 'returned') {
      onPlacementChange(id, null);
      setTrayTurns((current) => ({ ...current, [id]: rotation }));
      setMessage('조각을 트레이로 가져왔어요.');
    } else if (result.status === 'restored') {
      setMessage('놓을 수 없는 자리예요. 조각을 다시 움직여 보세요.');
    }
    session.current = null;
    activeId.current = null;
    captureTarget.current = null;
    preview.current = null;
    setDisplayPreview(null);
    setIsDragging(false);
    paint();
  };
  const rotateSelected = () => {
    if (!selectedId || isDragging) return;
    const oldTurn = rotationFor(problem, placements, trayTurns, selectedId) as Placement['rotation'];
    const next = nextQuarterTurn((oldTurn / 90) as QuarterTurns) * 90 as Placement['rotation'];
    const placement = placements[selectedId];
    if (placement) {
      const candidate = { ...placement, rotation: next };
      const current = Object.values(placements).filter((item) => item.instanceId !== selectedId);
      if (!validatePiecePlacement(problem, candidate, current).valid) {
        setMessage('주변 공간이 부족해 이 방향으로 돌릴 수 없어요.');
        return;
      }
      onPlacementChange(selectedId, candidate);
    } else {
      setTrayTurns((current) => ({ ...current, [selectedId]: next }));
    }
    setMessage('조각을 시계 방향으로 90도 돌렸어요.');
  };
  const svgPreview = displayPreview ? candidateAt(problem, displayPreview.instanceId, displayPreview.position, displayPreview.rotation, placements) : null;

  return <div className="board-frame">
    <div className={`board-stage ${renderer}`} ref={host} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(event) => finish(event, false)} onPointerCancel={(event) => finish(event, true)} onLostPointerCapture={(event) => finish(event, true)} aria-label={`${renderer === 'pixi' ? 'PixiJS canvas' : 'SVG'} 5 by 5 board`}>
      {renderer === 'svg' && <svg viewBox="0 0 420 480" role="img" aria-label="5 by 5 퍼즐 보드와 조각">
        <rect x="30" y="20" width="300" height="300" rx="20" fill="#f4f7ee" />
        <path d={Array.from({ length: 6 }, (_, i) => `M${30 + i * 60} 20V320 M30 ${20 + i * 60}H330`).join(' ')} fill="none" stroke="#b9c6b0" strokeWidth="2" />
        <rect x="30" y="338" width="360" height={120 + Math.max(0, Math.ceil(problem.pieces.length / 3) - 1) * 120} rx="20" fill="#f3ead8" stroke="#e2d5bd" strokeWidth="2" />
        {displayPreview && svgPreview && pieceCells(problem, displayPreview.instanceId, displayPreview.rotation).map((cell, index) => <rect key={`hint-${index}`} x={svgPreview.position.x + cell.col * 60 + 3} y={svgPreview.position.y + cell.row * 60 + 3} width="54" height="54" rx="13" fill={svgPreview.valid ? '#cdebd8' : '#f5d2c4'} stroke={svgPreview.valid ? '#356b46' : '#963f2e'} strokeWidth={svgPreview.valid ? 2 : 5} strokeDasharray={svgPreview.valid ? undefined : '7 4'} opacity=".8" />)}
        {problem.pieces.flatMap((piece, index) => {
          const placement = placements[piece.instanceId];
          const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
          const origin = displayPreview?.instanceId === piece.instanceId && svgPreview ? svgPreview.position : placement ? placementPosition(placement) : trayPosition(index);
          return pieceCells(problem, piece.instanceId, rotation).map((cell, cellIndex) => <rect key={`${piece.instanceId}-${cellIndex}`} x={origin.x + cell.col * 60 + 5} y={origin.y + cell.row * 60 + 5} width="50" height="50" rx="15" fill={piece.color} stroke={selectedId === piece.instanceId ? '#456c52' : '#8a795e'} strokeWidth={selectedId === piece.instanceId ? 4 : 2} />);
        })}
        <circle cx={DESIGN.left + (problem.start.col + 0.5) * DESIGN.cell} cy={DESIGN.top + (problem.start.row + 0.5) * DESIGN.cell} r="8" fill="#557b59" stroke="white" strokeWidth="2" />
        <circle cx={DESIGN.left + (problem.end.col + 0.5) * DESIGN.cell} cy={DESIGN.top + (problem.end.row + 0.5) * DESIGN.cell} r="8" fill="#d7833f" stroke="white" strokeWidth="2" />
      </svg>}
    </div>
    <div className="piece-controls">
      <button type="button" onClick={rotateSelected} disabled={!selectedId || isDragging} aria-label="선택한 조각 시계 방향 90도 회전">↻ 90° 돌리기</button>
      <span aria-live="polite">{message}</span>
    </div>
  </div>;
}
