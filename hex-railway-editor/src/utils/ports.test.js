import { describe, expect, it } from 'vitest';
import { DIRECTIONS, normalizeDirection, transformPort, deriveSignals } from './ports.js';

function tile(extra = {}) {
  return { rotation: 0, flipX: false, flipY: false, ...extra };
}

describe('ports', () => {
  describe('DIRECTIONS', () => {
    it('contains the six hex directions in 60-degree steps', () => {
      expect(DIRECTIONS).toEqual([0, 60, 120, 180, 240, 300]);
    });
  });

  describe('normalizeDirection', () => {
    it('returns the value unchanged for valid directions', () => {
      expect(normalizeDirection(0)).toBe(0);
      expect(normalizeDirection(60)).toBe(60);
      expect(normalizeDirection(300)).toBe(300);
    });

    it('wraps negative directions into the 0-359 range', () => {
      expect(normalizeDirection(-60)).toBe(300);
      expect(normalizeDirection(-360)).toBe(0);
      expect(normalizeDirection(-420)).toBe(300);
    });

    it('wraps directions greater than or equal to 360', () => {
      expect(normalizeDirection(360)).toBe(0);
      expect(normalizeDirection(420)).toBe(60);
      expect(normalizeDirection(720)).toBe(0);
    });

    it('coerces numeric strings', () => {
      expect(normalizeDirection('60')).toBe(60);
    });

    it('returns 0 for null input', () => {
      expect(normalizeDirection(null)).toBe(0);
    });

    it('returns NaN for undefined input', () => {
      expect(normalizeDirection(undefined)).toBeNaN();
    });
  });

  describe('transformPort', () => {
    it('returns the normalized port when no rotation or flip is applied', () => {
      expect(transformPort(0, tile())).toBe(0);
      expect(transformPort(60, tile())).toBe(60);
    });

    it('adds the tile rotation to the port direction', () => {
      expect(transformPort(0, tile({ rotation: 60 }))).toBe(60);
      expect(transformPort(60, tile({ rotation: 60 }))).toBe(120);
    });

    it('mirrors the direction for flipX (180 - direction)', () => {
      expect(transformPort(0, tile({ flipX: true }))).toBe(180);
      expect(transformPort(60, tile({ flipX: true }))).toBe(120);
      expect(transformPort(120, tile({ flipX: true }))).toBe(60);
    });

    it('mirrors the direction for flipY (-direction)', () => {
      expect(transformPort(0, tile({ flipY: true }))).toBe(0);
      expect(transformPort(60, tile({ flipY: true }))).toBe(300);
      expect(transformPort(120, tile({ flipY: true }))).toBe(240);
    });

    it('applies rotation before flipX', () => {
      expect(transformPort(0, tile({ rotation: 60, flipX: true }))).toBe(120);
    });

    it('applies rotation before flipY', () => {
      expect(transformPort(0, tile({ rotation: 60, flipY: true }))).toBe(300);
    });

    it('applies rotation, then flipX, then flipY', () => {
      expect(transformPort(0, tile({ rotation: 60, flipX: true, flipY: true }))).toBe(240);
    });

    it('wraps results that exceed 360 after rotation', () => {
      expect(transformPort(300, tile({ rotation: 120 }))).toBe(60);
    });
  });

  describe('deriveSignals', () => {
    it('returns an empty array for null or undefined baseSignals', () => {
      expect(deriveSignals(null, tile())).toEqual([]);
      expect(deriveSignals(undefined, tile())).toEqual([]);
    });

    it('returns an empty array for an empty baseSignals list', () => {
      expect(deriveSignals([], tile())).toEqual([]);
    });

    it('derives a single signal with no transform', () => {
      expect(deriveSignals([{ direction: 0 }], tile())).toEqual([{ direction: 0, aspect: 'red' }]);
    });

    it('shifts signal directions by the tile rotation', () => {
      expect(deriveSignals([{ direction: 0 }], tile({ rotation: 60 }))).toEqual([{ direction: 60, aspect: 'red' }]);
    });

    it('applies flipX to derived signal directions', () => {
      expect(deriveSignals([{ direction: 0 }], tile({ flipX: true }))).toEqual([{ direction: 180, aspect: 'red' }]);
    });

    it('deduplicates signals that resolve to the same direction', () => {
      expect(deriveSignals([{ direction: 0 }, { direction: 360 }], tile())).toEqual([{ direction: 0, aspect: 'red' }]);
    });

    it('keeps distinct directions after transform', () => {
      expect(deriveSignals([{ direction: 0 }, { direction: 180 }], tile())).toEqual([
        { direction: 0, aspect: 'red' },
        { direction: 180, aspect: 'red' },
      ]);
    });

    it('deduplicates after rotation causes overlap', () => {
      expect(deriveSignals([{ direction: 0 }, { direction: 300 }], tile({ rotation: 60 }))).toEqual([
        { direction: 60, aspect: 'red' },
        { direction: 0, aspect: 'red' },
      ]);
    });
  });
});
