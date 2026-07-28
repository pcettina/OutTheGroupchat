import Link from 'next/link';
import type { ReactNode } from 'react';

/**
 * Shared presentational chrome for the public legal / trust pages
 * (`/privacy`, `/terms`, `/about`).
 *
 * Server component by design — these pages are static, unauthenticated and
 * must render without a session. It deliberately does NOT pull in the app
 * `Navigation` (a client component tied to auth state) so the pages stay
 * renderable to logged-out visitors, crawlers and app-store reviewers.
 */

export interface LegalPageShellProps {
  /** Page heading (h1). */
  title: string;
  /** One-line standfirst under the heading. */
  subtitle?: string;
  /** Human-readable date, e.g. “2026-07-27”. Omitted on non-policy pages. */
  lastUpdated?: string;
  /** Page body — normally a series of {@link LegalSection} blocks. */
  children: ReactNode;
}

/**
 * Full-page wrapper: constrained measure, back-link, title block, footer with
 * cross-links between the three legal/trust surfaces.
 */
export function LegalPageShell({
  title,
  subtitle,
  lastUpdated,
  children,
}: LegalPageShellProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-16 pb-24 sm:px-6 lg:px-8">
      <Link
        href="/"
        className="text-sm font-medium text-otg-sodium transition hover:text-otg-sodium-400"
      >
        &larr; OutTheGroupchat
      </Link>

      <header className="mt-8 border-b border-otg-border pb-8">
        <h1 className="font-display text-4xl font-bold tracking-tight text-otg-text-bright">
          {title}
        </h1>
        {subtitle ? (
          <p className="mt-3 text-base leading-relaxed text-otg-text-dim">{subtitle}</p>
        ) : null}
        {lastUpdated ? (
          <p className="mt-4 text-sm text-otg-text-dim">Last updated: {lastUpdated}</p>
        ) : null}
      </header>

      <div className="mt-10 space-y-10">{children}</div>

      <footer className="mt-16 border-t border-otg-border pt-8">
        <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <Link href="/about" className="text-otg-text-dim transition hover:text-otg-text-bright">
            About
          </Link>
          <Link href="/privacy" className="text-otg-text-dim transition hover:text-otg-text-bright">
            Privacy Policy
          </Link>
          <Link href="/terms" className="text-otg-text-dim transition hover:text-otg-text-bright">
            Terms of Service
          </Link>
        </nav>
      </footer>
    </div>
  );
}

export interface LegalSectionProps {
  /** Stable anchor id so clauses can be linked to directly. */
  id: string;
  /** Section heading (h2). */
  heading: string;
  children: ReactNode;
}

/**
 * One numbered/anchored clause block. Body copy inherits a readable measure
 * and the muted body colour; headings stay bright.
 */
export function LegalSection({ id, heading, children }: LegalSectionProps) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-8">
      <h2
        id={`${id}-heading`}
        className="font-display text-xl font-bold tracking-tight text-otg-text-bright"
      >
        {heading}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed text-otg-text-dim [&_a]:text-otg-sodium [&_a]:underline [&_a]:underline-offset-2 [&_li]:leading-relaxed [&_strong]:text-otg-text-bright [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export interface LegalCalloutProps {
  /** Short label rendered above the callout body. */
  label: string;
  children: ReactNode;
}

/**
 * Highlighted box for the two things a reader must not miss: the “not yet
 * lawyer-reviewed” banner and the founder-input placeholders.
 */
export function LegalCallout({ label, children }: LegalCalloutProps) {
  return (
    <aside className="rounded-2xl border border-otg-bourbon/40 bg-otg-bourbon/10 p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-otg-bourbon">{label}</p>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-otg-text-dim">{children}</div>
    </aside>
  );
}
