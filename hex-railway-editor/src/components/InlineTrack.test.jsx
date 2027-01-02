import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import InlineTrack from './InlineTrack.jsx';

const piece = { id: 'straight', name: 'Straight', svgPath: 'tracks/straight.svg' };
const simpleSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke-width="4"/></svg>';
const switchSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke-width="4"/><path d="M86 100C100 80 120 60 173 40" stroke-width="4"/></svg>';

describe('InlineTrack', () => {
  it('falls back to TrackImage when svg is not provided', () => {
    const { container } = render(<InlineTrack piece={piece} svg={null} />);
    const image = container.querySelector('image');
    expect(image).not.toBeNull();
    expect(image.getAttribute('href')).toBe('tracks/straight.svg');
  });

  it('falls back to TrackImage when svg is an empty string', () => {
    const { container } = render(<InlineTrack piece={piece} svg="" />);
    const image = container.querySelector('image');
    expect(image).not.toBeNull();
  });

  it('renders inline SVG markup when svg is provided', () => {
    const { container } = render(<InlineTrack piece={piece} svg={simpleSvg} />);
    const group = container.querySelector('g');
    expect(group).not.toBeNull();
    expect(container.querySelector('image')).toBeNull();
  });

  it('applies the free track color in dark mode', () => {
    const { container } = render(<InlineTrack piece={piece} svg={simpleSvg} trackState="free" darkMode />);
    const path = container.querySelector('path');
    expect(path.getAttribute('stroke')).toBe('#e2e8f0');
  });

  it('applies the reserved track color', () => {
    const { container } = render(<InlineTrack piece={piece} svg={simpleSvg} trackState="reserved" />);
    const path = container.querySelector('path');
    expect(path.getAttribute('stroke')).toBe('#facc15');
  });

  it('applies the occupied track color', () => {
    const { container } = render(<InlineTrack piece={piece} svg={simpleSvg} trackState="occupied" />);
    const path = container.querySelector('path');
    expect(path.getAttribute('stroke')).toBe('#ef4444');
  });

  it('uses the light-mode free color when darkMode is false', () => {
    const { container } = render(<InlineTrack piece={piece} svg={simpleSvg} trackState="free" darkMode={false} />);
    const path = container.querySelector('path');
    expect(path.getAttribute('stroke')).toBe('#475569');
  });

  it('marks the main route active and branch inactive for a closed switch', () => {
    const { container } = render(
      <InlineTrack piece={piece} svg={switchSvg} isSwitch switchState="closed" trackState="free" />,
    );
    const main = container.querySelector('[data-route="main"]');
    const branch = container.querySelector('[data-route="branch"]');
    expect(main.getAttribute('stroke')).toBe('#e2e8f0');
    expect(branch.getAttribute('stroke')).toBe('#64748b');
  });

  it('marks the branch active and main inactive for an open switch', () => {
    const { container } = render(
      <InlineTrack piece={piece} svg={switchSvg} isSwitch switchState="open" trackState="free" />,
    );
    const main = container.querySelector('[data-route="main"]');
    const branch = container.querySelector('[data-route="branch"]');
    expect(main.getAttribute('stroke')).toBe('#64748b');
    expect(branch.getAttribute('stroke')).toBe('#e2e8f0');
  });

  it('sets the data-track-state attribute on the svg root', () => {
    const { container } = render(<InlineTrack piece={piece} svg={simpleSvg} trackState="reserved" />);
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('data-track-state')).toBe('reserved');
  });

  it('sets the data-switch-state attribute when isSwitch is true', () => {
    const { container } = render(
      <InlineTrack piece={piece} svg={switchSvg} isSwitch switchState="open" />,
    );
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('data-switch-state')).toBe('open');
  });
});
