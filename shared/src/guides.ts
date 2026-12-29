import type { HelpGuide } from './types';

/**
 * Public help guides. These describe the prototype honestly: what works today,
 * what is experimental, and what is planned. They link visitors to /support
 * for personal help. No invented benchmarks, certifications or dates.
 */
export const HELP_GUIDES: HelpGuide[] = [
  {
    slug: 'install-szm-forge',
    title: 'Install SZM Forge',
    category: 'installation',
    summary: 'How to download, verify and install an approved build.',
    body:
      'Open the Download page and choose your operating system and architecture. ' +
      'We recommend the detected platform only when it is supported. Before installing, ' +
      'check the published size and SHA-256 checksum so you can confirm the file you ' +
      'received matches what we published. If no approved build is available yet, use the ' +
      'early-access form to be notified. Install steps and uninstall steps are listed ' +
      'per release.',
    updatedAt: '2024-01-01',
  },
  {
    slug: 'first-project',
    title: 'Your first project',
    category: 'first-project',
    summary: 'Open the workspace and try a single design change.',
    body:
      'Start a new project and add a part. Try the illustrative calculation on the home ' +
      'page: change one bolt pitch and watch how the linear travel changes. This is a ' +
      'teaching example only — it does not predict strength or fatigue. Save your work ' +
      'locally and export to a common interchange format when you are ready to share it.',
    updatedAt: '2024-01-01',
  },
  {
    slug: 'updates',
    title: 'Keep SZM Forge up to date',
    category: 'updates',
    summary: 'Understand stable vs preview channels.',
    body:
      'SZM Forge ships stable and preview channels. Stable builds are approved public ' +
      'releases; preview builds are separated and clearly labelled. Release notes list ' +
      'what changed and any known issues. Subscribe on the Download page to hear about ' +
      'new approved builds.',
    updatedAt: '2024-01-01',
  },
  {
    slug: 'troubleshooting',
    title: 'Troubleshooting',
    category: 'troubleshooting',
    summary: 'Common issues and how to report them safely.',
    body:
      'If the app will not start, confirm your system meets the listed requirements and ' +
      'that the installer checksum matches. For anything you cannot resolve, open a ' +
      'support request from the Help page. Never send passwords or confidential designs ' +
      'through support — describe the problem and attach redacted details only.',
    updatedAt: '2024-01-01',
  },
  {
    slug: 'activation',
    title: 'Activate a subscription',
    category: 'activation',
    summary: 'How entitlements connect to your desktop app.',
    body:
      'When sales open, checkout happens in a secure payment session associated with your ' +
      'signed-in account. We show a pending state until payment is confirmed — access is ' +
      'never granted from a redirect alone. Once confirmed, your desktop app picks up the ' +
      'entitlement on the next sign-in. Until then, downloads and help stay available ' +
      'independently of sales.',
    updatedAt: '2024-01-01',
  },
  {
    slug: 'billing',
    title: 'Billing and invoices',
    category: 'billing',
    summary: 'Where to find invoices, change plans or cancel.',
    body:
      'Your account page shows the current plan, next charge or access end date, payment ' +
      'method and invoices. You can change plans or cancel from there. Cancellation stops ' +
      'future charges but keeps access until the end of the paid period. Invoices reflect ' +
      'gross sales, discounts, taxes and fees where applicable. Real invoices are issued by ' +
      'the payment provider.',
    updatedAt: '2024-01-01',
  },
];

export function findGuide(slug: string): HelpGuide | undefined {
  return HELP_GUIDES.find((g) => g.slug === slug);
}
