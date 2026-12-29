import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { ChapterImagine } from '../components/journey/ChapterImagine';
import { ChapterDesign } from '../components/journey/ChapterDesign';
import { ChapterAssembly } from '../components/journey/ChapterAssembly';
import { ChapterSimulate } from '../components/journey/ChapterSimulate';
import { ChapterIntelligence } from '../components/journey/ChapterIntelligence';
import { ChapterCreation } from '../components/journey/ChapterCreation';
import {
  Closing,
  ExploreApplications,
  ExploreCapabilities,
  ExploreDownload,
  ExploreHelp,
  ExplorePlans,
} from '../components/journey/Explore';
import '../styles/journey.css';

/**
 * The engineering journey: imagination → design → assembly → simulation →
 * intelligence → creation, each chapter scrubbed by scroll, then the
 * product, its applications, downloads, plans and help.
 * The earlier pen-plotter chapters now live at /help/walkthrough.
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
    <div className="jx">
      <ChapterImagine releaseAvailable={releaseAvailable} />
      <ChapterDesign />
      <ChapterAssembly />
      <ChapterSimulate />
      <ChapterIntelligence />
      <ChapterCreation releaseAvailable={releaseAvailable} />
      <ExploreCapabilities />
      <ExploreApplications />
      <ExploreDownload releaseAvailable={releaseAvailable} />
      <ExplorePlans />
      <ExploreHelp />
      <Closing releaseAvailable={releaseAvailable} />
    </div>
  );
}
