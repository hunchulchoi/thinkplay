export type Point = { x: number; y: number };
export type DropTarget = { zone: 'board' | 'tray' | 'outside'; valid: boolean };
export type DragSession = {
  pointerId: number;
  origin: Point | null;
  current: Point;
  cancelled?: boolean;
};
export type DragResult = {
  status: 'placed' | 'returned' | 'restored' | 'ignored';
  position: Point | null;
};

export function beginDrag(pointerId: number, origin: Point | null, current: Point): DragSession {
  return { pointerId, origin, current };
}

export function moveDrag(session: DragSession, pointerId: number, current: Point): DragSession {
  return pointerId === session.pointerId ? { ...session, current } : session;
}

export function endDrag(session: DragSession, pointerId: number, target: DropTarget): DragResult {
  if (pointerId !== session.pointerId) return { status: 'ignored', position: session.origin };
  if (session.cancelled || target.zone === 'outside' || (target.zone === 'board' && !target.valid)) {
    return { status: 'restored', position: session.origin };
  }
  if (target.zone === 'tray') return { status: 'returned', position: null };
  return { status: 'placed', position: session.current };
}
