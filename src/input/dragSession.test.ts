import { describe, expect, it } from 'vitest';
import { beginDrag, endDrag, moveDrag, type DragSession } from './dragSession';

const point = (x: number, y: number) => ({ x, y });
const start = () => beginDrag(7, point(2, 3), point(8, 9));

describe('drag session pointer contract', () => {
  it('tracks only its active pointer', () => {
    const moved = moveDrag(start(), 7, point(20, 21));
    expect(moved.current).toEqual(point(20, 21));
    expect(moveDrag(moved, 8, point(0, 0))).toBe(moved);
  });

  it('commits a valid board drop at the snapped position', () => {
    const session = moveDrag(start(), 7, point(20, 21));
    expect(endDrag(session, 7, { zone: 'board', valid: true })).toEqual({
      status: 'placed',
      position: point(20, 21),
    });
  });

  it.each([
    { zone: 'outside' as const, valid: false },
    { zone: 'board' as const, valid: false },
  ])('restores the origin on a cancelled or invalid drop', (target) => {
    expect(endDrag(start(), 7, target)).toEqual({
      status: 'restored',
      position: point(2, 3),
    });
  });

  it('returns a board piece to the tray', () => {
    expect(endDrag(start(), 7, { zone: 'tray', valid: true })).toEqual({
      status: 'returned',
      position: null,
    });
  });

  it('ignores a pointer release from a different pointer', () => {
    expect(endDrag(start(), 8, { zone: 'board', valid: true }).status).toBe('ignored');
  });

  it('restores the snapshot when the viewport changes mid-drag', () => {
    const resized = { ...start(), cancelled: true } satisfies DragSession;
    expect(endDrag(resized, 7, { zone: 'board', valid: true })).toEqual({
      status: 'restored',
      position: point(2, 3),
    });
  });
});
