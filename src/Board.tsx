import { Celebration } from './Celebration';
import type { SoundEffect } from './audio/soundEffects';
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { beginDrag, endDrag, moveDrag, type DragSession, type Point } from './input/dragSession';
import { snapPointToGrid } from './domain/placement';
import { BOARD_GRID, boardLayout, displayCells, gridCellAt, nextAllowedRotation, roadPath, roadSegments, trayPosition } from './domain/boardPresentation';
import { validatePlacement } from './domain/rules';
import type { Placement, ProblemDefinition, QuarterTurn } from './domain/problem';

const GRID = { size: BOARD_GRID.size, left: BOARD_GRID.left, top: BOARD_GRID.top, cellSize: BOARD_GRID.cell };
type Preview = { instanceId: string; position: Point; rotation: QuarterTurn; valid: boolean };
type Props = {
  renderer: 'pixi' | 'svg';
  problem: ProblemDefinition;
  placements: Record<string, Placement>;
  onPlacementChange: (instanceId: string, placement: Placement | null) => boolean;
  onSound: (effect: SoundEffect) => Promise<void>;
  celebrating: boolean;
  onTrayProgressChange: (hasProgress: boolean) => void;
};

function pieceCells(problem: ProblemDefinition, id: string, rotation: QuarterTurn) {
  return displayCells(problem.pieces.find((piece) => piece.instanceId === id)!, rotation);
}
function rotationFor(problem: ProblemDefinition, placements: Record<string, Placement>, trayTurns: Record<string, QuarterTurn>, id: string) {
  return placements[id]?.rotation ?? trayTurns[id] ?? problem.pieces.find((piece) => piece.instanceId === id)!.initialRotation;
}
function placementPosition(placement: Placement) {
  return { x: BOARD_GRID.left + placement.col * 60, y: BOARD_GRID.top + placement.row * 60 };
}
function candidateAt(problem: ProblemDefinition, id: string, position: Point, rotation: QuarterTurn, placements: Record<string, Placement>) {
  const snapped = snapPointToGrid(position, GRID);
  const candidate: Placement = { instanceId: id, row: snapped.row, col: snapped.col, rotation };
  const check = validatePlacement(problem, candidate, Object.values(placements));
  return { candidate, position: { x: snapped.x, y: snapped.y }, valid: check.valid, reason: check.valid ? null : check.reason };
}
function drawScene(root: import('pixi.js').Container, pixi: typeof import('pixi.js'), problem: ProblemDefinition, placements: Record<string, Placement>, trayTurns: Record<string, QuarterTurn>, preview: Preview | null, selectedId: string | null, width: number, wide: boolean) {
  for (const child of root.removeChildren()) child.destroy();
  const layout = boardLayout(problem, wide);
  root.scale.set(width / layout.width);
  const grid = new pixi.Graphics();
  grid.roundRect(16, 40, 300, 300, 12).fill({ color: 0xf4f7ee });
  for (let i = 0; i <= 5; i++) {
    grid.moveTo(16 + i * 60, 40).lineTo(16 + i * 60, 340);
    grid.moveTo(16, 40 + i * 60).lineTo(316, 40 + i * 60);
  }
  grid.stroke({ color: 0xc4ceb9, width: 1.5 });
  grid.roundRect(layout.tray.left, layout.tray.top, layout.tray.width, layout.tray.height, 20).fill({ color: 0xf1eadc });
  root.addChild(grid);
  if (preview) {
    const info = candidateAt(problem, preview.instanceId, preview.position, preview.rotation, placements);
    const hint = new pixi.Graphics();
    for (const cell of pieceCells(problem, preview.instanceId, preview.rotation)) {
      hint.roundRect(info.position.x + cell.col * 60 + 2, info.position.y + cell.row * 60 + 2, 56, 56, 10)
        .fill({ color: info.valid ? 0xcdebd8 : 0xf5d2c4 }).stroke({ color: info.valid ? 0x356b46 : 0x963f2e, width: info.valid ? 2 : 4 });
    }
    root.addChild(hint);
  }
  for (const [index, piece] of problem.pieces.entries()) {
    const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
    const placement = placements[piece.instanceId];
    const origin = preview?.instanceId === piece.instanceId ? preview.position : placement ? placementPosition(placement) : trayPosition(problem, index, rotation, wide);
    const graphic = new pixi.Graphics();
    for (const cell of pieceCells(problem, piece.instanceId, rotation)) {
      const x = origin.x + cell.col * 60;
      const y = origin.y + cell.row * 60;
      graphic.roundRect(x + 4, y + 4, 52, 52, 12).fill(Number.parseInt(piece.color.slice(1), 16)).stroke({ color: selectedId === piece.instanceId ? 0x243b2b : 0x8a795e, width: selectedId === piece.instanceId ? 4 : 1 });
      for (const segment of roadSegments(cell.ports, { x: x + 30, y: y + 30 })) {
        graphic.moveTo(segment.from.x, segment.from.y).lineTo(segment.to.x, segment.to.y).stroke({ color: 0xffffff, width: 8 });
      }
    }
    root.addChild(graphic);
  }
  const markers = new pixi.Graphics();
  for (const [endpoint, color] of [[problem.start, 0x456c52], [problem.end, 0xd7833f]] as const) {
    markers.circle(16 + (endpoint.col + 0.5) * 60, 40 + (endpoint.row + 0.5) * 60, 12).fill(color).stroke({ color: 0xffffff, width: 2 });
  }
  for (const point of problem.checkpoints) markers.star(16 + (point.col + 0.5) * 60, 40 + (point.row + 0.5) * 60, 4, 9).fill(0xe9bc50);
  root.addChild(markers);
}

export function Board({ renderer, problem, placements, onPlacementChange, onSound, celebrating, onTrayProgressChange }: Props) {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1000px) and (orientation: landscape)').matches);
  const layout = boardLayout(problem, wide);
  const [displayPreview, setDisplayPreview] = useState<Preview | null>(null);
  const [trayTurns, setTrayTurns] = useState<Record<string, QuarterTurn>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [message, setMessage] = useState('조각을 고른 뒤 빈칸을 누르거나, 끌어서 놓아 보세요.');
  const currentFrame = useRef({ problem, placements, trayTurns, selectedId, wide });
  const host = useRef<HTMLDivElement>(null);
  const captureTarget = useRef<HTMLDivElement | null>(null);
  const scene = useRef<import('pixi.js').Container | null>(null);
  const pixiModule = useRef<typeof import('pixi.js') | null>(null);
  const session = useRef<DragSession | null>(null);
  const activeId = useRef<string | null>(null);
  const preview = useRef<Preview | null>(null);
  const grabOffset = useRef<Point>({ x: 0, y: 0 });
  const pointerStart = useRef<Point>({ x: 0, y: 0 });
  const moved = useRef(false);

  useEffect(() => {
    onTrayProgressChange(problem.pieces.some((piece) => (trayTurns[piece.instanceId] ?? piece.initialRotation) !== piece.initialRotation));
  }, [problem, trayTurns, onTrayProgressChange]);

  useEffect(() => { currentFrame.current = { problem, placements, trayTurns, selectedId, wide }; }, [problem, placements, trayTurns, selectedId, wide]);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1000px) and (orientation: landscape)');
    const update = () => setWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (renderer === 'svg' || !host.current) return;
    let cancelled = false;
    let initialized = false;
    let app: import('pixi.js').Application | null = null;
    void import('pixi.js').then(async (pixi) => {
      if (cancelled || !host.current) return;
      app = new pixi.Application();
      await app.init({ backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: window.devicePixelRatio || 1, resizeTo: host.current });
      initialized = true;
      if (cancelled || !host.current) { app.destroy(true); return; }
      pixiModule.current = pixi;
      host.current.appendChild(app.canvas);
      scene.current = app.stage;
      const frame = currentFrame.current;
      drawScene(app.stage, pixi, frame.problem, frame.placements, frame.trayTurns, preview.current, frame.selectedId, host.current.clientWidth, frame.wide);
    });
    return () => { cancelled = true; scene.current = null; pixiModule.current = null; if (initialized) app?.destroy(true, { children: true, texture: true }); };
  }, [renderer, problem, wide]);

  const paint = () => {
    if (scene.current && pixiModule.current && host.current) drawScene(scene.current, pixiModule.current, problem, placements, trayTurns, preview.current, selectedId, host.current.clientWidth, wide);
  };
  useEffect(() => { paint(); });
  const clearDrag = () => {
    const pointerId = session.current?.pointerId;
    session.current = null;
    activeId.current = null;
    preview.current = null;
    setDisplayPreview(null);
    setIsDragging(false);
    if (pointerId !== undefined && captureTarget.current?.hasPointerCapture(pointerId)) captureTarget.current.releasePointerCapture(pointerId);
    captureTarget.current = null;
  };
  useEffect(() => {
    const onResize = () => { clearDrag(); paint(); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  });
  const toDesignPoint = (event: ReactPointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - rect.left - event.currentTarget.clientLeft) * layout.width / event.currentTarget.clientWidth, y: (event.clientY - rect.top - event.currentTarget.clientTop) * layout.height / event.currentTarget.clientHeight };
  };
  const pieceAt = (point: Point) => problem.pieces.find((piece, index) => {
    const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
    const origin = placements[piece.instanceId] ? placementPosition(placements[piece.instanceId]!) : trayPosition(problem, index, rotation, wide);
    return pieceCells(problem, piece.instanceId, rotation).some((cell) => point.x >= origin.x + cell.col * 60 && point.x < origin.x + (cell.col + 1) * 60 && point.y >= origin.y + cell.row * 60 && point.y < origin.y + (cell.row + 1) * 60);
  });
  const placeInCell = (row: number, col: number) => {
    if (!selectedId || isDragging) return;
    const rotation = rotationFor(problem, placements, trayTurns, selectedId);
    const candidate: Placement = { instanceId: selectedId, row, col, rotation };
    const check = validatePlacement(problem, candidate, Object.values(placements));
    if (!check.valid) {
      setMessage(check.reason === 'overlap' ? '다른 조각이 있는 자리예요. 빈칸을 골라 주세요.' : '조각 전체가 들어가도록 보드 안쪽을 골라 주세요.');
      return;
    }
    if (!onPlacementChange(selectedId, candidate)) void onSound('place');
    setMessage('놓았어요! 길의 선이 서로 이어지는지 살펴보세요.');
  };
  const selectPiece = (id: string) => {
    void onSound('select');
    setSelectedId(id);
    const number = problem.pieces.findIndex((piece) => piece.instanceId === id) + 1;
    setMessage(`${number}번 조각을 골랐어요. 놓을 빈칸을 눌러 주세요.`);
  };
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || session.current) return;
    const point = toDesignPoint(event);
    const piece = pieceAt(point);
    if (!piece) {
      const cell = gridCellAt(point);
      if (cell) placeInCell(cell.row, cell.col);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    captureTarget.current = event.currentTarget;
    const existing = placements[piece.instanceId];
    const origin = existing ? placementPosition(existing) : null;
    const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
    const topLeft = origin ?? trayPosition(problem, problem.pieces.indexOf(piece), rotation, wide);
    selectPiece(piece.instanceId);
    setIsDragging(true);
    grabOffset.current = { x: point.x - topLeft.x, y: point.y - topLeft.y };
    pointerStart.current = point;
    moved.current = false;
    session.current = beginDrag(event.pointerId, origin, topLeft);
    activeId.current = piece.instanceId;
    event.preventDefault();
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!session.current || event.pointerId !== session.current.pointerId || !activeId.current) return;
    const point = toDesignPoint(event);
    if (!moved.current && Math.hypot(point.x - pointerStart.current.x, point.y - pointerStart.current.y) < 6) return;
    moved.current = true;
    setIsDragging(true);
    const topLeft = { x: point.x - grabOffset.current.x, y: point.y - grabOffset.current.y };
    session.current = moveDrag(session.current, event.pointerId, topLeft);
    const rotation = rotationFor(problem, placements, trayTurns, activeId.current);
    const candidate = candidateAt(problem, activeId.current, topLeft, rotation, placements);
    preview.current = { instanceId: activeId.current, position: candidate.position, rotation, valid: candidate.valid };
    setDisplayPreview(preview.current);
  };
  const finish = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    if (!session.current || event.pointerId !== session.current.pointerId || !activeId.current) return;
    if (!moved.current) { clearDrag(); return; }
    const id = activeId.current;
    const point = toDesignPoint(event);
    const zone = gridCellAt(point) ? 'board' : point.x >= layout.tray.left && point.x < layout.tray.left + layout.tray.width && point.y >= layout.tray.top && point.y < layout.tray.top + layout.tray.height ? 'tray' : 'outside';
    const rotation = rotationFor(problem, placements, trayTurns, id);
    const candidate = candidateAt(problem, id, { x: point.x - grabOffset.current.x, y: point.y - grabOffset.current.y }, rotation, placements);
    const result = endDrag(cancelled ? { ...session.current, cancelled: true } : session.current, event.pointerId, { zone, valid: candidate.valid });
    if (result.status === 'placed') {
      if (!onPlacementChange(id, candidate.candidate)) void onSound('place');
      setMessage('놓았어요! 길의 선이 서로 이어지는지 살펴보세요.');
    } else if (result.status === 'returned') {
      onPlacementChange(id, null);
      void onSound('return');
      setTrayTurns((current) => ({ ...current, [id]: rotation }));
      setMessage('조각을 트레이로 가져왔어요. 다시 놓아 볼까요?');
    } else {
      setMessage(cancelled ? '움직임을 멈췄어요. 원래 자리에서 다시 해보세요.' : '그 자리에는 놓을 수 없어요. 원래 자리로 돌아왔어요.');
    }
    clearDrag();
  };
  const selectedPiece = problem.pieces.find((piece) => piece.instanceId === selectedId);
  const selectedRotation = selectedId ? rotationFor(problem, placements, trayTurns, selectedId) : 0;
  const nextRotation = selectedPiece ? nextAllowedRotation(selectedPiece, selectedRotation) : null;
  const rotateSelected = () => {
    if (!selectedId || isDragging || nextRotation === null) return;
    const placement = placements[selectedId];
    let correct = false;
    if (placement) {
      const candidate = { ...placement, rotation: nextRotation };
      if (!validatePlacement(problem, candidate, Object.values(placements)).valid) {
        setMessage('돌릴 공간이 부족해요. 빈 곳으로 옮기거나 트레이에서 돌려 보세요.');
        return;
      }
      correct = onPlacementChange(selectedId, candidate);
    } else setTrayTurns((current) => ({ ...current, [selectedId]: nextRotation }));
    if (!correct) void onSound('rotate');
    setMessage('돌렸어요. 조각 위 길의 방향도 함께 바뀌었어요.');
  };
  const returnSelected = () => {
    if (!selectedId || !placements[selectedId] || isDragging) return;
    setTrayTurns((current) => ({ ...current, [selectedId]: selectedRotation }));
    onPlacementChange(selectedId, null);
    void onSound('return');
    setMessage('조각을 트레이로 가져왔어요. 다시 놓아 볼까요?');
  };

  return <div className={`board-frame ${wide ? 'wide' : ''}`}>
    <div className="board-legend"><span>시작 <b>●</b> → 끝 <b>◎</b></span>{problem.checkpoints.length > 0 && <span>✦ 별도 지나가요</span>}</div>
    <div className="board-surface">
    <div className={`board-stage ${renderer} ${isDragging ? 'dragging' : ''}`} style={renderer === 'pixi' ? { aspectRatio: `${layout.width}/${layout.height}` } : undefined} ref={host} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={(event) => finish(event, false)} onPointerCancel={(event) => finish(event, true)} onLostPointerCapture={(event) => finish(event, true)}>
      {celebrating && <Celebration style={{ left: `${BOARD_GRID.left / layout.width * 100}%`, top: `${BOARD_GRID.top / layout.height * 100}%`, width: `${BOARD_GRID.cell * BOARD_GRID.size / layout.width * 100}%`, height: `${BOARD_GRID.cell * BOARD_GRID.size / layout.height * 100}%` }} />}
      {renderer === 'svg' && <svg viewBox={`0 0 ${layout.width} ${layout.height}`} role="group" aria-label="퍼즐 보드와 조각 트레이">
        <rect x="10" y="34" width="312" height="312" rx="18" fill="#e9e1f3" stroke="#dacbe7" strokeWidth="2" />
        <text x="26" y="24" className="board-sticker" pointerEvents="none">✿</text><text x={layout.width - 25} y="24" className="board-sticker" pointerEvents="none">✦</text>
        {Array.from({ length: 25 }, (_, index) => {
          const row = Math.floor(index / 5), col = index % 5;
          return <rect className="grid-cell" key={index} x={16 + col * 60} y={40 + row * 60} width="60" height="60" rx="10" fill={(row + col) % 2 === 0 ? '#fff9f1' : '#f4f8ed'} stroke="#ded4e5" strokeWidth="2" role="button" tabIndex={selectedId ? 0 : -1} aria-label={`${row + 1}행 ${col + 1}열에 놓기`} aria-disabled={!selectedId || isDragging} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); placeInCell(row, col); } }} />;
        })}
        <rect x={layout.tray.left} y={layout.tray.top} width={layout.tray.width} height={layout.tray.height} rx="22" fill="#fff0d7" stroke="#e7cfac" strokeWidth="1.5" strokeDasharray="5 4" />
        <text x={layout.tray.left + layout.tray.width / 2} y={layout.tray.top - 12} textAnchor="middle" className="tray-title">조각 친구들을 골라 보세요</text>
        {Object.keys(placements).length === problem.pieces.length && !displayPreview ? <text className="tray-empty" x={layout.tray.left + layout.tray.width / 2} y={layout.tray.top + layout.tray.height / 2 + 5} textAnchor="middle" pointerEvents="none">모든 조각을 놓았어요 ✓</text> : problem.pieces.map((piece, index) => <text key={piece.instanceId} x={layout.slots[index]!.left + layout.slots[index]!.width / 2} y={layout.slots[index]!.top + 20} textAnchor="middle" className="tray-number">{index + 1}번 {placements[piece.instanceId] ? '✓' : ''}</text>)}
        {displayPreview && pieceCells(problem, displayPreview.instanceId, displayPreview.rotation).map((cell, index) => <rect key={`hint-${index}`} x={displayPreview.position.x + cell.col * 60 + 2} y={displayPreview.position.y + cell.row * 60 + 2} width="56" height="56" rx="10" fill={displayPreview.valid ? '#cdebd8' : '#f5d2c4'} stroke={displayPreview.valid ? '#356b46' : '#963f2e'} strokeWidth={displayPreview.valid ? 2 : 4} strokeDasharray={displayPreview.valid ? undefined : '6 4'} />)}
        {problem.pieces.map((piece, index) => {
          const rotation = rotationFor(problem, placements, trayTurns, piece.instanceId);
          const origin = displayPreview?.instanceId === piece.instanceId ? displayPreview.position : placements[piece.instanceId] ? placementPosition(placements[piece.instanceId]!) : trayPosition(problem, index, rotation, wide);
          return <g key={piece.instanceId} data-piece={piece.instanceId} pointerEvents="none">{pieceCells(problem, piece.instanceId, rotation).map((cell, cellIndex) => {
            const x = origin.x + cell.col * 60, y = origin.y + cell.row * 60;
            const path = roadPath(cell.ports, { x: x + 30, y: y + 30 });
            return <g key={cellIndex}><rect x={x + 4} y={y + 7} width="52" height="52" rx="15" fill="#6c5869" opacity=".17"/><rect className="piece-cell" x={x + 4} y={y + 4} width="52" height="52" rx="15" fill={piece.color} stroke={selectedId === piece.instanceId ? '#69529a' : '#b0977d'} strokeWidth={selectedId === piece.instanceId ? 4 : 1.5}/><path d={`M${x + 15} ${y + 12}H${x + 35}`} stroke="white" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round"/><path d={path} fill="none" stroke="#67556e" strokeOpacity=".3" strokeWidth="13"/><path className="piece-road" data-ports={cell.ports.join(' ')} d={path} fill="none" stroke="white" strokeWidth="9" strokeLinecap="round"/></g>;
          })}</g>;
        })}
        {([{ point: problem.start, text: '시작', color: '#456c52' }, { point: problem.end, text: '끝', color: '#c67831' }]).map(({ point: endpoint, text, color }, index) => {
          const x = 16 + (endpoint.col + 0.5) * 60, y = 40 + (endpoint.row + 0.5) * 60;
          return <g key={index} pointerEvents="none"><circle cx={x} cy={y} r="16" fill={color} stroke="white" strokeWidth="2"/><text x={x} y={y + 4} textAnchor="middle" fill="white" fontSize="10" fontWeight="700">{text}</text></g>;
        })}
        {problem.checkpoints.map((point, index) => <text key={index} x={16 + (point.col + 0.5) * 60} y={40 + (point.row + 0.5) * 60 + 7} pointerEvents="none" textAnchor="middle" fill="#af770b" stroke="#fffbea" strokeWidth="2" paintOrder="stroke" fontSize="25" aria-label="경유점">✦</text>)}
      </svg>}
    </div>
    <div className="board-controls" style={wide ? { left: `${layout.tray.left / layout.width * 100}%`, width: `${layout.tray.width / layout.width * 100}%`, top: `${(layout.tray.top + layout.tray.height + 6) / layout.height * 100}%` } : undefined}>
    <div className="piece-picker" role="group" aria-label="조각 선택">{problem.pieces.map((piece, index) => <button key={piece.instanceId} type="button" className={selectedId === piece.instanceId ? 'selected' : ''} aria-label={`조각 ${index + 1} 선택`} aria-pressed={selectedId === piece.instanceId} onClick={() => selectPiece(piece.instanceId)} disabled={isDragging}><i style={{ background: piece.color }} aria-hidden="true"/>{index + 1}번{placements[piece.instanceId] && <span aria-label="배치됨">✓</span>}</button>)}</div>
    <div className="piece-controls">
      {nextRotation !== null && <button type="button" onClick={rotateSelected} disabled={isDragging} aria-label="선택한 조각 회전">↻ 돌리기</button>}
      {selectedId && <button type="button" className="tray-return" onClick={returnSelected} disabled={!placements[selectedId] || isDragging} aria-label="선택한 조각 트레이로">↓ 트레이로</button>}
      {selectedPiece && nextRotation === null && <span>이 조각은 그대로 놓아요.</span>}
    </div>
    </div>
    </div>
    <p className="board-status" role="status">{displayPreview ? displayPreview.valid ? '여기에 놓을 수 있어요 ✓' : '여기는 자리가 부족해요. 다른 칸을 골라 주세요.' : message}</p>
  </div>;
}
