import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import TrackImage from './TrackImage.jsx';

const piece = { id: 'straight', name: 'Straight', svgPath: 'tracks/straight.svg' };

describe('TrackImage', () => {
  it('renders an image element with the piece svgPath as href', () => {
    const { container } = render(<TrackImage piece={piece} />);
    const image = container.querySelector('image');
    expect(image).not.toBeNull();
    expect(image.getAttribute('href')).toBe('tracks/straight.svg');
  });

  it('uses default size of 46 for width and height', () => {
    const { container } = render(<TrackImage piece={piece} />);
    const image = container.querySelector('image');
    const expectedWidth = Math.sqrt(3) * 46;
    expect(Number(image.getAttribute('width'))).toBeCloseTo(expectedWidth, 1);
    expect(Number(image.getAttribute('height'))).toBe(92);
  });

  it('computes width and height from a custom size', () => {
    const { container } = render(<TrackImage piece={piece} size={82} />);
    const image = container.querySelector('image');
    const expectedWidth = Math.sqrt(3) * 82;
    expect(Number(image.getAttribute('width'))).toBeCloseTo(expectedWidth, 1);
    expect(Number(image.getAttribute('height'))).toBe(164);
  });

  it('centers the image by default with negative x and y', () => {
    const { container } = render(<TrackImage piece={piece} />);
    const image = container.querySelector('image');
    expect(Number(image.getAttribute('x'))).toBeLessThan(0);
    expect(Number(image.getAttribute('y'))).toBeLessThan(0);
  });

  it('positions at origin when centered is false', () => {
    const { container } = render(<TrackImage piece={piece} centered={false} />);
    const image = container.querySelector('image');
    expect(Number(image.getAttribute('x'))).toBe(0);
    expect(Number(image.getAttribute('y'))).toBe(0);
  });

  it('spreads extra props onto the image element', () => {
    const { container } = render(<TrackImage piece={piece} opacity="0.5" />);
    const image = container.querySelector('image');
    expect(image.getAttribute('opacity')).toBe('0.5');
  });
});
