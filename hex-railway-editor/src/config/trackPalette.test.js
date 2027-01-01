import { describe, expect, it } from 'vitest';
import { trackPalette } from './trackPalette.js';

describe('track palette configuration', () => {
  it('registers the pointy-top starter tracks', () => {
    expect(trackPalette.map((piece) => piece.id)).toEqual([
      'straight',
      'curve-gentle',
      'switch',
      'signal-straight',
      'signal-straight-double',
    ]);
    for (const piece of trackPalette) {
      expect(piece.name).toBeTruthy();
      expect(piece.svgPath).toMatch(/^tracks\/.+\.svg$/);
      expect(piece.category).toBeTruthy();
    }
  });

  it('defines base signals for the signal track tiles', () => {
    expect(trackPalette.find((piece) => piece.id === 'signal-straight').baseSignals).toEqual([{ direction: 0 }]);
    expect(trackPalette.find((piece) => piece.id === 'signal-straight-double').baseSignals).toEqual([{ direction: 0 }, { direction: 180 }]);
    expect(trackPalette.find((piece) => piece.id === 'straight').baseSignals).toBeUndefined();
  });

  it('marks only the switch piece as stateful', () => {
    expect(trackPalette.find((piece) => piece.id === 'switch').isSwitch).toBe(true);
    expect(trackPalette.filter((piece) => piece.id !== 'switch').every((piece) => !piece.isSwitch)).toBe(true);
  });
});
