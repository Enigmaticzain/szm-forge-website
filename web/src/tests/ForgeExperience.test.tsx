import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ForgeExperience } from '../components/ForgeExperience';

/**
 * jsdom provides no WebGL context, so the experience must degrade
 * gracefully to the explanatory fallback instead of throwing.
 */
describe('ForgeExperience', () => {
  it('shows the fallback when WebGL is unavailable', async () => {
    render(<ForgeExperience />);
    const heading = await screen.findByRole('heading', {
      name: /what happens if you change one part/i,
    }, { timeout: 8000 });
    expect(heading).toBeInTheDocument();
    expect(screen.getByText(/could not start on this device/i)).toBeInTheDocument();
  });
});
