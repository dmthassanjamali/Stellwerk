import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import HexCanvas from './HexCanvas.jsx';

const piece = { id: 'straight', name: 'Straight', svgPath: 'tracks/straight.svg' };
const trackSvgs = {
  straight: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke="#ffffff"/></svg>',
};

describe('HexCanvas track visuals', () => {
  it('renders mirror transforms and occupancy colors without text badges', () => {
    const { container } = render(
      <HexCanvas
        layout={{ columns: 2, rows: 2, tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 0, flipX: true, flipY: false, trackState: 'reserved' }] }}
        pieces={[piece]}
        trackSvgs={trackSvgs}
        selectedPiece={piece}
        brushRotation={0}
        brushFlipX={false}
        brushFlipY={false}
        mode="place"
        showGrid
        showCoordinates={false}
        darkMode
        camera={{ x: -200, y: -200, width: 800, height: 600 }}
        hover={null}
        onCameraChange={vi.fn()}
        onApply={vi.fn()}
        onHover={vi.fn()}
      />,
    );
    const tile = container.querySelector('[data-tile="0,0"]');
    expect(tile.getAttribute('transform')).toContain('scale(-1 1)');
    expect(tile.getAttribute('data-track-state')).toBe('reserved');
    expect(tile.querySelector('path').getAttribute('stroke')).toBe('#facc15');
    expect(tile.querySelector('text')).toBeNull();
  });

  it('renders built-in signals on a signal track tile', () => {
    const { container } = render(
      <HexCanvas
        layout={{ columns: 2, rows: 2, tiles: [{ q: 0, r: 0, tileId: 'signal-straight-double', rotation: 0, signals: [{ direction: 0, aspect: 'red' }, { direction: 180, aspect: 'green' }] }] }}
        pieces={[piece]}
        trackSvgs={trackSvgs}
        selectedPiece={piece}
        brushRotation={0}
        brushFlipX={false}
        brushFlipY={false}
        startSignal={null}
        mode="place"
        showGrid
        showCoordinates={false}
        darkMode
        camera={{ x: -200, y: -200, width: 800, height: 600 }}
        hover={{ q: 0, r: 0 }}
        onCameraChange={vi.fn()}
        onApply={vi.fn()}
        onHover={vi.fn()}
        onSignalClick={vi.fn()}
      />,
    );
    expect(container.querySelectorAll('[data-signal]').length).toBe(2);
    expect(container.querySelector('[data-signal-hitbox]')).not.toBeNull();
    expect(container.querySelector('[data-tile] text')).toBeNull();
  });

  it('renders an animated flow path for active routes', () => {
    const { container } = render(
      <HexCanvas
        layout={{
          columns: 3, rows: 1,
          tiles: [
            { q: 0, r: 0, tileId: 'signal-straight', rotation: 0, trackState: 'reserved' },
            { q: 1, r: 0, tileId: 'straight', rotation: 0, trackState: 'reserved' },
            { q: 2, r: 0, tileId: 'signal-straight', rotation: 0, trackState: 'reserved' },
          ],
          activeRoutes: [{
            id: 'route-1',
            pathHexes: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }],
            reservedHexes: [{ q: 1, r: 0 }],
          }],
        }}
        pieces={[piece]}
        trackSvgs={trackSvgs}
        selectedPiece={piece}
        brushRotation={0}
        brushFlipX={false}
        brushFlipY={false}
        mode="place"
        showGrid
        showCoordinates={false}
        darkMode
        camera={{ x: -200, y: -200, width: 800, height: 600 }}
        hover={null}
        onCameraChange={vi.fn()}
        onApply={vi.fn()}
        onHover={vi.fn()}
      />,
    );
    const flowGroup = container.querySelector('[data-testid="route-flow"]');
    expect(flowGroup).not.toBeNull();
    const flowPaths = container.querySelectorAll('.route-flow');
    expect(flowPaths.length).toBe(1);
    expect(flowPaths[0].getAttribute('stroke')).toBe('#000000');
    expect(flowPaths[0].getAttribute('stroke-dasharray')).toBe('14 10');
    expect(flowPaths[0].getAttribute('d')).toContain('L');
    const halo = flowGroup.querySelector('path[filter="url(#route-glow)"]');
    expect(halo).not.toBeNull();
  });
});
