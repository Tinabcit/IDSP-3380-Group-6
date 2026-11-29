import { describe, expect, it } from 'vitest';
import {
  camera,
  cardTarget,
  card,
  chapters,
  clutter,
  laptop,
  terms,
  weekDays,
  weekSlot,
} from '@/lib/landing/story';

/** True when a [start, end] window sits inside 0..1 and starts before it ends. */
function validWindow([start, end]: [number, number]): boolean {
  return start >= 0 && end <= 1 && start < end;
}

describe('story data', () => {
  it('keeps camera keyframes in order from 0 to 1', () => {
    const stops = camera.map((k) => k.at);
    expect(stops[0]).toBe(0);
    expect(stops[stops.length - 1]).toBe(1);
    expect([...stops].sort((a, b) => a - b)).toEqual(stops);
  });

  it('keeps chapters in order, starting at 0', () => {
    const starts = chapters.map((c) => c.from);
    expect(starts[0]).toBe(0);
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('gives every clutter piece a valid exit window, after any entry window', () => {
    for (const piece of clutter) {
      expect(validWindow(piece.exit)).toBe(true);
      if (piece.enter) {
        expect(validWindow(piece.enter)).toBe(true);
        expect(piece.enter[1]).toBeLessThanOrEqual(piece.exit[0]);
      }
    }
  });

  it('folds each card out after its line starts highlighting, and lands it after the fold', () => {
    for (const term of terms) {
      expect(validWindow(term.highlight)).toBe(true);
      expect(validWindow(term.fold)).toBe(true);
      expect(validWindow(term.land)).toBe(true);
      expect(term.fold[0]).toBeGreaterThanOrEqual(term.highlight[0]);
      expect(term.land[0]).toBeGreaterThanOrEqual(term.fold[1]);
    }
  });

  it('lands every card fully inside the laptop screen', () => {
    const s = laptop.screen;
    for (const term of terms) {
      const { x, y } = cardTarget(term);
      expect(x).toBeGreaterThanOrEqual(s.x);
      expect(y).toBeGreaterThanOrEqual(s.y);
      expect(x + card.width).toBeLessThanOrEqual(s.x + s.width);
      expect(y + card.height).toBeLessThanOrEqual(s.y + s.height);
    }
  });

  it('puts each weekday on its own row, top to bottom', () => {
    const ys = weekDays.map((d) => weekSlot(d).y);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    expect(new Set(ys).size).toBe(weekDays.length);
  });
});
