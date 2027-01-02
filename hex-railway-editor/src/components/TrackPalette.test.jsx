import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import TrackPalette from './TrackPalette.jsx';
import { trackPalette } from '../config/trackPalette.js';

describe('TrackPalette', () => {
  it('renders one button per piece in the track palette', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(trackPalette.length);
  });

  it('assigns a data-testid to each palette button', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    for (const piece of trackPalette) {
      expect(screen.getByTestId(`palette-${piece.id}`)).toBeInTheDocument();
    }
  });

  it('displays the piece name and category for each button', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    const straightButton = screen.getByTestId('palette-straight');
    expect(straightButton).toHaveTextContent('Straight track');
    expect(straightButton).toHaveTextContent('Straight');
  });

  it('marks the selected piece with aria-pressed true', () => {
    render(<TrackPalette selectedId="switch" onSelect={vi.fn()} />);
    expect(screen.getByTestId('palette-switch')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('palette-straight')).toHaveAttribute('aria-pressed', 'false');
  });

  it('calls onSelect with the piece id when a button is clicked', () => {
    const onSelect = vi.fn();
    render(<TrackPalette selectedId="straight" onSelect={onSelect} />);
    fireEvent.click(screen.getByTestId('palette-curve-gentle'));
    expect(onSelect).toHaveBeenCalledWith('curve-gentle');
  });

  it('renders ghost signal hitboxes for pieces with baseSignals', () => {
    const { container } = render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    const signalButton = screen.getByTestId('palette-signal-straight');
    const hitboxes = signalButton.querySelectorAll('[data-signal-hitbox]');
    expect(hitboxes).toHaveLength(1);
  });

  it('renders two ghost signal hitboxes for bi-directional signal tracks', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    const doubleButton = screen.getByTestId('palette-signal-straight-double');
    const hitboxes = doubleButton.querySelectorAll('[data-signal-hitbox]');
    expect(hitboxes).toHaveLength(2);
  });

  it('renders no signal hitboxes for pieces without baseSignals', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    const straightButton = screen.getByTestId('palette-straight');
    const hitboxes = straightButton.querySelectorAll('[data-signal-hitbox]');
    expect(hitboxes).toHaveLength(0);
  });

  it('renders the track pieces heading', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    expect(screen.getByRole('heading', { name: /track pieces/i })).toBeInTheDocument();
  });

  it('renders the quick tip section with keyboard hints', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    expect(screen.getByText(/quick tip/i)).toBeInTheDocument();
    expect(screen.getByText(/rotate the brush/i)).toBeInTheDocument();
  });

  it('renders a track image for each piece', () => {
    render(<TrackPalette selectedId="straight" onSelect={vi.fn()} />);
    const straightButton = screen.getByTestId('palette-straight');
    const image = straightButton.querySelector('image');
    expect(image).not.toBeNull();
    expect(image.getAttribute('href')).toBe('tracks/straight.svg');
  });
});
