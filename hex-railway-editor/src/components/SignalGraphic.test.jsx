import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import SignalGraphic from './SignalGraphic.jsx';
import { SIGNAL_SCALE } from '../utils/signalVisuals.js';

const baseSignal = { direction: 0, aspect: 'red', q: 0, r: 0 };

describe('SignalGraphic', () => {
  it('renders a hitbox circle with the correct data attributes', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={100} cy={200} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    expect(hitbox).not.toBeNull();
    expect(hitbox.getAttribute('data-q')).toBe('0');
    expect(hitbox.getAttribute('data-r')).toBe('0');
    expect(hitbox.getAttribute('data-direction')).toBe('0');
  });

  it('positions the hitbox offset from center for direction 0', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={100} cy={200} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    const expectedX = 100 - 26 * SIGNAL_SCALE * Math.cos(0);
    const expectedY = 200 - 26 * SIGNAL_SCALE * Math.sin(0);
    expect(Number(hitbox.getAttribute('cx'))).toBeCloseTo(expectedX, 1);
    expect(Number(hitbox.getAttribute('cy'))).toBeCloseTo(expectedY, 1);
  });

  it('shifts the hitbox position for direction 90', () => {
    const signal = { ...baseSignal, direction: 90 };
    const { container } = render(<SignalGraphic signal={signal} cx={100} cy={200} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    const radians = 90 * Math.PI / 180;
    const expectedX = 100 - 26 * SIGNAL_SCALE * Math.cos(radians);
    const expectedY = 200 - 26 * SIGNAL_SCALE * Math.sin(radians);
    expect(Number(hitbox.getAttribute('cx'))).toBeCloseTo(expectedX, 1);
    expect(Number(hitbox.getAttribute('cy'))).toBeCloseTo(expectedY, 1);
  });

  it('sets the hitbox radius to 9 * SIGNAL_SCALE', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    expect(Number(hitbox.getAttribute('r'))).toBeCloseTo(9 * SIGNAL_SCALE, 1);
  });

  it('renders the signal SVG with the correct direction and aspect', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} />);
    const signalGroup = container.querySelector('[data-signal]');
    expect(signalGroup).not.toBeNull();
    expect(signalGroup.getAttribute('data-direction')).toBe('0');
    expect(signalGroup.getAttribute('data-aspect')).toBe('red');
  });

  it('renders a green lens when aspect is green', () => {
    const signal = { ...baseSignal, aspect: 'green' };
    const { container } = render(<SignalGraphic signal={signal} cx={0} cy={0} />);
    const greenLens = container.querySelector('[data-lens="green"]');
    expect(greenLens.getAttribute('fill')).toBe('#22c55e');
  });

  it('renders a red lens when aspect is red', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} />);
    const redLens = container.querySelector('[data-lens="red"]');
    expect(redLens.getAttribute('fill')).toBe('#ef4444');
  });

  it('adds a selection ring when selected is true', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} selected />);
    const selectionRing = container.querySelector('[data-start-selected]');
    expect(selectionRing).not.toBeNull();
  });

  it('does not render a selection ring when selected is false', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} selected={false} />);
    const selectionRing = container.querySelector('[data-start-selected]');
    expect(selectionRing).toBeNull();
  });

  it('disables pointer events on the outer group when ghost is true', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} ghost />);
    const outerGroup = container.querySelector('g');
    expect(outerGroup.getAttribute('pointer-events')).toBe('none');
  });

  it('disables pointer events on the hitbox when ghost is true', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} ghost />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    expect(hitbox.getAttribute('pointer-events')).toBe('none');
  });

  it('enables pointer events on the hitbox when ghost is false', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} ghost={false} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    expect(hitbox.getAttribute('pointer-events')).toBe('all');
  });

  it('calls onSelect with the signal when the hitbox is clicked (non-ghost)', () => {
    const onSelect = vi.fn();
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} onSelect={onSelect} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    fireEvent.click(hitbox);
    expect(onSelect).toHaveBeenCalledWith(baseSignal);
  });

  it('does not call onSelect when the hitbox is clicked in ghost mode', () => {
    const onSelect = vi.fn();
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} ghost onSelect={onSelect} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    fireEvent.click(hitbox);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('does not call onSelect when no callback is provided', () => {
    const { container } = render(<SignalGraphic signal={baseSignal} cx={0} cy={0} />);
    const hitbox = container.querySelector('[data-signal-hitbox]');
    expect(() => fireEvent.click(hitbox)).not.toThrow();
  });

  it('stops propagation on pointer down of the hitbox', () => {
    const parentHandler = vi.fn();
    const { container } = render(
      <g onPointerDown={parentHandler}>
        <SignalGraphic signal={baseSignal} cx={0} cy={0} />
      </g>,
    );
    const hitbox = container.querySelector('[data-signal-hitbox]');
    fireEvent.pointerDown(hitbox);
    expect(parentHandler).not.toHaveBeenCalled();
  });
});
