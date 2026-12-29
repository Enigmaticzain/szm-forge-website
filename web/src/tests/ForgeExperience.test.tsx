import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ForgeExperience } from '../components/ForgeExperience';

function renderExp() {
  return render(
    <MemoryRouter>
      <ForgeExperience />
    </MemoryRouter>,
  );
}

/** The decision readout is the one settled-state surface both modes share. */
function resultLine(): string {
  return document.querySelector('.fe-result')?.textContent ?? '';
}

/**
 * jsdom provides no WebGL context, so the experience must degrade to the
 * still + equivalent calculator: same copy, same pitch decision, same
 * settled result — driven by the one shared `measure()` model.
 */
describe('ForgeExperience without WebGL', () => {
  it('shows the opening copy and the short result before any interaction', async () => {
    renderExp();
    const heading = await screen.findByRole(
      'heading',
      { name: /one millimetre short/i },
      { timeout: 8000 },
    );
    expect(heading).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1\.00 mm pitch/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /1\.25 mm pitch/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /replay 4 turns/i })).toBeInTheDocument();
    expect(resultLine()).toContain('4.00 mm travelled');
    expect(resultLine()).toContain('1.00 mm short');
    // the still carries the same settled result for assistive tech
    expect(screen.getByRole('img', { name: /1\.00 mm short of the corner/i })).toBeInTheDocument();
  }, 15000);

  it('closes the corner with the matched 1.25 mm pair at four turns', async () => {
    renderExp();
    const pair125 = await screen.findByRole('button', { name: /1\.25 mm pitch/i });
    fireEvent.click(pair125);
    expect(resultLine()).toContain('5.00 mm travelled');
    expect(resultLine()).toContain('corner closed');
    expect(resultLine()).not.toContain('short');
    expect(screen.getByRole('img', { name: /the corner closes/i })).toBeInTheDocument();
  }, 15000);

  it('reports overtravel distinctly at five turns of the 1.25 mm pair', async () => {
    renderExp();
    fireEvent.click(await screen.findByRole('button', { name: /1\.25 mm pitch/i }));
    fireEvent.click(screen.getByRole('button', { name: /inspect assembly/i }));
    const slider = await screen.findByLabelText(/^turns/i);
    fireEvent.change(slider, { target: { value: '5' } });
    expect(resultLine()).toContain('6.25 mm travelled');
    expect(resultLine()).toContain('1.25 mm past target');
    expect(resultLine()).not.toContain('corner closed');
    expect(screen.getByRole('img', { name: /past the corner/i })).toBeInTheDocument();
  }, 15000);

  it('resets to the fitted pair and four turns', async () => {
    renderExp();
    fireEvent.click(await screen.findByRole('button', { name: /1\.25 mm pitch/i }));
    expect(resultLine()).toContain('corner closed');
    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }));
    expect(resultLine()).toContain('1.00 mm short');
    expect(resultLine()).not.toContain('corner closed');
  }, 15000);
});
