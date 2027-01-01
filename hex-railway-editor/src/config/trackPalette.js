export const trackPalette = [
  { id: 'straight', name: 'Straight track', svgPath: 'tracks/straight.svg', category: 'Straight' },
  { id: 'curve-gentle', name: 'Gentle curve', svgPath: 'tracks/curve-gentle.svg', category: 'Curves' },
  { id: 'switch', name: 'Y switch', svgPath: 'tracks/switch.svg', category: 'Switches', isSwitch: true },
  { id: 'signal-straight', name: 'Signal track', svgPath: 'tracks/signal-straight.svg', category: 'Signal tracks', baseSignals: [{ direction: 0 }] },
  { id: 'signal-straight-double', name: 'Bi-directional signal track', svgPath: 'tracks/signal-straight-double.svg', category: 'Signal tracks', baseSignals: [{ direction: 0 }, { direction: 180 }] },
];
