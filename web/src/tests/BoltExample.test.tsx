import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BoltExample } from '../components/BoltExample';

describe('BoltExample', () => {
  it('shows 5 mm travel and a nut match for 1.25 mm pitch', () => {
    render(<BoltExample />);
    expect(screen.getByText(/move the ideal bolt/)).toBeInTheDocument();
    expect(screen.getByText('5 mm')).toBeInTheDocument();
    expect(screen.getByText(/matches the 1.25 mm nut/)).toBeInTheDocument();
  });

  it('updates travel and warns about mismatch for 1.00 mm pitch', () => {
    render(<BoltExample />);
    fireEvent.click(screen.getByRole('radio', { name: /1.00 mm pitch/ }));
    expect(screen.getAllByText('4 mm').length).toBeGreaterThan(0);
    expect(screen.getByText(/Mismatch: the 1.25 mm nut no longer matches/)).toBeInTheDocument();
  });
});
