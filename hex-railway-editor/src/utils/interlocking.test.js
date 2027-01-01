import { describe, expect, it } from 'vitest';
import { cancelRoute, findInterlockingRoute, findRouteByStartSignal, lockRoute, resetInterlocking } from './interlocking.js';

function tile(q, r, tileId = 'straight', extra = {}) {
  return { q, r, tileId, rotation: 0, flipX: false, flipY: false, trackState: 'free', ...extra };
}

function layout(tiles, activeRoutes = []) {
  return { columns: 6, rows: 6, tiles, activeRoutes };
}

function makeLayout(...tiles) {
  return layout(tiles);
}

function find(initial, start, destination) {
  return findInterlockingRoute(initial, start, destination, []);
}

function straightLayout() {
  return makeLayout(
    tile(0, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
    tile(1, 0),
    tile(2, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
  );
}

function switchLayout(state = 'closed') {
  return makeLayout(
    tile(0, 1, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
    tile(1, 1, 'switch', { state }),
    tile(2, 0, 'straight', { rotation: 120 }),
  );
}

function signalLine(count) {
  return makeLayout(...[...Array(count)].map((_, q) => tile(q, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] })));
}

describe('interlocking routes', () => {
  it('finds a straight route and includes both signal hexes', () => {
    const result = find(straightLayout(), { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(result.ok).toBe(true);
    expect(result.route).toMatchObject({
      id: 'route-1', startHex: { q: 0, r: 0 }, startDir: 0,
      destHex: { q: 2, r: 0 }, destDir: 0,
      pathHexes: [{ q: 0, r: 0 }, { q: 1, r: 0 }, { q: 2, r: 0 }],
      lockedSwitches: [],
    });
  });

  it('follows a gentle-curve exit into a rotated destination', () => {
    const initial = makeLayout(tile(0, 1, 'curve-gentle'), tile(1, 0, 'straight', { rotation: 120 }));
    const result = find(initial, { q: 0, r: 1, direction: 300 }, { q: 1, r: 0, direction: 300 });
    expect(result).toMatchObject({ ok: true, route: { pathHexes: [{ q: 0, r: 1 }, { q: 1, r: 0 }] } });
  });

  it('uses sharp-curve ports and enforces grid bounds', () => {
    const initial = makeLayout(tile(0, 1, 'curve-sharp'), tile(0, 0, 'straight', { rotation: 60 }));
    const result = find(initial, { q: 0, r: 1, direction: 240 }, { q: 0, r: 0, direction: 240 });
    const outside = find(initial, { q: 0, r: 0, direction: 240 }, { q: 0, r: 1, direction: 240 });
    expect(result.ok).toBe(true);
    expect(result.route.pathHexes).toEqual([{ q: 0, r: 1 }, { q: 0, r: 0 }]);
    expect(outside).toEqual({ ok: false, reason: 'No valid path between signals' });
  });

  it('sets an unlocked switch open for the diverging pair', () => {
    const result = find(switchLayout('closed'), { q: 0, r: 1, direction: 0 }, { q: 2, r: 0, direction: 300 });
    expect(result).toMatchObject({
      ok: true,
      route: {
        pathHexes: [{ q: 0, r: 1 }, { q: 1, r: 1 }, { q: 2, r: 0 }],
        lockedSwitches: [{ q: 1, r: 1, state: 'open', previousState: 'closed' }],
      },
    });
  });

  it('sets an unlocked switch closed for the main pair', () => {
    const initial = makeLayout(
      tile(0, 1), tile(1, 1, 'switch', { state: 'open' }), tile(2, 1),
    );
    const result = find(initial, { q: 0, r: 1, direction: 0 }, { q: 2, r: 1, direction: 0 });
    expect(result).toMatchObject({
      ok: true,
      route: {
        pathHexes: [{ q: 0, r: 1 }, { q: 1, r: 1 }, { q: 2, r: 1 }],
        lockedSwitches: [{ q: 1, r: 1, state: 'closed', previousState: 'open' }],
      },
    });
  });

  it('applies rotation before flipX and flipY when deriving ports', () => {
    const initial = makeLayout(
      tile(0, 1, 'curve-gentle', { rotation: 60, flipX: true, flipY: true }),
      tile(0, 2, 'straight', { rotation: 240 }),
    );
    const result = find(initial, { q: 0, r: 1, direction: 60 }, { q: 0, r: 2, direction: 60 });
    expect(result).toMatchObject({ ok: true, route: { pathHexes: [{ q: 0, r: 1 }, { q: 0, r: 2 }] } });
  });

  it('allows the direct next signal as destination', () => {
    const initial = makeLayout(
      tile(0, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
      tile(1, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
    );
    const result = find(initial, { q: 0, r: 0, direction: 0 }, { q: 1, r: 0, direction: 0 });
    expect(result.ok).toBe(true);
    expect(result.route.pathHexes).toEqual([{ q: 0, r: 0 }, { q: 1, r: 0 }]);
  });

  it('rejects a destination beyond an intermediate signal', () => {
    const initial = makeLayout(
      tile(0, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
      tile(1, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
      tile(2, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }),
    );
    const result = find(initial, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(result).toEqual({ ok: false, reason: 'Invalid destination: must select the direct next signal along the track' });
  });

  it('locks a route immutably and turns only the start signal green', () => {
    const initial = straightLayout();
    const found = find(initial, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    const locked = lockRoute(initial, found.route);
    expect(locked).not.toBe(initial);
    expect(locked.activeRoutes).toHaveLength(1);
    expect(locked.activeRoutes[0]).toMatchObject({ id: 'route-1', pathHexes: found.route.pathHexes });
    expect(locked.tiles.map((item) => item.trackState)).toEqual(['reserved', 'reserved', 'free']);
    expect(locked.tiles[2].lockedByRouteId).toBeUndefined();
    expect(locked.tiles[0].signals[0].aspect).toBe('green');
    expect(locked.tiles[2].signals[0].aspect).toBe('red');
    expect(initial.tiles[0].trackState).toBe('free');
    expect(initial.activeRoutes).toEqual([]);
  });

  it('chains consecutive routes without reserving destination hexes', () => {
    const tiles = [0, 1, 2, 3].map((q) => tile(q, 0, 'straight', { signals: [{ direction: 0, aspect: 'red' }] }));
    let state = layout(tiles);
    const ab = find(state, { q: 0, r: 0, direction: 0 }, { q: 1, r: 0, direction: 0 });
    expect(ab.ok).toBe(true);
    state = lockRoute(state, ab.route);
    expect(state.tiles.map((item) => item.trackState)).toEqual(['reserved', 'free', 'free', 'free']);
    const bc = find(state, { q: 1, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(bc.ok).toBe(true);
    state = lockRoute(state, bc.route);
    expect(state.tiles.map((item) => item.trackState)).toEqual(['reserved', 'reserved', 'free', 'free']);
    const cd = find(state, { q: 2, r: 0, direction: 0 }, { q: 3, r: 0, direction: 0 });
    expect(cd.ok).toBe(true);
    state = lockRoute(state, cd.route);
    expect(state.tiles.map((item) => item.trackState)).toEqual(['reserved', 'reserved', 'reserved', 'free']);
    expect(state.activeRoutes).toHaveLength(3);
  });

  it('cancels a route and restores its switches and start aspect', () => {
    const initial = switchLayout('closed');
    const found = find(initial, { q: 0, r: 1, direction: 0 }, { q: 2, r: 0, direction: 300 });
    const locked = lockRoute(initial, found.route);
    const canceled = cancelRoute(locked, 'route-1');
    expect(canceled.activeRoutes).toEqual([]);
    expect(canceled.tiles.map((item) => item.trackState)).toEqual(['free', 'free', 'free']);
    expect(canceled.tiles[1]).toMatchObject({ state: 'closed' });
    expect(canceled.tiles[1].lockedByRouteId).toBeUndefined();
    expect(canceled.tiles[0].signals[0].aspect).toBe('red');
    expect(locked.tiles[0].trackState).toBe('reserved');
    expect(locked.tiles[1].state).toBe('open');
  });

  it('resets all runtime route state and signal aspects', () => {
    const tiles = [
      tile(0, 0, 'straight', { trackState: 'occupied', signals: [{ direction: 0, aspect: 'green' }, { direction: 180, aspect: 'yellow' }] }),
      tile(1, 0, 'switch', { state: 'open', trackState: 'reserved', lockedByRouteId: 'route-1' }),
    ];
    const initial = layout(tiles, [{ id: 'route-1', pathHexes: [{ q: 0, r: 0 }, { q: 1, r: 0 }] }]);
    const reset = resetInterlocking(initial);
    expect(reset).not.toBe(initial);
    expect(reset.activeRoutes).toEqual([]);
    expect(reset.tiles.map((item) => item.trackState)).toEqual(['free', 'free']);
    expect(reset.tiles[1]).toMatchObject({ state: 'closed' });
    expect(reset.tiles[1].lockedByRouteId).toBeUndefined();
    expect(reset.tiles[0].signals.map((signal) => signal.aspect)).toEqual(['red', 'red']);
    expect(initial.tiles[0].trackState).toBe('occupied');
  });

  it('reports reserved track instead of routing through it', () => {
    const initial = makeLayout(tile(0, 0), tile(1, 0, 'straight', { trackState: 'reserved' }), tile(2, 0));
    const result = find(initial, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(result).toEqual({ ok: false, reason: 'Track already reserved/occupied' });
  });

  it('rejects locking a route through an already locked switch', () => {
    const initial = switchLayout('closed');
    const found = find(initial, { q: 0, r: 1, direction: 0 }, { q: 2, r: 0, direction: 300 });
    const lockedSwitchLayout = {
      ...initial,
      tiles: initial.tiles.map((item) => item.tileId === 'switch' ? { ...item, lockedByRouteId: 'other-route' } : item),
    };
    expect(() => lockRoute(lockedSwitchLayout, found.route)).toThrow('Switch already locked');
  });

  it('rejects overlap with an existing active route', () => {
    const initial = straightLayout();
    const found = find(initial, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    const locked = lockRoute(initial, found.route);
    expect(() => lockRoute(locked, found.route)).toThrow('Track already reserved/occupied');
  });

  it('requires an explicit free state and preserves shared tiles on cancellation', () => {
    const missingState = makeLayout(tile(0, 0), tile(1, 0, 'straight', { trackState: undefined }), tile(2, 0));
    expect(find(missingState, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 })).toEqual({
      ok: false, reason: 'Track already reserved/occupied',
    });

    const sharedTiles = [
      tile(0, 0, 'straight', { signals: [{ direction: 0, aspect: 'green' }] }),
      tile(1, 0, 'straight', { trackState: 'reserved', lockedByRouteId: 'route-2' }),
      tile(2, 0, 'straight', { trackState: 'reserved' }),
    ];
    const sharedRoutes = [
      { id: 'route-1', startHex: { q: 0, r: 0 }, startDir: 0, pathHexes: [{ q: 0, r: 0 }, { q: 1, r: 0 }], lockedSwitches: [] },
      { id: 'route-2', startHex: { q: 1, r: 0 }, startDir: 0, pathHexes: [{ q: 1, r: 0 }, { q: 2, r: 0 }], lockedSwitches: [] },
    ];
    const canceled = cancelRoute(layout(sharedTiles, sharedRoutes), 'route-1');
    expect(canceled.activeRoutes.map((route) => route.id)).toEqual(['route-2']);
    expect(canceled.tiles[0]).toMatchObject({ trackState: 'free' });
    expect(canceled.tiles[0].signals[0].aspect).toBe('red');
    expect(canceled.tiles[1]).toMatchObject({ trackState: 'reserved', lockedByRouteId: 'route-2' });
    expect(canceled.tiles[2].trackState).toBe('reserved');
  });

  it('rejects signals outside the grid bounds', () => {
    const initial = makeLayout(tile(-1, 0), tile(0, 0));
    const result = find(initial, { q: -1, r: 0, direction: 0 }, { q: 0, r: 0, direction: 0 });
    expect(result).toEqual({ ok: false, reason: 'No valid path between signals' });
  });

  it('generates a route id when locking a route without one', () => {
    const initial = straightLayout();
    const found = find(initial, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    const routeWithoutId = { ...found.route };
    delete routeWithoutId.id;
    const locked = lockRoute(initial, routeWithoutId);
    expect(locked.activeRoutes[0].id).toBe('route-1');
  });

  it('reports reserved track before a switch lock conflict', () => {
    const initial = makeLayout(
      tile(0, 0),
      tile(1, 0, 'switch', { trackState: 'reserved', lockedByRouteId: 'route-1' }),
      tile(2, 0),
    );
    const result = find(initial, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(result).toEqual({ ok: false, reason: 'Track already reserved/occupied' });
  });

  it('Test A: keeps three consecutive routes active simultaneously', () => {
    let state = signalLine(4);
    const ab = find(state, { q: 0, r: 0, direction: 0 }, { q: 1, r: 0, direction: 0 });
    expect(ab.ok).toBe(true);
    state = lockRoute(state, ab.route);
    const bc = find(state, { q: 1, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(bc.ok).toBe(true);
    state = lockRoute(state, bc.route);
    const cd = find(state, { q: 2, r: 0, direction: 0 }, { q: 3, r: 0, direction: 0 });
    expect(cd.ok).toBe(true);
    state = lockRoute(state, cd.route);
    expect(state.activeRoutes.map((route) => route.id)).toEqual(['route-1', 'route-2', 'route-3']);
    expect(state.tiles.map((item) => item.trackState)).toEqual(['reserved', 'reserved', 'reserved', 'free']);
  });

  it('Test B: treats the shared boundary as destination and start without conflict', () => {
    let state = signalLine(3);
    const ab = find(state, { q: 0, r: 0, direction: 0 }, { q: 1, r: 0, direction: 0 });
    state = lockRoute(state, ab.route);
    // B (1,0) is the destination of A->B and must stay free, not reserved.
    expect(state.tiles[1].trackState).toBe('free');
    expect(state.activeRoutes[0].reservedHexes).toEqual([{ q: 0, r: 0 }]);
    // B (1,0) is now the starting signal of B->C and must be lockable.
    const bc = find(state, { q: 1, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(bc.ok).toBe(true);
    state = lockRoute(state, bc.route);
    expect(state.activeRoutes).toHaveLength(2);
    expect(state.tiles.map((item) => item.trackState)).toEqual(['reserved', 'reserved', 'free']);
  });

  it('Test C: still rejects a route that overlaps a reserved track section', () => {
    let state = signalLine(4);
    const ab = find(state, { q: 0, r: 0, direction: 0 }, { q: 1, r: 0, direction: 0 });
    state = lockRoute(state, ab.route);
    // A->C crosses the reserved section (0,0)->(1,0) and the intervening signal B.
    const ac = find(state, { q: 0, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    expect(ac.ok).toBe(false);
    // Re-locking the identical route overlaps the reserved section and must throw.
    expect(() => lockRoute(state, ab.route)).toThrow('Track already reserved/occupied');
  });

  it('Test D: cancels one route of a chain without disturbing its neighbour', () => {
    let state = signalLine(3);
    const ab = find(state, { q: 0, r: 0, direction: 0 }, { q: 1, r: 0, direction: 0 });
    state = lockRoute(state, ab.route);
    const bc = find(state, { q: 1, r: 0, direction: 0 }, { q: 2, r: 0, direction: 0 });
    state = lockRoute(state, bc.route);
    expect(state.tiles.map((item) => item.trackState)).toEqual(['reserved', 'reserved', 'free']);

    // Cancel A->B: only its own reservation (0,0) is released; B->C stays reserved.
    const afterCancelAb = cancelRoute(state, 'route-1');
    expect(afterCancelAb.activeRoutes.map((route) => route.id)).toEqual(['route-2']);
    expect(afterCancelAb.tiles.map((item) => item.trackState)).toEqual(['free', 'reserved', 'free']);
    expect(afterCancelAb.tiles[0].signals[0].aspect).toBe('red');

    // Opposite direction: cancel B->C while A->B remains active.
    const afterCancelBc = cancelRoute(state, 'route-2');
    expect(afterCancelBc.activeRoutes.map((route) => route.id)).toEqual(['route-1']);
    expect(afterCancelBc.tiles.map((item) => item.trackState)).toEqual(['reserved', 'free', 'free']);
    expect(afterCancelBc.tiles[0].signals[0].aspect).toBe('green');
  });

  it('Test E: chains several consecutive routes on a longer track', () => {
    const count = 6;
    let state = signalLine(count);
    for (let q = 0; q < count - 1; q += 1) {
      const found = find(state, { q, r: 0, direction: 0 }, { q: q + 1, r: 0, direction: 0 });
      expect(found.ok).toBe(true);
      state = lockRoute(state, found.route);
    }
    expect(state.activeRoutes).toHaveLength(count - 1);
    expect(state.tiles.map((item) => item.trackState))
      .toEqual([...Array(count - 1).fill('reserved'), 'free']);
    // Cancel the middle route; its neighbours must remain active and reserved.
    const middle = cancelRoute(state, `route-${Math.floor((count - 1) / 2) + 1}`);
    expect(middle.activeRoutes).toHaveLength(count - 2);
    expect(middle.tiles.map((item) => item.trackState))
      .toEqual([...Array(count - 1).fill('reserved'), 'free'].map((trackState, index) => (
        index === Math.floor((count - 1) / 2) ? 'free' : trackState
      )));
  });
});

describe('findRouteByStartSignal', () => {
  const routes = [
    { id: 'route-1', startHex: { q: 0, r: 0 }, startDir: 0, pathHexes: [{ q: 0, r: 0 }, { q: 1, r: 0 }] },
    { id: 'route-2', startHex: { q: 1, r: 0 }, startDir: 0, pathHexes: [{ q: 1, r: 0 }, { q: 2, r: 0 }] },
    { id: 'route-3', startHex: { q: 2, r: 0 }, startDir: 0, pathHexes: [{ q: 2, r: 0 }, { q: 3, r: 0 }] },
  ];

  it('matches the route that starts at the selected signal', () => {
    expect(findRouteByStartSignal(routes, { q: 1, r: 0, direction: 0 }).id).toBe('route-2');
    expect(findRouteByStartSignal(routes, { q: 0, r: 0, direction: 0 }).id).toBe('route-1');
    expect(findRouteByStartSignal(routes, { q: 2, r: 0, direction: 0 }).id).toBe('route-3');
  });

  it('returns null when no signal is selected', () => {
    expect(findRouteByStartSignal(routes, null)).toBeNull();
    expect(findRouteByStartSignal(routes, undefined)).toBeNull();
  });

  it('returns null when the selected signal is not a route start', () => {
    // (3,0) is only the destination of route-3, never a start.
    expect(findRouteByStartSignal(routes, { q: 3, r: 0, direction: 0 })).toBeNull();
    // A different direction on a start hex is not a match.
    expect(findRouteByStartSignal(routes, { q: 0, r: 0, direction: 180 })).toBeNull();
  });
});
