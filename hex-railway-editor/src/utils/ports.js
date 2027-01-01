export const DIRECTIONS = [0, 60, 120, 180, 240, 300];

export function normalizeDirection(direction) {
  return ((Number(direction) % 360) + 360) % 360;
}

export function transformPort(port, tile) {
  let direction = normalizeDirection(port + (Number(tile.rotation) || 0));
  if (tile.flipX) direction = normalizeDirection(180 - direction);
  if (tile.flipY) direction = normalizeDirection(-direction);
  return direction;
}

export function deriveSignals(baseSignals, tile) {
  const seen = new Set();
  const signals = [];
  for (const base of baseSignals || []) {
    const direction = transformPort(base.direction, tile);
    if (seen.has(direction)) continue;
    seen.add(direction);
    signals.push({ direction, aspect: 'red' });
  }
  return signals;
}
