import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('railway editor', () => {
  beforeEach(() => {
    global.fetch = vi.fn(() => new Promise(() => {}));
  });

  it('places a track on a hex and undoes the placement', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /hex railway editor/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /track|curve|switch/i }).length).toBeGreaterThanOrEqual(4);
    const cell = document.querySelector('[data-hex="0,0"]');
    expect(cell).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('1');
    expect(document.querySelector('[data-tile]').getAttribute('pointer-events')).toBe('none');
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('0');
  });

  it('shows a closed route indicator on a placed switch', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('palette-switch'));
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('closed');
  });

  it('erases a placed track with a right-click', () => {
    render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('1');
    fireEvent(cell, new MouseEvent('contextmenu', { bubbles: true, button: 2 }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('0');
  });

  it('toggles a switch with the T tool and records undo and redo', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('palette-switch'));
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.keyDown(window, { key: 't' });
    expect(screen.getByRole('button', { name: 'Toggle Switch' })).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('open');
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('closed');
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('open');
  });

  it('supports Alt+click and shows switch details on hover', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('palette-switch'));
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerover', { bubbles: true }));
    expect(screen.getByTestId('status')).toHaveTextContent('CLOSED');
    expect(screen.getByTestId('status')).toHaveTextContent('(0, 0)');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0, altKey: true }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('open');
  });

  it('flips the active brush and updates the ghost preview with H and V', () => {
    const { container } = render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerover', { bubbles: true }));
    const horizontal = screen.getByRole('button', { name: /flip horizontal/i });
    fireEvent.click(horizontal);
    expect(horizontal).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('g[opacity="0.45"]').getAttribute('transform')).toContain('scale(-1 1)');
    fireEvent.keyDown(window, { key: 'v' });
    expect(screen.getByRole('button', { name: /flip vertical/i })).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('g[opacity="0.45"]').getAttribute('transform')).toContain('scale(-1 -1)');
  });

  it('mirrors a placed tile in Mirror mode and records undo and redo', () => {
    const { container } = render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.click(screen.getByRole('button', { name: 'Mirror' }));
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.click(screen.getByRole('button', { name: /flip horizontal/i }));
    expect(window.__appDebug.layout.tiles[0].flipX).toBe(true);
    expect(container.querySelector('[data-tile="0,0"]').getAttribute('transform')).toContain('scale(-1 1)');
    fireEvent.click(screen.getByRole('button', { name: /flip vertical/i }));
    expect(window.__appDebug.layout.tiles[0].flipY).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(window.__appDebug.layout.tiles[0].flipY).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(window.__appDebug.layout.tiles[0].flipY).toBe(true);
  });

  it('cycles track occupancy with the S tool and records undo and redo', () => {
    render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.keyDown(window, { key: 's' });
    expect(screen.getByRole('button', { name: 'Track State' })).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('reserved');
    expect(document.querySelector('[data-track-state="reserved"]')).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('occupied');
    expect(document.querySelector('[data-track-state="occupied"]')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('reserved');
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('occupied');
  });

  it('places a signal track tile with a built-in signal that follows rotation', () => {
    render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent.click(screen.getByTestId('palette-signal-straight'));
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    expect(window.__appDebug.layout.tiles[0].signals).toEqual([{ direction: 0, aspect: 'red' }]);
    fireEvent.click(screen.getByRole('button', { name: /^rotate$/i }));
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    expect(window.__appDebug.layout.tiles[0].signals).toEqual([{ direction: 60, aspect: 'red' }]);
  });

  function placeTileAt(q, paletteId) {
    fireEvent.click(screen.getByTestId(`palette-${paletteId}`));
    const cell = document.querySelector(`[data-hex="${q},0"]`);
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
  }

  // Alternating signal / track tiles: signals at even q, plain track at odd q.
  // Intermediate signals (both a destination and a start) are bi-directional.
  function buildSignalChain(routes) {
    for (let q = 0; q <= routes * 2; q += 1) {
      if (q % 2 !== 0) placeTileAt(q, 'straight');
      else if (q === 0 || q === routes * 2) placeTileAt(q, 'signal-straight');
      else placeTileAt(q, 'signal-straight-double');
    }
    for (let i = 0; i < routes; i += 1) {
      fireEvent.click(document.querySelector(`[data-signal-hitbox][data-q="${i * 2}"][data-r="0"][data-direction="0"]`));
      fireEvent.click(document.querySelector(`[data-signal-hitbox][data-q="${i * 2 + 2}"][data-r="0"][data-direction="0"]`));
    }
    return window.__appDebug.layout;
  }

  const selectSignal = (q) => fireEvent.click(document.querySelector(`[data-signal-hitbox][data-q="${q}"][data-r="0"][data-direction="0"]`));
  const cancelRouteButton = () => screen.getByRole('button', { name: 'Cancel Route' });

  it('locks and cancels an interlocking route from signal pushbuttons', () => {
    render(<App />);
    placeTileAt(0, 'signal-straight');
    placeTileAt(1, 'straight');
    placeTileAt(2, 'signal-straight');
    const startButton = document.querySelector('[data-signal-hitbox][data-q="0"][data-r="0"][data-direction="0"]');
    const destinationButton = document.querySelector('[data-signal-hitbox][data-q="2"][data-r="0"][data-direction="0"]');
    fireEvent.click(startButton);
    expect(document.querySelector('[data-start-selected="true"]')).not.toBeNull();
    fireEvent.click(destinationButton);
    expect(window.__appDebug.layout.activeRoutes).toHaveLength(1);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'reserved', 'free']);
    expect(window.__appDebug.layout.tiles[0].signals[0].aspect).toBe('green');
    expect(window.__appDebug.layout.tiles[2].signals[0].aspect).toBe('red');
    // Cancellation requires the route's starting signal to be selected.
    fireEvent.click(startButton);
    expect(document.querySelector('[data-start-selected="true"]')).not.toBeNull();
    fireEvent.click(cancelRouteButton());
    expect(window.__appDebug.layout.activeRoutes).toHaveLength(0);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'free', 'free']);
    expect(window.__appDebug.layout.tiles[0].signals[0].aspect).toBe('red');
  });

  it('Test A: does not cancel any route when no signal is selected', () => {
    render(<App />);
    buildSignalChain(3);
    expect(window.__appDebug.layout.activeRoutes).toHaveLength(3);
    expect(window.__appDebug.startSignal).toBeNull();
    fireEvent.click(cancelRouteButton());
    expect(window.__appDebug.layout.activeRoutes.map((route) => route.id)).toEqual(['route-1', 'route-2', 'route-3']);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'reserved', 'free', 'reserved', 'free', 'reserved', 'free']);
  });

  it('Test B: cancels only the route that starts at the selected signal', () => {
    render(<App />);
    buildSignalChain(3);
    selectSignal(2);
    expect(document.querySelector('[data-start-selected="true"]')).not.toBeNull();
    fireEvent.click(cancelRouteButton());
    expect(window.__appDebug.layout.activeRoutes.map((route) => route.id)).toEqual(['route-1', 'route-3']);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'reserved', 'free', 'free', 'free', 'reserved', 'free']);
  });

  it('Test C: cancels the first route when its start signal is selected', () => {
    render(<App />);
    buildSignalChain(3);
    selectSignal(0);
    fireEvent.click(cancelRouteButton());
    expect(window.__appDebug.layout.activeRoutes.map((route) => route.id)).toEqual(['route-2', 'route-3']);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'free', 'free', 'reserved', 'free', 'reserved', 'free']);
  });

  it('Test D: does not cancel a route when the selected signal is not a route start', () => {
    render(<App />);
    buildSignalChain(3);
    // (6,0) is only the destination of the last route, never a starting signal.
    selectSignal(6);
    expect(document.querySelector('[data-start-selected="true"]')).not.toBeNull();
    fireEvent.click(cancelRouteButton());
    expect(window.__appDebug.layout.activeRoutes.map((route) => route.id)).toEqual(['route-1', 'route-2', 'route-3']);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'reserved', 'free', 'reserved', 'free', 'reserved', 'free']);
  });

  it('Test E: releases only the cancelled route reservation and keeps the neighbour', () => {
    render(<App />);
    buildSignalChain(2);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'reserved', 'free', 'reserved', 'free']);
    selectSignal(0);
    fireEvent.click(cancelRouteButton());
    expect(window.__appDebug.layout.activeRoutes.map((route) => route.id)).toEqual(['route-2']);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'free', 'free', 'reserved', 'free']);
    expect(window.__appDebug.layout.tiles[0].signals[0].aspect).toBe('red');
    expect(window.__appDebug.layout.tiles[2].signals[0].aspect).toBe('green');
  });

  it('Test F: repeated cancels with no selection never cancel a route', () => {
    render(<App />);
    buildSignalChain(3);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(window.__appDebug.startSignal).toBeNull();
      fireEvent.click(cancelRouteButton());
    }
    expect(window.__appDebug.layout.activeRoutes.map((route) => route.id)).toEqual(['route-1', 'route-2', 'route-3']);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'reserved', 'free', 'reserved', 'free', 'reserved', 'free']);
  });

  it('resets all interlocking routes and signal aspects', () => {
    render(<App />);
    placeTileAt(0, 'signal-straight');
    placeTileAt(1, 'straight');
    placeTileAt(2, 'signal-straight');
    fireEvent.click(document.querySelector('[data-signal-hitbox][data-q="0"][data-r="0"][data-direction="0"]'));
    fireEvent.click(document.querySelector('[data-signal-hitbox][data-q="2"][data-r="0"][data-direction="0"]'));
    expect(window.__appDebug.layout.activeRoutes).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Reset Interlocking' }));
    expect(window.__appDebug.layout.activeRoutes).toEqual([]);
    expect(window.__appDebug.layout.tiles.map((tile) => tile.trackState)).toEqual(['free', 'free', 'free']);
    expect(window.__appDebug.layout.tiles[0].signals[0].aspect).toBe('red');
    expect(window.__appDebug.layout.tiles[2].signals[0].aspect).toBe('red');
  });

  it('warns when a destination skips an intermediate signal', () => {
    render(<App />);
    placeTileAt(0, 'signal-straight');
    placeTileAt(1, 'straight');
    placeTileAt(2, 'signal-straight');
    placeTileAt(3, 'straight');
    placeTileAt(4, 'signal-straight');
    fireEvent.click(document.querySelector('[data-signal-hitbox][data-q="0"][data-r="0"][data-direction="0"]'));
    fireEvent.click(document.querySelector('[data-signal-hitbox][data-q="4"][data-r="0"][data-direction="0"]'));
    expect(screen.getByTestId('status')).toHaveTextContent('Invalid destination: must select the direct next signal along the track');
    expect(window.__appDebug.layout.activeRoutes).toEqual([]);
  });

  it('rotates the active brush with the R key', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByTestId('brush-rotation')).toHaveTextContent('60°');
  });
});
