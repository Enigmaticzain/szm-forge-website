import type { SupportedArch, SupportedOs } from '@szm-forge/shared';

export interface DetectedPlatform {
  os: SupportedOs;
  arch: SupportedArch;
}

/**
 * Best-effort platform detection used only to *highlight* the likely download
 * row. It never hides other platforms and never blocks a manual choice.
 */
export function detectPlatform(nav: Navigator = navigator): DetectedPlatform {
  const ua = `${nav.userAgent ?? ''} ${nav.platform ?? ''}`.toLowerCase();
  const uad = (nav as Navigator & { userAgentData?: { platform?: string; getHighEntropyValues?: unknown } }).userAgentData;
  const platformText = `${ua} ${(uad?.platform ?? '').toLowerCase()}`;

  let os: SupportedOs = 'linux';
  if (platformText.includes('win')) os = 'windows';
  else if (/mac|iphone|ipad/.test(platformText)) os = 'macos';

  let arch: SupportedArch = 'x64';
  if (/arm64|aarch64|armv|apple silicon/.test(platformText)) arch = 'arm64';

  return { os, arch };
}
