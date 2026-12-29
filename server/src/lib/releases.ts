import fs from 'node:fs';
import type { ReleaseCatalogResponse, ReleaseManifest } from '@shared';
import { log } from './log';

/**
 * Loads the owner-approved release manifest from a JSON file (path in
 * SZM_RELEASE_MANIFEST_PATH). The site never invents a build: with no
 * manifest, the catalog is honestly empty and the early-access form is shown.
 */
export function loadManifest(manifestPath?: string): ReleaseManifest {
  const p = manifestPath ?? process.env.SZM_RELEASE_MANIFEST_PATH;
  if (!p) return {};
  try {
    const raw = fs.readFileSync(p, 'utf8');
    const parsed = JSON.parse(raw) as ReleaseManifest;
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed;
  } catch (err) {
    log.warn('release manifest unreadable', { error: (err as Error).message });
    return {};
  }
}

export function getReleaseCatalog(manifestPath?: string): ReleaseCatalogResponse {
  let manifest: ReleaseManifest = {};
  let sourceError = false;
  try {
    manifest = loadManifest(manifestPath);
  } catch {
    sourceError = true;
  }
  const hasAssets =
    (manifest.stable?.assets?.length ?? 0) > 0 ||
    (manifest.preview?.assets?.length ?? 0) > 0;
  return {
    available: hasAssets,
    sourceError,
    manifest,
    earlyAccessOpen: !hasAssets,
  };
}
