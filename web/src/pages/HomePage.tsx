import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { ChapterMachine } from '../components/cinema/ChapterMachine';
import { ChapterPrecision } from '../components/cinema/ChapterPrecision';
import { ChapterMechanism } from '../components/cinema/ChapterMechanism';
import { ChapterDecision } from '../components/cinema/ChapterDecision';
import { ChapterDrawing } from '../components/cinema/ChapterDrawing';
import { ChapterCreation } from '../components/cinema/ChapterCreation';

/**
 * Six connected chapters following one millimetre: the machine, the error,
 * its mechanical cause, the decision that fixes it, the part it becomes and
 * the finished machine — ending in downloads, early access and support.
 */
export function HomePage() {
  const [releaseAvailable, setReleaseAvailable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .releases()
      .then((data) => {
        if (!cancelled) setReleaseAvailable(data.available);
      })
      .catch(() => {
        /* offline or source error: early access remains the honest CTA */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="cx">
      <ChapterMachine releaseAvailable={releaseAvailable} />
      <ChapterPrecision />
      <ChapterMechanism />
      <ChapterDecision />
      <ChapterDrawing />
      <ChapterCreation releaseAvailable={releaseAvailable} />
    </div>
  );
}
