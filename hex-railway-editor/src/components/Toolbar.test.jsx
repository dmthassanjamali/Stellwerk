import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import Toolbar from './Toolbar.jsx';

function defaultProps(overrides = {}) {
  return {
    mode: 'place',
    setMode: vi.fn(),
    brushRotation: 0,
    onRotateBrush: vi.fn(),
    flipX: false,
    flipY: false,
    onFlip: vi.fn(),
    onUndo: vi.fn(),
    onRedo: vi.fn(),
    canUndo: false,
    canRedo: false,
    showGrid: true,
    setShowGrid: vi.fn(),
    showCoordinates: false,
    setShowCoordinates: vi.fn(),
    darkMode: true,
    setDarkMode: vi.fn(),
    onResetView: vi.fn(),
    onCancelRoute: vi.fn(),
    onResetInterlocking: vi.fn(),
    onExportJson: vi.fn(),
    onImportJson: vi.fn(),
    onExportSvg: vi.fn(),
    onExportPng: vi.fn(),
    columns: 6,
    rows: 6,
    onApplyGrid: vi.fn(),
    ...overrides,
  };
}

describe('Toolbar', () => {
  let props;

  beforeEach(() => {
    props = defaultProps();
  });

  describe('mode buttons', () => {
    it('renders all six mode buttons', () => {
      render(<Toolbar {...props} />);
      const labels = ['Place', 'Rotate', 'Toggle Switch', 'Mirror', 'Eraser', 'Pan'];
      for (const label of labels) {
        expect(screen.getByRole('button', { name: new RegExp(`^${label}$`, 'i') })).toBeInTheDocument();
      }
    });

    it('marks the active mode button with aria-pressed true', () => {
      render(<Toolbar {...props} mode="rotate" />);
      expect(screen.getByRole('button', { name: /^Rotate$/i })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: /^Place$/i })).toHaveAttribute('aria-pressed', 'false');
    });

    it('calls setMode with the mode value when a mode button is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /^Eraser$/i }));
      expect(props.setMode).toHaveBeenCalledWith('eraser');
    });
  });

  describe('brush controls', () => {
    it('displays the current brush rotation', () => {
      render(<Toolbar {...props} brushRotation={120} />);
      expect(screen.getByTestId('brush-rotation')).toHaveTextContent('120°');
    });

    it('calls onRotateBrush with 60 when the rotate button is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /rotate brush/i }));
      expect(props.onRotateBrush).toHaveBeenCalledWith(60);
    });

    it('reflects flipX state on the flip horizontal button', () => {
      render(<Toolbar {...props} flipX />);
      expect(screen.getByTestId('flip-x')).toHaveAttribute('aria-pressed', 'true');
    });

    it('calls onFlip with x when flip horizontal is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByTestId('flip-x'));
      expect(props.onFlip).toHaveBeenCalledWith('x');
    });

    it('reflects flipY state on the flip vertical button', () => {
      render(<Toolbar {...props} flipY />);
      expect(screen.getByTestId('flip-y')).toHaveAttribute('aria-pressed', 'true');
    });

    it('calls onFlip with y when flip vertical is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByTestId('flip-y'));
      expect(props.onFlip).toHaveBeenCalledWith('y');
    });
  });

  describe('undo and redo', () => {
    it('disables the undo button when canUndo is false', () => {
      render(<Toolbar {...props} canUndo={false} />);
      expect(screen.getByRole('button', { name: /undo/i })).toBeDisabled();
    });

    it('enables the undo button when canUndo is true', () => {
      render(<Toolbar {...props} canUndo />);
      expect(screen.getByRole('button', { name: /undo/i })).toBeEnabled();
    });

    it('calls onUndo when the undo button is clicked', () => {
      render(<Toolbar {...props} canUndo />);
      fireEvent.click(screen.getByRole('button', { name: /undo/i }));
      expect(props.onUndo).toHaveBeenCalled();
    });

    it('disables the redo button when canRedo is false', () => {
      render(<Toolbar {...props} canRedo={false} />);
      expect(screen.getByRole('button', { name: /redo/i })).toBeDisabled();
    });

    it('calls onRedo when the redo button is clicked', () => {
      render(<Toolbar {...props} canRedo />);
      fireEvent.click(screen.getByRole('button', { name: /redo/i }));
      expect(props.onRedo).toHaveBeenCalled();
    });
  });

  describe('checkboxes', () => {
    it('reflects the showGrid state on the grid checkbox', () => {
      render(<Toolbar {...props} showGrid />);
      const gridCheckbox = screen.getByRole('checkbox', { name: /grid borders/i });
      expect(gridCheckbox).toBeChecked();
    });

    it('calls setShowGrid when the grid checkbox is toggled', () => {
      render(<Toolbar {...props} showGrid />);
      const gridCheckbox = screen.getByRole('checkbox', { name: /grid borders/i });
      fireEvent.click(gridCheckbox);
      expect(props.setShowGrid).toHaveBeenCalledWith(false);
    });

    it('reflects the showCoordinates state on the coordinates checkbox', () => {
      render(<Toolbar {...props} showCoordinates />);
      const coordCheckbox = screen.getByRole('checkbox', { name: /\(q, r\) labels/i });
      expect(coordCheckbox).toBeChecked();
    });

    it('calls setShowCoordinates when the coordinates checkbox is toggled', () => {
      render(<Toolbar {...props} showCoordinates={false} />);
      const coordCheckbox = screen.getByRole('checkbox', { name: /\(q, r\) labels/i });
      fireEvent.click(coordCheckbox);
      expect(props.setShowCoordinates).toHaveBeenCalledWith(true);
    });

    it('reflects the darkMode state on the dark canvas checkbox', () => {
      render(<Toolbar {...props} darkMode />);
      const darkCheckbox = screen.getByRole('checkbox', { name: /dark canvas/i });
      expect(darkCheckbox).toBeChecked();
    });

    it('calls setDarkMode when the dark canvas checkbox is toggled', () => {
      render(<Toolbar {...props} darkMode />);
      const darkCheckbox = screen.getByRole('checkbox', { name: /dark canvas/i });
      fireEvent.click(darkCheckbox);
      expect(props.setDarkMode).toHaveBeenCalledWith(false);
    });
  });

  describe('grid size inputs', () => {
    it('displays the columns and rows values', () => {
      render(<Toolbar {...props} columns={10} rows={8} />);
      const inputs = screen.getAllByRole('spinbutton');
      expect(inputs[0]).toHaveValue(10);
      expect(inputs[1]).toHaveValue(8);
    });

    it('calls onApplyGrid with parsed numbers when apply grid is clicked', () => {
      render(<Toolbar {...props} columns={6} rows={6} />);
      fireEvent.click(screen.getByRole('button', { name: /apply grid/i }));
      expect(props.onApplyGrid).toHaveBeenCalledWith(6, 6);
    });

    it('updates the columns input when the user types a new value', () => {
      render(<Toolbar {...props} columns={6} rows={6} />);
      const columnsInput = screen.getAllByRole('spinbutton')[0];
      fireEvent.change(columnsInput, { target: { value: '12' } });
      fireEvent.click(screen.getByRole('button', { name: /apply grid/i }));
      expect(props.onApplyGrid).toHaveBeenCalledWith(12, 6);
    });
  });

  describe('action buttons', () => {
    it('calls onResetView when reset view is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /reset view/i }));
      expect(props.onResetView).toHaveBeenCalled();
    });

    it('calls onCancelRoute when cancel route is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /cancel route/i }));
      expect(props.onCancelRoute).toHaveBeenCalled();
    });

    it('calls onResetInterlocking when reset interlocking is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /reset interlocking/i }));
      expect(props.onResetInterlocking).toHaveBeenCalled();
    });

    it('calls onExportJson when export json is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /export json/i }));
      expect(props.onExportJson).toHaveBeenCalled();
    });

    it('calls onExportSvg when export svg is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /export svg/i }));
      expect(props.onExportSvg).toHaveBeenCalled();
    });

    it('calls onExportPng when export png is clicked', () => {
      render(<Toolbar {...props} />);
      fireEvent.click(screen.getByRole('button', { name: /export png/i }));
      expect(props.onExportPng).toHaveBeenCalled();
    });
  });

  describe('import', () => {
    it('renders a hidden file input for JSON import', () => {
      const { container } = render(<Toolbar {...props} />);
      const fileInput = container.querySelector('input[type="file"]');
      expect(fileInput).not.toBeNull();
      expect(fileInput).toHaveAttribute('accept', '.json,application/json');
    });

    it('calls onImportJson with the selected file', () => {
      const { container } = render(<Toolbar {...props} />);
      const fileInput = container.querySelector('input[type="file"]');
      const file = new File(['{}'], 'test.json', { type: 'application/json' });
      fireEvent.change(fileInput, { target: { files: [file] } });
      expect(props.onImportJson).toHaveBeenCalledWith(file);
    });

    it('does not call onImportJson when no file is selected', () => {
      const { container } = render(<Toolbar {...props} />);
      const fileInput = container.querySelector('input[type="file"]');
      fireEvent.change(fileInput, { target: { files: [] } });
      expect(props.onImportJson).not.toHaveBeenCalled();
    });
  });

  it('renders the toolbar section with the correct aria-label', () => {
    render(<Toolbar {...props} />);
    expect(screen.getByRole('region', { name: /editor toolbar/i })).toBeInTheDocument();
  });
});
