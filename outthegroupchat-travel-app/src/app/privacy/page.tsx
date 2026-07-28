/*
  ---------------------------------------------------------------------------
  ENGINEERING DRAFT — NOT LEGAL ADVICE.

  This policy was written in good faith by reading the actual codebase (Prisma
  schema, API routes, lib/heatmap, lib/email, lib/storage, lib/rate-limit) so
  that every disclosure below matches what the software really does. It has NOT
  been reviewed by a lawyer. It MUST be reviewed by qualified counsel before the
  public beta opens, and re-reviewed whenever the data model changes.

  FOUNDER INPUT REQUIRED (search for "FOUNDER" in this file):
    - privacy@outthegroupchat.com — confirm this mailbox exists and is monitored.
    - Legal entity name + registered address (data controller identity).
    - Governing law / supervisory authority for GDPR-UK/EU or CCPA statements.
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
  title: 'Privacy Policy — OutTheGroupchat',
  description:
    'How OutTheGroupchat collects, uses and protects your data — including the opt-in, three-axis location visibility model behind our heatmaps.',
};

const LAST_UPDATED = '2026-07-27';

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle="OutTheGroupchat is a location-aware social product. That means this page matters more than most. It describes exactly what we store, who can see it, and how to make it stop."
      lastUpdated={LAST_UPDATED}
    >
      <LegalCallout label="Draft notice">
        <p>
          This is a good-faith engineering draft written from the actual behaviour of the
          software. It has <strong>not</strong> been reviewed by a lawyer, and it must be
          before the public beta opens. If you spot something here that does not match what
          the app does, tell us and we will fix the app or the page — whichever is wrong.
        </p>
      </LegalCallout>

      <LegalSection id="who-we-are" heading="1. Who we are">
        <p>
          OutTheGroupchat (“OTG”, “we”, “us”) operates a meetup-centric social network. You
          signal what you feel like doing, we group you with the people in your Crew who
          feel like doing the same thing, and you go do it.
        </p>
        <p>
          {/* FOUNDER: replace with the registered legal entity name and address before beta. */}
          <strong>Data controller:</strong> [LEGAL ENTITY NAME AND REGISTERED ADDRESS — TO BE
          CONFIRMED BY THE FOUNDER BEFORE PUBLIC BETA].
        </p>
      </LegalSection>

      <LegalSection id="principles" heading="2. The two rules we build against">
        <ul>
          <li>
            <strong>Location visibility is opt-in and per-decision, never a global switch you
            forget you flipped.</strong> The default for a heatmap contribution is “nobody”.
          </li>
          <li>
            <strong>Your precise coordinates never reach another user.</strong> Location that
            feeds a heatmap is rounded to a cell centre before it is stored, and only the
            rounded cell is ever read back.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="location-model" heading="3. The three-axis location model">
        <p>
          When you commit to a plan, you choose how visible that moment is along three
          independent axes. You choose per relationship and per event — not once, globally.
        </p>
        <p>
          <strong>Axis 1 — social scope (who).</strong> Chosen for the specific plan:
        </p>
        <ul>
          <li>
            <strong>Full Crew</strong> — every person you have an accepted Crew connection
            with can see the contribution.
          </li>
          <li>
            <strong>Subgroup only</strong> — only the people in that specific sub-crew.
          </li>
          <li>
            <strong>Nobody (the default)</strong> — you go out, and nothing is written to any
            heatmap at all.
          </li>
        </ul>
        <p>
          <strong>Axis 2 — spatial granularity (how precisely).</strong> Set per Crew member
          at <Link href="/settings/privacy/relationships">Privacy settings</Link>:
        </p>
        <ul>
          <li>
            <strong>Block radius</strong> — the baseline for everyone. Roughly “which block”,
            not “which table”.
          </li>
          <li>
            <strong>Dynamic cell</strong> — a finer cell. Opt-in, per person, never a default.
          </li>
          <li>
            <strong>Hidden</strong> — that person sees nothing from you, ever.
          </li>
        </ul>
        <p>
          <strong>Axis 3 — identity mode (whose).</strong> Also per relationship:
        </p>
        <ul>
          <li>
            <strong>Known</strong> — the contribution is attributed to you by name. This is
            the default for direct Crew, because a Crew connection is already a two-way,
            explicit opt-in.
          </li>
          <li>
            <strong>Anonymous</strong> — the contribution adds to density with no name
            attached, subject to the anonymity floor in section 4.
          </li>
          <li>
            <strong>Crew-anchored</strong> — used for friend-of-friend viewers. They see
            “someone in [your mutual Crew member]&rsquo;s circle”, never your name.
          </li>
        </ul>
        <p>
          Choosing “nobody” for social scope short-circuits the other two axes: there is no
          contribution, so there is nothing to reveal at any precision.
        </p>
        <p>
          <strong>An honest caveat about the current build.</strong> The full three-axis
          picker runs on the intent-and-sub-crew path. The quick check-in path does not yet
          expose it: a check-in you mark <strong>Private</strong> writes no heatmap
          contribution at all, while <strong>Crew</strong> or <strong>Public</strong> writes
          one at block precision, attributed, visible to your Crew. If you want finer control
          over a check-in today, mark it Private.
        </p>
      </LegalSection>

      <LegalSection id="heatmaps" heading="4. What the heatmaps actually store">
        <p>
          A heatmap contribution is a derived record. Each row holds: your user id, whether
          it came from an intent (“where people want to be”) or a check-in (“where people
          are”), the id of that source record, a <strong>rounded cell latitude and
          longitude</strong>, the precision of that cell, the topic and time window where
          relevant, the social scope and identity mode you chose, and an expiry timestamp.
        </p>
        <p>
          It does <strong>not</strong> hold your raw GPS fix. Coordinates are rounded to the
          cell centre at write time, and the raw value is never persisted on the contribution
          record.
        </p>
        <p>
          <strong>Aggregation and the anonymity floor.</strong> Heatmaps are rendered from
          aggregated per-cell counts, never from a list of people. On top of that, a cell
          needs at least <strong>three</strong> anonymous contributors before its anonymous
          bucket is shown at all. Below three, that bucket is suppressed entirely, so
          “anonymous” cannot be trivially de-anonymised by being the only person in it.
        </p>
        <p>
          Friend-of-friend layers work on connections computed at read time from accepted
          Crew edges. We do not store a second-degree social graph.
        </p>
      </LegalSection>

      <LegalSection id="checkins" heading="5. What a check-in records">
        <p>
          A check-in stores: the venue (or free-text venue name) and city, an optional note
          you write, the visibility you chose (public, Crew or private), an “active until”
          timestamp that defaults to six hours from creation, an optional latitude and
          longitude, and the time you created it.
        </p>
        <p>
          Who sees it follows the visibility you picked. <strong>Private</strong> check-ins
          are yours alone and contribute nothing to any heatmap. <strong>Crew</strong>
          check-ins are visible to people you have an accepted Crew connection with.
          <strong> Public</strong> check-ins are visible more broadly inside the product.
          Blocked users never see your check-ins regardless of visibility.
        </p>
        <p>
          Check-ins stop being shown once their “active until” time passes. You can also
          delete one yourself at any time.
        </p>
      </LegalSection>

      <LegalSection id="categories" heading="6. Categories of data we collect">
        <ul>
          <li>
            <strong>Account and profile</strong> — email address, a hashed password if you use
            password sign-in (we never store the password itself), display name, avatar image,
            bio, home city, optional phone number, your label for your Crew, account creation
            and last-active timestamps, whether you completed onboarding, and your saved
            preferences including default check-in visibility.
          </li>
          <li>
            <strong>Intents</strong> — the topic you picked, the time window, any custom start
            and end times, how many days ahead you signalled, whether you are interested or
            committed, an optional neighbourhood, an optional specific venue, and the
            free-text phrasing you originally typed.
          </li>
          <li>
            <strong>Crew graph</strong> — your Crew connections and their status (pending or
            accepted), who sent each request, your sub-crew memberships, and your
            per-relationship privacy settings.
          </li>
          <li>
            <strong>Check-ins</strong> — as described in section 5.
          </li>
          <li>
            <strong>Location contributions</strong> — the rounded-cell heatmap records
            described in section 4.
          </li>
          <li>
            <strong>Meetups and participation</strong> — meetups you host or attend, RSVPs,
            invitations sent and received, polls and poll responses, and posts and comments
            you write in the feed.
          </li>
          <li>
            <strong>Notification preferences</strong> — which of the three triggers you have
            enabled (daily prompt, per-member intent, group formation), the time you chose for
            the daily prompt, and the list of Crew members you flagged for per-member alerts.
          </li>
          <li>
            <strong>Trust and safety records</strong> — users you block, and reports you file
            (target, reason, any details you write, and the review status).
          </li>
          <li>
            <strong>Device, session and technical data</strong> — authentication sessions and,
            if you sign in through an identity provider, the tokens that provider issues; your
            IP address, used for rate limiting and abuse protection and for slowing repeated
            failed logins; and server logs and error reports.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="how-we-use" heading="7. How we use it">
        <ul>
          <li>To run the core loop — matching your intents with your Crew&rsquo;s and forming
            sub-crews.</li>
          <li>To render the heatmaps you and your Crew have opted into.</li>
          <li>To recommend venues for a topic and area.</li>
          <li>To send the notifications and transactional emails you have enabled.</li>
          <li>To keep the service safe and available — rate limiting, abuse prevention, and
            acting on reports.</li>
          <li>To diagnose errors and fix bugs.</li>
        </ul>
        <p>
          We do not sell your data. We do not run third-party advertising, and we do not build
          advertising profiles from your location.
        </p>
      </LegalSection>

      <LegalSection id="processors" heading="8. Third parties that process data for us">
        <p>
          These are the external services actually wired into the product today. Each one is
          used for the narrow purpose listed.
        </p>
        <ul>
          <li>
            <strong>Vercel</strong> — application hosting, plus privacy-friendly aggregate web
            analytics, plus blob storage for profile photos when that credential is configured.
            Serving the app means Vercel processes request metadata including IP addresses.
          </li>
          <li>
            <strong>Neon (PostgreSQL)</strong> — the managed database where everything
            described in section 6 is stored.
          </li>
          <li>
            <strong>Upstash (Redis)</strong> — rate limiting. Stores short-lived counters keyed
            to your user id or IP address.
          </li>
          <li>
            <strong>Resend</strong> — transactional email only: invitations, Crew requests and
            acceptances, meetup invites and RSVP confirmations, and account emails such as
            password reset. Your email address is shared with Resend to deliver these.
          </li>
          <li>
            <strong>Pusher</strong> — real-time delivery of live updates when that integration
            is enabled for your environment. It carries event payloads, not stored history.
          </li>
          <li>
            <strong>Google Places</strong> — venue search and venue metadata. When you search
            for a place, your search text and the area you are searching are sent to Google.
            Google&rsquo;s own privacy terms apply to that request.
          </li>
          <li>
            <strong>Sentry</strong> — error monitoring. Receives stack traces and request
            context when something breaks, which can incidentally include identifiers.
          </li>
        </ul>
        <p>
          Authentication is handled in-app by NextAuth.js; sessions and linked accounts are
          stored in our own database rather than by a third-party identity vendor. If you sign
          in through an external provider, that provider is a processor for that step.
        </p>
      </LegalSection>

      <LegalSection id="retention" heading="9. Retention">
        <ul>
          <li>
            <strong>Intents</strong> expire two hours after the end of their time window and
            stop contributing to any heatmap immediately at expiry.
          </li>
          <li>
            <strong>Check-ins</strong> stop being shown once their “active until” timestamp
            passes — six hours after creation by default.
          </li>
          <li>
            <strong>Heatmap contributions</strong> carry an expiry inherited from their source
            record and are excluded from every read after it passes.
          </li>
          <li>
            <strong>Account and profile data</strong> is kept for as long as your account
            exists.
          </li>
        </ul>
        <p>
          <strong>Known gap, disclosed honestly:</strong> expiry today controls what is
          <em> shown</em>. We do not yet run a scheduled job that hard-deletes expired intent
          and heatmap rows from the database; they are removed when you delete your account.
          Adding automatic purging of expired location contributions is on the list before the
          public beta.
        </p>
      </LegalSection>

      <LegalSection id="your-rights" heading="10. Your rights, and how to actually use them">
        <ul>
          <li>
            <strong>Change what you share.</strong> Default check-in visibility lives at{' '}
            <Link href="/settings/privacy">Privacy settings</Link>; per-Crew-member precision
            and name visibility at{' '}
            <Link href="/settings/privacy/relationships">Who sees your location</Link>;
            notification triggers at{' '}
            <Link href="/settings/notifications">Notification settings</Link>.
          </li>
          <li>
            <strong>Delete your account and everything in it.</strong> Go to{' '}
            <Link href="/settings/account">Account settings</Link> and use the danger zone. You
            must type the word DELETE to confirm, so an accidental tap cannot wipe your
            account.
          </li>
          <li>
            <strong>Access, correction and portability.</strong> Profile fields are editable in
            settings. We do not yet offer a self-serve data export — email us and we will
            produce your data manually.
          </li>
        </ul>
        <p>
          <strong>What deletion actually removes.</strong> Deleting your account runs as a
          single database transaction. It removes your user record and everything that cascades
          from it: your sessions and linked accounts, your Crew connections, your intents,{' '}
          <strong>your entire heatmap contribution history — every location record we hold for
          you</strong>, your check-ins, meetups you host, invites you sent or received, your
          sub-crew memberships, your per-relationship privacy settings, your notifications and
          notification preferences, your blocks, your reports, your polls and responses, and
          your posts and comments. It is permanent and it is not recoverable.
        </p>
        <p>
          Content that other people created is not deleted — for example, a meetup someone else
          hosted still exists after you leave it. Aggregate cell counts that no longer identify
          anyone may persist in derived form.
        </p>
      </LegalSection>

      <LegalSection id="security" heading="11. Security">
        <p>
          Passwords are stored only as bcrypt hashes. Sessions are signed and expire after
          thirty days. Repeated failed logins are progressively slowed. All state-changing
          requests are origin-checked to prevent cross-site request forgery, every API input is
          schema-validated, user-written content is sanitised before display, and every
          endpoint is rate limited.
        </p>
        <p>
          No system is perfectly secure. If you find a vulnerability, please report it to us
          before disclosing it publicly.
        </p>
      </LegalSection>

      <LegalSection id="children" heading="12. Age">
        <p>
          OutTheGroupchat is for adults. You must be at least 18 to use it. We do not knowingly
          collect data from anyone under 18; if we learn we have, we delete the account.
        </p>
      </LegalSection>

      <LegalSection id="changes" heading="13. Changes to this policy">
        <p>
          If we change what we collect or who we share it with, we will update the date at the
          top of this page and, for material changes to the location model, tell you in the app
          before the change takes effect.
        </p>
      </LegalSection>

      <LegalSection id="contact" heading="14. Contact">
        <p>
          {/* FOUNDER: confirm this mailbox exists, is monitored, and is the address you want published. */}
          Privacy questions, data requests and vulnerability reports:{' '}
          <a href="mailto:privacy@outthegroupchat.com">privacy@outthegroupchat.com</a>
          {' '}(placeholder address — to be confirmed by the founder before public beta).
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
