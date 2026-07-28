/*
  ---------------------------------------------------------------------------
  ENGINEERING DRAFT — NOT LEGAL ADVICE.

  These terms were drafted in good faith by reading the actual codebase so that
  every enforcement claim below (blocking, reporting, rate limits, deletion)
  matches behaviour that really exists in the API routes. They have NOT been
  reviewed by a lawyer. They MUST be reviewed by qualified counsel before the
  public beta opens — in particular the warranty disclaimer, the limitation of
  liability, the assumption-of-risk clause and the governing-law clause.

  FOUNDER INPUT REQUIRED (search for "FOUNDER" in this file):
    - Legal entity name and registered address.
    - Governing law + venue (jurisdiction) — section 12 is a placeholder.
    - Whether arbitration / class-action waiver language is wanted (omitted here
      deliberately; it is jurisdiction-sensitive and needs counsel).
    - legal@outthegroupchat.com and safety@outthegroupchat.com — confirm these
      mailboxes exist and are monitored.
  ---------------------------------------------------------------------------
*/
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  LegalCallout,
  LegalPageShell,
  LegalSection,
} from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'Terms of Service — OutTheGroupchat',
  description:
    'The rules for using OutTheGroupchat — eligibility, acceptable use, safety when meeting people in person, and how accounts are terminated.',
};

const LAST_UPDATED = '2026-07-27';

export default function TermsOfServicePage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle="OutTheGroupchat gets people to meet in person. That makes some of these terms — especially section 7, about meeting people in real life — worth actually reading."
      lastUpdated={LAST_UPDATED}
    >
      <LegalCallout label="Draft notice">
        <p>
          This is a good-faith engineering draft written from the actual behaviour of the
          software. It has <strong>not</strong> been reviewed by a lawyer, and it must be
          before the public beta opens. Clauses marked as placeholders below still need
          founder and counsel input.
        </p>
      </LegalCallout>

      <LegalSection id="acceptance" heading="1. Agreement">
        <p>
          By creating an account or using OutTheGroupchat (“OTG”, “the service”), you agree to
          these terms and to our{' '}
          <Link href="/privacy">Privacy Policy</Link>. If you do not agree, do not use the
          service.
        </p>
        <p>
          {/* FOUNDER: replace with registered legal entity name and address. */}
          The service is operated by [LEGAL ENTITY NAME AND REGISTERED ADDRESS — TO BE
          CONFIRMED BY THE FOUNDER BEFORE PUBLIC BETA].
        </p>
      </LegalSection>

      <LegalSection id="eligibility" heading="2. Eligibility">
        <ul>
          <li>You must be at least <strong>18 years old</strong>.</li>
          <li>
            You must be able to form a binding contract and must not be barred from using the
            service under applicable law.
          </li>
          <li>
            One account per person. Accounts are personal — do not share credentials or let
            someone else use your account.
          </li>
          <li>
            If your account has been terminated for a violation of these terms, you may not
            create a new one.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="beta" heading="3. Beta status">
        <p>
          OTG is pre-launch. Features change, break and get removed. Data may be reset during
          the beta period, and we will tell you before we do that deliberately. Nothing about
          the beta should be read as a promise that a given feature will ship or persist.
        </p>
      </LegalSection>

      <LegalSection id="account-security" heading="4. Your account and its security">
        <p>
          You are responsible for what happens under your account. Passwords are stored only as
          hashes — we cannot recover one for you, only reset it. Sessions expire after thirty
          days. Repeated failed sign-in attempts are progressively slowed to frustrate
          credential-stuffing; this may temporarily delay your own sign-in if you mistype your
          password many times.
        </p>
        <p>Tell us immediately if you believe your account has been accessed by someone else.</p>
      </LegalSection>

      <LegalSection id="acceptable-use" heading="5. Acceptable use">
        <p>You agree not to:</p>
        <ul>
          <li>Harass, threaten, stalk, or intimidate anyone.</li>
          <li>
            Impersonate another person, misrepresent your identity, or create an account on
            someone else&rsquo;s behalf without their consent.
          </li>
          <li>Post content that is unlawful, hateful, sexually explicit, or promotes violence.</li>
          <li>Spam, advertise, or use the service for unsolicited commercial promotion.</li>
          <li>
            Use another person&rsquo;s location information — including anything you see on a
            heatmap or a check-in — to track, surveil, follow, or show up on someone who has
            not invited you.
          </li>
          <li>
            Scrape, crawl, bulk-export, or use automated tools against the service, or attempt
            to circumvent rate limits, authentication, or the privacy controls described in the{' '}
            <Link href="/privacy">Privacy Policy</Link>.
          </li>
          <li>Probe, scan, or attempt to breach the security of the service.</li>
          <li>Re-share another member&rsquo;s location, plans, or content outside the service
            without their consent.</li>
        </ul>
      </LegalSection>

      <LegalSection id="safety-tools" heading="6. Safety tools we actually enforce">
        <p>
          These are not aspirational — each one is implemented in the product today.
        </p>
        <ul>
          <li>
            <strong>Blocking.</strong> You can block any member. A block is one-directional and
            takes effect immediately: it also severs any existing Crew connection between you
            and that person in the same operation, so they lose the visibility that connection
            granted. Blocking the same person twice is harmless.
          </li>
          <li>
            <strong>Reporting.</strong> You can report a member or a meetup. Reports carry a
            reason — spam, harassment, inappropriate content, impersonation, a safety concern,
            or other — plus any detail you write. Every report is filed with a review status
            and moves to reviewed, actioned, or dismissed.
          </li>
          <li>
            <strong>Rate limits and anti-spam quotas.</strong> Requests are limited per minute,
            and content creation (meetups, Crew requests and similar) is additionally capped at
            ten per rolling twenty-four hours per account. Sustained abuse of these limits is
            itself a violation of these terms.
          </li>
          <li>
            <strong>Input validation and sanitisation.</strong> Everything you submit is
            schema-validated, and user-written content is sanitised before it is displayed to
            anyone else.
          </li>
          <li>
            <strong>Privacy defaults.</strong> Location contribution defaults to nobody, and
            precise coordinates are never shared with another member.
          </li>
        </ul>
        <p>
          We may act on reports by removing content, restricting features, or terminating
          accounts. We do not promise a specific response time during the beta.
        </p>
      </LegalSection>

      <LegalSection
        id="meeting-in-person"
        heading="7. Meeting people in person — assumption of risk"
      >
        <p>
          <strong>
            The entire point of this product is to get you to meet people in the physical
            world. You do so at your own risk.
          </strong>
        </p>
        <p>
          We do not verify identities. We do not run background checks. We do not vet venues.
          We are not present at, and do not supervise, any meetup arranged through the service,
          and we are not a party to any interaction between members.
        </p>
        <p>Please use ordinary sense, particularly with people you do not already know well:</p>
        <ul>
          <li>Meet in a public place the first time.</li>
          <li>Tell someone you trust where you are going and when you expect to be back.</li>
          <li>Arrange your own transport, and keep a way to leave.</li>
          <li>Do not share your home address, financial details, or identity documents.</li>
          <li>
            Trust your instincts and leave if something feels wrong. Then block and report.
          </li>
          <li>
            {/* FOUNDER: confirm this mailbox before publishing. */}
            If you are in immediate danger, contact your local emergency services first. Then,
            if it involves a member, report it in the app or email{' '}
            <a href="mailto:safety@outthegroupchat.com">safety@outthegroupchat.com</a>{' '}
            (placeholder address — to be confirmed by the founder).
          </li>
        </ul>
        <p>
          To the fullest extent permitted by law, you assume the risks of meeting other members
          in person and release us from claims arising out of those interactions.
        </p>
      </LegalSection>

      <LegalSection id="content" heading="8. Your content">
        <p>
          You keep ownership of what you create — your profile, intents, notes, posts, comments
          and meetup descriptions. You grant us a non-exclusive, worldwide, royalty-free licence
          to host, store, reproduce and display that content solely to operate the service and
          show it to the people you have chosen to show it to. That licence ends when you delete
          the content or your account, except for copies we must retain for the safety and legal
          reasons in section 9.
        </p>
        <p>
          You are responsible for your content and confirm you have the right to post it. We may
          remove content that violates these terms without notice.
        </p>
      </LegalSection>

      <LegalSection id="termination" heading="9. Suspension, termination and deletion">
        <p>
          <strong>You can leave at any time.</strong> Delete your account at{' '}
          <Link href="/settings/account">Account settings</Link>. Deletion is permanent and
          removes your data — including your entire location contribution history — as described
          in the <Link href="/privacy">Privacy Policy</Link>.
        </p>
        <p>
          We may suspend or terminate an account that violates these terms, that creates a risk
          to other members, or that we are required to act on by law. Where it is reasonable and
          safe to do so, we will tell you why.
        </p>
        <p>
          We may retain limited records after termination where we need them for safety,
          fraud-prevention or legal reasons — for example, records of reports and of enforcement
          actions.
        </p>
      </LegalSection>

      <LegalSection id="availability" heading="10. Service availability and changes">
        <p>
          We may change, suspend or discontinue any part of the service. We do not guarantee
          uptime, and notifications, emails and real-time updates may be delayed or lost. Do not
          rely on the service for anything time-critical or safety-critical.
        </p>
      </LegalSection>

      <LegalSection id="disclaimers" heading="11. Disclaimers and limitation of liability">
        <p>
          The service is provided <strong>“as is” and “as available”</strong>, without
          warranties of any kind, whether express or implied, including any implied warranties
          of merchantability, fitness for a particular purpose, or non-infringement. We do not
          warrant that the service will be uninterrupted, secure or error-free, that venue
          information from third-party sources is accurate, or that other members are who they
          say they are.
        </p>
        <p>
          To the fullest extent permitted by law, we are not liable for indirect, incidental,
          special, consequential or punitive damages, or for loss of data, goodwill or profits,
          arising out of your use of the service or your interactions with other members.
        </p>
        <p>
          Some jurisdictions do not allow these exclusions, in which case they apply only to the
          extent permitted. Nothing here excludes liability that cannot lawfully be excluded.
        </p>
        <p>
          <strong>
            Placeholder: the liability cap and any arbitration or class-action terms are
            deliberately left for counsel to draft. Do not open the public beta with this section
            unreviewed.
          </strong>
        </p>
      </LegalSection>

      <LegalSection id="governing-law" heading="12. Governing law and venue">
        <p>
          {/* FOUNDER: choose governing law + venue with counsel. */}
          <strong>
            [GOVERNING LAW AND VENUE — PLACEHOLDER, TO BE SET BY THE FOUNDER WITH COUNSEL.]
          </strong>{' '}
          These terms will be governed by the laws of [JURISDICTION], without regard to its
          conflict-of-law rules, and disputes will be resolved in the courts of [VENUE]. This
          choice affects consumer rights and must be made deliberately, not copied from another
          product.
        </p>
      </LegalSection>

      <LegalSection id="changes" heading="13. Changes to these terms">
        <p>
          We may update these terms. When we do, we will change the date at the top of this page
          and, for material changes, notify you in the app. Continuing to use the service after a
          change means you accept the updated terms.
        </p>
      </LegalSection>

      <LegalSection id="contact" heading="14. Contact">
        <p>
          {/* FOUNDER: confirm this mailbox exists and is monitored. */}
          Questions about these terms:{' '}
          <a href="mailto:legal@outthegroupchat.com">legal@outthegroupchat.com</a>{' '}
          (placeholder address — to be confirmed by the founder before public beta). Privacy
          questions go to the address in the <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
