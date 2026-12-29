/**
 * Release / download domain types.
 *
 * The site never links private CI artifacts or presents an unapproved build as
 * a public release. The server exposes whatever the owner has placed in a
 * trusted release manifest (approved GitHub Releases assets or a vetted file).
 * When the catalog is empty or the release service is unreachable, the site
 * falls back to the early-access flow. See SZM-Forge-Website-Prompt.md.
 */

export type SupportedOs = 'windows' | 'macos' | 'linux';
export type SupportedArch = 'x64' | 'arm64';

export interface ReleaseAsset {
  os: SupportedOs;
  arch: SupportedArch;
  /** Human label, e.g. "Windows · x64". */
  label: string;
  /** Direct, public download URL (approved asset only). */
  url: string;
  /** Size in bytes. */
  sizeBytes: number;
  /** Integrity check (SHA-256 hex). */
  sha256: string;
  /** Minimum OS version or runtime requirement. */
  minRequirements?: string;
}

export interface ReleaseNote {
  version: string;
  channel: 'stable' | 'preview';
  date: string; // ISO date
  notes: string[];
  knownIssues?: string[];
}

export interface ReleaseManifest {
  /** Latest stable channel entry, if any approved build exists. */
  stable?: {
    version: string;
    channel: 'stable';
    date: string;
    assets: ReleaseAsset[];
    requirements: string;
    install: string[];
    uninstall: string[];
    notes: ReleaseNote;
  };
  /** Latest preview channel entry, separated from stable. */
  preview?: {
    version: string;
    channel: 'preview';
    date: string;
    assets: ReleaseAsset[];
    requirements: string;
    install: string[];
    uninstall: string[];
    notes: ReleaseNote;
  };
}

export interface ReleaseCatalogResponse {
  /** True when at least one approved asset is published. */
  available: boolean;
  /** True when the release source could not be reached (treated separately
   *  from an intentionally empty catalog). */
  sourceError: boolean;
  manifest: ReleaseManifest;
  /** When no asset is available, the early-access form is the path forward. */
  earlyAccessOpen: boolean;
}

export const OS_LABELS: Record<SupportedOs, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
};

export const ARCH_LABELS: Record<SupportedArch, string> = {
  x64: 'x64',
  arm64: 'Apple Silicon / ARM64',
};

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes / 1024;
  let i = 0;
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024;
    i++;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[i]}`;
}
