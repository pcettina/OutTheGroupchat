import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPageShell, LegalSection } from '@/components/legal/LegalPageShell';

export const metadata: Metadata = {
  title: 'About — OutTheGroupchat',
  description:
    'OutTheGroupchat turns “we should hang out sometime” into a real plan tonight. Signal what you feel like doing, get grouped with the Crew who feel the same, and go.',
};

/**
 * Public About page.
 *
 * Deliberately contains no statistics, user counts, testimonials or press
 * quotes — the product is pre-launch and any such number would be invented.
 * Describe the loop, the stance, and where the product actually is. Nothing
 * else.
 */
export default function AboutPage() {
  return (
    <LegalPageShell
      title="About OutTheGroupchat"
      subtitle="The social app that wants to get you off your phone. Not more scrolling — one more evening you actually went out for."
    >
      <LegalSection id="problem" heading="The problem">
        <p>
          The plan dies in the group chat. Someone says “we should get a drink this week”,
          four people react to it, and nobody names a night. Everybody wanted to go. Nobody
          went.
        </p>
        <p>
          The missing piece is not another messaging surface. It is a way to find out that
          two of you already want the same thing, before either of you has to be the one who
          suggests it.
        </p>
      </LegalSection>

      <LegalSection id="loop" heading="How it works">
        <p>Four steps. That is the whole product.</p>
        <ul>
          <li>
            <strong>1. Signal what you feel like.</strong> Type it the way you would say it —
            “grab a drink”, “long run”, “coffee somewhere quiet”. We bucket it into a topic
            and you pick a rough time window. That is an <strong>intent</strong>: lighter than
            an invitation, with no fixed time, no attendee list, and no commitment. You can
            signal up to a week out, and an unused intent quietly expires shortly after its
            window ends.
          </li>
          <li>
            <strong>2. Get grouped automatically.</strong> The moment two people in your Crew
            hold live intents on the same topic in overlapping windows, a{' '}
            <strong>sub-crew</strong> forms on its own. Nobody had to be the one who asked.
            Anyone else in the Crew with a matching intent can drop in with one tap — no
            approval, because their tap is the opt-in.
          </li>
          <li>
            <strong>3. Coordinate.</strong> The sub-crew settles a time and gets venue
            recommendations tuned to the topic and the area, combining place data with an
            OTG signal for where things are actually busy right now.
          </li>
          <li>
            <strong>4. Go.</strong> Commit, and — only if you choose to — check in when you
            arrive. Then put the phone away.
          </li>
        </ul>
      </LegalSection>

      <LegalSection id="crew" heading="Crew, not followers">
        <p>
          There is no follower count here, and no feed of strangers to perform for. The unit
          is your <strong>Crew</strong>: mutual, two-way connections you accepted one at a
          time. Your intents are visible to your Crew. Heatmaps read from your Crew and,
          optionally, one hop beyond it — with a tunable threshold for how many mutual
          connections a friend-of-a-friend needs before they count.
        </p>
      </LegalSection>

      <LegalSection id="privacy" heading="Where we stand on location">
        <p>
          A product that shows where people are has to earn that. Our defaults are built so
          that doing nothing shares nothing:
        </p>
        <ul>
          <li>Contributing your location to a heatmap defaults to <strong>nobody</strong>.</li>
          <li>
            Visibility is a per-decision choice across three independent axes — who can see
            it, how precisely, and whether your name is attached — set per relationship rather
            than as one global switch.
          </li>
          <li>
            Your precise coordinates never reach another member. Location is rounded to a cell
            before it is stored, and only the rounded cell is ever read back.
          </li>
          <li>
            Heatmaps are aggregate. A cell needs at least three anonymous contributors before
            its anonymous layer shows at all.
          </li>
          <li>
            Deleting your account erases your location history in full, in one transaction.
          </li>
        </ul>
        <p>
          The long version, with the actual field-by-field detail, is in the{' '}
          <Link href="/privacy">Privacy Policy</Link>.
        </p>
      </LegalSection>

      <LegalSection id="status" heading="Where we are">
        <p>
          OutTheGroupchat is <strong>pre-launch</strong>, NYC-first, and in active development.
          We have no user numbers to quote and no testimonials to show, because inventing
          either would be the first lie a product like this could tell. When there is something
          real to report, this page will say so.
        </p>
      </LegalSection>

      <LegalSection id="next" heading="Read next">
        <ul>
          <li>
            <Link href="/privacy">Privacy Policy</Link> — what we store, who can see it, and how
            to delete it.
          </li>
          <li>
            <Link href="/terms">Terms of Service</Link> — the rules, including the safety terms
            for meeting people in person.
          </li>
        </ul>
      </LegalSection>
    </LegalPageShell>
  );
}
