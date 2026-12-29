import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { ChapterMachine } from '../components/cinema/ChapterMachine';
import { ChapterPrecision } from '../components/cinema/ChapterPrecision';
import { ChapterMechanism } from '../components/cinema/ChapterMechanism';
import { ChapterDecision } from '../components/cinema/ChapterDecision';
import { ChapterDrawing } from '../components/cinema/ChapterDrawing';
import { ChapterCreation } from '../components/cinema/ChapterCreation';

/**
 * Worked example: following one millimetre through a pen plotter — the
 * error, its mechanical cause, the decision that fixes it and the part it
 * becomes. Formerly the homepage; now a lesson in the documentation.
 */
export function WalkthroughPage() {
  const [releaseAvailable, setReleaseAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .releases()
      .then((data) => {
        if (!cancelled) setReleaseAvailable(data.available);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="cx">
      <nav className="walk-crumb" aria-label="Breadcrumb">
        <Link to="/help">Documentation</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Walkthrough: one millimetre on a pen plotter</span>
      </nav>
      <ChapterMachine releaseAvailable={releaseAvailable} />
      <ChapterPrecision />
      <ChapterMechanism />
      <ChapterDecision />
      <ChapterDrawing />
      <ChapterCreation releaseAvailable={releaseAvailable} />
    </div>
  );
}
